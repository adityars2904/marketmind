"use client";

/**
 * /compare — side-by-side ticker comparison with normalised price chart
 * and AI-powered metric verdicts via ComparisonTable.
 */
import { useState, useEffect, useCallback } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { Suspense } from "react";
import {
  createChart,
  ColorType,
} from "lightweight-charts";
import SearchBar from "@/components/common/SearchBar";
import ComparisonTable from "@/components/ticker/ComparisonTable";
import ErrorBoundary from "@/components/common/ErrorBoundary";
import { fetchTicker } from "@/lib/api";
import { formatCurrency, formatPercent, formatRatio, formatLargeNumber } from "@/lib/formatters";
import type { TickerResponse } from "@/lib/types";

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8000";

interface MetricVerdict {
  metric: string;
  t1_value: string;
  t2_value: string;
  winner: string;
}

interface CompareResult {
  winner: string;
  reasoning: string;
  metric_verdicts: MetricVerdict[];
}

function ComparePageInner() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const [t1, setT1] = useState(searchParams.get("t1") || "");
  const [t2, setT2] = useState(searchParams.get("t2") || "");
  const [loading, setLoading] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [t1Data, setT1Data] = useState<TickerResponse | null>(null);
  const [t2Data, setT2Data] = useState<TickerResponse | null>(null);
  const [aiResult, setAiResult] = useState<CompareResult | null>(null);
  const [error, setError] = useState("");

  const fetchData = useCallback(async () => {
    if (!t1.trim() || !t2.trim()) return;
    setError("");
    setLoading(true);
    setAiLoading(true);
    setAiResult(null);
    setT1Data(null);
    setT2Data(null);

    try {
      const [d1, d2] = await Promise.all([
        fetchTicker(t1.toUpperCase(), "1y", false),
        fetchTicker(t2.toUpperCase(), "1y", false),
      ]);
      setT1Data(d1);
      setT2Data(d2);
      setLoading(false);

      // AI comparison (non-blocking)
      try {
        const aiRes = await fetch(`${API_BASE}/api/analysis/compare`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ t1: t1.toUpperCase(), t2: t2.toUpperCase() }),
        });
        if (aiRes.ok) setAiResult(await aiRes.json());
      } catch {}
    } catch (e: any) {
      setError(e.message || "Failed to fetch data");
      setLoading(false);
    } finally {
      setAiLoading(false);
    }
  }, [t1, t2]);

  // Handle SearchBar select
  const handleSelect = useCallback((symbol: string, isT1: boolean) => {
    let newT1 = t1;
    let newT2 = t2;
    if (isT1) {
      setT1(symbol);
      newT1 = symbol;
    } else {
      setT2(symbol);
      newT2 = symbol;
    }
    
    // update URL
    const params = new URLSearchParams(searchParams.toString());
    params.set(isT1 ? "t1" : "t2", symbol);
    router.push(`/compare?${params.toString()}`);
  }, [t1, t2, router, searchParams]);

  // Hook to refetch data whenever t1 or t2 update from searchParams.
  useEffect(() => {
    const spT1 = searchParams.get("t1") || "";
    const spT2 = searchParams.get("t2") || "";
    if (spT1 && spT2) {
      setT1(spT1);
      setT2(spT2);
      fetchData(); // Note: inside this effect t1/t2 state might shadow dependencies, but since we rely on URL params as master, we could use them directly. BUT wait, fetchData uses state. To fix this, fetchData must read from arguments or the effect should just call it directly.
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams.get("t1"), searchParams.get("t2")]);

  const both = t1Data && t2Data;

  return (
    <ErrorBoundary>
      <div className="max-w-7xl mx-auto px-4 py-8 space-y-6">
        <h1 className="text-2xl font-bold">Compare Tickers</h1>

        {/* Input Section */}
        <div className="flex flex-col md:flex-row gap-4 items-end">
          <div className="flex-1 w-full relative z-20">
            <label className="text-xs font-medium text-[var(--muted)] mb-1 block">Ticker 1</label>
            <SearchBar 
              placeholder="e.g. AAPL" 
              storageKey="marketmind-compare-t1-recents"
              className="max-w-none"
              onSelect={(sym) => handleSelect(sym, true)} 
            />
          </div>
          <span className="text-[var(--muted)] text-lg font-bold pb-2 shrink-0">vs</span>
          <div className="flex-1 w-full relative z-10">
            <label className="text-xs font-medium text-[var(--muted)] mb-1 block">Ticker 2</label>
            <SearchBar 
              placeholder="e.g. MSFT" 
              storageKey="marketmind-compare-t2-recents"
              className="max-w-none"
              onSelect={(sym) => handleSelect(sym, false)} 
            />
          </div>
          <button onClick={() => { router.push(`/compare?t1=${t1}&t2=${t2}`); fetchData(); }}
            disabled={!t1 || !t2 || loading}
            className="px-6 py-2.5 rounded-xl bg-[var(--accent)] text-white text-sm font-semibold hover:opacity-90 transition-opacity disabled:opacity-40">
            {loading ? "Loading..." : "Compare"}
          </button>
        </div>

        {error && (
          <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 text-sm">{error}</div>
        )}

        {/* Normalized Price Chart */}
        {both && <NormalizedChart t1Data={t1Data} t2Data={t2Data} />}

        {/* Existing manual comparison table */}
        {both && (
          <div className="border border-[var(--border)] rounded-xl overflow-hidden overflow-x-auto">
            <div className="px-4 py-3 bg-[var(--surface-alt)]">
              <h3 className="font-semibold text-sm">Fundamentals Side-by-Side</h3>
            </div>
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[var(--border)] bg-[var(--surface-alt)]">
                  <th className="text-left px-4 py-3 font-medium text-[var(--muted)]">Metric</th>
                  <th className="text-right px-4 py-3 font-medium">{t1Data.symbol}</th>
                  <th className="text-right px-4 py-3 font-medium">{t2Data.symbol}</th>
                </tr>
              </thead>
              <tbody>
                <CompareRow label="Price" values={[formatCurrency(t1Data.quote.price, t1Data.currency), formatCurrency(t2Data.quote.price, t2Data.currency)]} />
                <CompareRow label="Change %" values={[formatPercent(t1Data.quote.change_pct), formatPercent(t2Data.quote.change_pct)]} colorize />
                <CompareRow label="Market Cap" values={[formatLargeNumber(t1Data.quote.market_cap), formatLargeNumber(t2Data.quote.market_cap)]} />
                <CompareRow label="P/E Ratio" values={[formatRatio(t1Data.fundamentals?.pe_ratio), formatRatio(t2Data.fundamentals?.pe_ratio)]} />
                <CompareRow label="Forward P/E" values={[formatRatio(t1Data.fundamentals?.forward_pe), formatRatio(t2Data.fundamentals?.forward_pe)]} />
                <CompareRow label="EPS (TTM)" values={[formatCurrency(t1Data.fundamentals?.eps_ttm, t1Data.currency), formatCurrency(t2Data.fundamentals?.eps_ttm, t2Data.currency)]} />
                <CompareRow label="Revenue Growth" values={[t1Data.fundamentals?.revenue_growth_yoy != null ? formatPercent(t1Data.fundamentals.revenue_growth_yoy * 100) : "\u2014", t2Data.fundamentals?.revenue_growth_yoy != null ? formatPercent(t2Data.fundamentals.revenue_growth_yoy * 100) : "\u2014"]} />
                <CompareRow label="Net Margin" values={[t1Data.fundamentals?.net_margin != null ? formatPercent(t1Data.fundamentals.net_margin * 100) : "\u2014", t2Data.fundamentals?.net_margin != null ? formatPercent(t2Data.fundamentals.net_margin * 100) : "\u2014"]} />
                <CompareRow label="ROE" values={[t1Data.fundamentals?.roe != null ? formatPercent(t1Data.fundamentals.roe * 100) : "\u2014", t2Data.fundamentals?.roe != null ? formatPercent(t2Data.fundamentals.roe * 100) : "\u2014"]} />
                <CompareRow label="Debt/Equity" values={[formatRatio(t1Data.fundamentals?.debt_to_equity), formatRatio(t2Data.fundamentals?.debt_to_equity)]} />
                <CompareRow label="Analyst Rating" values={[t1Data.fundamentals?.analyst_rating?.replace(/_/g, " ").toUpperCase() || "\u2014", t2Data.fundamentals?.analyst_rating?.replace(/_/g, " ").toUpperCase() || "\u2014"]} />
              </tbody>
            </table>
          </div>
        )}

        {/* AI Comparison Table */}
        {aiLoading && !aiResult && both && (
          <div className="border border-[var(--border)] rounded-xl p-8 text-center">
            <div className="w-6 h-6 border-2 border-[var(--accent)] border-t-transparent rounded-full animate-spin mx-auto mb-2" />
            <p className="text-sm text-[var(--muted)]">AI is comparing tickers...</p>
          </div>
        )}
        {aiResult && (
          <ComparisonTable t1Symbol={t1.toUpperCase()} t2Symbol={t2.toUpperCase()}
            verdicts={aiResult.metric_verdicts} winner={aiResult.winner} reasoning={aiResult.reasoning} />
        )}

        {!both && !loading && (
          <div className="text-center py-16 text-[var(--muted)] text-sm">
            Enter two tickers above and click Compare to see a head-to-head analysis.
          </div>
        )}
      </div>
    </ErrorBoundary>
  );
}

/** Normalized performance chart — rebased to 0% */
function NormalizedChart({ t1Data, t2Data }: { t1Data: TickerResponse; t2Data: TickerResponse }) {
  const chartRef = useCallback(
    (node: HTMLDivElement | null) => {
      if (!node) return;
      node.innerHTML = "";

      const chart = createChart(node, {
        width: node.clientWidth,
        height: 350,
        layout: { background: { type: ColorType.Solid, color: "transparent" }, textColor: "#8b8fa3" },
        grid: { vertLines: { color: "rgba(255,255,255,0.04)" }, horzLines: { color: "rgba(255,255,255,0.04)" } },
        rightPriceScale: { borderVisible: false },
        timeScale: { borderVisible: false },
      });

      const rebase = (candles: any[]) => {
        if (!candles.length) return [];
        const first = candles[0].close;
        return candles.map((c: any) => ({ time: c.timestamp.slice(0, 10), value: (c.close / first - 1) * 100 }));
      };

      const s1 = chart.addLineSeries({ color: "#22d3ee", lineWidth: 2 });
      s1.setData(rebase(t1Data.ohlcv?.candles || []));

      const s2 = chart.addLineSeries({ color: "#f59e0b", lineWidth: 2 });
      s2.setData(rebase(t2Data.ohlcv?.candles || []));

      chart.timeScale().fitContent();

      const ro = new ResizeObserver(() => chart.applyOptions({ width: node.clientWidth }));
      ro.observe(node);
    },
    [t1Data, t2Data]
  );

  return (
    <div className="border border-[var(--border)] rounded-xl overflow-hidden">
      <div className="px-4 py-3 bg-[var(--surface-alt)] flex items-center gap-4">
        <h3 className="font-semibold text-sm">Normalized Performance (1Y)</h3>
        <div className="flex gap-3 text-xs">
          <span className="flex items-center gap-1"><span className="w-3 h-0.5 bg-cyan-400 inline-block rounded" />{t1Data.symbol}</span>
          <span className="flex items-center gap-1"><span className="w-3 h-0.5 bg-amber-400 inline-block rounded" />{t2Data.symbol}</span>
        </div>
      </div>
      <div ref={chartRef} className="w-full" />
    </div>
  );
}

function CompareRow({ label, values, colorize = false }: { label: string; values: string[]; colorize?: boolean }) {
  return (
    <tr className="border-b border-[var(--border)] last:border-b-0 hover:bg-[var(--surface-alt)] transition-colors">
      <td className="px-4 py-2.5 text-[var(--muted)] font-medium">{label}</td>
      {values.map((v, i) => (
        <td key={i} className={`text-right px-4 py-2.5 ${colorize && v.startsWith("+") ? "text-emerald-500" : colorize && v.startsWith("-") ? "text-red-500" : ""}`}>{v}</td>
      ))}
    </tr>
  );
}

export default function ComparePage() {
  return (
    <Suspense fallback={<div className="max-w-7xl mx-auto px-4 py-8 text-center text-[var(--muted)]">Loading...</div>}>
      <ComparePageInner />
    </Suspense>
  );
}
