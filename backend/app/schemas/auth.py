from datetime import datetime
from typing import Optional

from pydantic import BaseModel, ConfigDict, EmailStr, Field


class SignUpRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)
    name: str = Field(min_length=2, max_length=255)


class SignInRequest(BaseModel):
    email: EmailStr
    password: str


class UserResponse(BaseModel):
    id: str
    name: str
    email: str
    emailVerified: bool
    createdAt: datetime
    updatedAt: datetime

    model_config = ConfigDict(populate_by_name=True)


class SessionResponse(BaseModel):
    id: str
    userId: str
    token: str
    expiresAt: datetime
    ipAddress: Optional[str]
    userAgent: Optional[str]
    createdAt: datetime
    updatedAt: datetime

    model_config = ConfigDict(populate_by_name=True)


class AuthResponse(BaseModel):
    token: str
    user: UserResponse


class GetSessionResponse(BaseModel):
    session: SessionResponse
    user: UserResponse
