import type { BuildsDataset, ItemPhases } from '../types/builds';
import { isNativeApp } from './native';

export const IMAGE_CACHE_NAME = 'stash-valve-cdn-images';
const BATCH_SIZE = 6;
const BATCH_DELAY_MS = 25;

export interface PrecacheProgress {
  cached: number;
  total: number;
  failed: number;
}

function collectPhaseUrls(phases: ItemPhases | undefined, out: Set<string>): void {
  if (!phases) return;
  for (const list of [
    phases.starting,
    phases.early,
    phases.core,
    phases.late,
    phases.situational,
  ]) {
    if (!Array.isArray(list)) continue;
    for (const item of list) {
      if (item?.iconUrl) out.add(item.iconUrl);
    }
  }
}

/**
 * Collects all unique Valve CDN image URLs in priority order:
 * 1) Hero portraits (home grid)
 * 2) Item icons (most visible inside hero detail)
 * 3) Ability icons (skill build 1-18)
 */
export function collectDatasetImageUrls(dataset: BuildsDataset): string[] {
  const heroes = new Set<string>();
  const items = new Set<string>();
  const abilities = new Set<string>();

  for (const hero of dataset.heroes) {
    if (hero.iconUrl) heroes.add(hero.iconUrl);
    for (const ab of hero.abilities ?? []) {
      if (ab?.iconUrl) abilities.add(ab.iconUrl);
    }
    for (const pos of Object.values(hero.positions ?? {})) {
      if (!pos) continue;
      collectPhaseUrls(pos.items, items);
      for (const path of pos.buildPaths ?? []) {
        collectPhaseUrls(path.items, items);
      }
      for (const group of pos.neutralItems ?? []) {
        for (const ni of group.items ?? []) {
          if (ni?.iconUrl) items.add(ni.iconUrl);
        }
      }
    }
  }

  return [...heroes, ...items, ...abilities];
}

export function isCacheApiSupported(): boolean {
  return typeof window !== 'undefined' && 'caches' in window;
}

export async function inspectCachedAssets(
  urls: string[],
): Promise<{ cachedSet: Set<string>; missing: string[] }> {
  if (!isCacheApiSupported() || urls.length === 0) {
    return { cachedSet: new Set(), missing: urls };
  }
  try {
    const cache = await window.caches.open(IMAGE_CACHE_NAME);
    const keys = await cache.keys();
    const cachedSet = new Set(keys.map((req) => req.url));
    const missing = urls.filter((u) => !cachedSet.has(u));
    return { cachedSet, missing };
  } catch {
    return { cachedSet: new Set(), missing: urls };
  }
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

export async function precacheImageUrls(
  urls: string[],
  onProgress: (progress: PrecacheProgress) => void,
  signal?: AbortSignal,
): Promise<PrecacheProgress> {
  const total = urls.length;
  if (!isCacheApiSupported() || total === 0) {
    return { cached: 0, total, failed: 0 };
  }

  const cache = await window.caches.open(IMAGE_CACHE_NAME);
  const { missing } = await inspectCachedAssets(urls);
  let cached = total - missing.length;
  let failed = 0;

  onProgress({ cached, total, failed });
  if (missing.length === 0) {
    return { cached, total, failed };
  }

  for (let i = 0; i < missing.length; i += BATCH_SIZE) {
    if (signal?.aborted || (typeof navigator !== 'undefined' && !navigator.onLine)) {
      break;
    }

    const chunk = missing.slice(i, i + BATCH_SIZE);
    await Promise.all(
      chunk.map(async (url) => {
        if (signal?.aborted) return;
        try {
          if (isNativeApp()) {
            const response = await fetch(url, {
              mode: 'cors',
              cache: 'no-store',
              signal,
            });
            if (response.ok) {
              // Full PNG bytes are already persisted on native disk by DotaIconCacheWebViewClient;
              // store a tiny marker in Cache Storage so progress inspection stays instant with zero duplication.
              await cache.put(url, new Response('1', { status: 200 }));
              cached += 1;
            } else {
              failed += 1;
            }
          } else {
            const response = await fetch(url, {
              mode: 'no-cors',
              cache: 'force-cache',
              signal,
            });
            if (response.type === 'opaque' || response.ok) {
              await cache.put(url, response);
              cached += 1;
            } else {
              failed += 1;
            }
          }
        } catch {
          failed += 1;
        }
      }),
    );

    onProgress({ cached, total, failed });
    if (i + BATCH_SIZE < missing.length && !signal?.aborted) {
      await sleep(BATCH_DELAY_MS);
    }
  }

  return { cached, total, failed };
}
