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

from app.core.career_types import TaskPriority, TaskStatus, TaskType
from app.db.base import Base

_TYPE_VALUES = ", ".join(f"'{item.value}'" for item in TaskType)
_PRIORITY_VALUES = ", ".join(f"'{item.value}'" for item in TaskPriority)
_STATUS_VALUES = ", ".join(f"'{item.value}'" for item in TaskStatus)


class Task(Base):
    __tablename__ = "tasks"
    __table_args__ = (
        ForeignKeyConstraint(
            ["application_id", "user_id"],
            ["applications.id", "applications.user_id"],
            ondelete="CASCADE",
            name="fk_tasks_application_owner",
        ),
        UniqueConstraint("id", "user_id", name="uq_tasks_id_user_id"),
        CheckConstraint(f"type IN ({_TYPE_VALUES})", name="ck_tasks_type"),
        CheckConstraint(f"priority IN ({_PRIORITY_VALUES})", name="ck_tasks_priority"),
        CheckConstraint(f"status IN ({_STATUS_VALUES})", name="ck_tasks_status"),
        Index("ix_tasks_user_due", "user_id", "due_at"),
        Index("ix_tasks_user_status", "user_id", "status"),
        Index("ix_tasks_application_due", "application_id", "due_at"),
    )

    id: Mapped[UUID] = mapped_column(
        Uuid(as_uuid=True), primary_key=True, default=uuid4
    )
    user_id: Mapped[UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False
    )
    application_id: Mapped[UUID | None] = mapped_column(Uuid(as_uuid=True))
    title: Mapped[str] = mapped_column(String(200), nullable=False)
    description: Mapped[str | None] = mapped_column(Text)
    type: Mapped[str] = mapped_column(String(24), nullable=False)
    priority: Mapped[str] = mapped_column(
        String(12), nullable=False, default=TaskPriority.MEDIUM.value
    )
    due_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    timezone: Mapped[str | None] = mapped_column(String(64))
    status: Mapped[str] = mapped_column(
        String(20), nullable=False, default=TaskStatus.PENDING.value
    )
    completed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, default=lambda: datetime.now(UTC)
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        default=lambda: datetime.now(UTC),
        onupdate=lambda: datetime.now(UTC),
    )
