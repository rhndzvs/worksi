from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Response, status

from app.api.dependencies import (
    CSRF_HEADER_NAME,
    DatabaseSession,
    get_current_user,
    require_csrf,
)
from app.core.security import (
    hash_password,
    revoke_other_sessions,
    rotate_csrf_token,
    verify_password,
)
from app.models import User, UserSession
from app.schemas.auth import (
    ChangePasswordRequest,
    MessageResponse,
    UserRead,
    UserUpdate,
)
from app.services.users import DuplicateEmailError, update_user_profile

router = APIRouter()


@router.get("/me", response_model=UserRead)
def get_profile(user: Annotated[User, Depends(get_current_user)]) -> UserRead:
    return UserRead.model_validate(user)


@router.patch("/me", response_model=UserRead)
def update_profile(
    payload: UserUpdate,
    db: DatabaseSession,
    user: Annotated[User, Depends(get_current_user)],
    _session: Annotated[UserSession, Depends(require_csrf)],
) -> UserRead:
    try:
        updated_user = update_user_profile(
            db,
            user,
            name=payload.name,
            email=str(payload.email) if payload.email is not None else None,
        )
    except DuplicateEmailError as error:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An account with this email already exists",
        ) from error
    return UserRead.model_validate(updated_user)


@router.post("/me/password", response_model=MessageResponse)
def change_password(
    payload: ChangePasswordRequest,
    db: DatabaseSession,
    user: Annotated[User, Depends(get_current_user)],
    session: Annotated[UserSession, Depends(require_csrf)],
    response: Response,
) -> MessageResponse:
    current_password = payload.current_password.get_secret_value()
    if not verify_password(current_password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Current password is incorrect",
        )

    user.password_hash = hash_password(payload.new_password.get_secret_value())
    revoke_other_sessions(db, user.id, session.id)
    response.headers[CSRF_HEADER_NAME] = rotate_csrf_token(session)
    db.commit()
    return MessageResponse(message="Password updated")
