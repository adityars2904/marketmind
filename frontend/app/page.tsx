"use client";

/**
 * Home page — market overview with search, indices, commodities, and crypto.
 */
import { useEffect, useState } from "react";
import ErrorBoundary from "@/components/common/ErrorBoundary";
import SearchBar from "@/components/common/SearchBar";
import IndexTile from "@/components/market/IndexTile";
import CommodityStrip from "@/components/market/CommodityStrip";
import { fetchMarketOverview } from "@/lib/api";
import type { MarketOverview } from "@/lib/types";

export default function HomePage() {
  const [data, setData] = useState<MarketOverview | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchMarketOverview()
      .then(setData)
      .catch((err) => console.error("Market overview failed:", err))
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
          <div className="flex justify-center">
            <SearchBar />
          </div>
        </div>

        {loading ? (
          <div className="space-y-6 animate-pulse">
            <div className="h-8 bg-[var(--surface-alt)] rounded w-32" />
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="h-24 bg-[var(--surface-alt)] rounded-xl" />
              ))}
            </div>
          </div>
        ) : data ? (
          <>
            {/* Market Indices */}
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

            {/* Commodities */}
            <CommodityStrip items={data.commodities} title="Commodities" />

            {/* Crypto */}
            <CommodityStrip items={data.crypto} title="Cryptocurrencies" />
          </>
        ) : (
          <div className="text-center py-12 text-[var(--muted)]">
            Failed to load market data. Please try again.
          </div>
        )}
      </div>
    </ErrorBoundary>
  );
}
