"""yfinance fetch logic, asyncio.to_thread wrappers."""

from __future__ import annotations

import asyncio
import logging
from datetime import datetime, timezone
from typing import Any, Optional

import yfinance as yf
import pandas as pd
from sqlalchemy import text

from app.models.schemas import (
    Candle,
    FundamentalsBlock,
    Indicators,
    OHLCVBlock,
    QuoteBlock,
)
from app.services.technical_service import compute_indicators
from app.dependencies import get_db_session

logger = logging.getLogger("marketmind.data_service")

# Range → yfinance period + interval mapping
TIME_RANGE_MAP: dict[str, dict[str, str]] = {
    "1d":  {"period": "1d",  "interval": "5m"},
    "1wk": {"period": "5d",  "interval": "30m"},
    "1mo": {"period": "1mo", "interval": "1h"},
    "3mo": {"period": "3mo", "interval": "1d"},
    "6mo": {"period": "6mo", "interval": "1d"},
    "1y":  {"period": "1y",  "interval": "1d"},
    "5y":  {"period": "5y",  "interval": "1wk"},
    "max": {"period": "max", "interval": "1wk"},
}

# Also keep the old name for backwards compatibility with tests
RANGE_MAP = TIME_RANGE_MAP

# Asset class detection from yfinance quoteType
QUOTE_TYPE_MAP: dict[str, str] = {
    "EQUITY": "equity",
    "ETF": "etf",
    "INDEX": "index",
    "CRYPTOCURRENCY": "crypto",
    "FUTURE": "commodity",
    "CURRENCY": "fx",
    "MUTUALFUND": "fund",
}


def _classify_asset(symbol: str) -> str:
    """Classify asset class from symbol pattern (fallback when quoteType is unavailable)."""
    if symbol.endswith("-USD") or symbol.endswith("-USDT"):
        return "crypto"
    if "=F" in symbol:
        return "commodity"
    if "=X" in symbol:
        return "fx"
    if symbol.startswith("^"):
        return "index"
    return "equity"


def _safe_get(info: dict, key: str, default=None):
    """Get a value from yfinance info dict, returning default on KeyError or None."""
    val = info.get(key, default)
    return val if val is not None else default


def _build_quote(info: dict, hist: pd.DataFrame) -> QuoteBlock:
    """Build QuoteBlock from yfinance info dict, falling back to history if info is missing."""
    price = _safe_get(info, "currentPrice") or _safe_get(info, "regularMarketPrice")
    if price is None and not hist.empty:
        price = float(hist.iloc[-1]["Close"])
    else:
        price = price or 0.0

    prev_close = _safe_get(info, "previousClose") or _safe_get(info, "regularMarketPreviousClose")
    if prev_close is None and len(hist) > 1:
        prev_close = float(hist.iloc[-2]["Close"])
    elif prev_close is None and not hist.empty:
        prev_close = float(hist.iloc[-1]["Open"])
    else:
        prev_close = prev_close or 0.0

    change = round(price - prev_close, 4) if price and prev_close else 0.0
    change_pct = round((change / prev_close) * 100, 4) if prev_close else 0.0

    return QuoteBlock(
        price=price,
        open=_safe_get(info, "open") or _safe_get(info, "regularMarketOpen", 0.0),
        high=_safe_get(info, "dayHigh") or _safe_get(info, "regularMarketDayHigh", 0.0),
        low=_safe_get(info, "dayLow") or _safe_get(info, "regularMarketDayLow", 0.0),
        prev_close=prev_close,
        change=change,
        change_pct=change_pct,
        volume=int(_safe_get(info, "volume") or _safe_get(info, "regularMarketVolume", 0)),
        avg_volume=_safe_get(info, "averageVolume"),
        market_cap=_safe_get(info, "marketCap"),
        market_state=_safe_get(info, "marketState", "CLOSED"),
        timestamp=datetime.now(timezone.utc).isoformat(),
    )


def _build_fundamentals(info: dict) -> FundamentalsBlock | None:
    """Build FundamentalsBlock from yfinance info dict. Returns None for non-equity types."""
    quote_type = _safe_get(info, "quoteType", "")
    if quote_type in ("CRYPTOCURRENCY", "CURRENCY"):
        return None

    description = _safe_get(info, "longBusinessSummary", "")
    if description and len(description) > 500:
        description = description[:497] + "..."

    return FundamentalsBlock(
        pe_ratio=_safe_get(info, "trailingPE"),
        forward_pe=_safe_get(info, "forwardPE"),
        peg_ratio=_safe_get(info, "pegRatio"),
        pb_ratio=_safe_get(info, "priceToBook"),
        ps_ratio=_safe_get(info, "priceToSalesTrailing12Months"),
        ev_ebitda=_safe_get(info, "enterpriseToEbitda"),
        eps_ttm=_safe_get(info, "trailingEps"),
        eps_forward=_safe_get(info, "forwardEps"),
        revenue_ttm=_safe_get(info, "totalRevenue"),
        revenue_growth_yoy=_safe_get(info, "revenueGrowth"),
        gross_margin=_safe_get(info, "grossMargins"),
        operating_margin=_safe_get(info, "operatingMargins"),
        net_margin=_safe_get(info, "profitMargins"),
        roe=_safe_get(info, "returnOnEquity"),
        roa=_safe_get(info, "returnOnAssets"),
        debt_to_equity=_safe_get(info, "debtToEquity"),
        current_ratio=_safe_get(info, "currentRatio"),
        dividend_yield=_safe_get(info, "dividendYield"),
        dividend_rate=_safe_get(info, "dividendRate"),
        payout_ratio=_safe_get(info, "payoutRatio"),
        beta=_safe_get(info, "beta"),
        high_52w=_safe_get(info, "fiftyTwoWeekHigh"),
        low_52w=_safe_get(info, "fiftyTwoWeekLow"),
        shares_outstanding=_safe_get(info, "sharesOutstanding"),
        float_shares=_safe_get(info, "floatShares"),
        analyst_rating=_safe_get(info, "recommendationKey"),
        analyst_count=_safe_get(info, "numberOfAnalystOpinions"),
        target_price_mean=_safe_get(info, "targetMeanPrice"),
        target_price_high=_safe_get(info, "targetHighPrice"),
        target_price_low=_safe_get(info, "targetLowPrice"),
        next_earnings_date=None,  # Handled separately if available
        sector=_safe_get(info, "sector"),
        industry=_safe_get(info, "industry"),
        employees=_safe_get(info, "fullTimeEmployees"),
        description=description,
        website=_safe_get(info, "website"),
        country=_safe_get(info, "country"),
    )


def _build_ohlcv(hist: pd.DataFrame, range_key: str, interval: str) -> OHLCVBlock:
    """Build OHLCVBlock from a yfinance history DataFrame with technical indicators."""
    candles: list[Candle] = []
    for ts, row in hist.iterrows():
        candles.append(
            Candle(
                timestamp=ts.isoformat() if hasattr(ts, "isoformat") else str(ts),
                open=round(float(row["Open"]), 6),
                high=round(float(row["High"]), 6),
                low=round(float(row["Low"]), 6),
                close=round(float(row["Close"]), 6),
                volume=int(row.get("Volume", 0)),
            )
        )

    # Compute technical indicators from the raw DataFrame
    indicators = compute_indicators(hist, interval=interval)

    return OHLCVBlock(
        range=range_key,
        interval=interval,
        candles=candles,
        indicators=indicators,
    )


# ---------------------------------------------------------------------------
# PostgreSQL write-through for OHLCV data
# ---------------------------------------------------------------------------
async def _persist_ohlcv_to_db(symbol: str, hist: pd.DataFrame) -> None:
    """
    Write daily OHLCV candles to PostgreSQL (ohlcv_daily table).
    Uses INSERT ... ON CONFLICT DO UPDATE to upsert.
    This ensures long-range queries (5y, max) can hit the DB instead of Redis.
    """
    if hist.empty:
        return

    try:
        async with get_db_session() as session:
            for ts, row in hist.iterrows():
                date_str = ts.strftime("%Y-%m-%d") if hasattr(ts, "strftime") else str(ts)[:10]
                await session.execute(
                    text(
                        """
                        INSERT INTO ohlcv_daily (symbol, date, open, high, low, close, volume)
                        VALUES (:symbol, :date, :open, :high, :low, :close, :volume)
                        ON CONFLICT (symbol, date) DO UPDATE SET
                            open = EXCLUDED.open,
                            high = EXCLUDED.high,
                            low = EXCLUDED.low,
                            close = EXCLUDED.close,
                            volume = EXCLUDED.volume
                        """
                    ),
                    {
                        "symbol": symbol,
                        "date": date_str,
                        "open": round(float(row["Open"]), 6),
                        "high": round(float(row["High"]), 6),
                        "low": round(float(row["Low"]), 6),
                        "close": round(float(row["Close"]), 6),
                        "volume": int(row.get("Volume", 0)),
                    },
                )
            await session.commit()
            logger.debug(f"Persisted {len(hist)} daily candles for {symbol} to PostgreSQL")
    except Exception as e:
        logger.warning(f"Failed to persist OHLCV to DB for {symbol}: {e}")


# ---------------------------------------------------------------------------
# Synchronous fetch functions (wrapped in asyncio.to_thread by callers)
# ---------------------------------------------------------------------------
def _sync_fetch_info(symbol: str) -> dict:
    """Fetch ticker info — synchronous, must be called via asyncio.to_thread."""
    ticker = yf.Ticker(symbol)
    return ticker.info


def _sync_fetch_history(symbol: str, period: str, interval: str) -> pd.DataFrame:
    """Fetch OHLCV history — synchronous, must be called via asyncio.to_thread."""
    ticker = yf.Ticker(symbol)
    return ticker.history(period=period, interval=interval)


# ---------------------------------------------------------------------------
# Async public API — uses asyncio.gather() for parallel yfinance calls
# ---------------------------------------------------------------------------
async def fetch_ticker_data(
    symbol: str,
    range_key: str = "1y",
    include_ai: bool = True,
) -> dict[str, Any]:
    """
    Fetch all data for a ticker in parallel using asyncio.gather().
    Returns a dict with keys: info, quote, fundamentals, ohlcv, news, asset_class.
    """
    params = TIME_RANGE_MAP.get(range_key, TIME_RANGE_MAP["1y"])

    # Parallel yfinance calls via asyncio.to_thread with isolated exception handling
    results = await asyncio.gather(
        asyncio.to_thread(_sync_fetch_info, symbol),
        asyncio.to_thread(_sync_fetch_history, symbol, params["period"], params["interval"]),
        return_exceptions=True,
    )

    info_res, hist_res = results
    
    info = info_res if not isinstance(info_res, Exception) else {}
    hist = hist_res if not isinstance(hist_res, Exception) else pd.DataFrame()
    
    if isinstance(info_res, Exception):
        logger.warning(f"yfinance info fetch failed for {symbol}: {info_res}")
    if isinstance(hist_res, Exception):
        logger.warning(f"yfinance history fetch failed for {symbol}: {hist_res}")

    if not info and hist.empty:
        raise ValueError(f"Ticker {symbol} not found")

    # Determine asset class
    quote_type = info.get("quoteType", "EQUITY")
    asset_class = QUOTE_TYPE_MAP.get(quote_type, _classify_asset(symbol))

    # Build response blocks
    quote = _build_quote(info, hist)
    fundamentals = _build_fundamentals(info)
    ohlcv = _build_ohlcv(hist, range_key, params["interval"])

    # Write-through to PostgreSQL for daily-interval data (non-blocking)
    if params["interval"] == "1d" and not hist.empty:
        asyncio.create_task(_persist_ohlcv_to_db(symbol, hist))

    return {
        "info": info,
        "symbol": info.get("symbol", symbol).upper(),
        "name": info.get("longName") or info.get("shortName") or symbol,
        "asset_class": asset_class,
        "exchange": info.get("exchange", ""),
        "currency": info.get("currency", "USD"),
        "quote": quote,
        "fundamentals": fundamentals,
        "ohlcv": ohlcv,
    }

