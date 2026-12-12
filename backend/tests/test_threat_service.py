import asyncio
import httpx
import pytest

from collections import deque
from unittest.mock import AsyncMock
from cachetools import TTLCache
from fastapi import HTTPException

import threat_service as service


@pytest.fixture(autouse=True)
def reset_threat_service(monkeypatch):

    monkeypatch.setenv(
        "VIRUSTOTAL_API_KEY",
        "dummy-test-api-key"
    )

    monkeypatch.setattr(
        service, "threat_cache",
        TTLCache(maxsize=1000, ttl=3600)
    )

    monkeypatch.setattr(
        service, "cache_lock", asyncio.Lock()
    )

    monkeypatch.setattr(
        service, "inflight_requests", {}
    )

    monkeypatch.setattr(
        service, "minute_requests", deque()
    )

    monkeypatch.setattr(
        service, "daily_requests", deque()
    )

    monkeypatch.setattr(
        service, "GLOBAL_MINUTE_LIMIT", 3
    )

    monkeypatch.setattr(
        service, "GLOBAL_DAILY_LIMIT", 100
    )

    # Block real external network requests
    async def block_network(*args, **kwargs):
        raise AssertionError(
            "Real network requests are not allowed."
        )

    monkeypatch.setattr(
        httpx.AsyncClient, "get", block_network
    )


@pytest.fixture
def mock_fetch(monkeypatch):

    async def fake_fetch(domain, api_key):

        return {
            "domain": domain,
            "source": "VirusTotal",
            "verdict": "No malicious detections reported",
            "statistics": {
                "malicious": 0,
                "suspicious": 0,
                "harmless": 80,
                "undetected": 10,
                "total": 90
            }
        }

    mock = AsyncMock(side_effect=fake_fetch)

    monkeypatch.setattr(
        service, "fetch_virustotal", mock
    )

    return mock


# DOMAIN VALIDATION TESTS

@pytest.mark.parametrize(
    "value, expected",
    [
        ("google.com", "google.com"),
        ("https://google.com", "google.com"),
        ("http://google.com", "google.com"),
        ("HTTPS://GOOGLE.COM", "google.com"),
        ("https://google.com/login", "google.com"),
        ("https://google.com?a=1", "google.com"),
        ("  google.com  ", "google.com"),
        ("google.com.", "google.com"),
        ("https://google.com:443", "google.com"),
        ("www.google.com", "www.google.com")
    ]
)
def test_valid_domains(value, expected):

    assert service.extract_domain(value) == expected


@pytest.mark.parametrize(
    "value",
    [
        "",
        "   ",
        "localhost",
        "127.0.0.1",
        "192.168.1.1",
        "https://[::1]",
        "ftp://example.com",
        "https://user:password@example.com",
        "server.local",
        "server.internal",
        "website.test",
        "website.invalid",
        "website.onion",
        "invalid domain.com",
        "https://example.com:99999",
        "a" * 4097
    ]
)
def test_invalid_domains(value):

    with pytest.raises(HTTPException) as error:

        service.extract_domain(value)

    assert error.value.status_code == 400


# CACHE TESTS

@pytest.mark.asyncio
async def test_first_request_cache_miss(mock_fetch):

    result = await service.analyze_domain("google.com")

    assert result["cached"] is False
    assert result["cache_status"] == "MISS"
    assert result["cache_ttl_seconds"] == 3600

    mock_fetch.assert_awaited_once()


@pytest.mark.asyncio
async def test_repeated_request_cache_hit(mock_fetch):

    await service.analyze_domain("google.com")

    result = await service.analyze_domain("google.com")

    assert result["cached"] is True
    assert result["cache_status"] == "HIT"

    mock_fetch.assert_awaited_once()


@pytest.mark.asyncio
async def test_normalized_domain_cache(mock_fetch):

    await service.analyze_domain("GOOGLE.COM")

    result = await service.analyze_domain(
        "https://google.com/login"
    )

    assert result["cache_status"] == "HIT"

    mock_fetch.assert_awaited_once()


@pytest.mark.asyncio
async def test_cache_does_not_consume_quota(mock_fetch):

    await service.analyze_domain("google.com")

    for _ in range(10):

        await service.analyze_domain("google.com")

    assert len(service.minute_requests) == 1
    assert len(service.daily_requests) == 1

    mock_fetch.assert_awaited_once()


@pytest.mark.asyncio
async def test_different_domains_separate_cache(mock_fetch):

    await service.analyze_domain("google.com")
    await service.analyze_domain("microsoft.com")

    assert len(service.threat_cache) == 2
    assert mock_fetch.await_count == 2


@pytest.mark.asyncio
async def test_cache_expiration(mock_fetch, monkeypatch):

    clock = [0.0]

    monkeypatch.setattr(
        service,
        "threat_cache",
        TTLCache(
            maxsize=1000,
            ttl=3600,
            timer=lambda: clock[0]
        )
    )

    await service.analyze_domain("google.com")

    clock[0] = 3601.0

    result = await service.analyze_domain("google.com")

    assert result["cache_status"] == "MISS"
    assert mock_fetch.await_count == 2


@pytest.mark.asyncio
async def test_cached_result_isolation(mock_fetch):

    result = await service.analyze_domain("google.com")

    result["statistics"]["malicious"] = 999

    cached = await service.analyze_domain("google.com")

    assert cached["statistics"]["malicious"] == 0


@pytest.mark.asyncio
async def test_concurrent_requests_shared(monkeypatch):

    started = asyncio.Event()
    release = asyncio.Event()

    async def slow_fetch(domain, api_key):

        started.set()

        await release.wait()

        return {
            "domain": domain,
            "source": "VirusTotal"
        }

    mock = AsyncMock(side_effect=slow_fetch)

    monkeypatch.setattr(
        service, "fetch_virustotal", mock
    )

    first = asyncio.create_task(
        service.analyze_domain("google.com")
    )

    await asyncio.wait_for(started.wait(), timeout=2)

    second = asyncio.create_task(
        service.analyze_domain("google.com")
    )

    await asyncio.sleep(0)

    release.set()

    results = await asyncio.wait_for(
        asyncio.gather(first, second),
        timeout=2
    )

    assert results[0]["cache_status"] == "MISS"
    assert results[1]["cache_status"] == "SHARED"

    mock.assert_awaited_once()

    assert len(service.minute_requests) == 1
    assert service.inflight_requests == {}


# API QUOTA TESTS

@pytest.mark.asyncio
async def test_global_minute_limit(mock_fetch):

    await service.analyze_domain("google.com")
    await service.analyze_domain("microsoft.com")
    await service.analyze_domain("wikipedia.org")

    with pytest.raises(HTTPException) as error:

        await service.analyze_domain("github.com")

    assert error.value.status_code == 429
    assert "minute limit" in error.value.detail.lower()

    assert mock_fetch.await_count == 3


@pytest.mark.asyncio
async def test_global_daily_limit(mock_fetch, monkeypatch):

    monkeypatch.setattr(
        service, "GLOBAL_DAILY_LIMIT", 2
    )

    await service.analyze_domain("google.com")
    await service.analyze_domain("microsoft.com")

    with pytest.raises(HTTPException) as error:

        await service.analyze_domain("github.com")

    assert error.value.status_code == 429
    assert "daily limit" in error.value.detail.lower()

    assert mock_fetch.await_count == 2


@pytest.mark.asyncio
async def test_cache_available_after_quota_limit(mock_fetch):

    await service.analyze_domain("google.com")
    await service.analyze_domain("microsoft.com")
    await service.analyze_domain("wikipedia.org")

    result = await service.analyze_domain("google.com")

    assert result["cache_status"] == "HIT"
    assert mock_fetch.await_count == 3


@pytest.mark.asyncio
async def test_expired_minute_quota(mock_fetch):

    now = service.time.monotonic()

    service.minute_requests.extend(
        [now - 61] * 3
    )

    result = await service.analyze_domain("google.com")

    assert result["cache_status"] == "MISS"
    assert len(service.minute_requests) == 1


@pytest.mark.asyncio
async def test_expired_daily_quota(mock_fetch):

    now = service.time.monotonic()

    service.daily_requests.extend(
        [now - 86401] * 100
    )

    result = await service.analyze_domain("google.com")

    assert result["cache_status"] == "MISS"
    assert len(service.daily_requests) == 1


# ERROR HANDLING TESTS

@pytest.mark.asyncio
async def test_missing_api_key(monkeypatch, mock_fetch):

    monkeypatch.delenv(
        "VIRUSTOTAL_API_KEY",
        raising=False
    )

    with pytest.raises(HTTPException) as error:

        await service.analyze_domain("google.com")

    assert error.value.status_code == 503

    mock_fetch.assert_not_awaited()


@pytest.mark.asyncio
async def test_failed_request_not_cached(monkeypatch):

    mock = AsyncMock(
        side_effect=HTTPException(
            status_code=503,
            detail="Service unavailable"
        )
    )

    monkeypatch.setattr(
        service, "fetch_virustotal", mock
    )

    with pytest.raises(HTTPException) as error:

        await service.analyze_domain("google.com")

    assert error.value.status_code == 503
    assert "google.com" not in service.threat_cache
    assert service.inflight_requests == {}


@pytest.mark.asyncio
async def test_retry_after_failed_request(monkeypatch):

    mock = AsyncMock(
        side_effect=[
            HTTPException(
                status_code=503,
                detail="Temporary error"
            ),
            {
                "domain": "google.com",
                "source": "VirusTotal"
            }
        ]
    )

    monkeypatch.setattr(
        service, "fetch_virustotal", mock
    )

    with pytest.raises(HTTPException):

        await service.analyze_domain("google.com")

    result = await service.analyze_domain("google.com")

    assert result["cache_status"] == "MISS"
    assert mock.await_count == 2


# EXTERNAL HTTP RESPONSE TESTS

@pytest.mark.asyncio
@pytest.mark.parametrize(
    "upstream_status, expected_status",
    [
        (401, 503),
        (403, 503),
        (404, 404),
        (429, 429),
        (500, 502),
        (502, 502)
    ]
)
async def test_external_api_errors(
    monkeypatch,
    upstream_status,
    expected_status
):

    mock = AsyncMock(
        return_value=httpx.Response(upstream_status)
    )

    monkeypatch.setattr(
        httpx.AsyncClient, "get", mock
    )

    with pytest.raises(HTTPException) as error:

        await service.fetch_virustotal(
            "google.com",
            "dummy-test-api-key"
        )

    assert error.value.status_code == expected_status


@pytest.mark.asyncio
async def test_external_network_failure(monkeypatch):

    mock = AsyncMock(
        side_effect=httpx.ConnectError(
            "Mock connection failure"
        )
    )

    monkeypatch.setattr(
        httpx.AsyncClient, "get", mock
    )

    with pytest.raises(HTTPException) as error:

        await service.fetch_virustotal(
            "google.com",
            "dummy-test-api-key"
        )

    assert error.value.status_code == 503


@pytest.mark.asyncio
async def test_invalid_external_response(monkeypatch):

    mock = AsyncMock(
        return_value=httpx.Response(
            200,
            json={"invalid": "response"}
        )
    )

    monkeypatch.setattr(
        httpx.AsyncClient, "get", mock
    )

    with pytest.raises(HTTPException) as error:

        await service.fetch_virustotal(
            "google.com",
            "dummy-test-api-key"
        )

    assert error.value.status_code == 502


@pytest.mark.asyncio
@pytest.mark.parametrize(
    "malicious, suspicious, harmless, expected",
    [
        (5, 0, 70, "Malicious indicators detected"),
        (0, 3, 70, "Suspicious indicators detected"),
        (0, 0, 80, "No malicious detections reported"),
        (0, 0, 0, "Insufficient reputation data")
    ]
)
async def test_threat_verdict(
    monkeypatch,
    malicious,
    suspicious,
    harmless,
    expected
):

    payload = {
        "data": {
            "attributes": {
                "last_analysis_stats": {
                    "malicious": malicious,
                    "suspicious": suspicious,
                    "harmless": harmless,
                    "undetected": 10
                },
                "last_analysis_results": {
                    "TestVendor": {
                        "category": "harmless",
                        "result": "clean"
                    }
                }
            }
        }
    }

    mock = AsyncMock(
        return_value=httpx.Response(
            200,
            json=payload
        )
    )

    monkeypatch.setattr(
        httpx.AsyncClient, "get", mock
    )

    result = await service.fetch_virustotal(
        "google.com",
        "dummy-test-api-key"
    )

    assert result["verdict"] == expected

    assert result["statistics"]["malicious"] == malicious

    assert result["statistics"]["total"] == (
        malicious + suspicious + harmless + 10
    )

    assert result["vendors"][0]["engine"] == "TestVendor"

    assert result["source"] == "VirusTotal"