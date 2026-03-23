"use client";

/**
 * PeerComparisonTable — horizontal table of the queried ticker vs up to 4 peers.
 */
import Link from "next/link";
import type { PeerItem } from "@/lib/types";
import { formatCurrency, formatRatio, formatPercent, formatLargeNumber } from "@/lib/formatters";

interface Props {
  peers: PeerItem[];
  currentSymbol?: string;
}

export default function PeerComparisonTable({ peers, currentSymbol }: Props) {
  if (!peers.length) {
    return (
      <div className="border border-[var(--border)] rounded-xl p-6 text-center">
        <p className="text-[var(--muted)] text-sm">No peer data available</p>
      </div>
    );
  }

  return (
    <div className="border border-[var(--border)] rounded-xl overflow-hidden">
      <div className="px-4 py-3 bg-[var(--surface-alt)]">
        <h3 className="font-semibold text-sm">Peer Comparison</h3>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-[var(--border)] bg-[var(--surface-alt)]">
              <th className="text-left px-4 py-2 font-medium text-[var(--muted)]">Ticker</th>
              <th className="text-right px-4 py-2 font-medium text-[var(--muted)]">Price</th>
              <th className="text-right px-4 py-2 font-medium text-[var(--muted)]">Mkt Cap</th>
              <th className="text-right px-4 py-2 font-medium text-[var(--muted)]">P/E</th>
              <th className="text-right px-4 py-2 font-medium text-[var(--muted)]">Fwd P/E</th>
              <th className="text-right px-4 py-2 font-medium text-[var(--muted)]">Rev Growth</th>
              <th className="text-right px-4 py-2 font-medium text-[var(--muted)]">Margin</th>
              <th className="text-right px-4 py-2 font-medium text-[var(--muted)]">Rating</th>
              <th className="text-right px-4 py-2 font-medium text-[var(--muted)]"></th>
            </tr>
          </thead>
          <tbody>
            {peers.map((peer) => {
              const isCurrentTicker = peer.symbol === currentSymbol;
              return (
                <tr
                  key={peer.symbol}
                  className={`border-b border-[var(--border)] last:border-b-0 hover:bg-[var(--surface-alt)] transition-colors ${
                    isCurrentTicker ? "bg-[var(--accent)]/5 font-medium" : ""
                  }`}
                >
                  <td className="px-4 py-3">
                    <Link href={`/ticker/${peer.symbol}`} className="block hover:opacity-80 transition-opacity group">
                      <span className="font-medium text-[var(--accent)] group-hover:underline">{peer.symbol}</span>
                      <p className="text-xs text-[var(--muted)] truncate max-w-[150px]">{peer.name}</p>
                    </Link>
                  </td>
                  <td className="text-right px-4 py-3">{formatCurrency(peer.price)}</td>
                  <td className="text-right px-4 py-3">{formatLargeNumber(peer.market_cap)}</td>
                  <td className="text-right px-4 py-3">{formatRatio(peer.pe_ratio)}</td>
                  <td className="text-right px-4 py-3">{formatRatio(peer.forward_pe)}</td>
                  <td className="text-right px-4 py-3">
                    {peer.revenue_growth != null
                      ? formatPercent(peer.revenue_growth * 100)
                      : "—"}
                  </td>
                  <td className="text-right px-4 py-3">
                    {peer.net_margin != null
                      ? formatPercent(peer.net_margin * 100)
                      : "—"}
                  </td>
                  <td className="text-right px-4 py-3 capitalize">
                    {peer.analyst_rating?.replace(/_/g, " ") || "—"}
                  </td>
                  <td className="text-right px-4 py-3">
                    {!isCurrentTicker && currentSymbol && (
                      <Link
                        href={`/compare?t1=${currentSymbol}&t2=${peer.symbol}`}
                        className="text-[10px] px-2.5 py-1 rounded-full bg-[var(--accent)]/10 text-[var(--accent)] hover:bg-[var(--accent)]/20 transition-colors font-medium"
                      >
                        Compare
                      </Link>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
