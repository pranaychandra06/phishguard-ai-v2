import pytest
from uuid import uuid4


@pytest.fixture
def user_data():
    return {
        "full_name": "Automated Test User",
        "email": f"test-{uuid4().hex}@example.com",
        "password": "TestOnlyPassword@2026"
    }


@pytest.fixture
def registered_user(client, user_data):

    response = client.post(
        "/api/auth/register",
        json=user_data
    )

    assert response.status_code == 201

    return user_data


@pytest.fixture
def auth_headers(client, registered_user):

    response = client.post(
        "/api/auth/login",
        data={
            "username": registered_user["email"],
            "password": registered_user["password"]
        }
    )

    assert response.status_code == 200

    token = response.json()["access_token"]

    return {
        "Authorization": f"Bearer {token}"
    }


def test_user_registration(client, user_data):

    response = client.post(
        "/api/auth/register",
        json=user_data
    )

    assert response.status_code == 201

    result = response.json()

    assert result["email"] == user_data["email"]
    assert result["full_name"] == user_data["full_name"]
    assert result["is_active"] is True


def test_password_not_exposed(client, user_data):

    response = client.post(
        "/api/auth/register",
        json=user_data
    )

    assert response.status_code == 201

    result = response.json()

    assert "password" not in result
    assert "password_hash" not in result


def test_duplicate_registration(
    client,
    registered_user
):

    response = client.post(
        "/api/auth/register",
        json=registered_user
    )

    assert response.status_code == 409


def test_invalid_email(client, user_data):

    user_data["email"] = "invalid-email"

    response = client.post(
        "/api/auth/register",
        json=user_data
    )

    assert response.status_code == 422


def test_short_password(client, user_data):

    user_data["password"] = "123"

    response = client.post(
        "/api/auth/register",
        json=user_data
    )

    assert response.status_code == 422


def test_missing_name(client, user_data):

    user_data.pop("full_name")

    response = client.post(
        "/api/auth/register",
        json=user_data
    )

    assert response.status_code == 422


def test_empty_name(client, user_data):

    user_data["full_name"] = "   "

    response = client.post(
        "/api/auth/register",
        json=user_data
    )

    assert response.status_code == 422


def test_successful_login(
    client,
    registered_user
):

    response = client.post(
        "/api/auth/login",
        data={
            "username": registered_user["email"],
            "password": registered_user["password"]
        }
    )

    assert response.status_code == 200

    result = response.json()

    assert "access_token" in result
    assert result["token_type"] == "bearer"


def test_incorrect_password(
    client,
    registered_user
):

    response = client.post(
        "/api/auth/login",
        data={
            "username": registered_user["email"],
            "password": "IncorrectPassword@2026"
        }
    )

    assert response.status_code == 401


def test_nonexistent_user(client):

    response = client.post(
        "/api/auth/login",
        data={
            "username": f"{uuid4().hex}@example.com",
            "password": "TestOnlyPassword@2026"
        }
    )

    assert response.status_code == 401


def test_authenticated_profile(
    client,
    registered_user,
    auth_headers
):

    response = client.get(
        "/api/auth/me",
        headers=auth_headers
    )

    assert response.status_code == 200

    result = response.json()

    assert result["email"] == registered_user["email"]
    assert "password_hash" not in result


def test_invalid_token(client):

    response = client.get(
        "/api/auth/me",
        headers={
            "Authorization": "Bearer invalid_token"
        }
    )

    assert response.status_code == 401


@pytest.mark.parametrize(
    "endpoint",
    [
        "/api/auth/me",
        "/api/history",
        "/api/history/statistics",
        "/api/settings",
        "/api/metrics",
        "/api/features",
        "/api/model-comparison"
    ]
)
def test_unauthorized_endpoints(client, endpoint):

    response = client.get(endpoint)

    assert response.status_code == 401


def test_unauthorized_scan(client):

    response = client.post(
        "/api/scan",
        json={
            "url": "https://www.google.com"
        }
    )

    assert response.status_code == 401


def test_unauthorized_history_deletion(client):

    response = client.delete("/api/history")

    assert response.status_code == 401


def test_default_user_settings(
    client,
    auth_headers
):

    response = client.get(
        "/api/settings",
        headers=auth_headers
    )

    assert response.status_code == 200
    assert response.json()["save_history"] is True


def test_new_user_empty_history(
    client,
    auth_headers
):

    response = client.get(
        "/api/history",
        headers=auth_headers
    )

    assert response.status_code == 200
    assert response.json() == []