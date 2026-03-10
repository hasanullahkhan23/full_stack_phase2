"""
Test conftest: Uses a synchronous SQLite engine (no greenlet/msvcp140.dll needed)
wrapped in a thin async adapter so our async service code can run without C extensions.

Isolation: StaticPool shares one in-memory DB; autouse `clean_tables` wipes rows
between tests so fixtures like `test_user` can re-insert the same email each time.
"""
import pytest
from httpx import ASGITransport, AsyncClient
from sqlalchemy import create_engine, text
from sqlalchemy.orm import Session as SyncSession, sessionmaker
from sqlalchemy.pool import StaticPool
from sqlmodel import SQLModel

# Register all models so their metadata is known before create_all
from app.models.user import User  # noqa: F401
from app.models.session import Session  # noqa: F401
from app.models.task import Task  # noqa: F401

from app.database import get_session
from app.main import app
from app.services.auth_service import create_session, create_user

sync_engine = create_engine(
    "sqlite:///:memory:",
    connect_args={"check_same_thread": False},
    poolclass=StaticPool,
)

SyncSessionLocal = sessionmaker(bind=sync_engine, autocommit=False, autoflush=False)


class AsyncSessionAdapter:
    """
    Wraps a synchronous SQLAlchemy Session with the same async interface our
    service functions expect. No greenlet or asyncpg required.
    """

    def __init__(self, sync_session: SyncSession):
        self._s = sync_session

    async def execute(self, stmt, *args, **kwargs):
        return self._s.execute(stmt, *args, **kwargs)

    async def get(self, model, pk):
        return self._s.get(model, pk)

    def add(self, obj):
        self._s.add(obj)

    async def commit(self):
        self._s.commit()

    async def refresh(self, obj):
        self._s.refresh(obj)

    async def delete(self, obj):
        self._s.delete(obj)


@pytest.fixture(autouse=True, scope="session")
def setup_database():
    SQLModel.metadata.create_all(sync_engine)
    yield
    SQLModel.metadata.drop_all(sync_engine)


@pytest.fixture(autouse=True)
def clean_tables():
    """Wipe all rows after every test to prevent UNIQUE-constraint cross-test bleed."""
    yield
    with sync_engine.connect() as conn:
        with conn.begin():
            # Delete children before parents to satisfy any enabled FK constraints
            for table in reversed(SQLModel.metadata.sorted_tables):
                conn.execute(table.delete())


@pytest.fixture
def db_session():
    with SyncSessionLocal() as session:
        yield AsyncSessionAdapter(session)


@pytest.fixture
async def client(db_session):
    async def override_get_session():
        yield db_session

    app.dependency_overrides[get_session] = override_get_session
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as ac:
        yield ac
    app.dependency_overrides.clear()


@pytest.fixture
async def test_user(db_session):
    return await create_user(
        name="Test User",
        email="test@example.com",
        password="securepassword123",
        session=db_session,
    )


@pytest.fixture
async def test_user_b(db_session):
    return await create_user(
        name="Other User",
        email="other@example.com",
        password="securepassword123",
        session=db_session,
    )


@pytest.fixture
async def auth_headers(test_user, db_session):
    sess = await create_session(test_user.id, db_session)
    return {"Authorization": f"Bearer {sess.token}"}


@pytest.fixture
async def auth_headers_b(test_user_b, db_session):
    sess = await create_session(test_user_b.id, db_session)
    return {"Authorization": f"Bearer {sess.token}"}
