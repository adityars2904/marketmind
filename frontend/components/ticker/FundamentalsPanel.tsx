"use client";

/**
 * FundamentalsPanel — 5-tab panel for Valuation, Profitability, Growth, Balance Sheet, Analyst.
 */
import { useState } from "react";
import type { FundamentalsBlock, OHLCVBlock } from "@/lib/types";
import { formatRatio, formatPercent, formatCurrency, formatLargeNumber } from "@/lib/formatters";
import FinancialChartsPanel from "./FinancialChartsPanel";

type TabId = "valuation" | "profitability" | "growth" | "balance" | "analyst" | "financials";

const TABS: { id: TabId; label: string }[] = [
  { id: "valuation", label: "Valuation" },
  { id: "profitability", label: "Profitability" },
  { id: "growth", label: "Growth" },
  { id: "balance", label: "Balance Sheet" },
  { id: "analyst", label: "Analyst" },
  { id: "financials", label: "Financials" },
];

interface Props {
  fundamentals: FundamentalsBlock;
  ohlcv?: OHLCVBlock;
  currency?: string;
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between py-2 border-b border-[var(--border)] last:border-b-0">
      <span className="text-sm text-[var(--muted)]">{label}</span>
      <span className="text-sm font-medium">{value}</span>
    </div>
  );
}

export default function FundamentalsPanel({ fundamentals: f, ohlcv, currency = "USD" }: Props) {
  const [activeTab, setActiveTab] = useState<TabId>("valuation");

  const panels: Record<TabId, React.ReactNode> = {
    valuation: (
      <div>
        <Metric label="P/E (TTM)" value={formatRatio(f.pe_ratio)} />
        <Metric label="Forward P/E" value={formatRatio(f.forward_pe)} />
        <Metric label="PEG Ratio" value={formatRatio(f.peg_ratio)} />
        <Metric label="P/B" value={formatRatio(f.pb_ratio)} />
        <Metric label="P/S (TTM)" value={formatRatio(f.ps_ratio)} />
        <Metric label="EV/EBITDA" value={formatRatio(f.ev_ebitda)} />
        <Metric label="EPS (TTM)" value={formatCurrency(f.eps_ttm, currency)} />
        <Metric label="EPS (Forward)" value={formatCurrency(f.eps_forward, currency)} />
        <Metric label="Market Cap" value={formatLargeNumber(f.shares_outstanding && f.pe_ratio ? undefined : undefined)} />
        <Metric label="52W High" value={formatCurrency(f.high_52w, currency)} />
        <Metric label="52W Low" value={formatCurrency(f.low_52w, currency)} />
        <Metric label="Beta" value={formatRatio(f.beta)} />
      </div>
    ),
    profitability: (
      <div>
        <Metric label="Gross Margin" value={f.gross_margin != null ? formatPercent(f.gross_margin * 100) : "—"} />
        <Metric label="Operating Margin" value={f.operating_margin != null ? formatPercent(f.operating_margin * 100) : "—"} />
        <Metric label="Net Margin" value={f.net_margin != null ? formatPercent(f.net_margin * 100) : "—"} />
        <Metric label="ROE" value={f.roe != null ? formatPercent(f.roe * 100) : "—"} />
        <Metric label="ROA" value={f.roa != null ? formatPercent(f.roa * 100) : "—"} />
      </div>
    ),
    growth: (
      <div>
        <Metric label="Revenue (TTM)" value={formatLargeNumber(f.revenue_ttm)} />
        <Metric label="Revenue Growth (YoY)" value={f.revenue_growth_yoy != null ? formatPercent(f.revenue_growth_yoy * 100) : "—"} />
        <Metric label="Shares Outstanding" value={formatLargeNumber(f.shares_outstanding)} />
        <Metric label="Float Shares" value={formatLargeNumber(f.float_shares)} />
        <Metric label="Employees" value={f.employees != null ? f.employees.toLocaleString() : "—"} />
      </div>
    ),
    balance: (
      <div>
        <Metric label="Debt/Equity" value={formatRatio(f.debt_to_equity)} />
        <Metric label="Current Ratio" value={formatRatio(f.current_ratio)} />
        <Metric label="Payout Ratio" value={f.payout_ratio != null ? formatPercent(f.payout_ratio * 100) : "—"} />
        <Metric label="Dividend Yield" value={f.dividend_yield != null ? formatPercent(f.dividend_yield * 100) : "—"} />
        <Metric label="Dividend Rate" value={formatCurrency(f.dividend_rate, currency)} />
      </div>
    ),
    analyst: (
      <div>
        <Metric label="Rating" value={f.analyst_rating?.replace(/_/g, " ").toUpperCase() || "—"} />
        <Metric label="Analyst Count" value={f.analyst_count?.toString() || "—"} />
        <Metric label="Target (Mean)" value={formatCurrency(f.target_price_mean, currency)} />
        <Metric label="Target (High)" value={formatCurrency(f.target_price_high, currency)} />
        <Metric label="Target (Low)" value={formatCurrency(f.target_price_low, currency)} />
        <Metric label="Next Earnings" value={f.next_earnings_date || "—"} />
      </div>
    ),
    financials: (
      <FinancialChartsPanel
        revenue={f.annual_revenue || null}
        netIncome={f.annual_net_income || null}
        seasonality={ohlcv?.seasonality || null}
        drawdown={ohlcv?.drawdown_series || null}
        currency={currency}
      />
    ),
  };

  return (
    <div className="border border-[var(--border)] rounded-xl overflow-hidden">
      {/* Tab bar */}
      <div className="flex border-b border-[var(--border)] overflow-x-auto bg-[var(--surface-alt)]">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`px-4 py-3 text-sm font-medium whitespace-nowrap transition-colors ${
              activeTab === tab.id
                ? "text-[var(--accent)] border-b-2 border-[var(--accent)] bg-[var(--surface)]"
                : "text-[var(--muted)] hover:text-[var(--foreground)]"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab content */}
      <div className="p-4">{panels[activeTab]}</div>

      {/* Description */}
      {f.description && (
        <div className="px-4 pb-4 border-t border-[var(--border)] pt-3">
          <p className="text-xs text-[var(--muted)] leading-relaxed">{f.description}</p>
          <div className="flex gap-4 mt-2 text-xs text-[var(--muted)]">
            {f.sector && <span>Sector: <strong>{f.sector}</strong></span>}
            {f.industry && <span>Industry: <strong>{f.industry}</strong></span>}
            {f.website && (
              <a href={f.website} target="_blank" rel="noopener noreferrer" className="text-[var(--accent)] hover:underline">
                Website ↗
              </a>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
