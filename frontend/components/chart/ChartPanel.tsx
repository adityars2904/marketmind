"use client";

/**
 * ChartPanel — Container for the chart and its controls.
 */
import { useState, useEffect } from "react";
import { TickerResponse, TimeRange } from "@/lib/types";
import { useSettings } from "@/store/settingsStore";
import LightweightChart from "./LightweightChart";
import TimeRangeSelector from "./TimeRangeSelector";
import IndicatorOverlay from "./IndicatorOverlay";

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
  const defaultIndicators = useSettings((s) => s.default_indicators);
  const [activeIndicators, setActiveIndicators] = useState<string[]>([]);

  // Initialize on mount
  useEffect(() => {
    setActiveIndicators(defaultIndicators);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const toggleIndicator = (ind: string) => {
    setActiveIndicators((prev) =>
      prev.includes(ind) ? prev.filter((i) => i !== ind) : [...prev, ind]
    );
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div className="flex items-center gap-3">
          <TimeRangeSelector selected={range} onSelect={onRangeChange} />
          <IndicatorOverlay 
            available={["rsi", "macd", "bb", "ema_50", "ema_200", "vwap"]} 
            selected={activeIndicators} 
            onToggle={toggleIndicator} 
          />
        </div>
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
          selectedIndicators={activeIndicators} 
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
