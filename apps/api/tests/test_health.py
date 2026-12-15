import httpx
import pytest

from app.api.v1.endpoints import health
from app.main import app


@pytest.mark.anyio
async def test_health_reports_api_and_database_available(monkeypatch) -> None:
    monkeypatch.setattr(health, "check_database_connection", lambda: True)

    async with httpx.AsyncClient(
        transport=httpx.ASGITransport(app=app), base_url="http://test"
    ) as client:
        response = await client.get("/api/v1/health")

    assert response.status_code == 200
    assert response.json() == {"api": "available", "database": "available"}
    assert response.headers["x-content-type-options"] == "nosniff"
    assert response.headers["x-frame-options"] == "DENY"


@pytest.mark.anyio
async def test_health_reports_database_unavailable(monkeypatch) -> None:
    monkeypatch.setattr(health, "check_database_connection", lambda: False)

    async with httpx.AsyncClient(
        transport=httpx.ASGITransport(app=app), base_url="http://test"
    ) as client:
        response = await client.get("/api/v1/health")

    assert response.status_code == 503
    assert response.json() == {"api": "available", "database": "unavailable"}
