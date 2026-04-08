"use client";

/**
 * AppSync — mounts invisibly in the root layout.
 * On first render: syncs settings and watchlist from the server DB.
 * This is the single place where server state is hydrated.
 */
import { useEffect } from "react";
import { useSettings } from "@/store/settingsStore";
import { useWatchlist } from "@/store/watchlistStore";

export default function AppSync() {
  const syncSettings = useSettings((s) => s.syncFromServer);
  const syncWatchlist = useWatchlist((s) => s.syncFromServer);

  useEffect(() => {
    // Run both syncs in parallel on app mount
    Promise.allSettled([syncSettings(), syncWatchlist()]);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return null; // Renders nothing
}
