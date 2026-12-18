from typing import AsyncGenerator

import asyncpg

from app.config import settings


def get_async_database_url(raw_url: str) -> str:
    """Normalize postgres:// or postgresql:// URLs to postgresql+asyncpg://."""
    if raw_url.startswith("postgres://"):
        return raw_url.replace("postgres://", "postgresql+asyncpg://", 1)
    if raw_url.startswith("postgresql://") and "+asyncpg" not in raw_url:
        return raw_url.replace("postgresql://", "postgresql+asyncpg://", 1)
    return raw_url


def get_asyncpg_dsn(raw_url: str) -> str:
    """Return a clean postgresql:// DSN compatible with asyncpg.connect()."""
    dsn = raw_url
    if dsn.startswith("postgresql+asyncpg://"):
        dsn = dsn.replace("postgresql+asyncpg://", "postgresql://", 1)
    elif dsn.startswith("postgres://"):
        dsn = dsn.replace("postgres://", "postgresql://", 1)
    return dsn


async def open_asyncpg_conn() -> asyncpg.Connection:
    # statement_cache_size=0 ensures compatibility with Supabase PgBouncer transaction pooling
    return await asyncpg.connect(
        get_asyncpg_dsn(settings.DATABASE_URL),
        statement_cache_size=0,
        timeout=5.0,
    )


async def probe_database() -> bool:
    """Return True if PostgreSQL/PostGIS is reachable, else False."""
    conn = None
    try:
        conn = await open_asyncpg_conn()
        await conn.fetchval("SELECT 1")
        return True
    except Exception:
        return False
    finally:
        if conn is not None:
            await conn.close()


async def get_db() -> AsyncGenerator[asyncpg.Connection, None]:
    conn = await open_asyncpg_conn()
    try:
        yield conn
    finally:
        await conn.close()
