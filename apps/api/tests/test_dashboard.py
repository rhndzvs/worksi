from datetime import UTC, datetime, timedelta
from uuid import UUID

import httpx
import pytest
from sqlalchemy import update

from app.models import Application

ORIGIN = "http://localhost:3000"
AUTH_URL = "/api/v1/auth/register"
DASHBOARD_URL = "/api/v1/dashboard"
APPLICATIONS_URL = "/api/v1/applications"
APPLICATION = {
    "company_name": "Dashboard Company",
    "job_title": "Engineer",
    "employment_type": "full_time",
    "work_arrangement": "remote",
    "status": "saved",
    "next_action": None,
}


async def register(client: httpx.AsyncClient, email: str) -> str:
    response = await client.post(
        AUTH_URL,
        json={
            "name": "Dashboard Tester",
            "email": email,
            "password": "a-very-long-password-123",
        },
        headers={"Origin": ORIGIN},
    )
    assert response.status_code == 201
    me = await client.get("/api/v1/auth/me")
    return me.headers["x-csrf-token"]


async def create_application(
    client: httpx.AsyncClient,
    csrf_token: str,
    *,
    status: str,
    next_action: str | None = None,
) -> dict:
    response = await client.post(
        APPLICATIONS_URL,
        json={**APPLICATION, "status": status, "next_action": next_action},
        headers={"Origin": ORIGIN, "X-CSRF-Token": csrf_token},
    )
    assert response.status_code == 201
    return response.json()


@pytest.mark.anyio
async def test_dashboard_counts_statuses_recent_and_saved_next_actions(
    client, db_session
):
    csrf_token = await register(client, "dashboard@example.com")
    applications = {}
    for application_status in (
        "saved",
        "applied",
        "screening",
        "interview",
        "assessment",
        "offer",
        "hired",
        "rejected",
        "withdrawn",
        "expired",
        "archived",
    ):
        applications[application_status] = await create_application(
            client,
            csrf_token,
            status=application_status,
            next_action=(
                f"Follow up on {application_status}"
                if application_status
                in {"saved", "interview", "offer", "hired", "archived"}
                else None
            ),
        )
    timestamp = datetime(2026, 12, 1, tzinfo=UTC)
    for index, application in enumerate(applications.values()):
        db_session.execute(
            update(Application)
            .where(Application.id == UUID(application["id"]))
            .values(updated_at=timestamp + timedelta(days=index))
        )
    db_session.commit()

    response = await client.get(DASHBOARD_URL)

    assert response.status_code == 200
    payload = response.json()
    assert payload["statistics"] == {
        "total_applications": 11,
        "active_applications": 6,
        "interviews": 1,
        "offers": 1,
        "hired": 1,
    }
    assert payload["status_counts"] == {
        "saved": 1,
        "applied": 1,
        "screening": 1,
        "interview": 1,
        "assessment": 1,
        "offer": 1,
        "hired": 1,
        "rejected": 1,
        "withdrawn": 1,
        "expired": 1,
        "archived": 1,
    }
    assert len(payload["recent_applications"]) == 5
    recent_statuses = [
        application["status"] for application in payload["recent_applications"]
    ]
    assert recent_statuses == [
        "archived",
        "expired",
        "withdrawn",
        "rejected",
        "hired",
    ]
    assert {
        application["id"] for application in payload["next_actions"]
    } == {
        applications["saved"]["id"],
        applications["interview"]["id"],
        applications["offer"]["id"],
    }

    changed = await client.patch(
        f"{APPLICATIONS_URL}/{applications['saved']['id']}",
        json={"status": "hired"},
        headers={"Origin": ORIGIN, "X-CSRF-Token": csrf_token},
    )
    assert changed.status_code == 200
    refreshed = await client.get(DASHBOARD_URL)
    assert refreshed.json()["statistics"]["active_applications"] == 5
    assert refreshed.json()["statistics"]["hired"] == 2


@pytest.mark.anyio
async def test_dashboard_is_user_scoped_and_empty_for_new_accounts(client):
    owner_csrf = await register(client, "dashboard-owner@example.com")
    await create_application(
        client,
        owner_csrf,
        status="interview",
        next_action="Prepare for interview",
    )

    from app.main import app

    other_client = httpx.AsyncClient(
        transport=httpx.ASGITransport(app=app),
        base_url="http://testserver",
    )
    try:
        await register(other_client, "dashboard-other@example.com")
        dashboard = await other_client.get(DASHBOARD_URL)
    finally:
        await other_client.aclose()

    assert dashboard.status_code == 200
    assert dashboard.json()["statistics"] == {
        "total_applications": 0,
        "active_applications": 0,
        "interviews": 0,
        "offers": 0,
        "hired": 0,
    }
    assert dashboard.json()["recent_applications"] == []
    assert dashboard.json()["next_actions"] == []
    assert set(dashboard.json()["status_counts"].values()) == {0}


@pytest.mark.anyio
async def test_dashboard_requires_authentication(client):
    response = await client.get(DASHBOARD_URL)

    assert response.status_code == 401


@pytest.mark.anyio
async def test_application_list_status_counts_follow_current_filters(client):
    csrf_token = await register(client, "status-counts@example.com")
    await create_application(client, csrf_token, status="saved")
    await create_application(client, csrf_token, status="applied")

    response = await client.get(f"{APPLICATIONS_URL}?status=applied")

    assert response.status_code == 200
    assert response.json()["total"] == 1
    assert response.json()["status_counts"]["applied"] == 1
    assert sum(response.json()["status_counts"].values()) == 1
