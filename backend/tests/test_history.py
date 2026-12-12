import pytest
from uuid import uuid4


def create_account(client):

    data = {
        "full_name": "History Test User",
        "email": f"history-{uuid4().hex}@example.com",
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
def headers(client):
    return create_account(client)


def scan_url(client, headers, url="https://www.google.com"):

    response = client.post(
        "/api/scan",
        headers=headers,
        json={"url": url}
    )

    assert response.status_code == 200

    return response.json()


def get_history(client, headers):

    response = client.get(
        "/api/history",
        headers=headers
    )

    assert response.status_code == 200

    return response.json()


def update_privacy(client, headers, enabled):

    response = client.put(
        "/api/settings",
        headers=headers,
        json={"save_history": enabled}
    )

    assert response.status_code == 200


def test_successful_scan(client, headers):

    result = scan_url(client, headers)

    assert result["domain"] == "www.google.com"
    assert 0 <= result["risk_score"] <= 100


def test_scan_saved_to_database(client, headers):

    result = scan_url(client, headers)

    assert result["history_saved"] is True
    assert result["history_id"] is not None


def test_history_contains_scan(client, headers):

    scan_url(client, headers)

    history = get_history(client, headers)

    assert len(history) == 1
    assert history[0]["domain"] == "www.google.com"


def test_multiple_scans(client, headers):

    scan_url(client, headers, "https://www.google.com")
    scan_url(client, headers, "https://www.microsoft.com")

    history = get_history(client, headers)

    assert len(history) == 2


def test_history_statistics(client, headers):

    scan_url(client, headers)

    response = client.get(
        "/api/history/statistics",
        headers=headers
    )

    assert response.status_code == 200
    assert response.json()["total"] == 1


def test_disable_scan_history(client, headers):

    update_privacy(client, headers, False)

    result = scan_url(client, headers)

    assert result["history_saved"] is False
    assert result["history_id"] is None
    assert get_history(client, headers) == []


def test_enable_scan_history(client, headers):

    update_privacy(client, headers, False)
    update_privacy(client, headers, True)

    result = scan_url(client, headers)

    assert result["history_saved"] is True
    assert len(get_history(client, headers)) == 1


def test_privacy_setting_persistence(client, headers):

    update_privacy(client, headers, False)

    response = client.get(
        "/api/settings",
        headers=headers
    )

    assert response.status_code == 200
    assert response.json()["save_history"] is False


def test_disable_history_preserves_old_records(
    client, headers
):

    scan_url(client, headers)

    update_privacy(client, headers, False)

    scan_url(
        client,
        headers,
        "https://www.microsoft.com"
    )

    history = get_history(client, headers)

    assert len(history) == 1
    assert history[0]["domain"] == "www.google.com"


def test_delete_scan_history(client, headers):

    scan_url(client, headers)

    response = client.delete(
        "/api/history",
        headers=headers
    )

    assert response.status_code == 200
    assert get_history(client, headers) == []


def test_statistics_after_deletion(client, headers):

    scan_url(client, headers)

    response = client.delete(
        "/api/history",
        headers=headers
    )

    assert response.status_code == 200

    response = client.get(
        "/api/history/statistics",
        headers=headers
    )

    assert response.status_code == 200
    assert response.json()["total"] == 0


def test_cross_user_history_isolation(client):

    user_a = create_account(client)
    user_b = create_account(client)

    scan_url(client, user_a, "https://www.google.com")
    scan_url(client, user_b, "https://www.wikipedia.org")

    history_a = get_history(client, user_a)
    history_b = get_history(client, user_b)

    assert len(history_a) == 1
    assert len(history_b) == 1

    assert history_a[0]["domain"] == "www.google.com"
    assert history_b[0]["domain"] == "www.wikipedia.org"


def test_cross_user_deletion_isolation(client):

    user_a = create_account(client)
    user_b = create_account(client)

    scan_url(client, user_a, "https://www.google.com")
    scan_url(client, user_b, "https://www.wikipedia.org")

    response = client.delete(
        "/api/history",
        headers=user_b
    )

    assert response.status_code == 200

    assert get_history(client, user_b) == []
    assert len(get_history(client, user_a)) == 1


def test_cross_user_settings_isolation(client):

    user_a = create_account(client)
    user_b = create_account(client)

    update_privacy(client, user_a, False)

    response_a = client.get(
        "/api/settings",
        headers=user_a
    )

    response_b = client.get(
        "/api/settings",
        headers=user_b
    )

    assert response_a.status_code == 200
    assert response_b.status_code == 200

    assert response_a.json()["save_history"] is False
    assert response_b.json()["save_history"] is True


def test_sensitive_url_query_not_saved(client, headers):

    scan_url(
        client,
        headers,
        "https://example.com/login?token=dummy-secret"
    )

    history = get_history(client, headers)

    assert len(history) == 1
    assert history[0]["domain"] == "example.com"
    assert "dummy-secret" not in str(history)


def test_invalid_history_limit(client, headers):

    response = client.get(
        "/api/history?limit=1000",
        headers=headers
    )

    assert response.status_code == 422