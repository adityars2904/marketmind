"use client";

/**
 * ResultsTable — screener results in a sortable table.
 */
import Link from "next/link";
import type { ScreenerResult } from "@/lib/types";
import { formatCurrency, formatRatio, formatPercent, formatLargeNumber } from "@/lib/formatters";

interface Props {
  results: ScreenerResult[];
}

export default function ResultsTable({ results }: Props) {
  if (!results.length) {
    return (
      <div className="text-center py-12 text-[var(--muted)] text-sm">
        No results. Try adjusting your filters.
      </div>
    );
  }

  return (
    <div className="border border-[var(--border)] rounded-xl overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-[var(--border)] bg-[var(--surface-alt)]">
              <th className="text-left px-4 py-3 font-medium text-[var(--muted)]">#</th>
              <th className="text-left px-4 py-3 font-medium text-[var(--muted)]">Ticker</th>
              <th className="text-right px-4 py-3 font-medium text-[var(--muted)]">Price</th>
              <th className="text-right px-4 py-3 font-medium text-[var(--muted)]">Mkt Cap</th>
              <th className="text-right px-4 py-3 font-medium text-[var(--muted)]">P/E</th>
              <th className="text-right px-4 py-3 font-medium text-[var(--muted)]">Rev Growth</th>
              <th className="text-right px-4 py-3 font-medium text-[var(--muted)]">Margin</th>
              <th className="text-right px-4 py-3 font-medium text-[var(--muted)]">Div Yield</th>
              <th className="text-right px-4 py-3 font-medium text-[var(--muted)]">52W %</th>
              <th className="text-right px-4 py-3 font-medium text-[var(--muted)]">Rating</th>
            </tr>
          </thead>
          <tbody>
            {results.map((r, idx) => (
              <tr
                key={r.symbol}
                className="border-b border-[var(--border)] last:border-b-0 hover:bg-[var(--surface-alt)] transition-colors"
              >
                <td className="px-4 py-3 text-[var(--muted)]">{idx + 1}</td>
                <td className="px-4 py-3">
                  <Link
                    href={`/ticker/${r.symbol}`}
                    className="font-medium text-[var(--accent)] hover:underline"
                  >
                    {r.symbol}
                  </Link>
                  <p className="text-xs text-[var(--muted)] truncate max-w-[150px]">{r.name}</p>
                </td>
                <td className="text-right px-4 py-3">{formatCurrency(r.price)}</td>
                <td className="text-right px-4 py-3">{formatLargeNumber(r.market_cap)}</td>
                <td className="text-right px-4 py-3">{formatRatio(r.pe_ratio)}</td>
                <td className="text-right px-4 py-3">
                  {r.revenue_growth != null ? formatPercent(r.revenue_growth * 100) : "—"}
                </td>
                <td className="text-right px-4 py-3">
                  {r.net_margin != null ? formatPercent(r.net_margin * 100) : "—"}
                </td>
                <td className="text-right px-4 py-3">
                  {r.dividend_yield != null ? formatPercent(r.dividend_yield * 100) : "—"}
                </td>
                <td className="text-right px-4 py-3">
                  {r.change_52w_pct != null ? (
                    <span className={r.change_52w_pct >= 0 ? "text-emerald-500" : "text-red-500"}>
                      {formatPercent(r.change_52w_pct)}
                    </span>
                  ) : "—"}
                </td>
                <td className="text-right px-4 py-3 capitalize">
                  {r.analyst_rating?.replace(/_/g, " ") || "—"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
