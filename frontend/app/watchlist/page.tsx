"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import ErrorBoundary from "@/components/common/ErrorBoundary";
import { useWatchlist } from "@/store/watchlistStore";
import { fetchWatchlistBulk } from "@/lib/api";
import { formatCurrency, formatPercent } from "@/lib/formatters";
import type { WatchlistQuote } from "@/lib/types";
import { useSettings } from "@/store/settingsStore";

export default function WatchlistPage() {
  const { symbols } = useWatchlist();
  const { watchlist_view } = useSettings();
  const [quotes, setQuotes] = useState<WatchlistQuote[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (symbols.length === 0) {
      setQuotes([]);
      setLoading(false);
      return;
    }

    const fetchQuotes = async () => {
      try {
        const data = await fetchWatchlistBulk(symbols);
        setQuotes(data);
      } catch (err) {
        console.error("Failed to fetch watchlist:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchQuotes();
    // SWR-like polling every 30s
    const interval = setInterval(fetchQuotes, 30000);
    return () => clearInterval(interval);
  }, [symbols]);

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-6">
        <h1 className="text-2xl font-bold mb-6">Watchlist</h1>
        <div className="animate-pulse space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-16 bg-[var(--surface-alt)] rounded-xl" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <ErrorBoundary>
      <div className="max-w-7xl mx-auto px-4 py-6">
        <h1 className="text-2xl font-bold mb-6">
          Watchlist <span className="text-[var(--muted)] text-lg font-normal">({symbols.length})</span>
        </h1>

        {symbols.length === 0 ? (
          <div className="text-center py-16">
            <p className="text-[var(--muted)] text-sm mb-4">Your watchlist is empty</p>
            <Link href="/" className="text-[var(--accent)] hover:underline text-sm">
              Browse markets →
            </Link>
          </div>
        ) : watchlist_view === "cards" ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {quotes.map((q) => (
              <Link
                key={q.symbol}
                href={`/ticker/${q.symbol}`}
                className="border border-[var(--border)] rounded-xl p-4 hover:bg-[var(--surface-alt)] transition-colors"
              >
                <div className="font-medium">{q.symbol}</div>
                <p className="text-xs text-[var(--muted)] truncate">{q.name}</p>
                <div className="mt-3 flex items-baseline justify-between">
                  <span className="text-lg font-semibold">{formatCurrency(q.price)}</span>
                  <span className={`text-sm font-medium ${(q.change_pct ?? 0) >= 0 ? "text-emerald-500" : "text-red-500"}`}>
                    {formatPercent(q.change_pct)}
                  </span>
                </div>
              </Link>
            ))}
          </div>
        ) : (
          <div className="border border-[var(--border)] rounded-xl overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[var(--border)] bg-[var(--surface-alt)]">
                  <th className="text-left px-4 py-3 font-medium text-[var(--muted)]">Symbol</th>
                  <th className="text-right px-4 py-3 font-medium text-[var(--muted)]">Price</th>
                  <th className="text-right px-4 py-3 font-medium text-[var(--muted)]">Change</th>
                  <th className="text-right px-4 py-3 font-medium text-[var(--muted)]">Change %</th>
                </tr>
              </thead>
              <tbody>
                {quotes.map((q) => (
                  <tr key={q.symbol} className="border-b border-[var(--border)] last:border-b-0 hover:bg-[var(--surface-alt)]">
                    <td className="px-4 py-3">
                      <Link href={`/ticker/${q.symbol}`} className="font-medium text-[var(--accent)] hover:underline">
                        {q.symbol}
                      </Link>
                      <p className="text-xs text-[var(--muted)]">{q.name}</p>
                    </td>
                    <td className="text-right px-4 py-3">{formatCurrency(q.price)}</td>
                    <td className={`text-right px-4 py-3 ${(q.change ?? 0) >= 0 ? "text-emerald-500" : "text-red-500"}`}>
                      {formatCurrency(q.change)}
                    </td>
                    <td className={`text-right px-4 py-3 ${(q.change_pct ?? 0) >= 0 ? "text-emerald-500" : "text-red-500"}`}>
                      {formatPercent(q.change_pct)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </ErrorBoundary>
  );
}
