"use client";

/**
 * ChartPanel — Container for the chart and its controls.
 */
import { TickerResponse, TimeRange } from "@/lib/types";
import { useSettings } from "@/store/settingsStore";
import LightweightChart from "./LightweightChart";
import TimeRangeSelector from "./TimeRangeSelector";

interface ChartPanelProps {
  data: TickerResponse;
  range: TimeRange;
  onRangeChange: (range: TimeRange) => void;
  loading: boolean;
}

export default function ChartPanel({
  data,
  range,
  onRangeChange,
  loading,
}: ChartPanelProps) {
  const selectedIndicators = useSettings((s) => s.default_indicators);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <TimeRangeSelector selected={range} onSelect={onRangeChange} />
        <div className="flex items-center gap-3">
          {data.meta.cache_hit && (
            <span className="text-[10px] uppercase font-bold tracking-wider px-1.5 py-0.5 rounded bg-blue-100 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400">
              Cached
            </span>
          )}
          <span className="text-xs text-[var(--muted)]">
            As of {new Date(data.quote.timestamp).toLocaleTimeString()}
          </span>
        </div>
      </div>

      <div className={`relative bg-[var(--surface)] border border-[var(--border)] rounded-xl overflow-hidden ${loading ? "opacity-60" : ""}`}>
        <LightweightChart 
          candles={data.ohlcv.candles} 
          indicators={data.ohlcv.indicators} 
          selectedIndicators={selectedIndicators} 
        />
        
        {loading && (
          <div className="absolute inset-0 z-10 flex items-center justify-center bg-[var(--surface)]/30 backdrop-blur-[1px]">
            <div className="w-10 h-10 border-4 border-[var(--accent)] border-t-transparent rounded-full animate-spin" />
          </div>
        )}
      </div>
    </div>
  );
}
