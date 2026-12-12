import os
import jwt

from pathlib import Path
from datetime import datetime, timedelta, timezone

from dotenv import load_dotenv
from pwdlib import PasswordHash
from jwt.exceptions import InvalidTokenError

from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer

from sqlalchemy.orm import Session

from database import get_db
from db_models import User


load_dotenv(
    Path(__file__).resolve().parent / ".env"
)

SECRET_KEY = os.getenv("JWT_SECRET_KEY", "")
ALGORITHM = "HS256"

ACCESS_TOKEN_EXPIRE_MINUTES = int(
    os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", "30")
)

if len(SECRET_KEY) < 32:
    raise RuntimeError(
        "Configure a strong JWT_SECRET_KEY in .env"
    )


password_hasher = PasswordHash.recommended()

oauth2_scheme = OAuth2PasswordBearer(
    tokenUrl="/api/auth/login"
)


# Hash Password

def hash_password(password: str) -> str:

    return password_hasher.hash(password)


# Verify Password

def verify_password(
    plain_password: str,
    hashed_password: str
) -> bool:

    return password_hasher.verify(
        plain_password,
        hashed_password
    )


# Generate JWT Token with Token Version

def create_access_token(
    user_id: int,
    token_version: int
) -> str:

    now = datetime.now(timezone.utc)

    payload = {

        "sub": str(user_id),

        "token_version": token_version,

        "iat": now,

        "exp": now + timedelta(
            minutes=ACCESS_TOKEN_EXPIRE_MINUTES
        ),

    }

    return jwt.encode(
        payload,
        SECRET_KEY,
        algorithm=ALGORITHM
    )


# Verify JWT and Get Current User

def get_current_user(
    token: str = Depends(oauth2_scheme),
    db: Session = Depends(get_db)
):

    credentials_exception = HTTPException(

        status_code=status.HTTP_401_UNAUTHORIZED,

        detail="Invalid or expired access token.",

        headers={"WWW-Authenticate": "Bearer"},

    )

    try:

        payload = jwt.decode(

            token,

            SECRET_KEY,

            algorithms=[ALGORITHM],

            options={

                "require": [
                    "sub",
                    "exp",
                    "iat",
                    "token_version"
                ]

            }

        )

        user_id = int(payload["sub"])

        token_version = payload["token_version"]

        if type(token_version) is not int:

            raise credentials_exception

        if user_id < 1 or token_version < 1:

            raise credentials_exception

    except (

        InvalidTokenError,
        ValueError,
        TypeError,
        KeyError

    ):

        raise credentials_exception


    # Retrieve User from PostgreSQL

    user = db.get(User, user_id)


    # Verify Account Status

    if user is None or not user.is_active:

        raise credentials_exception


    # Verify JWT Token Version

    if user.token_version != token_version:

        raise HTTPException(

            status_code=status.HTTP_401_UNAUTHORIZED,

            detail=(
                "Your session is no longer valid. "
                "Please sign in again."
            ),

            headers={"WWW-Authenticate": "Bearer"},

        )


    return user