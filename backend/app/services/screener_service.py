"""Screener filter and sort logic."""

from __future__ import annotations

import asyncio
import logging
from typing import Any

import yfinance as yf

from app.models.schemas import ScreenerFilter, ScreenerResult

logger = logging.getLogger("marketmind.screener")

# Pre-seeded universe of tickers for the screener
SCREENER_UNIVERSE: dict[str, list[str]] = {
    "NASDAQ": [
        "AAPL", "MSFT", "GOOGL", "AMZN", "META", "TSLA", "NVDA", "AVGO",
        "COST", "AMD", "NFLX", "ADBE", "PEP", "CSCO", "TMUS", "INTC",
        "QCOM", "INTU", "TXN", "AMAT", "ISRG", "LRCX", "BKNG",
    ],
    "NYSE": [
        "JPM", "V", "WMT", "UNH", "MA", "PG", "JNJ", "HD", "BAC", "KO",
        "DIS", "MCD", "NKE", "GS", "IBM", "CVX", "XOM", "PFE", "ABT",
    ],
    "NSE": [
        "RELIANCE.NS", "TCS.NS", "INFY.NS", "HDFCBANK.NS", "ICICIBANK.NS",
        "HINDUNILVR.NS", "BHARTIARTL.NS", "ITC.NS", "KOTAKBANK.NS", "LT.NS",
        "SBIN.NS", "AXISBANK.NS", "WIPRO.NS", "HCLTECH.NS", "MARUTI.NS",
    ],
    "CRYPTO": [
        "BTC-USD", "ETH-USD", "SOL-USD", "BNB-USD", "XRP-USD",
        "ADA-USD", "DOGE-USD", "DOT-USD", "AVAX-USD", "MATIC-USD",
    ],
}


import httpx

# Global cache for FX rates (lazy loaded)
_FX_RATES: dict[str, float] = {}

async def _fetch_fx_rates() -> dict[str, float]:
    global _FX_RATES
    if _FX_RATES:
        return _FX_RATES
    try:
        async with httpx.AsyncClient() as client:
            resp = await client.get("https://api.frankfurter.dev/v1/latest?base=USD", timeout=5.0)
            if resp.status_code == 200:
                data = resp.json()
                _FX_RATES = data.get("rates", {})
                _FX_RATES["USD"] = 1.0
    except Exception as e:
        logger.warning(f"FX fetch failed: {e}")
    return _FX_RATES

def _sync_fetch_screener_data(symbol: str, rates: dict[str, float]) -> dict | None:
    """Fetch screener data for one ticker — synchronous."""
    try:
        ticker = yf.Ticker(symbol)
        info = ticker.info
        price = info.get("currentPrice") or info.get("regularMarketPrice")
        if price is None:
            return None
        
        # Apply FX conversion to USD
        currency = info.get("currency", "USD").upper()
        rate = rates.get(currency, 1.0)
        
        # Convert to USD by dividing by the exchange rate (if base=USD)
        usd_price = round(price / rate, 2)
        
        market_cap = info.get("marketCap")
        usd_market_cap = round(market_cap / rate) if market_cap else None

        prev = info.get("previousClose") or info.get("regularMarketPreviousClose", 0)
        high_52 = info.get("fiftyTwoWeekHigh")
        low_52 = info.get("fiftyTwoWeekLow")
        change_52 = None
        if high_52 and low_52 and low_52 > 0:
            change_52 = round(((price - low_52) / low_52) * 100, 2)

        return {
            "symbol": info.get("symbol", symbol),
            "name": info.get("longName") or info.get("shortName", symbol),
            "price": usd_price,
            "market_cap": usd_market_cap,
            "pe_ratio": info.get("trailingPE"),
            "revenue_growth": info.get("revenueGrowth"),
            "net_margin": info.get("profitMargins"),
            "dividend_yield": info.get("dividendYield"),
            "analyst_rating": info.get("recommendationKey"),
            "change_52w_pct": change_52,
            "sector": info.get("sector"),
            "exchange": info.get("exchange", ""),
        }
    except Exception:
        return None


def _apply_filters(data: dict, f: ScreenerFilter) -> bool:
    """Check if a ticker passes all filter criteria."""
    # Exchange filter
    if f.exchange:
        ex = data.get("exchange", "").upper()
        if not any(e.upper() in ex for e in f.exchange):
            return False

    # Market cap range
    cap = data.get("market_cap")
    if f.market_cap_min and (cap is None or cap < f.market_cap_min):
        return False
    if f.market_cap_max and (cap is None or cap > f.market_cap_max):
        return False

    # P/E range
    pe = data.get("pe_ratio")
    if f.pe_ratio_min and (pe is None or pe < f.pe_ratio_min):
        return False
    if f.pe_ratio_max and (pe is None or pe > f.pe_ratio_max):
        return False

    # Dividend yield minimum
    if f.dividend_yield_min:
        dy = data.get("dividend_yield")
        if dy is None or dy < f.dividend_yield_min:
            return False

    # Revenue growth minimum
    if f.revenue_growth_min:
        rg = data.get("revenue_growth")
        if rg is None or rg < f.revenue_growth_min:
            return False

    # Analyst rating filter
    if f.analyst_rating:
        ar = data.get("analyst_rating", "")
        if ar not in f.analyst_rating:
            return False

    # Sector filter
    if f.sector:
        s = data.get("sector", "")
        if s not in f.sector:
            return False

    return True


async def run_screener(f: ScreenerFilter) -> list[ScreenerResult]:
    """Run the screener with given filters. Fetches data in parallel."""
    # Build ticker universe based on exchange filter
    symbols: list[str] = []
    if f.exchange:
        for ex in f.exchange:
            symbols.extend(SCREENER_UNIVERSE.get(ex.upper(), []))
    else:
        for syms in SCREENER_UNIVERSE.values():
            symbols.extend(syms)

    # Don't fetch duplicates
    symbols = list(dict.fromkeys(symbols))

    # Fetch FX rates once for to standardize currencies
    rates = await _fetch_fx_rates()

    # Parallel fetch (batches of 10)
    all_data: list[dict] = []
    for i in range(0, len(symbols), 10):
        batch = symbols[i : i + 10]
        tasks = [asyncio.to_thread(_sync_fetch_screener_data, sym, rates) for sym in batch]
        results = await asyncio.gather(*tasks, return_exceptions=True)
        for result in results:
            if isinstance(result, dict) and result:
                all_data.append(result)

    # Apply filters
    filtered = [d for d in all_data if _apply_filters(d, f)]

    # Sort
    sort_key = f.sort_by
    reverse = f.sort_order == "desc"
    filtered.sort(key=lambda d: d.get(sort_key) or 0, reverse=reverse)

    # Limit and convert
    return [
        ScreenerResult(
            symbol=d["symbol"],
            name=d["name"],
            price=d.get("price"),
            market_cap=d.get("market_cap"),
            pe_ratio=d.get("pe_ratio"),
            revenue_growth=d.get("revenue_growth"),
            net_margin=d.get("net_margin"),
            dividend_yield=d.get("dividend_yield"),
            analyst_rating=d.get("analyst_rating"),
            change_52w_pct=d.get("change_52w_pct"),
        )
        for d in filtered[: f.limit]
    ]
