import { getHeroAliases } from '../data/heroAliases';
import type { BuildsDataset } from '../types/builds';
import {
  fetchJsonTextWithTimeout,
  getApkBuildStamp,
  getRemoteDataUrl,
  isNativeApp,
  readNativeCachedEntry,
  writeNativeCachedText,
} from './native';

export interface BuildsFetchResult {
  dataset: BuildsDataset;
  fromCache: boolean;
}

export interface FetchBuildsOptions {
  fallbackToOffline?: boolean;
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

function parseTimestamp(iso?: string | null): number {
  const ts = iso ? Date.parse(iso) : NaN;
  return Number.isNaN(ts) ? 0 : ts;
}

function isCachedMetaStrictlyNewer(
  cachedMeta: { generatedAt: string | null; source: string | null },
  bundled: BuildsDataset,
): boolean {
  if (cachedMeta.source === 'stratz' && bundled.source !== 'stratz') return true;
  if (bundled.source === 'stratz' && cachedMeta.source !== 'stratz') return false;
  return parseTimestamp(cachedMeta.generatedAt) > parseTimestamp(bundled.generatedAt);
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

/**
 * Reads previously cached builds.json from Cache Storage on Web PWA (~40ms)
 * without touching the 5MB localStorage quota.
 */
export async function getWebCachedBuilds(): Promise<BuildsDataset | null> {
  if (typeof window === 'undefined' || !('caches' in window)) {
    return null;
  }
  try {
    const match = await window.caches.match(resolveBundledBuildsUrl());
    if (!match) return null;
    const parsed: unknown = await match.json();
    return isValidDataset(parsed) ? hydrateAliases(parsed) : null;
  } catch {
    return null;
  }
}

/**
 * Loads the newest offline dataset available on native Android without parsing
 * both 13.5MB builds.json copies into RAM simultaneously.
 */
export async function getNativeOfflineBuilds(): Promise<BuildsDataset | null> {
  const cachedEntry = await readNativeCachedEntry('builds.json');
  const currentBuild = getApkBuildStamp();

  // Fast path: cached remote data was synced on this same APK build, so it is guaranteed >= bundled
  if (
    cachedEntry &&
    cachedEntry.meta.source === 'stratz' &&
    (!currentBuild || cachedEntry.meta.apkBuild === currentBuild)
  ) {
    try {
      const parsed: unknown = await cachedEntry.response.json();
      if (isValidDataset(parsed)) {
        return hydrateAliases(parsed);
      }
    } catch {
      // Fall through to bundled APK copy
    }
  }

  // No cached copy yet: parse only the bundled APK builds.json
  if (!cachedEntry) {
    const bundled = await fetchBundledBuilds();
    return bundled ? hydrateAliases(bundled) : null;
  }

  // APK was upgraded or legacy cache has no headers: parse bundled first,
  // and only parse the older cached body if its metadata header is strictly newer
  const bundled = await fetchBundledBuilds();
  if (
    bundled &&
    cachedEntry.meta.generatedAt &&
    !isCachedMetaStrictlyNewer(cachedEntry.meta, bundled)
  ) {
    return hydrateAliases(bundled);
  }

  try {
    const parsedCached: unknown = await cachedEntry.response.json();
    if (isValidDataset(parsedCached)) {
      if (!bundled) return hydrateAliases(parsedCached);
      const useCached = isCachedMetaStrictlyNewer(
        { generatedAt: parsedCached.generatedAt, source: parsedCached.source },
        bundled,
      );
      return hydrateAliases(useCached ? parsedCached : bundled);
    }
  } catch {
    // Ignore corrupt cache
  }

  return bundled ? hydrateAliases(bundled) : null;
}

export async function fetchBuilds(
  forceNetwork = false,
  options?: FetchBuildsOptions,
): Promise<BuildsFetchResult> {
  const fallbackToOffline = options?.fallbackToOffline ?? true;

  if (isNativeApp()) {
    try {
      const remoteUrl = getRemoteDataUrl('builds.json', forceNetwork);
      const { data: parsed, rawText } = await fetchJsonTextWithTimeout<BuildsDataset>(
        remoteUrl,
        {
          timeoutMs: forceNetwork ? 15000 : 9000,
          forceNetwork,
        },
      );

      if (!isValidDataset(parsed)) {
        throw new Error('Remote build dataset is empty or malformed.');
      }

      const headers: Record<string, string> = {
        'X-Stash-Generated-At': parsed.generatedAt ?? '',
        'X-Stash-Source': parsed.source ?? '',
      };
      const buildStamp = getApkBuildStamp();
      if (buildStamp) {
        headers['X-Stash-Apk-Build'] = buildStamp;
      }

      // Store raw response text directly in Cache Storage (avoids 13.5MB JSON.stringify + localStorage quota errors)
      void writeNativeCachedText('builds.json', rawText, headers);
      return { dataset: hydrateAliases(parsed), fromCache: false };
    } catch (err) {
      if (fallbackToOffline) {
        const offline = await getNativeOfflineBuilds();
        if (offline) {
          return { dataset: offline, fromCache: true };
        }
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

    return { dataset: hydrateAliases(parsed), fromCache: false };
  } catch (err) {
    if (fallbackToOffline) {
      const cached = await getWebCachedBuilds();
      if (cached) {
        return { dataset: cached, fromCache: true };
      }
    }
    throw err instanceof Error ? err : new Error('Failed to load hero builds.');
  }
}
