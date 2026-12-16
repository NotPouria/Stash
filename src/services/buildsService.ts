import { getHeroAliases } from '../data/heroAliases';
import type { BuildsDataset } from '../types/builds';
import {
  fetchJsonWithTimeout,
  getRemoteDataUrl,
  isNativeApp,
  readNativeCachedJson,
  writeNativeCachedJson,
} from './native';
import { loadCachedBuilds, saveCachedBuilds } from './storage';

export interface BuildsFetchResult {
  dataset: BuildsDataset;
  fromCache: boolean;
}

function resolveBundledBuildsUrl(): string {
  return new URL('./data/builds.json', document.baseURI).toString();
}

function isValidDataset(parsed: unknown): parsed is BuildsDataset {
  if (!parsed || typeof parsed !== 'object') return false;
  const candidate = parsed as Partial<BuildsDataset>;
  return Array.isArray(candidate.heroes) && candidate.heroes.length > 0;
}

function hydrateAliases(dataset: BuildsDataset): BuildsDataset {
  return {
    ...dataset,
    heroes: dataset.heroes.map((hero) => ({
      ...hero,
      aliases: getHeroAliases(hero.shortName, hero.aliases),
    })),
  };
}

function parseTimestamp(iso?: string): number {
  const ts = iso ? Date.parse(iso) : NaN;
  return Number.isNaN(ts) ? 0 : ts;
}

function pickNewerDataset(
  a: BuildsDataset | null,
  b: BuildsDataset | null,
): BuildsDataset | null {
  if (!a) return b;
  if (!b) return a;
  if (a.source === 'stratz' && b.source !== 'stratz') return a;
  if (b.source === 'stratz' && a.source !== 'stratz') return b;
  return parseTimestamp(a.generatedAt) >= parseTimestamp(b.generatedAt) ? a : b;
}

async function fetchBundledBuilds(): Promise<BuildsDataset | null> {
  try {
    const response = await fetch(resolveBundledBuildsUrl(), { cache: 'default' });
    if (!response.ok) return null;
    const parsed: unknown = await response.json();
    return isValidDataset(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export function getInitialCachedBuilds(): BuildsDataset | null {
  const cached = loadCachedBuilds();
  return cached ? hydrateAliases(cached) : null;
}

/**
 * Loads the newest offline dataset available on native Android (comparing
 * previously synced Cache Storage vs. the builds.json bundled inside the APK).
 */
export async function getNativeOfflineBuilds(): Promise<BuildsDataset | null> {
  const [cachedRemote, bundled] = await Promise.all([
    readNativeCachedJson<BuildsDataset>('builds.json'),
    fetchBundledBuilds(),
  ]);
  const validRemote = isValidDataset(cachedRemote) ? cachedRemote : null;
  const best = pickNewerDataset(validRemote, bundled) ?? loadCachedBuilds();
  return best ? hydrateAliases(best) : null;
}

export async function fetchBuilds(forceNetwork = false): Promise<BuildsFetchResult> {
  if (isNativeApp()) {
    try {
      const remoteUrl = getRemoteDataUrl('builds.json', forceNetwork);
      const parsed = await fetchJsonWithTimeout<BuildsDataset>(remoteUrl, {
        timeoutMs: forceNetwork ? 15000 : 9000,
        forceNetwork,
      });

      if (!isValidDataset(parsed)) {
        throw new Error('Remote build dataset is empty or malformed.');
      }

      void writeNativeCachedJson('builds.json', parsed);
      saveCachedBuilds(parsed);
      return { dataset: hydrateAliases(parsed), fromCache: false };
    } catch (err) {
      const offline = await getNativeOfflineBuilds();
      if (offline) {
        return { dataset: offline, fromCache: true };
      }
      throw err instanceof Error ? err : new Error('Failed to load hero builds.');
    }
  }

  const url = resolveBundledBuildsUrl();

  try {
    const response = await fetch(url, {
      cache: forceNetwork ? 'reload' : 'default',
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status} loading builds.json`);
    }

    const parsed: unknown = await response.json();
    if (!isValidDataset(parsed)) {
      throw new Error('Build dataset is empty or malformed.');
    }

    const hydrated = hydrateAliases(parsed);
    saveCachedBuilds(hydrated);
    return { dataset: hydrated, fromCache: false };
  } catch (err) {
    const cached = loadCachedBuilds();
    if (cached) {
      return { dataset: hydrateAliases(cached), fromCache: true };
    }
    throw err instanceof Error ? err : new Error('Failed to load hero builds.');
  }
}
