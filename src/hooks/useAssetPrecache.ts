import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  collectDatasetImageUrls,
  inspectCachedAssets,
  isCacheApiSupported,
  precacheImageUrls,
} from '../services/assetPrecacher';
import type { BuildsDataset } from '../types/builds';

export type PrecacheStatus = 'idle' | 'downloading' | 'ready' | 'paused' | 'unsupported';

export interface AssetPrecacheState {
  supported: boolean;
  status: PrecacheStatus;
  cached: number;
  total: number;
  percent: number;
  startPrecache: () => void;
}

export function useAssetPrecache(
  dataset: BuildsDataset | null,
  online: boolean,
): AssetPrecacheState {
  const supported = isCacheApiSupported();
  const urls = useMemo(
    () => (dataset ? collectDatasetImageUrls(dataset) : []),
    [dataset],
  );

  const [status, setStatus] = useState<PrecacheStatus>(
    supported ? 'idle' : 'unsupported',
  );
  const [cached, setCached] = useState(0);
  const abortRef = useRef<AbortController | null>(null);
  const runningRef = useRef(false);

  const runDownload = useCallback(async () => {
    if (!supported || urls.length === 0 || runningRef.current) return;
    if (!online) {
      const { missing } = await inspectCachedAssets(urls);
      const count = urls.length - missing.length;
      setCached(count);
      setStatus(missing.length === 0 ? 'ready' : 'paused');
      return;
    }

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    runningRef.current = true;
    setStatus('downloading');

    try {
      const result = await precacheImageUrls(
        urls,
        (progress) => {
          setCached(progress.cached);
        },
        controller.signal,
      );

      if (!controller.signal.aborted) {
        setCached(result.cached);
        setStatus(result.cached >= result.total ? 'ready' : 'paused');
      }
    } catch {
      if (!controller.signal.aborted) {
        setStatus('paused');
      }
    } finally {
      runningRef.current = false;
    }
  }, [online, supported, urls]);

  useEffect(() => {
    if (!supported || urls.length === 0) return;

    let cancelled = false;
    let timerId: number | undefined;

    void inspectCachedAssets(urls).then(({ missing }) => {
      if (cancelled) return;
      const already = urls.length - missing.length;
      setCached(already);

      if (missing.length === 0) {
        setStatus('ready');
        return;
      }

      if (!online) {
        setStatus('paused');
        return;
      }

      timerId = window.setTimeout(() => {
        if (!cancelled) {
          void runDownload();
        }
      }, 1200);
    });

    return () => {
      cancelled = true;
      if (timerId !== undefined) window.clearTimeout(timerId);
      abortRef.current?.abort();
      runningRef.current = false;
    };
  }, [online, runDownload, supported, urls]);

  const total = urls.length;
  const percent = total > 0 ? Math.min(100, Math.round((cached / total) * 100)) : 0;

  return {
    supported,
    status,
    cached,
    total,
    percent,
    startPrecache: () => {
      void runDownload();
    },
  };
}
