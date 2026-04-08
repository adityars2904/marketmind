"use client";

import { useEffect, useState } from "react";
import { fetchPortfolio, createPortfolioSnapshot, fetchWatchlistBulk } from "@/lib/api";
import { getUserId } from "@/lib/userId";
import { formatCurrency, formatPercent } from "@/lib/formatters";
import type { PortfolioSnapshot, WatchlistQuote } from "@/lib/types";

type HoldingWithPnL = PortfolioSnapshot & {
  currentPrice: number | null;
  pnl: number | null;
  pnlPct: number | null;
};

export default function PortfolioPage() {
  const [snapshots, setSnapshots] = useState<HoldingWithPnL[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({ symbol: "", quantity: "", average_cost: "", snapshot_date: new Date().toISOString().slice(0, 10) });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadPortfolio = async () => {
    setLoading(true);
    try {
      const userId = getUserId();
      const data = await fetchPortfolio(userId);

      if (data.length > 0) {
        const symbols = [...new Set(data.map((s) => s.symbol))];
        let quotes: WatchlistQuote[] = [];
        try { quotes = await fetchWatchlistBulk(symbols); } catch (_) {}

        const quoteMap = new Map(quotes.map((q) => [q.symbol, q.price]));
        const enriched: HoldingWithPnL[] = data.map((s) => {
          const price = quoteMap.get(s.symbol) ?? null;
          const pnl = price !== null ? (price - s.average_cost) * s.quantity : null;
          const pnlPct = price !== null ? ((price - s.average_cost) / s.average_cost) * 100 : null;
          return { ...s, currentPrice: price, pnl, pnlPct };
        });
        setSnapshots(enriched);
      } else {
        setSnapshots([]);
      }
    } catch (err) {
      console.error("Failed to load portfolio:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadPortfolio(); }, []);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.symbol || !form.quantity || !form.average_cost) return;
    setSubmitting(true);
    setError(null);
    try {
      const userId = getUserId();
      await createPortfolioSnapshot(userId, {
        symbol: form.symbol.toUpperCase().trim(),
        quantity: parseFloat(form.quantity),
        average_cost: parseFloat(form.average_cost),
        snapshot_date: form.snapshot_date,
      });
      setShowModal(false);
      setForm({ symbol: "", quantity: "", average_cost: "", snapshot_date: new Date().toISOString().slice(0, 10) });
      await loadPortfolio();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to add holding");
    } finally {
      setSubmitting(false);
    }
  };

  const totalValue = snapshots.reduce((sum, s) => sum + (s.currentPrice ?? s.average_cost) * s.quantity, 0);
  const totalPnL = snapshots.reduce((sum, s) => sum + (s.pnl ?? 0), 0);
  const totalCost = snapshots.reduce((sum, s) => sum + s.average_cost * s.quantity, 0);
  const totalPnLPct = totalCost > 0 ? (totalPnL / totalCost) * 100 : 0;

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      {/* Header */}
      <div className="flex items-start justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Portfolio</h1>
          <p className="text-sm text-[var(--muted)] mt-1">Track your holdings and P&amp;L in real time</p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          id="add-holding-btn"
          className="px-4 py-2 rounded-xl bg-[var(--accent)] text-white text-sm font-medium hover:opacity-90 transition-opacity flex items-center gap-2"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M12 5v14M5 12h14"/></svg>
          Add Holding
        </button>
      </div>

      {/* Summary cards */}
      {snapshots.length > 0 && (
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mb-8">
          <SummaryCard label="Total Value" value={formatCurrency(totalValue)} />
          <SummaryCard
            label="Total P&L"
            value={formatCurrency(totalPnL)}
            subValue={formatPercent(totalPnLPct)}
            positive={totalPnL >= 0}
          />
          <SummaryCard label="Positions" value={String(snapshots.length)} />
        </div>
      )}

      {/* Holdings table */}
      {loading ? (
        <div className="animate-pulse space-y-3">
          {[1,2,3].map((i) => <div key={i} className="h-16 bg-[var(--surface-alt)] rounded-xl" />)}
        </div>
      ) : snapshots.length === 0 ? (
        <div className="text-center py-20 border border-dashed border-[var(--border)] rounded-2xl">
          <div className="text-4xl mb-3">📈</div>
          <p className="text-[var(--muted)] text-sm mb-4">No holdings yet. Add your first position to track P&amp;L.</p>
          <button onClick={() => setShowModal(true)} className="text-[var(--accent)] hover:underline text-sm">
            + Add Holding
          </button>
        </div>
      ) : (
        <div className="border border-[var(--border)] rounded-2xl overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[var(--border)] bg-[var(--surface-alt)]">
                <th className="text-left px-4 py-3 font-medium text-[var(--muted)]">Symbol</th>
                <th className="text-right px-4 py-3 font-medium text-[var(--muted)]">Qty</th>
                <th className="text-right px-4 py-3 font-medium text-[var(--muted)]">Avg Cost</th>
                <th className="text-right px-4 py-3 font-medium text-[var(--muted)]">Current</th>
                <th className="text-right px-4 py-3 font-medium text-[var(--muted)]">P&amp;L</th>
                <th className="text-right px-4 py-3 font-medium text-[var(--muted)]">P&amp;L %</th>
                <th className="text-right px-4 py-3 font-medium text-[var(--muted)]">Value</th>
              </tr>
            </thead>
            <tbody>
              {snapshots.map((s) => (
                <tr key={s.id} className="border-b border-[var(--border)] last:border-b-0 hover:bg-[var(--surface-alt)] transition-colors">
                  <td className="px-4 py-3">
                    <a href={`/ticker/${s.symbol}`} className="font-semibold text-[var(--accent)] hover:underline">{s.symbol}</a>
                    <p className="text-xs text-[var(--muted)]">{s.snapshot_date}</p>
                  </td>
                  <td className="text-right px-4 py-3">{s.quantity.toLocaleString()}</td>
                  <td className="text-right px-4 py-3">{formatCurrency(s.average_cost)}</td>
                  <td className="text-right px-4 py-3">{s.currentPrice !== null ? formatCurrency(s.currentPrice) : <span className="text-[var(--muted)]">—</span>}</td>
                  <td className={`text-right px-4 py-3 font-medium ${(s.pnl ?? 0) >= 0 ? "text-emerald-500" : "text-red-500"}`}>
                    {s.pnl !== null ? formatCurrency(s.pnl) : "—"}
                  </td>
                  <td className={`text-right px-4 py-3 font-medium ${(s.pnlPct ?? 0) >= 0 ? "text-emerald-500" : "text-red-500"}`}>
                    {s.pnlPct !== null ? `${s.pnlPct >= 0 ? "+" : ""}${s.pnlPct.toFixed(2)}%` : "—"}
                  </td>
                  <td className="text-right px-4 py-3 font-medium">
                    {formatCurrency((s.currentPrice ?? s.average_cost) * s.quantity)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Add Holding Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
          <div className="bg-[var(--surface)] border border-[var(--border)] rounded-2xl w-full max-w-md shadow-2xl p-6">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-lg font-bold">Add Holding</h2>
              <button onClick={() => { setShowModal(false); setError(null); }} className="text-[var(--muted)] hover:text-[var(--foreground)]">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
              </button>
            </div>
            <form onSubmit={handleAdd} className="space-y-4">
              <FormField label="Symbol" id="holding-symbol">
                <input
                  id="holding-symbol"
                  type="text"
                  placeholder="e.g. AAPL, RELIANCE.NS"
                  value={form.symbol}
                  onChange={(e) => setForm({ ...form, symbol: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-[var(--border)] bg-[var(--surface-alt)] text-sm focus:outline-none focus:ring-1 focus:ring-[var(--accent)]"
                  required
                />
              </FormField>
              <div className="grid grid-cols-2 gap-3">
                <FormField label="Quantity" id="holding-qty">
                  <input
                    id="holding-qty"
                    type="number"
                    step="any"
                    min="0"
                    placeholder="10"
                    value={form.quantity}
                    onChange={(e) => setForm({ ...form, quantity: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-[var(--border)] bg-[var(--surface-alt)] text-sm focus:outline-none focus:ring-1 focus:ring-[var(--accent)]"
                    required
                  />
                </FormField>
                <FormField label="Avg Cost" id="holding-cost">
                  <input
                    id="holding-cost"
                    type="number"
                    step="any"
                    min="0"
                    placeholder="150.00"
                    value={form.average_cost}
                    onChange={(e) => setForm({ ...form, average_cost: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-[var(--border)] bg-[var(--surface-alt)] text-sm focus:outline-none focus:ring-1 focus:ring-[var(--accent)]"
                    required
                  />
                </FormField>
              </div>
              <FormField label="Date" id="holding-date">
                <input
                  id="holding-date"
                  type="date"
                  value={form.snapshot_date}
                  onChange={(e) => setForm({ ...form, snapshot_date: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-[var(--border)] bg-[var(--surface-alt)] text-sm focus:outline-none focus:ring-1 focus:ring-[var(--accent)]"
                  required
                />
              </FormField>
              {error && <p className="text-xs text-red-500">{error}</p>}
              <button
                type="submit"
                id="submit-holding-btn"
                disabled={submitting}
                className="w-full py-2.5 rounded-xl bg-[var(--accent)] text-white text-sm font-medium hover:opacity-90 transition-opacity disabled:opacity-50"
              >
                {submitting ? "Adding..." : "Add Holding"}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

function SummaryCard({ label, value, subValue, positive }: { label: string; value: string; subValue?: string; positive?: boolean }) {
  return (
    <div className="border border-[var(--border)] rounded-xl p-4 bg-[var(--surface-alt)]">
      <p className="text-xs text-[var(--muted)] mb-1">{label}</p>
      <p className={`text-xl font-bold ${positive === undefined ? "" : positive ? "text-emerald-500" : "text-red-500"}`}>{value}</p>
      {subValue && <p className={`text-xs mt-0.5 ${positive ? "text-emerald-500" : "text-red-500"}`}>{subValue}</p>}
    </div>
  );
}

function FormField({ label, id, children }: { label: string; id: string; children: React.ReactNode }) {
  return (
    <div>
      <label htmlFor={id} className="text-xs font-medium text-[var(--muted)] uppercase tracking-wider mb-1.5 block">{label}</label>
      {children}
    </div>
  );
}
