"""Reset an account's password from the terminal (the new password is hidden).

Run from the backend directory against the database in .env:

    python -m app.scripts.reset_password
"""
from __future__ import annotations

import getpass
import sys

from sqlalchemy import select

from app.database.session import SessionLocal
from app.dependencies.auth import hash_password
from app.models.user import User

MIN_LENGTH = 12


def main() -> int:
    email = input("Account email: ").strip().lower()
    password = getpass.getpass(f"New password ({MIN_LENGTH}+ characters): ")
    if len(password) < MIN_LENGTH:
        print(f"Password must contain at least {MIN_LENGTH} characters.", file=sys.stderr)
        return 1
    if password != getpass.getpass("Confirm password: "):
        print("Passwords do not match.", file=sys.stderr)
        return 1

    with SessionLocal() as db:
        user = db.execute(select(User).where(User.email == email)).scalar_one_or_none()
        if user is None:
            print("No account uses that email.", file=sys.stderr)
            return 1
        user.password_hash = hash_password(password)
        db.add(user)
        db.commit()
    print(f"Password updated for {email}.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
