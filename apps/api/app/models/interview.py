from __future__ import annotations

from datetime import UTC, datetime
from uuid import UUID, uuid4

from sqlalchemy import (
    CheckConstraint,
    DateTime,
    ForeignKey,
    ForeignKeyConstraint,
    Index,
    Integer,
    String,
    Text,
    UniqueConstraint,
    Uuid,
)
from sqlalchemy.orm import Mapped, mapped_column

from app.core.career_types import InterviewFormat, InterviewStatus, InterviewType
from app.db.base import Base

_TYPE_VALUES = ", ".join(f"'{item.value}'" for item in InterviewType)
_FORMAT_VALUES = ", ".join(f"'{item.value}'" for item in InterviewFormat)
_STATUS_VALUES = ", ".join(f"'{item.value}'" for item in InterviewStatus)


class Interview(Base):
    __tablename__ = "interviews"
    __table_args__ = (
        ForeignKeyConstraint(
            ["application_id", "user_id"],
            ["applications.id", "applications.user_id"],
            ondelete="CASCADE",
            name="fk_interviews_application_owner",
        ),
        UniqueConstraint("id", "user_id", name="uq_interviews_id_user_id"),
        CheckConstraint(f"type IN ({_TYPE_VALUES})", name="ck_interviews_type"),
        CheckConstraint(f"format IN ({_FORMAT_VALUES})", name="ck_interviews_format"),
        CheckConstraint(f"status IN ({_STATUS_VALUES})", name="ck_interviews_status"),
        CheckConstraint("duration_minutes > 0", name="ck_interviews_duration"),
        Index("ix_interviews_user_scheduled", "user_id", "scheduled_at"),
        Index("ix_interviews_application_scheduled", "application_id", "scheduled_at"),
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
    scheduled_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False
    )
    timezone: Mapped[str] = mapped_column(String(64), nullable=False)
    duration_minutes: Mapped[int] = mapped_column(Integer, nullable=False)
    format: Mapped[str] = mapped_column(
        String(20), nullable=False, default=InterviewFormat.NOT_SPECIFIED.value
    )
    meeting_url: Mapped[str | None] = mapped_column(String(2048))
    location: Mapped[str | None] = mapped_column(String(240))
    interviewer_name: Mapped[str | None] = mapped_column(String(160))
    interviewer_contact: Mapped[str | None] = mapped_column(String(254))
    status: Mapped[str] = mapped_column(
        String(20), nullable=False, default=InterviewStatus.SCHEDULED.value
    )
    outcome: Mapped[str | None] = mapped_column(String(500))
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
