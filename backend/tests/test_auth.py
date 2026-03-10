import pytest
from httpx import AsyncClient


@pytest.fixture
async def registered_user(client: AsyncClient):
    """Register a fresh user and return the response data."""
    res = await client.post(
        "/api/auth/sign-up/email",
        json={"email": "signup@example.com", "password": "password123", "name": "Sign Up User"},
    )
    return res


async def test_sign_up_success(client: AsyncClient):
    res = await client.post(
        "/api/auth/sign-up/email",
        json={"email": "new1@example.com", "password": "password123", "name": "New User"},
    )
    assert res.status_code == 200


async def test_sign_up_returns_token_and_user(client: AsyncClient):
    res = await client.post(
        "/api/auth/sign-up/email",
        json={"email": "new2@example.com", "password": "password123", "name": "New User"},
    )
    data = res.json()
    assert "token" in data
    assert "user" in data
    assert data["user"]["email"] == "new2@example.com"
    assert "emailVerified" in data["user"]
    assert "hashed_password" not in data["user"]


async def test_sign_in_success(client: AsyncClient):
    await client.post(
        "/api/auth/sign-up/email",
        json={"email": "signin@example.com", "password": "password123", "name": "Sign In"},
    )
    res = await client.post(
        "/api/auth/sign-in/email",
        json={"email": "signin@example.com", "password": "password123"},
    )
    assert res.status_code == 200
    data = res.json()
    assert "token" in data
    assert data["user"]["email"] == "signin@example.com"


async def test_sign_in_sets_cookie(client: AsyncClient):
    await client.post(
        "/api/auth/sign-up/email",
        json={"email": "cookie@example.com", "password": "password123", "name": "Cookie User"},
    )
    res = await client.post(
        "/api/auth/sign-in/email",
        json={"email": "cookie@example.com", "password": "password123"},
    )
    assert "better-auth.session_token" in res.cookies


async def test_sign_out_invalidates_session(client: AsyncClient):
    reg = await client.post(
        "/api/auth/sign-up/email",
        json={"email": "signout@example.com", "password": "password123", "name": "Sign Out"},
    )
    token = reg.json()["token"]
    res = await client.post(
        "/api/auth/sign-out",
        cookies={"better-auth.session_token": token},
    )
    assert res.status_code == 200
    assert res.json()["success"] is True


async def test_protected_endpoint_requires_auth(client: AsyncClient, test_user):
    res = await client.get(f"/api/{test_user.id}/tasks")
    assert res.status_code == 401


async def test_sign_up_duplicate_email_returns_409(client: AsyncClient):
    await client.post(
        "/api/auth/sign-up/email",
        json={"email": "dup@example.com", "password": "password123", "name": "Dup"},
    )
    res = await client.post(
        "/api/auth/sign-up/email",
        json={"email": "dup@example.com", "password": "password123", "name": "Dup"},
    )
    assert res.status_code == 409
    assert "already exists" in res.json()["detail"]


async def test_sign_up_invalid_email_returns_422(client: AsyncClient):
    res = await client.post(
        "/api/auth/sign-up/email",
        json={"email": "not-an-email", "password": "password123", "name": "Bad Email"},
    )
    assert res.status_code == 422


async def test_sign_up_short_password_returns_422(client: AsyncClient):
    res = await client.post(
        "/api/auth/sign-up/email",
        json={"email": "short@example.com", "password": "1234567", "name": "Short Pass"},
    )
    assert res.status_code == 422


async def test_invalid_token_returns_401(client: AsyncClient, test_user):
    res = await client.get(
        f"/api/{test_user.id}/tasks",
        headers={"Authorization": "Bearer invalid-token-xyz"},
    )
    assert res.status_code == 401


async def test_get_session_no_cookie_returns_null(client: AsyncClient):
    res = await client.get("/api/auth/get-session")
    assert res.status_code == 200
    assert res.json() is None


async def test_get_session_returns_session_and_user(client: AsyncClient):
    reg = await client.post(
        "/api/auth/sign-up/email",
        json={"email": "getsession@example.com", "password": "password123", "name": "Get Session"},
    )
    token = reg.json()["token"]
    res = await client.get(
        "/api/auth/get-session",
        cookies={"better-auth.session_token": token},
    )
    assert res.status_code == 200
    data = res.json()
    assert data is not None
    assert "session" in data
    assert "user" in data
    assert data["session"]["token"] == token
    assert data["user"]["email"] == "getsession@example.com"
