from __future__ import annotations

from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.login_guard import clear_attempts, start_attempt
from app.database.session import get_db
from app.dependencies.auth import (
    create_access_token,
    create_reset_token,
    hash_password,
    user_from_reset_token,
    verify_password,
)
from app.models.user import User
from app.schemas.auth import AuthResponse, ForgotPasswordRequest, LoginRequest, RegisterRequest, ResetPasswordRequest
from app.schemas.users import UserResponse
from app.services.email_service import send_password_reset

router = APIRouter(prefix="/auth", tags=["Authentication"])

# Reset emails: a few per address, and a total that protects the email plan's daily allowance.
MAX_RESETS_PER_ADDRESS = 3
MAX_RESETS_IN_TOTAL = 40


@router.post("/register", response_model=AuthResponse, status_code=status.HTTP_201_CREATED)
def register(payload: RegisterRequest, db: Session = Depends(get_db)):
    email = str(payload.email).strip().lower()
    existing = db.execute(select(User).where(User.email == email)).scalar_one_or_none()
    if existing is not None:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="An account with this email already exists.")

    user = User(full_name=payload.full_name.strip(), email=email, password_hash=hash_password(payload.password))
    db.add(user)
    try:
        db.commit()
        db.refresh(user)
    except IntegrityError as exc:
        db.rollback()
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="An account with this email already exists.") from exc
    return AuthResponse(access_token=create_access_token(user), user=UserResponse.model_validate(user))


@router.post("/login", response_model=AuthResponse)
def login(payload: LoginRequest, db: Session = Depends(get_db)):
    email = str(payload.email).strip().lower()
    start_attempt(f"login:{email}")
    user = db.execute(select(User).where(User.email == email)).scalar_one_or_none()
    if user is None or not user.is_active or not verify_password(payload.password, user.password_hash):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Email or password is incorrect.")
    clear_attempts(f"login:{email}")
    return AuthResponse(access_token=create_access_token(user), user=UserResponse.model_validate(user))


@router.post("/forgot-password", status_code=status.HTTP_202_ACCEPTED)
def forgot_password(payload: ForgotPasswordRequest, background: BackgroundTasks, db: Session = Depends(get_db)):
    """Email a reset link. The answer is the same whether or not the address has an account."""
    if not settings.email_ready:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Password reset emails are not available right now.",
        )
    email = str(payload.email).strip().lower()
    problem = "Too many reset requests."
    start_attempt(f"reset:{email}", limit=MAX_RESETS_PER_ADDRESS, problem=problem)
    user = db.execute(select(User).where(User.email == email, User.is_active.is_(True))).scalar_one_or_none()
    if user is not None:
        start_attempt("reset-total", limit=MAX_RESETS_IN_TOTAL, problem=problem)
        # In the fragment (#), the token is never sent to a web server or kept in its logs.
        link = f"{settings.FRONTEND_URL.strip().rstrip('/')}/reset-password#token={create_reset_token(user)}"
        # Sent after answering, so the time taken does not reveal whether the account exists.
        background.add_task(send_password_reset, user.email, user.full_name, link, settings.PASSWORD_RESET_MINUTES)
    return {"minutes": settings.PASSWORD_RESET_MINUTES}


@router.post("/reset-password", status_code=status.HTTP_204_NO_CONTENT)
def reset_password(payload: ResetPasswordRequest, db: Session = Depends(get_db)) -> None:
    """Set a new password from an emailed link. This signs the account out everywhere."""
    user = user_from_reset_token(db, payload.token)
    if user is None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="This link has expired or was already used. Ask for a new one.",
        )
    user.password_hash = hash_password(payload.new_password)
    email = user.email
    db.commit()
    clear_attempts(f"login:{email}")
