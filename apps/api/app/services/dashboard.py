from datetime import UTC, date, datetime, timedelta
from typing import TypedDict
from zoneinfo import ZoneInfo, ZoneInfoNotFoundError

from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session, joinedload

from app.core.application_types import ApplicationStatus
from app.models import Application, ApplicationStatusHistory, Interview, User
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
# Any of these in the status history means the application was sent.
_SUBMITTED_STATUSES = (
    ApplicationStatus.APPLIED,
    ApplicationStatus.SCREENING,
    ApplicationStatus.INTERVIEW,
    ApplicationStatus.ASSESSMENT,
    ApplicationStatus.OFFER,
    ApplicationStatus.HIRED,
)
_WEEKLY_CHART_WEEKS = 8


class WeeklyApplications(TypedDict):
    week_start: date
    count: int


class InterviewConversion(TypedDict):
    submitted: int
    reached_interview: int


class DashboardData(TypedDict):
    statistics: dict[str, int]
    status_counts: dict[str, int]
    recent_applications: list[Application]
    next_actions: list[Application]
    weekly_applications: list[WeeklyApplications]
    interview_conversion: InterviewConversion


def _utc_now() -> datetime:
    return datetime.now(UTC)


def today_in_timezone(timezone: str | None) -> date:
    """Return today's date in an IANA timezone, or in UTC if missing or invalid."""
    now = _utc_now()
    if not timezone:
        return now.date()
    try:
        return now.astimezone(ZoneInfo(timezone)).date()
    except (ValueError, ZoneInfoNotFoundError, OSError):
        # Directory names such as "Asia" can raise OSError on some systems.
        return now.date()


def count_weekly_applications(
    db: Session, user: User, today: date
) -> list[WeeklyApplications]:
    """Count applications by date applied for the last eight Monday-start weeks."""
    current_week = today - timedelta(days=today.weekday())
    first_week = current_week - timedelta(weeks=_WEEKLY_CHART_WEEKS - 1)
    counts = {
        first_week + timedelta(weeks=index): 0 for index in range(_WEEKLY_CHART_WEEKS)
    }
    rows = db.execute(
        select(Application.date_applied, func.count(Application.id))
        .where(
            Application.user_id == user.id,
            Application.date_applied >= first_week,
            Application.date_applied <= today,
        )
        .group_by(Application.date_applied)
    ).all()
    for date_applied, count in rows:
        counts[date_applied - timedelta(days=date_applied.weekday())] += count
    return [
        {"week_start": week_start, "count": count}
        for week_start, count in counts.items()
    ]


def get_interview_conversion(db: Session, user: User) -> InterviewConversion:
    """Count submitted applications and those that ever reached an interview."""

    def ever_had_status(*statuses: ApplicationStatus):
        return Application.id.in_(
            select(ApplicationStatusHistory.application_id).where(
                ApplicationStatusHistory.user_id == user.id,
                ApplicationStatusHistory.new_status.in_(
                    [item.value for item in statuses]
                ),
            )
        )

    reached_interview = or_(
        ever_had_status(ApplicationStatus.INTERVIEW),
        Application.id.in_(
            select(Interview.application_id).where(Interview.user_id == user.id)
        ),
    )
    submitted = or_(
        Application.date_applied.is_not(None),
        ever_had_status(*_SUBMITTED_STATUSES),
        reached_interview,
    )
    submitted_count, reached_count = db.execute(
        select(
            func.count(Application.id),
            func.count(Application.id).filter(reached_interview),
        ).where(Application.user_id == user.id, submitted)
    ).one()
    return {"submitted": submitted_count, "reached_interview": reached_count}


def get_dashboard_data(
    db: Session, user: User, timezone: str | None = None
) -> DashboardData:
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
        # Applications store a plain date, so "today" comes from the viewer's
        # timezone. Tasks keep using the timezone stored on each task.
        "weekly_applications": count_weekly_applications(
            db, user, today_in_timezone(timezone)
        ),
        "interview_conversion": get_interview_conversion(db, user),
        **get_career_dashboard(db, user),
    }
