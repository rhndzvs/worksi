from typing import Literal

from fastapi import APIRouter, Response
from pydantic import BaseModel

from app.db.session import check_database_connection

router = APIRouter()


class HealthResponse(BaseModel):
    api: Literal["available"] = "available"
    database: Literal["available", "unavailable"]


@router.get("/health", response_model=HealthResponse)
def get_health(response: Response) -> HealthResponse:
    database_available = check_database_connection()
    if not database_available:
        response.status_code = 503

    return HealthResponse(
        database="available" if database_available else "unavailable"
    )
