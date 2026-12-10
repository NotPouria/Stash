import { useCallback, useEffect, useState } from 'react';
import { fetchBuilds } from '../services/buildsService';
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
  const [data, setData] = useState<BuildsDataset | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fromCache, setFromCache] = useState(false);

  const load = useCallback(async (forceNetwork: boolean) => {
    if (forceNetwork) {
      setRefreshing(true);
    } else {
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
    void load(false);
  }, [load]);

  const refresh = useCallback(async () => {
    await load(true);
  }, [load]);

  return { data, loading, refreshing, error, fromCache, refresh };
}
