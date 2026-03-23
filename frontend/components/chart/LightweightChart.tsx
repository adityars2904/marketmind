"use client";

/**
 * TradingView Lightweight Charts — candlestick + volume pane.
 * Client component with ResizeObserver for responsive sizing.
 * Does NOT remount on data changes — uses series.setData().
 */
import { useEffect, useRef, useCallback } from "react";
import {
  createChart,
  IChartApi,
  ISeriesApi,
  CandlestickData,
  HistogramData,
  ColorType,
  CrosshairMode,
  Time,
} from "lightweight-charts";
import { useTheme } from "next-themes";
import type { Candle, Indicators } from "@/lib/types";

interface LightweightChartProps {
  candles: Candle[];
  indicators?: Indicators;
  selectedIndicators?: string[];
  className?: string;
}

const INDICATOR_COLORS: Record<string, string> = {
  rsi: "#a855f7", // purple-500
  macd_line: "#3b82f6", // blue-500
  macd_signal: "#f97316", // orange-500
  bb_upper: "#0ea5e9", // cyan-500
  bb_mid: "#ec4899", // pink-500
  bb_lower: "#eab308", // yellow-500
  ema_50: "#06b6d4", // cyan-500
  ema_200: "#ec4899", // pink-500
  vwap: "#eab308", // yellow-500
};

function candleToLW(c: Candle): CandlestickData<Time> {
  // Convert ISO timestamp or unix to lightweight-charts Time
  const d = new Date(c.timestamp);
  const time = (Math.floor(d.getTime() / 1000)) as unknown as Time;
  return { time, open: c.open, high: c.high, low: c.low, close: c.close };
}

function candleToVolume(c: Candle): HistogramData<Time> {
  const d = new Date(c.timestamp);
  const time = (Math.floor(d.getTime() / 1000)) as unknown as Time;
  const color = c.close >= c.open ? "rgba(16,185,129,0.5)" : "rgba(239,68,68,0.5)";
  return { time, value: c.volume, color };
}

export default function LightweightChart({ candles, indicators, selectedIndicators = [], className = "" }: LightweightChartProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<IChartApi | null>(null);
  const candleSeriesRef = useRef<ISeriesApi<"Candlestick"> | null>(null);
  const volumeSeriesRef = useRef<ISeriesApi<"Histogram"> | null>(null);
  const indicatorSeriesMap = useRef<Record<string, ISeriesApi<"Line">>>({});
  const { resolvedTheme } = useTheme();

  const isDark = resolvedTheme === "dark";

  // Chart theme colours
  const getChartOptions = useCallback(() => {
    return {
      layout: {
        background: { type: ColorType.Solid as const, color: isDark ? "#0a0a0a" : "#ffffff" },
        textColor: isDark ? "#d1d5db" : "#374151",
      },
      grid: {
        vertLines: { color: isDark ? "#1f2937" : "#f3f4f6" },
        horzLines: { color: isDark ? "#1f2937" : "#f3f4f6" },
      },
      crosshair: { mode: CrosshairMode.Normal },
      rightPriceScale: { borderColor: isDark ? "#374151" : "#e5e7eb" },
      timeScale: {
        borderColor: isDark ? "#374151" : "#e5e7eb",
        timeVisible: true,
      },
    };
  }, [isDark]);

  // Initialize chart once
  useEffect(() => {
    if (!containerRef.current) return;

    const chart = createChart(containerRef.current, {
      ...getChartOptions(),
      width: containerRef.current.clientWidth,
      height: 500,
    });

    const candleSeries = chart.addCandlestickSeries({
      upColor: "#10b981",
      downColor: "#ef4444",
      borderUpColor: "#10b981",
      borderDownColor: "#ef4444",
      wickUpColor: "#10b981",
      wickDownColor: "#ef4444",
    });

    const volumeSeries = chart.addHistogramSeries({
      priceFormat: { type: "volume" },
      priceScaleId: "",
    });

    chart.priceScale("").applyOptions({
      scaleMargins: { top: 0.8, bottom: 0 },
    });

    chartRef.current = chart;
    candleSeriesRef.current = candleSeries;
    volumeSeriesRef.current = volumeSeries;

    // ResizeObserver for responsive sizing
    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const { width } = entry.contentRect;
        chart.applyOptions({ width });
      }
    });
    ro.observe(containerRef.current);

    return () => {
      ro.disconnect();
      chart.remove();
      chartRef.current = null;
      candleSeriesRef.current = null;
      volumeSeriesRef.current = null;
      indicatorSeriesMap.current = {};
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Update data without remounting
  useEffect(() => {
    if (!candleSeriesRef.current || !volumeSeriesRef.current || candles.length === 0) return;
    const lwCandles = candles.map(candleToLW);
    const lwVolume = candles.map(candleToVolume);
    candleSeriesRef.current.setData(lwCandles);
    volumeSeriesRef.current.setData(lwVolume);
    
    // Manage indicators sync
    const chart = chartRef.current;
    if (chart && indicators) {
      
      // Expand composite keys for MACD and BB
      const expandedKeys = new Set<string>();
      selectedIndicators.forEach(key => {
        if (key === 'macd') { expandedKeys.add('macd_line'); expandedKeys.add('macd_signal'); }
        else if (key === 'bb') { expandedKeys.add('bb_upper'); expandedKeys.add('bb_mid'); expandedKeys.add('bb_lower'); }
        else { expandedKeys.add(key); }
      });
      const activeKeys = Array.from(expandedKeys);

      // Create missing series
      activeKeys.forEach((key) => {
        if (!indicatorSeriesMap.current[key]) {
          indicatorSeriesMap.current[key] = chart.addLineSeries({
            color: INDICATOR_COLORS[key] || "#888888",
            lineWidth: 2,
            priceScaleId: key === "rsi" ? "rsi_scale" : "right", // RSI usually needs its own axis but let's default to right for now
          });
        }
      });
      
      // Remove unselected series
      Object.keys(indicatorSeriesMap.current).forEach((key) => {
        if (!activeKeys.includes(key)) {
          chart.removeSeries(indicatorSeriesMap.current[key]);
          delete indicatorSeriesMap.current[key];
        }
      });
      
      // Apply data to active series
      activeKeys.forEach((key) => {
        const series = indicatorSeriesMap.current[key];
        // For MACD and BB we map multiple keys
        // To simplify, we expand composite keys if needed or map directly.
        const values = (indicators as any)[key] as (number | null)[];
        if (series && values) {
          const lineData = [];
          for (let i = 0; i < values.length && i < candles.length; i++) {
            if (values[i] !== null && values[i] !== undefined) {
              const c = candles[i];
              if (!c) continue;
              const d = new Date(c.timestamp);
              const time = Math.floor(d.getTime() / 1000) as unknown as Time;
              lineData.push({ time, value: values[i] as number });
            }
          }
          if (lineData.length > 0) {
            series.setData(lineData);
          }
        }
      });
    }

    chartRef.current?.timeScale().fitContent();
  }, [candles, indicators, selectedIndicators]);

  // Update theme without remounting
  useEffect(() => {
    if (!chartRef.current) return;
    chartRef.current.applyOptions(getChartOptions());
  }, [isDark, getChartOptions]);

  return (
    <div
      ref={containerRef}
      className={`w-full rounded-lg overflow-hidden ${className}`}
      style={{ minHeight: 500 }}
    />
  );
}
