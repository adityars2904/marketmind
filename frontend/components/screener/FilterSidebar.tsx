"use client";

/**
 * FilterSidebar — screener filter controls.
 */
import { useState } from "react";
import type { ScreenerFilter } from "@/lib/types";

interface Props {
  onApply: (filter: ScreenerFilter) => void;
  loading: boolean;
}

const EXCHANGES = ["NASDAQ", "NYSE", "NSE", "CRYPTO"];

export default function FilterSidebar({ onApply, loading }: Props) {
  const [exchange, setExchange] = useState<string[]>([]);
  const [peMin, setPeMin] = useState("");
  const [peMax, setPeMax] = useState("");
  const [divMin, setDivMin] = useState("");
  const [revGrowthMin, setRevGrowthMin] = useState("");
  const [sortBy, setSortBy] = useState("market_cap");

  const handleSubmit = () => {
    const filter: ScreenerFilter = {
      asset_class: ["equity"],
      exchange,
      sector: [],
      market_cap_min: null,
      market_cap_max: null,
      pe_ratio_min: peMin ? parseFloat(peMin) : null,
      pe_ratio_max: peMax ? parseFloat(peMax) : null,
      dividend_yield_min: divMin ? parseFloat(divMin) / 100 : null,
      revenue_growth_min: revGrowthMin ? parseFloat(revGrowthMin) / 100 : null,
      analyst_rating: [],
      sort_by: sortBy,
      sort_order: "desc",
      limit: 50,
    };
    onApply(filter);
  };

  return (
    <div className="border border-[var(--border)] rounded-xl p-4 space-y-4">
      <h3 className="font-semibold text-sm">Filters</h3>

      {/* Exchange */}
      <div>
        <label className="text-xs font-medium text-[var(--muted)] uppercase tracking-wider">
          Exchange
        </label>
        <div className="mt-1.5 flex flex-wrap gap-2">
          {EXCHANGES.map((ex) => (
            <button
              key={ex}
              onClick={() =>
                setExchange((prev) =>
                  prev.includes(ex) ? prev.filter((e) => e !== ex) : [...prev, ex]
                )
              }
              className={`px-3 py-1 text-xs rounded-lg border transition-colors ${
                exchange.includes(ex)
                  ? "bg-[var(--accent)] text-white border-[var(--accent)]"
                  : "border-[var(--border)] text-[var(--muted)] hover:text-[var(--foreground)]"
              }`}
            >
              {ex}
            </button>
          ))}
        </div>
      </div>

      {/* P/E Range */}
      <div>
        <label className="text-xs font-medium text-[var(--muted)] uppercase tracking-wider">
          P/E Ratio
        </label>
        <div className="mt-1.5 grid grid-cols-2 gap-2">
          <input
            type="number"
            placeholder="Min"
            value={peMin}
            onChange={(e) => setPeMin(e.target.value)}
            className="flex-1 px-3 py-1.5 text-sm rounded-lg bg-[var(--surface-alt)] border border-[var(--border)] focus:outline-none focus:ring-1 focus:ring-[var(--accent)]"
          />
          <input
            type="number"
            placeholder="Max"
            value={peMax}
            onChange={(e) => setPeMax(e.target.value)}
            className="flex-1 px-3 py-1.5 text-sm rounded-lg bg-[var(--surface-alt)] border border-[var(--border)] focus:outline-none focus:ring-1 focus:ring-[var(--accent)]"
          />
        </div>
      </div>

      {/* Dividend Yield Min */}
      <div>
        <label className="text-xs font-medium text-[var(--muted)] uppercase tracking-wider">
          Dividend Yield Min (%)
        </label>
        <input
          type="number"
          placeholder="e.g. 2"
          value={divMin}
          onChange={(e) => setDivMin(e.target.value)}
          className="mt-1.5 w-full px-3 py-1.5 text-sm rounded-lg bg-[var(--surface-alt)] border border-[var(--border)] focus:outline-none focus:ring-1 focus:ring-[var(--accent)]"
        />
      </div>

      {/* Revenue Growth Min */}
      <div>
        <label className="text-xs font-medium text-[var(--muted)] uppercase tracking-wider">
          Revenue Growth Min (%)
        </label>
        <input
          type="number"
          placeholder="e.g. 10"
          value={revGrowthMin}
          onChange={(e) => setRevGrowthMin(e.target.value)}
          className="mt-1.5 w-full px-3 py-1.5 text-sm rounded-lg bg-[var(--surface-alt)] border border-[var(--border)] focus:outline-none focus:ring-1 focus:ring-[var(--accent)]"
        />
      </div>

      {/* Sort By */}
      <div>
        <label className="text-xs font-medium text-[var(--muted)] uppercase tracking-wider">
          Sort By
        </label>
        <select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value)}
          className="mt-1.5 w-full px-3 py-1.5 text-sm rounded-lg bg-[var(--surface-alt)] border border-[var(--border)] focus:outline-none focus:ring-1 focus:ring-[var(--accent)]"
        >
          <option value="market_cap">Market Cap</option>
          <option value="pe_ratio">P/E Ratio</option>
          <option value="change_52w_pct">52W Change</option>
          <option value="dividend_yield">Dividend Yield</option>
        </select>
      </div>

      <button
        onClick={handleSubmit}
        disabled={loading}
        className="w-full py-2.5 rounded-xl bg-[var(--accent)] text-white font-medium text-sm hover:opacity-90 transition-opacity disabled:opacity-50"
      >
        {loading ? "Screening..." : "Apply Filters"}
      </button>
    </div>
  );
}
