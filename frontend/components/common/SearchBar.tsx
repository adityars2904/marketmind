"use client";

/**
 * SearchBar — debounced ticker search with recent searches.
 */
import { useState, useCallback, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";
import { fetchSearch } from "@/lib/api";
import type { SearchResult } from "@/lib/types";

const MAX_RECENT = 5;

export default function SearchBar() {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [showDropdown, setShowDropdown] = useState(false);
  const [loading, setLoading] = useState(false);
  const [recentSearches, setRecentSearches] = useState<string[]>([]);
  const debounceRef = useRef<NodeJS.Timeout | null>(null);
  const wrapperRef = useRef<HTMLDivElement>(null);

  // Load recent searches from localStorage
  useEffect(() => {
    try {
      const stored = localStorage.getItem("marketmind-recent-searches");
      if (stored) setRecentSearches(JSON.parse(stored));
    } catch {}
  }, []);

  // Click-outside to close dropdown
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setShowDropdown(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleSearch = useCallback((value: string) => {
    setQuery(value);
    if (debounceRef.current) clearTimeout(debounceRef.current);

    if (value.trim().length < 1) {
      setResults([]);
      return;
    }

    debounceRef.current = setTimeout(async () => {
      setLoading(true);
      try {
        const data = await fetchSearch(value.trim());
        setResults(data);
        setShowDropdown(true);
      } catch {
        setResults([]);
      } finally {
        setLoading(false);
      }
    }, 300);
  }, []);

  const navigateToTicker = useCallback(
    (symbol: string) => {
      // Save to recent
      const updated = [symbol, ...recentSearches.filter((s) => s !== symbol)].slice(
        0,
        MAX_RECENT
      );
      setRecentSearches(updated);
      localStorage.setItem("marketmind-recent-searches", JSON.stringify(updated));

      setQuery("");
      setShowDropdown(false);
      router.push(`/ticker/${symbol}`);
    },
    [recentSearches, router]
  );

  return (
    <div ref={wrapperRef} className="relative w-full max-w-md">
      <div className="relative">
        <svg
          xmlns="http://www.w3.org/2000/svg"
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--muted)]"
        >
          <circle cx="11" cy="11" r="8" />
          <path d="m21 21-4.3-4.3" />
        </svg>
        <input
          type="text"
          value={query}
          onChange={(e) => handleSearch(e.target.value)}
          onFocus={() => {
            if (query.length > 0 && results.length > 0) setShowDropdown(true);
            else if (recentSearches.length > 0) setShowDropdown(true);
          }}
          placeholder="Search tickers (AAPL, RELIANCE.NS, BTC-USD...)"
          className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[var(--surface-alt)] border border-[var(--border)] text-sm placeholder:text-[var(--muted)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)] transition-all"
        />
        {loading && (
          <div className="absolute right-3 top-1/2 -translate-y-1/2">
            <div className="w-4 h-4 border-2 border-[var(--accent)] border-t-transparent rounded-full animate-spin" />
          </div>
        )}
      </div>

      {showDropdown && (
        <div className="absolute top-full mt-1 w-full bg-[var(--surface)] border border-[var(--border)] rounded-xl shadow-xl z-50 overflow-hidden max-h-80 overflow-y-auto">
          {results.length > 0
            ? results.map((r) => (
                <button
                  key={r.symbol}
                  onClick={() => navigateToTicker(r.symbol)}
                  className="w-full px-4 py-3 text-left hover:bg-[var(--surface-alt)] transition-colors flex items-center justify-between"
                >
                  <div>
                    <span className="font-medium text-sm">{r.symbol}</span>
                    <p className="text-xs text-[var(--muted)] truncate max-w-[250px]">
                      {r.name}
                    </p>
                  </div>
                  <span className="text-[10px] px-2 py-0.5 rounded bg-[var(--surface-alt)] text-[var(--muted)] capitalize">
                    {r.asset_class}
                  </span>
                </button>
              ))
            : query.length === 0 &&
              recentSearches.length > 0 && (
                <div>
                  <div className="px-4 py-2 text-[10px] uppercase font-bold text-[var(--muted)] tracking-wider">
                    Recent Searches
                  </div>
                  {recentSearches.map((sym) => (
                    <button
                      key={sym}
                      onClick={() => navigateToTicker(sym)}
                      className="w-full px-4 py-2.5 text-left hover:bg-[var(--surface-alt)] transition-colors text-sm font-medium"
                    >
                      {sym}
                    </button>
                  ))}
                </div>
              )}
        </div>
      )}
    </div>
  );
}
