import { useCallback, useState } from "react";
import { useFocusEffect } from "expo-router";

/** Loads when the screen opens and on pull-to-refresh. */
export function useRefresh(load: () => Promise<void>) {
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const run = useCallback(async () => {
    setRefreshing(true);
    try { await load(); setError(""); } catch (e) { setError((e as Error).message); }
    setRefreshing(false);
  }, [load]);
  useFocusEffect(useCallback(() => { void run(); }, [run]));
  return { refreshing, error, onRefresh: run };
}
