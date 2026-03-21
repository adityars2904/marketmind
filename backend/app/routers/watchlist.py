"""GET /api/v1/watchlist/bulk — bulk quote endpoint for watchlist."""

from __future__ import annotations

import asyncio
import logging

import yfinance as yf
from fastapi import APIRouter, Depends, Query
import redis.asyncio as aioredis

from app.dependencies import get_redis
from app.models.schemas import WatchlistQuote
from app.services.cache_service import cache_get, cache_set, get_cache_key

logger = logging.getLogger("marketmind.watchlist")
router = APIRouter()


def _sync_fetch_quote(symbol: str) -> dict | None:
    """Fetch a minimal quote for watchlist display — synchronous."""
    try:
        ticker = yf.Ticker(symbol)
        info = ticker.info
        price = info.get("currentPrice") or info.get("regularMarketPrice")
        prev = info.get("previousClose") or info.get("regularMarketPreviousClose", 0)
        change = round(price - prev, 4) if price and prev else 0.0
        change_pct = round((change / prev) * 100, 4) if prev else 0.0

        return {
            "symbol": info.get("symbol", symbol),
            "name": info.get("longName") or info.get("shortName", symbol),
            "price": price,
            "change": change,
            "change_pct": change_pct,
            "market_cap": info.get("marketCap"),
        }
    except Exception:
        return None


@router.get("/watchlist/bulk", response_model=list[WatchlistQuote])
async def bulk_quotes(
    symbols: str = Query(..., description="Comma-separated ticker list"),
    redis_client: aioredis.Redis = Depends(get_redis),
) -> list[WatchlistQuote]:
    symbol_list = [s.strip().upper() for s in symbols.split(",") if s.strip()]
    if not symbol_list:
        return []

    results: list[WatchlistQuote] = []

    for sym in symbol_list[:20]:  # Cap at 20 symbols
        cache_key = get_cache_key("wl_quote", sym)
        cached = await cache_get(redis_client, cache_key)
        if cached:
            results.append(WatchlistQuote(**cached))
        else:
            data = await asyncio.to_thread(_sync_fetch_quote, sym)
            if data:
                quote = WatchlistQuote(**data)
                results.append(quote)
                await cache_set(redis_client, cache_key, quote.model_dump(), ttl=120)

    return results
