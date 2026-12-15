from datetime import UTC, datetime
from uuid import UUID, uuid4

from sqlalchemy import (
    CheckConstraint,
    DateTime,
    ForeignKey,
    ForeignKeyConstraint,
    Index,
    String,
    Text,
    UniqueConstraint,
    Uuid,
)
from sqlalchemy.orm import Mapped, mapped_column

from app.core.career_types import AssessmentStatus, AssessmentType
from app.db.base import Base

_TYPE_VALUES = ", ".join(f"'{item.value}'" for item in AssessmentType)
_STATUS_VALUES = ", ".join(f"'{item.value}'" for item in AssessmentStatus)


class Assessment(Base):
    __tablename__ = "assessments"
    __table_args__ = (
        ForeignKeyConstraint(
            ["application_id", "user_id"],
            ["applications.id", "applications.user_id"],
            ondelete="CASCADE",
            name="fk_assessments_application_owner",
        ),
        UniqueConstraint("id", "user_id", name="uq_assessments_id_user_id"),
        CheckConstraint(f"type IN ({_TYPE_VALUES})", name="ck_assessments_type"),
        CheckConstraint(f"status IN ({_STATUS_VALUES})", name="ck_assessments_status"),
        Index("ix_assessments_user_due", "user_id", "due_at"),
        Index("ix_assessments_application_due", "application_id", "due_at"),
    )

    id: Mapped[UUID] = mapped_column(
        Uuid(as_uuid=True), primary_key=True, default=uuid4
    )
    user_id: Mapped[UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False
    )
    application_id: Mapped[UUID] = mapped_column(Uuid(as_uuid=True), nullable=False)
    title: Mapped[str] = mapped_column(String(160), nullable=False)
    type: Mapped[str] = mapped_column(String(24), nullable=False)
    description: Mapped[str | None] = mapped_column(Text)
    instructions_url: Mapped[str | None] = mapped_column(String(2048))
    due_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    timezone: Mapped[str | None] = mapped_column(String(64))
    submission_url: Mapped[str | None] = mapped_column(String(2048))
    status: Mapped[str] = mapped_column(
        String(20), nullable=False, default=AssessmentStatus.NOT_STARTED.value
    )
    result: Mapped[str | None] = mapped_column(String(500))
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
