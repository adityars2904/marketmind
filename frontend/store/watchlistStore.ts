"use client";

/**
 * Zustand store for watchlist — persisted to localStorage.
 */
import { create } from "zustand";
import { persist } from "zustand/middleware";

interface WatchlistState {
  symbols: string[];
  addSymbol: (symbol: string) => void;
  removeSymbol: (symbol: string) => void;
  hasSymbol: (symbol: string) => boolean;
  clear: () => void;
}

export const useWatchlist = create<WatchlistState>()(
  persist(
    (set, get) => ({
      symbols: [],
      addSymbol: (symbol: string) =>
        set((state) => ({
          symbols: state.symbols.includes(symbol)
            ? state.symbols
            : [...state.symbols, symbol],
        })),
      removeSymbol: (symbol: string) =>
        set((state) => ({
          symbols: state.symbols.filter((s) => s !== symbol),
        })),
      hasSymbol: (symbol: string) => get().symbols.includes(symbol),
      clear: () => set({ symbols: [] }),
    }),
    { name: "marketmind-watchlist" }
  )
);
