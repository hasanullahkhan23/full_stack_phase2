from fastapi import APIRouter, Depends, HTTPException, Request, Response
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_session
from app.schemas.auth import (
    AuthResponse,
    GetSessionResponse,
    SessionResponse,
    SignInRequest,
    SignUpRequest,
    UserResponse,
)
from app.services.auth_service import (
    authenticate_user,
    create_session,
    create_user,
    delete_session,
    get_session_by_token,
    get_user_by_email,
)
from app.config import settings

router = APIRouter()

COOKIE_NAME = "better-auth.session_token"
COOKIE_MAX_AGE = 60 * 60 * 24 * 30  # 30 days in seconds


def _build_user_response(user) -> UserResponse:
    return UserResponse(
        id=user.id,
        name=user.name,
        email=user.email,
        emailVerified=user.email_verified,
        createdAt=user.created_at,
        updatedAt=user.updated_at,
    )


def _build_session_response(db_session) -> SessionResponse:
    return SessionResponse(
        id=db_session.id,
        userId=db_session.user_id,
        token=db_session.token,
        expiresAt=db_session.expires_at,
        ipAddress=db_session.ip_address,
        userAgent=db_session.user_agent,
        createdAt=db_session.created_at,
        updatedAt=db_session.updated_at,
    )


def _set_session_cookie(response: Response, token: str) -> None:
    response.set_cookie(
        key=COOKIE_NAME,
        value=token,
        httponly=True,
        samesite="lax",
        path="/",
        max_age=COOKIE_MAX_AGE,
        secure=settings.ENVIRONMENT == "production",
    )


def _clear_session_cookie(response: Response) -> None:
    response.delete_cookie(
        key=COOKIE_NAME,
        httponly=True,
        samesite="lax",
        path="/",
    )


@router.post(
    "/sign-up/email",
    response_model=AuthResponse,
    summary="Register a new user",
    responses={409: {"description": "Email already exists"}},
)
async def sign_up(
    payload: SignUpRequest,
    request: Request,
    response: Response,
    session: AsyncSession = Depends(get_session),
) -> AuthResponse:
    existing = await get_user_by_email(payload.email, session)
    if existing:
        raise HTTPException(
            status_code=409,
            detail="An account with this email already exists.",
        )
    user = await create_user(payload.name, payload.email, payload.password, session)
    db_session = await create_session(
        user.id,
        session,
        ip_address=request.client.host if request.client else None,
        user_agent=request.headers.get("user-agent"),
    )
    _set_session_cookie(response, db_session.token)
    return AuthResponse(token=db_session.token, user=_build_user_response(user))


@router.post(
    "/sign-in/email",
    response_model=AuthResponse,
    summary="Sign in with email and password",
    responses={401: {"description": "Invalid credentials"}},
)
async def sign_in(
    payload: SignInRequest,
    request: Request,
    response: Response,
    session: AsyncSession = Depends(get_session),
) -> AuthResponse:
    user = await authenticate_user(payload.email, payload.password, session)
    if not user:
        raise HTTPException(status_code=401, detail="Invalid email or password.")
    db_session = await create_session(
        user.id,
        session,
        ip_address=request.client.host if request.client else None,
        user_agent=request.headers.get("user-agent"),
    )
    _set_session_cookie(response, db_session.token)
    return AuthResponse(token=db_session.token, user=_build_user_response(user))


@router.get(
    "/get-session",
    summary="Get the current session",
    responses={200: {"description": "Session data or null"}},
)
async def get_session_endpoint(
    request: Request,
    session: AsyncSession = Depends(get_session),
):
    token = request.cookies.get(COOKIE_NAME)
    if not token:
        return None
    db_session = await get_session_by_token(token, session)
    if not db_session:
        return None
    from app.models.user import User
    user = await session.get(User, db_session.user_id)
    if not user:
        return None
    return GetSessionResponse(
        session=_build_session_response(db_session),
        user=_build_user_response(user),
    )


@router.post(
    "/sign-out",
    summary="Sign out and invalidate session",
)
async def sign_out(
    request: Request,
    response: Response,
    session: AsyncSession = Depends(get_session),
):
    token = request.cookies.get(COOKIE_NAME)
    if token:
        await delete_session(token, session)
    _clear_session_cookie(response)
    return {"success": True}
