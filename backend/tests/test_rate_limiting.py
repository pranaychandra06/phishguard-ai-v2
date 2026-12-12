import pytest
from uuid import uuid4

from rate_limiter import limiter


@pytest.fixture
def limited_client(client):

    limiter.reset()
    limiter.enabled = True

    try:
        yield client

    finally:
        limiter.reset()
        limiter.enabled = False


def create_account(client):

    data = {
        "full_name": "Rate Limit Test User",
        "email": f"rate-{uuid4().hex}@example.com",
        "password": "TestOnlyPassword@2026"
    }

    response = client.post(
        "/api/auth/register",
        json=data
    )

    assert response.status_code == 201

    response = client.post(
        "/api/auth/login",
        data={
            "username": data["email"],
            "password": data["password"]
        }
    )

    assert response.status_code == 200

    return {
        "Authorization":
        f"Bearer {response.json()['access_token']}"
    }


@pytest.fixture
def headers(limited_client):

    result = create_account(limited_client)

    limiter.reset()

    return result


def test_login_rate_limit(limited_client):

    credentials = {
        "username": "unknown@example.com",
        "password": "WrongPassword@2026"
    }

    for _ in range(5):

        response = limited_client.post(
            "/api/auth/login",
            data=credentials
        )

        assert response.status_code == 401

    response = limited_client.post(
        "/api/auth/login",
        data=credentials
    )

    assert response.status_code == 429


def test_registration_rate_limit(limited_client):

    for _ in range(3):

        response = limited_client.post(
            "/api/auth/register",
            json={
                "full_name": "Rate Test User",
                "email": f"{uuid4().hex}@example.com",
                "password": "TestOnlyPassword@2026"
            }
        )

        assert response.status_code == 201

    response = limited_client.post(
        "/api/auth/register",
        json={
            "full_name": "Blocked Test User",
            "email": f"{uuid4().hex}@example.com",
            "password": "TestOnlyPassword@2026"
        }
    )

    assert response.status_code == 429


def test_password_change_rate_limit(
    limited_client, headers
):

    payload = {
        "current_password": "WrongPassword@2026",
        "new_password": "NewTestPassword@2026",
        "confirm_password": "NewTestPassword@2026"
    }

    for _ in range(3):

        response = limited_client.put(
            "/api/auth/change-password",
            headers=headers,
            json=payload
        )

        assert response.status_code == 400

    response = limited_client.put(
        "/api/auth/change-password",
        headers=headers,
        json=payload
    )

    assert response.status_code == 429


def test_scan_rate_limit(limited_client, headers):

    for _ in range(20):

        response = limited_client.post(
            "/api/scan",
            headers=headers,
            json={"url": "https://example.com"}
        )

        assert response.status_code == 200

    response = limited_client.post(
        "/api/scan",
        headers=headers,
        json={"url": "https://example.com"}
    )

    assert response.status_code == 429


def test_history_rate_limit(limited_client, headers):

    for _ in range(30):

        response = limited_client.get(
            "/api/history",
            headers=headers
        )

        assert response.status_code == 200

    response = limited_client.get(
        "/api/history",
        headers=headers
    )

    assert response.status_code == 429


def test_settings_rate_limit(limited_client, headers):

    for _ in range(20):

        response = limited_client.get(
            "/api/settings",
            headers=headers
        )

        assert response.status_code == 200

    response = limited_client.get(
        "/api/settings",
        headers=headers
    )

    assert response.status_code == 429


def test_metrics_rate_limit(limited_client, headers):

    for _ in range(30):

        response = limited_client.get(
            "/api/metrics",
            headers=headers
        )

        assert response.status_code == 200

    response = limited_client.get(
        "/api/metrics",
        headers=headers
    )

    assert response.status_code == 429


def test_history_deletion_rate_limit(
    limited_client, headers
):

    for _ in range(5):

        response = limited_client.delete(
            "/api/history",
            headers=headers
        )

        assert response.status_code == 200

    response = limited_client.delete(
        "/api/history",
        headers=headers
    )

    assert response.status_code == 429


def test_threat_intelligence_rate_limit(
    limited_client, headers, monkeypatch
):

    async def mock_analyze_domain(domain):

        return {
            "domain": domain,
            "source": "Mock VirusTotal",
            "verdict": "No threats detected",
            "cached": False
        }

    monkeypatch.setattr(
        "main.analyze_domain",
        mock_analyze_domain
    )

    for _ in range(3):

        response = limited_client.get(
            "/api/threat-intel",
            headers=headers,
            params={"domain": "example.com"}
        )

        assert response.status_code == 200

    response = limited_client.get(
        "/api/threat-intel",
        headers=headers,
        params={"domain": "example.com"}
    )

    assert response.status_code == 429


def test_cross_user_rate_limit_isolation(limited_client):

    user_a = create_account(limited_client)
    user_b = create_account(limited_client)

    limiter.reset()

    for _ in range(30):

        response = limited_client.get(
            "/api/history",
            headers=user_a
        )

        assert response.status_code == 200

    response_a = limited_client.get(
        "/api/history",
        headers=user_a
    )

    assert response_a.status_code == 429

    response_b = limited_client.get(
        "/api/history",
        headers=user_b
    )

    assert response_b.status_code == 200


def test_rate_limit_error_response(limited_client):

    credentials = {
        "username": "unknown@example.com",
        "password": "WrongPassword@2026"
    }

    for _ in range(5):

        response = limited_client.post(
            "/api/auth/login",
            data=credentials
        )

        assert response.status_code == 401

    response = limited_client.post(
        "/api/auth/login",
        data=credentials
    )

    assert response.status_code == 429
    assert "error" in response.json()
    assert "rate limit" in response.json()["error"].lower()