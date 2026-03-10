import secrets
from datetime import UTC, datetime, timedelta
from typing import Optional

from passlib.context import CryptContext
from sqlalchemy.ext.asyncio import AsyncSession
from sqlmodel import select

from app.models.session import Session
from app.models.user import User

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto", bcrypt__rounds=12)


async def get_user_by_email(email: str, session: AsyncSession) -> Optional[User]:
    result = await session.execute(select(User).where(User.email == email.lower()))
    return result.scalar_one_or_none()


async def create_user(
    name: str, email: str, password: str, session: AsyncSession
) -> User:
    hashed = pwd_context.hash(password)
    user = User(
        name=name,
        email=email.lower(),
        hashed_password=hashed,
        email_verified=False,
    )
    session.add(user)
    await session.commit()
    await session.refresh(user)
    return user


async def authenticate_user(
    email: str, password: str, session: AsyncSession
) -> Optional[User]:
    user = await get_user_by_email(email, session)
    if not user:
        # Constant-time dummy verify to prevent timing attacks
        pwd_context.dummy_verify()
        return None
    if not pwd_context.verify(password, user.hashed_password):
        return None
    return user


async def create_session(
    user_id: str,
    session: AsyncSession,
    ip_address: Optional[str] = None,
    user_agent: Optional[str] = None,
) -> Session:
    token = secrets.token_urlsafe(32)
    expires_at = datetime.now(UTC) + timedelta(days=30)
    db_session = Session(
        user_id=user_id,
        token=token,
        expires_at=expires_at,
        ip_address=ip_address,
        user_agent=user_agent,
    )
    session.add(db_session)
    await session.commit()
    await session.refresh(db_session)
    return db_session


async def get_session_by_token(token: str, session: AsyncSession) -> Optional[Session]:
    result = await session.execute(select(Session).where(Session.token == token))
    db_session = result.scalar_one_or_none()
    if not db_session:
        return None
    # Handle both timezone-aware and naive datetimes (SQLite returns naive)
    expires = db_session.expires_at
    if expires.tzinfo is None:
        expires = expires.replace(tzinfo=UTC)
    if expires < datetime.now(UTC):
        return None
    return db_session


async def delete_session(token: str, session: AsyncSession) -> None:
    result = await session.execute(select(Session).where(Session.token == token))
    db_session = result.scalar_one_or_none()
    if db_session:
        await session.delete(db_session)
        await session.commit()
