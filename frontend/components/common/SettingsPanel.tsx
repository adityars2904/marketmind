"use client";

/**
 * SettingsPanel — drawer-style settings panel.
 */
import { useState, useEffect } from "react";
import { useSettings } from "@/store/settingsStore";
import { patchSettings } from "@/lib/api";

interface Props {
  open: boolean;
  onClose: () => void;
}

const EXCHANGES = ["GLOBAL", "NSE", "BSE", "NASDAQ", "NYSE", "CRYPTO"] as const;
const TIME_RANGES = ["1d", "1wk", "1mo", "3mo", "6mo", "1y", "5y"] as const;
const INDICATORS = ["rsi", "macd", "bb", "ema_50", "ema_200", "vwap"] as const;
const THEMES = ["system", "light", "dark"] as const;
const WATCHLIST_VIEWS = ["table", "cards"] as const;
const CURRENCIES = ["local", "usd"] as const;

type Theme = (typeof THEMES)[number];
type WatchlistView = (typeof WATCHLIST_VIEWS)[number];
type CurrencyDisplay = (typeof CURRENCIES)[number];

export default function SettingsPanel({ open, onClose }: Props) {
  const settings = useSettings();
  const [theme, setTheme] = useState<Theme>(settings.theme as Theme);
  const [defaultExchange, setDefaultExchange] = useState(settings.default_exchange);
  const [defaultTimeRange, setDefaultTimeRange] = useState(settings.default_time_range);
  const [defaultIndicators, setDefaultIndicators] = useState<string[]>(settings.default_indicators);
  const [watchlistView, setWatchlistView] = useState<WatchlistView>(settings.watchlist_view as WatchlistView);
  const [currencyDisplay, setCurrencyDisplay] = useState<CurrencyDisplay>(settings.currency_display as CurrencyDisplay);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setTheme(settings.theme as Theme);
    setDefaultExchange(settings.default_exchange);
    setDefaultTimeRange(settings.default_time_range);
    setDefaultIndicators(settings.default_indicators);
    setWatchlistView(settings.watchlist_view as WatchlistView);
    setCurrencyDisplay(settings.currency_display as CurrencyDisplay);
  }, [settings]);

  const handleSave = async () => {
    setSaving(true);
    const updates = {
      theme,
      default_exchange: defaultExchange,
      default_time_range: defaultTimeRange,
      default_indicators: defaultIndicators,
      watchlist_view: watchlistView,
      currency_display: currencyDisplay,
    };
    try {
      await patchSettings(updates);
      useSettings.setState(updates);
      onClose();
    } catch (err) {
      console.error("Failed to save settings:", err);
    } finally {
      setSaving(false);
    }
  };

  const handleReset = () => {
    setTheme("system");
    setDefaultExchange("GLOBAL");
    setDefaultTimeRange("1y");
    setDefaultIndicators([]);
    setWatchlistView("table");
    setCurrencyDisplay("local");
  };

  const toggleIndicator = (ind: string) => {
    setDefaultIndicators((prev) =>
      prev.includes(ind) ? prev.filter((i) => i !== ind) : [...prev, ind]
    );
  };

  if (!open) return null;

  return (
    <>
      {/* Overlay */}
      <div className="fixed inset-0 bg-black/40 z-40" onClick={onClose} />

      {/* Drawer */}
      <div className="fixed right-0 top-0 h-full w-full max-w-md bg-[var(--surface)] border-l border-[var(--border)] z-50 overflow-y-auto shadow-2xl animate-slide-in">
        <div className="p-6 space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold">Settings</h2>
            <button onClick={onClose} className="text-[var(--muted)] hover:text-[var(--foreground)] p-1">
              <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M18 6 6 18" /><path d="m6 6 12 12" />
              </svg>
            </button>
          </div>

          {/* Theme */}
          <SettingGroup label="Theme">
            <div className="flex gap-2">
              {THEMES.map((t) => (
                <Pill key={t} label={t} active={theme === t} onClick={() => setTheme(t)} />
              ))}
            </div>
          </SettingGroup>

          {/* Default Exchange */}
          <SettingGroup label="Default Exchange">
            <div className="flex flex-wrap gap-2">
              {EXCHANGES.map((ex) => (
                <Pill key={ex} label={ex} active={defaultExchange === ex} onClick={() => setDefaultExchange(ex)} />
              ))}
            </div>
          </SettingGroup>

          {/* Default Time Range */}
          <SettingGroup label="Default Time Range">
            <div className="flex flex-wrap gap-2">
              {TIME_RANGES.map((r) => (
                <Pill key={r} label={r.toUpperCase()} active={defaultTimeRange === r} onClick={() => setDefaultTimeRange(r)} />
              ))}
            </div>
          </SettingGroup>

          {/* Default Indicators */}
          <SettingGroup label="Default Indicators">
            <div className="flex flex-wrap gap-2">
              {INDICATORS.map((ind) => (
                <Pill key={ind} label={ind.toUpperCase()} active={defaultIndicators.includes(ind)} onClick={() => toggleIndicator(ind)} />
              ))}
            </div>
          </SettingGroup>

          {/* Watchlist View */}
          <SettingGroup label="Watchlist View">
            <div className="flex gap-2">
              {WATCHLIST_VIEWS.map((v) => (
                <Pill key={v} label={v} active={watchlistView === v} onClick={() => setWatchlistView(v)} />
              ))}
            </div>
          </SettingGroup>

          {/* Currency Display */}
          <SettingGroup label="Currency Display">
            <div className="flex gap-2">
              {CURRENCIES.map((c) => (
                <Pill key={c} label={c.toUpperCase()} active={currencyDisplay === c} onClick={() => setCurrencyDisplay(c)} />
              ))}
            </div>
          </SettingGroup>

          {/* Actions */}
          <div className="flex gap-3 pt-4 border-t border-[var(--border)]">
            <button
              onClick={handleReset}
              className="flex-1 py-2.5 rounded-xl border border-[var(--border)] text-sm font-medium hover:bg-[var(--surface-alt)] transition-colors"
            >
              Reset to Defaults
            </button>
            <button
              onClick={handleSave}
              disabled={saving}
              className="flex-1 py-2.5 rounded-xl bg-[var(--accent)] text-white text-sm font-medium hover:opacity-90 transition-opacity disabled:opacity-50"
            >
              {saving ? "Saving..." : "Save"}
            </button>
          </div>
        </div>
      </div>
    </>
  );
}

function SettingGroup({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="text-xs font-medium text-[var(--muted)] uppercase tracking-wider mb-2 block">
        {label}
      </label>
      {children}
    </div>
  );
}

function Pill({ label, active, onClick }: { label: string; active: boolean; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className={`px-3 py-1.5 text-xs rounded-lg border transition-colors capitalize ${
        active
          ? "bg-[var(--accent)] text-white border-[var(--accent)]"
          : "border-[var(--border)] text-[var(--muted)] hover:text-[var(--foreground)]"
      }`}
    >
      {label}
    </button>
  );
}
