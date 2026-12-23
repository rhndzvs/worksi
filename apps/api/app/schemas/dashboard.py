from datetime import date

from pydantic import BaseModel, Field

from app.core.application_types import ApplicationStatus
from app.schemas.applications import ApplicationRead
from app.schemas.career import AssessmentRead, InterviewRead, TaskRead


class DashboardStatistics(BaseModel):
    total_applications: int = Field(ge=0)
    active_applications: int = Field(ge=0)
    interviews: int = Field(ge=0)
    offers: int = Field(ge=0)
    hired: int = Field(ge=0)


class WeeklyApplicationsRead(BaseModel):
    week_start: date
    count: int = Field(ge=0)


class InterviewConversionRead(BaseModel):
    submitted: int = Field(ge=0)
    reached_interview: int = Field(ge=0)


class DashboardRead(BaseModel):
    statistics: DashboardStatistics
    status_counts: dict[ApplicationStatus, int]
    recent_applications: list[ApplicationRead]
    next_actions: list[ApplicationRead]
    weekly_applications: list[WeeklyApplicationsRead]
    interview_conversion: InterviewConversionRead
    overdue_task_count: int = Field(ge=0)
    tasks_due_today_count: int = Field(ge=0)
    upcoming_task_count: int = Field(ge=0)
    overdue_tasks: list[TaskRead]
    tasks_due_today: list[TaskRead]
    upcoming_tasks: list[TaskRead]
    upcoming_interviews: list[InterviewRead]
    upcoming_assessments: list[AssessmentRead]
