"use client";

/**
 * /compare — side-by-side ticker comparison page.
 */
import { useState, useCallback } from "react";
import ErrorBoundary from "@/components/common/ErrorBoundary";
import { fetchTicker } from "@/lib/api";
import { formatCurrency, formatPercent, formatRatio, formatLargeNumber } from "@/lib/formatters";
import type { TickerResponse } from "@/lib/types";

const MAX_TICKERS = 4;

export default function ComparePage() {
  const [symbolInput, setSymbolInput] = useState("");
  const [tickers, setTickers] = useState<TickerResponse[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const addTicker = useCallback(async () => {
    const sym = symbolInput.trim().toUpperCase();
    if (!sym) return;
    if (tickers.some((t) => t.symbol === sym)) {
      setError("Already added");
      return;
    }
    if (tickers.length >= MAX_TICKERS) {
      setError(`Max ${MAX_TICKERS} tickers`);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const data = await fetchTicker(sym, "1y", false);
      setTickers((prev) => [...prev, data]);
      setSymbolInput("");
    } catch {
      setError(`Could not find ${sym}`);
    } finally {
      setLoading(false);
    }
  }, [symbolInput, tickers]);

  const removeTicker = (sym: string) => {
    setTickers((prev) => prev.filter((t) => t.symbol !== sym));
  };

  return (
    <ErrorBoundary>
      <div className="max-w-7xl mx-auto px-4 py-6 space-y-6">
        <h1 className="text-2xl font-bold">Compare Tickers</h1>

        {/* Input row */}
        <div className="flex gap-3 items-center">
          <input
            type="text"
            value={symbolInput}
            onChange={(e) => setSymbolInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && addTicker()}
            placeholder="Enter symbol (e.g. AAPL)"
            className="flex-1 max-w-xs px-4 py-2.5 rounded-xl bg-[var(--surface-alt)] border border-[var(--border)] text-sm focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
          />
          <button
            onClick={addTicker}
            disabled={loading}
            className="px-5 py-2.5 rounded-xl bg-[var(--accent)] text-white text-sm font-medium hover:opacity-90 transition-opacity disabled:opacity-50"
          >
            {loading ? "Loading..." : "Add"}
          </button>
          {error && <span className="text-sm text-red-500">{error}</span>}
        </div>

        {/* Chips */}
        <div className="flex gap-2 flex-wrap">
          {tickers.map((t) => (
            <span
              key={t.symbol}
              className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-[var(--surface-alt)] border border-[var(--border)] text-sm"
            >
              {t.symbol}
              <button onClick={() => removeTicker(t.symbol)} className="text-[var(--muted)] hover:text-red-500">
                ×
              </button>
            </span>
          ))}
        </div>

        {/* Comparison table */}
        {tickers.length > 0 && (
          <div className="border border-[var(--border)] rounded-xl overflow-hidden overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[var(--border)] bg-[var(--surface-alt)]">
                  <th className="text-left px-4 py-3 font-medium text-[var(--muted)]">Metric</th>
                  {tickers.map((t) => (
                    <th key={t.symbol} className="text-right px-4 py-3 font-medium">
                      {t.symbol}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                <CompareRow label="Price" values={tickers.map((t) => formatCurrency(t.quote.price, t.currency))} />
                <CompareRow label="Change %" values={tickers.map((t) => formatPercent(t.quote.change_pct))} colorize />
                <CompareRow label="Market Cap" values={tickers.map((t) => formatLargeNumber(t.quote.market_cap))} />
                <CompareRow label="P/E Ratio" values={tickers.map((t) => formatRatio(t.fundamentals?.pe_ratio))} />
                <CompareRow label="Forward P/E" values={tickers.map((t) => formatRatio(t.fundamentals?.forward_pe))} />
                <CompareRow label="EPS (TTM)" values={tickers.map((t) => formatCurrency(t.fundamentals?.eps_ttm, t.currency))} />
                <CompareRow label="Revenue (TTM)" values={tickers.map((t) => formatLargeNumber(t.fundamentals?.revenue_ttm))} />
                <CompareRow label="Gross Margin" values={tickers.map((t) => t.fundamentals?.gross_margin != null ? formatPercent(t.fundamentals.gross_margin * 100) : "\u2014")} />
                <CompareRow label="Net Margin" values={tickers.map((t) => t.fundamentals?.net_margin != null ? formatPercent(t.fundamentals.net_margin * 100) : "\u2014")} />
                <CompareRow label="ROE" values={tickers.map((t) => t.fundamentals?.roe != null ? formatPercent(t.fundamentals.roe * 100) : "\u2014")} />
                <CompareRow label="Debt/Equity" values={tickers.map((t) => formatRatio(t.fundamentals?.debt_to_equity))} />
                <CompareRow label="Div Yield" values={tickers.map((t) => t.fundamentals?.dividend_yield != null ? formatPercent(t.fundamentals.dividend_yield * 100) : "\u2014")} />
                <CompareRow label="Beta" values={tickers.map((t) => formatRatio(t.fundamentals?.beta))} />
                <CompareRow label="52W High" values={tickers.map((t) => formatCurrency(t.fundamentals?.high_52w, t.currency))} />
                <CompareRow label="52W Low" values={tickers.map((t) => formatCurrency(t.fundamentals?.low_52w, t.currency))} />
                <CompareRow label="Analyst Rating" values={tickers.map((t) => t.fundamentals?.analyst_rating?.replace(/_/g, " ").toUpperCase() || "\u2014")} />
                <CompareRow label="Sector" values={tickers.map((t) => t.fundamentals?.sector || "\u2014")} />
              </tbody>
            </table>
          </div>
        )}

        {tickers.length === 0 && (
          <div className="text-center py-16 text-[var(--muted)] text-sm">
            Add up to {MAX_TICKERS} tickers above to compare them side by side.
          </div>
        )}
      </div>
    </ErrorBoundary>
  );
}

function CompareRow({ label, values, colorize = false }: { label: string; values: string[]; colorize?: boolean }) {
  return (
    <tr className="border-b border-[var(--border)] last:border-b-0 hover:bg-[var(--surface-alt)] transition-colors">
      <td className="px-4 py-2.5 text-[var(--muted)] font-medium">{label}</td>
      {values.map((v, i) => (
        <td
          key={i}
          className={`text-right px-4 py-2.5 ${
            colorize && v.startsWith("+") ? "text-emerald-500" : colorize && v.startsWith("-") ? "text-red-500" : ""
          }`}
        >
          {v}
        </td>
      ))}
    </tr>
  );
}
