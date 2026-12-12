from slowapi import Limiter
from slowapi.util import get_remote_address
from fastapi import Request


# Identify authenticated users

def get_user_key(request: Request) -> str:

    user_id = getattr(request.state, "user_id", None)

    if user_id is not None:
        return f"user:{user_id}"

    return f"ip:{get_remote_address(request)}"


# Centralized Rate Limiter

limiter = Limiter(
    key_func=get_remote_address,
    storage_uri="memory://",
    strategy="moving-window",
    headers_enabled=False,
)


# API Rate Limits

LOGIN_LIMIT = "5/minute"

REGISTER_LIMIT = "3/minute"

PASSWORD_CHANGE_LIMIT = "3/minute"

SCAN_LIMIT = "20/minute"

THREAT_INTEL_LIMIT = "3/minute"

HISTORY_LIMIT = "30/minute"

SETTINGS_LIMIT = "20/minute"

METRICS_LIMIT = "30/minute"