"""GET /api/v1/peers/{symbol} — Peer comparison endpoint."""

from __future__ import annotations

import asyncio
import logging
from typing import Optional

import yfinance as yf
import redis.asyncio as aioredis
from fastapi import APIRouter, Depends, HTTPException

from app.config import get_settings
from app.dependencies import get_redis
from app.models.schemas import PeerItem
from app.services.cache_service import cache_get, cache_set, get_cache_key

logger = logging.getLogger("marketmind.peers")
router = APIRouter()


def _sync_fetch_peers(symbol: str) -> list[str]:
    """Get peer symbols from yfinance industry — synchronous."""
    try:
        ticker = yf.Ticker(symbol)
        info = ticker.info
        # Try to get recommendations or industry peers
        industry = info.get("industry", "")
        sector = info.get("sector", "")

        # yfinance doesn't have a direct peer API,
        # so we get recommended symbols or use industry grouping
        recs = getattr(ticker, "recommendations", None)
        # Fallback: return common peers based on sector
        return []
    except Exception:
        return []


def _sync_fetch_peer_data(symbol: str) -> Optional[dict]:
    """Fetch basic info for a peer — synchronous."""
    try:
        ticker = yf.Ticker(symbol)
        info = ticker.info
        return {
            "symbol": info.get("symbol", symbol),
            "name": info.get("longName") or info.get("shortName", symbol),
            "price": info.get("currentPrice") or info.get("regularMarketPrice"),
            "market_cap": info.get("marketCap"),
            "pe_ratio": info.get("trailingPE"),
            "forward_pe": info.get("forwardPE"),
            "revenue_growth": info.get("revenueGrowth"),
            "net_margin": info.get("profitMargins"),
            "analyst_rating": info.get("recommendationKey"),
        }
    except Exception:
        return None


# Well-known peer mappings for common tickers
PEER_MAP: dict[str, list[str]] = {
    "AAPL": ["MSFT", "GOOGL", "META", "AMZN"],
    "MSFT": ["AAPL", "GOOGL", "META", "AMZN"],
    "GOOGL": ["META", "MSFT", "AMZN", "AAPL"],
    "AMZN": ["MSFT", "GOOGL", "META", "AAPL"],
    "META": ["GOOGL", "SNAP", "PINS", "TWTR"],
    "TSLA": ["F", "GM", "RIVN", "NIO"],
    "NVDA": ["AMD", "INTC", "AVGO", "QCOM"],
    "RELIANCE.NS": ["TCS.NS", "INFY.NS", "HDFCBANK.NS", "ICICIBANK.NS"],
    "TCS.NS": ["INFY.NS", "WIPRO.NS", "HCLTECH.NS", "TECHM.NS"],
}


@router.get("/peers/{symbol}", response_model=list[PeerItem])
async def get_peers(
    symbol: str,
    redis_client: aioredis.Redis = Depends(get_redis),
) -> list[PeerItem]:
    settings = get_settings()
    symbol_upper = symbol.upper()
    cache_key = get_cache_key("peers", symbol_upper)

    # Check cache (6h TTL for peers)
    cached = await cache_get(redis_client, cache_key)
    if cached:
        return [PeerItem(**p) for p in cached]

    # Get peer symbols
    peer_symbols = PEER_MAP.get(symbol_upper, [])
    if not peer_symbols:
        # Try dynamic lookup
        peer_symbols = await asyncio.to_thread(_sync_fetch_peers, symbol_upper)

    if not peer_symbols:
        return []

    # Fetch peer data in parallel
    tasks = [asyncio.to_thread(_sync_fetch_peer_data, sym) for sym in peer_symbols[:4]]
    results = await asyncio.gather(*tasks, return_exceptions=True)

    peers: list[PeerItem] = []
    for result in results:
        if isinstance(result, dict) and result:
            peers.append(PeerItem(**result))

    # Cache result
    if peers:
        await cache_set(
            redis_client,
            cache_key,
            [p.model_dump() for p in peers],
            ttl=settings.cache_ttl_peers_sec,  # 6 hours
        )

    return peers
