from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.security import hash_password, verify_password
from app.models import User


class DuplicateEmailError(Exception):
    pass


def authenticate_user(db: Session, email: str, password: str) -> User | None:
    user = db.scalar(select(User).where(User.email == email))
    if not verify_password(password, user.password_hash if user else None):
        return None
    return user


def create_user(db: Session, *, name: str, email: str, password: str) -> User:
    user = User(name=name, email=email, password_hash=hash_password(password))
    db.add(user)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        if db.scalar(select(User.id).where(User.email == email)) is not None:
            raise DuplicateEmailError from None
        raise
    db.refresh(user)
    return user


def update_user_profile(
    db: Session,
    user: User,
    *,
    name: str | None = None,
    email: str | None = None,
) -> User:
    if name is not None:
        user.name = name
    if email is not None:
        user.email = email
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        if email is not None and db.scalar(
            select(User.id).where(User.email == email, User.id != user.id)
        ):
            raise DuplicateEmailError from None
        raise
    db.refresh(user)
    return user
