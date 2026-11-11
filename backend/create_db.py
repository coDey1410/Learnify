import asyncio
import asyncpg
from app.core.config import settings


async def create_database() -> None:
    # Extract base URL and point to the default administrative database 'postgres'
    db_url = settings.DATABASE_URL.replace("postgresql+asyncpg://", "postgresql://")
    base_url, db_name = db_url.rsplit("/", 1)
    admin_url = f"{base_url}/postgres"

    print(f"Connecting to PostgreSQL server at {admin_url}...")
    conn = None
    try:
        conn = await asyncpg.connect(admin_url)
    except Exception as err:
        print(f"Connection via configured URL failed ({err}). Trying default local socket/user...")
        try:
            conn = await asyncpg.connect(database="postgres")
        except Exception as fallback_err:
            print(f"Fallback connection also failed: {fallback_err}")
            print("\nPlease ensure PostgreSQL is running and you have access, or run:")
            print("  createdb learnlog")
            return

    try:
        exists = await conn.fetchval(
            "SELECT 1 FROM pg_database WHERE datname = $1", db_name
        )
        if not exists:
            await conn.execute(f'CREATE DATABASE "{db_name}"')
            print(f"Successfully created database '{db_name}'!")
        else:
            print(f"Database '{db_name}' already exists.")
    finally:
        await conn.close()


if __name__ == "__main__":
    asyncio.run(create_database())

