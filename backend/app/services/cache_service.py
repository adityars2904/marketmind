"""Redis get/set helpers with TTL constants."""

from __future__ import annotations

import json
import logging
from typing import Any, Optional

import redis.asyncio as aioredis

from app.config import get_settings

logger = logging.getLogger("marketmind.cache_service")


async def cache_get(redis_client: aioredis.Redis, key: str) -> Optional[dict]:
    """Get a JSON value from Redis cache."""
    try:
        raw = await redis_client.get(key)
        if raw:
            return json.loads(raw)
    except Exception as e:
        logger.warning(f"Redis GET error for {key}: {e}")
    return None


async def cache_set(
    redis_client: aioredis.Redis,
    key: str,
    value: Any,
    ttl: int | None = None,
) -> None:
    """Set a JSON value in Redis cache with TTL."""
    try:
        raw = json.dumps(value, default=str)
        if ttl:
            await redis_client.setex(key, ttl, raw)
        else:
            await redis_client.set(key, raw)
    except Exception as e:
        logger.warning(f"Redis SET error for {key}: {e}")


def get_cache_key(prefix: str, symbol: str, range_key: str = "") -> str:
    """Generate a standard cache key."""
    if range_key:
        return f"{prefix}:{symbol}:{range_key}"
    return f"{prefix}:{symbol}"


def is_long_range(range_key: str) -> bool:
    """Check if range is 5Y/Max — these use Postgres only, NOT Redis (Upstash limit protection)."""
    return range_key in ("5y", "max")
