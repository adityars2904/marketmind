"use client";

/**
 * Home page — market overview with search, indices, commodities, crypto, and top equity selections.
 */
import { useEffect, useState } from "react";
import Link from "next/link";
import ErrorBoundary from "@/components/common/ErrorBoundary";
import SearchBar from "@/components/common/SearchBar";
import IndexTile from "@/components/market/IndexTile";
import CommodityStrip from "@/components/market/CommodityStrip";
import { fetchMarketOverview, fetchScreener } from "@/lib/api";
import { formatCurrency, formatPercent } from "@/lib/formatters";
import type { MarketOverview, ScreenerResult } from "@/lib/types";

function StockGrid({ title, items }: { title: string; items: ScreenerResult[] }) {
  if (!items.length) return null;
  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-sm font-semibold text-[var(--muted)] uppercase tracking-wider">
          {title}
        </h2>
        <Link href="/screener" className="text-xs text-[var(--accent)] hover:underline">
          Open Screener &rarr;
        </Link>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {items.map((item) => (
          <Link
            key={item.symbol}
            href={`/ticker/${item.symbol}`}
            className="block p-4 border border-[var(--border)] rounded-xl bg-[var(--surface-alt)] hover:border-[var(--accent)] hover:shadow-sm transition-all group"
          >
            <div className="flex justify-between items-start mb-2">
              <div>
                <h3 className="font-bold text-base group-hover:text-[var(--accent)] transition-colors">
                  {item.symbol}
                </h3>
                <p className="text-xs text-[var(--muted)] line-clamp-1" title={item.name}>{item.name}</p>
              </div>
              <div className="text-right">
                <div className="font-semibold text-sm">{formatCurrency(item.price, "USD")}</div>
                <div
                  className={`text-xs font-medium ${
                    item.change_52w_pct && item.change_52w_pct >= 0 ? "text-emerald-500" : "text-red-500"
                  }`}
                >
                  {formatPercent(item.change_52w_pct)} (1Y)
                </div>
              </div>
            </div>
            {item.market_cap ? (
              <div className="text-xs text-[var(--muted)] mt-3">
                Mkt Cap: {formatCurrency(item.market_cap, "USD", true)}
              </div>
            ) : null}
          </Link>
        ))}
      </div>
    </div>
  );
}

export default function HomePage() {
  const [data, setData] = useState<MarketOverview | null>(null);
  const [nasdaq, setNasdaq] = useState<ScreenerResult[]>([]);
  const [nse, setNse] = useState<ScreenerResult[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      fetchMarketOverview(),
      fetchScreener({ exchange: ["NASDAQ"], asset_class: [], sector: [], analyst_rating: [], market_cap_min: null, market_cap_max: null, pe_ratio_min: null, pe_ratio_max: null, dividend_yield_min: null, revenue_growth_min: null, limit: 8, sort_by: "market_cap", sort_order: "desc" }).catch(() => []),
      fetchScreener({ exchange: ["NSE"], asset_class: [], sector: [], analyst_rating: [], market_cap_min: null, market_cap_max: null, pe_ratio_min: null, pe_ratio_max: null, dividend_yield_min: null, revenue_growth_min: null, limit: 8, sort_by: "market_cap", sort_order: "desc" }).catch(() => []),
    ])
      .then(([overview, nasdaqData, nseData]) => {
        setData(overview);
        setNasdaq(nasdaqData.slice(0, 8)); // Top 8 by Market Cap
        setNse(nseData.slice(0, 8));
      })
      .catch((err) => console.error("Home page load failed:", err))
      .finally(() => setLoading(false));
  }, []);

  return (
    <ErrorBoundary>
      <div className="max-w-7xl mx-auto px-4 py-8 space-y-10">
        {/* Hero */}
        <div className="text-center space-y-4">
          <h1 className="text-4xl md:text-5xl font-bold tracking-tight">
            <span className="bg-gradient-to-r from-blue-500 to-emerald-500 bg-clip-text text-transparent">
              MarketMind
            </span>
          </h1>
          <p className="text-[var(--muted)] text-lg max-w-xl mx-auto">
            AI-powered financial intelligence. Charts, fundamentals, news, and analysis — all in one place.
          </p>
          <div className="flex justify-center pt-2">
            <div className="w-full max-w-lg">
              <SearchBar />
            </div>
          </div>
        </div>

        {loading ? (
          <div className="space-y-6 animate-pulse mt-8">
            <div className="h-4 bg-[var(--surface-alt)] rounded w-32 mb-4" />
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
                <div key={i} className="h-24 bg-[var(--surface-alt)] rounded-xl" />
              ))}
            </div>
          </div>
        ) : data ? (
          <div className="space-y-10">
            {/* Global Indices */}
            <div>
              <h2 className="text-sm font-semibold text-[var(--muted)] uppercase tracking-wider mb-4">
                Global Indices
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {data.indices.map((item) => (
                  <IndexTile key={item.symbol} item={item} />
                ))}
              </div>
            </div>

            {/* Sub-exchanges dynamically populated via Screener */}
            <StockGrid title="Top US Equities (NASDAQ)" items={nasdaq} />
            <StockGrid title="Top Indian Equities (NSE)" items={nse} />

            {/* Commodities & Crypto strips */}
            <CommodityStrip items={data.crypto} title="Cryptocurrencies" />
            <CommodityStrip items={data.commodities} title="Commodities" />
          </div>
        ) : (
          <div className="text-center py-12 text-[var(--muted)]">
            Failed to load market data. Please make sure the backend is running.
          </div>
        )}
      </div>
    </ErrorBoundary>
  );
}
