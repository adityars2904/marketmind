"use client";

/**
 * WatchlistButton — add/remove a ticker from the watchlist.
 */
import { useWatchlist } from "@/store/watchlistStore";

interface Props {
  symbol: string;
  className?: string;
}

export default function WatchlistButton({ symbol, className = "" }: Props) {
  const { symbols, addSymbol, removeSymbol } = useWatchlist();
  const isInWatchlist = symbols.includes(symbol);

  const handleClick = () => {
    if (isInWatchlist) {
      removeSymbol(symbol);
    } else {
      addSymbol(symbol);
    }
  };

  return (
    <button
      onClick={handleClick}
      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
        isInWatchlist
          ? "bg-[var(--accent)] text-white hover:opacity-90"
          : "border border-[var(--border)] text-[var(--muted)] hover:text-[var(--foreground)] hover:bg-[var(--surface-alt)]"
      } ${className}`}
      title={isInWatchlist ? "Remove from watchlist" : "Add to watchlist"}
    >
      {isInWatchlist ? (
        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="currentColor" stroke="none">
          <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
        </svg>
      ) : (
        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
        </svg>
      )}
      {isInWatchlist ? "Watching" : "Watch"}
    </button>
  );
}
