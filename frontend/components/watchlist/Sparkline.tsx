"use client";

/**
 * Sparkline — inline SVG sparkline for watchlist & market tiles.
 */
interface Props {
  data: number[];
  width?: number;
  height?: number;
  className?: string;
}

export default function Sparkline({ data, width = 80, height = 30, className = "" }: Props) {
  if (!data || data.length < 2) return null;

  const min = Math.min(...data);
  const max = Math.max(...data);
  const range = max - min || 1;
  const step = width / (data.length - 1);

  const points = data
    .map((v, i) => `${i * step},${height - ((v - min) / range) * height}`)
    .join(" ");

  const isPositive = data[data.length - 1] >= data[0];

  return (
    <svg width={width} height={height} className={`shrink-0 ${className}`}>
      <polyline
        points={points}
        fill="none"
        stroke={isPositive ? "#10b981" : "#ef4444"}
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
