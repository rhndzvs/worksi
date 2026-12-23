from typing import Annotated

from fastapi import APIRouter, Depends, Query

from app.api.dependencies import DatabaseSession, get_current_user
from app.models import User
from app.schemas.applications import ApplicationRead
from app.schemas.career import AssessmentRead, InterviewRead, TaskRead
from app.schemas.dashboard import (
    DashboardRead,
    DashboardStatistics,
    InterviewConversionRead,
    WeeklyApplicationsRead,
)
from app.services.dashboard import get_dashboard_data

router = APIRouter()


@router.get("", response_model=DashboardRead)
def read_dashboard(
    db: DatabaseSession,
    user: Annotated[User, Depends(get_current_user)],
    timezone: Annotated[
        str | None,
        Query(
            description=(
                "IANA timezone that decides today's date for weekly_applications. "
                "UTC is used when it is missing or invalid."
            ),
        ),
    ] = None,
) -> DashboardRead:
    data = get_dashboard_data(db, user, timezone)
    return DashboardRead(
        statistics=DashboardStatistics(**data["statistics"]),
        status_counts=data["status_counts"],
        recent_applications=[
            ApplicationRead.model_validate(application)
            for application in data["recent_applications"]
        ],
        next_actions=[
            ApplicationRead.model_validate(application)
            for application in data["next_actions"]
        ],
        weekly_applications=[
            WeeklyApplicationsRead(**week) for week in data["weekly_applications"]
        ],
        interview_conversion=InterviewConversionRead(**data["interview_conversion"]),
        overdue_task_count=int(data["overdue_task_count"]),
        tasks_due_today_count=int(data["tasks_due_today_count"]),
        upcoming_task_count=int(data["upcoming_task_count"]),
        overdue_tasks=[TaskRead.model_validate(task) for task in data["overdue_tasks"]],
        tasks_due_today=[
            TaskRead.model_validate(task) for task in data["tasks_due_today"]
        ],
        upcoming_tasks=[
            TaskRead.model_validate(task) for task in data["upcoming_tasks"]
        ],
        upcoming_interviews=[
            InterviewRead.model_validate(item) for item in data["upcoming_interviews"]
        ],
        upcoming_assessments=[
            AssessmentRead.model_validate(item) for item in data["upcoming_assessments"]
        ],
    )
