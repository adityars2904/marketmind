"""GET /api/v1/ticker/{symbol} — Master ticker endpoint."""

from __future__ import annotations

import logging
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, Query
import redis.asyncio as aioredis

from app.config import get_settings
from app.dependencies import get_redis
from app.models.schemas import MetaBlock, TickerResponse
from app.services.cache_service import cache_get, cache_set, get_cache_key, is_long_range
from app.services.data_service import fetch_ticker_data
from app.services.news_service import fetch_news
from app.services.ai_service import generate_analysis, score_news_sentiment

logger = logging.getLogger("marketmind.ticker")
router = APIRouter()


@router.get("/ticker/{symbol}", response_model=TickerResponse)
async def get_ticker(
    symbol: str,
    range: str = Query(default="1y", regex="^(1d|1wk|1mo|3mo|6mo|1y|5y|max)$"),
    ai: bool = Query(default=True),
    refresh_report: bool = Query(default=False),
    redis_client: aioredis.Redis = Depends(get_redis),
) -> TickerResponse:
    settings = get_settings()
    cache_key = get_cache_key("ticker", symbol.upper(), range)

    # Check Redis cache (skip for long ranges — they use Postgres only)
    if not refresh_report and not is_long_range(range):
        cached = await cache_get(redis_client, cache_key)
        if cached:
            logger.info(f"Cache HIT for {symbol} range={range}")
            cached["meta"]["cache_hit"] = True
            return TickerResponse(**cached)

    # Fetch fresh data
    try:
        data = await fetch_ticker_data(symbol, range_key=range, include_ai=ai)
    except ValueError:
        raise HTTPException(status_code=404, detail=f"Ticker {symbol} not found")

    # Fetch news separately via news_service (with its own 30m cache)
    news_items = await fetch_news(symbol, redis_client=redis_client, refresh=refresh_report)

    # AI: sentiment scoring + analysis (only if ai=true)
    analyst_report = None
    if ai:
        # Score news sentiment with Gemini 2.5 Flash (cache write-through to prevent 429s)
        needs_scoring = any(n.sentiment is None for n in news_items)
        if needs_scoring:
            news_items = await score_news_sentiment(news_items, redis_client=redis_client)
            if redis_client and news_items:
                await cache_set(
                    redis_client,
                    get_cache_key("news", symbol),
                    [item.model_dump() for item in news_items],
                    ttl=settings.cache_ttl_news_sec,
                )
        
        # Generate AI analysis with Gemini 2.5 Flash
        analyst_report = await generate_analysis(
            symbol, data, news_items, redis_client=redis_client, refresh=refresh_report
        )

    # Build response
    meta = MetaBlock(
        cache_hit=False,
        data_source="yfinance",
        fetched_at=datetime.now(timezone.utc).isoformat(),
    )

    response = TickerResponse(
        symbol=data["symbol"],
        name=data["name"],
        asset_class=data["asset_class"],
        exchange=data["exchange"],
        currency=data["currency"],
        quote=data["quote"],
        fundamentals=data["fundamentals"],
        ohlcv=data["ohlcv"],
        news=news_items,
        peers=None,  # Fetched by separate /peers endpoint
        analyst_report=analyst_report,
        meta=meta,
    )

    # Cache to Redis (skip for long ranges)
    if not is_long_range(range):
        await cache_set(
            redis_client,
            cache_key,
            response.model_dump(),
            ttl=settings.cache_ttl_quote_sec,
        )

    return response
