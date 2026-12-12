from fastapi import (
    APIRouter,
    Depends,
    Query,
    Request,
    HTTPException
)

from sqlalchemy.orm import Session
from sqlalchemy import delete
from sqlalchemy.exc import SQLAlchemyError

from database import get_db
from db_models import User, ScanHistory
from security import get_current_user

from rate_limiter import (
    limiter,
    get_user_key,
    HISTORY_LIMIT
)


# Scan History Router

router = APIRouter(
    prefix="/api/history",
    tags=["Scan History"]
)


# Authenticated Rate Limit Identity

def get_rate_limited_user(
    request: Request,
    current_user: User = Depends(get_current_user)
):

    request.state.user_id = current_user.id

    return current_user


# Get Individual User's Scan History
# Maximum 30 requests per minute per user

@router.get("")
@limiter.limit(
    HISTORY_LIMIT,
    key_func=get_user_key
)
def get_scan_history(
    request: Request,
    limit: int = Query(default=500, ge=1, le=500),
    current_user: User = Depends(get_rate_limited_user),
    db: Session = Depends(get_db)
):

    scans = (
        db.query(ScanHistory)
        .filter(ScanHistory.user_id == current_user.id)
        .order_by(
            ScanHistory.created_at.desc(),
            ScanHistory.id.desc()
        )
        .limit(limit)
        .all()
    )

    return [
        {
            "id": scan.id,
            "domain": scan.domain,
            "risk_score": scan.risk_score,
            "classification": scan.classification,
            "risk_level": scan.risk_level,
            "model": scan.model,
            "timestamp": scan.created_at.isoformat()
        }
        for scan in scans
    ]


# Get Dashboard Statistics
# Maximum 30 requests per minute per user

@router.get("/statistics")
@limiter.limit(
    HISTORY_LIMIT,
    key_func=get_user_key
)
def get_statistics(
    request: Request,
    current_user: User = Depends(get_rate_limited_user),
    db: Session = Depends(get_db)
):

    scans = db.query(ScanHistory).filter(
        ScanHistory.user_id == current_user.id
    )

    return {
        "total": scans.count(),

        "phishing": scans.filter(
            ScanHistory.classification == "Phishing"
        ).count(),

        "safe": scans.filter(
            ScanHistory.classification == "Likely Safe"
        ).count(),

        "suspicious": scans.filter(
            ScanHistory.classification == "Suspicious"
        ).count()
    }


# Delete Only Authenticated User's History
# Maximum 5 requests per minute per user

@router.delete("")
@limiter.limit(
    "5/minute",
    key_func=get_user_key
)
def clear_scan_history(
    request: Request,
    current_user: User = Depends(get_rate_limited_user),
    db: Session = Depends(get_db)
):

    try:

        result = db.execute(
            delete(ScanHistory).where(
                ScanHistory.user_id == current_user.id
            )
        )

        db.commit()

        return {
            "message": "Scan history cleared successfully.",
            "deleted": result.rowcount
        }

    except SQLAlchemyError:

        db.rollback()

        raise HTTPException(
            status_code=500,
            detail="Unable to delete scan history."
        )