import os
import re
import ssl
from logging.config import fileConfig

from sqlalchemy import create_engine, pool
from alembic import context
from sqlmodel import SQLModel

# Load .env file so DATABASE_URL is available when running `alembic` CLI
try:
    from dotenv import load_dotenv
    load_dotenv(os.path.join(os.path.dirname(__file__), "..", ".env"))
except ImportError:
    pass  # python-dotenv not installed; rely on shell env

# Import all models so their metadata is registered before migrations run.
from app.models.user import User  # noqa: F401
from app.models.session import Session  # noqa: F401
from app.models.task import Task  # noqa: F401

config = context.config

if config.config_file_name is not None:
    fileConfig(config.config_file_name)

target_metadata = SQLModel.metadata


def _build_sync_url() -> tuple[str, dict]:
    """
    Convert asyncpg URL → pg8000 URL for synchronous Alembic migrations.
    pg8000 is a pure-Python driver (no C extensions / greenlet required).
    SSL is passed via connect_args, not URL query params.
    """
    database_url = os.environ.get("DATABASE_URL", "")
    if not database_url:
        raise RuntimeError("DATABASE_URL environment variable is not set.")

    url = database_url.replace("postgresql+asyncpg://", "postgresql+pg8000://")

    # Detect SSL requirement before stripping params
    needs_ssl = "sslmode=require" in url

    # Strip query params pg8000 doesn't understand
    url = re.sub(r"[?&](sslmode|channel_binding)=[^&]*", "", url)
    url = re.sub(r"\?$", "", url)  # remove trailing ? if all params stripped

    connect_args: dict = {}
    if needs_ssl:
        ssl_ctx = ssl.create_default_context()
        ssl_ctx.check_hostname = False
        ssl_ctx.verify_mode = ssl.CERT_NONE  # Neon uses self-signed; skip verify for migrations
        connect_args["ssl_context"] = ssl_ctx

    return url, connect_args


def run_migrations_offline() -> None:
    url, _ = _build_sync_url()
    context.configure(
        url=url,
        target_metadata=target_metadata,
        literal_binds=True,
        dialect_opts={"paramstyle": "named"},
    )
    with context.begin_transaction():
        context.run_migrations()


def run_migrations_online() -> None:
    url, connect_args = _build_sync_url()
    engine = create_engine(url, poolclass=pool.NullPool, connect_args=connect_args)
    with engine.connect() as connection:
        context.configure(connection=connection, target_metadata=target_metadata)
        with context.begin_transaction():
            context.run_migrations()


if context.is_offline_mode():
    run_migrations_offline()
else:
    run_migrations_online()
