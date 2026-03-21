"""GET /api/v1/search — ticker autocomplete endpoint."""

from __future__ import annotations

import asyncio
import logging
from typing import Optional

import yfinance as yf
from fastapi import APIRouter, Depends, Query
import redis.asyncio as aioredis

from app.dependencies import get_redis
from app.models.schemas import SearchResult
from app.services.cache_service import cache_get, cache_set, get_cache_key

logger = logging.getLogger("marketmind.search")
router = APIRouter()

# Pre-seeded popular tickers for priority matching
POPULAR_TICKERS = {
    "AAPL", "MSFT", "GOOGL", "AMZN", "META", "TSLA", "NVDA", "JPM", "V", "WMT",
    "RELIANCE.NS", "TCS.NS", "INFY.NS", "HDFCBANK.NS", "ICICIBANK.NS",
    "BTC-USD", "ETH-USD", "SOL-USD", "BNB-USD",
    "GC=F", "SI=F", "CL=F",
    "EURUSD=X", "GBPUSD=X", "USDJPY=X",
    "SPY", "QQQ", "VTI", "IWM",
}


def _sync_search(query: str) -> list[dict]:
    """Synchronous yfinance search — called via asyncio.to_thread."""
    try:
        results = yf.Search(query)
        quotes = results.quotes if hasattr(results, "quotes") else []
        return [
            {
                "symbol": q.get("symbol", ""),
                "name": q.get("longname") or q.get("shortname", ""),
                "exchange": q.get("exchange", ""),
                "asset_class": q.get("quoteType", "equity").lower(),
            }
            for q in quotes[:15]
        ]
    except Exception:
        return []


@router.get("/search", response_model=list[SearchResult])
async def search_tickers(
    q: str = Query(..., min_length=1, max_length=50),
    exchange: Optional[str] = Query(default=None),
    redis_client: aioredis.Redis = Depends(get_redis),
) -> list[SearchResult]:
    query = q.strip().upper()
    cache_key = get_cache_key("search", query)

    # Check cache (5 min TTL)
    cached = await cache_get(redis_client, cache_key)
    if cached:
        results = [SearchResult(**r) for r in cached]
    else:
        raw = await asyncio.to_thread(_sync_search, query)
        results = [SearchResult(**r) for r in raw]
        if results:
            await cache_set(
                redis_client,
                cache_key,
                [r.model_dump() for r in results],
                ttl=300,
            )

    # Priority ordering: exact match first, then popular tickers, then rest
    def sort_key(r: SearchResult) -> tuple:
        is_exact = r.symbol == query
        is_popular = r.symbol in POPULAR_TICKERS
        exchange_match = exchange and r.exchange and exchange.upper() in r.exchange.upper()
        return (not is_exact, not exchange_match, not is_popular, r.symbol)

    results.sort(key=sort_key)
    return results[:10]
