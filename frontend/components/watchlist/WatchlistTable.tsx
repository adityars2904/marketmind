"use client";

/**
 * WatchlistTable — tabular view of watchlist quotes.
 */
import Link from "next/link";
import type { WatchlistQuote } from "@/lib/types";
import { formatCurrency, formatPercent } from "@/lib/formatters";
import Sparkline from "@/components/watchlist/Sparkline";

interface Props {
  quotes: WatchlistQuote[];
}

export default function WatchlistTable({ quotes }: Props) {
  if (!quotes.length) return null;

  return (
    <div className="border border-[var(--border)] rounded-xl overflow-hidden">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-[var(--border)] bg-[var(--surface-alt)]">
            <th className="text-left px-4 py-3 font-medium text-[var(--muted)]">Symbol</th>
            <th className="text-right px-4 py-3 font-medium text-[var(--muted)]">Price</th>
            <th className="text-right px-4 py-3 font-medium text-[var(--muted)]">Change</th>
            <th className="text-right px-4 py-3 font-medium text-[var(--muted)]">Change %</th>
            <th className="text-right px-4 py-3 font-medium text-[var(--muted)]">Mkt Cap</th>
          </tr>
        </thead>
        <tbody>
          {quotes.map((q) => (
            <tr
              key={q.symbol}
              className="border-b border-[var(--border)] last:border-b-0 hover:bg-[var(--surface-alt)] transition-colors"
            >
              <td className="px-4 py-3">
                <Link href={`/ticker/${q.symbol}`} className="font-medium text-[var(--accent)] hover:underline">
                  {q.symbol}
                </Link>
                <p className="text-xs text-[var(--muted)] truncate max-w-[150px]">{q.name}</p>
              </td>
              <td className="text-right px-4 py-3">{formatCurrency(q.price)}</td>
              <td className={`text-right px-4 py-3 ${(q.change ?? 0) >= 0 ? "text-emerald-500" : "text-red-500"}`}>
                {formatCurrency(q.change)}
              </td>
              <td className={`text-right px-4 py-3 ${(q.change_pct ?? 0) >= 0 ? "text-emerald-500" : "text-red-500"}`}>
                {formatPercent(q.change_pct)}
              </td>
              <td className="text-right px-4 py-3 text-[var(--muted)]">
                {q.market_cap ? new Intl.NumberFormat("en", { notation: "compact" }).format(q.market_cap) : "\u2014"}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
