from typing import Annotated

from fastapi import APIRouter, Depends

from app.api.dependencies import DatabaseSession, get_current_user
from app.models import User
from app.schemas.applications import ApplicationRead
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
    )
