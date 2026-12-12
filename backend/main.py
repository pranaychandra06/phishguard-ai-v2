import os
import json
import logging

from pathlib import Path
from datetime import datetime, timezone
from urllib.parse import urlparse

from fastapi import (
    FastAPI,
    HTTPException,
    Depends,
    Request
)

from fastapi.middleware.cors import CORSMiddleware
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse

from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from slowapi import _rate_limit_exceeded_handler
from slowapi.errors import RateLimitExceeded

from rate_limiter import (
    limiter,
    get_user_key,
    SCAN_LIMIT,
    THREAT_INTEL_LIMIT,
    METRICS_LIMIT
)

from services.ml_service import (
    analyze_url,
    get_model_metrics,
    get_feature_importance
)

from threat_service import analyze_domain

from database import get_db

from db_models import (
    User,
    ScanHistory,
    UserSettings
)

from security import get_current_user

from routers.auth import router as auth_router
from routers.history import router as history_router
from routers.settings import router as settings_router


# Logging Configuration

logger = logging.getLogger(__name__)


# FastAPI Application

app = FastAPI(
    title="PhishGuard AI API",
    version="2.0.0",
    description=(
        "Advanced Phishing Detection "
        "and Threat Intelligence API"
    )
)


# Rate Limiting Configuration

app.state.limiter = limiter

app.add_exception_handler(
    RateLimitExceeded,
    _rate_limit_exceeded_handler
)


# Secure Validation Error Handler

@app.exception_handler(RequestValidationError)
async def validation_exception_handler(
    request: Request,
    exc: RequestValidationError
):

    return JSONResponse(
        status_code=422,
        content={
            "detail": (
                "Invalid request data. "
                "Please check the submitted fields."
            )
        }
    )


# =============================================
# CORS CONFIGURATION - LOCAL AND PRODUCTION
# =============================================

default_origins = (
    "http://localhost:5173,"
    "http://127.0.0.1:5173,"
    "https://phishguard-ai-v2-ten.vercel.app"
)

cors_origins = os.getenv(
    "CORS_ORIGINS",
    default_origins
)

allowed_origins = [
    origin.strip().rstrip("/")
    for origin in cors_origins.split(",")
    if origin.strip()
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=False,
    allow_methods=[
        "GET",
        "POST",
        "PUT",
        "DELETE",
        "OPTIONS"
    ],
    allow_headers=[
        "Content-Type",
        "Authorization"
    ]
)


# Register API Routers

app.include_router(auth_router)
app.include_router(history_router)
app.include_router(settings_router)


# Request Schema

class ScanRequest(BaseModel):

    url: str = Field(
        min_length=1,
        max_length=4096
    )


# Authenticated Rate Limit Identity

def get_rate_limited_user(
    request: Request,
    current_user: User = Depends(get_current_user)
):

    request.state.user_id = current_user.id

    return current_user


# Home Endpoint

@app.get("/")
def home():

    return {
        "application": "PhishGuard AI",
        "version": "2.0.0",
        "status": "online",
        "documentation": "/docs"
    }


# API Health Check

@app.get("/api/health")
def health_check():

    return {
        "status": "healthy",
        "api": "online",
        "version": "2.0.0"
    }


# Protected URL Scanner

@app.post("/api/scan")
@limiter.limit(
    SCAN_LIMIT,
    key_func=get_user_key
)
def scan_url(
    request: Request,
    payload: ScanRequest,
    current_user: User = Depends(get_rate_limited_user),
    db: Session = Depends(get_db)
):

    url = payload.url.strip()

    # Validate URL

    if not url or any(
        char.isspace() for char in url
    ):

        raise HTTPException(
            status_code=400,
            detail="Enter a valid URL without spaces."
        )

    try:

        parsed = urlparse(url)

        if parsed.scheme not in ("http", "https"):
            raise ValueError()

        if not parsed.hostname:
            raise ValueError()

        if (
            parsed.username is not None
            or parsed.password is not None
        ):
            raise ValueError()

        _ = parsed.port

        domain = (
            parsed.hostname
            .encode("idna")
            .decode("ascii")
            .lower()
        )

        if len(domain) > 253:
            raise ValueError()

    except (ValueError, UnicodeError):

        raise HTTPException(
            status_code=400,
            detail="Enter a valid HTTP or HTTPS URL."
        )

    try:

        # Machine Learning Analysis

        result = analyze_url(url)

        result["timestamp"] = (
            datetime.now(timezone.utc).isoformat()
        )

        result["domain"] = domain

        result["history_saved"] = False

        result["history_id"] = None

        # Retrieve User Privacy Settings

        settings = db.query(UserSettings).filter(
            UserSettings.user_id == current_user.id
        ).first()

        save_history = (
            settings.save_history
            if settings is not None
            else False
        )

        # Save Scan Only When Enabled

        if save_history:

            new_scan = ScanHistory(
                user_id=current_user.id,
                domain=domain,
                risk_score=float(result["risk_score"]),
                classification=result["classification"],
                risk_level=result["risk_level"],
                model=result["model"]
            )

            db.add(new_scan)

            db.flush()

            result["history_id"] = new_scan.id

            result["timestamp"] = (
                new_scan.created_at.isoformat()
            )

            db.commit()

            result["history_saved"] = True

        return result

    except Exception as exc:

        db.rollback()

        logger.error(
            "Scan processing failed: %s",
            type(exc).__name__
        )

        raise HTTPException(
            status_code=500,
            detail="Unable to process the URL scan."
        )


# Machine Learning Metrics

@app.get("/api/metrics")
@limiter.limit(
    METRICS_LIMIT,
    key_func=get_user_key
)
def model_metrics(
    request: Request,
    current_user: User = Depends(get_rate_limited_user)
):

    return get_model_metrics()


# Feature Importance

@app.get("/api/features")
@limiter.limit(
    METRICS_LIMIT,
    key_func=get_user_key
)
def feature_importance(
    request: Request,
    current_user: User = Depends(get_rate_limited_user)
):

    return {
        "features": get_feature_importance()
    }


# VirusTotal Threat Intelligence

@app.get("/api/threat-intel")
@limiter.limit(
    THREAT_INTEL_LIMIT,
    key_func=get_user_key
)
async def threat_intelligence(
    request: Request,
    domain: str,
    current_user: User = Depends(get_rate_limited_user)
):

    return await analyze_domain(domain)


# Advanced ML Model Comparison

@app.get("/api/model-comparison")
@limiter.limit(
    METRICS_LIMIT,
    key_func=get_user_key
)
def model_comparison(
    request: Request,
    current_user: User = Depends(get_rate_limited_user)
):

    comparison_path = (
        Path(__file__).resolve().parent
        / "models"
        / "comparison"
        / "model_comparison.json"
    )

    if not comparison_path.exists():

        raise HTTPException(
            status_code=404,
            detail="Model comparison results not found."
        )

    try:

        with open(
            comparison_path,
            "r",
            encoding="utf-8"
        ) as file:

            return json.load(file)

    except (OSError, json.JSONDecodeError):

        raise HTTPException(
            status_code=500,
            detail="Unable to load model comparison results."
        )