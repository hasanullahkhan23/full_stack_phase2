"""
database.py — sync pg8000 engine wrapped in an async-interface adapter.

This avoids SQLAlchemy's async extension (which requires the greenlet C library
and msvcp140.dll on Windows). pg8000 is pure Python and works on all platforms.

Tradeoff: DB calls block the event loop briefly. Acceptable for development and
moderate load. To switch to fully-async asyncpg, install VC++ Redistributable
2015–2022 so greenlet can load, then swap this module for the asyncpg version.
"""
import re
import ssl
from collections.abc import AsyncGenerator

from sqlalchemy import create_engine
from sqlalchemy.orm import Session as SyncSession, sessionmaker

from app.config import settings


def _build_pg8000_url() -> tuple[str, dict]:
    """Convert asyncpg URL → pg8000 URL and extract SSL connect_args."""
    url = settings.DATABASE_URL
    url = url.replace("postgresql+asyncpg://", "postgresql+pg8000://")

    needs_ssl = "sslmode=require" in url

    # Strip query params unsupported by pg8000
    url = re.sub(r"[?&](sslmode|channel_binding)=[^&]*", "", url)
    url = re.sub(r"\?$", "", url)

    connect_args: dict = {}
    if needs_ssl:
        ssl_ctx = ssl.create_default_context()
        ssl_ctx.check_hostname = False
        ssl_ctx.verify_mode = ssl.CERT_NONE  # Neon pooler uses self-signed cert
        connect_args["ssl_context"] = ssl_ctx

    return url, connect_args


_db_url, _connect_args = _build_pg8000_url()

engine = create_engine(
    _db_url,
    pool_pre_ping=True,
    pool_size=5,
    max_overflow=10,
    connect_args=_connect_args,
)

SyncSessionLocal = sessionmaker(bind=engine, autocommit=False, autoflush=False)


class AsyncSessionAdapter:
    """
    Exposes the same async API our service functions expect
    (await session.execute, await session.commit, …) but delegates to
    a synchronous SQLAlchemy Session under the hood.
    """

    def __init__(self, sync_session: SyncSession) -> None:
        self._s = sync_session

    async def execute(self, stmt, *args, **kwargs):
        return self._s.execute(stmt, *args, **kwargs)

    async def get(self, model, pk):
        return self._s.get(model, pk)

    def add(self, obj) -> None:
        self._s.add(obj)

    async def commit(self) -> None:
        self._s.commit()

    async def refresh(self, obj) -> None:
        self._s.refresh(obj)

    async def delete(self, obj) -> None:
        self._s.delete(obj)


async def get_session() -> AsyncGenerator[AsyncSessionAdapter, None]:
    with SyncSessionLocal() as session:
        yield AsyncSessionAdapter(session)
