from datetime import UTC, datetime
from uuid import UUID

from sqlalchemy import DateTime, ForeignKeyConstraint, Uuid
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base


class ApplicationContact(Base):
    __tablename__ = "application_contacts"
    __table_args__ = (
        ForeignKeyConstraint(
            ["application_id", "user_id"],
            ["applications.id", "applications.user_id"],
            ondelete="CASCADE",
            name="fk_application_contacts_application_owner",
        ),
        ForeignKeyConstraint(
            ["contact_id", "user_id"],
            ["contacts.id", "contacts.user_id"],
            ondelete="CASCADE",
            name="fk_application_contacts_contact_owner",
        ),
    )

    application_id: Mapped[UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True)
    contact_id: Mapped[UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True)
    user_id: Mapped[UUID] = mapped_column(Uuid(as_uuid=True), nullable=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, default=lambda: datetime.now(UTC)
    )
