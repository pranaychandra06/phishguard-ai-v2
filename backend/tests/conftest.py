import os
from pathlib import Path

import pytest
from dotenv import load_dotenv
from sqlalchemy import create_engine, text
from sqlalchemy.engine import URL
from sqlalchemy.orm import sessionmaker
from fastapi.testclient import TestClient


BASE_DIR = Path(__file__).resolve().parent.parent

load_dotenv(BASE_DIR / ".env", override=True)

TEST_DB_NAME = "phishguard_test_db"

TEST_DATABASE_URL = URL.create(
    drivername="postgresql+psycopg",
    username=os.getenv("DB_USER", "postgres"),
    password=os.getenv("DB_PASSWORD"),
    host=os.getenv("DB_HOST", "localhost"),
    port=int(os.getenv("DB_PORT", "5432")),
    database=TEST_DB_NAME
)


@pytest.fixture(scope="session")
def test_engine():

    engine = create_engine(
        TEST_DATABASE_URL,
        pool_pre_ping=True,
        connect_args={"connect_timeout": 5}
    )

    try:
        with engine.connect() as connection:
            database_name = connection.execute(
                text("SELECT current_database()")
            ).scalar_one()

            assert database_name == TEST_DB_NAME

        yield engine

    finally:
        engine.dispose()


@pytest.fixture
def client(test_engine):

    from database import Base, get_db
    import db_models
    from main import app
    from rate_limiter import limiter

    Base.metadata.create_all(bind=test_engine)

    connection = test_engine.connect()
    transaction = connection.begin()

    TestingSession = sessionmaker(
        bind=connection,
        autoflush=False,
        join_transaction_mode="create_savepoint"
    )

    def override_get_db():
        session = TestingSession()

        try:
            yield session
        finally:
            session.close()

    app.dependency_overrides[get_db] = override_get_db

    previous_limit_state = limiter.enabled
    limiter.enabled = False

    try:
        with TestClient(app) as test_client:
            yield test_client

    finally:
        app.dependency_overrides.pop(get_db, None)
        limiter.enabled = previous_limit_state

        if transaction.is_active:
            transaction.rollback()

        connection.close()