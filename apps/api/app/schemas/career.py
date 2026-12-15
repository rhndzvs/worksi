from datetime import UTC, datetime
from typing import Self
from uuid import UUID
from zoneinfo import ZoneInfo, ZoneInfoNotFoundError

from pydantic import (
    AnyHttpUrl,
    BaseModel,
    ConfigDict,
    EmailStr,
    Field,
    computed_field,
    field_validator,
    model_validator,
)

from app.core.career_types import (
    AssessmentStatus,
    AssessmentType,
    InterviewFormat,
    InterviewStatus,
    InterviewType,
    TaskPriority,
    TaskStatus,
    TaskType,
)
from app.schemas.applications import ApplicationRead


def _validate_timezone(value: str | None) -> str | None:
    if value is None:
        return None
    try:
        ZoneInfo(value)
    except (ValueError, ZoneInfoNotFoundError) as error:
        raise ValueError("Use a valid IANA time zone.") from error
    return value


def _validate_aware_datetime(value: datetime | None) -> datetime | None:
    if value is not None and value.utcoffset() is None:
        raise ValueError("Date and time must include a UTC offset.")
    return value


class InterviewFields(BaseModel):
    title: str = Field(min_length=1, max_length=160)
    type: InterviewType
    scheduled_at: datetime
    timezone: str = Field(min_length=1, max_length=64)
    duration_minutes: int = Field(gt=0, le=1440)
    format: InterviewFormat = InterviewFormat.NOT_SPECIFIED
    meeting_url: AnyHttpUrl | None = None
    location: str | None = Field(default=None, max_length=240)
    interviewer_name: str | None = Field(default=None, max_length=160)
    interviewer_contact: str | None = Field(default=None, max_length=254)
    status: InterviewStatus = InterviewStatus.SCHEDULED
    outcome: str | None = Field(default=None, max_length=500)
    notes: str | None = None

    @field_validator(
        "title", "location", "interviewer_name", "interviewer_contact", mode="before"
    )
    @classmethod
    def trim_strings(cls, value: object) -> object:
        return value.strip() if isinstance(value, str) else value

    @field_validator("scheduled_at")
    @classmethod
    def require_offset(cls, value: datetime) -> datetime:
        result = _validate_aware_datetime(value)
        assert result is not None
        return result

    @field_validator("timezone")
    @classmethod
    def validate_timezone(cls, value: str) -> str:
        result = _validate_timezone(value)
        assert result is not None
        return result


class InterviewCreate(InterviewFields):
    pass


class InterviewUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=1, max_length=160)
    type: InterviewType | None = None
    scheduled_at: datetime | None = None
    timezone: str | None = Field(default=None, min_length=1, max_length=64)
    duration_minutes: int | None = Field(default=None, gt=0, le=1440)
    format: InterviewFormat | None = None
    meeting_url: AnyHttpUrl | None = None
    location: str | None = Field(default=None, max_length=240)
    interviewer_name: str | None = Field(default=None, max_length=160)
    interviewer_contact: str | None = Field(default=None, max_length=254)
    status: InterviewStatus | None = None
    outcome: str | None = Field(default=None, max_length=500)
    notes: str | None = None

    @field_validator(
        "title", "location", "interviewer_name", "interviewer_contact", mode="before"
    )
    @classmethod
    def trim_strings(cls, value: object) -> object:
        return value.strip() if isinstance(value, str) else value

    @field_validator("scheduled_at")
    @classmethod
    def validate_scheduled_at(cls, value: datetime | None) -> datetime | None:
        return _validate_aware_datetime(value)

    @field_validator("timezone")
    @classmethod
    def validate_timezone(cls, value: str | None) -> str | None:
        return _validate_timezone(value)

    @model_validator(mode="after")
    def require_updates(self) -> Self:
        if not self.model_fields_set:
            raise ValueError("At least one interview field is required.")
        if "title" in self.model_fields_set and self.title is None:
            raise ValueError("Title cannot be null.")
        if "scheduled_at" in self.model_fields_set and self.scheduled_at is None:
            raise ValueError("Scheduled date cannot be null.")
        if "timezone" in self.model_fields_set and self.timezone is None:
            raise ValueError("Time zone cannot be null.")
        if (
            "duration_minutes" in self.model_fields_set
            and self.duration_minutes is None
        ):
            raise ValueError("Duration cannot be null.")
        if "type" in self.model_fields_set and self.type is None:
            raise ValueError("Interview type cannot be null.")
        return self


class InterviewRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    application_id: UUID
    title: str
    type: InterviewType
    scheduled_at: datetime
    timezone: str
    duration_minutes: int
    format: InterviewFormat
    meeting_url: str | None
    location: str | None
    interviewer_name: str | None
    interviewer_contact: str | None
    status: InterviewStatus
    outcome: str | None
    notes: str | None
    created_at: datetime
    updated_at: datetime


class AssessmentFields(BaseModel):
    title: str = Field(min_length=1, max_length=160)
    type: AssessmentType
    description: str | None = None
    instructions_url: AnyHttpUrl | None = None
    due_at: datetime | None = None
    timezone: str | None = Field(default=None, min_length=1, max_length=64)
    submission_url: AnyHttpUrl | None = None
    status: AssessmentStatus = AssessmentStatus.NOT_STARTED
    result: str | None = Field(default=None, max_length=500)
    notes: str | None = None

    @field_validator("title", mode="before")
    @classmethod
    def trim_title(cls, value: object) -> object:
        return value.strip() if isinstance(value, str) else value

    @field_validator("due_at")
    @classmethod
    def require_offset(cls, value: datetime | None) -> datetime | None:
        return _validate_aware_datetime(value)

    @field_validator("timezone")
    @classmethod
    def validate_timezone(cls, value: str | None) -> str | None:
        return _validate_timezone(value)

    @model_validator(mode="after")
    def validate_due_timezone(self) -> Self:
        if (self.due_at is None) != (self.timezone is None):
            raise ValueError("A due date and time zone must be provided together.")
        return self


class AssessmentCreate(AssessmentFields):
    pass


class AssessmentUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=1, max_length=160)
    type: AssessmentType | None = None
    description: str | None = None
    instructions_url: AnyHttpUrl | None = None
    due_at: datetime | None = None
    timezone: str | None = Field(default=None, min_length=1, max_length=64)
    submission_url: AnyHttpUrl | None = None
    status: AssessmentStatus | None = None
    result: str | None = Field(default=None, max_length=500)
    notes: str | None = None

    @field_validator("title", mode="before")
    @classmethod
    def trim_title(cls, value: object) -> object:
        return value.strip() if isinstance(value, str) else value

    @field_validator("due_at")
    @classmethod
    def require_offset(cls, value: datetime | None) -> datetime | None:
        return _validate_aware_datetime(value)

    @field_validator("timezone")
    @classmethod
    def validate_timezone(cls, value: str | None) -> str | None:
        return _validate_timezone(value)

    @model_validator(mode="after")
    def validate_update(self) -> Self:
        if not self.model_fields_set:
            raise ValueError("At least one assessment field is required.")
        if "title" in self.model_fields_set and self.title is None:
            raise ValueError("Title cannot be null.")
        if "type" in self.model_fields_set and self.type is None:
            raise ValueError("Assessment type cannot be null.")
        return self


class AssessmentRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    application_id: UUID
    title: str
    type: AssessmentType
    description: str | None
    instructions_url: str | None
    due_at: datetime | None
    timezone: str | None
    submission_url: str | None
    status: AssessmentStatus
    result: str | None
    notes: str | None
    created_at: datetime
    updated_at: datetime


class TaskFields(BaseModel):
    title: str = Field(min_length=1, max_length=200)
    description: str | None = None
    type: TaskType
    priority: TaskPriority = TaskPriority.MEDIUM
    due_at: datetime | None = None
    timezone: str | None = Field(default=None, min_length=1, max_length=64)
    status: TaskStatus = TaskStatus.PENDING

    @field_validator("title", mode="before")
    @classmethod
    def trim_title(cls, value: object) -> object:
        return value.strip() if isinstance(value, str) else value

    @field_validator("due_at")
    @classmethod
    def require_offset(cls, value: datetime | None) -> datetime | None:
        return _validate_aware_datetime(value)

    @field_validator("timezone")
    @classmethod
    def validate_timezone(cls, value: str | None) -> str | None:
        return _validate_timezone(value)

    @model_validator(mode="after")
    def validate_due_timezone(self) -> Self:
        if (self.due_at is None) != (self.timezone is None):
            raise ValueError("A due date and time zone must be provided together.")
        return self


class TaskCreate(TaskFields):
    application_id: UUID | None = None


class TaskUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=1, max_length=200)
    description: str | None = None
    type: TaskType | None = None
    priority: TaskPriority | None = None
    due_at: datetime | None = None
    timezone: str | None = Field(default=None, min_length=1, max_length=64)
    status: TaskStatus | None = None
    application_id: UUID | None = None

    @field_validator("title", mode="before")
    @classmethod
    def trim_title(cls, value: object) -> object:
        return value.strip() if isinstance(value, str) else value

    @field_validator("due_at")
    @classmethod
    def require_offset(cls, value: datetime | None) -> datetime | None:
        return _validate_aware_datetime(value)

    @field_validator("timezone")
    @classmethod
    def validate_timezone(cls, value: str | None) -> str | None:
        return _validate_timezone(value)

    @model_validator(mode="after")
    def validate_update(self) -> Self:
        if not self.model_fields_set:
            raise ValueError("At least one task field is required.")
        if "title" in self.model_fields_set and self.title is None:
            raise ValueError("Title cannot be null.")
        if "type" in self.model_fields_set and self.type is None:
            raise ValueError("Task type cannot be null.")
        if "priority" in self.model_fields_set and self.priority is None:
            raise ValueError("Priority cannot be null.")
        return self


class TaskRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    application_id: UUID | None
    title: str
    description: str | None
    type: TaskType
    priority: TaskPriority
    due_at: datetime | None
    timezone: str | None
    status: TaskStatus
    completed_at: datetime | None
    created_at: datetime
    updated_at: datetime

    @computed_field
    @property
    def overdue(self) -> bool:
        if self.status in {TaskStatus.COMPLETED, TaskStatus.CANCELLED}:
            return False
        now = datetime.now(UTC)
        due_at = self.due_at
        if due_at is None:
            return False
        if due_at.tzinfo is None:
            due_at = due_at.replace(tzinfo=UTC)
        return due_at < now

    @computed_field
    @property
    def due_today(self) -> bool:
        if self.status in {TaskStatus.COMPLETED, TaskStatus.CANCELLED}:
            return False
        if self.due_at is None or self.timezone is None:
            return False
        now = datetime.now(UTC)
        due_at = self.due_at
        if due_at.tzinfo is None:
            due_at = due_at.replace(tzinfo=UTC)
        zone = ZoneInfo(self.timezone)
        return due_at.astimezone(zone).date() == now.astimezone(zone).date()


class ContactCreate(BaseModel):
    full_name: str = Field(min_length=1, max_length=160)
    role: str | None = Field(default=None, max_length=160)
    company_id: UUID | None = None
    company_name: str | None = Field(default=None, max_length=160)
    email: EmailStr | None = None
    phone: str | None = Field(default=None, max_length=40)
    linkedin_url: AnyHttpUrl | None = None
    profile_url: AnyHttpUrl | None = None
    notes: str | None = None

    @field_validator("full_name", "role", "company_name", "phone", mode="before")
    @classmethod
    def trim_strings(cls, value: object) -> object:
        return value.strip() if isinstance(value, str) else value


class ContactUpdate(BaseModel):
    full_name: str | None = Field(default=None, min_length=1, max_length=160)
    role: str | None = Field(default=None, max_length=160)
    company_id: UUID | None = None
    company_name: str | None = Field(default=None, max_length=160)
    email: EmailStr | None = None
    phone: str | None = Field(default=None, max_length=40)
    linkedin_url: AnyHttpUrl | None = None
    profile_url: AnyHttpUrl | None = None
    notes: str | None = None

    @field_validator("full_name", "role", "company_name", "phone", mode="before")
    @classmethod
    def trim_strings(cls, value: object) -> object:
        return value.strip() if isinstance(value, str) else value

    @model_validator(mode="after")
    def validate_update(self) -> Self:
        if not self.model_fields_set:
            raise ValueError("At least one contact field is required.")
        if "full_name" in self.model_fields_set and self.full_name is None:
            raise ValueError("Full name cannot be null.")
        return self


class ContactRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    full_name: str
    role: str | None
    company_id: UUID | None
    company_name: str | None
    email: str | None
    phone: str | None
    linkedin_url: str | None
    profile_url: str | None
    notes: str | None
    created_at: datetime
    updated_at: datetime


class ApplicationContactRead(BaseModel):
    contact: ContactRead
    associated_at: datetime


class ActivityRead(BaseModel):
    id: UUID
    application_id: UUID
    type: str
    title: str
    description: str | None
    related_entity_type: str | None
    related_entity_id: UUID | None
    event_at: datetime
    created_at: datetime


class ApplicationActivityRead(BaseModel):
    events: list[ActivityRead]
    page: int
    page_size: int
    total: int


class ResourcePageRead(BaseModel):
    items: list[TaskRead | InterviewRead | AssessmentRead | ContactRead]
    total: int
    page: int
    page_size: int


class InterviewPageRead(BaseModel):
    items: list[InterviewRead]
    total: int
    page: int
    page_size: int


class AssessmentPageRead(BaseModel):
    items: list[AssessmentRead]
    total: int
    page: int
    page_size: int


class TaskPageRead(BaseModel):
    items: list[TaskRead]
    total: int
    page: int
    page_size: int


class ContactPageRead(BaseModel):
    items: list[ContactRead]
    total: int
    page: int
    page_size: int


class ContactApplicationRead(BaseModel):
    items: list[ApplicationRead]
    total: int
    page: int
    page_size: int


class ContactAssociationCreate(BaseModel):
    contact_id: UUID
