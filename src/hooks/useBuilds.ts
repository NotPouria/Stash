import { useCallback, useEffect, useRef, useState } from 'react';
import {
  fetchBuilds,
  getNativeOfflineBuilds,
  getWebCachedBuilds,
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

function isSameDataset(a: BuildsDataset | null, b: BuildsDataset): boolean {
  if (!a) return false;
  return (
    a.generatedAt === b.generatedAt &&
    a.patch === b.patch &&
    a.source === b.source &&
    a.heroes.length === b.heroes.length
  );
}

export function useBuilds(): UseBuildsState {
  const [data, setData] = useState<BuildsDataset | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fromCache, setFromCache] = useState(false);
  const dataRef = useRef<BuildsDataset | null>(null);

  const commitDataset = useCallback((next: BuildsDataset, cached: boolean) => {
    setFromCache(cached);
    if (!isSameDataset(dataRef.current, next)) {
      dataRef.current = next;
      setData(next);
    }
  }, []);

  const refresh = useCallback(async () => {
    setRefreshing(true);
    setError(null);
    try {
      const result = await fetchBuilds(true);
      commitDataset(result.dataset, result.fromCache);
    } catch (err) {
      if (!dataRef.current) {
        setError(err instanceof Error ? err.message : 'Unable to load builds.');
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [commitDataset]);

  useEffect(() => {
    let cancelled = false;
    let remoteResolved = false;

    const offlineLoader = isNativeApp()
      ? getNativeOfflineBuilds()
      : getWebCachedBuilds();

    void offlineLoader.then((offline) => {
      if (cancelled || remoteResolved || !offline) return;
      commitDataset(offline, true);
      setLoading(false);
    });

    const isOfflineNow =
      typeof navigator !== 'undefined' && navigator.onLine === false;

    if (isOfflineNow) {
      void offlineLoader.then((offline) => {
        if (cancelled) return;
        if (!offline && !dataRef.current) {
          setError('Unable to load builds while offline.');
        }
        setLoading(false);
      });
      return () => {
        cancelled = true;
      };
    }

    // Revalidate in background without re-parsing offline copies a second time on error
    void fetchBuilds(false, { fallbackToOffline: false })
      .then((result) => {
        if (cancelled) return;
        remoteResolved = true;
        commitDataset(result.dataset, result.fromCache);
        setLoading(false);
      })
      .catch(async (err) => {
        if (cancelled) return;
        const offline = await offlineLoader;
        if (cancelled) return;
        if (offline) {
          commitDataset(offline, true);
        } else if (!dataRef.current) {
          setError(
            err instanceof Error ? err.message : 'Unable to load builds.',
          );
        }
        setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [commitDataset]);

  return { data, loading, refreshing, error, fromCache, refresh };
}
