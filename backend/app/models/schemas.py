"""Pydantic response schemas — all request/response models strictly typed."""

from __future__ import annotations

from datetime import date, datetime
from typing import Optional

from pydantic import BaseModel, Field


# ---------------------------------------------------------------------------
# Sub-blocks
# ---------------------------------------------------------------------------
class QuoteBlock(BaseModel):
    price: float
    open: float
    high: float
    low: float
    prev_close: float
    change: float
    change_pct: float
    volume: int
    avg_volume: Optional[int] = None
    market_cap: Optional[float] = None
    market_state: str  # PRE | REGULAR | POST | CLOSED
    timestamp: str  # ISO8601

class FinancialDataPoint(BaseModel):
    label: str
    value: float

class SeasonalityDataPoint(BaseModel):
    month: str
    avg_return: float

class DrawdownDataPoint(BaseModel):
    timestamp: str
    value: float


class FundamentalsBlock(BaseModel):
    pe_ratio: Optional[float] = None
    forward_pe: Optional[float] = None
    peg_ratio: Optional[float] = None
    pb_ratio: Optional[float] = None
    ps_ratio: Optional[float] = None
    ev_ebitda: Optional[float] = None
    eps_ttm: Optional[float] = None
    eps_forward: Optional[float] = None
    revenue_ttm: Optional[float] = None
    revenue_growth_yoy: Optional[float] = None
    gross_margin: Optional[float] = None
    operating_margin: Optional[float] = None
    net_margin: Optional[float] = None
    roe: Optional[float] = None
    roa: Optional[float] = None
    debt_to_equity: Optional[float] = None
    current_ratio: Optional[float] = None
    dividend_yield: Optional[float] = None
    dividend_rate: Optional[float] = None
    payout_ratio: Optional[float] = None
    beta: Optional[float] = None
    high_52w: Optional[float] = None
    low_52w: Optional[float] = None
    shares_outstanding: Optional[float] = None
    float_shares: Optional[float] = None
    analyst_rating: Optional[str] = None
    analyst_count: Optional[int] = None
    target_price_mean: Optional[float] = None
    target_price_high: Optional[float] = None
    target_price_low: Optional[float] = None
    next_earnings_date: Optional[str] = None  # ISO8601 date
    sector: Optional[str] = None
    industry: Optional[str] = None
    employees: Optional[int] = None
    description: Optional[str] = None  # max 500 chars
    website: Optional[str] = None
    country: Optional[str] = None
    annual_revenue: Optional[list[FinancialDataPoint]] = None
    annual_net_income: Optional[list[FinancialDataPoint]] = None


class Candle(BaseModel):
    timestamp: str  # ISO8601
    open: float
    high: float
    low: float
    close: float
    volume: int


class Indicators(BaseModel):
    rsi: list[Optional[float]] = []
    macd_line: list[Optional[float]] = []
    macd_signal: list[Optional[float]] = []
    macd_hist: list[Optional[float]] = []
    bb_upper: list[Optional[float]] = []
    bb_mid: list[Optional[float]] = []
    bb_lower: list[Optional[float]] = []
    ema_50: list[Optional[float]] = []
    ema_200: list[Optional[float]] = []
    vwap: Optional[list[Optional[float]]] = None  # intraday only


class OHLCVBlock(BaseModel):
    range: str
    interval: str
    candles: list[Candle]
    indicators: Indicators
    seasonality: Optional[list[SeasonalityDataPoint]] = None
    drawdown_series: Optional[list[DrawdownDataPoint]] = None


class NewsItem(BaseModel):
    headline: str
    url: Optional[str] = None
    source: Optional[str] = None
    published_at: Optional[str] = None
    sentiment: Optional[str] = None  # bullish | neutral | bearish
    sentiment_score: Optional[float] = None


class PeerItem(BaseModel):
    symbol: str
    name: str
    price: Optional[float] = None
    market_cap: Optional[float] = None
    pe_ratio: Optional[float] = None
    forward_pe: Optional[float] = None
    revenue_growth: Optional[float] = None
    net_margin: Optional[float] = None
    analyst_rating: Optional[str] = None


class AnalystReportBlock(BaseModel):
    summary: str
    price_action: str
    bull_case: list[str]  # exactly 3 items
    bear_case: list[str]  # exactly 3 items
    key_risks: list[str]  # 2-3 items
    investment_thesis: str
    valuation_commentary: str
    catalysts: list[str]
    outlook_rating: str  # Strong Buy | Buy | Neutral | Sell | Strong Sell
    outlook_rationale: str
    generated_at: str  # ISO8601
    model: str


class MetaBlock(BaseModel):
    cache_hit: bool
    data_source: str
    fetched_at: str  # ISO8601


# ---------------------------------------------------------------------------
# Primary response
# ---------------------------------------------------------------------------
class TickerResponse(BaseModel):
    symbol: str
    name: str
    asset_class: str  # equity | etf | index | crypto | commodity | fx | fund
    exchange: str
    currency: str
    quote: QuoteBlock
    fundamentals: Optional[FundamentalsBlock] = None
    ohlcv: OHLCVBlock
    news: list[NewsItem]
    peers: Optional[list[PeerItem]] = None
    analyst_report: Optional[AnalystReportBlock] = None
    meta: MetaBlock


# ---------------------------------------------------------------------------
# Settings
# ---------------------------------------------------------------------------
class UserSettings(BaseModel):
    theme: str = "system"  # system | light | dark
    default_exchange: str = "GLOBAL"  # GLOBAL | NSE | BSE | NASDAQ | NYSE | CRYPTO
    default_time_range: str = "1y"  # 1d | 1wk | 1mo | 3mo | 6mo | 1y | 5y
    default_indicators: list[str] = Field(default_factory=list)
    watchlist_view: str = "table"  # table | cards
    currency_display: str = "local"  # local | usd
    default_report_section: str = "thesis"  # thesis | valuation | risks | catalysts


class UserSettingsUpdate(BaseModel):
    """All fields optional for PATCH."""
    theme: Optional[str] = None
    default_exchange: Optional[str] = None
    default_time_range: Optional[str] = None
    default_indicators: Optional[list[str]] = None
    watchlist_view: Optional[str] = None
    currency_display: Optional[str] = None
    default_report_section: Optional[str] = None


# ---------------------------------------------------------------------------
# Search
# ---------------------------------------------------------------------------
class SearchResult(BaseModel):
    symbol: str
    name: str
    exchange: Optional[str] = None
    asset_class: Optional[str] = None


# ---------------------------------------------------------------------------
# Screener
# ---------------------------------------------------------------------------
class ScreenerFilter(BaseModel):
    asset_class: list[str] = Field(default_factory=lambda: ["equity"])
    exchange: list[str] = Field(default_factory=list)
    sector: list[str] = Field(default_factory=list)
    market_cap_min: Optional[float] = None
    market_cap_max: Optional[float] = None
    pe_ratio_min: Optional[float] = None
    pe_ratio_max: Optional[float] = None
    dividend_yield_min: Optional[float] = None
    revenue_growth_min: Optional[float] = None
    analyst_rating: list[str] = Field(default_factory=list)
    sort_by: str = "market_cap"
    sort_order: str = "desc"  # asc | desc
    limit: int = Field(default=50, le=100)


class ScreenerResult(BaseModel):
    symbol: str
    name: str
    price: Optional[float] = None
    market_cap: Optional[float] = None
    pe_ratio: Optional[float] = None
    revenue_growth: Optional[float] = None
    net_margin: Optional[float] = None
    dividend_yield: Optional[float] = None
    analyst_rating: Optional[str] = None
    change_52w_pct: Optional[float] = None


# ---------------------------------------------------------------------------
# Watchlist
# ---------------------------------------------------------------------------
class WatchlistQuote(BaseModel):
    symbol: str
    name: Optional[str] = None
    price: Optional[float] = None
    change: Optional[float] = None
    change_pct: Optional[float] = None
    market_cap: Optional[float] = None


# ---------------------------------------------------------------------------
# Market Overview
# ---------------------------------------------------------------------------
class MarketIndexItem(BaseModel):
    symbol: str
    name: str
    price: Optional[float] = None
    change: Optional[float] = None
    change_pct: Optional[float] = None
    sparkline: Optional[list[float]] = None


class MarketOverview(BaseModel):
    indices: list[MarketIndexItem]
    commodities: list[MarketIndexItem]
    crypto: list[MarketIndexItem]
    top_gainers: list[MarketIndexItem]
    top_losers: list[MarketIndexItem]


# ---------------------------------------------------------------------------
# Health
# ---------------------------------------------------------------------------
class HealthResponse(BaseModel):
    status: str
    db_connected: bool
    redis_connected: bool
    timestamp: str  # ISO8601


# ---------------------------------------------------------------------------
# Database Domain Schemas (Users, Watchlists, Portfolio, Alerts)
# ---------------------------------------------------------------------------

class UserSchema(BaseModel):
    id: str
    theme: str
    default_exchange: str
    default_time_range: str
    default_indicators: list[str]
    watchlist_view: str
    currency_display: str
    default_report_section: str
    created_at: datetime
    
    class Config:
        from_attributes = True

class WatchlistItemSchema(BaseModel):
    id: int
    watchlist_id: int
    symbol: str
    sort_order: int
    created_at: datetime
    
    class Config:
        from_attributes = True

class WatchlistSchema(BaseModel):
    id: int
    user_id: str
    name: str
    is_default: bool
    created_at: datetime
    updated_at: datetime
    items: list[WatchlistItemSchema] = Field(default_factory=list)
    
    class Config:
        from_attributes = True

class WatchlistCreate(BaseModel):
    name: str
    is_default: Optional[bool] = False

class WatchlistUpdate(BaseModel):
    name: Optional[str] = None
    is_default: Optional[bool] = None

class WatchlistItemCreate(BaseModel):
    symbol: str
    sort_order: Optional[int] = 0

class PortfolioSnapshotSchema(BaseModel):
    id: int
    user_id: str
    symbol: str
    quantity: float
    average_cost: float
    snapshot_date: date  # DB column is Date, not DateTime
    created_at: datetime
    
    class Config:
        from_attributes = True

class PortfolioSnapshotCreate(BaseModel):
    symbol: str
    quantity: float
    average_cost: float
    snapshot_date: str # ISO8601 YYYY-MM-DD

class PriceAlertSchema(BaseModel):
    id: int
    user_id: str
    symbol: str
    condition: str # "above" | "below"
    target_price: float
    is_triggered: bool
    created_at: datetime
    triggered_at: Optional[datetime] = None
    
    class Config:
        from_attributes = True

class PriceAlertCreate(BaseModel):
    symbol: str
    condition: str
    target_price: float
