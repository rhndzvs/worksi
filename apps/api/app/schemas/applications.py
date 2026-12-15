from datetime import date, datetime
from decimal import Decimal
from typing import Self
from uuid import UUID

from pydantic import (
    AnyHttpUrl,
    BaseModel,
    ConfigDict,
    Field,
    field_validator,
    model_validator,
)

from app.core.application_types import (
    ApplicationStatus,
    EmploymentType,
    WorkArrangement,
)


class CompanyCreate(BaseModel):
    name: str = Field(min_length=1, max_length=160)
    website: AnyHttpUrl | None = None
    location: str | None = Field(default=None, max_length=160)

    @field_validator("name", "location", mode="before")
    @classmethod
    def trim_optional_strings(cls, value: object) -> object:
        return value.strip() if isinstance(value, str) else value


class CompanyRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    name: str
    website: str | None
    location: str | None
    created_at: datetime
    updated_at: datetime


class ApplicationFields(BaseModel):
    company_name: str = Field(min_length=1, max_length=160)
    company_website: AnyHttpUrl | None = None
    company_location: str | None = Field(default=None, max_length=160)
    job_title: str = Field(min_length=1, max_length=160)
    employment_type: EmploymentType
    work_arrangement: WorkArrangement = WorkArrangement.NOT_SPECIFIED
    job_location: str | None = Field(default=None, max_length=160)
    job_posting_url: AnyHttpUrl | None = None
    salary_min: Decimal | None = Field(
        default=None, ge=0, max_digits=12, decimal_places=2
    )
    salary_max: Decimal | None = Field(
        default=None, ge=0, max_digits=12, decimal_places=2
    )
    salary_currency: str = Field(default="USD", pattern=r"^[A-Z]{3}$")
    status: ApplicationStatus = ApplicationStatus.SAVED
    date_saved: date | None = None
    date_applied: date | None = None
    next_action: str | None = Field(default=None, max_length=200)
    notes: str | None = None

    @field_validator(
        "company_name",
        "company_location",
        "job_title",
        "job_location",
        "next_action",
        mode="before",
    )
    @classmethod
    def trim_strings(cls, value: object) -> object:
        return value.strip() if isinstance(value, str) else value

    @model_validator(mode="after")
    def validate_salary_range(self) -> Self:
        if (
            self.salary_min is not None
            and self.salary_max is not None
            and self.salary_min > self.salary_max
        ):
            raise ValueError("Minimum salary cannot exceed maximum salary")
        return self


class ApplicationCreate(ApplicationFields):
    pass


class ApplicationUpdate(BaseModel):
    company_name: str | None = Field(default=None, min_length=1, max_length=160)
    company_website: AnyHttpUrl | None = None
    company_location: str | None = Field(default=None, max_length=160)
    job_title: str | None = Field(default=None, min_length=1, max_length=160)
    employment_type: EmploymentType | None = None
    work_arrangement: WorkArrangement | None = None
    job_location: str | None = Field(default=None, max_length=160)
    job_posting_url: AnyHttpUrl | None = None
    salary_min: Decimal | None = Field(
        default=None, ge=0, max_digits=12, decimal_places=2
    )
    salary_max: Decimal | None = Field(
        default=None, ge=0, max_digits=12, decimal_places=2
    )
    salary_currency: str | None = Field(default=None, pattern=r"^[A-Z]{3}$")
    status: ApplicationStatus | None = None
    date_saved: date | None = None
    date_applied: date | None = None
    next_action: str | None = Field(default=None, max_length=200)
    notes: str | None = None

    @field_validator(
        "company_name",
        "company_location",
        "job_title",
        "job_location",
        "next_action",
        mode="before",
    )
    @classmethod
    def trim_strings(cls, value: object) -> object:
        if value is None:
            return None
        return value.strip() if isinstance(value, str) else value

    @model_validator(mode="after")
    def validate_update(self) -> Self:
        if not self.model_fields_set:
            raise ValueError("At least one application field is required")
        for field in (
            "company_name",
            "job_title",
            "employment_type",
            "work_arrangement",
            "salary_currency",
            "status",
            "date_saved",
        ):
            if field in self.model_fields_set and getattr(self, field) is None:
                field_name = field.replace("_", " ").capitalize()
                raise ValueError(f"{field_name} cannot be null")
        if (
            self.salary_min is not None
            and self.salary_max is not None
            and self.salary_min > self.salary_max
        ):
            raise ValueError("Minimum salary cannot exceed maximum salary")
        return self


class ApplicationRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    company: CompanyRead
    job_title: str
    employment_type: EmploymentType
    work_arrangement: WorkArrangement
    job_location: str | None
    job_posting_url: str | None
    salary_min: Decimal | None
    salary_max: Decimal | None
    salary_currency: str
    status: ApplicationStatus
    date_saved: date
    date_applied: date | None
    next_action: str | None
    notes: str | None
    created_at: datetime
    updated_at: datetime


class ApplicationStatusHistoryRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    previous_status: ApplicationStatus | None
    new_status: ApplicationStatus
    changed_at: datetime
    changed_by_user_id: UUID


class ApplicationListRead(BaseModel):
    items: list[ApplicationRead]
    total: int
    page: int
    page_size: int
    status_counts: dict[ApplicationStatus, int]


class CompanyListRead(BaseModel):
    items: list[CompanyRead]
