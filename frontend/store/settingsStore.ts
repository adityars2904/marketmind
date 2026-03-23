"use client";

/**
 * Zustand store for user settings — persisted to localStorage.
 * Matches the UserSettings model with all 6 fields.
 */
import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { UserSettings } from "@/lib/types";

const DEFAULTS: UserSettings = {
  theme: "system",
  default_exchange: "GLOBAL",
  default_time_range: "1y",
  default_indicators: [],
  watchlist_view: "table",
  currency_display: "local",
  default_report_section: "thesis",
};

interface SettingsState extends UserSettings {
  updateSetting: <K extends keyof UserSettings>(key: K, value: UserSettings[K]) => void;
  resetToDefaults: () => void;
}

export const useSettings = create<SettingsState>()(
  persist(
    (set) => ({
      ...DEFAULTS,
      updateSetting: (key, value) => set({ [key]: value }),
      resetToDefaults: () => set(DEFAULTS),
    }),
    { name: "marketmind-settings" }
  )
);
