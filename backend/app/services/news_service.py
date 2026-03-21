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
    """Parse a raw yfinance news article into our schema, supporting both old flat and new nested formats."""
    content = article.get("content", article)

    # 1. Title
    headline = content.get("title", "")

    # 2. URL
    url = content.get("link")
    if not url:
        canonical = content.get("canonicalUrl", {})
        if isinstance(canonical, dict):
            url = canonical.get("url")
        click_through = content.get("clickThroughUrl", {})
        if not url and isinstance(click_through, dict):
            url = click_through.get("url")

    # 3. Source
    source = content.get("publisher")
    if not source:
        provider = content.get("provider", {})
        if isinstance(provider, dict):
            source = provider.get("displayName")

    # 4. Published At
    pub_at: Optional[str] = None
    pub_date_str = content.get("pubDate")
    if pub_date_str and isinstance(pub_date_str, str):
        pub_at = pub_date_str
    else:
        # Fallback to older format timestamp
        pub_ts = content.get("providerPublishTime")
        if pub_ts:
            try:
                pub_at = datetime.fromtimestamp(pub_ts, tz=timezone.utc).isoformat()
            except Exception:
                pass

    return NewsItem(
        headline=headline,
        url=url,
        source=source,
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
