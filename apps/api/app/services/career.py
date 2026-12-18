from datetime import UTC, datetime, timedelta
from enum import Enum
from typing import TypeVar
from uuid import UUID
from zoneinfo import ZoneInfo

from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session, joinedload

from app.core.career_types import (
    ActivityType,
    AssessmentStatus,
    InterviewStatus,
    TaskStatus,
)
from app.models import (
    Activity,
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
from app.schemas.career import (
    AssessmentCreate,
    AssessmentUpdate,
    ContactCreate,
    ContactUpdate,
    InterviewCreate,
    InterviewUpdate,
    TaskCreate,
    TaskUpdate,
)

ModelT = TypeVar("ModelT", Interview, Assessment, Task, Contact)


def _enum_values(values: dict[str, object]) -> dict[str, object]:
    return {
        key: value.value
        if isinstance(value, Enum)
        else str(value)
        if key.endswith("_url") and value is not None
        else value
        for key, value in values.items()
    }


def _owned_application(
    db: Session, user: User, application_id: UUID
) -> Application | None:
    return db.scalar(
        select(Application).where(
            Application.id == application_id,
            Application.user_id == user.id,
        )
    )


def _record_activity(
    db: Session,
    *,
    user: User,
    application_id: UUID | None,
    type: ActivityType,
    title: str,
    description: str | None,
    related_entity_type: str,
    related_entity_id: UUID,
    event_at: datetime | None = None,
) -> None:
    db.add(
        Activity(
            user_id=user.id,
            application_id=application_id,
            type=type.value,
            title=title,
            description=description,
            related_entity_type=related_entity_type,
            related_entity_id=related_entity_id,
            event_at=event_at or datetime.now(UTC),
        )
    )


def _commit(db: Session) -> None:
    try:
        db.commit()
    except Exception:
        db.rollback()
        raise


def _list_records(
    db: Session,
    model: type[ModelT],
    user: User,
    *,
    page: int,
    page_size: int,
    filters: list[object],
    order_column: object,
    sort_order: str,
) -> tuple[list[ModelT], int]:
    statement = select(model).where(model.user_id == user.id, *filters)
    total = (
        db.scalar(select(func.count()).select_from(statement.order_by(None).subquery()))
        or 0
    )
    ordering = (
        order_column.desc().nullslast()
        if sort_order == "desc"
        else order_column.asc().nullslast()
    )
    rows = db.scalars(
        statement.order_by(ordering, model.id)
        .offset((page - 1) * page_size)
        .limit(page_size)
    ).all()
    return list(rows), total


def _record(
    db: Session, model: type[ModelT], user: User, record_id: UUID
) -> ModelT | None:
    return db.scalar(
        select(model).where(model.id == record_id, model.user_id == user.id)
    )


def _add_activities_for_status(
    db: Session,
    *,
    user: User,
    application_id: UUID,
    record_type: ActivityType,
    record_id: UUID,
    title: str,
    old_status: str,
    new_status: str,
    completed_statuses: set[str],
) -> None:
    if old_status == new_status:
        return
    if record_type is ActivityType.INTERVIEW:
        title = f"Interview {new_status.replace('_', ' ')}: {title}"
    elif new_status in completed_statuses:
        title = f"{record_type.value.title()} {new_status.replace('_', ' ')}: {title}"
    elif new_status not in completed_statuses:
        return
    old_label = old_status.replace("_", " ")
    new_label = new_status.replace("_", " ")
    _record_activity(
        db,
        user=user,
        application_id=application_id,
        type=record_type,
        title=title,
        description=f"Status changed from {old_label} to {new_label}.",
        related_entity_type=record_type.value,
        related_entity_id=record_id,
    )


def list_interviews(
    db: Session, user: User, application_id: UUID, *, page: int, page_size: int
) -> tuple[list[Interview], int] | None:
    if _owned_application(db, user, application_id) is None:
        return None
    return _list_records(
        db,
        Interview,
        user,
        page=page,
        page_size=page_size,
        filters=[Interview.application_id == application_id],
        order_column=Interview.scheduled_at,
        sort_order="asc",
    )


def create_interview(
    db: Session, user: User, application_id: UUID, payload: InterviewCreate
) -> Interview | None:
    application = _owned_application(db, user, application_id)
    if application is None:
        return None
    data = _enum_values(payload.model_dump())
    if data.get("meeting_url") is not None:
        data["meeting_url"] = str(payload.meeting_url)
    interview = Interview(user_id=user.id, application_id=application_id, **data)
    try:
        db.add(interview)
        db.flush()
        _record_activity(
            db,
            user=user,
            application_id=application_id,
            type=ActivityType.INTERVIEW,
            title=f"Interview scheduled: {interview.title}",
            description=None,
            related_entity_type="interview",
            related_entity_id=interview.id,
            event_at=interview.created_at,
        )
        _commit(db)
    except Exception:
        db.rollback()
        raise
    return _record(db, Interview, user, interview.id)


def get_interview(db: Session, user: User, interview_id: UUID) -> Interview | None:
    return _record(db, Interview, user, interview_id)


def update_interview(
    db: Session, user: User, interview: Interview, payload: InterviewUpdate
) -> Interview:
    old_status = interview.status
    data = _enum_values(payload.model_dump(exclude_unset=True))
    for field, value in data.items():
        if field == "meeting_url" and value is not None:
            value = str(value)
        setattr(interview, field, value)
    try:
        db.flush()
        _add_activities_for_status(
            db,
            user=user,
            application_id=interview.application_id,
            record_type=ActivityType.INTERVIEW,
            record_id=interview.id,
            title=interview.title,
            old_status=old_status,
            new_status=interview.status,
            completed_statuses={InterviewStatus.COMPLETED.value},
        )
        _commit(db)
    except Exception:
        db.rollback()
        raise
    return _record(db, Interview, user, interview.id) or interview


def delete_interview(db: Session, user: User, interview: Interview) -> None:
    _record_activity(
        db,
        user=user,
        application_id=interview.application_id,
        type=ActivityType.INTERVIEW,
        title=f"Interview deleted: {interview.title}",
        description=None,
        related_entity_type="interview",
        related_entity_id=interview.id,
    )
    db.delete(interview)
    _commit(db)


def list_assessments(
    db: Session, user: User, application_id: UUID, *, page: int, page_size: int
) -> tuple[list[Assessment], int] | None:
    if _owned_application(db, user, application_id) is None:
        return None
    return _list_records(
        db,
        Assessment,
        user,
        page=page,
        page_size=page_size,
        filters=[Assessment.application_id == application_id],
        order_column=Assessment.due_at,
        sort_order="asc",
    )


def create_assessment(
    db: Session, user: User, application_id: UUID, payload: AssessmentCreate
) -> Assessment | None:
    application = _owned_application(db, user, application_id)
    if application is None:
        return None
    data = _enum_values(payload.model_dump())
    for url_field in ("instructions_url", "submission_url"):
        if data.get(url_field) is not None:
            data[url_field] = str(data[url_field])
    assessment = Assessment(user_id=user.id, application_id=application_id, **data)
    try:
        db.add(assessment)
        db.flush()
        _record_activity(
            db,
            user=user,
            application_id=application_id,
            type=ActivityType.ASSESSMENT,
            title=f"Assessment created: {assessment.title}",
            description=None,
            related_entity_type="assessment",
            related_entity_id=assessment.id,
            event_at=assessment.created_at,
        )
        _commit(db)
    except Exception:
        db.rollback()
        raise
    return _record(db, Assessment, user, assessment.id)


def get_assessment(db: Session, user: User, assessment_id: UUID) -> Assessment | None:
    return _record(db, Assessment, user, assessment_id)


def update_assessment(
    db: Session, user: User, assessment: Assessment, payload: AssessmentUpdate
) -> Assessment:
    old_status = assessment.status
    data = _enum_values(payload.model_dump(exclude_unset=True))
    for field in ("instructions_url", "submission_url"):
        if data.get(field) is not None:
            data[field] = str(data[field])
    for field, value in data.items():
        setattr(assessment, field, value)
    effective_due_at = assessment.due_at
    effective_timezone = assessment.timezone
    if (effective_due_at is None) != (effective_timezone is None):
        raise ValueError("A due date and time zone must be provided together.")
    try:
        db.flush()
        _add_activities_for_status(
            db,
            user=user,
            application_id=assessment.application_id,
            record_type=ActivityType.ASSESSMENT,
            record_id=assessment.id,
            title=assessment.title,
            old_status=old_status,
            new_status=assessment.status,
            completed_statuses={
                AssessmentStatus.SUBMITTED.value,
                AssessmentStatus.COMPLETED.value,
            },
        )
        _commit(db)
    except Exception:
        db.rollback()
        raise
    return _record(db, Assessment, user, assessment.id) or assessment


def delete_assessment(db: Session, user: User, assessment: Assessment) -> None:
    _record_activity(
        db,
        user=user,
        application_id=assessment.application_id,
        type=ActivityType.ASSESSMENT,
        title=f"Assessment deleted: {assessment.title}",
        description=None,
        related_entity_type="assessment",
        related_entity_id=assessment.id,
    )
    db.delete(assessment)
    _commit(db)


def list_tasks(
    db: Session,
    user: User,
    *,
    page: int,
    page_size: int,
    status_filter: TaskStatus | None,
    priority: object | None,
    task_type: object | None,
    application_id: UUID | None,
    sort_by: str,
    sort_order: str,
    due: str | None = None,
    search: str | None = None,
) -> tuple[list[Task], int]:
    filters: list[object] = []
    if status_filter is not None:
        filters.append(Task.status == status_filter.value)
    if priority is not None:
        filters.append(Task.priority == priority.value)
    if task_type is not None:
        filters.append(Task.type == task_type.value)
    if application_id is not None:
        filters.append(Task.application_id == application_id)
    if search and search.strip():
        pattern = f"%{search.strip()}%"
        filters.append(
            or_(
                Task.title.ilike(pattern),
                Task.description.ilike(pattern),
            )
        )
    now = datetime.now(UTC)
    if due == "overdue":
        filters.extend(
            [
                Task.due_at < now,
                Task.status.notin_(
                    [TaskStatus.COMPLETED.value, TaskStatus.CANCELLED.value]
                ),
            ]
        )
    elif due == "upcoming":
        filters.extend(
            [
                Task.due_at >= now,
                Task.due_at <= now + timedelta(days=7),
                Task.status.notin_(
                    [TaskStatus.COMPLETED.value, TaskStatus.CANCELLED.value]
                ),
            ]
        )
    column = Task.due_at if sort_by == "due_at" else Task.created_at
    return _list_records(
        db,
        Task,
        user,
        page=page,
        page_size=page_size,
        filters=filters,
        order_column=column,
        sort_order=sort_order,
    )


def create_task(db: Session, user: User, payload: TaskCreate) -> Task | None:
    data = _enum_values(payload.model_dump())
    application_id = data.pop("application_id")
    if (
        application_id is not None
        and _owned_application(db, user, application_id) is None
    ):
        return None
    completed_at = (
        datetime.now(UTC) if data["status"] == TaskStatus.COMPLETED.value else None
    )
    task = Task(
        user_id=user.id,
        application_id=application_id,
        completed_at=completed_at,
        **data,
    )
    try:
        db.add(task)
        db.flush()
        _record_activity(
            db,
            user=user,
            application_id=application_id,
            type=ActivityType.TASK,
            title=f"Task created: {task.title}",
            description=None,
            related_entity_type="task",
            related_entity_id=task.id,
            event_at=task.created_at,
        )
        if completed_at is not None:
            _record_activity(
                db,
                user=user,
                application_id=application_id,
                type=ActivityType.TASK,
                title=task.title,
                description=None,
                related_entity_type="task",
                related_entity_id=task.id,
                event_at=completed_at,
            )
        _commit(db)
    except Exception:
        db.rollback()
        raise
    return _record(db, Task, user, task.id)


def get_task(db: Session, user: User, task_id: UUID) -> Task | None:
    return _record(db, Task, user, task_id)


def update_task(db: Session, user: User, task: Task, payload: TaskUpdate) -> Task:
    old_status = task.status
    data = _enum_values(payload.model_dump(exclude_unset=True))
    if "application_id" in data and data["application_id"] is not None:
        if _owned_application(db, user, data["application_id"]) is None:
            raise LookupError("Application not found")
    for field, value in data.items():
        setattr(task, field, value)
    if task.status == TaskStatus.COMPLETED.value:
        if old_status != TaskStatus.COMPLETED.value:
            task.completed_at = datetime.now(UTC)
    else:
        task.completed_at = None
    if (task.due_at is None) != (task.timezone is None):
        raise ValueError("A due date and time zone must be provided together.")
    try:
        db.flush()
        _add_activities_for_status(
            db,
            user=user,
            application_id=task.application_id,
            record_type=ActivityType.TASK,
            record_id=task.id,
            title=task.title,
            old_status=old_status,
            new_status=task.status,
            completed_statuses={TaskStatus.COMPLETED.value},
        )
        _commit(db)
    except Exception:
        db.rollback()
        raise
    return _record(db, Task, user, task.id) or task


def delete_task(db: Session, user: User, task: Task) -> None:
    if task.application_id is not None:
        _record_activity(
            db,
            user=user,
            application_id=task.application_id,
            type=ActivityType.TASK,
            title=f"Task deleted: {task.title}",
            description=None,
            related_entity_type="task",
            related_entity_id=task.id,
        )
    db.delete(task)
    _commit(db)


def list_contacts(
    db: Session, user: User, *, page: int, page_size: int, search: str | None
) -> tuple[list[Contact], int]:
    filters: list[object] = []
    if search:
        pattern = f"%{search.strip()}%"
        filters.append(
            or_(
                Contact.full_name.ilike(pattern),
                Contact.company_name.ilike(pattern),
                Contact.email.ilike(pattern),
                Contact.role.ilike(pattern),
            )
        )
    return _list_records(
        db,
        Contact,
        user,
        page=page,
        page_size=page_size,
        filters=filters,
        order_column=Contact.full_name,
        sort_order="asc",
    )


def _validate_company(
    db: Session, user: User, company_id: UUID | None
) -> Company | None:
    if company_id is None:
        return None
    return db.scalar(
        select(Company).where(
            Company.id == company_id,
            Company.user_id == user.id,
        )
    )


def _new_contact(db: Session, user: User, payload: ContactCreate) -> Contact | None:
    data = payload.model_dump()
    company_id = data.pop("company_id")
    company = _validate_company(db, user, company_id)
    if company_id is not None and company is None:
        return None
    data["email"] = str(data["email"]).lower() if data["email"] else None
    if data.get("linkedin_url") is not None:
        data["linkedin_url"] = str(data["linkedin_url"])
    if data.get("profile_url") is not None:
        data["profile_url"] = str(data["profile_url"])
    return Contact(user_id=user.id, company_id=company_id, **data)


def create_contact(db: Session, user: User, payload: ContactCreate) -> Contact | None:
    contact = _new_contact(db, user, payload)
    if contact is None:
        return None
    db.add(contact)
    _commit(db)
    return _record(db, Contact, user, contact.id)


def create_and_associate_contact(
    db: Session,
    user: User,
    application_id: UUID,
    payload: ContactCreate,
) -> Contact | None:
    if _owned_application(db, user, application_id) is None:
        return None
    contact = _new_contact(db, user, payload)
    if contact is None:
        return None
    try:
        db.add(contact)
        db.flush()
        db.add(
            ApplicationContact(
                application_id=application_id,
                contact_id=contact.id,
                user_id=user.id,
            )
        )
        _record_activity(
            db,
            user=user,
            application_id=application_id,
            type=ActivityType.CONTACT,
            title=f"Contact associated: {contact.full_name}",
            description=None,
            related_entity_type="contact",
            related_entity_id=contact.id,
        )
        _commit(db)
    except Exception:
        db.rollback()
        raise
    return _record(db, Contact, user, contact.id)


def get_contact(db: Session, user: User, contact_id: UUID) -> Contact | None:
    return _record(db, Contact, user, contact_id)


def update_contact(
    db: Session, user: User, contact: Contact, payload: ContactUpdate
) -> Contact:
    data = payload.model_dump(exclude_unset=True)
    if "company_id" in data:
        company = _validate_company(db, user, data["company_id"])
        if data["company_id"] is not None and company is None:
            raise LookupError("Company not found")
        contact.company_id = data["company_id"]
        if company is not None and "company_name" not in data:
            contact.company_name = company.name
    for field in ("linkedin_url", "profile_url"):
        if data.get(field) is not None:
            data[field] = str(data[field])
    if data.get("email") is not None:
        data["email"] = str(data["email"]).lower()
    for field, value in data.items():
        if field != "company_id":
            setattr(contact, field, value)
    _commit(db)
    return _record(db, Contact, user, contact.id) or contact


def delete_contact(db: Session, contact: Contact) -> None:
    db.delete(contact)
    _commit(db)


def list_application_contacts(
    db: Session, user: User, application_id: UUID
) -> list[tuple[Contact, datetime]] | None:
    if _owned_application(db, user, application_id) is None:
        return None
    rows = db.execute(
        select(Contact, ApplicationContact.created_at)
        .join(
            ApplicationContact,
            (ApplicationContact.contact_id == Contact.id)
            & (ApplicationContact.user_id == Contact.user_id),
        )
        .where(
            ApplicationContact.application_id == application_id,
            ApplicationContact.user_id == user.id,
        )
        .order_by(Contact.full_name)
    ).all()
    return [(contact, associated_at) for contact, associated_at in rows]


def associate_contact(
    db: Session, user: User, application_id: UUID, contact_id: UUID
) -> Contact | None:
    if _owned_application(db, user, application_id) is None:
        return None
    contact = _record(db, Contact, user, contact_id)
    if contact is None:
        return None
    association = db.get(ApplicationContact, (application_id, contact_id))
    if association is None:
        db.add(
            ApplicationContact(
                application_id=application_id,
                contact_id=contact_id,
                user_id=user.id,
            )
        )
        _record_activity(
            db,
            user=user,
            application_id=application_id,
            type=ActivityType.CONTACT,
            title=f"Contact associated: {contact.full_name}",
            description=None,
            related_entity_type="contact",
            related_entity_id=contact.id,
        )
        _commit(db)
    return contact


def disassociate_contact(
    db: Session, user: User, application_id: UUID, contact_id: UUID
) -> bool | None:
    if _owned_application(db, user, application_id) is None:
        return None
    association = db.get(ApplicationContact, (application_id, contact_id))
    if association is None or association.user_id != user.id:
        return False
    contact = _record(db, Contact, user, contact_id)
    if contact is not None:
        _record_activity(
            db,
            user=user,
            application_id=application_id,
            type=ActivityType.CONTACT,
            title=f"Contact removed: {contact.full_name}",
            description="The contact record was kept.",
            related_entity_type="contact",
            related_entity_id=contact.id,
        )
    db.delete(association)
    _commit(db)
    return True


def list_contact_applications(
    db: Session, user: User, contact_id: UUID, *, page: int, page_size: int
) -> tuple[list[Application], int] | None:
    if _record(db, Contact, user, contact_id) is None:
        return None
    statement = (
        select(Application)
        .options(joinedload(Application.company))
        .join(
            ApplicationContact,
            (ApplicationContact.application_id == Application.id)
            & (ApplicationContact.user_id == Application.user_id),
        )
        .where(
            ApplicationContact.contact_id == contact_id,
            ApplicationContact.user_id == user.id,
            Application.user_id == user.id,
        )
    )
    total = (
        db.scalar(select(func.count()).select_from(statement.order_by(None).subquery()))
        or 0
    )
    rows = (
        db.scalars(
            statement.order_by(Application.updated_at.desc(), Application.id)
            .offset((page - 1) * page_size)
            .limit(page_size)
        )
        .unique()
        .all()
    )
    return list(rows), total


def list_application_activities(
    db: Session,
    user: User,
    application_id: UUID,
    *,
    page: int,
    page_size: int,
) -> tuple[list[dict[str, object]], int] | None:
    application = _owned_application(db, user, application_id)
    if application is None:
        return None

    activity_statement = select(Activity).where(
        Activity.user_id == user.id,
        Activity.application_id == application_id,
    )
    history_statement = select(ApplicationStatusHistory).where(
        ApplicationStatusHistory.user_id == user.id,
        ApplicationStatusHistory.application_id == application_id,
    )
    activity_count = (
        db.scalar(select(func.count()).select_from(activity_statement.subquery())) or 0
    )
    history_count = (
        db.scalar(select(func.count()).select_from(history_statement.subquery())) or 0
    )
    fetch_limit = page * page_size
    activity_rows = db.scalars(
        activity_statement.order_by(Activity.event_at.desc(), Activity.id).limit(
            fetch_limit
        )
    ).all()
    history_rows = db.scalars(
        history_statement.order_by(
            ApplicationStatusHistory.changed_at.desc(),
            ApplicationStatusHistory.id,
        ).limit(fetch_limit)
    ).all()
    events: list[dict[str, object]] = []
    for item in activity_rows:
        events.append(
            {
                "id": item.id,
                "application_id": application_id,
                "type": item.type,
                "title": item.title,
                "description": item.description,
                "related_entity_type": item.related_entity_type,
                "related_entity_id": item.related_entity_id,
                "event_at": item.event_at,
                "created_at": item.created_at,
            }
        )
    for item in history_rows:
        is_initial = item.previous_status is None
        events.append(
            {
                "id": item.id,
                "application_id": application_id,
                "type": "status",
                "title": (
                    "Application created"
                    if is_initial
                    else f"Status changed to {item.new_status.replace('_', ' ')}"
                ),
                "description": (
                    f"Initial status: {item.new_status.replace('_', ' ')}"
                    if is_initial
                    else (
                        f"Changed from {item.previous_status.replace('_', ' ')} "
                        f"to {item.new_status.replace('_', ' ')}"
                    )
                ),
                "related_entity_type": "status_history",
                "related_entity_id": item.id,
                "event_at": item.changed_at,
                "created_at": item.changed_at,
            }
        )
    events.sort(key=lambda event: (event["event_at"], str(event["id"])), reverse=True)
    start = (page - 1) * page_size
    return events[start : start + page_size], activity_count + history_count


def get_career_dashboard(db: Session, user: User) -> dict[str, object]:
    now = datetime.now(UTC)
    active_task_filter = Task.status.notin_(
        [TaskStatus.COMPLETED.value, TaskStatus.CANCELLED.value]
    )
    overdue_count = (
        db.scalar(
            select(func.count(Task.id)).where(
                Task.user_id == user.id,
                Task.due_at < now,
                active_task_filter,
            )
        )
        or 0
    )
    due_soon = list(
        db.scalars(
            select(Task)
            .where(
                Task.user_id == user.id,
                Task.due_at >= now - timedelta(days=1),
                Task.due_at <= now + timedelta(days=7),
                active_task_filter,
            )
            .order_by(Task.due_at, Task.id)
        ).all()
    )
    overdue_tasks = [task for task in due_soon if task.due_at and task.due_at < now][:5]
    tasks_due_today = []
    upcoming_tasks = []
    for task in due_soon:
        if task.due_at is None or task.timezone is None:
            continue
        due_local = task.due_at.astimezone(ZoneInfo(task.timezone))
        now_local = now.astimezone(ZoneInfo(task.timezone))
        if due_local.date() == now_local.date():
            tasks_due_today.append(task)
        elif now <= task.due_at <= now + timedelta(days=7):
            upcoming_tasks.append(task)
    upcoming_interviews = list(
        db.scalars(
            select(Interview)
            .where(
                Interview.user_id == user.id,
                Interview.status.in_(
                    [InterviewStatus.SCHEDULED.value, InterviewStatus.RESCHEDULED.value]
                ),
                Interview.scheduled_at >= now,
            )
            .order_by(Interview.scheduled_at, Interview.id)
            .limit(5)
        ).all()
    )
    upcoming_assessments = list(
        db.scalars(
            select(Assessment)
            .where(
                Assessment.user_id == user.id,
                Assessment.due_at >= now,
                Assessment.status.notin_(
                    [AssessmentStatus.COMPLETED.value, AssessmentStatus.CANCELLED.value]
                ),
            )
            .order_by(Assessment.due_at, Assessment.id)
            .limit(5)
        ).all()
    )
    today_count = len(tasks_due_today)
    return {
        "overdue_task_count": overdue_count,
        "tasks_due_today_count": today_count,
        "upcoming_task_count": len(upcoming_tasks),
        "overdue_tasks": overdue_tasks,
        "tasks_due_today": tasks_due_today[:5],
        "upcoming_tasks": upcoming_tasks[:5],
        "upcoming_interviews": upcoming_interviews,
        "upcoming_assessments": upcoming_assessments,
    }
