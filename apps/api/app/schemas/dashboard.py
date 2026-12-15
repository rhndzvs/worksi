from pydantic import BaseModel, Field

from app.core.application_types import ApplicationStatus
from app.schemas.applications import ApplicationRead


class DashboardStatistics(BaseModel):
    total_applications: int = Field(ge=0)
    active_applications: int = Field(ge=0)
    interviews: int = Field(ge=0)
    offers: int = Field(ge=0)
    hired: int = Field(ge=0)


class DashboardRead(BaseModel):
    statistics: DashboardStatistics
    status_counts: dict[ApplicationStatus, int]
    recent_applications: list[ApplicationRead]
    next_actions: list[ApplicationRead]
