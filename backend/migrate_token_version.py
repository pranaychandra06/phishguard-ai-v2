from database import engine
from sqlalchemy import text


def migrate():

    with engine.begin() as connection:

        connection.execute(
            text("""
                ALTER TABLE users
                ADD COLUMN IF NOT EXISTS
                token_version INTEGER NOT NULL DEFAULT 1
            """)
        )

    print("Migration successful!")
    print("Token version column added successfully!")


if __name__ == "__main__":
    migrate()