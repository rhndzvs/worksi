from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Request, Response, status

from app.api.dependencies import (
    CSRF_HEADER_NAME,
    SESSION_COOKIE_NAME,
    DatabaseSession,
    get_current_session,
    require_allowed_origin,
    require_csrf,
)
from app.core.config import get_settings
from app.core.security import create_session
from app.models import User, UserSession
from app.schemas.auth import LoginRequest, RegisterRequest, UserRead
from app.services.users import DuplicateEmailError, authenticate_user, create_user

router = APIRouter()


def set_session_cookies(response: Response, token: str) -> None:
    settings = get_settings()
    response.set_cookie(
        key=SESSION_COOKIE_NAME,
        value=token,
        max_age=settings.session_ttl_seconds,
        httponly=True,
        secure=settings.session_cookie_secure,
        samesite=settings.session_cookie_same_site,
        path="/",
    )


def clear_session_cookie(response: Response) -> None:
    settings = get_settings()
    response.delete_cookie(
        key=SESSION_COOKIE_NAME,
        path="/",
        httponly=True,
        secure=settings.session_cookie_secure,
        samesite=settings.session_cookie_same_site,
    )


def set_csrf_header(response: Response, token: str) -> None:
    response.headers[CSRF_HEADER_NAME] = token


def create_authenticated_response(
    response: Response,
    db: DatabaseSession,
    user: User,
) -> UserRead:
    _, session_token, csrf_token = create_session(db, user)
    set_session_cookies(response, session_token)
    set_csrf_header(response, csrf_token)
    return UserRead.model_validate(user)


@router.post(
    "/register",
    response_model=UserRead,
    status_code=status.HTTP_201_CREATED,
)
def register(
    payload: RegisterRequest,
    request: Request,
    response: Response,
    db: DatabaseSession,
) -> UserRead:
    require_allowed_origin(request)
    try:
        user = create_user(
            db,
            name=payload.name,
            email=str(payload.email),
            password=payload.password.get_secret_value(),
        )
    except DuplicateEmailError as error:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An account with this email already exists",
        ) from error
    return create_authenticated_response(response, db, user)


@router.post("/login", response_model=UserRead)
def login(
    payload: LoginRequest,
    request: Request,
    response: Response,
    db: DatabaseSession,
) -> UserRead:
    require_allowed_origin(request)
    user = authenticate_user(
        db,
        email=str(payload.email),
        password=payload.password.get_secret_value(),
    )
    if user is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password",
        )
    return create_authenticated_response(response, db, user)


@router.post("/logout", status_code=status.HTTP_204_NO_CONTENT)
def logout(
    db: DatabaseSession,
    session: Annotated[UserSession, Depends(require_csrf)],
    response: Response,
) -> Response:
    db.delete(session)
    db.commit()
    clear_session_cookie(response)
    response.status_code = status.HTTP_204_NO_CONTENT
    return response


@router.get("/me", response_model=UserRead)
def get_me(
    session: Annotated[UserSession, Depends(get_current_session)],
    response: Response,
) -> UserRead:
    set_csrf_header(response, session.csrf_token)
    return UserRead.model_validate(session.user)
