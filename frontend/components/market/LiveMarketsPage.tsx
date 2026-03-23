"use client";

/**
 * LiveMarketsPage — 4-split CSS Grid terminal for monitoring multiple tickers.
 * Uses Zustand store for persistent state and a single 60s shared polling interval.
 */
import { useState, useEffect, useCallback, useMemo } from "react";
import { useLiveMarketsStore } from "@/store/liveMarketsStore";
import SearchBar from "@/components/common/SearchBar";
import LightweightChart from "@/components/chart/LightweightChart";
import { type Candle, type Indicators } from "@/lib/types";

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8000";

interface QuoteData {
  price: number;
  change: number;
  change_pct: number;
  volume: number;
}

interface ChartData {
  candles: Candle[];
  indicators?: Indicators;
}

export default function LiveMarketsPage() {
  const { symbols, indicators, addSymbol, removeSymbol, swapSymbols, toggleIndicator, clearAll } = useLiveMarketsStore();
  const [quotes, setQuotes] = useState<Record<string, QuoteData>>({});
  const [charts, setCharts] = useState<Record<string, ChartData>>({});
  const [dragIdx, setDragIdx] = useState<number | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const handleSelect = useCallback((sym: string) => {
    if (symbols.length >= 4 && !symbols.includes(sym)) {
      setToastMessage("Maximum 4 tickers in Live Markets");
      setTimeout(() => setToastMessage(null), 3000);
      return;
    }
    if (!symbols.includes(sym)) {
      addSymbol(sym);
    }
  }, [symbols, addSymbol]);

  // Single shared polling interval for live quotes
  useEffect(() => {
    if (symbols.length === 0) return;

    const poll = async () => {
      try {
        const res = await fetch(`${API_BASE}/api/v1/watchlist/bulk?symbols=${symbols.join(",")}`);
        if (res.ok) {
          const data = await res.json();
          const map: Record<string, QuoteData> = {};
          for (const q of data) {
            map[q.symbol] = { price: q.price, change: q.change, change_pct: q.change_pct, volume: q.volume };
          }
          setQuotes(map);
        }
      } catch {}
    };

    poll(); // Initial fetch
    const interval = setInterval(poll, 60_000); // 60s polling
    return () => clearInterval(interval);
  }, [symbols]);

  // Fetch 5m OHLCV charts for each symbol (once on add)
  useEffect(() => {
    for (const sym of symbols) {
      if (charts[sym]) continue;
      fetch(`${API_BASE}/api/v1/ticker/${sym}?range=1d&ai=false`)
        .then((r) => r.json())
        .then((data) => {
          if (data.ohlcv) {
            setCharts((prev) => ({
              ...prev,
              [sym]: { candles: data.ohlcv.candles, indicators: data.ohlcv.indicators },
            }));
          }
        })
        .catch(() => {});
    }
  }, [symbols, charts]);

  // Grid layout based on count
  const gridClass = useMemo(() => {
    switch (symbols.length) {
      case 1: return "grid-cols-1 grid-rows-1";
      case 2: return "grid-cols-1 grid-rows-2";
      case 3: return "grid-cols-2 grid-rows-2";
      case 4: return "grid-cols-2 grid-rows-2";
      default: return "grid-cols-1";
    }
  }, [symbols.length]);

  return (
    <div className="max-w-[1600px] mx-auto px-4 py-6 space-y-4">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold bg-gradient-to-r from-white to-gray-400 bg-clip-text text-transparent">
            Live Dashboard
          </h1>
          <p className="text-sm font-mono text-[var(--muted)] mt-1">Multi-asset tracking terminal</p>
        </div>
        
        <div className="flex gap-3 items-center w-full sm:w-auto">
          {symbols.length > 0 && (
            <button
              onClick={clearAll}
              className="px-3 py-1.5 text-xs font-semibold text-red-400 bg-red-400/10 hover:bg-red-400/20 rounded-lg transition-colors whitespace-nowrap"
            >
              Clear All
            </button>
          )}
          <div className="flex-1 sm:w-64 relative z-50">
            <SearchBar 
              placeholder="Add symbol..." 
              storageKey="marketmind-live-recents"
              onSelect={handleSelect}
              className="max-w-none"
            />
          </div>
          <span className="text-xs font-mono px-2 py-1 rounded bg-[var(--surface-alt)] text-[var(--muted)] whitespace-nowrap">
            {symbols.length} / 4
          </span>
        </div>
      </div>

      {symbols.length === 0 ? (
        <div className="flex flex-col items-center justify-center p-12 text-center rounded-2xl border border-[var(--border)] bg-[var(--surface-alt)] h-[50vh]">
          <div className="w-16 h-16 rounded-full bg-[var(--surface)] flex items-center justify-center mb-4">
            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-[var(--accent)]"><path d="M21 12V7H5a2 2 0 0 1 0-4h14v4"/><path d="M3 5v14a2 2 0 0 0 2 2h16v-5"/><path d="M18 12a2 2 0 0 0 0 4h4v-4Z"/></svg>
          </div>
          <p className="text-lg font-semibold text-[var(--text-primary)] mb-2">Build your trading terminal</p>
          <p className="text-sm text-[var(--muted)] max-w-sm">Add up to 4 assets above to monitor their 5-min live charts side by side.</p>
        </div>
      ) : (
        <div className={`grid ${gridClass} gap-4 pb-12`} style={{ minHeight: "calc(100vh - 180px)" }}>
          {symbols.map((sym, idx) => (
            <ChartCell
              key={sym}
              symbol={sym}
              quote={quotes[sym]}
              chartData={charts[sym]}
              activeIndicators={indicators[sym] || []}
              onToggleIndicator={(ind) => toggleIndicator(sym, ind)}
              onRemove={() => removeSymbol(sym)}
              idx={idx}
              dragIdx={dragIdx}
              onDragStart={() => setDragIdx(idx)}
              onDragOver={(e: React.DragEvent) => { e.preventDefault(); }}
              onDrop={() => {
                if (dragIdx !== null && dragIdx !== idx) {
                  swapSymbols(dragIdx, idx);
                }
                setDragIdx(null);
              }}
              isSpanning={symbols.length === 3 && idx === 2}
            />
          ))}
        </div>
      )}

      {toastMessage && (
        <div className="fixed bottom-6 right-6 bg-red-500 text-white px-4 py-3 rounded-xl shadow-2xl z-[100] animate-bounce flex items-center gap-2">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
          <span className="text-sm font-medium">{toastMessage}</span>
        </div>
      )}
    </div>
  );
}

function ChartCell({
  symbol, quote, chartData, activeIndicators, onToggleIndicator, onRemove, idx, dragIdx, onDragStart, onDragOver, onDrop, isSpanning,
}: {
  symbol: string;
  quote?: QuoteData;
  chartData?: ChartData;
  activeIndicators: string[];
  onToggleIndicator: (ind: string) => void;
  onRemove: () => void;
  idx: number;
  dragIdx: number | null;
  onDragStart: () => void;
  onDragOver: (e: React.DragEvent) => void;
  onDrop: () => void;
  isSpanning: boolean;
}) {
  const isUp = (quote?.change_pct ?? 0) >= 0;
  
  const INDICATORS = [
    { label: "EMA 50", id: "ema_50" },
    { label: "VWAP", id: "vwap" },
    { label: "MACD", id: "macd" },
    { label: "BB", id: "bb" },
    { label: "RSI", id: "rsi" },
  ];

  return (
    <div
      draggable
      onDragStart={onDragStart}
      onDragOver={onDragOver}
      onDrop={onDrop}
      className={`border border-[var(--border)] bg-[var(--surface-alt)] rounded-xl overflow-hidden flex flex-col ${
        isSpanning ? "col-span-1 sm:col-span-2" : ""
      } ${dragIdx === idx ? "opacity-50" : ""} shadow-sm hover:border-[var(--border-hover)] transition-colors`}
    >
      {/* Header */}
      <div className="px-4 py-3 border-b border-[var(--border)] flex flex-wrap items-center justify-between gap-3 cursor-grab active:cursor-grabbing hover:bg-[var(--surface-hover)] transition-colors">
        <div className="flex items-center gap-4">
          <span className="font-bold text-lg tracking-tight select-none">{symbol}</span>
          {quote && (
            <div className="flex items-baseline gap-2">
              <span className="text-base font-mono font-medium">${quote.price.toFixed(2)}</span>
              <span className={`text-sm font-semibold font-mono px-1.5 py-0.5 rounded ${isUp ? "bg-emerald-400/10 text-emerald-400" : "bg-red-400/10 text-red-400"}`}>
                {isUp ? "+" : ""}{quote.change_pct.toFixed(2)}%
              </span>
            </div>
          )}
        </div>
        
        <div className="flex flex-wrap items-center gap-2">
          {/* Per-cell Indicator Overlay */}
          <div className="hidden sm:flex items-center bg-[var(--surface)] border border-[var(--border)] rounded-md p-1 mr-2 relative z-50">
            {INDICATORS.map((ind) => (
              <button
                key={ind.id}
                onClick={(e) => {
                  e.stopPropagation();
                  onToggleIndicator(ind.id);
                }}
                className={`px-2 py-0.5 text-[10px] font-bold uppercase rounded transition-colors whitespace-nowrap ${
                  activeIndicators.includes(ind.id)
                    ? "bg-[var(--accent)] text-black"
                    : "text-[var(--muted)] hover:text-white"
                }`}
              >
                {ind.label}
              </button>
            ))}
          </div>

          <button 
            onClick={(e) => { e.stopPropagation(); onRemove(); }} 
            className="text-[var(--muted)] hover:text-red-400 transition-colors p-1 bg-[var(--surface)] rounded-md border border-[var(--border)] hover:border-red-400/30"
            title="Remove from Dashboard"
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
          </button>
        </div>
      </div>
      
      {/* Chart Area */}
      <div className="flex-1 w-full bg-[var(--surface)] min-h-[300px] relative pointer-events-auto">
        {chartData?.candles && chartData.candles.length > 0 ? (
          <LightweightChart 
            candles={chartData.candles} 
            indicators={chartData.indicators}
            selectedIndicators={activeIndicators}
            className="h-full"
          />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center text-[var(--muted)] text-sm animate-pulse">
            Loading chart data...
          </div>
        )}
      </div>
    </div>
  );
}
