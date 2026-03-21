"use client";

import { useState } from "react";
import ErrorBoundary from "@/components/common/ErrorBoundary";
import FilterSidebar from "@/components/screener/FilterSidebar";
import ResultsTable from "@/components/screener/ResultsTable";
import { fetchScreener } from "@/lib/api";
import type { ScreenerFilter, ScreenerResult } from "@/lib/types";

export default function ScreenerPage() {
  const [results, setResults] = useState<ScreenerResult[]>([]);
  const [loading, setLoading] = useState(false);

  const handleApply = async (filter: ScreenerFilter) => {
    setLoading(true);
    try {
      const data = await fetchScreener(filter);
      setResults(data);
    } catch (err) {
      console.error("Screener failed:", err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <ErrorBoundary>
      <div className="max-w-7xl mx-auto px-4 py-6">
        <h1 className="text-2xl font-bold mb-6">Stock Screener</h1>
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          <div className="lg:col-span-1">
            <FilterSidebar onApply={handleApply} loading={loading} />
          </div>
          <div className="lg:col-span-3">
            <ResultsTable results={results} />
          </div>
        </div>
      </div>
    </ErrorBoundary>
  );
}
