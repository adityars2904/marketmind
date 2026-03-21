"""FastAPI Depends() — DB session, Redis client, settings."""

from typing import AsyncGenerator

import redis.asyncio as aioredis
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine

from app.config import Settings, get_settings

# ---------------------------------------------------------------------------
# Database
# ---------------------------------------------------------------------------
_engine = None
_async_session_factory = None


def _get_engine(settings: Settings):
    global _engine
    if _engine is None:
        _engine = create_async_engine(
            settings.database_url,  # must include ?ssl=require
            echo=False,
            pool_size=5,
            max_overflow=10,
        )
    return _engine


def _get_session_factory(settings: Settings) -> async_sessionmaker[AsyncSession]:
    global _async_session_factory
    if _async_session_factory is None:
        engine = _get_engine(settings)
        _async_session_factory = async_sessionmaker(engine, expire_on_commit=False)
    return _async_session_factory


from contextlib import asynccontextmanager

async def get_db() -> AsyncGenerator[AsyncSession, None]:
    """Yield an async DB session for FastAPI dependency injection."""
    settings = get_settings()
    factory = _get_session_factory(settings)
    async with factory() as session:
        yield session

@asynccontextmanager
async def get_db_session() -> AsyncGenerator[AsyncSession, None]:
    """Yield an async DB session for use outside of FastAPI requests."""
    settings = get_settings()
    factory = _get_session_factory(settings)
    async with factory() as session:
        yield session


# ---------------------------------------------------------------------------
# Redis
# ---------------------------------------------------------------------------
_redis_client: aioredis.Redis | None = None


async def get_redis() -> aioredis.Redis:
    """Return a singleton async Redis client (Upstash-compatible)."""
    global _redis_client
    if _redis_client is None:
        settings = get_settings()
        _redis_client = aioredis.from_url(
            settings.redis_url,
            encoding="utf-8",
            decode_responses=True,
            ssl=True,
            ssl_cert_reqs=None,  # Required for Upstash
        )
    return _redis_client


# ---------------------------------------------------------------------------
# Cleanup helpers (called from lifespan)
# ---------------------------------------------------------------------------
async def close_db() -> None:
    global _engine, _async_session_factory
    if _engine is not None:
        await _engine.dispose()
        _engine = None
        _async_session_factory = None


async def close_redis() -> None:
    global _redis_client
    if _redis_client is not None:
        await _redis_client.close()
        _redis_client = None
