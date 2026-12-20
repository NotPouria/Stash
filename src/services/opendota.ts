import { Share } from '@capacitor/share';
import type { HeroBuild } from '../types/builds';
import type {
  CachedMatchEntry,
  OpenDotaConstants,
  OpenDotaHeroMeta,
  OpenDotaMatchDetail,
  OpenDotaMatchPlayer,
  OpenDotaPlayerHeroStat,
  OpenDotaPlayerProfile,
  OpenDotaPlayerSearchResult,
  OpenDotaRecentMatch,
  PinnedPlayer,
} from '../types/matches';
import { isNativeApp } from './native';

const OPENDOTA_API = 'https://api.opendota.com/api';
const VALVE_HERO_CDN =
  'https://cdn.cloudflare.steamstatic.com/apps/dota2/images/dota_react/heroes';
const VALVE_ITEM_CDN =
  'https://cdn.cloudflare.steamstatic.com/apps/dota2/images/dota_react/items';

export const DOTA_MINIMAP_RAW_URL =
  'https://www.opendota.com/assets/images/dota2/map/detailed_733.webp';

const PINNED_PLAYER_KEY = 'stash_pinned_player_v1';
const CACHED_MATCHES_KEY = 'stash_cached_matches_v1';
const CACHED_RECENT_KEY = 'stash_cached_recent_v1';
const CACHED_PLAYER_HEROES_KEY = 'stash_cached_player_heroes_v1';
const CONSTANTS_CACHE_KEY = 'stash_opendota_constants_v1';
const CONSTANTS_TTL_MS = 1000 * 60 * 60 * 24 * 7; // 7 days
const MAX_CACHED_MATCHES = 12;

const STEAM64_BASE = 76561197960265728n;

// Built-in offline fallback slugs for core & demo items so offline viewing never shows blanks
const FALLBACK_ITEM_IDS: Record<string, string> = {
  '1': 'blink',
  '11': 'quelling_blade',
  '29': 'boots',
  '36': 'magic_wand',
  '38': 'clarity',
  '39': 'flask',
  '40': 'dust',
  '41': 'bottle',
  '42': 'ward_observer',
  '43': 'ward_sentry',
  '44': 'tango',
  '46': 'tpscroll',
  '48': 'travel_boots',
  '50': 'phase_boots',
  '63': 'power_treads',
  '65': 'hand_of_midas',
  '73': 'bracer',
  '75': 'wraith_band',
  '77': 'null_talisman',
  '79': 'mekansm',
  '81': 'vladmir',
  '88': 'ring_of_basilius',
  '90': 'pipe',
  '92': 'urn_of_shadows',
  '96': 'sheepstick',
  '98': 'orchid',
  '100': 'cyclone',
  '102': 'force_staff',
  '104': 'dagon',
  '108': 'ultimate_scepter',
  '110': 'refresher',
  '112': 'assault',
  '114': 'heart',
  '116': 'black_king_bar',
  '119': 'shivas_guard',
  '121': 'bloodstone',
  '123': 'sphere',
  '125': 'vanguard',
  '127': 'blade_mail',
  '129': 'soul_booster',
  '131': 'hood_of_defiance',
  '133': 'rapier',
  '135': 'monkey_king_bar',
  '137': 'radiance',
  '139': 'butterfly',
  '141': 'greater_crit',
  '143': 'basher',
  '145': 'bfury',
  '147': 'manta',
  '149': 'lesser_crit',
  '151': 'armlet',
  '152': 'invis_sword',
  '154': 'sange_and_yasha',
  '156': 'satanic',
  '158': 'mjollnir',
  '160': 'skadi',
  '162': 'sange',
  '164': 'helm_of_the_dominator',
  '166': 'maelstrom',
  '168': 'desolator',
  '170': 'yasha',
  '172': 'mask_of_madness',
  '174': 'diffusal_blade',
  '176': 'ethereal_blade',
  '178': 'soul_ring',
  '180': 'arcane_boots',
  '185': 'ancient_janggo',
  '188': 'smoke_of_deceit',
  '190': 'veil_of_discord',
  '206': 'rod_of_atos',
  '208': 'abyssal_blade',
  '210': 'heavens_halberd',
  '214': 'tranquil_boots',
  '218': 'ward_dispenser',
  '220': 'travel_boots_2',
  '223': 'meteor_hammer',
  '225': 'nullifier',
  '226': 'lotus_orb',
  '229': 'solar_crest',
  '231': 'guardian_greaves',
  '232': 'aether_lens',
  '235': 'octarine_core',
  '236': 'dragon_lance',
  '242': 'crimson_guard',
  '247': 'moon_shard',
  '249': 'silver_edge',
  '250': 'bloodthorn',
  '252': 'echo_sabre',
  '254': 'glimmer_cape',
  '256': 'aeon_disk',
  '259': 'kaya',
  '263': 'hurricane_pike',
  '267': 'spirit_vessel',
  '269': 'holy_locket',
  '271': 'ultimate_scepter_2',
  '273': 'kaya_and_sange',
  '277': 'yasha_and_kaya',
  '288': 'grove_bow',
  '298': 'craggy_coat',
  '309': 'mind_breaker',
  '356': 'trusty_shovel',
  '376': 'paladin_sword',
  '378': 'orb_of_destruction',
  '534': 'witch_blade',
  '596': 'falcon_blade',
  '598': 'mage_slayer',
  '600': 'overwhelming_blink',
  '603': 'swift_blink',
  '604': 'arcane_blink',
  '609': 'aghanims_shard',
  '610': 'wind_waker',
  '635': 'helm_of_the_overlord',
  '692': 'eternal_shroud',
  '908': 'wraith_pact',
  '911': 'revenants_brooch',
  '931': 'boots_of_bearing',
  '939': 'harpoon',
  '1097': 'disperser',
  '1107': 'phylactery',
  '1128': 'pavise',
  '1466': 'gungir',
  '1806': 'devastator',
  '1808': 'angels_demise',
};

const FALLBACK_PATCHES: Record<string, string> = {
  '52': '7.33',
  '53': '7.34',
  '54': '7.35',
  '55': '7.36',
  '56': '7.37',
  '57': '7.38',
  '58': '7.39',
  '59': '7.40',
  '60': '7.41',
  '61': '7.42',
  '62': '7.43',
};

const FALLBACK_DEMO_HEROES: Record<string, OpenDotaHeroMeta> = {
  '1': {
    id: 1,
    name: 'Anti-Mage',
    shortName: 'antimage',
    iconUrl: `${VALVE_HERO_CDN}/antimage.png`,
  },
  '2': {
    id: 2,
    name: 'Axe',
    shortName: 'axe',
    iconUrl: `${VALVE_HERO_CDN}/axe.png`,
  },
  '5': {
    id: 5,
    name: 'Crystal Maiden',
    shortName: 'crystal_maiden',
    iconUrl: `${VALVE_HERO_CDN}/crystal_maiden.png`,
  },
  '13': {
    id: 13,
    name: 'Puck',
    shortName: 'puck',
    iconUrl: `${VALVE_HERO_CDN}/puck.png`,
  },
  '17': {
    id: 17,
    name: 'Storm Spirit',
    shortName: 'storm_spirit',
    iconUrl: `${VALVE_HERO_CDN}/storm_spirit.png`,
  },
  '26': {
    id: 26,
    name: 'Lion',
    shortName: 'lion',
    iconUrl: `${VALVE_HERO_CDN}/lion.png`,
  },
  '41': {
    id: 41,
    name: 'Faceless Void',
    shortName: 'faceless_void',
    iconUrl: `${VALVE_HERO_CDN}/faceless_void.png`,
  },
  '86': {
    id: 86,
    name: 'Rubick',
    shortName: 'rubick',
    iconUrl: `${VALVE_HERO_CDN}/rubick.png`,
  },
  '123': {
    id: 123,
    name: 'Hoodwink',
    shortName: 'hoodwink',
    iconUrl: `${VALVE_HERO_CDN}/hoodwink.png`,
  },
  '129': {
    id: 129,
    name: 'Mars',
    shortName: 'mars',
    iconUrl: `${VALVE_HERO_CDN}/mars.png`,
  },
};

const GAME_MODES: Record<number, string> = {
  1: 'All Pick',
  2: 'Captains Mode',
  3: 'Random Draft',
  4: 'Single Draft',
  5: 'All Random',
  12: 'Least Played',
  16: 'Captains Draft',
  18: 'Ability Draft',
  22: 'All Pick',
  23: 'Turbo',
};

const RANK_MEDALS = [
  '',
  'Herald',
  'Guardian',
  'Crusader',
  'Archon',
  'Legend',
  'Ancient',
  'Divine',
  'Immortal',
];

const ROMAN_STARS = ['', 'I', 'II', 'III', 'IV', 'V'];

const RANK_ACCENTS: Record<number, string> = {
  1: '#94A3B8',
  2: '#CBD5E1',
  3: '#34D399',
  4: '#38BDF8',
  5: '#818CF8',
  6: '#C084FC',
  7: '#FBBF24',
  8: '#F97316',
};

let memoryConstants: OpenDotaConstants | null = null;
let pendingConstantsPromise: Promise<OpenDotaConstants> | null = null;

/**
 * Routes external hero, item, and minimap URLs through wsrv.nl so browser
 * canvas export (html-to-image toPng) always receives Access-Control-Allow-Origin: *.
 */
export function toCorsSafeImageUrl(rawUrl: string): string {
  if (!rawUrl || rawUrl.startsWith('data:') || rawUrl.startsWith('./')) {
    return rawUrl;
  }
  if (rawUrl.startsWith('https://wsrv.nl/')) {
    return rawUrl;
  }
  return `https://wsrv.nl/?url=${encodeURIComponent(rawUrl)}&output=webp`;
}

export function getItemIconUrl(slug: string): string {
  const clean = slug.startsWith('recipe_') ? 'recipe' : slug;
  return `${VALVE_ITEM_CDN}/${clean}.png`;
}

export function getHeroIconUrl(shortName: string): string {
  return `${VALVE_HERO_CDN}/${shortName}.png`;
}

export function resolveItemSlug(
  itemId: number | null | undefined,
  constants?: OpenDotaConstants | null,
): string | null {
  if (!itemId || itemId <= 0) return null;
  const key = String(itemId);
  return constants?.itemIds[key] ?? FALLBACK_ITEM_IDS[key] ?? null;
}

export function resolveHeroMeta(
  heroId: number,
  datasetHeroes?: HeroBuild[] | null,
  constants?: OpenDotaConstants | null,
): OpenDotaHeroMeta {
  if (datasetHeroes) {
    const match = datasetHeroes.find((h) => h.id === heroId);
    if (match) {
      return {
        id: match.id,
        name: match.name,
        shortName: match.shortName,
        iconUrl: match.iconUrl,
      };
    }
  }
  const key = String(heroId);
  if (constants?.heroes[key]) {
    return constants.heroes[key];
  }
  if (FALLBACK_DEMO_HEROES[key]) {
    return FALLBACK_DEMO_HEROES[key];
  }
  return {
    id: heroId,
    name: `Hero #${heroId}`,
    shortName: `hero_${heroId}`,
    iconUrl: '',
  };
}

export function getDefaultConstants(): OpenDotaConstants {
  return {
    itemIds: { ...FALLBACK_ITEM_IDS },
    patches: { ...FALLBACK_PATCHES },
    heroes: { ...FALLBACK_DEMO_HEROES },
    fetchedAt: 0,
  };
}

function readStoredConstants(): OpenDotaConstants | null {
  try {
    const raw = window.localStorage.getItem(CONSTANTS_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as OpenDotaConstants;
    if (parsed && parsed.itemIds && parsed.patches) {
      return {
        itemIds: { ...FALLBACK_ITEM_IDS, ...parsed.itemIds },
        patches: { ...FALLBACK_PATCHES, ...parsed.patches },
        heroes: { ...FALLBACK_DEMO_HEROES, ...(parsed.heroes ?? {}) },
        fetchedAt: parsed.fetchedAt ?? 0,
      };
    }
  } catch {
    // Ignore corrupt storage
  }
  return null;
}

export async function getOpenDotaConstants(): Promise<OpenDotaConstants> {
  if (memoryConstants && Date.now() - memoryConstants.fetchedAt < CONSTANTS_TTL_MS) {
    return memoryConstants;
  }

  const stored = readStoredConstants();
  if (stored && Date.now() - stored.fetchedAt < CONSTANTS_TTL_MS) {
    memoryConstants = stored;
    return stored;
  }

  if (pendingConstantsPromise) return pendingConstantsPromise;

  pendingConstantsPromise = (async () => {
    try {
      const [itemRes, patchRes, heroesRes] = await Promise.all([
        fetch(`${OPENDOTA_API}/constants/item_ids`),
        fetch(`${OPENDOTA_API}/constants/patch`),
        fetch(`${OPENDOTA_API}/constants/heroes`),
      ]);

      const itemIds: Record<string, string> = { ...FALLBACK_ITEM_IDS };
      if (itemRes.ok) {
        const rawItems = (await itemRes.json()) as Record<string, string>;
        Object.assign(itemIds, rawItems);
      }

      const patches: Record<string, string> = { ...FALLBACK_PATCHES };
      if (patchRes.ok) {
        const rawPatches = (await patchRes.json()) as Array<{ id: number; name: string }>;
        if (Array.isArray(rawPatches)) {
          for (const p of rawPatches) {
            if (p && typeof p.id === 'number' && p.name) {
              patches[String(p.id)] = p.name;
            }
          }
        }
      }

      const heroes: Record<string, OpenDotaHeroMeta> = { ...FALLBACK_DEMO_HEROES };
      if (heroesRes.ok) {
        const rawHeroes = (await heroesRes.json()) as Record<
          string,
          { id: number; name?: string; localized_name?: string }
        >;
        for (const h of Object.values(rawHeroes)) {
          if (!h || typeof h.id !== 'number') continue;
          const shortName = (h.name ?? '').replace(/^npc_dota_hero_/, '');
          if (!shortName) continue;
          heroes[String(h.id)] = {
            id: h.id,
            name: h.localized_name || shortName,
            shortName,
            iconUrl: getHeroIconUrl(shortName),
          };
        }
      }

      const merged: OpenDotaConstants = {
        itemIds,
        patches,
        heroes,
        fetchedAt: Date.now(),
      };
      memoryConstants = merged;
      try {
        window.localStorage.setItem(CONSTANTS_CACHE_KEY, JSON.stringify(merged));
      } catch {
        // Ignore storage quota errors
      }
      return merged;
    } catch {
      const fallback = stored ?? getDefaultConstants();
      memoryConstants = fallback;
      return fallback;
    } finally {
      pendingConstantsPromise = null;
    }
  })();

  return pendingConstantsPromise;
}

export type ParsedSearchQuery =
  | { kind: 'empty' }
  | { kind: 'match'; id: number; raw: string }
  | { kind: 'player'; id: number; raw: string; convertedFromSteam64?: boolean }
  | { kind: 'name'; query: string };

export function parseUnifiedSearch(rawInput: string): ParsedSearchQuery {
  const trimmed = rawInput.trim();
  if (!trimmed) return { kind: 'empty' };

  const matchPrefix = trimmed.match(/^(?:match|m)\s*[:#\s]\s*(\d{5,14})$/i);
  if (matchPrefix) {
    return { kind: 'match', id: Number(matchPrefix[1]), raw: matchPrefix[1] };
  }

  const playerPrefix = trimmed.match(/^(?:player|friend|id|p)\s*[:#\s]\s*(\d{4,18})$/i);
  if (playerPrefix) {
    const numStr = playerPrefix[1];
    if (numStr.length >= 16) {
      const converted = Number(BigInt(numStr) - STEAM64_BASE);
      if (Number.isFinite(converted) && converted > 0) {
        return { kind: 'player', id: converted, raw: numStr, convertedFromSteam64: true };
      }
    }
    return { kind: 'player', id: Number(numStr), raw: numStr };
  }

  // Strip optional leading # or spaces/commas for numeric IDs
  const digitsOnly = trimmed.replace(/^[#\s]+/, '').replace(/[,\s]+/g, '');
  if (/^\d+$/.test(digitsOnly)) {
    // 17-digit Steam64 ID -> convert to Steam32 Friend ID
    if (digitsOnly.length >= 16 && digitsOnly.startsWith('7656119')) {
      try {
        const accountId = Number(BigInt(digitsOnly) - STEAM64_BASE);
        if (Number.isFinite(accountId) && accountId > 0) {
          return {
            kind: 'player',
            id: accountId,
            raw: digitsOnly,
            convertedFromSteam64: true,
          };
        }
      } catch {
        // Fall through
      }
    }

    const numeric = Number(digitsOnly);
    if (Number.isSafeInteger(numeric) && numeric > 0) {
      // Modern Dota 2 match IDs are >= 4,000,000,000 (currently 7B–9.5B);
      // Dota 2 Friend IDs (Steam32) are < 2,000,000,000.
      if (numeric >= 4_000_000_000) {
        return { kind: 'match', id: numeric, raw: digitsOnly };
      }
      return { kind: 'player', id: numeric, raw: digitsOnly };
    }
  }

  return { kind: 'name', query: trimmed };
}

export async function searchPlayersByName(
  query: string,
): Promise<OpenDotaPlayerSearchResult[]> {
  const res = await fetch(
    `${OPENDOTA_API}/search?q=${encodeURIComponent(query.trim())}`,
  );
  if (!res.ok) {
    throw new Error(`OpenDota search failed (${res.status})`);
  }
  const rows = (await res.json()) as OpenDotaPlayerSearchResult[];
  return Array.isArray(rows) ? rows.slice(0, 20) : [];
}

export interface LoadedPlayerBundle {
  profile: OpenDotaPlayerProfile;
  recentMatches: OpenDotaRecentMatch[];
  fromCache?: boolean;
}

interface StoredRecentPayload {
  profile: OpenDotaPlayerProfile;
  recentMatches: OpenDotaRecentMatch[];
  savedAt: number;
}

function readCachedPlayerBundle(accountId?: number): LoadedPlayerBundle | null {
  try {
    const raw = window.localStorage.getItem(CACHED_RECENT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StoredRecentPayload;
    if (!parsed?.profile) return null;
    if (typeof accountId === 'number' && parsed.profile.account_id !== accountId) {
      return null;
    }
    return {
      profile: parsed.profile,
      recentMatches: Array.isArray(parsed.recentMatches) ? parsed.recentMatches : [],
      fromCache: true,
    };
  } catch {
    return null;
  }
}

export function getLastCachedPlayerBundle(): LoadedPlayerBundle | null {
  return readCachedPlayerBundle();
}

interface StoredPlayerHeroesPayload {
  accountId: number;
  heroes: OpenDotaPlayerHeroStat[];
  savedAt: number;
}

export function getCachedPlayerHeroStats(
  accountId: number,
): OpenDotaPlayerHeroStat[] {
  try {
    const raw = window.localStorage.getItem(CACHED_PLAYER_HEROES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as StoredPlayerHeroesPayload;
    if (parsed?.accountId !== accountId || !Array.isArray(parsed.heroes)) {
      return [];
    }
    return parsed.heroes;
  } catch {
    return [];
  }
}

export async function fetchPlayerHeroStats(
  accountId: number,
): Promise<OpenDotaPlayerHeroStat[]> {
  try {
    const res = await fetch(`${OPENDOTA_API}/players/${accountId}/heroes`);
    if (!res.ok) {
      throw new Error(`OpenDota player heroes failed (${res.status})`);
    }
    const raw = (await res.json()) as Array<{
      hero_id?: number | string;
      games?: number;
      win?: number;
      last_played?: number;
    }>;
    const list: OpenDotaPlayerHeroStat[] = Array.isArray(raw)
      ? raw
          .map((item) => ({
            hero_id: Number(item.hero_id),
            games: Number(item.games) || 0,
            win: Number(item.win) || 0,
            last_played: Number(item.last_played) || 0,
          }))
          .filter((item) => Number.isFinite(item.hero_id) && item.games > 0)
          .sort((a, b) => b.games - a.games || b.win - a.win)
          .slice(0, 60)
      : [];

    try {
      const payload: StoredPlayerHeroesPayload = {
        accountId,
        heroes: list,
        savedAt: Date.now(),
      };
      window.localStorage.setItem(
        CACHED_PLAYER_HEROES_KEY,
        JSON.stringify(payload),
      );
    } catch {
      // Ignore storage write errors
    }
    return list;
  } catch {
    return getCachedPlayerHeroStats(accountId);
  }
}

export async function fetchPlayerProfileAndMatches(
  accountId: number,
): Promise<LoadedPlayerBundle> {
  try {
    const [profileRes, recentRes] = await Promise.all([
      fetch(`${OPENDOTA_API}/players/${accountId}`),
      fetch(`${OPENDOTA_API}/players/${accountId}/recentMatches`),
    ]);

    let matchesRes = recentRes;
    if (!matchesRes.ok) {
      // Automatic fallback if OpenDota /recentMatches has an upstream 5xx blip
      const fallbackRes = await fetch(
        `${OPENDOTA_API}/players/${accountId}/matches?limit=20`,
      );
      if (fallbackRes.ok) {
        matchesRes = fallbackRes;
      }
    }

    if (!profileRes.ok && !matchesRes.ok) {
      throw new Error(`OpenDota player lookup failed (${profileRes.status})`);
    }

    const rawProfile = profileRes.ok ? await profileRes.json() : null;
    const rawMatches = matchesRes.ok ? await matchesRes.json() : [];

    const profileObj = rawProfile?.profile;
    const profile: OpenDotaPlayerProfile = {
      account_id: profileObj?.account_id ?? accountId,
      personaname: profileObj?.personaname || `Player #${accountId}`,
      avatarfull: profileObj?.avatarfull || profileObj?.avatarmedium || undefined,
      rank_tier: rawProfile?.rank_tier ?? null,
      leaderboard_rank: rawProfile?.leaderboard_rank ?? null,
    };

    const recentMatches: OpenDotaRecentMatch[] = Array.isArray(rawMatches)
      ? rawMatches
      : [];

    try {
      const payload: StoredRecentPayload = {
        profile,
        recentMatches,
        savedAt: Date.now(),
      };
      window.localStorage.setItem(CACHED_RECENT_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage write errors
    }

    return { profile, recentMatches, fromCache: false };
  } catch (err) {
    const cached = readCachedPlayerBundle(accountId);
    if (cached) return cached;
    throw err;
  }
}

interface StoredMatchesMap {
  order: number[];
  byId: Record<string, { detail: OpenDotaMatchDetail; cachedAt: string }>;
}

function readStoredMatchesMap(): StoredMatchesMap {
  try {
    const raw = window.localStorage.getItem(CACHED_MATCHES_KEY);
    if (!raw) return { order: [], byId: {} };
    const parsed = JSON.parse(raw) as StoredMatchesMap;
    if (parsed && Array.isArray(parsed.order) && parsed.byId) {
      return parsed;
    }
  } catch {
    // Ignore corrupt storage
  }
  return { order: [], byId: {} };
}

function saveMatchToCache(detail: OpenDotaMatchDetail): void {
  if (detail.isDemo) return;
  try {
    const map = readStoredMatchesMap();
    const id = detail.match_id;
    const nextOrder = [id, ...map.order.filter((x) => x !== id)].slice(
      0,
      MAX_CACHED_MATCHES,
    );
    const nextById: StoredMatchesMap['byId'] = {};
    for (const keepId of nextOrder) {
      if (keepId === id) {
        nextById[String(id)] = {
          detail,
          cachedAt: new Date().toISOString(),
        };
      } else if (map.byId[String(keepId)]) {
        nextById[String(keepId)] = map.byId[String(keepId)];
      }
    }
    window.localStorage.setItem(
      CACHED_MATCHES_KEY,
      JSON.stringify({ order: nextOrder, byId: nextById }),
    );
  } catch {
    // Retry with smaller cache if localStorage is tight
    try {
      window.localStorage.setItem(
        CACHED_MATCHES_KEY,
        JSON.stringify({
          order: [detail.match_id],
          byId: {
            [String(detail.match_id)]: {
              detail,
              cachedAt: new Date().toISOString(),
            },
          },
        }),
      );
    } catch {
      // Ignore storage quota errors
    }
  }
}

export function getCachedMatchDetail(matchId: number): OpenDotaMatchDetail | null {
  const map = readStoredMatchesMap();
  return map.byId[String(matchId)]?.detail ?? null;
}

export function listCachedMatches(): CachedMatchEntry[] {
  const map = readStoredMatchesMap();
  const entries: CachedMatchEntry[] = [];
  for (const id of map.order) {
    const rec = map.byId[String(id)];
    if (!rec?.detail) continue;
    entries.push({
      matchId: rec.detail.match_id,
      radiantWin: rec.detail.radiant_win,
      radiantScore: rec.detail.radiant_score,
      direScore: rec.detail.dire_score,
      duration: rec.detail.duration,
      startTime: rec.detail.start_time,
      averageRank:
        rec.detail.average_rank ?? computeAverageRankTier(rec.detail.players),
      cachedAt: rec.cachedAt,
      isDemo: rec.detail.isDemo,
    });
  }
  return entries;
}

export async function fetchMatchDetail(
  matchId: number,
  hintAverageRank?: number | null,
): Promise<{ match: OpenDotaMatchDetail; fromCache: boolean }> {
  const cached = getCachedMatchDetail(matchId);

  try {
    const res = await fetch(`${OPENDOTA_API}/matches/${matchId}`);
    if (!res.ok) {
      if (res.status === 404) {
        throw new Error('MATCH_NOT_FOUND');
      }
      throw new Error(`OpenDota match lookup failed (${res.status})`);
    }
    const raw = (await res.json()) as OpenDotaMatchDetail;
    if (!raw || !raw.match_id || !Array.isArray(raw.players) || raw.players.length === 0) {
      throw new Error('MATCH_NOT_FOUND');
    }

    // Store a compact trimmed copy with all poster-required fields (keeps localStorage lean)
    const trimmed: OpenDotaMatchDetail = {
      match_id: raw.match_id,
      radiant_win: Boolean(raw.radiant_win),
      duration: Number(raw.duration ?? 0),
      start_time: Number(raw.start_time ?? 0),
      radiant_score: Number(raw.radiant_score ?? 0),
      dire_score: Number(raw.dire_score ?? 0),
      patch: raw.patch ?? null,
      game_mode: Number(raw.game_mode ?? 22),
      lobby_type: Number(raw.lobby_type ?? 0),
      tower_status_radiant: Number(raw.tower_status_radiant ?? 0),
      tower_status_dire: Number(raw.tower_status_dire ?? 0),
      barracks_status_radiant: Number(raw.barracks_status_radiant ?? 0),
      barracks_status_dire: Number(raw.barracks_status_dire ?? 0),
      picks_bans: Array.isArray(raw.picks_bans) ? raw.picks_bans : null,
      average_rank:
        raw.average_rank ??
        hintAverageRank ??
        computeAverageRankTier(raw.players) ??
        null,
      players: raw.players.map((p) => ({
        account_id: p.account_id ?? null,
        player_slot: p.player_slot,
        hero_id: p.hero_id,
        personaname: p.personaname ?? null,
        name: p.name ?? null,
        level: Number(p.level ?? 1),
        kills: Number(p.kills ?? 0),
        deaths: Number(p.deaths ?? 0),
        assists: Number(p.assists ?? 0),
        last_hits: Number(p.last_hits ?? 0),
        denies: Number(p.denies ?? 0),
        net_worth: p.net_worth ?? null,
        total_gold: p.total_gold ?? null,
        gold_per_min: p.gold_per_min ?? null,
        xp_per_min: p.xp_per_min ?? null,
        hero_damage: p.hero_damage ?? null,
        tower_damage: p.tower_damage ?? null,
        hero_healing: p.hero_healing ?? null,
        item_0: p.item_0 ?? 0,
        item_1: p.item_1 ?? 0,
        item_2: p.item_2 ?? 0,
        item_3: p.item_3 ?? 0,
        item_4: p.item_4 ?? 0,
        item_5: p.item_5 ?? 0,
        backpack_0: p.backpack_0 ?? 0,
        backpack_1: p.backpack_1 ?? 0,
        backpack_2: p.backpack_2 ?? 0,
        item_neutral: p.item_neutral ?? 0,
        item_neutral2: p.item_neutral2 ?? 0,
        aghanims_scepter: p.aghanims_scepter ?? 0,
        aghanims_shard: p.aghanims_shard ?? 0,
        rank_tier: p.rank_tier ?? null,
        permanent_buffs: Array.isArray(p.permanent_buffs)
          ? p.permanent_buffs
          : null,
      })),
    };

    saveMatchToCache(trimmed);
    return { match: trimmed, fromCache: false };
  } catch (err) {
    if (cached) {
      return { match: cached, fromCache: true };
    }
    throw err;
  }
}

export function loadPinnedPlayer(): PinnedPlayer | null {
  try {
    const raw = window.localStorage.getItem(PINNED_PLAYER_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as PinnedPlayer;
    if (parsed && typeof parsed.accountId === 'number' && parsed.accountId > 0) {
      return parsed;
    }
  } catch {
    // Ignore storage read errors
  }
  return null;
}

export function savePinnedPlayer(player: PinnedPlayer): void {
  try {
    window.localStorage.setItem(PINNED_PLAYER_KEY, JSON.stringify(player));
  } catch {
    // Ignore storage write errors
  }
}

export function clearPinnedPlayer(): void {
  try {
    window.localStorage.removeItem(PINNED_PLAYER_KEY);
  } catch {
    // Ignore storage errors
  }
}

// ======================== FORMATTING & STATS HELPERS ========================

export function isRadiantSlot(playerSlot: number): boolean {
  return playerSlot < 128;
}

export function didPlayerWin(playerSlot: number, radiantWin: boolean): boolean {
  return isRadiantSlot(playerSlot) ? radiantWin : !radiantWin;
}

export function formatMatchDuration(durationSec: number): string {
  const safe = Math.max(0, Math.floor(durationSec || 0));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  if (hrs > 0) return `${hrs}:${pad(mins)}:${pad(secs)}`;
  return `${mins}:${pad(secs)}`;
}

export function formatShortNumber(value: number): string {
  const n = Math.max(0, Number(value) || 0);
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(2)}M`;
  if (n >= 1_000) return `${(n / 1000).toFixed(1)}k`;
  return String(Math.round(n));
}

export function getPlayerNetWorth(
  p: OpenDotaMatchPlayer,
  durationSec: number,
): number {
  if (typeof p.net_worth === 'number' && p.net_worth > 0) return p.net_worth;
  if (typeof p.total_gold === 'number' && p.total_gold > 0) return p.total_gold;
  if (typeof p.gold_per_min === 'number' && durationSec > 0) {
    return Math.round((p.gold_per_min * durationSec) / 60);
  }
  return 0;
}

export function getPlayerTotalGold(
  p: OpenDotaMatchPlayer,
  durationSec: number,
): number {
  if (typeof p.total_gold === 'number' && p.total_gold > 0) return p.total_gold;
  if (typeof p.net_worth === 'number' && p.net_worth > 0) return p.net_worth;
  if (typeof p.gold_per_min === 'number' && durationSec > 0) {
    return Math.round((p.gold_per_min * durationSec) / 60);
  }
  return 0;
}

export function hasAghanimsScepter(p: OpenDotaMatchPlayer): boolean {
  if (p.aghanims_scepter === 1) return true;
  const inv = [p.item_0, p.item_1, p.item_2, p.item_3, p.item_4, p.item_5];
  if (inv.includes(108) || inv.includes(271)) return true;
  if (p.permanent_buffs?.some((b) => b.permanent_buff === 2)) return true;
  return false;
}

export function hasAghanimsShard(p: OpenDotaMatchPlayer): boolean {
  if (p.aghanims_shard === 1) return true;
  if (p.permanent_buffs?.some((b) => b.permanent_buff === 12)) return true;
  return false;
}

function rankTierToLinear(tier: number): number | null {
  if (!Number.isFinite(tier) || tier < 11) return null;
  if (tier >= 80) return 36; // Immortal step above Divine V (index 35)
  const medal = Math.floor(tier / 10);
  const star = Math.min(5, Math.max(1, tier % 10));
  if (medal < 1 || medal > 7) return null;
  return (medal - 1) * 5 + star; // 1..35
}

function linearToRankTier(linear: number): number {
  const rounded = Math.round(linear);
  if (rounded >= 36) return 80;
  const clamped = Math.min(35, Math.max(1, rounded));
  const medal = Math.floor((clamped - 1) / 5) + 1;
  const star = ((clamped - 1) % 5) + 1;
  return medal * 10 + star;
}

export function computeAverageRankTier(
  players: OpenDotaMatchPlayer[],
): number | null {
  const indices: number[] = [];
  for (const p of players) {
    if (typeof p.rank_tier === 'number') {
      const idx = rankTierToLinear(p.rank_tier);
      if (idx !== null) indices.push(idx);
    }
  }
  if (indices.length === 0) return null;
  const avg = indices.reduce((sum, x) => sum + x, 0) / indices.length;
  return linearToRankTier(avg);
}

export interface RankTierInfo {
  label: string;
  medal: string;
  tier: number;
  star: number;
  accent: string;
}

export function formatRankTier(rankTier: number | null | undefined): RankTierInfo {
  if (!rankTier || rankTier < 11) {
    return {
      label: 'Unranked',
      medal: 'Unranked',
      tier: 0,
      star: 0,
      accent: '#94A3B8',
    };
  }
  const medalIdx = Math.min(8, Math.max(1, Math.floor(rankTier / 10)));
  const medal = RANK_MEDALS[medalIdx] || 'Unranked';
  const accent = RANK_ACCENTS[medalIdx] || '#94A3B8';
  if (medalIdx === 8) {
    return { label: 'Immortal', medal: 'Immortal', tier: 8, star: 0, accent };
  }
  const star = Math.min(5, Math.max(1, rankTier % 10));
  return {
    label: `${medal} ${ROMAN_STARS[star]}`,
    medal,
    tier: medalIdx,
    star,
    accent,
  };
}

export function formatPatchLabel(
  patchId: number | null | undefined,
  constants?: OpenDotaConstants | null,
): string | null {
  if (typeof patchId !== 'number') return null;
  const key = String(patchId);
  return constants?.patches[key] ?? FALLBACK_PATCHES[key] ?? null;
}

export function formatGameModeLabel(gameMode: number, lobbyType?: number): string {
  const base = GAME_MODES[gameMode] ?? 'Standard';
  if (lobbyType === 7 && gameMode !== 23) {
    return `Ranked ${base}`;
  }
  return base;
}

function escapeCsvCell(value: string | number | null | undefined): string {
  const s = value === null || value === undefined ? '' : String(value);
  if (/[",\n\r]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export async function exportRecentMatchesCsv(
  matches: OpenDotaRecentMatch[],
  accountId: number,
  resolveHeroName: (heroId: number) => string,
): Promise<'downloaded' | 'shared' | 'copied'> {
  const headers = [
    'match_id',
    'played_utc',
    'hero',
    'result',
    'kills',
    'deaths',
    'assists',
    'kda_ratio',
    'gpm',
    'xpm',
    'duration_sec',
    'duration',
    'mode',
    'average_rank',
  ];

  const rows = matches.map((m) => {
    const win = didPlayerWin(m.player_slot, m.radiant_win);
    const kdaRatio = ((m.kills + m.assists) / Math.max(1, m.deaths)).toFixed(2);
    const playedUtc = m.start_time
      ? new Date(m.start_time * 1000).toISOString()
      : '';
    return [
      m.match_id,
      playedUtc,
      resolveHeroName(m.hero_id),
      win ? 'WIN' : 'LOSS',
      m.kills,
      m.deaths,
      m.assists,
      kdaRatio,
      m.gold_per_min ?? '',
      m.xp_per_min ?? '',
      m.duration,
      formatMatchDuration(m.duration),
      formatGameModeLabel(m.game_mode, m.lobby_type),
      formatRankTier(m.average_rank).label,
    ]
      .map(escapeCsvCell)
      .join(',');
  });

  const csvText = [headers.join(','), ...rows].join('\n');
  const filename = `stash-matches-${accountId}.csv`;

  if (isNativeApp()) {
    try {
      await Share.share({
        title: filename,
        text: csvText,
        dialogTitle: 'Export Match History CSV',
      });
      return 'shared';
    } catch {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(csvText);
        return 'copied';
      }
    }
  }

  const blob = new Blob([csvText], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
  return 'downloaded';
}
