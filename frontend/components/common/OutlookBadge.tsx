"use client";

/**
 * OutlookBadge — colour-coded pill for AI outlook rating.
 */
interface Props {
  rating: string;
  className?: string;
}

const RATING_STYLES: Record<string, string> = {
  "Strong Buy": "text-emerald-700 bg-emerald-100 dark:bg-emerald-900/40 dark:text-emerald-300",
  "Buy": "text-green-600 bg-green-100 dark:bg-green-900/30 dark:text-green-400",
  "Neutral": "text-yellow-600 bg-yellow-100 dark:bg-yellow-900/30 dark:text-yellow-400",
  "Sell": "text-orange-600 bg-orange-100 dark:bg-orange-900/30 dark:text-orange-400",
  "Strong Sell": "text-red-700 bg-red-100 dark:bg-red-900/40 dark:text-red-300",
};

export default function OutlookBadge({ rating, className = "" }: Props) {
  const style = RATING_STYLES[rating] || RATING_STYLES["Neutral"];
  return (
    <span
      className={`text-xs font-bold px-3 py-1 rounded-full ${style} ${className}`}
    >
      {rating}
    </span>
  );
}
