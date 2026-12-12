from fastapi import (
    APIRouter,
    Depends,
    HTTPException,
    Request
)

from pydantic import BaseModel, StrictBool
from sqlalchemy.orm import Session
from sqlalchemy.exc import SQLAlchemyError

from database import get_db
from db_models import User, UserSettings
from security import get_current_user

from rate_limiter import (
    limiter,
    get_user_key,
    SETTINGS_LIMIT
)


# Settings Router

router = APIRouter(
    prefix="/api/settings",
    tags=["Settings"]
)


# Request Schema

class SettingsUpdate(BaseModel):

    save_history: StrictBool


# Authenticated Rate Limit Identity

def get_rate_limited_user(
    request: Request,
    current_user: User = Depends(get_current_user)
):

    request.state.user_id = current_user.id

    return current_user


# Retrieve User Settings
# Maximum 20 requests per minute per user

@router.get("")
@limiter.limit(
    SETTINGS_LIMIT,
    key_func=get_user_key
)
def get_settings(
    request: Request,
    current_user: User = Depends(get_rate_limited_user),
    db: Session = Depends(get_db)
):

    settings = db.query(UserSettings).filter(
        UserSettings.user_id == current_user.id
    ).first()

    if settings is None:

        raise HTTPException(
            status_code=404,
            detail="User settings not found."
        )

    return {
        "full_name": current_user.full_name,
        "email": current_user.email,
        "is_active": current_user.is_active,
        "created_at": current_user.created_at,
        "save_history": settings.save_history,
        "theme": settings.theme,
        "updated_at": settings.updated_at
    }


# Update Privacy Settings
# Maximum 20 requests per minute per user

@router.put("")
@limiter.limit(
    SETTINGS_LIMIT,
    key_func=get_user_key
)
def update_settings(
    request: Request,
    payload: SettingsUpdate,
    current_user: User = Depends(get_rate_limited_user),
    db: Session = Depends(get_db)
):

    settings = db.query(UserSettings).filter(
        UserSettings.user_id == current_user.id
    ).first()

    if settings is None:

        raise HTTPException(
            status_code=404,
            detail="User settings not found."
        )

    try:

        settings.save_history = payload.save_history

        db.commit()
        db.refresh(settings)

    except SQLAlchemyError:

        db.rollback()

        raise HTTPException(
            status_code=500,
            detail="Unable to update settings."
        )

    return {
        "message": "Settings updated successfully.",
        "save_history": settings.save_history,
        "updated_at": settings.updated_at
    }