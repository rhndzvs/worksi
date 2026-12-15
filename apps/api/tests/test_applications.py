from uuid import UUID

import httpx
import pytest
from sqlalchemy import func, select

from app.models import Application, ApplicationStatusHistory, Company, User
from app.schemas.applications import ApplicationCreate

ORIGIN = "http://localhost:3000"
AUTH_URL = "/api/v1/auth/register"
APPLICATIONS_URL = "/api/v1/applications"
COMPANIES_URL = "/api/v1/companies"
APPLICATION = {
    "company_name": "Acme Systems",
    "job_title": "Software Engineer",
    "employment_type": "full_time",
    "work_arrangement": "hybrid",
    "job_location": "Remote",
    "job_posting_url": "https://jobs.example.com/engineer",
    "salary_min": "80000",
    "salary_max": "120000",
    "salary_currency": "USD",
    "status": "saved",
    "date_applied": None,
    "next_action": "Review posting",
    "notes": "Interesting role",
}


async def register(client: httpx.AsyncClient, email: str) -> str:
    response = await client.post(
        AUTH_URL,
        json={
            "name": "Application Tester",
            "email": email,
            "password": "a-very-long-password-123",
        },
        headers={"Origin": ORIGIN},
    )
    assert response.status_code == 201
    me = await client.get("/api/v1/auth/me")
    return me.headers["x-csrf-token"]


def mutation_headers(csrf_token: str) -> dict[str, str]:
    return {"Origin": ORIGIN, "X-CSRF-Token": csrf_token}


@pytest.mark.anyio
async def test_create_application_reuses_company_and_records_initial_history(
    client, db_session
):
    csrf_token = await register(client, "applications@example.com")
    created = await client.post(
        APPLICATIONS_URL,
        json=APPLICATION,
        headers=mutation_headers(csrf_token),
    )
    second = await client.post(
        APPLICATIONS_URL,
        json={**APPLICATION, "company_name": "  ACME SYSTEMS  ", "job_title": "QA"},
        headers=mutation_headers(csrf_token),
    )

    assert created.status_code == 201
    assert created.json()["company"]["name"] == "Acme Systems"
    assert created.json()["status"] == "saved"
    assert created.json()["salary_min"] == "80000.00"
    assert second.status_code == 201
    assert second.json()["company"]["id"] == created.json()["company"]["id"]
    assert db_session.scalar(select(func.count()).select_from(Company)) == 1
    history = db_session.scalars(
        select(ApplicationStatusHistory).where(
            ApplicationStatusHistory.application_id == UUID(created.json()["id"])
        )
    ).all()
    assert len(history) == 1
    assert history[0].previous_status is None
    assert history[0].new_status == "saved"
    owner = db_session.scalar(
        select(User).where(User.email == "applications@example.com")
    )
    assert owner is not None
    assert history[0].changed_by_user_id == owner.id


@pytest.mark.anyio
async def test_application_update_records_only_real_status_changes(client, db_session):
    csrf_token = await register(client, "status@example.com")
    created = await client.post(
        APPLICATIONS_URL,
        json=APPLICATION,
        headers=mutation_headers(csrf_token),
    )
    application_id = created.json()["id"]

    unchanged = await client.patch(
        f"{APPLICATIONS_URL}/{application_id}",
        json={"status": "saved"},
        headers=mutation_headers(csrf_token),
    )
    changed = await client.patch(
        f"{APPLICATIONS_URL}/{application_id}",
        json={"status": "applied", "date_applied": "2026-12-10"},
        headers=mutation_headers(csrf_token),
    )

    assert unchanged.status_code == 200
    assert changed.status_code == 200
    history = db_session.scalars(
        select(ApplicationStatusHistory)
        .where(ApplicationStatusHistory.application_id == UUID(application_id))
        .order_by(ApplicationStatusHistory.changed_at)
    ).all()
    assert [(item.previous_status, item.new_status) for item in history] == [
        (None, "saved"),
        ("saved", "applied"),
    ]


@pytest.mark.anyio
async def test_application_list_search_filters_sort_and_pagination(client):
    csrf_token = await register(client, "listing@example.com")
    for payload in (
        {**APPLICATION, "status": "applied", "date_applied": "2026-12-10"},
        {
            **APPLICATION,
            "company_name": "Other Corp",
            "status": "applied",
            "employment_type": "contract",
            "date_applied": "2026-12-11",
        },
        {
            **APPLICATION,
            "job_title": "Product Designer",
            "status": "saved",
            "date_applied": "2026-12-09",
        },
    ):
        response = await client.post(
            APPLICATIONS_URL,
            json=payload,
            headers=mutation_headers(csrf_token),
        )
        assert response.status_code == 201

    response = await client.get(
        APPLICATIONS_URL
        + "?search=engineer&status=applied&employment_type=full_time"
        "&sort_by=date_applied&sort_order=asc&page=1&page_size=1"
    )
    assert response.status_code == 200
    assert response.json()["total"] == 1
    assert response.json()["page"] == 1
    assert len(response.json()["items"]) == 1
    assert response.json()["items"][0]["job_title"] == "Software Engineer"

    sorted_results = await client.get(
        APPLICATIONS_URL + "?search=engineer&sort_by=date_applied&sort_order=asc"
    )
    sorted_items = sorted_results.json()["items"]
    assert [item["date_applied"] for item in sorted_items] == [
        "2026-12-10",
        "2026-12-11",
    ]

    second_page = await client.get(APPLICATIONS_URL + "?page=2&page_size=1")
    assert second_page.status_code == 200
    assert len(second_page.json()["items"]) == 1


@pytest.mark.anyio
async def test_other_users_cannot_read_update_delete_or_view_history(client):
    first_csrf = await register(client, "owner@example.com")
    created = await client.post(
        APPLICATIONS_URL,
        json=APPLICATION,
        headers=mutation_headers(first_csrf),
    )
    application_id = created.json()["id"]

    from app.main import app

    other_client = httpx.AsyncClient(
        transport=httpx.ASGITransport(app=app),
        base_url="http://testserver",
    )
    try:
        other_csrf = await register(other_client, "other@example.com")
        for path in (
            f"{APPLICATIONS_URL}/{application_id}",
            f"{APPLICATIONS_URL}/{application_id}/history",
        ):
            assert (await other_client.get(path)).status_code == 404

        updated = await other_client.patch(
            f"{APPLICATIONS_URL}/{application_id}",
            json={"status": "rejected"},
            headers=mutation_headers(other_csrf),
        )
        deleted = await other_client.delete(
            f"{APPLICATIONS_URL}/{application_id}",
            headers=mutation_headers(other_csrf),
        )
        assert updated.status_code == 404
        assert deleted.status_code == 404
        assert (
            await client.get(f"{APPLICATIONS_URL}/{application_id}")
        ).status_code == 200

        other_company = await other_client.post(
            COMPANIES_URL,
            json={"name": "Acme Systems"},
            headers=mutation_headers(other_csrf),
        )
        own_companies = await other_client.get(COMPANIES_URL)
        assert other_company.status_code == 201
        assert own_companies.json()["items"][0]["id"] == other_company.json()["id"]
        assert other_company.json()["id"] != created.json()["company"]["id"]
    finally:
        await other_client.aclose()


@pytest.mark.anyio
async def test_invalid_salary_and_unauthenticated_access_are_rejected(client):
    csrf_token = await register(client, "invalid@example.com")
    invalid = await client.post(
        APPLICATIONS_URL,
        json={**APPLICATION, "salary_min": 150000, "salary_max": 100000},
        headers=mutation_headers(csrf_token),
    )
    assert invalid.status_code == 422

    from app.main import app

    unauthenticated = httpx.AsyncClient(
        transport=httpx.ASGITransport(app=app),
        base_url="http://testserver",
    )
    try:
        assert (await unauthenticated.get(APPLICATIONS_URL)).status_code == 401
        assert (await unauthenticated.get(COMPANIES_URL)).status_code == 401
        assert (
            await unauthenticated.post(
                APPLICATIONS_URL,
                json=APPLICATION,
                headers=mutation_headers("not-a-token"),
            )
        ).status_code == 401
    finally:
        await unauthenticated.aclose()


@pytest.mark.anyio
async def test_application_mutations_require_csrf(client):
    await register(client, "csrf-applications@example.com")

    response = await client.post(
        APPLICATIONS_URL,
        json=APPLICATION,
        headers={"Origin": ORIGIN},
    )

    assert response.status_code == 403
    assert (
        await client.get(APPLICATIONS_URL)
    ).json()["total"] == 0


@pytest.mark.anyio
async def test_application_delete_removes_application(client, db_session):
    csrf_token = await register(client, "delete@example.com")
    created = await client.post(
        APPLICATIONS_URL,
        json=APPLICATION,
        headers=mutation_headers(csrf_token),
    )
    application_id = created.json()["id"]

    deleted = await client.delete(
        f"{APPLICATIONS_URL}/{application_id}",
        headers=mutation_headers(csrf_token),
    )

    assert deleted.status_code == 204
    assert (
        await client.get(f"{APPLICATIONS_URL}/{application_id}")
    ).status_code == 404
    assert db_session.scalar(
        select(func.count()).select_from(Application).where(
            Application.id == UUID(application_id)
        )
    ) == 0


def test_application_payload_rejects_reversed_salary_range():
    with pytest.raises(
        ValueError, match="Minimum salary cannot exceed maximum salary"
    ):
        ApplicationCreate.model_validate(
            {**APPLICATION, "salary_min": 150000, "salary_max": 100000}
        )
