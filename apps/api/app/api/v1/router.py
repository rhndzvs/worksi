from fastapi import APIRouter

from app.api.v1.endpoints import (
    applications,
    auth,
    career,
    companies,
    dashboard,
    documents,
    health,
    users,
)

api_router = APIRouter()
api_router.include_router(health.router, tags=["health"])
api_router.include_router(auth.router, prefix="/auth", tags=["authentication"])
api_router.include_router(users.router, prefix="/users", tags=["users"])
api_router.include_router(
    applications.router,
    prefix="/applications",
    tags=["applications"],
)
api_router.include_router(companies.router, prefix="/companies", tags=["companies"])
api_router.include_router(dashboard.router, prefix="/dashboard", tags=["dashboard"])
api_router.include_router(
    career.application_router,
    prefix="/applications",
    tags=["interviews", "assessments", "contacts", "activities"],
)
api_router.include_router(
    career.interview_router,
    prefix="/interviews",
    tags=["interviews"],
)
api_router.include_router(
    career.assessment_router,
    prefix="/assessments",
    tags=["assessments"],
)
api_router.include_router(career.task_router, prefix="/tasks", tags=["tasks"])
api_router.include_router(career.contact_router, prefix="/contacts", tags=["contacts"])
api_router.include_router(
    documents.document_router,
    prefix="/documents",
    tags=["documents"],
)
api_router.include_router(
    documents.application_document_router,
    prefix="/applications",
    tags=["documents"],
)
api_router.include_router(documents.export_router, prefix="/exports", tags=["exports"])
