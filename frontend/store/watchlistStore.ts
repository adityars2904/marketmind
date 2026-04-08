"use client";

/**
 * Zustand store for watchlist.
 * - Symbols list is kept locally (persisted) for instant access.
 * - Server sync maintains a "Default" watchlist in DB via /api/v1/watchlists.
 * - All mutations (add/remove) hit the server optimistically.
 */
import { create } from "zustand";
import { persist } from "zustand/middleware";
import {
  fetchWatchlistsServer,
  createWatchlist,
  addWatchlistItem,
  removeWatchlistItem,
} from "@/lib/api";
import { getUserId } from "@/lib/userId";
import type { WatchlistServer } from "@/lib/types";

interface WatchlistState {
  symbols: string[];
  // Server-side watchlist state
  serverWatchlistId: number | null;
  serverItems: { id: number; symbol: string }[]; // item id + symbol for DELETE
  synced: boolean;

  addSymbol: (symbol: string) => void;
  removeSymbol: (symbol: string) => void;
  hasSymbol: (symbol: string) => boolean;
  clear: () => void;
  syncFromServer: () => Promise<void>;
}

export const useWatchlist = create<WatchlistState>()(
  persist(
    (set, get) => ({
      symbols: [],
      serverWatchlistId: null,
      serverItems: [],
      synced: false,

      hasSymbol: (symbol: string) => get().symbols.includes(symbol),

      clear: () => set({ symbols: [], serverItems: [] }),

      syncFromServer: async () => {
        try {
          const userId = getUserId();
          let lists: WatchlistServer[] = await fetchWatchlistsServer(userId);

          // Find or create a "Default" watchlist
          let defaultList = lists.find((l) => l.is_default) ?? lists[0];
          if (!defaultList) {
            defaultList = await createWatchlist(userId, "Default", true);
          }

          const serverSymbols = defaultList.items.map((i) => i.symbol);
          const serverItems = defaultList.items.map((i) => ({ id: i.id, symbol: i.symbol }));

          set({
            serverWatchlistId: defaultList.id,
            serverItems,
            symbols: serverSymbols,
            synced: true,
          });
        } catch (err) {
          console.warn("Watchlist server sync failed (using local):", err);
        }
      },

      addSymbol: (symbol: string) => {
        const state = get();
        if (state.symbols.includes(symbol)) return;

        // Optimistic local update
        set((s) => ({ symbols: [...s.symbols, symbol] }));

        // Server sync
        if (state.serverWatchlistId) {
          const sortOrder = state.symbols.length;
          addWatchlistItem(getUserId(), state.serverWatchlistId, symbol, sortOrder)
            .then((updatedList) => {
              const newItem = updatedList.items.find((i) => i.symbol === symbol);
              if (newItem) {
                set((s) => ({
                  serverItems: [...s.serverItems, { id: newItem.id, symbol }],
                }));
              }
            })
            .catch((err) => console.warn("Failed to sync addSymbol to server:", err));
        }
      },

      removeSymbol: (symbol: string) => {
        // Optimistic local update
        set((s) => ({
          symbols: s.symbols.filter((sym) => sym !== symbol),
          serverItems: s.serverItems.filter((i) => i.symbol !== symbol),
        }));

        // Server sync
        const state = get();
        const item = state.serverItems.find((i) => i.symbol === symbol);
        if (state.serverWatchlistId && item) {
          removeWatchlistItem(getUserId(), state.serverWatchlistId, item.id).catch((err) =>
            console.warn("Failed to sync removeSymbol to server:", err)
          );
        }
      },
    }),
    {
      name: "marketmind-watchlist",
      partialize: (state) => ({
        symbols: state.symbols,
        serverWatchlistId: state.serverWatchlistId,
        serverItems: state.serverItems,
      }),
    }
  )
);
