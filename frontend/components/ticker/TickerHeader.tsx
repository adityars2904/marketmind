"use client";

/**
 * TickerHeader — name, price, change badge, market state indicator, watchlist button.
 */
import { useWatchlist } from "@/store/watchlistStore";
import { formatCurrency, formatPercent } from "@/lib/formatters";
import type { QuoteBlock } from "@/lib/types";

interface TickerHeaderProps {
  symbol: string;
  name: string;
  assetClass: string;
  exchange: string;
  currency: string;
  quote: QuoteBlock;
}

import { getFullExchangeName } from "@/lib/exchangeMap";

export default function TickerHeader({
  symbol,
  name,
  assetClass,
  exchange,
  currency,
  quote,
}: TickerHeaderProps) {
  const { hasSymbol, addSymbol, removeSymbol } = useWatchlist();
  const isWatchlisted = hasSymbol(symbol);
  const isPositive = quote.change >= 0;
  
  const fullExchange = getFullExchangeName(symbol) || exchange;

  return (
    <div className="flex items-center justify-between flex-wrap gap-4 pb-4 border-b border-[var(--border)]">
      <div>
        <div className="flex items-center gap-3">
          <h1 className="text-2xl font-bold">{symbol}</h1>
          <span 
            className="text-sm px-2 py-0.5 rounded bg-[var(--surface-alt)] text-[var(--muted)] relative group cursor-help"
            title={fullExchange}
          >
            {exchange}
            {/* Tailwind tooltip */}
            <div className="absolute top-full left-1/2 -translate-x-1/2 mt-2 px-2 py-1 bg-[#161b22] border border-[#30363d] text-[#e6edf3] text-xs rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap z-50 pointer-events-none shadow-lg">
              {fullExchange}
            </div>
          </span>
          <span className="text-sm px-2 py-0.5 rounded bg-[var(--surface-alt)] text-[var(--muted)] capitalize">
            {assetClass}
          </span>
        </div>
        <p className="text-[var(--muted)] text-sm mt-1">{name}</p>
      </div>

      <div className="flex items-center gap-6">
        <div className="text-right">
          <p className="text-3xl font-semibold">
            {formatCurrency(quote.price, currency)}
          </p>
          <p className={`text-sm font-medium ${isPositive ? "text-emerald-500" : "text-red-500"}`}>
            {isPositive ? "▲" : "▼"} {formatCurrency(Math.abs(quote.change), currency)}{" "}
            ({formatPercent(quote.change_pct)})
          </p>
        </div>

        {/* Watchlist bookmark button */}
        <button
          onClick={() =>
            isWatchlisted ? removeSymbol(symbol) : addSymbol(symbol)
          }
          className={`p-2 rounded-lg transition-colors ${
            isWatchlisted
              ? "bg-amber-100 dark:bg-amber-900/30 text-amber-500"
              : "bg-[var(--surface-alt)] text-[var(--muted)] hover:text-amber-500"
          }`}
          title={isWatchlisted ? "Remove from watchlist" : "Add to watchlist"}
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill={isWatchlisted ? "currentColor" : "none"}
            stroke="currentColor"
            strokeWidth="2"
          >
            <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z" />
          </svg>
        </button>
      </div>
    </div>
  );
}
