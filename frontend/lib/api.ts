/**
 * Typed fetch wrappers for all backend endpoints.
 */
import type {
  TickerResponse,
  SearchResult,
  ScreenerFilter,
  ScreenerResult,
  WatchlistQuote,
  MarketOverview,
  UserSettings,
  HealthResponse,
  TimeRange,
  PeerItem,
  FundamentalsBlock,
} from "./types";

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8000";

async function apiFetch<T>(path: string, options?: RequestInit): Promise<T> {
  const url = `${API_BASE}/api/v1${path}`;
  const res = await fetch(url, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(options?.headers || {}),
    },
  });
  if (!res.ok) {
    const errBody = await res.json().catch(() => ({ detail: res.statusText }));
    throw new Error(errBody.detail || `API error ${res.status}`);
  }
  return res.json();
}

// --- Ticker ---
export function fetchTicker(
  symbol: string,
  range: TimeRange = "1y",
  ai = true,
  refresh_report = false
): Promise<TickerResponse> {
  const params = new URLSearchParams({ range, ai: String(ai), refresh_report: String(refresh_report) });
  return apiFetch<TickerResponse>(`/ticker/${encodeURIComponent(symbol)}?${params}`);
}

// --- Search ---
export function fetchSearch(query: string): Promise<SearchResult[]> {
  return apiFetch<SearchResult[]>(`/search?q=${encodeURIComponent(query)}`);
}

// --- Fundamentals ---
export function fetchFundamentals(symbol: string): Promise<FundamentalsBlock> {
  return apiFetch<FundamentalsBlock>(`/fundamentals/${encodeURIComponent(symbol)}`);
}

// --- Peers ---
export function fetchPeers(symbol: string): Promise<PeerItem[]> {
  return apiFetch<PeerItem[]>(`/peers/${encodeURIComponent(symbol)}`);
}

// --- Screener ---
export function fetchScreener(filter: ScreenerFilter): Promise<ScreenerResult[]> {
  return apiFetch<ScreenerResult[]>("/screener", {
    method: "POST",
    body: JSON.stringify(filter),
  });
}

// --- Watchlist ---
export function fetchWatchlistBulk(symbols: string[]): Promise<WatchlistQuote[]> {
  return apiFetch<WatchlistQuote[]>(`/watchlist/bulk?symbols=${symbols.join(",")}`);
}

// --- Market Overview ---
export function fetchMarketOverview(): Promise<MarketOverview> {
  return apiFetch<MarketOverview>("/market/overview");
}

// --- Settings ---
export function fetchSettings(): Promise<UserSettings> {
  return apiFetch<UserSettings>("/settings");
}

export function patchSettings(updates: Partial<UserSettings>): Promise<UserSettings> {
  return apiFetch<UserSettings>("/settings", {
    method: "PATCH",
    body: JSON.stringify(updates),
  });
}

// --- Health ---
export function fetchHealth(): Promise<HealthResponse> {
  return apiFetch<HealthResponse>("/health");
}
