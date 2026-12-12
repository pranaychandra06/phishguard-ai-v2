from pathlib import Path

from dotenv import dotenv_values
from sqlalchemy import create_engine, text

BASE_DIR = Path(__file__).resolve().parent

config = dotenv_values(BASE_DIR / ".env.cloud")

database_url = config.get("DATABASE_URL")

if not database_url:
    print("ERROR: DATABASE_URL is missing.")
    raise SystemExit(1)

if database_url.startswith("postgresql://"):
    database_url = database_url.replace(
        "postgresql://",
        "postgresql+psycopg://",
        1
    )

engine = None

try:
    engine = create_engine(
        database_url,
        pool_pre_ping=True,
        connect_args={"connect_timeout": 15}
    )

    with engine.connect() as connection:
        result = connection.execute(text("SELECT 1")).scalar()

        database_name = connection.execute(
            text("SELECT current_database()")
        ).scalar()

        print("=" * 45)
        print("NEON CLOUD DATABASE CONNECTION")
        print("=" * 45)
        print("Connection: SUCCESS")
        print(f"Database: {database_name}")
        print(f"Connection test: {result}")
        print("PostgreSQL: ONLINE")
        print("=" * 45)

except Exception as error:
    print("Connection failed.")
    print(f"Error type: {type(error).__name__}")
    raise SystemExit(1)

finally:
    if engine is not None:
        engine.dispose()