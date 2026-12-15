from datetime import date
from typing import Any
from uuid import UUID

from sqlalchemy import func, or_, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session, joinedload
from sqlalchemy.sql.elements import ColumnElement

from app.core.application_types import ApplicationSortField, ApplicationStatus
from app.models import Application, ApplicationStatusHistory, Company, User
from app.schemas.applications import ApplicationCreate, ApplicationUpdate


def _company_name_key(name: str) -> str:
    return name.strip().casefold()


def _get_or_create_company(
    db: Session,
    user: User,
    *,
    name: str,
    website: str | None,
    location: str | None,
) -> Company:
    key = _company_name_key(name)
    company = db.scalar(
        select(Company).where(
            Company.user_id == user.id,
            Company.name_key == key,
        )
    )
    if company is not None:
        if website is not None:
            company.website = website
        if location is not None:
            company.location = location
        return company

    company = Company(
        user_id=user.id,
        name=name.strip(),
        name_key=key,
        website=website,
        location=location,
    )
    savepoint = db.begin_nested()
    try:
        db.add(company)
        db.flush()
        savepoint.commit()
        return company
    except IntegrityError:
        savepoint.rollback()
        existing = db.scalar(
            select(Company).where(
                Company.user_id == user.id,
                Company.name_key == key,
            )
        )
        if existing is None:
            raise
        if website is not None:
            existing.website = website
        if location is not None:
            existing.location = location
        return existing


def create_company(
    db: Session,
    user: User,
    *,
    name: str,
    website: str | None = None,
    location: str | None = None,
) -> Company:
    company = _get_or_create_company(
        db,
        user,
        name=name,
        website=website,
        location=location,
    )
    db.commit()
    db.refresh(company)
    return company


def list_companies(
    db: Session,
    user: User,
    *,
    search: str | None = None,
) -> list[Company]:
    statement = select(Company).where(Company.user_id == user.id)
    if search:
        statement = statement.where(Company.name.ilike(f"%{search.strip()}%"))
    return list(db.scalars(statement.order_by(Company.name)).all())


def _company_values(data: dict[str, Any]) -> tuple[str | None, str | None]:
    website = data.get("company_website")
    location = data.get("company_location")
    return (str(website) if website is not None else None, location)


def create_application(
    db: Session,
    user: User,
    payload: ApplicationCreate,
) -> Application:
    data = payload.model_dump()
    website, company_location = _company_values(data)
    company = _get_or_create_company(
        db,
        user,
        name=data.pop("company_name"),
        website=website,
        location=company_location,
    )
    data.pop("company_website")
    data.pop("company_location")
    job_url = data.get("job_posting_url")
    if job_url is not None:
        data["job_posting_url"] = str(job_url)
    data["user_id"] = user.id
    data["company_id"] = company.id
    data["employment_type"] = data["employment_type"].value
    data["work_arrangement"] = data["work_arrangement"].value
    data["status"] = data["status"].value
    data["date_saved"] = data["date_saved"] or date.today()

    application = Application(**data)
    application.company = company
    try:
        db.add(application)
        db.flush()
        db.add(
            ApplicationStatusHistory(
                application_id=application.id,
                user_id=user.id,
                previous_status=None,
                new_status=application.status,
                changed_by_user_id=user.id,
            )
        )
        db.commit()
    except Exception:
        db.rollback()
        raise
    return get_application(db, user, application.id)


def get_application(
    db: Session,
    user: User,
    application_id: UUID,
) -> Application | None:
    return db.scalar(
        select(Application)
        .options(joinedload(Application.company))
        .where(
            Application.id == application_id,
            Application.user_id == user.id,
        )
    )


def update_application(
    db: Session,
    user: User,
    application: Application,
    payload: ApplicationUpdate,
) -> Application:
    data = payload.model_dump(exclude_unset=True)
    old_status = application.status
    if "company_name" in data:
        company_name = data.pop("company_name")
        if company_name is not None:
            website_value = data.pop("company_website", None)
            location_value = data.pop("company_location", None)
            company = _get_or_create_company(
                db,
                user,
                name=company_name,
                website=str(website_value) if website_value is not None else None,
                location=location_value,
            )
            application.company_id = company.id
            application.company = company
        else:
            data.pop("company_website", None)
            data.pop("company_location", None)
    elif "company_website" in data or "company_location" in data:
        website_value = data.pop("company_website", None)
        location_value = data.pop("company_location", None)
        if "company_website" in payload.model_fields_set:
            application.company.website = (
                str(website_value) if website_value is not None else None
            )
        if "company_location" in payload.model_fields_set:
            application.company.location = location_value

    enum_fields = {"employment_type", "work_arrangement", "status"}
    for field, value in data.items():
        if field in enum_fields and value is not None:
            value = value.value
        if field == "job_posting_url" and value is not None:
            value = str(value)
        setattr(application, field, value)

    if (
        application.salary_min is not None
        and application.salary_max is not None
        and application.salary_min > application.salary_max
    ):
        raise ValueError("Minimum salary cannot exceed maximum salary")

    try:
        db.flush()
        if application.status != old_status:
            db.add(
                ApplicationStatusHistory(
                    application_id=application.id,
                    user_id=user.id,
                    previous_status=old_status,
                    new_status=application.status,
                    changed_by_user_id=user.id,
                )
            )
        db.commit()
    except Exception:
        db.rollback()
        raise
    refreshed = get_application(db, user, application.id)
    if refreshed is None:
        raise RuntimeError("Updated application could not be loaded.")
    return refreshed


def delete_application(db: Session, application: Application) -> None:
    db.delete(application)
    db.commit()


def _application_filters(
    *,
    search: str | None,
    status_filter: str | None,
    employment_type: str | None,
    work_arrangement: str | None,
) -> list[ColumnElement[bool]]:
    filters: list[ColumnElement[bool]] = []
    if search:
        pattern = f"%{search.strip()}%"
        filters.append(
            or_(Application.job_title.ilike(pattern), Company.name.ilike(pattern))
        )
    if status_filter is not None:
        filters.append(Application.status == status_filter)
    if employment_type is not None:
        filters.append(Application.employment_type == employment_type)
    if work_arrangement is not None:
        filters.append(Application.work_arrangement == work_arrangement)
    return filters


def count_applications_by_status(
    db: Session,
    user: User,
    *,
    search: str | None = None,
    status_filter: str | None = None,
    employment_type: str | None = None,
    work_arrangement: str | None = None,
) -> dict[str, int]:
    grouped_counts = db.execute(
        select(Application.status, func.count(Application.id))
        .join(Company, Application.company_id == Company.id)
        .where(
            Application.user_id == user.id,
            *_application_filters(
                search=search,
                status_filter=status_filter,
                employment_type=employment_type,
                work_arrangement=work_arrangement,
            ),
        )
        .group_by(Application.status)
    ).all()
    counts = {application_status: count for application_status, count in grouped_counts}
    return {
        application_status.value: counts.get(application_status.value, 0)
        for application_status in ApplicationStatus
    }


def list_applications(
    db: Session,
    user: User,
    *,
    page: int,
    page_size: int,
    search: str | None,
    status_filter: str | None,
    employment_type: str | None,
    work_arrangement: str | None,
    sort_by: ApplicationSortField,
    sort_order: str,
) -> tuple[list[Application], int]:
    statement = (
        select(Application)
        .options(joinedload(Application.company))
        .join(Company, Application.company_id == Company.id)
        .where(Application.user_id == user.id)
        .where(
            *_application_filters(
                search=search,
                status_filter=status_filter,
                employment_type=employment_type,
                work_arrangement=work_arrangement,
            )
        )
    )

    total = (
        db.scalar(select(func.count()).select_from(statement.order_by(None).subquery()))
        or 0
    )
    sort_column = {
        ApplicationSortField.CREATED_AT: Application.created_at,
        ApplicationSortField.UPDATED_AT: Application.updated_at,
        ApplicationSortField.DATE_APPLIED: Application.date_applied,
    }[sort_by]
    ordering = (
        sort_column.desc().nullslast()
        if sort_order == "desc"
        else sort_column.asc().nullslast()
    )
    results = (
        db.scalars(
            statement.order_by(ordering, Application.id)
            .offset((page - 1) * page_size)
            .limit(page_size)
        )
        .unique()
        .all()
    )
    return list(results), total


def list_status_history(
    db: Session,
    user: User,
    application_id: UUID,
) -> list[ApplicationStatusHistory]:
    return list(
        db.scalars(
            select(ApplicationStatusHistory)
            .join(
                Application,
                (Application.id == ApplicationStatusHistory.application_id)
                & (Application.user_id == ApplicationStatusHistory.user_id),
            )
            .where(
                Application.id == application_id,
                Application.user_id == user.id,
            )
            .order_by(
                ApplicationStatusHistory.changed_at,
                ApplicationStatusHistory.id,
            )
        ).all()
    )
