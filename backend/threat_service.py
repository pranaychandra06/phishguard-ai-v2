import os
import re
import ipaddress
import asyncio
import httpx
import time

from copy import deepcopy
from collections import deque
from datetime import datetime, timezone
from pathlib import Path
from urllib.parse import urlsplit

from cachetools import TTLCache
from dotenv import load_dotenv
from fastapi import HTTPException


load_dotenv(
    Path(__file__).resolve().parent / ".env"
)


# VirusTotal Configuration

VIRUSTOTAL_URL = "https://www.virustotal.com/api/v3"

CACHE_TTL = 3600
CACHE_MAX_SIZE = 1000

GLOBAL_MINUTE_LIMIT = int(
    os.getenv("VT_MINUTE_LIMIT", "3")
)

GLOBAL_DAILY_LIMIT = int(
    os.getenv("VT_DAILY_LIMIT", "100")
)

if GLOBAL_MINUTE_LIMIT < 1 or GLOBAL_DAILY_LIMIT < 1:
    raise ValueError("Invalid VirusTotal quota configuration.")


# In-Memory Threat Intelligence Cache

threat_cache = TTLCache(
    maxsize=CACHE_MAX_SIZE,
    ttl=CACHE_TTL
)


# Global API Request Tracking

minute_requests = deque()
daily_requests = deque()


# Prevent Duplicate Concurrent Requests

cache_lock = asyncio.Lock()
inflight_requests = {}


# Validate and Normalize Domain

def extract_domain(value: str):

    value = value.strip()

    if not value or len(value) > 4096:
        raise HTTPException(
            status_code=400,
            detail="Enter a valid domain."
        )

    if "://" not in value:
        value = "https://" + value

    try:

        parsed = urlsplit(value)

        if parsed.scheme not in ("http", "https"):
            raise ValueError()

        if (
            parsed.username is not None
            or parsed.password is not None
        ):
            raise ValueError()

        parsed.port

        domain = parsed.hostname

        if not domain:
            raise ValueError()

        domain = (
            domain.rstrip(".")
            .encode("idna")
            .decode("ascii")
            .lower()
        )

    except (ValueError, UnicodeError):

        raise HTTPException(
            status_code=400,
            detail="Invalid domain or URL."
        )

    try:

        ipaddress.ip_address(domain)

    except ValueError:

        pass

    else:

        raise HTTPException(
            status_code=400,
            detail="Enter a domain name instead of an IP address."
        )

    pattern = (
        r"(?=.{1,253}$)"
        r"(?:[a-zA-Z0-9]"
        r"(?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?\.)+"
        r"[a-zA-Z](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?"
    )

    if not re.fullmatch(pattern, domain):

        raise HTTPException(
            status_code=400,
            detail="Invalid domain name."
        )

    if domain.endswith(
        (
            ".local",
            ".internal",
            ".localhost",
            ".test",
            ".invalid",
            ".example",
            ".onion",
            ".home.arpa",
        )
    ):

        raise HTTPException(
            status_code=400,
            detail="Private or reserved domains are not supported."
        )

    return domain


# Global API Quota Protection
# Called while cache_lock is held

def reserve_api_request():

    now = time.monotonic()

    while (
        minute_requests
        and now - minute_requests[0] >= 60
    ):
        minute_requests.popleft()

    while (
        daily_requests
        and now - daily_requests[0] >= 86400
    ):
        daily_requests.popleft()

    if len(minute_requests) >= GLOBAL_MINUTE_LIMIT:

        raise HTTPException(
            status_code=429,
            detail=(
                "Global VirusTotal minute limit reached. "
                "Please try again shortly."
            )
        )

    if len(daily_requests) >= GLOBAL_DAILY_LIMIT:

        raise HTTPException(
            status_code=429,
            detail=(
                "Global VirusTotal daily limit reached. "
                "Please try again later."
            )
        )

    minute_requests.append(now)
    daily_requests.append(now)


# Fetch Fresh Threat Intelligence

async def fetch_virustotal(domain: str, api_key: str):

    headers = {
        "x-apikey": api_key,
        "accept": "application/json"
    }

    try:

        async with httpx.AsyncClient(
            timeout=20.0,
            follow_redirects=False
        ) as client:

            response = await client.get(
                f"{VIRUSTOTAL_URL}/domains/{domain}",
                headers=headers
            )

    except httpx.RequestError:

        raise HTTPException(
            status_code=503,
            detail="Unable to connect to VirusTotal."
        )

    if response.status_code in (401, 403):

        raise HTTPException(
            status_code=503,
            detail="VirusTotal API authentication failed."
        )

    if response.status_code == 429:

        raise HTTPException(
            status_code=429,
            detail="VirusTotal API quota reached. Try again later."
        )

    if response.status_code == 404:

        raise HTTPException(
            status_code=404,
            detail="Domain not found in VirusTotal."
        )

    if response.status_code != 200:

        raise HTTPException(
            status_code=502,
            detail="VirusTotal returned an unexpected response."
        )

    try:

        attributes = response.json()["data"]["attributes"]

        if not isinstance(attributes, dict):
            raise TypeError()

        stats = attributes.get("last_analysis_stats") or {}

        malicious = stats.get("malicious", 0)
        suspicious = stats.get("suspicious", 0)
        harmless = stats.get("harmless", 0)
        undetected = stats.get("undetected", 0)

        total = sum(stats.values())

        vendors = []

        for name, result in (
            attributes.get("last_analysis_results") or {}
        ).items():

            vendors.append({
                "engine": name,
                "category": result.get("category"),
                "result": result.get("result")
            })

    except (ValueError, KeyError, TypeError, AttributeError):

        raise HTTPException(
            status_code=502,
            detail="Invalid VirusTotal response."
        )

    if malicious > 0:

        verdict = "Malicious indicators detected"

    elif suspicious > 0:

        verdict = "Suspicious indicators detected"

    elif harmless > 0:

        verdict = "No malicious detections reported"

    else:

        verdict = "Insufficient reputation data"

    return {
        "domain": domain,
        "source": "VirusTotal",
        "verdict": verdict,
        "reputation": attributes.get("reputation"),
        "registrar": attributes.get("registrar"),
        "creation_date": attributes.get("creation_date"),
        "last_analysis_date": attributes.get(
            "last_analysis_date"
        ),
        "statistics": {
            "malicious": malicious,
            "suspicious": suspicious,
            "harmless": harmless,
            "undetected": undetected,
            "total": total
        },
        "categories": attributes.get("categories") or {},
        "vendors": vendors,
        "report_url": (
            f"https://www.virustotal.com/gui/domain/{domain}"
        ),
        "fetched_at": datetime.now(
            timezone.utc
        ).isoformat()
    }


# Fetch and Cache Successful Results

async def fetch_and_cache(domain: str, api_key: str):

    try:

        result = await fetch_virustotal(
            domain,
            api_key
        )

        async with cache_lock:

            threat_cache[domain] = deepcopy(result)

        return result

    finally:

        async with cache_lock:

            inflight_requests.pop(domain, None)


# Consume Background Task Exceptions

def observe_task(task):

    if not task.cancelled():
        task.exception()


# Main Threat Intelligence Function

async def analyze_domain(value: str):

    domain = extract_domain(value)

    async with cache_lock:

        # Return Cached Result

        cached_result = threat_cache.get(domain)

        if cached_result is not None:

            result = deepcopy(cached_result)

            result["cached"] = True
            result["cache_status"] = "HIT"
            result["cache_ttl_seconds"] = CACHE_TTL

            return result

        # Reuse Existing Concurrent Request

        task = inflight_requests.get(domain)

        if task is not None:

            cache_status = "SHARED"

        else:

            api_key = os.getenv(
                "VIRUSTOTAL_API_KEY",
                ""
            ).strip()

            if (
                not api_key
                or api_key == "your_api_key_here"
            ):

                raise HTTPException(
                    status_code=503,
                    detail="VirusTotal API key is not configured."
                )

            # Reserve Global API Quota

            reserve_api_request()

            # Create Single External API Request

            task = asyncio.create_task(
                fetch_and_cache(domain, api_key)
            )

            task.add_done_callback(observe_task)

            inflight_requests[domain] = task

            cache_status = "MISS"

    # Protect Shared Task From Caller Cancellation

    result = deepcopy(
        await asyncio.shield(task)
    )

    result["cached"] = False
    result["cache_status"] = cache_status
    result["cache_ttl_seconds"] = CACHE_TTL

    return result