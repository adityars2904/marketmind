"use client";

/**
 * Zustand store for user settings.
 * - Local state persisted to localStorage for instant reads.
 * - syncFromServer() loads from DB on mount and merges in.
 * - save() PATCHes the DB and updates local state atomically.
 */
import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { UserSettings } from "@/lib/types";
import { fetchSettings, patchSettings } from "@/lib/api";
import { getUserId } from "@/lib/userId";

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
  synced: boolean;
  saving: boolean;
  updateSetting: <K extends keyof UserSettings>(key: K, value: UserSettings[K]) => void;
  resetToDefaults: () => void;
  syncFromServer: () => Promise<void>;
  save: (updates: Partial<UserSettings>) => Promise<void>;
}

export const useSettings = create<SettingsState>()(
  persist(
    (set) => ({
      ...DEFAULTS,
      synced: false,
      saving: false,

      updateSetting: (key, value) => set({ [key]: value }),
      resetToDefaults: () => set(DEFAULTS),

      syncFromServer: async () => {
        try {
          const userId = getUserId();
          const remote = await fetchSettings(userId);
          set({
            theme: remote.theme as UserSettings["theme"],
            default_exchange: remote.default_exchange,
            default_time_range: remote.default_time_range,
            default_indicators: remote.default_indicators,
            watchlist_view: remote.watchlist_view as UserSettings["watchlist_view"],
            currency_display: remote.currency_display as UserSettings["currency_display"],
            default_report_section: remote.default_report_section,
            synced: true,
          });
        } catch (err) {
          console.warn("Settings sync failed (using local):", err);
        }
      },

      save: async (updates: Partial<UserSettings>) => {
        set({ saving: true });
        try {
          const userId = getUserId();
          const remote = await patchSettings(userId, updates);
          set({
            theme: remote.theme as UserSettings["theme"],
            default_exchange: remote.default_exchange,
            default_time_range: remote.default_time_range,
            default_indicators: remote.default_indicators,
            watchlist_view: remote.watchlist_view as UserSettings["watchlist_view"],
            currency_display: remote.currency_display as UserSettings["currency_display"],
            default_report_section: remote.default_report_section,
          });
        } finally {
          set({ saving: false });
        }
      },
    }),
    { name: "marketmind-settings" }
  )
);
