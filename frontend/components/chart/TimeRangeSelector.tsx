"use client";

/**
 * TimeRangeSelector — pill buttons for chart time ranges.
 * Changes do NOT remount the chart (parent fetches new data and passes it down).
 */
import type { TimeRange } from "@/lib/types";

const RANGES: { label: string; value: TimeRange }[] = [
  { label: "1D", value: "1d" },
  { label: "1W", value: "1wk" },
  { label: "1M", value: "1mo" },
  { label: "3M", value: "3mo" },
  { label: "6M", value: "6mo" },
  { label: "1Y", value: "1y" },
  { label: "5Y", value: "5y" },
  { label: "Max", value: "max" },
];

interface TimeRangeSelectorProps {
  selected: TimeRange;
  onSelect: (range: TimeRange) => void;
}

export default function TimeRangeSelector({ selected, onSelect }: TimeRangeSelectorProps) {
  return (
    <div className="flex gap-1 flex-wrap">
      {RANGES.map(({ label, value }) => (
        <button
          key={value}
          onClick={() => onSelect(value)}
          className={`px-3 py-1.5 text-sm rounded-lg font-medium transition-colors ${
            selected === value
              ? "bg-[var(--accent)] text-white"
              : "bg-[var(--surface-alt)] text-[var(--muted)] hover:text-[var(--foreground)]"
          }`}
        >
          {label}
        </button>
      ))}
    </div>
  );
}
