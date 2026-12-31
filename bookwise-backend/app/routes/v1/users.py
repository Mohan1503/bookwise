from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.login_guard import clear_attempts, start_attempt
from app.database.session import get_db
from app.dependencies.auth import create_access_token, get_current_user, hash_password, is_superadmin, verify_password
from app.models.user import User
from app.schemas.auth import AccountDeletion, AuthResponse, PasswordChange, ProfileUpdate
from app.schemas.users import UserResponse
from app.services.contribution_service import delete_waiting_files

router = APIRouter(prefix="/users", tags=["Users"])


@router.get("/me", response_model=UserResponse)
def get_profile(user: User = Depends(get_current_user)):
    return UserResponse.model_validate(user)


@router.patch("/me", response_model=UserResponse)
def update_profile(
    payload: ProfileUpdate,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    user.full_name = payload.full_name.strip()
    user.email = str(payload.email).strip().lower()
    try:
        db.commit()
        db.refresh(user)
    except IntegrityError as exc:
        db.rollback()
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="An account with this email already exists.") from exc
    return UserResponse.model_validate(user)


@router.post("/me/password", response_model=AuthResponse)
def change_password(
    payload: PasswordChange,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Change the password. Signs out every other device and returns a new token for this one."""
    key = f"password:{user.id}"
    start_attempt(key)
    if not verify_password(payload.current_password, user.password_hash):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Your current password is incorrect.")
    clear_attempts(key)
    if payload.new_password == payload.current_password:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Choose a password you are not using now.")
    user.password_hash = hash_password(payload.new_password)
    db.commit()
    db.refresh(user)
    return AuthResponse(access_token=create_access_token(user), user=UserResponse.model_validate(user))


@router.post("/me/delete", status_code=status.HTTP_204_NO_CONTENT)
def delete_account(
    payload: AccountDeletion,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> None:
    """Delete the account for good. Foreign keys remove everything the reader saved with it."""
    if is_superadmin(db, user):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="An admin account cannot be deleted here, because the library needs it.",
        )
    key = f"password:{user.id}"
    start_attempt(key)
    if not verify_password(payload.password, user.password_hash):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="That password is incorrect.")
    clear_attempts(key)
    delete_waiting_files(db, user)
    db.delete(user)
    db.commit()
