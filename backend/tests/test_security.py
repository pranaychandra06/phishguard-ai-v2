import jwt
import pytest

from uuid import uuid4
from datetime import datetime, timedelta, timezone

from security import SECRET_KEY, ALGORITHM


@pytest.fixture
def account(client):

    data = {
        "full_name": "Security Test User",
        "email": f"security-{uuid4().hex}@example.com",
        "password": "TestOnlyPassword@2026"
    }

    response = client.post(
        "/api/auth/register",
        json=data
    )

    assert response.status_code == 201

    data["id"] = response.json()["id"]

    return data


@pytest.fixture
def token(client, account):

    response = client.post(
        "/api/auth/login",
        data={
            "username": account["email"],
            "password": account["password"]
        }
    )

    assert response.status_code == 200

    return response.json()["access_token"]


@pytest.fixture
def headers(token):

    return {
        "Authorization": f"Bearer {token}"
    }


def test_valid_token(client, headers):

    response = client.get(
        "/api/auth/me",
        headers=headers
    )

    assert response.status_code == 200


def test_expired_token(client, account):

    now = datetime.now(timezone.utc)

    expired_token = jwt.encode(
        {
            "sub": str(account["id"]),
            "token_version": 1,
            "iat": now - timedelta(hours=2),
            "exp": now - timedelta(hours=1)
        },
        SECRET_KEY,
        algorithm=ALGORITHM
    )

    response = client.get(
        "/api/auth/me",
        headers={
            "Authorization": f"Bearer {expired_token}"
        }
    )

    assert response.status_code == 401


def test_invalid_signature(client, account):

    now = datetime.now(timezone.utc)

    invalid_token = jwt.encode(
        {
            "sub": str(account["id"]),
            "token_version": 1,
            "iat": now,
            "exp": now + timedelta(minutes=30)
        },
        uuid4().hex + uuid4().hex,
        algorithm=ALGORITHM
    )

    response = client.get(
        "/api/auth/me",
        headers={
            "Authorization": f"Bearer {invalid_token}"
        }
    )

    assert response.status_code == 401


def test_missing_token_version(client, account):

    now = datetime.now(timezone.utc)

    invalid_token = jwt.encode(
        {
            "sub": str(account["id"]),
            "iat": now,
            "exp": now + timedelta(minutes=30)
        },
        SECRET_KEY,
        algorithm=ALGORITHM
    )

    response = client.get(
        "/api/auth/me",
        headers={
            "Authorization": f"Bearer {invalid_token}"
        }
    )

    assert response.status_code == 401


def test_password_change(client, account, headers):

    response = client.put(
        "/api/auth/change-password",
        headers=headers,
        json={
            "current_password": account["password"],
            "new_password": "NewTestPassword@2026",
            "confirm_password": "NewTestPassword@2026"
        }
    )

    assert response.status_code == 200


def test_incorrect_current_password(client, headers):

    response = client.put(
        "/api/auth/change-password",
        headers=headers,
        json={
            "current_password": "WrongPassword@2026",
            "new_password": "NewTestPassword@2026",
            "confirm_password": "NewTestPassword@2026"
        }
    )

    assert response.status_code == 400


def test_password_confirmation_mismatch(
    client, account, headers
):

    response = client.put(
        "/api/auth/change-password",
        headers=headers,
        json={
            "current_password": account["password"],
            "new_password": "NewTestPassword@2026",
            "confirm_password": "DifferentPassword@2026"
        }
    )

    assert response.status_code == 422


def test_short_new_password(client, account, headers):

    response = client.put(
        "/api/auth/change-password",
        headers=headers,
        json={
            "current_password": account["password"],
            "new_password": "123",
            "confirm_password": "123"
        }
    )

    assert response.status_code == 422


def test_same_password_rejected(client, account, headers):

    response = client.put(
        "/api/auth/change-password",
        headers=headers,
        json={
            "current_password": account["password"],
            "new_password": account["password"],
            "confirm_password": account["password"]
        }
    )

    assert response.status_code in [400, 422]


def test_token_revoked_after_password_change(
    client, account, headers
):

    response = client.put(
        "/api/auth/change-password",
        headers=headers,
        json={
            "current_password": account["password"],
            "new_password": "NewTestPassword@2026",
            "confirm_password": "NewTestPassword@2026"
        }
    )

    assert response.status_code == 200

    response = client.get(
        "/api/auth/me",
        headers=headers
    )

    assert response.status_code == 401


def test_old_password_rejected_after_change(
    client, account, headers
):

    response = client.put(
        "/api/auth/change-password",
        headers=headers,
        json={
            "current_password": account["password"],
            "new_password": "NewTestPassword@2026",
            "confirm_password": "NewTestPassword@2026"
        }
    )

    assert response.status_code == 200

    response = client.post(
        "/api/auth/login",
        data={
            "username": account["email"],
            "password": account["password"]
        }
    )

    assert response.status_code == 401


def test_new_password_login(client, account, headers):

    new_password = "NewTestPassword@2026"

    response = client.put(
        "/api/auth/change-password",
        headers=headers,
        json={
            "current_password": account["password"],
            "new_password": new_password,
            "confirm_password": new_password
        }
    )

    assert response.status_code == 200

    response = client.post(
        "/api/auth/login",
        data={
            "username": account["email"],
            "password": new_password
        }
    )

    assert response.status_code == 200
    assert "access_token" in response.json()


def test_unauthorized_password_change(client):

    response = client.put(
        "/api/auth/change-password",
        json={
            "current_password": "OldTestPassword@2026",
            "new_password": "NewTestPassword@2026",
            "confirm_password": "NewTestPassword@2026"
        }
    )

    assert response.status_code == 401