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
  UserSchema,
  HealthResponse,
  TimeRange,
  PeerItem,
  FundamentalsBlock,
  WatchlistServer,
  PortfolioSnapshot,
  PortfolioSnapshotCreate,
  PriceAlert,
  PriceAlertCreate,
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
  // 204 No Content has no body
  if (res.status === 204) return undefined as unknown as T;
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

// --- Watchlist (bulk quote for display) ---
export function fetchWatchlistBulk(symbols: string[]): Promise<WatchlistQuote[]> {
  return apiFetch<WatchlistQuote[]>(`/watchlist/bulk?symbols=${symbols.join(",")}`);
}

// --- Market Overview ---
export function fetchMarketOverview(): Promise<MarketOverview> {
  return apiFetch<MarketOverview>("/market/overview");
}

// --- Settings (server-side, user-scoped) ---
export function fetchSettings(userId: string): Promise<UserSchema> {
  return apiFetch<UserSchema>(`/settings?user_id=${encodeURIComponent(userId)}`);
}

export function patchSettings(userId: string, updates: Partial<UserSettings>): Promise<UserSchema> {
  return apiFetch<UserSchema>(`/settings?user_id=${encodeURIComponent(userId)}`, {
    method: "PATCH",
    body: JSON.stringify(updates),
  });
}

// --- Server-side Watchlists ---
export function fetchWatchlistsServer(userId: string): Promise<WatchlistServer[]> {
  return apiFetch<WatchlistServer[]>(`/watchlists/?user_id=${encodeURIComponent(userId)}`);
}

export function createWatchlist(userId: string, name: string, isDefault = false): Promise<WatchlistServer> {
  return apiFetch<WatchlistServer>(`/watchlists/?user_id=${encodeURIComponent(userId)}`, {
    method: "POST",
    body: JSON.stringify({ name, is_default: isDefault }),
  });
}

export function deleteWatchlist(userId: string, watchlistId: number): Promise<void> {
  return apiFetch<void>(`/watchlists/${watchlistId}?user_id=${encodeURIComponent(userId)}`, {
    method: "DELETE",
  });
}

export function addWatchlistItem(userId: string, watchlistId: number, symbol: string, sortOrder = 0): Promise<WatchlistServer> {
  return apiFetch<WatchlistServer>(
    `/watchlists/${watchlistId}/items?user_id=${encodeURIComponent(userId)}`,
    {
      method: "POST",
      body: JSON.stringify({ symbol, sort_order: sortOrder }),
    }
  );
}

export function removeWatchlistItem(userId: string, watchlistId: number, itemId: number): Promise<void> {
  return apiFetch<void>(
    `/watchlists/${watchlistId}/items/${itemId}?user_id=${encodeURIComponent(userId)}`,
    { method: "DELETE" }
  );
}

// --- Portfolio ---
export function fetchPortfolio(userId: string): Promise<PortfolioSnapshot[]> {
  return apiFetch<PortfolioSnapshot[]>(`/portfolio/?user_id=${encodeURIComponent(userId)}`);
}

export function createPortfolioSnapshot(userId: string, data: PortfolioSnapshotCreate): Promise<PortfolioSnapshot> {
  return apiFetch<PortfolioSnapshot>(`/portfolio/?user_id=${encodeURIComponent(userId)}`, {
    method: "POST",
    body: JSON.stringify(data),
  });
}

// --- Price Alerts ---
export function fetchAlerts(userId: string): Promise<PriceAlert[]> {
  return apiFetch<PriceAlert[]>(`/alerts/?user_id=${encodeURIComponent(userId)}`);
}

export function createAlert(userId: string, data: PriceAlertCreate): Promise<PriceAlert> {
  return apiFetch<PriceAlert>(`/alerts/?user_id=${encodeURIComponent(userId)}`, {
    method: "POST",
    body: JSON.stringify(data),
  });
}

// --- Health ---
export function fetchHealth(): Promise<HealthResponse> {
  return apiFetch<HealthResponse>("/health");
}
