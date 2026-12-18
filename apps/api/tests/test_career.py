from datetime import UTC, datetime, timedelta
from uuid import UUID

import httpx
import pytest
from sqlalchemy import func, select

from app.models import Activity, Application, ApplicationContact, Task

ORIGIN = "http://localhost:3000"
AUTH_URL = "/api/v1/auth/register"
APPLICATIONS_URL = "/api/v1/applications"
TASKS_URL = "/api/v1/tasks"
CONTACTS_URL = "/api/v1/contacts"
INTERVIEW = {
    "title": "Technical round",
    "type": "technical",
    "scheduled_at": "2027-01-15T10:00:00+08:00",
    "timezone": "Asia/Manila",
    "duration_minutes": 60,
    "format": "online",
    "meeting_url": "https://meet.example.com/technical",
    "interviewer_name": "Jordan Lee",
    "interviewer_contact": "jordan@example.com",
    "status": "scheduled",
}
ASSESSMENT = {
    "title": "Take-home project",
    "type": "take_home",
    "description": "Build a small example app",
    "due_at": "2027-01-20T23:59:00+08:00",
    "timezone": "Asia/Manila",
    "status": "not_started",
}
APPLICATION = {
    "company_name": "Career Test Co",
    "job_title": "Software Engineer",
    "employment_type": "full_time",
    "work_arrangement": "remote",
    "status": "applied",
}


async def register(client: httpx.AsyncClient, email: str) -> str:
    response = await client.post(
        AUTH_URL,
        json={
            "name": "Career Tester",
            "email": email,
            "password": "a-very-long-password-123",
        },
        headers={"Origin": ORIGIN},
    )
    assert response.status_code == 201, response.text
    me = await client.get("/api/v1/auth/me")
    return me.headers["x-csrf-token"]


def headers(csrf_token: str) -> dict[str, str]:
    return {"Origin": ORIGIN, "X-CSRF-Token": csrf_token}


async def create_application(
    client: httpx.AsyncClient, csrf_token: str, *, title: str = "Software Engineer"
) -> str:
    response = await client.post(
        APPLICATIONS_URL,
        json={**APPLICATION, "job_title": title},
        headers=headers(csrf_token),
    )
    assert response.status_code == 201, response.text
    return response.json()["id"]


@pytest.mark.anyio
async def test_interview_crud_multiple_rounds_activity_and_user_isolation(client):
    owner_csrf = await register(client, "interview-owner@example.com")
    application_id = await create_application(client, owner_csrf)
    first = await client.post(
        f"{APPLICATIONS_URL}/{application_id}/interviews",
        json=INTERVIEW,
        headers=headers(owner_csrf),
    )
    second = await client.post(
        f"{APPLICATIONS_URL}/{application_id}/interviews",
        json={**INTERVIEW, "title": "Final round", "type": "final"},
        headers=headers(owner_csrf),
    )
    assert first.status_code == 201, first.text
    assert second.status_code == 201, second.text

    interview_id = first.json()["id"]
    listing = await client.get(f"{APPLICATIONS_URL}/{application_id}/interviews")
    assert listing.status_code == 200 and listing.json()["total"] == 2
    assert (await client.get(f"/api/v1/interviews/{interview_id}")).status_code == 200

    updated = await client.patch(
        f"/api/v1/interviews/{interview_id}",
        json={"status": "completed", "outcome": "Strong technical discussion"},
        headers=headers(owner_csrf),
    )
    assert updated.status_code == 200
    assert updated.json()["status"] == "completed"
    assert updated.json()["outcome"] == "Strong technical discussion"

    from app.main import app

    other = httpx.AsyncClient(
        transport=httpx.ASGITransport(app=app), base_url="http://testserver"
    )
    try:
        other_csrf = await register(other, "interview-other@example.com")
        assert (
            await other.get(f"/api/v1/interviews/{interview_id}")
        ).status_code == 404
        assert (
            await other.patch(
                f"/api/v1/interviews/{interview_id}",
                json={"status": "cancelled"},
                headers=headers(other_csrf),
            )
        ).status_code == 404
        assert (
            await other.get(f"{APPLICATIONS_URL}/{application_id}/interviews")
        ).status_code == 404
    finally:
        await other.aclose()

    activities = await client.get(f"{APPLICATIONS_URL}/{application_id}/activities")
    titles = [item["title"] for item in activities.json()["events"]]
    assert any(title.startswith("Interview scheduled:") for title in titles)
    assert any(title.startswith("Interview completed:") for title in titles)
    deleted = await client.delete(
        f"/api/v1/interviews/{interview_id}", headers=headers(owner_csrf)
    )
    assert deleted.status_code == 204
    assert (await client.get(f"/api/v1/interviews/{interview_id}")).status_code == 404


@pytest.mark.anyio
async def test_assessments_crud_deadline_status_and_ownership(client):
    owner_csrf = await register(client, "assessment-owner@example.com")
    application_id = await create_application(client, owner_csrf)
    created = await client.post(
        f"{APPLICATIONS_URL}/{application_id}/assessments",
        json=ASSESSMENT,
        headers=headers(owner_csrf),
    )
    optional_deadline = await client.post(
        f"{APPLICATIONS_URL}/{application_id}/assessments",
        json={"title": "Personality questionnaire", "type": "personality"},
        headers=headers(owner_csrf),
    )
    assert created.status_code == 201, created.text
    assert optional_deadline.status_code == 201, optional_deadline.text
    assert optional_deadline.json()["due_at"] is None

    assessment_id = created.json()["id"]
    changed = await client.patch(
        f"/api/v1/assessments/{assessment_id}",
        json={
            "status": "submitted",
            "submission_url": "https://submit.example.com/project",
            "result": "Submitted on time",
        },
        headers=headers(owner_csrf),
    )
    assert changed.status_code == 200, changed.text
    assert changed.json()["status"] == "submitted"
    assert changed.json()["submission_url"] == "https://submit.example.com/project"

    invalid = await client.post(
        f"{APPLICATIONS_URL}/{application_id}/assessments",
        json={
            "title": "Mismatched date",
            "type": "technical_test",
            "due_at": "2027-01-20T12:00:00+00:00",
        },
        headers=headers(owner_csrf),
    )
    assert invalid.status_code == 422
    listed = await client.get(f"{APPLICATIONS_URL}/{application_id}/assessments")
    assert listed.status_code == 200 and listed.json()["total"] == 2
    activities = await client.get(f"{APPLICATIONS_URL}/{application_id}/activities")
    assert any(
        "Assessment submitted:" in item["title"] for item in activities.json()["events"]
    )
    deleted = await client.delete(
        f"/api/v1/assessments/{assessment_id}", headers=headers(owner_csrf)
    )
    assert deleted.status_code == 204


@pytest.mark.anyio
async def test_tasks_completion_reopen_due_filters_and_no_due_date(client, db_session):
    csrf_token = await register(client, "task-owner@example.com")
    application_id = await create_application(client, csrf_token)
    past_due = (datetime.now(UTC) - timedelta(days=2)).isoformat()
    overdue = await client.post(
        TASKS_URL,
        json={
            "application_id": application_id,
            "title": "Follow up with recruiter",
            "type": "follow_up_email",
            "priority": "high",
            "due_at": past_due,
            "timezone": "UTC",
        },
        headers=headers(csrf_token),
    )
    no_due_date = await client.post(
        TASKS_URL,
        json={"title": "Research the company", "type": "research_company"},
        headers=headers(csrf_token),
    )
    assert overdue.status_code == 201, overdue.text
    assert overdue.json()["overdue"] is True
    assert no_due_date.status_code == 201, no_due_date.text
    assert no_due_date.json()["due_at"] is None
    overdue_task_id = overdue.json()["id"]

    overdue_list = await client.get(f"{TASKS_URL}?due=overdue&priority=high")
    assert overdue_list.status_code == 200
    assert overdue_list.json()["total"] == 1
    assert overdue_list.json()["items"][0]["id"] == overdue_task_id

    search_list = await client.get(f"{TASKS_URL}?search=RESEARCH")
    assert search_list.status_code == 200
    assert search_list.json()["total"] == 1
    assert search_list.json()["items"][0]["id"] == no_due_date.json()["id"]
    no_search_match = await client.get(f"{TASKS_URL}?search=unmatched-term")
    assert no_search_match.status_code == 200
    assert no_search_match.json()["total"] == 0

    completed = await client.patch(
        f"{TASKS_URL}/{overdue_task_id}",
        json={"status": "completed"},
        headers=headers(csrf_token),
    )
    assert completed.status_code == 200
    assert completed.json()["completed_at"] is not None
    assert completed.json()["overdue"] is False
    reopened = await client.patch(
        f"{TASKS_URL}/{overdue_task_id}",
        json={"status": "pending"},
        headers=headers(csrf_token),
    )
    assert reopened.status_code == 200 and reopened.json()["completed_at"] is None

    app_timeline = await client.get(f"{APPLICATIONS_URL}/{application_id}/activities")
    timeline_titles = [item["title"] for item in app_timeline.json()["events"]]
    assert any(title.startswith("Task created:") for title in timeline_titles)
    assert "Task completed: Follow up with recruiter" in timeline_titles

    owner = db_session.scalar(
        select(Application).where(Application.id == UUID(application_id))
    )
    assert owner is not None
    assert (
        db_session.scalar(
            select(func.count()).select_from(Task).where(Task.user_id == owner.user_id)
        )
        == 2
    )


@pytest.mark.anyio
async def test_contacts_are_reusable_and_associations_are_owner_scoped(
    client, db_session
):
    owner_csrf = await register(client, "contact-owner@example.com")
    application_id = await create_application(client, owner_csrf, title="Engineer A")
    second_application_id = await create_application(
        client, owner_csrf, title="Engineer B"
    )
    application = (await client.get(f"{APPLICATIONS_URL}/{application_id}")).json()
    created = await client.post(
        CONTACTS_URL,
        json={
            "full_name": "Morgan Recruiter",
            "role": "Talent Partner",
            "company_id": application["company"]["id"],
            "email": "MORGAN@EXAMPLE.COM",
            "phone": "+1 555 0100",
            "linkedin_url": "https://www.linkedin.com/in/morgan",
        },
        headers=headers(owner_csrf),
    )
    assert created.status_code == 201, created.text
    contact_id = created.json()["id"]
    assert created.json()["email"] == "morgan@example.com"

    first_association = await client.post(
        f"{APPLICATIONS_URL}/{application_id}/contacts",
        json={"contact_id": contact_id},
        headers=headers(owner_csrf),
    )
    duplicate_association = await client.post(
        f"{APPLICATIONS_URL}/{application_id}/contacts",
        json={"contact_id": contact_id},
        headers=headers(owner_csrf),
    )
    second_association = await client.post(
        f"{APPLICATIONS_URL}/{second_application_id}/contacts",
        json={"contact_id": contact_id},
        headers=headers(owner_csrf),
    )
    assert first_association.status_code == 201
    assert duplicate_association.status_code == 201
    assert second_association.status_code == 201
    assert db_session.scalar(select(func.count()).select_from(ApplicationContact)) == 2

    created_and_linked = await client.post(
        f"{APPLICATIONS_URL}/{second_application_id}/contacts/create",
        json={"full_name": "Created while linking", "role": "Recruiter"},
        headers=headers(owner_csrf),
    )
    assert created_and_linked.status_code == 201, created_and_linked.text
    linked_contacts = (
        await client.get(f"{APPLICATIONS_URL}/{second_application_id}/contacts")
    ).json()
    assert any(
        item["contact"]["id"] == created_and_linked.json()["id"]
        for item in linked_contacts
    )
    assert db_session.scalar(select(func.count()).select_from(ApplicationContact)) == 3

    associated_applications = await client.get(
        f"{CONTACTS_URL}/{contact_id}/applications"
    )
    assert associated_applications.status_code == 200
    assert associated_applications.json()["total"] == 2
    removed = await client.delete(
        f"{APPLICATIONS_URL}/{application_id}/contacts/{contact_id}",
        headers=headers(owner_csrf),
    )
    assert removed.status_code == 204
    assert (await client.get(f"{CONTACTS_URL}/{contact_id}")).status_code == 200

    from app.main import app

    other = httpx.AsyncClient(
        transport=httpx.ASGITransport(app=app), base_url="http://testserver"
    )
    try:
        other_csrf = await register(other, "contact-other@example.com")
        assert (await other.get(f"{CONTACTS_URL}/{contact_id}")).status_code == 404
        assert (
            await other.post(
                f"{APPLICATIONS_URL}/{application_id}/contacts",
                json={"contact_id": contact_id},
                headers=headers(other_csrf),
            )
        ).status_code == 404
        assert (
            await other.post(
                f"{APPLICATIONS_URL}/{application_id}/contacts/create",
                json={"full_name": "Must not be created"},
                headers=headers(other_csrf),
            )
        ).status_code == 404
        assert (await other.get(CONTACTS_URL)).json()["total"] == 0
    finally:
        await other.aclose()


@pytest.mark.anyio
async def test_application_deletion_cascades_owned_work_but_keeps_contacts(
    client, db_session
):
    csrf_token = await register(client, "deletion-owner@example.com")
    application_id = await create_application(client, csrf_token)
    contact = await client.post(
        CONTACTS_URL,
        json={"full_name": "Reusable Contact"},
        headers=headers(csrf_token),
    )
    assert contact.status_code == 201
    contact_id = contact.json()["id"]
    await client.post(
        f"{APPLICATIONS_URL}/{application_id}/contacts",
        json={"contact_id": contact_id},
        headers=headers(csrf_token),
    )
    interview = await client.post(
        f"{APPLICATIONS_URL}/{application_id}/interviews",
        json=INTERVIEW,
        headers=headers(csrf_token),
    )
    task = await client.post(
        TASKS_URL,
        json={
            "application_id": application_id,
            "title": "Follow up",
            "type": "follow_up_call",
        },
        headers=headers(csrf_token),
    )
    assert interview.status_code == 201
    assert task.status_code == 201

    deleted = await client.delete(
        f"{APPLICATIONS_URL}/{application_id}", headers=headers(csrf_token)
    )
    assert deleted.status_code == 204
    assert (await client.get(f"{CONTACTS_URL}/{contact_id}")).status_code == 200
    assert (
        await client.get(f"/api/v1/interviews/{interview.json()['id']}")
    ).status_code == 404
    assert (await client.get(f"{TASKS_URL}/{task.json()['id']}")).status_code == 404
    assert db_session.scalar(select(func.count()).select_from(ApplicationContact)) == 0
    assert (
        db_session.scalar(
            select(func.count())
            .select_from(Activity)
            .where(Activity.application_id == UUID(application_id))
        )
        == 0
    )


@pytest.mark.anyio
async def test_career_endpoints_require_authentication_and_csrf(client):
    unauthenticated = await client.get(TASKS_URL)
    assert unauthenticated.status_code == 401
    csrf_token = await register(client, "csrf-career@example.com")
    application_id = await create_application(client, csrf_token)
    missing_csrf = await client.post(
        f"{APPLICATIONS_URL}/{application_id}/interviews",
        json=INTERVIEW,
        headers={"Origin": ORIGIN},
    )
    assert missing_csrf.status_code == 403
    assert (
        await client.get(f"{APPLICATIONS_URL}/{application_id}/activities")
    ).status_code == 200
