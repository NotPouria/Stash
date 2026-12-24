import { useEffect, useMemo, useRef, useSyncExternalStore } from 'react';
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

const listeners = new Set<() => void>();
let activeStartHandler: () => void = () => {};

function triggerStartPrecache() {
  activeStartHandler();
}

const INITIAL_SUPPORTED = isCacheApiSupported();

let snapshot: AssetPrecacheState = {
  supported: INITIAL_SUPPORTED,
  status: INITIAL_SUPPORTED ? 'idle' : 'unsupported',
  cached: 0,
  total: 0,
  percent: 0,
  startPrecache: triggerStartPrecache,
};

function emitSnapshot(
  next: Partial<Pick<AssetPrecacheState, 'status' | 'cached' | 'total'>>,
  onlyWhenPercentChanges = false,
) {
  const status = next.status ?? snapshot.status;
  const cached = next.cached ?? snapshot.cached;
  const total = next.total ?? snapshot.total;
  const percent = total > 0 ? Math.min(100, Math.round((cached / total) * 100)) : 0;

  if (
    status === snapshot.status &&
    total === snapshot.total &&
    (onlyWhenPercentChanges ? percent === snapshot.percent : cached === snapshot.cached)
  ) {
    return;
  }

  snapshot = {
    supported: snapshot.supported,
    status,
    cached,
    total,
    percent,
    startPrecache: triggerStartPrecache,
  };

  for (const listener of listeners) {
    listener();
  }
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getSnapshot(): AssetPrecacheState {
  return snapshot;
}

/**
 * Leaf-only subscriber hook so only the tiny Header badge and Settings card
 * re-render on icon precache progress — never the root App or active lists.
 */
export function useAssetPrecacheSnapshot(): AssetPrecacheState {
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}

/**
 * Side-effect-only precache coordinator mounted in App.
 * Holds zero React state so progress updates cause 0 root re-renders.
 */
export function useAssetPrecacheRunner(
  dataset: BuildsDataset | null,
  online: boolean,
): void {
  const supported = INITIAL_SUPPORTED;
  const urls = useMemo(
    () => (dataset ? collectDatasetImageUrls(dataset) : []),
    [dataset],
  );

  const abortRef = useRef<AbortController | null>(null);
  const runningRef = useRef(false);

  useEffect(() => {
    const runDownload = async () => {
      if (!supported || urls.length === 0 || runningRef.current) return;
      if (!online) {
        const { missing } = await inspectCachedAssets(urls);
        const count = urls.length - missing.length;
        emitSnapshot({
          cached: count,
          total: urls.length,
          status: missing.length === 0 ? 'ready' : 'paused',
        });
        return;
      }

      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;
      runningRef.current = true;
      emitSnapshot({ status: 'downloading', total: urls.length });

      try {
        const result = await precacheImageUrls(
          urls,
          (progress) => {
            emitSnapshot(
              { cached: progress.cached, total: progress.total },
              true,
            );
          },
          controller.signal,
        );

        if (!controller.signal.aborted) {
          emitSnapshot({
            cached: result.cached,
            total: result.total,
            status: result.cached >= result.total ? 'ready' : 'paused',
          });
        }
      } catch {
        if (!controller.signal.aborted) {
          emitSnapshot({ status: 'paused', total: urls.length });
        }
      } finally {
        runningRef.current = false;
      }
    };

    activeStartHandler = () => {
      void runDownload();
    };

    if (!supported || urls.length === 0) {
      emitSnapshot({ total: urls.length });
      return () => {
        activeStartHandler = () => {};
      };
    }

    let cancelled = false;
    let timerId: number | undefined;

    void inspectCachedAssets(urls).then(({ missing }) => {
      if (cancelled) return;
      const already = urls.length - missing.length;

      if (missing.length === 0) {
        emitSnapshot({ cached: already, total: urls.length, status: 'ready' });
        return;
      }

      if (!online) {
        emitSnapshot({ cached: already, total: urls.length, status: 'paused' });
        return;
      }

      emitSnapshot({ cached: already, total: urls.length });

      // Defer slightly so first paint and initial hero portraits stay 100% unblocked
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
      activeStartHandler = () => {};
    };
  }, [online, supported, urls]);
}
