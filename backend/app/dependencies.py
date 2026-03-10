from fastapi import Depends, Header, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_session
from app.models.user import User
from app.services.auth_service import get_session_by_token


async def get_current_user(
    authorization: str = Header(None),
    session: AsyncSession = Depends(get_session),
) -> User:
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Not authenticated.")
    token = authorization.removeprefix("Bearer ")
    db_session = await get_session_by_token(token, session)
    if not db_session:
        raise HTTPException(status_code=401, detail="Not authenticated.")
    user = await session.get(User, db_session.user_id)
    if not user:
        raise HTTPException(status_code=401, detail="Not authenticated.")
    return user
