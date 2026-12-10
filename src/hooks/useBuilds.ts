import { useCallback, useEffect, useState } from 'react';
import { fetchBuilds, getInitialCachedBuilds } from '../services/buildsService';
import type { BuildsDataset } from '../types/builds';

export interface UseBuildsState {
  data: BuildsDataset | null;
  loading: boolean;
  refreshing: boolean;
  error: string | null;
  fromCache: boolean;
  refresh: () => Promise<void>;
}

export function useBuilds(): UseBuildsState {
  const [initialCache] = useState<BuildsDataset | null>(() => getInitialCachedBuilds());
  const [data, setData] = useState<BuildsDataset | null>(initialCache);
  const [loading, setLoading] = useState(!initialCache);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fromCache, setFromCache] = useState(Boolean(initialCache));

  const load = useCallback(async (forceNetwork: boolean, silent = false) => {
    if (forceNetwork) {
      setRefreshing(true);
    } else if (!silent) {
      setLoading(true);
    }
    setError(null);

    try {
      const result = await fetchBuilds(forceNetwork);
      setData(result.dataset);
      setFromCache(result.fromCache);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load builds.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void load(false, Boolean(initialCache));
  }, [initialCache, load]);

  const refresh = useCallback(async () => {
    await load(true, false);
  }, [load]);

  return { data, loading, refreshing, error, fromCache, refresh };
}
