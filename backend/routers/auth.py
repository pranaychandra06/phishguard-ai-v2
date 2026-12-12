from fastapi import (
    APIRouter,
    Depends,
    HTTPException,
    Request,
    status,
)

from fastapi.security import OAuth2PasswordRequestForm

from sqlalchemy import update
from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError, SQLAlchemyError

from database import get_db

from db_models import User, UserSettings

from schemas import (
    UserRegister,
    UserResponse,
    TokenResponse,
    PasswordChange,
    PasswordChangeResponse,
)

from security import (
    hash_password,
    verify_password,
    create_access_token,
    get_current_user,
)

from rate_limiter import (
    limiter,
    get_user_key,
    LOGIN_LIMIT,
    REGISTER_LIMIT,
    PASSWORD_CHANGE_LIMIT,
)


# Authentication Router

router = APIRouter(
    prefix="/api/auth",
    tags=["Authentication"]
)


# Dummy Password Hash

DUMMY_PASSWORD_HASH = hash_password(
    "dummy-password-for-verification"
)


# Authenticated Rate Limit Identity

def get_rate_limited_user(
    request: Request,
    current_user: User = Depends(get_current_user)
):

    request.state.user_id = current_user.id

    return current_user


# Register New User
# Maximum 3 requests per minute per IP

@router.post(
    "/register",
    response_model=UserResponse,
    status_code=status.HTTP_201_CREATED
)
@limiter.limit(REGISTER_LIMIT)
def register(
    request: Request,
    payload: UserRegister,
    db: Session = Depends(get_db)
):

    email = str(payload.email).strip().lower()

    existing_user = db.query(User).filter(
        User.email == email
    ).first()

    if existing_user:

        raise HTTPException(
            status_code=409,
            detail="Email is already registered."
        )

    new_user = User(
        full_name=payload.full_name,
        email=email,
        password_hash=hash_password(
            payload.password
        ),
        token_version=1,
        is_active=True,
    )

    new_user.settings = UserSettings(
        save_history=True,
        email_alerts=False,
        theme="dark",
    )

    try:

        db.add(new_user)
        db.commit()
        db.refresh(new_user)

    except IntegrityError:

        db.rollback()

        raise HTTPException(
            status_code=409,
            detail="Unable to register this account."
        )

    return new_user


# Login User
# Maximum 5 requests per minute per IP

@router.post(
    "/login",
    response_model=TokenResponse
)
@limiter.limit(LOGIN_LIMIT)
def login(
    request: Request,
    form_data: OAuth2PasswordRequestForm = Depends(),
    db: Session = Depends(get_db)
):

    email = form_data.username.strip().lower()

    if (
        len(email) > 255
        or len(form_data.password) > 128
    ):

        raise HTTPException(
            status_code=401,
            detail="Invalid email or password.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    user = db.query(User).filter(
        User.email == email
    ).first()

    stored_hash = (
        user.password_hash
        if user
        else DUMMY_PASSWORD_HASH
    )

    valid_password = verify_password(
        form_data.password,
        stored_hash
    )

    if (
        not user
        or not valid_password
        or not user.is_active
    ):

        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    access_token = create_access_token(
        user.id,
        user.token_version
    )

    return {
        "access_token": access_token,
        "token_type": "bearer",
    }


# Get Logged-in User Profile
# Maximum 30 requests per minute per user

@router.get(
    "/me",
    response_model=UserResponse
)
@limiter.limit(
    "30/minute",
    key_func=get_user_key
)
def get_profile(
    request: Request,
    current_user: User = Depends(get_rate_limited_user)
):

    return current_user


# Secure Change Password
# Maximum 3 requests per minute per user

@router.put(
    "/change-password",
    response_model=PasswordChangeResponse
)
@limiter.limit(
    PASSWORD_CHANGE_LIMIT,
    key_func=get_user_key
)
def change_password(
    request: Request,
    payload: PasswordChange,
    current_user: User = Depends(get_rate_limited_user),
    db: Session = Depends(get_db)
):

    current_password = (
        payload.current_password.get_secret_value()
    )

    new_password = (
        payload.new_password.get_secret_value()
    )


    # Verify Current Password

    if not verify_password(
        current_password,
        current_user.password_hash
    ):

        raise HTTPException(
            status_code=400,
            detail="Current password is incorrect."
        )


    # Prevent Password Reuse

    if verify_password(
        new_password,
        current_user.password_hash
    ):

        raise HTTPException(
            status_code=400,
            detail=(
                "New password must be different "
                "from your current password."
            )
        )


    # Generate New Password Hash

    new_password_hash = hash_password(
        new_password
    )


    # Update Password and Invalidate Old Tokens

    try:

        result = db.execute(

            update(User)

            .where(
                User.id == current_user.id,
                User.is_active.is_(True),
                User.token_version ==
                current_user.token_version,
                User.password_hash ==
                current_user.password_hash,
            )

            .values(
                password_hash=new_password_hash,
                token_version=User.token_version + 1
            )

            .execution_options(
                synchronize_session=False
            )

        )

        if result.rowcount != 1:

            db.rollback()

            raise HTTPException(
                status_code=409,
                detail=(
                    "Account credentials have changed. "
                    "Please sign in again."
                )
            )

        db.commit()

    except SQLAlchemyError:

        db.rollback()

        raise HTTPException(
            status_code=500,
            detail="Unable to update password."
        )


    return {
        "message": (
            "Password changed successfully. "
            "Please sign in again using your new password."
        )
    }