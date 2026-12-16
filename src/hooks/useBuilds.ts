import { useCallback, useEffect, useState } from 'react';
import {
  fetchBuilds,
  getInitialCachedBuilds,
  getNativeOfflineBuilds,
} from '../services/buildsService';
import { isNativeApp } from '../services/native';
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
  // Instant 0ms startup from localStorage cache when available, then revalidate silently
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
    if (!isNativeApp()) {
      void load(false, Boolean(initialCache));
      return;
    }

    // Native APK: load bundled/cached builds immediately (~40ms, works 100% offline on first launch),
    // then silently check GitHub Pages in the background for today's fresh daily update.
    let cancelled = false;
    let remoteResolved = false;

    void getNativeOfflineBuilds().then((offline) => {
      if (cancelled || remoteResolved || !offline) return;
      setData(offline);
      setFromCache(true);
      setLoading(false);
    });

    void fetchBuilds(false)
      .then((result) => {
        if (cancelled) return;
        remoteResolved = true;
        setData(result.dataset);
        setFromCache(result.fromCache);
        setLoading(false);
      })
      .catch((err) => {
        if (cancelled) return;
        setError((prev) =>
          prev ?? (err instanceof Error ? err.message : 'Unable to load builds.'),
        );
        setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [initialCache, load]);

  const refresh = useCallback(async () => {
    await load(true, false);
  }, [load]);

  return { data, loading, refreshing, error, fromCache, refresh };
}
