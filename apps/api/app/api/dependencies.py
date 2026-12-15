from datetime import UTC, datetime
from typing import Annotated, TypeAlias

from fastapi import Depends, HTTPException, Request, status
from sqlalchemy import select
from sqlalchemy.orm import Session, joinedload

from app.core.config import get_settings
from app.core.security import hash_token, verify_csrf_token
from app.db.session import get_db
from app.models import User, UserSession

SESSION_COOKIE_NAME = "worksi_session"
CSRF_HEADER_NAME = "X-CSRF-Token"
DatabaseSession: TypeAlias = Annotated[Session, Depends(get_db)]


def require_allowed_origin(request: Request) -> None:
    origin = request.headers.get("origin")
    allowed_origins = get_settings().cors_origins
    if origin not in allowed_origins:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Request origin is not allowed",
        )


def get_current_session(
    request: Request,
    db: DatabaseSession,
) -> UserSession:
    token = request.cookies.get(SESSION_COOKIE_NAME)
    if not token:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication required",
        )

    session = db.scalar(
        select(UserSession)
        .options(joinedload(UserSession.user))
        .where(UserSession.token_hash == hash_token(token))
    )
    if session is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication required",
        )

    expires_at = session.expires_at
    if expires_at.tzinfo is None:
        expires_at = expires_at.replace(tzinfo=UTC)
    if expires_at <= datetime.now(UTC):
        db.delete(session)
        db.commit()
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication required",
        )
    return session


def get_current_user(
    session: Annotated[UserSession, Depends(get_current_session)],
) -> User:
    return session.user


def require_csrf(
    request: Request,
    session: Annotated[UserSession, Depends(get_current_session)],
) -> UserSession:
    require_allowed_origin(request)
    token = request.headers.get(CSRF_HEADER_NAME)
    if not verify_csrf_token(session, token):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="CSRF token is missing or invalid",
        )
    return session


