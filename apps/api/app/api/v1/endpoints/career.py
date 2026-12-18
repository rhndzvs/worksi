from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, Response, status

from app.api.dependencies import DatabaseSession, get_current_user, require_csrf
from app.core.career_types import (
    TaskPriority,
    TaskStatus,
    TaskType,
)
from app.models import (
    User,
    UserSession,
)
from app.schemas.applications import ApplicationRead
from app.schemas.career import (
    ActivityRead,
    ApplicationActivityRead,
    ApplicationContactRead,
    AssessmentCreate,
    AssessmentPageRead,
    AssessmentRead,
    AssessmentUpdate,
    ContactApplicationRead,
    ContactAssociationCreate,
    ContactCreate,
    ContactPageRead,
    ContactRead,
    ContactUpdate,
    InterviewCreate,
    InterviewPageRead,
    InterviewRead,
    InterviewUpdate,
    TaskCreate,
    TaskPageRead,
    TaskRead,
    TaskUpdate,
)
from app.services import career as career_service

application_router = APIRouter()
interview_router = APIRouter()
assessment_router = APIRouter()
task_router = APIRouter()
contact_router = APIRouter()


def _not_found(resource: str) -> HTTPException:
    return HTTPException(
        status_code=status.HTTP_404_NOT_FOUND,
        detail=f"{resource} not found",
    )


def _page_number(page: int, page_size: int) -> None:
    if page < 1 or page_size < 1 or page_size > 100:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Page must be positive and page size must be between 1 and 100.",
        )


@application_router.get(
    "/{application_id}/interviews",
    response_model=InterviewPageRead,
)
def list_application_interviews(
    application_id: UUID,
    db: DatabaseSession,
    user: Annotated[User, Depends(get_current_user)],
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
) -> InterviewPageRead:
    result = career_service.list_interviews(
        db, user, application_id, page=page, page_size=page_size
    )
    if result is None:
        raise _not_found("Application")
    items, total = result
    return InterviewPageRead(
        items=[InterviewRead.model_validate(item) for item in items],
        total=total,
        page=page,
        page_size=page_size,
    )


@application_router.post(
    "/{application_id}/interviews",
    response_model=InterviewRead,
    status_code=status.HTTP_201_CREATED,
)
def create_application_interview(
    application_id: UUID,
    payload: InterviewCreate,
    db: DatabaseSession,
    user: Annotated[User, Depends(get_current_user)],
    _session: Annotated[UserSession, Depends(require_csrf)],
) -> InterviewRead:
    interview = career_service.create_interview(db, user, application_id, payload)
    if interview is None:
        raise _not_found("Application")
    return InterviewRead.model_validate(interview)


@application_router.get(
    "/{application_id}/assessments",
    response_model=AssessmentPageRead,
)
def list_application_assessments(
    application_id: UUID,
    db: DatabaseSession,
    user: Annotated[User, Depends(get_current_user)],
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
) -> AssessmentPageRead:
    result = career_service.list_assessments(
        db, user, application_id, page=page, page_size=page_size
    )
    if result is None:
        raise _not_found("Application")
    items, total = result
    return AssessmentPageRead(
        items=[AssessmentRead.model_validate(item) for item in items],
        total=total,
        page=page,
        page_size=page_size,
    )


@application_router.post(
    "/{application_id}/assessments",
    response_model=AssessmentRead,
    status_code=status.HTTP_201_CREATED,
)
def create_application_assessment(
    application_id: UUID,
    payload: AssessmentCreate,
    db: DatabaseSession,
    user: Annotated[User, Depends(get_current_user)],
    _session: Annotated[UserSession, Depends(require_csrf)],
) -> AssessmentRead:
    assessment = career_service.create_assessment(db, user, application_id, payload)
    if assessment is None:
        raise _not_found("Application")
    return AssessmentRead.model_validate(assessment)


@application_router.get(
    "/{application_id}/contacts",
    response_model=list[ApplicationContactRead],
)
def list_application_contacts(
    application_id: UUID,
    db: DatabaseSession,
    user: Annotated[User, Depends(get_current_user)],
) -> list[ApplicationContactRead]:
    associations = career_service.list_application_contacts(db, user, application_id)
    if associations is None:
        raise _not_found("Application")
    return [
        ApplicationContactRead(
            contact=ContactRead.model_validate(contact),
            associated_at=associated_at,
        )
        for contact, associated_at in associations
    ]


@application_router.post(
    "/{application_id}/contacts",
    response_model=ContactRead,
    status_code=status.HTTP_201_CREATED,
)
def associate_application_contact(
    application_id: UUID,
    payload: ContactAssociationCreate,
    db: DatabaseSession,
    user: Annotated[User, Depends(get_current_user)],
    _session: Annotated[UserSession, Depends(require_csrf)],
) -> ContactRead:
    contact = career_service.associate_contact(
        db, user, application_id, payload.contact_id
    )
    if contact is None:
        raise _not_found("Application or contact")
    return ContactRead.model_validate(contact)


@application_router.post(
    "/{application_id}/contacts/create",
    response_model=ContactRead,
    status_code=status.HTTP_201_CREATED,
)
def create_and_associate_application_contact(
    application_id: UUID,
    payload: ContactCreate,
    db: DatabaseSession,
    user: Annotated[User, Depends(get_current_user)],
    _session: Annotated[UserSession, Depends(require_csrf)],
) -> ContactRead:
    contact = career_service.create_and_associate_contact(
        db, user, application_id, payload
    )
    if contact is None:
        raise _not_found("Application or company")
    return ContactRead.model_validate(contact)


@application_router.delete(
    "/{application_id}/contacts/{contact_id}",
    status_code=status.HTTP_204_NO_CONTENT,
)
def disassociate_application_contact(
    application_id: UUID,
    contact_id: UUID,
    db: DatabaseSession,
    user: Annotated[User, Depends(get_current_user)],
    _session: Annotated[UserSession, Depends(require_csrf)],
) -> Response:
    removed = career_service.disassociate_contact(db, user, application_id, contact_id)
    if removed is None:
        raise _not_found("Application")
    if not removed:
        raise _not_found("Application contact association")
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@application_router.get(
    "/{application_id}/activities",
    response_model=ApplicationActivityRead,
)
def list_application_activities(
    application_id: UUID,
    db: DatabaseSession,
    user: Annotated[User, Depends(get_current_user)],
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=50, ge=1, le=100),
) -> ApplicationActivityRead:
    result = career_service.list_application_activities(
        db,
        user,
        application_id,
        page=page,
        page_size=page_size,
    )
    if result is None:
        raise _not_found("Application")
    events, total = result
    return ApplicationActivityRead(
        events=[ActivityRead.model_validate(event) for event in events],
        page=page,
        page_size=page_size,
        total=total,
    )


@interview_router.get("/{interview_id}", response_model=InterviewRead)
def read_interview(
    interview_id: UUID,
    db: DatabaseSession,
    user: Annotated[User, Depends(get_current_user)],
) -> InterviewRead:
    interview = career_service.get_interview(db, user, interview_id)
    if interview is None:
        raise _not_found("Interview")
    return InterviewRead.model_validate(interview)


@interview_router.patch("/{interview_id}", response_model=InterviewRead)
def update_interview(
    interview_id: UUID,
    payload: InterviewUpdate,
    db: DatabaseSession,
    user: Annotated[User, Depends(get_current_user)],
    _session: Annotated[UserSession, Depends(require_csrf)],
) -> InterviewRead:
    interview = career_service.get_interview(db, user, interview_id)
    if interview is None:
        raise _not_found("Interview")
    updated = career_service.update_interview(db, user, interview, payload)
    return InterviewRead.model_validate(updated)


@interview_router.delete("/{interview_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_interview(
    interview_id: UUID,
    db: DatabaseSession,
    user: Annotated[User, Depends(get_current_user)],
    _session: Annotated[UserSession, Depends(require_csrf)],
) -> Response:
    interview = career_service.get_interview(db, user, interview_id)
    if interview is None:
        raise _not_found("Interview")
    career_service.delete_interview(db, user, interview)
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@assessment_router.get("/{assessment_id}", response_model=AssessmentRead)
def read_assessment(
    assessment_id: UUID,
    db: DatabaseSession,
    user: Annotated[User, Depends(get_current_user)],
) -> AssessmentRead:
    assessment = career_service.get_assessment(db, user, assessment_id)
    if assessment is None:
        raise _not_found("Assessment")
    return AssessmentRead.model_validate(assessment)


@assessment_router.patch("/{assessment_id}", response_model=AssessmentRead)
def update_assessment(
    assessment_id: UUID,
    payload: AssessmentUpdate,
    db: DatabaseSession,
    user: Annotated[User, Depends(get_current_user)],
    _session: Annotated[UserSession, Depends(require_csrf)],
) -> AssessmentRead:
    assessment = career_service.get_assessment(db, user, assessment_id)
    if assessment is None:
        raise _not_found("Assessment")
    try:
        updated = career_service.update_assessment(db, user, assessment, payload)
    except ValueError as error:
        raise HTTPException(status_code=422, detail=str(error)) from error
    return AssessmentRead.model_validate(updated)


@assessment_router.delete("/{assessment_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_assessment(
    assessment_id: UUID,
    db: DatabaseSession,
    user: Annotated[User, Depends(get_current_user)],
    _session: Annotated[UserSession, Depends(require_csrf)],
) -> Response:
    assessment = career_service.get_assessment(db, user, assessment_id)
    if assessment is None:
        raise _not_found("Assessment")
    career_service.delete_assessment(db, user, assessment)
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@task_router.get("", response_model=TaskPageRead)
def list_tasks(
    db: DatabaseSession,
    user: Annotated[User, Depends(get_current_user)],
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    status_filter: TaskStatus | None = Query(default=None, alias="status"),
    priority: TaskPriority | None = None,
    task_type: TaskType | None = Query(default=None, alias="type"),
    application_id: UUID | None = None,
    due: str | None = Query(default=None, pattern="^(overdue|upcoming)$"),
    search: str | None = Query(default=None, max_length=160),
    sort_by: str = Query(default="due_at", pattern="^(due_at|created_at)$"),
    sort_order: str = Query(default="asc", pattern="^(asc|desc)$"),
) -> TaskPageRead:
    tasks, total = career_service.list_tasks(
        db,
        user,
        page=page,
        page_size=page_size,
        status_filter=status_filter,
        priority=priority,
        task_type=task_type,
        application_id=application_id,
        sort_by=sort_by,
        sort_order=sort_order,
        due=due,
        search=search,
    )
    return TaskPageRead(
        items=[TaskRead.model_validate(task) for task in tasks],
        total=total,
        page=page,
        page_size=page_size,
    )


@task_router.post("", response_model=TaskRead, status_code=status.HTTP_201_CREATED)
def create_task(
    payload: TaskCreate,
    db: DatabaseSession,
    user: Annotated[User, Depends(get_current_user)],
    _session: Annotated[UserSession, Depends(require_csrf)],
) -> TaskRead:
    task = career_service.create_task(db, user, payload)
    if task is None:
        raise _not_found("Application")
    return TaskRead.model_validate(task)


@task_router.get("/{task_id}", response_model=TaskRead)
def read_task(
    task_id: UUID,
    db: DatabaseSession,
    user: Annotated[User, Depends(get_current_user)],
) -> TaskRead:
    task = career_service.get_task(db, user, task_id)
    if task is None:
        raise _not_found("Task")
    return TaskRead.model_validate(task)


@task_router.patch("/{task_id}", response_model=TaskRead)
def update_task(
    task_id: UUID,
    payload: TaskUpdate,
    db: DatabaseSession,
    user: Annotated[User, Depends(get_current_user)],
    _session: Annotated[UserSession, Depends(require_csrf)],
) -> TaskRead:
    task = career_service.get_task(db, user, task_id)
    if task is None:
        raise _not_found("Task")
    try:
        updated = career_service.update_task(db, user, task, payload)
    except LookupError as error:
        raise _not_found("Application") from error
    except ValueError as error:
        raise HTTPException(status_code=422, detail=str(error)) from error
    return TaskRead.model_validate(updated)


@task_router.delete("/{task_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_task(
    task_id: UUID,
    db: DatabaseSession,
    user: Annotated[User, Depends(get_current_user)],
    _session: Annotated[UserSession, Depends(require_csrf)],
) -> Response:
    task = career_service.get_task(db, user, task_id)
    if task is None:
        raise _not_found("Task")
    career_service.delete_task(db, user, task)
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@contact_router.get("", response_model=ContactPageRead)
def list_contacts(
    db: DatabaseSession,
    user: Annotated[User, Depends(get_current_user)],
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    search: str | None = Query(default=None, max_length=160),
) -> ContactPageRead:
    contacts, total = career_service.list_contacts(
        db, user, page=page, page_size=page_size, search=search
    )
    return ContactPageRead(
        items=[ContactRead.model_validate(contact) for contact in contacts],
        total=total,
        page=page,
        page_size=page_size,
    )


@contact_router.post(
    "",
    response_model=ContactRead,
    status_code=status.HTTP_201_CREATED,
)
def create_contact(
    payload: ContactCreate,
    db: DatabaseSession,
    user: Annotated[User, Depends(get_current_user)],
    _session: Annotated[UserSession, Depends(require_csrf)],
) -> ContactRead:
    contact = career_service.create_contact(db, user, payload)
    if contact is None:
        raise _not_found("Company")
    return ContactRead.model_validate(contact)


@contact_router.get("/{contact_id}", response_model=ContactRead)
def read_contact(
    contact_id: UUID,
    db: DatabaseSession,
    user: Annotated[User, Depends(get_current_user)],
) -> ContactRead:
    contact = career_service.get_contact(db, user, contact_id)
    if contact is None:
        raise _not_found("Contact")
    return ContactRead.model_validate(contact)


@contact_router.patch("/{contact_id}", response_model=ContactRead)
def update_contact(
    contact_id: UUID,
    payload: ContactUpdate,
    db: DatabaseSession,
    user: Annotated[User, Depends(get_current_user)],
    _session: Annotated[UserSession, Depends(require_csrf)],
) -> ContactRead:
    contact = career_service.get_contact(db, user, contact_id)
    if contact is None:
        raise _not_found("Contact")
    try:
        updated = career_service.update_contact(db, user, contact, payload)
    except LookupError as error:
        raise _not_found("Company") from error
    return ContactRead.model_validate(updated)


@contact_router.delete("/{contact_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_contact(
    contact_id: UUID,
    db: DatabaseSession,
    user: Annotated[User, Depends(get_current_user)],
    _session: Annotated[UserSession, Depends(require_csrf)],
) -> Response:
    contact = career_service.get_contact(db, user, contact_id)
    if contact is None:
        raise _not_found("Contact")
    career_service.delete_contact(db, contact)
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@contact_router.get(
    "/{contact_id}/applications",
    response_model=ContactApplicationRead,
)
def list_contact_applications(
    contact_id: UUID,
    db: DatabaseSession,
    user: Annotated[User, Depends(get_current_user)],
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
) -> ContactApplicationRead:
    result = career_service.list_contact_applications(
        db, user, contact_id, page=page, page_size=page_size
    )
    if result is None:
        raise _not_found("Contact")
    applications, total = result
    return ContactApplicationRead(
        items=[ApplicationRead.model_validate(item) for item in applications],
        total=total,
        page=page,
        page_size=page_size,
    )
