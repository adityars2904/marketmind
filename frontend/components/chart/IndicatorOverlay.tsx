"use client";

/**
 * IndicatorOverlay — checkboxes to toggle indicator visibility on the chart.
 * This component controls which indicator arrays are rendered.
 */
import { useState } from "react";

interface IndicatorOverlayProps {
  available: string[];
  selected: string[];
  onToggle: (indicator: string) => void;
}

const INDICATOR_LABELS: Record<string, string> = {
  rsi: "RSI (14)",
  macd: "MACD",
  bb: "Bollinger Bands",
  ema_50: "EMA 50",
  ema_200: "EMA 200",
  vwap: "VWAP",
};

const INDICATOR_COLORS: Record<string, string> = {
  rsi: "bg-purple-500",
  macd: "bg-blue-500",
  bb: "bg-orange-500",
  ema_50: "bg-cyan-500",
  ema_200: "bg-pink-500",
  vwap: "bg-yellow-500",
};

export default function IndicatorOverlay({
  available,
  selected,
  onToggle,
}: IndicatorOverlayProps) {
  const [open, setOpen] = useState(false);

  return (
    <div className="relative">
      <button
        onClick={() => setOpen(!open)}
        className="flex items-center gap-1.5 px-3 py-1.5 text-sm rounded-lg bg-[var(--surface-alt)] text-[var(--muted)] hover:text-[var(--foreground)] transition-colors"
      >
        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M3 3v18h18" />
          <path d="m19 9-5 5-4-4-3 3" />
        </svg>
        Indicators
        {selected.length > 0 && (
          <span className="ml-1 w-5 h-5 rounded-full bg-[var(--accent)] text-white text-xs flex items-center justify-center">
            {selected.length}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute top-full mt-1 left-0 z-50 bg-[var(--surface)] border border-[var(--border)] rounded-lg shadow-xl p-3 min-w-[180px]">
          {available.map((key) => (
            <label
              key={key}
              className="flex items-center gap-2 py-1.5 px-1 rounded hover:bg-[var(--surface-alt)] cursor-pointer"
            >
              <input
                type="checkbox"
                checked={selected.includes(key)}
                onChange={() => onToggle(key)}
                className="rounded border-[var(--border)]"
              />
              <span className={`w-2.5 h-2.5 rounded-full ${INDICATOR_COLORS[key] || "bg-gray-500"}`} />
              <span className="text-sm">{INDICATOR_LABELS[key] || key}</span>
            </label>
          ))}
        </div>
      )}
    </div>
  );
}
