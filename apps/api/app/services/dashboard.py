from typing import TypedDict

from sqlalchemy import func, select
from sqlalchemy.orm import Session, joinedload

from app.core.application_types import ApplicationStatus
from app.models import Application, User
from app.services.applications import count_applications_by_status
from app.services.career import get_career_dashboard

_ACTIVE_STATUSES = (
    ApplicationStatus.SAVED,
    ApplicationStatus.APPLIED,
    ApplicationStatus.SCREENING,
    ApplicationStatus.INTERVIEW,
    ApplicationStatus.ASSESSMENT,
    ApplicationStatus.OFFER,
)


class DashboardData(TypedDict):
    statistics: dict[str, int]
    status_counts: dict[str, int]
    recent_applications: list[Application]
    next_actions: list[Application]


def get_dashboard_data(db: Session, user: User) -> DashboardData:
    status_counts = count_applications_by_status(db, user)
    active_count = sum(status_counts[item.value] for item in _ACTIVE_STATUSES)

    recent_applications = list(
        db.scalars(
            select(Application)
            .options(joinedload(Application.company))
            .where(Application.user_id == user.id)
            .order_by(
                Application.updated_at.desc(),
                Application.created_at.desc(),
                Application.id,
            )
            .limit(5)
        )
        .unique()
        .all()
    )
    next_actions = list(
        db.scalars(
            select(Application)
            .options(joinedload(Application.company))
            .where(
                Application.user_id == user.id,
                Application.status.in_([item.value for item in _ACTIVE_STATUSES]),
                func.length(func.trim(Application.next_action)) > 0,
            )
            .order_by(
                Application.updated_at.asc(),
                Application.date_applied.asc().nullslast(),
                Application.id,
            )
            .limit(5)
        )
        .unique()
        .all()
    )

    return {
        "statistics": {
            "total_applications": sum(status_counts.values()),
            "active_applications": active_count,
            "interviews": status_counts[ApplicationStatus.INTERVIEW.value],
            "offers": status_counts[ApplicationStatus.OFFER.value],
            "hired": status_counts[ApplicationStatus.HIRED.value],
        },
        "status_counts": status_counts,
        "recent_applications": recent_applications,
        "next_actions": next_actions,
        **get_career_dashboard(db, user),
    }
