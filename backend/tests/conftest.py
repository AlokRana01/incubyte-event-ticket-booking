from collections.abc import AsyncGenerator, Generator
from pathlib import Path

import httpx
import pytest
from alembic import command
from alembic.config import Config
from sqlalchemy import create_engine, text
from sqlalchemy.engine import make_url
from sqlalchemy.orm import Session, sessionmaker

from app.core.config import get_settings
from app.core.database import get_db
from app.main import app

BACKEND_DIR = Path(__file__).resolve().parents[1]


@pytest.fixture(scope="session")
def test_engine():
    """Run Alembic migrations on the PostgreSQL test database and yield its engine."""
    settings = get_settings()
    test_url = settings.sqlalchemy_test_database_url
    dev_url = settings.sqlalchemy_database_url

    parsed_test = make_url(test_url)
    parsed_dev = make_url(dev_url)
    if (
        parsed_test.database == parsed_dev.database
        and parsed_test.host == parsed_dev.host
        and parsed_test.port == parsed_dev.port
    ):
        raise RuntimeError(
            "Test database must not match the development database.",
        )

    alembic_cfg = Config(str(BACKEND_DIR / "alembic.ini"))
    alembic_cfg.set_main_option("script_location", str(BACKEND_DIR / "alembic"))
    alembic_cfg.set_main_option("sqlalchemy.url", test_url.replace("%", "%%"))
    command.upgrade(alembic_cfg, "head")

    engine = create_engine(test_url, pool_pre_ping=True)
    try:
        with engine.connect() as conn:
            conn.execute(text("SELECT 1"))
        yield engine
    finally:
        engine.dispose()


@pytest.fixture
def db_session(test_engine) -> Generator[Session, None, None]:
    """Provide a clean PostgreSQL session per test, truncating tables before each run."""
    testing_session_local = sessionmaker(
        autocommit=False,
        autoflush=False,
        bind=test_engine,
    )
    with test_engine.begin() as conn:
        conn.execute(text("TRUNCATE TABLE bookings, events, users CASCADE"))

    session = testing_session_local()
    try:
        yield session
    finally:
        session.close()


@pytest.fixture
async def client(test_engine, db_session: Session) -> AsyncGenerator[httpx.AsyncClient, None]:
    """Provide an HTTPX async test client wired to the PostgreSQL test database."""
    testing_session_local = sessionmaker(
        autocommit=False,
        autoflush=False,
        bind=test_engine,
    )

    def override_get_db() -> Generator[Session, None, None]:
        session = testing_session_local()
        try:
            yield session
        finally:
            session.close()

    app.dependency_overrides[get_db] = override_get_db
    transport = httpx.ASGITransport(app=app)
    try:
        async with httpx.AsyncClient(
            transport=transport,
            base_url="http://testserver",
        ) as async_client:
            yield async_client
    finally:
        app.dependency_overrides.clear()
