/**
 * TypeScript types matching backend Pydantic schemas exactly.
 */

export interface QuoteBlock {
  price: number;
  open: number;
  high: number;
  low: number;
  prev_close: number;
  change: number;
  change_pct: number;
  volume: number;
  avg_volume: number | null;
  market_cap: number | null;
  market_state: "PRE" | "REGULAR" | "POST" | "CLOSED";
  timestamp: string;
}

export interface FinancialDataPoint {
  label: string;
  value: number;
}

export interface SeasonalityDataPoint {
  month: string;
  avg_return: number;
}

export interface DrawdownDataPoint {
  timestamp: string;
  value: number;
}

export interface FundamentalsBlock {
  pe_ratio: number | null;
  forward_pe: number | null;
  peg_ratio: number | null;
  pb_ratio: number | null;
  ps_ratio: number | null;
  ev_ebitda: number | null;
  eps_ttm: number | null;
  eps_forward: number | null;
  revenue_ttm: number | null;
  revenue_growth_yoy: number | null;
  gross_margin: number | null;
  operating_margin: number | null;
  net_margin: number | null;
  roe: number | null;
  roa: number | null;
  debt_to_equity: number | null;
  current_ratio: number | null;
  dividend_yield: number | null;
  dividend_rate: number | null;
  payout_ratio: number | null;
  beta: number | null;
  high_52w: number | null;
  low_52w: number | null;
  shares_outstanding: number | null;
  float_shares: number | null;
  analyst_rating: string | null;
  analyst_count: number | null;
  target_price_mean: number | null;
  target_price_high: number | null;
  target_price_low: number | null;
  next_earnings_date: string | null;
  sector: string | null;
  industry: string | null;
  employees: number | null;
  description: string | null;
  website: string | null;
  country: string | null;
  annual_revenue: FinancialDataPoint[] | null;
  annual_net_income: FinancialDataPoint[] | null;
}

export interface Candle {
  timestamp: string;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export interface Indicators {
  rsi: (number | null)[];
  macd_line: (number | null)[];
  macd_signal: (number | null)[];
  macd_hist: (number | null)[];
  bb_upper: (number | null)[];
  bb_mid: (number | null)[];
  bb_lower: (number | null)[];
  ema_50: (number | null)[];
  ema_200: (number | null)[];
  vwap: (number | null)[] | null;
}

export interface OHLCVBlock {
  range: string;
  interval: string;
  candles: Candle[];
  indicators: Indicators;
  seasonality: SeasonalityDataPoint[] | null;
  drawdown_series: DrawdownDataPoint[] | null;
}

export interface NewsItem {
  headline: string;
  url: string | null;
  source: string | null;
  published_at: string | null;
  sentiment: "bullish" | "neutral" | "bearish" | null;
  sentiment_score: number | null;
}

export interface PeerItem {
  symbol: string;
  name: string;
  price: number | null;
  market_cap: number | null;
  pe_ratio: number | null;
  forward_pe: number | null;
  revenue_growth: number | null;
  net_margin: number | null;
  analyst_rating: string | null;
}

export interface AnalystReportBlock {
  summary: string;
  price_action: string;
  bull_case: string[];
  bear_case: string[];
  key_risks: string[];
  investment_thesis: string;
  valuation_commentary: string;
  catalysts: string[];
  outlook_rating: "Strong Buy" | "Buy" | "Neutral" | "Sell" | "Strong Sell";
  outlook_rationale: string;
  generated_at: string;
  model: string;
}

export interface MetaBlock {
  cache_hit: boolean;
  data_source: string;
  fetched_at: string;
}

export interface TickerResponse {
  symbol: string;
  name: string;
  asset_class: string;
  exchange: string;
  currency: string;
  quote: QuoteBlock;
  fundamentals: FundamentalsBlock | null;
  ohlcv: OHLCVBlock;
  news: NewsItem[];
  peers: PeerItem[] | null;
  analyst_report: AnalystReportBlock | null;
  meta: MetaBlock;
}

export interface UserSettings {
  theme: "system" | "light" | "dark";
  default_exchange: string;
  default_time_range: string;
  default_indicators: string[];
  watchlist_view: "table" | "cards";
  currency_display: "local" | "usd";
  default_report_section: string;
}

export interface SearchResult {
  symbol: string;
  name: string;
  exchange: string | null;
  asset_class: string | null;
}

export interface ScreenerFilter {
  asset_class: string[];
  exchange: string[];
  sector: string[];
  market_cap_min: number | null;
  market_cap_max: number | null;
  pe_ratio_min: number | null;
  pe_ratio_max: number | null;
  dividend_yield_min: number | null;
  revenue_growth_min: number | null;
  analyst_rating: string[];
  sort_by: string;
  sort_order: "asc" | "desc";
  limit: number;
}

export interface ScreenerResult {
  symbol: string;
  name: string;
  price: number | null;
  market_cap: number | null;
  pe_ratio: number | null;
  revenue_growth: number | null;
  net_margin: number | null;
  dividend_yield: number | null;
  analyst_rating: string | null;
  change_52w_pct: number | null;
}

export interface WatchlistQuote {
  symbol: string;
  name: string | null;
  price: number | null;
  change: number | null;
  change_pct: number | null;
  market_cap: number | null;
}

export interface MarketIndexItem {
  symbol: string;
  name: string;
  price: number | null;
  change: number | null;
  change_pct: number | null;
  sparkline: number[] | null;
}

export interface MarketOverview {
  indices: MarketIndexItem[];
  commodities: MarketIndexItem[];
  crypto: MarketIndexItem[];
  top_gainers: MarketIndexItem[];
  top_losers: MarketIndexItem[];
}

export interface HealthResponse {
  status: string;
  db_connected: boolean;
  redis_connected: boolean;
  timestamp: string;
}

export type TimeRange = "1d" | "1wk" | "1mo" | "3mo" | "6mo" | "1y" | "5y" | "max";

// ---------------------------------------------------------------------------
// Server-side User / Settings (from /api/v1/settings)
// ---------------------------------------------------------------------------
export interface UserSchema {
  id: string;
  theme: string;
  default_exchange: string;
  default_time_range: string;
  default_indicators: string[];
  watchlist_view: string;
  currency_display: string;
  default_report_section: string;
  created_at: string;
}

// ---------------------------------------------------------------------------
// Server-side Watchlists (from /api/v1/watchlists)
// ---------------------------------------------------------------------------
export interface WatchlistServerItem {
  id: number;
  watchlist_id: number;
  symbol: string;
  sort_order: number;
  created_at: string;
}

export interface WatchlistServer {
  id: number;
  user_id: string;
  name: string;
  is_default: boolean;
  created_at: string;
  updated_at: string;
  items: WatchlistServerItem[];
}

// ---------------------------------------------------------------------------
// Portfolio (from /api/v1/portfolio)
// ---------------------------------------------------------------------------
export interface PortfolioSnapshot {
  id: number;
  user_id: string;
  symbol: string;
  quantity: number;
  average_cost: number;
  snapshot_date: string; // YYYY-MM-DD
  created_at: string;
}

export interface PortfolioSnapshotCreate {
  symbol: string;
  quantity: number;
  average_cost: number;
  snapshot_date: string; // YYYY-MM-DD
}

// ---------------------------------------------------------------------------
// Price Alerts (from /api/v1/alerts)
// ---------------------------------------------------------------------------
export interface PriceAlert {
  id: number;
  user_id: string;
  symbol: string;
  condition: "above" | "below";
  target_price: number;
  is_triggered: boolean;
  created_at: string;
  triggered_at: string | null;
}

export interface PriceAlertCreate {
  symbol: string;
  condition: "above" | "below";
  target_price: number;
}

