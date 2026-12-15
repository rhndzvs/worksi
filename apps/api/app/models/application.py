from __future__ import annotations

from datetime import UTC, date, datetime
from decimal import Decimal
from typing import TYPE_CHECKING
from uuid import UUID, uuid4

from sqlalchemy import (
    CheckConstraint,
    Date,
    DateTime,
    ForeignKey,
    ForeignKeyConstraint,
    Index,
    Numeric,
    String,
    Text,
    UniqueConstraint,
    Uuid,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.application_types import (
    ApplicationStatus,
    EmploymentType,
    WorkArrangement,
)
from app.db.base import Base

if TYPE_CHECKING:
    from app.models.company import Company

_EMPLOYMENT_VALUES = ", ".join(f"'{item.value}'" for item in EmploymentType)
_ARRANGEMENT_VALUES = ", ".join(f"'{item.value}'" for item in WorkArrangement)
_STATUS_VALUES = ", ".join(f"'{item.value}'" for item in ApplicationStatus)


class Application(Base):
    __tablename__ = "applications"
    __table_args__ = (
        ForeignKeyConstraint(
            ["user_id", "company_id"],
            ["companies.user_id", "companies.id"],
            ondelete="CASCADE",
            name="fk_applications_company_owner",
        ),
        UniqueConstraint("id", "user_id", name="uq_applications_id_user_id"),
        CheckConstraint(
            f"employment_type IN ({_EMPLOYMENT_VALUES})",
            name="ck_applications_employment_type",
        ),
        CheckConstraint(
            f"work_arrangement IN ({_ARRANGEMENT_VALUES})",
            name="ck_applications_work_arrangement",
        ),
        CheckConstraint(
            f"status IN ({_STATUS_VALUES})",
            name="ck_applications_status",
        ),
        CheckConstraint(
            "salary_min IS NULL OR salary_min >= 0",
            name="ck_applications_salary_min_nonnegative",
        ),
        CheckConstraint(
            "salary_max IS NULL OR salary_max >= 0",
            name="ck_applications_salary_max_nonnegative",
        ),
        CheckConstraint(
            "salary_min IS NULL OR salary_max IS NULL OR salary_min <= salary_max",
            name="ck_applications_salary_range",
        ),
        Index("ix_applications_user_created", "user_id", "created_at"),
        Index("ix_applications_user_updated", "user_id", "updated_at"),
        Index("ix_applications_user_date_applied", "user_id", "date_applied"),
        Index("ix_applications_user_status", "user_id", "status"),
    )

    id: Mapped[UUID] = mapped_column(
        Uuid(as_uuid=True), primary_key=True, default=uuid4
    )
    user_id: Mapped[UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    company_id: Mapped[UUID] = mapped_column(Uuid(as_uuid=True), nullable=False)
    job_title: Mapped[str] = mapped_column(String(160), nullable=False)
    employment_type: Mapped[str] = mapped_column(String(20), nullable=False)
    work_arrangement: Mapped[str] = mapped_column(
        String(20),
        nullable=False,
        default=WorkArrangement.NOT_SPECIFIED.value,
    )
    job_location: Mapped[str | None] = mapped_column(String(160))
    job_posting_url: Mapped[str | None] = mapped_column(String(2048))
    salary_min: Mapped[Decimal | None] = mapped_column(Numeric(12, 2))
    salary_max: Mapped[Decimal | None] = mapped_column(Numeric(12, 2))
    salary_currency: Mapped[str] = mapped_column(
        String(3), nullable=False, default="USD"
    )
    status: Mapped[str] = mapped_column(
        String(20), nullable=False, default=ApplicationStatus.SAVED.value
    )
    date_saved: Mapped[date] = mapped_column(
        Date, nullable=False, default=date.today
    )
    date_applied: Mapped[date | None] = mapped_column(Date)
    next_action: Mapped[str | None] = mapped_column(String(200))
    notes: Mapped[str | None] = mapped_column(Text)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, default=lambda: datetime.now(UTC)
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        default=lambda: datetime.now(UTC),
        onupdate=lambda: datetime.now(UTC),
    )
    company: Mapped[Company] = relationship(
        foreign_keys=[user_id, company_id],
    )
