"use client";

/**
 * NewsPanel — vertical list of headlines with sentiment badges and relative timestamps.
 */
import type { NewsItem } from "@/lib/types";
import { formatRelativeTime } from "@/lib/formatters";

interface Props {
  news: NewsItem[];
}

function sentimentColor(sentiment: string | null): string {
  switch (sentiment) {
    case "bullish":
      return "text-emerald-500 bg-emerald-100 dark:bg-emerald-900/30";
    case "bearish":
      return "text-red-500 bg-red-100 dark:bg-red-900/30";
    default:
      return "text-gray-500 bg-gray-100 dark:bg-gray-800";
  }
}

export default function NewsPanel({ news }: Props) {
  if (!news.length) {
    return (
      <div className="text-center py-8 text-[var(--muted)] text-sm">
        No news available for this ticker.
      </div>
    );
  }

  return (
    <div className="border border-[var(--border)] rounded-xl divide-y divide-[var(--border)]">
      <div className="px-4 py-3 bg-[var(--surface-alt)] rounded-t-xl">
        <h3 className="font-semibold text-sm">Latest News</h3>
      </div>
      {news.map((item, idx) => (
        <div key={idx} className="px-4 py-3 hover:bg-[var(--surface-alt)] transition-colors">
          <div className="flex items-start justify-between gap-3">
            <div className="flex-1 min-w-0">
              {item.url ? (
                <a
                  href={item.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sm font-medium hover:text-[var(--accent)] transition-colors line-clamp-2"
                >
                  {item.headline}
                </a>
              ) : (
                <p className="text-sm font-medium line-clamp-2">{item.headline}</p>
              )}
              <div className="flex items-center gap-2 mt-1.5">
                {item.source && (
                  <span className="text-xs text-[var(--muted)]">{item.source}</span>
                )}
                {item.published_at && (
                  <span className="text-xs text-[var(--muted)]">
                    {formatRelativeTime(item.published_at)}
                  </span>
                )}
              </div>
            </div>

            {item.sentiment && (
              <span
                className={`text-[10px] uppercase font-bold tracking-wider px-2 py-1 rounded-full whitespace-nowrap ${sentimentColor(item.sentiment)}`}
              >
                {item.sentiment}
              </span>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}
