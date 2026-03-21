"""News fetching and caching service."""

from __future__ import annotations

import asyncio
import logging
from datetime import datetime, timezone
from typing import Optional

import yfinance as yf
import redis.asyncio as aioredis

from app.config import get_settings
from app.models.schemas import NewsItem
from app.services.cache_service import cache_get, cache_set, get_cache_key

logger = logging.getLogger("marketmind.news")


def _sync_fetch_news(symbol: str) -> list[dict]:
    """Synchronous yfinance news fetch — called via asyncio.to_thread."""
    ticker = yf.Ticker(symbol)
    return ticker.news or []


def _parse_news_item(article: dict) -> NewsItem:
    """Parse a raw yfinance news article into our schema."""
    pub_ts = article.get("providerPublishTime")
    pub_at: Optional[str] = None
    if pub_ts:
        try:
            pub_at = datetime.fromtimestamp(pub_ts, tz=timezone.utc).isoformat()
        except Exception:
            pass

    return NewsItem(
        headline=article.get("title", ""),
        url=article.get("link"),
        source=article.get("publisher"),
        published_at=pub_at,
        sentiment=None,   # Populated by AI service in Phase 3
        sentiment_score=None,
    )


async def fetch_news(
    symbol: str,
    redis_client: Optional[aioredis.Redis] = None,
    limit: int = 10,
    refresh: bool = False,
) -> list[NewsItem]:
    """
    Fetch news for a symbol. Checks Redis cache first (30m TTL).
    Returns up to `limit` items.
    """
    settings = get_settings()
    cache_key = get_cache_key("news", symbol)

    # Check cache
    if redis_client and not refresh:
        cached = await cache_get(redis_client, cache_key)
        if cached:
            logger.debug(f"News cache HIT for {symbol}")
            return [NewsItem(**item) for item in cached[:limit]]

    # Fetch fresh
    try:
        raw_articles = await asyncio.to_thread(_sync_fetch_news, symbol)
    except Exception as e:
        logger.warning(f"News fetch failed for {symbol}: {e}")
        return []

    items = [_parse_news_item(a) for a in raw_articles[:limit]]

    # Cache result
    if redis_client and items:
        await cache_set(
            redis_client,
            cache_key,
            [item.model_dump() for item in items],
            ttl=settings.cache_ttl_news_sec,
        )

    return items
