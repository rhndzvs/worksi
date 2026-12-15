from datetime import UTC, datetime, timedelta

import httpx
import pytest
from sqlalchemy import select

from app.api.dependencies import SESSION_COOKIE_NAME
from app.core.security import verify_password
from app.models import User, UserSession

ORIGIN = "http://localhost:3000"
REGISTER_URL = "/api/v1/auth/register"
LOGIN_URL = "/api/v1/auth/login"
ME_URL = "/api/v1/auth/me"
PROFILE_URL = "/api/v1/users/me"
PASSWORD_URL = "/api/v1/users/me/password"
LOGOUT_URL = "/api/v1/auth/logout"

ACCOUNT = {
    "name": "  Alex Jobseeker  ",
    "email": "  Alex.Example@Example.com ",
    "password": "a-very-long-password-123",
}


def origin_headers() -> dict[str, str]:
    return {"Origin": ORIGIN}


async def register(client, payload: dict[str, str] | None = None):
    return await client.post(
        REGISTER_URL,
        json=payload or ACCOUNT,
        headers=origin_headers(),
    )


async def login(client, email: str = "alex.example@example.com"):
    return await client.post(
        LOGIN_URL,
        json={"email": email, "password": ACCOUNT["password"]},
        headers=origin_headers(),
    )


@pytest.mark.anyio
async def test_register_normalizes_email_and_creates_argon2_session(client, db_session):
    response = await register(client)

    assert response.status_code == 201
    assert response.json()["name"] == "Alex Jobseeker"
    assert response.json()["email"] == "alex.example@example.com"
    assert "password_hash" not in response.json()
    session_cookie = response.cookies.get(SESSION_COOKIE_NAME)
    assert session_cookie
    assert "httponly" in response.headers["set-cookie"].lower()
    assert response.headers["x-csrf-token"]

    user = db_session.scalar(select(User))
    assert user is not None
    assert user.password_hash.startswith("$argon2id$")
    assert user.password_hash != ACCOUNT["password"]
    stored_session = db_session.scalar(select(UserSession))
    assert stored_session is not None
    assert stored_session.token_hash != session_cookie
    assert stored_session.csrf_token == response.headers["x-csrf-token"]


@pytest.mark.anyio
async def test_registration_rejects_duplicate_normalized_email(client):
    assert (await register(client)).status_code == 201

    response = await register(
        client,
        {
            "name": "Alex Again",
            "email": "ALEX.EXAMPLE@example.com",
            "password": "another-long-password-123",
        },
    )

    assert response.status_code == 409
    assert response.json()["detail"] == "An account with this email already exists"


@pytest.mark.anyio
async def test_registration_rejects_invalid_email_and_short_password(client):
    response = await register(
        client,
        {"name": "A", "email": "not-an-email", "password": "short"},
    )

    assert response.status_code == 422


@pytest.mark.anyio
async def test_login_succeeds_and_returns_generic_errors(client):
    await register(client)

    successful = await login(client)
    assert successful.status_code == 200
    assert successful.json()["email"] == "alex.example@example.com"
    assert successful.headers["x-csrf-token"]

    incorrect_password = await client.post(
        LOGIN_URL,
        json={"email": "alex.example@example.com", "password": "wrong-password"},
        headers=origin_headers(),
    )
    unknown_email = await client.post(
        LOGIN_URL,
        json={"email": "unknown@example.com", "password": "wrong-password"},
        headers=origin_headers(),
    )

    assert incorrect_password.status_code == 401
    assert incorrect_password.json() == unknown_email.json()


@pytest.mark.anyio
async def test_auth_me_requires_a_valid_session(client):
    unauthenticated = await client.get(ME_URL)
    assert unauthenticated.status_code == 401

    await register(client)
    response = await client.get(ME_URL)

    assert response.status_code == 200
    assert response.json()["email"] == "alex.example@example.com"
    assert response.headers["x-csrf-token"]


@pytest.mark.anyio
async def test_expired_session_is_rejected_and_removed(client, db_session):
    await register(client)
    session = db_session.scalar(select(UserSession))
    assert session is not None
    session.expires_at = datetime.now(UTC) - timedelta(seconds=1)
    db_session.commit()

    response = await client.get(ME_URL)

    assert response.status_code == 401
    assert db_session.scalar(select(UserSession)) is None


@pytest.mark.anyio
async def test_logout_revokes_the_session(client):
    await register(client)
    me_response = await client.get(ME_URL)
    csrf_token = me_response.headers["x-csrf-token"]

    response = await client.post(
        LOGOUT_URL,
        headers={**origin_headers(), "X-CSRF-Token": csrf_token},
    )

    assert response.status_code == 204
    assert client.cookies.get(SESSION_COOKIE_NAME) is None
    assert (await client.get(ME_URL)).status_code == 401


@pytest.mark.anyio
async def test_profile_can_be_retrieved_and_updated(client):
    await register(client)
    csrf_token = (await client.get(ME_URL)).headers["x-csrf-token"]

    profile = await client.get(PROFILE_URL)
    updated = await client.patch(
        PROFILE_URL,
        json={"name": "Alex Updated", "email": " ALEX@EXAMPLE.COM "},
        headers={**origin_headers(), "X-CSRF-Token": csrf_token},
    )

    assert profile.status_code == 200
    assert updated.status_code == 200
    assert updated.json()["name"] == "Alex Updated"
    assert updated.json()["email"] == "alex@example.com"


@pytest.mark.anyio
async def test_profile_is_scoped_to_the_authenticated_account(client):
    await register(client)

    from app.main import app

    second_client = httpx.AsyncClient(
        transport=httpx.ASGITransport(app=app),
        base_url="http://testserver",
    )
    try:
        second_registration = await second_client.post(
            REGISTER_URL,
            json={
                "name": "Taylor Jobseeker",
                "email": "taylor@example.com",
                "password": ACCOUNT["password"],
            },
            headers=origin_headers(),
        )
        assert second_registration.status_code == 201

        first_profile = await client.get(PROFILE_URL)
        second_profile = await second_client.get(PROFILE_URL)

        assert first_profile.json()["email"] == "alex.example@example.com"
        assert second_profile.json()["email"] == "taylor@example.com"
        assert first_profile.json()["id"] != second_profile.json()["id"]
    finally:
        await second_client.aclose()


@pytest.mark.anyio
async def test_unauthenticated_profile_access_is_rejected(client):
    assert (await client.get(PROFILE_URL)).status_code == 401


@pytest.mark.anyio
async def test_profile_mutations_require_csrf_token(client):
    await register(client)

    response = await client.patch(
        PROFILE_URL,
        json={"name": "Attempted Change"},
        headers=origin_headers(),
    )

    assert response.status_code == 403
    assert (await client.get(PROFILE_URL)).json()["name"] == "Alex Jobseeker"


@pytest.mark.anyio
async def test_mutations_require_an_allowed_origin(client):
    response = await register(
        client,
        {
            "name": "Alex Jobseeker",
            "email": "alex@example.com",
            "password": ACCOUNT["password"],
        },
    )
    assert response.status_code == 201

    csrf_token = (await client.get(ME_URL)).headers["x-csrf-token"]
    response = await client.patch(
        PROFILE_URL,
        json={"name": "Blocked Change"},
        headers={"Origin": "https://attacker.example", "X-CSRF-Token": csrf_token},
    )

    assert response.status_code == 403


@pytest.mark.anyio
async def test_password_change_keeps_current_session_and_revokes_others(
    client, db_session
):
    await register(client)
    current_csrf = (await client.get(ME_URL)).headers["x-csrf-token"]

    from app.main import app

    second_client = httpx.AsyncClient(
        transport=httpx.ASGITransport(app=app),
        base_url="http://testserver",
    )
    second_login = await second_client.post(
        LOGIN_URL,
        json={"email": "alex.example@example.com", "password": ACCOUNT["password"]},
        headers=origin_headers(),
    )
    assert second_login.status_code == 200

    changed = await client.post(
        PASSWORD_URL,
        json={
            "current_password": ACCOUNT["password"],
            "new_password": "a-new-long-password-456",
        },
        headers={**origin_headers(), "X-CSRF-Token": current_csrf},
    )

    assert changed.status_code == 200
    assert changed.headers["x-csrf-token"]
    assert (await client.get(ME_URL)).status_code == 200
    assert (await second_client.get(ME_URL)).status_code == 401

    user = db_session.scalar(select(User))
    assert user is not None
    assert verify_password("a-new-long-password-456", user.password_hash)
    assert not verify_password(ACCOUNT["password"], user.password_hash)
    old_password_login = await client.post(
        LOGIN_URL,
        json={"email": "alex.example@example.com", "password": ACCOUNT["password"]},
        headers=origin_headers(),
    )
    new_password_login = await client.post(
        LOGIN_URL,
        json={
            "email": "alex.example@example.com",
            "password": "a-new-long-password-456",
        },
        headers=origin_headers(),
    )
    assert old_password_login.status_code == 401
    assert new_password_login.status_code == 200

    await second_client.aclose()


@pytest.mark.anyio
async def test_password_change_rejects_incorrect_current_password(
    client, db_session
):
    await register(client)
    csrf_token = (await client.get(ME_URL)).headers["x-csrf-token"]

    response = await client.post(
        PASSWORD_URL,
        json={
            "current_password": "incorrect",
            "new_password": "a-new-long-password-456",
        },
        headers={**origin_headers(), "X-CSRF-Token": csrf_token},
    )

    assert response.status_code == 400
    user = db_session.scalar(select(User))
    assert user is not None
    assert verify_password(ACCOUNT["password"], user.password_hash)
