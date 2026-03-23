"use client";

/**
 * ComparisonTable — dedicated side-by-side metric table for two tickers.
 * Each row shows a metric label, the two values, and a colour-coded winner badge.
 */

interface MetricVerdict {
  metric: string;
  t1_value: string;
  t2_value: string;
  winner: string;
}

interface Props {
  t1Symbol: string;
  t2Symbol: string;
  verdicts: MetricVerdict[];
  winner: string;
  reasoning: string;
}

export default function ComparisonTable({
  t1Symbol,
  t2Symbol,
  verdicts,
  winner,
  reasoning,
}: Props) {
  return (
    <div className="border border-[var(--border)] rounded-xl overflow-hidden">
      {/* Header */}
      <div className="px-4 py-3 bg-[var(--surface-alt)] flex items-center justify-between">
        <h3 className="font-semibold text-sm">AI Comparison Verdict</h3>
        <span className="text-xs px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-400 font-semibold">
          Winner: {winner}
        </span>
      </div>

      {/* Reasoning */}
      <div className="px-4 py-3 border-b border-[var(--border)] text-sm text-[var(--muted)]">
        {reasoning}
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-[var(--border)] bg-[var(--surface-alt)]">
              <th className="text-left px-4 py-2 font-medium text-[var(--muted)]">
                Metric
              </th>
              <th className="text-right px-4 py-2 font-medium text-[var(--muted)]">
                {t1Symbol}
              </th>
              <th className="text-right px-4 py-2 font-medium text-[var(--muted)]">
                {t2Symbol}
              </th>
            </tr>
          </thead>
          <tbody>
            {verdicts.map((v) => {
              const t1Wins = v.winner === t1Symbol;
              const t2Wins = v.winner === t2Symbol;
              return (
                <tr
                  key={v.metric}
                  className="border-b border-[var(--border)] last:border-b-0"
                >
                  <td className="px-4 py-3 font-medium">{v.metric}</td>
                  <td
                    className={`text-right px-4 py-3 ${
                      t1Wins
                        ? "bg-emerald-500/10 text-emerald-400 font-semibold"
                        : "text-[var(--muted)]"
                    }`}
                  >
                    {v.t1_value}
                  </td>
                  <td
                    className={`text-right px-4 py-3 ${
                      t2Wins
                        ? "bg-emerald-500/10 text-emerald-400 font-semibold"
                        : "text-[var(--muted)]"
                    }`}
                  >
                    {v.t2_value}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
