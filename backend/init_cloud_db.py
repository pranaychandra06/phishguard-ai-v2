import os
from pathlib import Path

from dotenv import dotenv_values
from sqlalchemy import inspect, text
from sqlalchemy.engine import make_url

BASE_DIR = Path(__file__).resolve().parent

config = dotenv_values(BASE_DIR / ".env.cloud")
cloud_url = config.get("DATABASE_URL")

if not cloud_url:
    raise SystemExit("ERROR: Cloud database URL missing.")

try:
    parsed_url = make_url(cloud_url)

    if not (parsed_url.host or "").endswith(".neon.tech"):
        raise SystemExit("ERROR: Expected Neon database.")

except Exception:
    raise SystemExit("ERROR: Invalid database URL.")

os.environ["DATABASE_URL"] = cloud_url

from database import Base, engine
import db_models

try:
    if engine.url.host != parsed_url.host:
        raise RuntimeError("Cloud database configuration mismatch.")

    with engine.connect() as connection:
        database_name = connection.execute(
            text("SELECT current_database()")
        ).scalar()

    print("=" * 45)
    print("PHISHGUARD AI 2.0 - CLOUD DATABASE")
    print("=" * 45)

    print(f"Connected database: {database_name}")

    Base.metadata.create_all(bind=engine)

    tables = inspect(engine).get_table_names()

    print("\nAvailable tables:")

    for table in sorted(tables):
        print(f"  [OK] {table}")

    required_tables = {
        "users",
        "scan_history",
        "user_settings"
    }

    if not required_tables.issubset(set(tables)):
        raise RuntimeError("Required tables are missing.")

    print("\nCloud database initialized successfully!")
    print("=" * 45)

except Exception as error:
    print(f"Initialization failed: {type(error).__name__}")
    raise SystemExit(1)

finally:
    engine.dispose()