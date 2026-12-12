from datetime import datetime

from pydantic import (
    BaseModel,
    EmailStr,
    Field,
    ConfigDict,
    field_validator,
    model_validator,
    SecretStr,
)


# Registration Request

class UserRegister(BaseModel):

    full_name: str = Field(
        min_length=2,
        max_length=150
    )

    email: EmailStr = Field(max_length=255)

    password: str = Field(
        min_length=12,
        max_length=128
    )

    @field_validator("full_name", mode="before")
    @classmethod
    def validate_name(cls, value):

        if isinstance(value, str):
            return value.strip()

        return value


# User Response

class UserResponse(BaseModel):

    model_config = ConfigDict(
        from_attributes=True
    )

    id: int
    full_name: str
    email: EmailStr
    is_active: bool
    created_at: datetime


# Authentication Token

class TokenResponse(BaseModel):

    access_token: str
    token_type: str = "bearer"


# Change Password Request

class PasswordChange(BaseModel):

    model_config = ConfigDict(
        extra="forbid",
        hide_input_in_errors=True
    )

    current_password: SecretStr = Field(
        min_length=1,
        max_length=128
    )

    new_password: SecretStr = Field(
        min_length=12,
        max_length=128
    )

    confirm_password: SecretStr = Field(
        min_length=12,
        max_length=128
    )

    @model_validator(mode="after")
    def validate_passwords(self):

        current = self.current_password.get_secret_value()

        new = self.new_password.get_secret_value()

        confirm = self.confirm_password.get_secret_value()

        if new != confirm:

            raise ValueError(
                "New password and confirm password do not match."
            )

        if current == new:

            raise ValueError(
                "New password must be different from current password."
            )

        return self


# Change Password Response

class PasswordChangeResponse(BaseModel):

    message: str