"use client";

/**
 * Theme store — syncs with next-themes.
 */
import { create } from "zustand";

interface ThemeState {
  theme: string;
  setTheme: (theme: string) => void;
}

export const useThemeStore = create<ThemeState>((set) => ({
  theme: "system",
  setTheme: (theme: string) => set({ theme }),
}));
