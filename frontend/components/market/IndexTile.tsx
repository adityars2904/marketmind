"use client";

/**
 * IndexTile — compact market index card with sparkline.
 */
import type { MarketIndexItem } from "@/lib/types";
import { formatCurrency, formatPercent } from "@/lib/formatters";
import Link from "next/link";

interface Props {
  item: MarketIndexItem;
}

function MiniSparkline({ data }: { data: number[] }) {
  if (data.length < 2) return null;
  const min = Math.min(...data);
  const max = Math.max(...data);
  const range = max - min || 1;
  const h = 30;
  const w = 80;
  const step = w / (data.length - 1);

  const points = data
    .map((v, i) => `${i * step},${h - ((v - min) / range) * h}`)
    .join(" ");

  const isPositive = data[data.length - 1] >= data[0];

  return (
    <svg width={w} height={h} className="shrink-0">
      <polyline
        points={points}
        fill="none"
        stroke={isPositive ? "#10b981" : "#ef4444"}
        strokeWidth="1.5"
      />
    </svg>
  );
}

export default function IndexTile({ item }: Props) {
  const isPositive = (item.change_pct ?? 0) >= 0;

  return (
    <Link href={`/ticker/${item.symbol}`} className="block h-full">
      <div className="border border-[var(--border)] rounded-xl p-4 hover:bg-[#161b22] hover:border-[#00d26a] cursor-pointer transition-all h-full">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-xs text-[var(--muted)]">{item.name}</p>
            <p className="text-lg font-semibold mt-0.5">{formatCurrency(item.price)}</p>
            <p className={`text-sm font-medium ${isPositive ? "text-emerald-500" : "text-red-500"}`}>
              {formatPercent(item.change_pct)}
            </p>
          </div>
          {item.sparkline && <MiniSparkline data={item.sparkline} />}
        </div>
      </div>
    </Link>
  );
}
