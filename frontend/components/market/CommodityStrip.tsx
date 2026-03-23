"use client";

/**
 * CommodityStrip — horizontal scrollable row of commodity/crypto prices.
 */
import type { MarketIndexItem } from "@/lib/types";
import { formatCurrency, formatPercent } from "@/lib/formatters";
import Link from "next/link";

interface Props {
  items: MarketIndexItem[];
  title: string;
}

export default function CommodityStrip({ items, title }: Props) {
  return (
    <div>
      <h3 className="text-sm font-semibold text-[var(--muted)] uppercase tracking-wider mb-3">
        {title}
      </h3>
      <div className="flex gap-3 overflow-x-auto pb-2">
        {items.map((item) => {
          const isPositive = (item.change_pct ?? 0) >= 0;
          return (
            <Link key={item.symbol} href={`/ticker/${item.symbol}`} className="block">
              <div
                className="flex-shrink-0 border border-[var(--border)] hover:bg-[#161b22] hover:border-[#00d26a] cursor-pointer transition-all rounded-lg px-4 py-3 min-w-[140px]"
              >
                <p className="text-xs text-[var(--muted)]">{item.name}</p>
                <p className="font-semibold mt-0.5">{formatCurrency(item.price)}</p>
                <p className={`text-xs font-medium ${isPositive ? "text-emerald-500" : "text-red-500"}`}>
                  {formatPercent(item.change_pct)}
                </p>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
