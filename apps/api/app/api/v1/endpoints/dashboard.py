from typing import Annotated

from fastapi import APIRouter, Depends

from app.api.dependencies import DatabaseSession, get_current_user
from app.models import User
from app.schemas.applications import ApplicationRead
from app.schemas.career import AssessmentRead, InterviewRead, TaskRead
from app.schemas.dashboard import DashboardRead, DashboardStatistics
from app.services.dashboard import get_dashboard_data

router = APIRouter()


@router.get("", response_model=DashboardRead)
def read_dashboard(
    db: DatabaseSession,
    user: Annotated[User, Depends(get_current_user)],
) -> DashboardRead:
    data = get_dashboard_data(db, user)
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
