"use client";

/**
 * Client-side ticker page — chart, header, fundamentals, news, AI, peers.
 * Wrapped in ErrorBoundary at the page level.
 */
import { useState, useCallback, useEffect, useRef } from "react";
import ErrorBoundary from "@/components/common/ErrorBoundary";
import ChartPanel from "@/components/chart/ChartPanel";
import TickerHeader from "@/components/ticker/TickerHeader";
import FundamentalsPanel from "@/components/ticker/FundamentalsPanel";
import NewsPanel from "@/components/ticker/NewsPanel";
import AnalystReportPanel from "@/components/ticker/AnalystReportPanel";
import PeerComparisonTable from "@/components/ticker/PeerComparisonTable";
import { fetchTicker, fetchPeers } from "@/lib/api";
import { useSettings } from "@/store/settingsStore";
import type { TickerResponse, TimeRange, PeerItem } from "@/lib/types";

interface TickerPageClientProps {
  data: TickerResponse;
}

export default function TickerPageClient({ data: initialData }: TickerPageClientProps) {
  const [data, setData] = useState<TickerResponse>(initialData);
  const [range, setRange] = useState<TimeRange>(initialData.ohlcv.range as TimeRange);
  const [loading, setLoading] = useState(false);
  const [peers, setPeers] = useState<PeerItem[]>([]);
  const defaultTimeRange = useSettings((s) => s.default_time_range as TimeRange);
  const prevDefaultRef = useRef(defaultTimeRange);

  // Fetch peers on mount
  useEffect(() => {
    fetchPeers(data.symbol)
      .then(setPeers)
      .catch((err) => console.error("Failed to fetch peers:", err));
  }, [data.symbol]);

  const handleRangeChange = useCallback(
    async (newRange: TimeRange) => {
      setRange(newRange);
      setLoading(true);
      try {
        const newData = await fetchTicker(data.symbol, newRange);
        setData(newData);
      } catch (err) {
        console.error("Failed to fetch range:", err);
      } finally {
        setLoading(false);
      }
    },
    [data.symbol]
  );

  // React to global default time range changes from settings
  useEffect(() => {
    if (defaultTimeRange !== prevDefaultRef.current) {
      prevDefaultRef.current = defaultTimeRange;
      if (defaultTimeRange !== range) {
        handleRangeChange(defaultTimeRange);
      }
    }
  }, [defaultTimeRange, range, handleRangeChange]);

  const handleAIRefresh = useCallback(async () => {
    try {
      const newData = await fetchTicker(data.symbol, range, true, true);
      setData(newData);
    } catch (err) {
      console.error("Failed to refresh AI:", err);
    }
  }, [data.symbol, range]);

  return (
    <ErrorBoundary>
      <div className="max-w-7xl mx-auto px-4 py-6 space-y-8">
        {/* Header */}
        <TickerHeader
          symbol={data.symbol}
          name={data.name}
          assetClass={data.asset_class}
          exchange={data.exchange}
          currency={data.currency}
          quote={data.quote}
        />

        {/* Chart section */}
        <ChartPanel
          data={data}
          range={range}
          onRangeChange={handleRangeChange}
          loading={loading}
        />

        {/* AI Analysis */}
        {data.analyst_report && (
          <AnalystReportPanel
            report={data.analyst_report}
            ticker={data}
            onRefresh={handleAIRefresh}
            isRefreshing={loading}
          />
        )}

        {/* Bottom grid: Fundamentals + News side by side */}
        <div className={`grid grid-cols-1 ${data.fundamentals ? "lg:grid-cols-2" : ""} gap-6`}>
          {data.fundamentals && (
            <FundamentalsPanel
              fundamentals={data.fundamentals}
              ohlcv={data.ohlcv}
              currency={data.currency}
            />
          )}
          <NewsPanel news={data.news} />
        </div>

        {/* Peer Comparison */}
        {peers.length > 0 && (
          <PeerComparisonTable peers={peers} currentSymbol={data.symbol} />
        )}
      </div>
    </ErrorBoundary>
  );
}
