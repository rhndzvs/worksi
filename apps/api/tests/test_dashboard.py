from datetime import UTC, date, datetime, timedelta
from uuid import UUID

import httpx
import pytest
from sqlalchemy import select, update

from app.models import Application, User
from app.services.dashboard import count_weekly_applications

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
    date_applied: date | None = None,
) -> dict:
    response = await client.post(
        APPLICATIONS_URL,
        json={
            **APPLICATION,
            "status": status,
            "next_action": next_action,
            "date_applied": date_applied.isoformat() if date_applied else None,
        },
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
    assert {application["id"] for application in payload["next_actions"]} == {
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
        date_applied=datetime.now(UTC).date(),
    )
    owner_dashboard = (await client.get(DASHBOARD_URL)).json()
    assert owner_dashboard["weekly_applications"][-1]["count"] == 1
    assert owner_dashboard["interview_conversion"] == {
        "submitted": 1,
        "reached_interview": 1,
    }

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
    assert [week["count"] for week in dashboard.json()["weekly_applications"]] == [
        0
    ] * 8
    assert dashboard.json()["interview_conversion"] == {
        "submitted": 0,
        "reached_interview": 0,
    }


@pytest.mark.anyio
async def test_weekly_applications_use_monday_weeks_and_exclude_out_of_range(
    client, db_session
):
    csrf_token = await register(client, "weekly@example.com")
    user = db_session.scalar(select(User).where(User.email == "weekly@example.com"))
    today = date(2026, 12, 16)  # Wednesday
    for date_applied in (
        date(2026, 10, 25),  # Sunday before the first week
        date(2026, 10, 26),  # Monday that starts the first week
        date(2026, 12, 13),  # Sunday that ends the previous week
        date(2026, 12, 14),  # Monday that starts the current week
        today,
        date(2026, 12, 17),  # Future date in the current week
        None,
    ):
        await create_application(
            client, csrf_token, status="applied", date_applied=date_applied
        )

    weeks = count_weekly_applications(db_session, user, today)

    assert [week["week_start"] for week in weeks] == [
        date(2026, 10, 26) + timedelta(weeks=index) for index in range(8)
    ]
    assert [week["count"] for week in weeks] == [1, 0, 0, 0, 0, 0, 1, 2]
    # Monday and Sunday belong to the same Monday-start week.
    for day in (date(2026, 12, 14), date(2026, 12, 20)):
        assert count_weekly_applications(db_session, user, day)[-1][
            "week_start"
        ] == date(2026, 12, 14)


@pytest.mark.anyio
@pytest.mark.parametrize(
    ("now", "timezone", "current_week", "last_two_counts"),
    [
        # Sunday 20:00 UTC is already Monday in Manila.
        ("2026-12-13T20:00:00+00:00", "Asia/Manila", "2026-12-14", [1, 1]),
        ("2026-12-13T20:00:00+00:00", None, "2026-12-07", [0, 1]),
        ("2026-12-13T20:00:00+00:00", "", "2026-12-07", [0, 1]),
        ("2026-12-13T20:00:00+00:00", "Not/AZone", "2026-12-07", [0, 1]),
        ("2026-12-13T20:00:00+00:00", "Asia", "2026-12-07", [0, 1]),
        ("2026-12-13T20:00:00+00:00", "../etc/passwd", "2026-12-07", [0, 1]),
        ("2026-12-13T20:00:00+00:00", "x" * 5000, "2026-12-07", [0, 1]),
        # Monday 03:00 UTC is still Sunday in New York.
        ("2026-12-14T03:00:00+00:00", "America/New_York", "2026-12-07", [0, 1]),
        ("2026-12-14T03:00:00+00:00", None, "2026-12-14", [1, 1]),
    ],
)
async def test_weekly_applications_use_the_requested_timezone(
    client, monkeypatch, now, timezone, current_week, last_two_counts
):
    csrf_token = await register(client, "timezone@example.com")
    for date_applied in (date(2026, 12, 13), date(2026, 12, 14)):
        await create_application(
            client, csrf_token, status="applied", date_applied=date_applied
        )
    monkeypatch.setattr(
        "app.services.dashboard._utc_now", lambda: datetime.fromisoformat(now)
    )

    response = await client.get(
        DASHBOARD_URL, params={} if timezone is None else {"timezone": timezone}
    )

    assert response.status_code == 200
    weeks = response.json()["weekly_applications"]
    assert len(weeks) == 8
    assert weeks[-1]["week_start"] == current_week
    assert [week["count"] for week in weeks[-2:]] == last_two_counts


@pytest.mark.anyio
async def test_interview_conversion_counts_each_application_once(client):
    csrf_token = await register(client, "conversion@example.com")
    headers = {"Origin": ORIGIN, "X-CSRF-Token": csrf_token}

    async def conversion() -> dict:
        return (await client.get(DASHBOARD_URL)).json()["interview_conversion"]

    # Never submitted.
    await create_application(client, csrf_token, status="saved")
    await create_application(client, csrf_token, status="rejected")
    assert await conversion() == {"submitted": 0, "reached_interview": 0}

    # Submitted through the applied date only, then through history only.
    await create_application(
        client, csrf_token, status="saved", date_applied=date(2026, 1, 5)
    )
    await create_application(client, csrf_token, status="applied")
    assert await conversion() == {"submitted": 2, "reached_interview": 0}

    # Repeatedly entering Interview still counts once, even after closing.
    repeated = await create_application(client, csrf_token, status="applied")
    for status in ("interview", "assessment", "interview", "rejected"):
        changed = await client.patch(
            f"{APPLICATIONS_URL}/{repeated['id']}",
            json={"status": status},
            headers=headers,
        )
        assert changed.status_code == 200
    assert await conversion() == {"submitted": 3, "reached_interview": 1}

    # Interview records alone reach interview, and several count once.
    recorded = await create_application(client, csrf_token, status="saved")
    for title in ("First round", "Second round"):
        created = await client.post(
            f"{APPLICATIONS_URL}/{recorded['id']}/interviews",
            json={
                "title": title,
                "type": "technical",
                "scheduled_at": "2026-12-20T10:00:00Z",
                "timezone": "UTC",
                "duration_minutes": 60,
            },
            headers=headers,
        )
        assert created.status_code == 201, created.text
    assert await conversion() == {"submitted": 4, "reached_interview": 2}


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
