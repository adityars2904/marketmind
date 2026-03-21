"use client";

/**
 * SentimentBadge — small coloured pill for bullish/neutral/bearish.
 */
interface Props {
  sentiment: "bullish" | "neutral" | "bearish" | null;
  className?: string;
}

const STYLES: Record<string, string> = {
  bullish: "text-emerald-600 bg-emerald-100 dark:bg-emerald-900/30 dark:text-emerald-400",
  bearish: "text-red-600 bg-red-100 dark:bg-red-900/30 dark:text-red-400",
  neutral: "text-gray-600 bg-gray-100 dark:bg-gray-700 dark:text-gray-300",
};

export default function SentimentBadge({ sentiment, className = "" }: Props) {
  if (!sentiment) return null;
  return (
    <span
      className={`text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full ${STYLES[sentiment] || STYLES.neutral} ${className}`}
    >
      {sentiment}
    </span>
  );
}
