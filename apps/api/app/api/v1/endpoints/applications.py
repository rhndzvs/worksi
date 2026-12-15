from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, Response, status

from app.api.dependencies import DatabaseSession, get_current_user, require_csrf
from app.core.application_types import (
    ApplicationSortField,
    ApplicationStatus,
    EmploymentType,
    WorkArrangement,
)
from app.models import User, UserSession
from app.schemas.applications import (
    ApplicationCreate,
    ApplicationListRead,
    ApplicationRead,
    ApplicationStatusHistoryRead,
    ApplicationUpdate,
)
from app.services import applications as application_service

router = APIRouter()


def _not_found() -> HTTPException:
    return HTTPException(
        status_code=status.HTTP_404_NOT_FOUND,
        detail="Application not found",
    )


@router.get("", response_model=ApplicationListRead)
def list_applications(
    db: DatabaseSession,
    user: Annotated[User, Depends(get_current_user)],
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    search: str | None = Query(default=None, max_length=160),
    status_filter: ApplicationStatus | None = Query(default=None, alias="status"),
    employment_type: EmploymentType | None = None,
    work_arrangement: WorkArrangement | None = None,
    sort_by: ApplicationSortField = ApplicationSortField.CREATED_AT,
    sort_order: str = Query(default="desc", pattern="^(asc|desc)$"),
) -> ApplicationListRead:
    items, total = application_service.list_applications(
        db,
        user,
        page=page,
        page_size=page_size,
        search=search,
        status_filter=status_filter.value if status_filter else None,
        employment_type=employment_type.value if employment_type else None,
        work_arrangement=work_arrangement.value if work_arrangement else None,
        sort_by=sort_by,
        sort_order=sort_order,
    )
    return ApplicationListRead(
        items=[ApplicationRead.model_validate(item) for item in items],
        total=total,
        page=page,
        page_size=page_size,
        status_counts=application_service.count_applications_by_status(
            db,
            user,
            search=search,
            status_filter=status_filter.value if status_filter else None,
            employment_type=employment_type.value if employment_type else None,
            work_arrangement=work_arrangement.value if work_arrangement else None,
        ),
    )


@router.post(
    "",
    response_model=ApplicationRead,
    status_code=status.HTTP_201_CREATED,
)
def create_application(
    payload: ApplicationCreate,
    db: DatabaseSession,
    user: Annotated[User, Depends(get_current_user)],
    _session: Annotated[UserSession, Depends(require_csrf)],
) -> ApplicationRead:
    application = application_service.create_application(db, user, payload)
    return ApplicationRead.model_validate(application)


@router.get("/{application_id}", response_model=ApplicationRead)
def get_application(
    application_id: UUID,
    db: DatabaseSession,
    user: Annotated[User, Depends(get_current_user)],
) -> ApplicationRead:
    application = application_service.get_application(db, user, application_id)
    if application is None:
        raise _not_found()
    return ApplicationRead.model_validate(application)


@router.patch("/{application_id}", response_model=ApplicationRead)
def update_application(
    application_id: UUID,
    payload: ApplicationUpdate,
    db: DatabaseSession,
    user: Annotated[User, Depends(get_current_user)],
    _session: Annotated[UserSession, Depends(require_csrf)],
) -> ApplicationRead:
    application = application_service.get_application(db, user, application_id)
    if application is None:
        raise _not_found()
    try:
        updated = application_service.update_application(
            db, user, application, payload
        )
    except ValueError as error:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=str(error),
        ) from error
    return ApplicationRead.model_validate(updated)


@router.delete("/{application_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_application(
    application_id: UUID,
    db: DatabaseSession,
    user: Annotated[User, Depends(get_current_user)],
    _session: Annotated[UserSession, Depends(require_csrf)],
) -> Response:
    application = application_service.get_application(db, user, application_id)
    if application is None:
        raise _not_found()
    application_service.delete_application(db, application)
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.get(
    "/{application_id}/history",
    response_model=list[ApplicationStatusHistoryRead],
)
def get_application_history(
    application_id: UUID,
    db: DatabaseSession,
    user: Annotated[User, Depends(get_current_user)],
) -> list[ApplicationStatusHistoryRead]:
    if application_service.get_application(db, user, application_id) is None:
        raise _not_found()
    history = application_service.list_status_history(db, user, application_id)
    return [ApplicationStatusHistoryRead.model_validate(item) for item in history]
