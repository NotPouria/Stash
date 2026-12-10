import { getHeroAliases } from '../data/heroAliases';
import type { BuildsDataset } from '../types/builds';
import { loadCachedBuilds, saveCachedBuilds } from './storage';

export interface BuildsFetchResult {
  dataset: BuildsDataset;
  fromCache: boolean;
}

function resolveBuildsUrl(): string {
  return new URL('./data/builds.json', document.baseURI).toString();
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

export function getInitialCachedBuilds(): BuildsDataset | null {
  const cached = loadCachedBuilds();
  return cached ? hydrateAliases(cached) : null;
}

export async function fetchBuilds(forceNetwork = false): Promise<BuildsFetchResult> {
  const url = resolveBuildsUrl();

  try {
    const response = await fetch(url, {
      cache: forceNetwork ? 'reload' : 'default',
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status} loading builds.json`);
    }

    const parsed = (await response.json()) as BuildsDataset;
    if (!parsed || !Array.isArray(parsed.heroes) || parsed.heroes.length === 0) {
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
