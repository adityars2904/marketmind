"use client";

/**
 * AIAnalysisPanel — displays Gemini-generated analysis with bull/bear cases, outlook, and risks.
 */
import { useState } from "react";
import type { AIAnalysisBlock } from "@/lib/types";
import OutlookBadge from "@/components/common/OutlookBadge";
import { formatDate } from "@/lib/formatters";

interface Props {
  analysis: AIAnalysisBlock | null;
  loading?: boolean;
  onRefresh?: () => void;
}

export default function AIAnalysisPanel({ analysis, loading = false, onRefresh }: Props) {
  const [expanded, setExpanded] = useState(true);

  if (loading) {
    return (
      <div className="border border-[var(--border)] rounded-xl p-6">
        <div className="flex items-center gap-3">
          <div className="w-6 h-6 border-2 border-[var(--accent)] border-t-transparent rounded-full animate-spin" />
          <span className="text-sm text-[var(--muted)]">Generating AI analysis...</span>
        </div>
      </div>
    );
  }

  if (!analysis) {
    return (
      <div className="border border-[var(--border)] rounded-xl p-6 text-center">
        <p className="text-[var(--muted)] text-sm">AI analysis not available</p>
        {onRefresh && (
          <button
            onClick={onRefresh}
            className="mt-2 text-sm text-[var(--accent)] hover:underline"
          >
            Generate Analysis
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="border border-[var(--border)] rounded-xl overflow-hidden">
      {/* Header */}
      <div
        className="flex items-center justify-between px-4 py-3 bg-[var(--surface-alt)] cursor-pointer"
        onClick={() => setExpanded(!expanded)}
      >
        <div className="flex items-center gap-3">
          <span className="text-lg">🤖</span>
          <h3 className="font-semibold text-sm">AI Analysis</h3>
          <OutlookBadge rating={analysis.outlook_rating} />
        </div>
        <div className="flex items-center gap-2">
          <span className="text-[10px] text-[var(--muted)]">
            {analysis.model} · {formatDate(analysis.generated_at)}
          </span>
          {onRefresh && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                onRefresh();
              }}
              className="text-[var(--muted)] hover:text-[var(--foreground)] p-1"
              title="Refresh analysis"
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8" />
                <path d="M21 3v5h-5" />
              </svg>
            </button>
          )}
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            className={`transition-transform ${expanded ? "rotate-180" : ""}`}
          >
            <path d="M6 9l6 6 6-6" />
          </svg>
        </div>
      </div>

      {expanded && (
        <div className="p-4 space-y-4">
          {/* Summary */}
          <p className="text-sm leading-relaxed">{analysis.summary}</p>

          {/* Price Action */}
          <div className="text-sm">
            <span className="font-medium text-[var(--muted)]">Price Action: </span>
            {analysis.price_action}
          </div>

          {/* Bull / Bear grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-emerald-50 dark:bg-emerald-900/10 rounded-lg p-3">
              <h4 className="text-xs font-bold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider mb-2">
                Bull Case
              </h4>
              <ul className="space-y-1.5">
                {analysis.bull_case.map((point, i) => (
                  <li key={i} className="text-sm flex gap-2">
                    <span className="text-emerald-500">▲</span>
                    {point}
                  </li>
                ))}
              </ul>
            </div>

            <div className="bg-red-50 dark:bg-red-900/10 rounded-lg p-3">
              <h4 className="text-xs font-bold text-red-600 dark:text-red-400 uppercase tracking-wider mb-2">
                Bear Case
              </h4>
              <ul className="space-y-1.5">
                {analysis.bear_case.map((point, i) => (
                  <li key={i} className="text-sm flex gap-2">
                    <span className="text-red-500">▼</span>
                    {point}
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Key Risks */}
          <div>
            <h4 className="text-xs font-bold text-[var(--muted)] uppercase tracking-wider mb-2">Key Risks</h4>
            <ul className="space-y-1">
              {analysis.key_risks.map((risk, i) => (
                <li key={i} className="text-sm flex gap-2">
                  <span className="text-amber-500">⚠</span>
                  {risk}
                </li>
              ))}
            </ul>
          </div>

          {/* Outlook */}
          <div className="flex items-center gap-3 pt-2 border-t border-[var(--border)]">
            <OutlookBadge rating={analysis.outlook_rating} />
            <span className="text-sm text-[var(--muted)]">{analysis.outlook_rationale}</span>
          </div>
        </div>
      )}
    </div>
  );
}
