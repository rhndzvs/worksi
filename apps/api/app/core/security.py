import hashlib
import secrets
from datetime import UTC, datetime, timedelta
from hmac import compare_digest
from uuid import UUID

from pwdlib import PasswordHash
from sqlalchemy import delete
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.models import User, UserSession

password_hash = PasswordHash.recommended()
_dummy_password_hash = password_hash.hash("worksi-invalid-account-password")


def hash_password(password: str) -> str:
    return password_hash.hash(password)


def verify_password(password: str, stored_hash: str | None) -> bool:
    if stored_hash is None:
        password_hash.verify(password, _dummy_password_hash)
        return False
    return password_hash.verify(password, stored_hash)


def hash_token(token: str) -> str:
    return hashlib.sha256(token.encode("utf-8")).hexdigest()


def create_session(db: Session, user: User) -> tuple[UserSession, str, str]:
    now = datetime.now(UTC)
    token = secrets.token_urlsafe(32)
    csrf_token = secrets.token_urlsafe(32)
    session = UserSession(
        user=user,
        token_hash=hash_token(token),
        csrf_token=csrf_token,
        expires_at=now + timedelta(seconds=get_settings().session_ttl_seconds),
    )
    db.add(session)
    db.commit()
    db.refresh(session)
    return session, token, csrf_token


def rotate_csrf_token(session: UserSession) -> str:
    token = secrets.token_urlsafe(32)
    session.csrf_token = token
    return token


def verify_csrf_token(session: UserSession, token: str | None) -> bool:
    return bool(token) and compare_digest(session.csrf_token, token)


def revoke_other_sessions(
    db: Session,
    user_id: UUID,
    current_session_id: UUID,
) -> None:
    db.execute(
        delete(UserSession).where(
            UserSession.user_id == user_id,
            UserSession.id != current_session_id,
        )
    )
