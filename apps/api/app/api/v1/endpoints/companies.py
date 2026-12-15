from typing import Annotated

from fastapi import APIRouter, Depends, Query, status

from app.api.dependencies import DatabaseSession, get_current_user, require_csrf
from app.models import User, UserSession
from app.schemas.applications import CompanyCreate, CompanyListRead, CompanyRead
from app.services import applications as application_service

router = APIRouter()


@router.get("", response_model=CompanyListRead)
def list_companies(
    db: DatabaseSession,
    user: Annotated[User, Depends(get_current_user)],
    search: str | None = Query(default=None, max_length=160),
) -> CompanyListRead:
    companies = application_service.list_companies(db, user, search=search)
    return CompanyListRead(
        items=[CompanyRead.model_validate(company) for company in companies]
    )


@router.post(
    "",
    response_model=CompanyRead,
    status_code=status.HTTP_201_CREATED,
)
def create_company(
    payload: CompanyCreate,
    db: DatabaseSession,
    user: Annotated[User, Depends(get_current_user)],
    _session: Annotated[UserSession, Depends(require_csrf)],
) -> CompanyRead:
    company = application_service.create_company(
        db,
        user,
        name=payload.name,
        website=str(payload.website) if payload.website is not None else None,
        location=payload.location,
    )
    return CompanyRead.model_validate(company)
