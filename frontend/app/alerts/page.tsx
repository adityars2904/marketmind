"use client";

import { useEffect, useState } from "react";
import { fetchAlerts, createAlert } from "@/lib/api";
import { getUserId } from "@/lib/userId";
import type { PriceAlert } from "@/lib/types";
import { formatCurrency } from "@/lib/formatters";

export default function AlertsPage() {
  const [alerts, setAlerts] = useState<PriceAlert[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({ symbol: "", condition: "above" as "above" | "below", target_price: "" });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadAlerts = async () => {
    setLoading(true);
    try {
      const data = await fetchAlerts(getUserId());
      // Sort: untriggered first, then by creation date desc
      data.sort((a, b) => {
        if (a.is_triggered !== b.is_triggered) return a.is_triggered ? 1 : -1;
        return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
      });
      setAlerts(data);
    } catch (err) {
      console.error("Failed to load alerts:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadAlerts(); }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.symbol || !form.target_price) return;
    setSubmitting(true);
    setError(null);
    try {
      await createAlert(getUserId(), {
        symbol: form.symbol.toUpperCase().trim(),
        condition: form.condition,
        target_price: parseFloat(form.target_price),
      });
      setShowModal(false);
      setForm({ symbol: "", condition: "above", target_price: "" });
      await loadAlerts();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to create alert");
    } finally {
      setSubmitting(false);
    }
  };

  const activeAlerts = alerts.filter((a) => !a.is_triggered);
  const triggeredAlerts = alerts.filter((a) => a.is_triggered);

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      {/* Header */}
      <div className="flex items-start justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Price Alerts</h1>
          <p className="text-sm text-[var(--muted)] mt-1">Get notified when a symbol crosses your target price</p>
        </div>
        <button
          id="create-alert-btn"
          onClick={() => setShowModal(true)}
          className="px-4 py-2 rounded-xl bg-[var(--accent)] text-white text-sm font-medium hover:opacity-90 transition-opacity flex items-center gap-2"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M12 5v14M5 12h14"/></svg>
          New Alert
        </button>
      </div>

      {loading ? (
        <div className="animate-pulse space-y-3">
          {[1,2,3].map((i) => <div key={i} className="h-20 bg-[var(--surface-alt)] rounded-xl" />)}
        </div>
      ) : alerts.length === 0 ? (
        <div className="text-center py-20 border border-dashed border-[var(--border)] rounded-2xl">
          <div className="text-4xl mb-3">🔔</div>
          <p className="text-[var(--muted)] text-sm mb-4">No alerts set. Create your first price alert.</p>
          <button onClick={() => setShowModal(true)} className="text-[var(--accent)] hover:underline text-sm">
            + New Alert
          </button>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Active Alerts */}
          {activeAlerts.length > 0 && (
            <section>
              <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--muted)] mb-3">
                Active — {activeAlerts.length}
              </h2>
              <div className="space-y-2">
                {activeAlerts.map((alert) => (
                  <AlertCard key={alert.id} alert={alert} />
                ))}
              </div>
            </section>
          )}

          {/* Triggered Alerts */}
          {triggeredAlerts.length > 0 && (
            <section>
              <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--muted)] mb-3">
                Triggered — {triggeredAlerts.length}
              </h2>
              <div className="space-y-2">
                {triggeredAlerts.map((alert) => (
                  <AlertCard key={alert.id} alert={alert} />
                ))}
              </div>
            </section>
          )}
        </div>
      )}

      {/* Create Alert Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
          <div className="bg-[var(--surface)] border border-[var(--border)] rounded-2xl w-full max-w-md shadow-2xl p-6">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-lg font-bold">New Price Alert</h2>
              <button onClick={() => { setShowModal(false); setError(null); }} className="text-[var(--muted)] hover:text-[var(--foreground)]">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
              </button>
            </div>
            <form onSubmit={handleCreate} className="space-y-5">
              <div>
                <label htmlFor="alert-symbol" className="text-xs font-medium text-[var(--muted)] uppercase tracking-wider mb-1.5 block">Symbol</label>
                <input
                  id="alert-symbol"
                  type="text"
                  placeholder="e.g. AAPL, NIFTY50.NS"
                  value={form.symbol}
                  onChange={(e) => setForm({ ...form, symbol: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-[var(--border)] bg-[var(--surface-alt)] text-sm focus:outline-none focus:ring-1 focus:ring-[var(--accent)]"
                  required
                />
              </div>

              <div>
                <label className="text-xs font-medium text-[var(--muted)] uppercase tracking-wider mb-1.5 block">Condition</label>
                <div className="flex rounded-lg border border-[var(--border)] overflow-hidden">
                  {(["above", "below"] as const).map((cond) => (
                    <button
                      key={cond}
                      type="button"
                      id={`alert-condition-${cond}`}
                      onClick={() => setForm({ ...form, condition: cond })}
                      className={`flex-1 py-2 text-sm font-medium transition-colors capitalize ${
                        form.condition === cond
                          ? cond === "above"
                            ? "bg-emerald-500/20 text-emerald-500 border-emerald-500/30"
                            : "bg-red-500/20 text-red-500 border-red-500/30"
                          : "bg-[var(--surface-alt)] text-[var(--muted)] hover:text-[var(--foreground)]"
                      }`}
                    >
                      {cond === "above" ? "▲ Above" : "▼ Below"}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label htmlFor="alert-price" className="text-xs font-medium text-[var(--muted)] uppercase tracking-wider mb-1.5 block">Target Price</label>
                <input
                  id="alert-price"
                  type="number"
                  step="any"
                  min="0"
                  placeholder="250.00"
                  value={form.target_price}
                  onChange={(e) => setForm({ ...form, target_price: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-[var(--border)] bg-[var(--surface-alt)] text-sm focus:outline-none focus:ring-1 focus:ring-[var(--accent)]"
                  required
                />
              </div>

              {error && <p className="text-xs text-red-500">{error}</p>}

              <button
                type="submit"
                id="submit-alert-btn"
                disabled={submitting}
                className="w-full py-2.5 rounded-xl bg-[var(--accent)] text-white text-sm font-medium hover:opacity-90 transition-opacity disabled:opacity-50"
              >
                {submitting ? "Creating..." : "Create Alert"}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

function AlertCard({ alert }: { alert: PriceAlert }) {
  const isAbove = alert.condition === "above";
  return (
    <div className={`flex items-center justify-between px-4 py-3 rounded-xl border transition-colors ${
      alert.is_triggered
        ? "border-[var(--border)] bg-[var(--surface-alt)] opacity-60"
        : "border-[var(--border)] bg-[var(--surface)] hover:bg-[var(--surface-alt)]"
    }`}>
      <div className="flex items-center gap-3">
        <span className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold ${
          alert.is_triggered
            ? "bg-slate-500/10 text-slate-500"
            : isAbove
              ? "bg-emerald-500/10 text-emerald-500"
              : "bg-red-500/10 text-red-500"
        }`}>
          {isAbove ? "▲" : "▼"}
        </span>
        <div>
          <a href={`/ticker/${alert.symbol}`} className="font-semibold text-[var(--accent)] hover:underline text-sm">
            {alert.symbol}
          </a>
          <p className="text-xs text-[var(--muted)]">
            {alert.condition} {formatCurrency(alert.target_price)}
          </p>
        </div>
      </div>
      <div className="text-right">
        {alert.is_triggered ? (
          <span className="inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-500 font-medium">
            ✓ Triggered
          </span>
        ) : (
          <span className="inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full bg-blue-500/10 text-blue-500 font-medium">
            ● Active
          </span>
        )}
        <p className="text-xs text-[var(--muted)] mt-1">
          {new Date(alert.created_at).toLocaleDateString()}
        </p>
      </div>
    </div>
  );
}
