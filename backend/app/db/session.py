from typing import AsyncGenerator

from app.config import settings


def get_async_database_url(raw_url: str) -> str:
    """Normalize postgres:// or postgresql:// URLs to postgresql+asyncpg://."""
    if raw_url.startswith("postgres://"):
        return raw_url.replace("postgres://", "postgresql+asyncpg://", 1)
    if raw_url.startswith("postgresql://") and "+asyncpg" not in raw_url:
        return raw_url.replace("postgresql://", "postgresql+asyncpg://", 1)
    return raw_url


def create_session_factory():
    from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine

    engine = create_async_engine(
        get_async_database_url(settings.DATABASE_URL),
        pool_pre_ping=True,
        echo=False,
    )
    return async_sessionmaker(bind=engine, class_=AsyncSession, expire_on_commit=False)


async def get_db() -> AsyncGenerator:
    session_factory = create_session_factory()
    async with session_factory() as session:
        yield session
