"""Add user-owned job applications and immutable status history.

Revision ID: 20261215_0002
Revises: 20261215_0001
Create Date: 2026-12-15 00:00:00.000000
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "20261215_0002"
down_revision: str | None = "20261215_0001"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.create_table(
        "companies",
        sa.Column("id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("user_id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("name", sa.String(length=160), nullable=False),
        sa.Column("name_key", sa.String(length=160), nullable=False),
        sa.Column("website", sa.String(length=2048), nullable=True),
        sa.Column("location", sa.String(length=160), nullable=True),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            nullable=False,
            server_default=sa.func.now(),
        ),
        sa.Column(
            "updated_at",
            sa.DateTime(timezone=True),
            nullable=False,
            server_default=sa.func.now(),
        ),
        sa.ForeignKeyConstraint(
            ["user_id"], ["users.id"], ondelete="CASCADE", name="fk_companies_user"
        ),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("user_id", "name_key", name="uq_companies_user_name_key"),
        sa.UniqueConstraint("user_id", "id", name="uq_companies_user_id_id"),
    )
    op.create_index("ix_companies_user_id", "companies", ["user_id"])

    op.create_table(
        "applications",
        sa.Column("id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("user_id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("company_id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("job_title", sa.String(length=160), nullable=False),
        sa.Column("employment_type", sa.String(length=20), nullable=False),
        sa.Column("work_arrangement", sa.String(length=20), nullable=False),
        sa.Column("job_location", sa.String(length=160), nullable=True),
        sa.Column("job_posting_url", sa.String(length=2048), nullable=True),
        sa.Column("salary_min", sa.Numeric(12, 2), nullable=True),
        sa.Column("salary_max", sa.Numeric(12, 2), nullable=True),
        sa.Column("salary_currency", sa.String(length=3), nullable=False),
        sa.Column("status", sa.String(length=20), nullable=False),
        sa.Column("date_saved", sa.Date(), nullable=False),
        sa.Column("date_applied", sa.Date(), nullable=True),
        sa.Column("next_action", sa.String(length=200), nullable=True),
        sa.Column("notes", sa.Text(), nullable=True),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            nullable=False,
            server_default=sa.func.now(),
        ),
        sa.Column(
            "updated_at",
            sa.DateTime(timezone=True),
            nullable=False,
            server_default=sa.func.now(),
        ),
        sa.CheckConstraint(
            "employment_type IN ('full_time', 'part_time', 'internship', "
            "'contract', 'freelance', 'temporary', 'other')",
            name="ck_applications_employment_type",
        ),
        sa.CheckConstraint(
            "work_arrangement IN ('on_site', 'hybrid', 'remote', 'not_specified')",
            name="ck_applications_work_arrangement",
        ),
        sa.CheckConstraint(
            "status IN ('saved', 'applied', 'screening', 'interview', 'assessment', "
            "'offer', 'hired', 'rejected', 'withdrawn', 'expired', 'archived')",
            name="ck_applications_status",
        ),
        sa.CheckConstraint(
            "salary_min IS NULL OR salary_min >= 0",
            name="ck_applications_salary_min_nonnegative",
        ),
        sa.CheckConstraint(
            "salary_max IS NULL OR salary_max >= 0",
            name="ck_applications_salary_max_nonnegative",
        ),
        sa.CheckConstraint(
            "salary_min IS NULL OR salary_max IS NULL OR salary_min <= salary_max",
            name="ck_applications_salary_range",
        ),
        sa.ForeignKeyConstraint(
            ["user_id"],
            ["users.id"],
            ondelete="CASCADE",
            name="fk_applications_user",
        ),
        sa.ForeignKeyConstraint(
            ["user_id", "company_id"],
            ["companies.user_id", "companies.id"],
            ondelete="CASCADE",
            name="fk_applications_company_owner",
        ),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("id", "user_id", name="uq_applications_id_user_id"),
    )
    op.create_index("ix_applications_user_id", "applications", ["user_id"])
    op.create_index(
        "ix_applications_user_created", "applications", ["user_id", "created_at"]
    )
    op.create_index(
        "ix_applications_user_updated", "applications", ["user_id", "updated_at"]
    )
    op.create_index(
        "ix_applications_user_date_applied",
        "applications",
        ["user_id", "date_applied"],
    )
    op.create_index(
        "ix_applications_user_status", "applications", ["user_id", "status"]
    )

    op.create_table(
        "application_status_history",
        sa.Column("id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("application_id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("user_id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("previous_status", sa.String(length=20), nullable=True),
        sa.Column("new_status", sa.String(length=20), nullable=False),
        sa.Column(
            "changed_at",
            sa.DateTime(timezone=True),
            nullable=False,
            server_default=sa.func.now(),
        ),
        sa.Column("changed_by_user_id", sa.Uuid(as_uuid=True), nullable=False),
        sa.CheckConstraint(
            "new_status IN ('saved', 'applied', 'screening', 'interview', "
            "'assessment', 'offer', 'hired', 'rejected', 'withdrawn', 'expired', "
            "'archived')",
            name="ck_status_history_new_status",
        ),
        sa.CheckConstraint(
            "previous_status IS NULL OR previous_status IN ('saved', 'applied', "
            "'screening', 'interview', 'assessment', 'offer', 'hired', 'rejected', "
            "'withdrawn', 'expired', 'archived')",
            name="ck_status_history_previous_status",
        ),
        sa.ForeignKeyConstraint(
            ["application_id", "user_id"],
            ["applications.id", "applications.user_id"],
            ondelete="CASCADE",
            name="fk_status_history_application_owner",
        ),
        sa.ForeignKeyConstraint(
            ["user_id"],
            ["users.id"],
            ondelete="CASCADE",
            name="fk_status_history_user",
        ),
        sa.ForeignKeyConstraint(
            ["changed_by_user_id"],
            ["users.id"],
            ondelete="RESTRICT",
            name="fk_status_history_changed_by",
        ),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index(
        "ix_status_history_application_changed",
        "application_status_history",
        ["application_id", "changed_at"],
    )


def downgrade() -> None:
    op.drop_index(
        "ix_status_history_application_changed",
        table_name="application_status_history",
    )
    op.drop_table("application_status_history")
    op.drop_index("ix_applications_user_status", table_name="applications")
    op.drop_index("ix_applications_user_date_applied", table_name="applications")
    op.drop_index("ix_applications_user_updated", table_name="applications")
    op.drop_index("ix_applications_user_created", table_name="applications")
    op.drop_index("ix_applications_user_id", table_name="applications")
    op.drop_table("applications")
    op.drop_index("ix_companies_user_id", table_name="companies")
    op.drop_table("companies")
