"""GET /api/v1/market/overview — market overview endpoint."""

from __future__ import annotations

import asyncio
import logging

import yfinance as yf
from fastapi import APIRouter, Depends
import redis.asyncio as aioredis

from app.dependencies import get_redis
from app.models.schemas import MarketOverview, MarketIndexItem
from app.services.cache_service import cache_get, cache_set, get_cache_key

logger = logging.getLogger("marketmind.market")
router = APIRouter()

INDEX_SYMBOLS = [
    ("^GSPC", "S&P 500"), ("^DJI", "Dow Jones"), ("^IXIC", "NASDAQ"),
    ("^FTSE", "FTSE 100"), ("^N225", "Nikkei 225"), ("^HSI", "Hang Seng"),
    ("^NSEI", "NIFTY 50"),
]

COMMODITY_SYMBOLS = [
    ("GC=F", "Gold"), ("SI=F", "Silver"), ("CL=F", "Crude Oil"),
    ("NG=F", "Natural Gas"),
]

CRYPTO_SYMBOLS = [
    ("BTC-USD", "Bitcoin"), ("ETH-USD", "Ethereum"), ("SOL-USD", "Solana"),
    ("BNB-USD", "BNB"),
]


def _sync_fetch_market_item(symbol: str, name: str) -> dict | None:
    """Fetch a market overview item — synchronous."""
    try:
        ticker = yf.Ticker(symbol)
        info = ticker.info
        price = info.get("currentPrice") or info.get("regularMarketPrice")
        prev = info.get("previousClose") or info.get("regularMarketPreviousClose", 0)
        change = round(price - prev, 4) if price and prev else 0.0
        change_pct = round((change / prev) * 100, 4) if prev else 0.0

        # Get 5-day sparkline
        hist = ticker.history(period="5d", interval="1d")
        sparkline = [round(float(c), 2) for c in hist["Close"].tolist()] if not hist.empty else None

        return {
            "symbol": symbol,
            "name": name,
            "price": price,
            "change": change,
            "change_pct": change_pct,
            "sparkline": sparkline,
        }
    except Exception as e:
        logger.debug(f"Market item fetch failed for {symbol}: {e}")
        return None


async def _fetch_group(items: list[tuple[str, str]]) -> list[MarketIndexItem]:
    """Fetch a group of market items in parallel."""
    tasks = [asyncio.to_thread(_sync_fetch_market_item, sym, name) for sym, name in items]
    results = await asyncio.gather(*tasks, return_exceptions=True)
    return [
        MarketIndexItem(**r) for r in results
        if isinstance(r, dict) and r
    ]


@router.get("/market/overview", response_model=MarketOverview)
async def market_overview(
    redis_client: aioredis.Redis = Depends(get_redis),
) -> MarketOverview:
    cache_key = get_cache_key("market", "overview")
    cached = await cache_get(redis_client, cache_key)
    if cached:
        return MarketOverview(**cached)

    # Fetch all groups in parallel
    indices, commodities, crypto = await asyncio.gather(
        _fetch_group(INDEX_SYMBOLS),
        _fetch_group(COMMODITY_SYMBOLS),
        _fetch_group(CRYPTO_SYMBOLS),
    )

    overview = MarketOverview(
        indices=indices,
        commodities=commodities,
        crypto=crypto,
        top_gainers=[],  # Populated from screener universe in production
        top_losers=[],
    )

    # Cache for 10 minutes
    await cache_set(redis_client, cache_key, overview.model_dump(), ttl=600)

    return overview
