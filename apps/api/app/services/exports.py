import csv
import zipfile
from datetime import date, datetime
from decimal import Decimal
from pathlib import Path
from typing import Iterator
from uuid import UUID

from sqlalchemy import Select, select
from sqlalchemy.orm import Session, joinedload

from app.core.export_types import EXPORT_DATASETS, ExportDataset
from app.models import (
    Application,
    ApplicationContact,
    ApplicationStatusHistory,
    Assessment,
    Company,
    Contact,
    Interview,
    Task,
    User,
)

_BATCH_SIZE = 500
_COLUMNS: dict[ExportDataset, tuple[str, ...]] = {
    ExportDataset.APPLICATIONS: (
        "application_id",
        "company_id",
        "company_name",
        "job_title",
        "employment_type",
        "work_arrangement",
        "job_location",
        "job_posting_url",
        "salary_min",
        "salary_max",
        "salary_currency",
        "status",
        "date_saved",
        "date_applied",
        "next_action",
        "notes",
        "created_at",
        "updated_at",
    ),
    ExportDataset.COMPANIES: (
        "company_id",
        "name",
        "website",
        "location",
        "created_at",
        "updated_at",
    ),
    ExportDataset.INTERVIEWS: (
        "interview_id",
        "application_id",
        "title",
        "type",
        "scheduled_at",
        "timezone",
        "duration_minutes",
        "format",
        "meeting_url",
        "location",
        "interviewer_name",
        "interviewer_contact",
        "status",
        "outcome",
        "notes",
        "created_at",
        "updated_at",
    ),
    ExportDataset.ASSESSMENTS: (
        "assessment_id",
        "application_id",
        "title",
        "type",
        "description",
        "instructions_url",
        "due_at",
        "timezone",
        "submission_url",
        "status",
        "result",
        "notes",
        "created_at",
        "updated_at",
    ),
    ExportDataset.TASKS: (
        "task_id",
        "application_id",
        "title",
        "description",
        "type",
        "priority",
        "due_at",
        "timezone",
        "status",
        "completed_at",
        "created_at",
        "updated_at",
    ),
    ExportDataset.CONTACTS: (
        "contact_id",
        "full_name",
        "role",
        "company_id",
        "company_name",
        "email",
        "phone",
        "linkedin_url",
        "profile_url",
        "notes",
        "created_at",
        "updated_at",
    ),
    ExportDataset.APPLICATION_STATUS_HISTORY: (
        "status_history_id",
        "application_id",
        "previous_status",
        "new_status",
        "changed_at",
        "changed_by_user_id",
    ),
    ExportDataset.APPLICATION_CONTACTS: (
        "application_id",
        "contact_id",
        "associated_at",
    ),
}


def _query(dataset: ExportDataset, user: User) -> Select:
    if dataset is ExportDataset.APPLICATIONS:
        return (
            select(Application)
            .options(joinedload(Application.company))
            .where(Application.user_id == user.id)
            .order_by(Application.created_at, Application.id)
        )
    if dataset is ExportDataset.COMPANIES:
        return select(Company).where(Company.user_id == user.id).order_by(Company.id)
    if dataset is ExportDataset.INTERVIEWS:
        return (
            select(Interview).where(Interview.user_id == user.id).order_by(Interview.id)
        )
    if dataset is ExportDataset.ASSESSMENTS:
        return (
            select(Assessment)
            .where(Assessment.user_id == user.id)
            .order_by(Assessment.id)
        )
    if dataset is ExportDataset.TASKS:
        return select(Task).where(Task.user_id == user.id).order_by(Task.id)
    if dataset is ExportDataset.CONTACTS:
        return select(Contact).where(Contact.user_id == user.id).order_by(Contact.id)
    if dataset is ExportDataset.APPLICATION_STATUS_HISTORY:
        return (
            select(ApplicationStatusHistory)
            .where(ApplicationStatusHistory.user_id == user.id)
            .order_by(ApplicationStatusHistory.changed_at, ApplicationStatusHistory.id)
        )
    return (
        select(ApplicationContact)
        .where(ApplicationContact.user_id == user.id)
        .order_by(ApplicationContact.application_id, ApplicationContact.contact_id)
    )


def _row(dataset: ExportDataset, record: object) -> tuple[object, ...]:
    if dataset is ExportDataset.APPLICATIONS:
        return (
            getattr(record, "id"),
            getattr(record, "company_id"),
            getattr(getattr(record, "company"), "name"),
            getattr(record, "job_title"),
            getattr(record, "employment_type"),
            getattr(record, "work_arrangement"),
            getattr(record, "job_location"),
            getattr(record, "job_posting_url"),
            getattr(record, "salary_min"),
            getattr(record, "salary_max"),
            getattr(record, "salary_currency"),
            getattr(record, "status"),
            getattr(record, "date_saved"),
            getattr(record, "date_applied"),
            getattr(record, "next_action"),
            getattr(record, "notes"),
            getattr(record, "created_at"),
            getattr(record, "updated_at"),
        )
    fields = {
        ExportDataset.COMPANIES: (
            "id",
            "name",
            "website",
            "location",
            "created_at",
            "updated_at",
        ),
        ExportDataset.INTERVIEWS: (
            "id",
            "application_id",
            "title",
            "type",
            "scheduled_at",
            "timezone",
            "duration_minutes",
            "format",
            "meeting_url",
            "location",
            "interviewer_name",
            "interviewer_contact",
            "status",
            "outcome",
            "notes",
            "created_at",
            "updated_at",
        ),
        ExportDataset.ASSESSMENTS: (
            "id",
            "application_id",
            "title",
            "type",
            "description",
            "instructions_url",
            "due_at",
            "timezone",
            "submission_url",
            "status",
            "result",
            "notes",
            "created_at",
            "updated_at",
        ),
        ExportDataset.TASKS: (
            "id",
            "application_id",
            "title",
            "description",
            "type",
            "priority",
            "due_at",
            "timezone",
            "status",
            "completed_at",
            "created_at",
            "updated_at",
        ),
        ExportDataset.CONTACTS: (
            "id",
            "full_name",
            "role",
            "company_id",
            "company_name",
            "email",
            "phone",
            "linkedin_url",
            "profile_url",
            "notes",
            "created_at",
            "updated_at",
        ),
        ExportDataset.APPLICATION_STATUS_HISTORY: (
            "id",
            "application_id",
            "previous_status",
            "new_status",
            "changed_at",
            "changed_by_user_id",
        ),
        ExportDataset.APPLICATION_CONTACTS: (
            "application_id",
            "contact_id",
            "created_at",
        ),
    }[dataset]
    return tuple(getattr(record, field) for field in fields)


def _safe_value(value: object) -> object:
    if value is None:
        return ""
    if isinstance(value, (datetime, date)):
        value = value.isoformat()
    elif isinstance(value, (UUID, Decimal)):
        value = str(value)
    if isinstance(value, str) and value.lstrip(" \t\r\n").startswith(
        ("=", "+", "-", "@")
    ):
        return "'" + value
    return value


def _rows(
    db: Session, user: User, dataset: ExportDataset
) -> Iterator[tuple[object, ...]]:
    records = db.scalars(_query(dataset, user).execution_options(yield_per=_BATCH_SIZE))
    for record in records:
        yield tuple(_safe_value(value) for value in _row(dataset, record))


def _write_csv(
    db: Session,
    user: User,
    dataset: ExportDataset,
    path: Path,
) -> None:
    with path.open("w", encoding="utf-8", newline="") as file:
        writer = csv.writer(file, lineterminator="\r\n")
        writer.writerow(_COLUMNS[dataset])
        writer.writerows(_rows(db, user, dataset))


def create_export(
    db: Session,
    user: User,
    datasets: list[ExportDataset],
    directory: Path,
) -> tuple[Path, str, str]:
    csv_paths: list[Path] = []
    for dataset in datasets:
        path = directory / f"{dataset.value}.csv"
        _write_csv(db, user, dataset, path)
        csv_paths.append(path)

    if len(csv_paths) == 1:
        dataset = datasets[0]
        return csv_paths[0], f"worksi-{dataset.value}.csv", "text/csv; charset=utf-8"

    archive_path = directory / "worksi-export.zip"
    with zipfile.ZipFile(
        archive_path, mode="w", compression=zipfile.ZIP_DEFLATED
    ) as archive:
        for path in csv_paths:
            archive.write(path, arcname=path.name)
    return archive_path, "worksi-export.zip", "application/zip"


def export_catalog() -> list[tuple[ExportDataset, str]]:
    return list(EXPORT_DATASETS.items())
