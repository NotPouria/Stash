#!/usr/bin/env node
/**
 * Stash Dota 2 Build Pipeline — STRATZ GraphQL Fetcher & Steam Guide Merger
 *
 * Usage:
 *   STRATZ_API_TOKEN=... node scripts/fetch-builds.mjs
 *   STRATZ_API_TOKEN=... node scripts/fetch-builds.mjs --heroes 1,7,39
 *   STRATZ_API_TOKEN=... node scripts/fetch-builds.mjs --introspect
 *   node scripts/fetch-builds.mjs --mock
 *
 * Security:
 *   Reads STRATZ_API_TOKEN strictly from process.env; never logs or bundles it.
 *   Always sends Authorization: Bearer <token> and mandatory User-Agent: STRATZ_API.
 */

import fs from 'node:fs';
import path from 'node:path';
import {
  fetchOpenDotaNeutralStats,
  fetchSteamGuides,
  fetchValveNeutralTiers,
} from './fetch-steam-guides.mjs';
import { buildMockDataset } from './mock-builds.mjs';

const STRATZ_ENDPOINT = 'https://api.stratz.com/graphql';
const VALVE_CDN_BASE = 'https://cdn.cloudflare.steamstatic.com/apps/dota2/images/dota_react';
const DEFAULT_OUT = path.resolve(process.cwd(), 'public', 'data', 'builds.json');
const BRACKETS = 'CRUSADER_ARCHON, LEGEND_ANCIENT';
const RANK_BRACKETS = {
  low: 'HERALD_GUARDIAN, CRUSADER_ARCHON',
  mid: 'LEGEND_ANCIENT',
  high: 'DIVINE_IMMORTAL',
};
const POSITIONS = [1, 2, 3, 4, 5];
const POSITION_META = {
  1: { enumName: 'POSITION_1', label: 'Carry', shortLabel: 'Pos 1' },
  2: { enumName: 'POSITION_2', label: 'Mid', shortLabel: 'Pos 2' },
  3: { enumName: 'POSITION_3', label: 'Offlane', shortLabel: 'Pos 3' },
  4: { enumName: 'POSITION_4', label: 'Soft Sup', shortLabel: 'Pos 4' },
  5: { enumName: 'POSITION_5', label: 'Hard Sup', shortLabel: 'Pos 5' },
};

const MIN_GAMES_SUFFICIENT = 150;
const MIN_ROLE_SHARE_PCT = 5;
const REQUEST_GAP_MS = 650;
const MAX_RETRIES = 5;

const SKIP_BUILD_ITEMS = new Set([
  'tpscroll',
  'ward_observer',
  'ward_sentry',
  'ward_dispenser',
  'smoke_of_deceit',
  'dust',
  'tango',
  'clarity',
  'flask',
  'enchanted_mango',
  'faerie_fire',
  'blood_grenade',
  'branches',
  'aegis',
  'cheese',
  'refresher_shard',
  'aghanims_shard_roshan',
  'ultimate_scepter_roshan',
  'ultimate_scepter_2',
  // Pure intermediate recipe components that should not clutter completed builds
  'pers',
  'perseverance',
  'cornucopia',
  'soul_booster',
  'oblivion_staff',
  'ring_of_health',
  'void_stone',
  'tiara_of_selemene',
  'voodoo_mask',
  'diadem',
  'ultimate_orb',
  'point_booster',
  'vitality_booster',
  'energy_booster',
  'ogre_axe',
  'blade_of_alacrity',
  'staff_of_wizardry',
  'mithril_hammer',
  'broadsword',
  'claymore',
  'platemail',
  'hyperstone',
  'demon_edge',
  'relic',
  'mystic_staff',
  'reaver',
  'eagle',
  'talisman_of_evasion',
  'javelin',
  'blitz_knuckles',
  'lifesteal',
  'morbid_mask',
  'cloak',
  'helm_of_iron_will',
]);

// Fallback upgrade-to-component slug mapping in case STRATZ constants omit item.components
const UPGRADE_COMPONENT_SLUGS = {
  manta: ['yasha'],
  sange_and_yasha: ['sange', 'yasha'],
  kaya_and_sange: ['kaya', 'sange'],
  yasha_and_kaya: ['yasha', 'kaya'],
  heavens_halberd: ['sange'],
  abyssal_blade: ['basher', 'dragon_lance', 'sange', 'vanguard'],
  greater_crit: ['lesser_crit'],
  silver_edge: ['invis_sword', 'lesser_crit'],
  bloodthorn: ['orchid', 'mage_slayer'],
  mjollnir: ['maelstrom'],
  gungir: ['maelstrom', 'rod_of_atos'],
  hurricane_pike: ['dragon_lance', 'force_staff'],
  hydras_breath: ['dragon_lance'],
  disperser: ['diffusal_blade'],
  wind_waker: ['cyclone'],
  devastator: ['witch_blade'],
  harpoon: ['echo_sabre', 'dragon_lance'],
  shivas_guard: ['veil_of_discord'],
  ethereal_blade: ['ghost', 'aether_lens', 'kaya'],
  octarine_core: ['soul_booster', 'aether_lens'],
  bloodstone: ['soul_booster'],
  crimson_guard: ['vanguard'],
  guardian_greaves: ['mekansm', 'arcane_boots'],
  boots_of_bearing: ['ancient_janggo', 'tranquil_boots'],
  spirit_vessel: ['urn_of_shadows'],
  solar_crest: ['pavise'],
  khanda: ['phylactery', 'lesser_crit'],
  bfury: ['quelling_blade', 'cornucopia', 'perseverance'],
  magic_wand: ['magic_stick'],
  meteor_hammer: ['kaya'],
  crellas_crozier: ['kaya'],
  overwhelming_blink: ['blink'],
  swift_blink: ['blink'],
  arcane_blink: ['blink'],
};

// Pure intermediate recipe pieces: always hidden whenever an upgrade exists anywhere in the candidate pool
const PURE_COMPONENT_SLUGS = new Set([
  'yasha',
  'kaya',
  'sange',
  'lesser_crit',
  'ring_of_basilius',
  'buckler',
  'headdress',
  'pers',
  'perseverance',
  'oblivion_staff',
  'soul_booster',
]);

// Standalone mid-game power-spike items that players actively fight with for 7+ minutes before upgrading.
// When upgrade.avgMinute - base.avgMinute >= 7, keep base in Core and defer the luxury upgrade to Late!
const STANDALONE_UPGRADE_BASES = new Set([
  'diffusal_blade',
  'witch_blade',
  'dragon_lance',
  'maelstrom',
  'echo_sabre',
  'invis_sword',
  'orchid',
  'cyclone',
  'blink',
  'urn_of_shadows',
  'basher',
  'force_staff',
  'veil_of_discord',
  'rod_of_atos',
  'vanguard',
  'mekansm',
  'ancient_janggo',
  'pavise',
  'phylactery',
  'aether_lens',
  'ghost',
  'mage_slayer',
]);

// Mutually exclusive farming/opening items: never combine two in the same STRATZ Meta Core.
// Strong runners-up automatically spawn their own Alternative Build Path.
const EXCLUSIVE_FARM_SLUGS = new Set([
  'bfury',
  'maelstrom',
  'radiance',
  'hand_of_midas',
]);

const PURE_PHYSICAL_POLLUTERS = new Set([
  'basher',
  'abyssal_blade',
  'lesser_crit',
  'greater_crit',
  'desolator',
  'butterfly',
  'monkey_king_bar',
  'satanic',
  'daedalus',
]);

const UPGRADE_GAP_MIN = 7;

const SKIP_STARTING_ITEMS = new Set([
  'tpscroll',
  'aegis',
  'cheese',
  'refresher_shard',
]);

const BOOT_SLUGS = new Set([
  'boots',
  'power_treads',
  'phase_boots',
  'arcane_boots',
  'tranquil_boots',
  'travel_boots',
  'travel_boots_2',
  'guardian_greaves',
  'boots_of_bearing',
]);

const SKIP_DUPLICATE_ABILITIES = new Set([
  'nevermore_shadowraze2',
  'nevermore_shadowraze3',
  'invoker_empty1',
  'invoker_empty2',
]);

const ARCHETYPE_DEFS = [
  {
    id: 'magic',
    name: 'Magic / Spell',
    tag: 'Spell',
    summaryPrefix: 'Spell-focused build around',
    preferredBoots: ['travel_boots', 'arcane_boots', 'power_treads', 'tranquil_boots'],
    items: new Set([
      'kaya_and_sange',
      'yasha_and_kaya',
      'witch_blade',
      'devastator',
      'octarine_core',
      'shivas_guard',
      'ethereal_blade',
      'cyclone',
      'wind_waker',
      'dagon',
      'dagon_2',
      'dagon_3',
      'dagon_4',
      'dagon_5',
      'veil_of_discord',
      'bloodstone',
      'ultimate_scepter',
      'phylactery',
      'khanda',
      'rod_of_atos',
      'gungir',
      'aether_lens',
      'sheepstick',
      'refresher',
      'arcane_blink',
      'meteor_hammer',
      'spirit_vessel',
    ]),
  },
  {
    id: 'physical',
    name: 'Physical / Fight',
    tag: 'Physical',
    summaryPrefix: 'Right-click & skirmish build around',
    preferredBoots: ['power_treads', 'phase_boots', 'travel_boots'],
    items: new Set([
      'desolator',
      'greater_crit',
      'lesser_crit',
      'butterfly',
      'monkey_king_bar',
      'satanic',
      'skadi',
      'diffusal_blade',
      'disperser',
      'sange_and_yasha',
      'manta',
      'silver_edge',
      'invis_sword',
      'armlet',
      'harpoon',
      'echo_sabre',
      'orchid',
      'bloodthorn',
      'nullifier',
      'assault',
      'basher',
      'abyssal_blade',
      'hurricane_pike',
      'dragon_lance',
      'mask_of_madness',
      'mage_slayer',
      'swift_blink',
    ]),
  },
  {
    id: 'farming',
    name: 'Greedy / Farm',
    tag: 'Farm',
    summaryPrefix: 'Scaling farm route around',
    preferredBoots: ['power_treads', 'phase_boots', 'travel_boots'],
    items: new Set([
      'bfury',
      'radiance',
      'maelstrom',
      'mjollnir',
      'hand_of_midas',
      'mask_of_madness',
    ]),
  },
  {
    id: 'tank',
    name: 'Tank / Aura',
    tag: 'Tank',
    summaryPrefix: 'Frontline & team aura build around',
    preferredBoots: ['phase_boots', 'guardian_greaves', 'arcane_boots', 'boots_of_bearing'],
    items: new Set([
      'pipe',
      'crimson_guard',
      'guardian_greaves',
      'mekansm',
      'vladmir',
      'blade_mail',
      'vanguard',
      'heart',
      'eternal_shroud',
      'lotus_orb',
      'heavens_halberd',
      'shivas_guard',
      'assault',
      'boots_of_bearing',
      'overwhelming_blink',
    ]),
  },
  {
    id: 'utility',
    name: 'Utility / Save',
    tag: 'Utility',
    summaryPrefix: 'Team utility & save route around',
    preferredBoots: ['arcane_boots', 'tranquil_boots', 'boots_of_bearing', 'guardian_greaves'],
    items: new Set([
      'glimmer_cape',
      'force_staff',
      'solar_crest',
      'pavise',
      'spirit_vessel',
      'lotus_orb',
      'aeon_disk',
      'ghost',
      'cyclone',
      'holy_locket',
      'boots_of_bearing',
      'guardian_greaves',
      'pipe',
      'wind_waker',
      'aether_lens',
    ]),
  },
];

const FLEX_ANCHOR_ITEMS = new Set(['black_king_bar', 'blink', 'aghanims_shard']);

// Matchup-dependent defensive, utility, and counter items for STRATZ Situational section
const STRATZ_SITUATIONAL_SLUGS = new Set([
  'black_king_bar',
  'sphere',
  'lotus_orb',
  'manta',
  'cyclone',
  'aeon_disk',
  'ghost',
  'glimmer_cape',
  'force_staff',
  'pavise',
  'solar_crest',
  'monkey_king_bar',
  'nullifier',
  'spirit_vessel',
  'silver_edge',
  'orchid',
  'rod_of_atos',
  'gungir',
  'heavens_halberd',
  'diffusal_blade',
  'mage_slayer',
  'pipe',
  'crimson_guard',
  'eternal_shroud',
  'blade_mail',
  'vanguard',
  'mekansm',
  'ancient_janggo',
  'vladmir',
  'holy_locket',
  'aether_lens',
  'blink',
  'invis_sword',
  'aghanims_shard',
  'consecrated_wraps',
  'bloodslinger',
  'phylactery',
  'mask_of_madness',
  'armlet',
  'echo_sabre',
  'dragon_lance',
  'witch_blade',
  'desolator',
]);

// High-tier scaling & luxury late-game items for STRATZ Late Game section
const STRATZ_LATE_LUXURY_SLUGS = new Set([
  'abyssal_blade',
  'assault',
  'bloodstone',
  'bloodthorn',
  'boots_of_bearing',
  'butterfly',
  'crellas_crozier',
  'dagon_5',
  'devastator',
  'disperser',
  'ethereal_blade',
  'greater_crit',
  'guardian_greaves',
  'harpoon',
  'heart',
  'hurricane_pike',
  'hydras_breath',
  'khanda',
  'mjollnir',
  'moon_shard',
  'octarine_core',
  'overwhelming_blink',
  'radiance',
  'rapier',
  'refresher',
  'satanic',
  'sheepstick',
  'shivas_guard',
  'skadi',
  'swift_blink',
  'arcane_blink',
  'travel_boots',
  'travel_boots_2',
  'ultimate_scepter',
  'wind_waker',
]);

// Patch 7.38+ attribute overrides in case STRATZ hero constants lag behind Valve updates
const HERO_ATTR_OVERRIDES = {
  furion: 'all',
};

const heroIconUrl = (slug) => `${VALVE_CDN_BASE}/heroes/${slug}.png`;
const itemIconUrl = (slug) => `${VALVE_CDN_BASE}/items/${slug}.png`;
const abilityIconUrl = (slug) => `${VALVE_CDN_BASE}/abilities/${slug}.png`;

const round1 = (n) => Math.round(n * 10) / 10;
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function parseArgs(argv) {
  const args = { mock: false, introspect: false, out: DEFAULT_OUT, heroes: null };
  for (let i = 0; i < argv.length; i += 1) {
    const token = argv[i];
    if (token === '--mock') args.mock = true;
    else if (token === '--introspect') args.introspect = true;
    else if (token === '--out' && argv[i + 1]) {
      args.out = path.resolve(process.cwd(), argv[++i]);
    } else if (token === '--heroes' && argv[i + 1]) {
      args.heroes = argv[++i]
        .split(',')
        .map((v) => Number(v.trim()))
        .filter((n) => Number.isSafeInteger(n) && n > 0);
    }
  }
  return args;
}

function cleanSlug(raw, prefix) {
  if (!raw || typeof raw !== 'string') return '';
  return raw.startsWith(prefix) ? raw.slice(prefix.length) : raw;
}

function normalizeAttr(raw) {
  const v = String(raw ?? '').toLowerCase();
  if (v === 'str' || v === 'strength' || v === '0') return 'str';
  if (v === 'agi' || v === 'agility' || v === '1') return 'agi';
  if (v === 'int' || v === 'intelligence' || v === '2') return 'int';
  return 'all';
}

function parseNeutralTier(raw) {
  if (raw == null) return null;
  const s = String(raw).toUpperCase().replace('TIER_', '');
  const n = Number(s);
  return Number.isSafeInteger(n) && n >= 1 && n <= 5 ? n : null;
}

function cleanTalentText(raw) {
  const txt = String(raw ?? '').replace(/\s+/g, ' ').trim();
  if (!txt || txt.includes('{')) return '';
  return txt;
}

function writeAtomicJson(outPath, payload) {
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  const tmpPath = `${outPath}.tmp`;
  const serialized = JSON.stringify(payload);
  // Sanity-check serialization before replacing committed file
  const verified = JSON.parse(serialized);
  if (!verified || !Array.isArray(verified.heroes) || verified.heroes.length === 0) {
    throw new Error('Refusing to write empty hero builds payload.');
  }
  fs.writeFileSync(tmpPath, serialized, 'utf8');
  fs.renameSync(tmpPath, outPath);
}

// ---------------------------------------------------------------------------
// STRATZ GraphQL Client (mandatory headers + throttling + retries)
// ---------------------------------------------------------------------------

let lastRequestTs = 0;

async function stratzQuery(query, variables, token) {
  for (let attempt = 1; attempt <= MAX_RETRIES; attempt += 1) {
    const waitGap = REQUEST_GAP_MS - (Date.now() - lastRequestTs);
    if (waitGap > 0) await sleep(waitGap);
    lastRequestTs = Date.now();

    let res;
    try {
      res = await fetch(STRATZ_ENDPOINT, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'User-Agent': 'STRATZ_API',
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({ query, variables }),
        signal: AbortSignal.timeout(30_000),
      });
    } catch (err) {
      if (attempt < MAX_RETRIES) {
        const backoff = Math.min(60_000, 5_000 * attempt) + Math.floor(Math.random() * 1000);
        console.warn(`[STRATZ] Network error (attempt ${attempt}/${MAX_RETRIES}): ${err.message}. Retrying in ${Math.round(backoff / 1000)}s...`);
        await sleep(backoff);
        continue;
      }
      throw err;
    }

    if (res.status === 429 || res.status >= 500) {
      if (attempt < MAX_RETRIES) {
        const retryAfter = Number(res.headers.get('retry-after'));
        const backoff =
          Number.isFinite(retryAfter) && retryAfter > 0
            ? retryAfter * 1000
            : Math.min(60_000, 10_000 * attempt) + Math.floor(Math.random() * 1500);
        console.warn(`[STRATZ] HTTP ${res.status} (attempt ${attempt}/${MAX_RETRIES}). Waiting ${Math.round(backoff / 1000)}s...`);
        await sleep(backoff);
        continue;
      }
      throw new Error(`STRATZ HTTP ${res.status} after ${MAX_RETRIES} retries`);
    }

    const contentType = res.headers.get('content-type') || '';
    const text = await res.text();
    if (!contentType.includes('application/json')) {
      const cfMitigated = res.headers.get('cf-mitigated') || '';
      throw new Error(
        `STRATZ returned non-JSON (${res.status}${cfMitigated ? `, cf-mitigated: ${cfMitigated}` : ''}). Check STRATZ_API_TOKEN and User-Agent: STRATZ_API.`,
      );
    }

    if (!res.ok) {
      throw new Error(`STRATZ HTTP ${res.status}: ${text.slice(0, 260)}`);
    }

    const json = JSON.parse(text);
    if (Array.isArray(json.errors) && json.errors.length > 0 && !json.data) {
      throw new Error(`STRATZ GraphQL error: ${json.errors[0].message}`);
    }
    return json.data;
  }
  throw new Error('STRATZ request exhausted retries.');
}

async function probeStratzSchema(token) {
  const query = `{
    heroStatsType: __type(name: "HeroStatsQuery") {
      fields { name args { name } }
    }
    constantsType: __type(name: "ConstantQuery") {
      fields { name }
    }
    heroType: __type(name: "HeroType") {
      fields { name }
    }
    heroStatType: __type(name: "HeroStatType") {
      fields { name }
    }
    itemStatType: __type(name: "ItemStatType") {
      fields { name }
    }
    matchUpType: __type(name: "HeroMatchupType") {
      fields { name }
    }
  }`;
  try {
    const data = await stratzQuery(query, {}, token);
    const toSet = (t) => new Set((t?.fields ?? []).map((f) => f.name));
    return {
      heroStatsFields: toSet(data?.heroStatsType),
      constantsFields: toSet(data?.constantsType),
      heroFields: toSet(data?.heroType),
      heroStatFields: toSet(data?.heroStatType),
      itemStatFields: toSet(data?.itemStatType),
      matchUpFields: toSet(data?.matchUpType),
      introspected: true,
    };
  } catch (err) {
    console.warn(`[STRATZ] Introspection probe skipped (${err.message}); using verified 2026 field defaults.`);
    return {
      heroStatsFields: new Set([
        'stats',
        'matchUp',
        'itemStartingPurchase',
        'itemBootPurchase',
        'itemFullPurchase',
        'itemNeutral',
        'talent',
        'abilityMinLevel',
        'abilityMaxLevel',
      ]),
      constantsFields: new Set(['gameVersions', 'heroes', 'items', 'abilities']),
      heroFields: new Set(['id', 'name', 'displayName', 'shortName', 'aliases', 'stats', 'abilities', 'talents']),
      heroStatFields: new Set(['primaryAttributeEnum']),
      itemStatFields: new Set(['cost', 'isRecipe', 'isPurchasable', 'neutralItemTier']),
      matchUpFields: new Set(['vs', 'with']),
      introspected: false,
    };
  }
}

function buildConstantsQuery(schema) {
  const attrField = schema.heroStatFields.has('primaryAttributeEnum')
    ? 'primaryAttributeEnum'
    : 'primaryAttribute';
  const neutralTierField = schema.itemStatFields?.has('neutralItemTier')
    ? 'neutralItemTier'
    : '';

  return `{
    constants {
      gameVersions { id name asOfDateTime }
      heroes {
        id
        name
        displayName
        shortName
        aliases
        stats { ${attrField} }
        abilities { slot abilityId }
        talents { slot abilityId }
      }
      items {
        id
        name
        displayName
        shortName
        stat { cost isRecipe isPurchasable ${neutralTierField} }
        components { componentId }
      }
      abilities {
        id
        name
        isTalent
        language { displayName }
        stat { isUltimate isGrantedByScepter isGrantedByShard isInnate maxLevel }
      }
    }
  }`;
}

function buildHeroStatsQuery(
  heroId,
  {
    includeRankBrackets = true,
    includeNeutrals = true,
    includeMatchUp = true,
    includeMatchUpWith = true,
  } = {},
) {
  const posBlocks = POSITIONS.map((p) => {
    const posEnum = POSITION_META[p].enumName;
    const filter = `heroId: ${heroId}, bracketBasicIds: [${BRACKETS}], positionIds: [${posEnum}]`;
    const neutralLine = includeNeutrals
      ? `ni${p}: itemNeutral(${filter}) { itemId matchCount winCount equippedMatchCount equippedMatchWinCount }`
      : '';
    return `
      s${p}: itemStartingPurchase(${filter}) { itemId instance wasGiven matchCount winCount }
      b${p}: itemBootPurchase(${filter}) { itemId timeAverage matchCount winCount }
      f${p}: itemFullPurchase(${filter}, matchLimit: 5) { itemId instance time matchCount winCount }
      ${neutralLine}
      t${p}: talent(${filter}) { abilityId matchCount winCount }
      n${p}: abilityMinLevel(${filter}) { abilityId level matchCount }
      x${p}: abilityMaxLevel(${filter}) { abilityId level matchCount }
    `;
  }).join('\n');

  const rankBlocks = includeRankBrackets
    ? Object.entries(RANK_BRACKETS)
        .map(
          ([key, enums]) => `
      rank_${key}: stats(
        heroIds: [${heroId}]
        bracketBasicIds: [${enums}]
        groupByPosition: true
        groupByTime: true
        maxTime: 0
      ) {
        position
        matchCount
        winCount
      }`,
        )
        .join('\n')
    : '';

  const matchUpBlock = includeMatchUp
    ? `matchUp(heroId: ${heroId}, bracketBasicIds: [${BRACKETS}], take: 200) {
        vs { heroId2 matchCount winCount synergy }
        ${includeMatchUpWith ? 'with { heroId2 matchCount winCount synergy }' : ''}
      }`
    : '';

  return `{
    heroStats {
      posStats: stats(
        heroIds: [${heroId}]
        bracketBasicIds: [${BRACKETS}]
        groupByPosition: true
        groupByTime: true
        maxTime: 0
      ) {
        position
        time
        matchCount
        winCount
      }
      ${rankBlocks}
      ${matchUpBlock}
      ${posBlocks}
    }
  }`;
}

// ---------------------------------------------------------------------------
// STRATZ Response Normalization
// ---------------------------------------------------------------------------

function weightedMedian(minuteMap) {
  const entries = [...minuteMap.entries()].sort((a, b) => a[0] - b[0]);
  const total = entries.reduce((sum, [, count]) => sum + count, 0);
  if (total <= 0) return 0;
  let acc = 0;
  for (const [minute, count] of entries) {
    acc += count;
    if (acc >= total / 2) return minute;
  }
  return entries[entries.length - 1][0];
}

function weightedAverageLevel(rows, abilityId) {
  let sumWeighted = 0;
  let total = 0;
  for (const r of rows) {
    if (r.abilityId !== abilityId || !r.matchCount) continue;
    sumWeighted += r.level * r.matchCount;
    total += r.matchCount;
  }
  return total > 0 ? sumWeighted / total : 99;
}

function extractHeroAbilities(rawHero, abilityMap) {
  const slots = [...(rawHero.abilities ?? [])].sort((a, b) => a.slot - b.slot);
  const basic = [];
  const seenNames = new Set();
  let ultimate = null;

  for (const entry of slots) {
    const ab = abilityMap.get(entry.abilityId);
    if (!ab || !ab.name || ab.name === 'generic_hidden' || ab.isTalent) continue;
    if (SKIP_DUPLICATE_ABILITIES.has(ab.name)) continue;
    const stat = ab.stat ?? {};
    if (stat.isInnate || stat.isGrantedByShard || stat.isGrantedByScepter || stat.maxLevel === 0) {
      continue;
    }
    const displayName = ab.language?.displayName || ab.name;
    const isUlt = entry.slot === 6 || Boolean(stat.isUltimate);
    const meta = {
      id: ab.id,
      name: displayName,
      slug: ab.name,
      iconUrl: abilityIconUrl(ab.name),
      slot: entry.slot,
    };
    if (isUlt && !ultimate) {
      ultimate = meta;
    } else if (!isUlt && basic.length < 3) {
      const normName = displayName.trim().toLowerCase();
      if (seenNames.has(normName)) continue;
      seenNames.add(normName);
      basic.push(meta);
    }
  }

  const keys = ['Q', 'W', 'E'];
  const result = basic.map((b, i) => ({
    id: b.id,
    key: keys[i],
    name: b.name,
    slug: b.slug,
    iconUrl: b.iconUrl,
  }));

  if (ultimate) {
    result.push({
      id: ultimate.id,
      key: 'R',
      name: ultimate.name,
      slug: ultimate.slug,
      iconUrl: ultimate.iconUrl,
    });
  }
  return result;
}

function synthesizeSkillOrder(abilities, minRows, maxRows) {
  const basics = abilities.filter((a) => a.key !== 'R');
  const ult = abilities.find((a) => a.key === 'R') ?? null;

  const unlockOrder = [...basics].sort(
    (a, b) => weightedAverageLevel(minRows, a.id) - weightedAverageLevel(minRows, b.id),
  );
  const maxOrder = [...basics].sort(
    (a, b) => weightedAverageLevel(maxRows, a.id) - weightedAverageLevel(maxRows, b.id),
  );

  const levelsTaken = new Map(basics.map((b) => [b.key, 0]));
  const steps = [];

  for (let heroLevel = 1; heroLevel <= 18; heroLevel += 1) {
    if ((heroLevel === 6 || heroLevel === 12 || heroLevel === 18) && ult) {
      steps.push({ level: heroLevel, slot: 'R', abilityName: ult.name });
      continue;
    }
    if (heroLevel === 10 || heroLevel === 15) {
      steps.push({ level: heroLevel, slot: 'T', abilityName: `Level ${heroLevel} Talent` });
      continue;
    }

    const maxAllowedRank = Math.min(4, Math.ceil(heroLevel / 2));
    let chosen = null;

    // Early unlocking (Lv 1-3): prefer unlocking skills in their observed first-point order
    if (heroLevel <= 3) {
      chosen = unlockOrder.find((b) => (levelsTaken.get(b.key) ?? 0) === 0);
    }

    // Otherwise invest in the highest-priority maxOrder skill that is legal at this level
    if (!chosen) {
      chosen = maxOrder.find((b) => (levelsTaken.get(b.key) ?? 0) < maxAllowedRank);
    }

    if (chosen) {
      levelsTaken.set(chosen.key, (levelsTaken.get(chosen.key) ?? 0) + 1);
      steps.push({ level: heroLevel, slot: chosen.key, abilityName: chosen.name });
    } else {
      steps.push({ level: heroLevel, slot: '+', abilityName: 'Attribute Bonus' });
    }
  }
  return steps;
}

function normalizeTalents(rawHero, talentRows, abilityMap) {
  const countMap = new Map();
  for (const row of talentRows) {
    if (!row?.abilityId || !row?.matchCount) continue;
    const prev = countMap.get(row.abilityId) ?? { matches: 0, wins: 0 };
    prev.matches += row.matchCount;
    prev.wins += row.winCount ?? 0;
    countMap.set(row.abilityId, prev);
  }

  const tierLevels = [10, 15, 20, 25];
  const byTier = new Map(tierLevels.map((lv) => [lv, []]));

  for (const t of [...(rawHero.talents ?? [])].sort((a, b) => a.slot - b.slot)) {
    const tierIdx = Math.floor(t.slot / 2);
    if (tierIdx < 0 || tierIdx >= tierLevels.length) continue;
    const ab = abilityMap.get(t.abilityId);
    const label = cleanTalentText(ab?.language?.displayName) || `Talent #${t.abilityId}`;
    const stat = countMap.get(t.abilityId) ?? { matches: 0, wins: 0 };
    byTier.get(tierLevels[tierIdx]).push({
      slot: t.slot,
      id: t.abilityId,
      name: label,
      matches: stat.matches,
      wins: stat.wins,
    });
  }

  const tiers = [];
  for (const lv of tierLevels) {
    const pair = byTier.get(lv);
    if (!pair || pair.length < 2) continue;
    // Valve/STRATZ convention: even slot (0,2,4,6) is Right; odd slot (1,3,5,7) is Left
    const rightRaw = pair[0];
    const leftRaw = pair[1];
    const total = Math.max(1, leftRaw.matches + rightRaw.matches);

    const leftPick = round1((leftRaw.matches / total) * 100);
    const rightPick = round1(100 - leftPick);
    const leftWr = leftRaw.matches > 0 ? round1((leftRaw.wins / leftRaw.matches) * 100) : 50;
    const rightWr = rightRaw.matches > 0 ? round1((rightRaw.wins / rightRaw.matches) * 100) : 50;
    const leftRec = leftRaw.matches >= rightRaw.matches;

    tiers.push({
      level: lv,
      left: {
        id: leftRaw.id,
        name: leftRaw.name,
        pickRate: leftPick,
        winRate: leftWr,
        recommended: leftRec,
      },
      right: {
        id: rightRaw.id,
        name: rightRaw.name,
        pickRate: rightPick,
        winRate: rightWr,
        recommended: !leftRec,
      },
    });
  }
  return tiers;
}

function collectComponentTree(itemIds, itemMap) {
  const components = new Set();
  const stack = [];
  for (const id of itemIds) {
    const meta = itemMap.get(id);
    if (!meta) continue;
    for (const cmpId of meta.componentIds ?? []) {
      stack.push(cmpId);
    }
  }
  while (stack.length > 0) {
    const cur = stack.pop();
    if (components.has(cur)) continue;
    components.add(cur);
    const meta = itemMap.get(cur);
    if (!meta) continue;
    for (const cmpId of meta.componentIds ?? []) {
      stack.push(cmpId);
    }
  }
  return components;
}

function sortByTiming(a, b) {
  const minA = a.avgMinute ?? 999;
  const minB = b.avgMinute ?? 999;
  if (minA !== minB) return minA - minB;
  const costA = a.cost ?? a.meta?.cost ?? 0;
  const costB = b.cost ?? b.meta?.cost ?? 0;
  if (costA !== costB) return costA - costB;
  return (b.pickRate ?? b.share ?? 0) - (a.pickRate ?? a.share ?? 0);
}

function toItemEntry(c) {
  return {
    id: c.meta.id,
    name: c.meta.name,
    shortName: c.meta.shortName,
    cost: c.meta.cost,
    iconUrl: itemIconUrl(c.meta.shortName),
    avgMinute: c.avgMinute,
    pickRate: round1(c.share * 100),
    winRate: c.winRate,
  };
}

function dominantArchetypeId(coreItems) {
  let bestId = null;
  let bestHits = 0;
  for (const arch of ARCHETYPE_DEFS) {
    const hits = coreItems.filter((it) => arch.items.has(it.shortName)).length;
    if (hits > bestHits) {
      bestHits = hits;
      bestId = arch.id;
    }
  }
  return bestId;
}

function normalizeItemsAndPaths(startRows, bootRows, fullRows, posMatches, posWinRate, itemMap) {
  const startBase = Math.max(
    posMatches,
    ...startRows.filter((r) => !r.wasGiven).map((r) => r.matchCount || 0),
    1,
  );

  const startCounts = new Map();
  const startPeak = new Map();
  for (const row of startRows) {
    if (row.wasGiven) continue;
    const meta = itemMap.get(row.itemId);
    if (!meta || SKIP_STARTING_ITEMS.has(meta.shortName)) continue;
    if ((row.matchCount || 0) < startBase * 0.28) continue;
    startCounts.set(row.itemId, (startCounts.get(row.itemId) ?? 0) + 1);
    startPeak.set(row.itemId, Math.max(startPeak.get(row.itemId) ?? 0, row.matchCount || 0));
  }

  const starting = [];
  let goldSpent = 0;
  for (const itemId of [...startCounts.keys()].sort((a, b) => (startPeak.get(b) ?? 0) - (startPeak.get(a) ?? 0))) {
    const meta = itemMap.get(itemId);
    const qty = Math.min(3, startCounts.get(itemId) ?? 1);
    const totalCost = meta.cost * qty;
    if (goldSpent + totalCost > 600 || starting.length >= 6) continue;
    goldSpent += totalCost;
    starting.push({
      id: meta.id,
      name: meta.name,
      shortName: meta.shortName,
      cost: meta.cost,
      iconUrl: itemIconUrl(meta.shortName),
      ...(qty > 1 ? { qty } : {}),
    });
  }

  const validBoots = [...bootRows]
    .filter((r) => itemMap.has(r.itemId) && r.matchCount > 0)
    .sort((a, b) => b.matchCount - a.matchCount);
  const topBoot = validBoots[0] ?? null;

  const fullAgg = new Map();
  for (const row of fullRows) {
    if ((row.instance ?? 0) !== 0 || !row.matchCount) continue;
    const meta = itemMap.get(row.itemId);
    if (!meta || meta.isRecipe || meta.neutralTier || SKIP_BUILD_ITEMS.has(meta.shortName)) continue;
    const agg = fullAgg.get(row.itemId) ?? { count: 0, wins: 0, minutes: new Map() };
    agg.count += row.matchCount;
    agg.wins += row.winCount ?? 0;
    const min = Math.max(0, Math.round(row.time ?? 0));
    agg.minutes.set(min, (agg.minutes.get(min) ?? 0) + row.matchCount);
    fullAgg.set(row.itemId, agg);
  }

  const fullBase = Math.max(posMatches, ...[...fullAgg.values()].map((v) => v.count), 1);

  const allStatsEntries = [...fullAgg.entries()].map(([itemId, agg]) => {
    const meta = itemMap.get(itemId);
    return {
      meta,
      count: agg.count,
      share: agg.count / fullBase,
      winRate: round1((agg.wins / Math.max(1, agg.count)) * 100),
      avgMinute: weightedMedian(agg.minutes),
    };
  });

  // Lookup map (by item shortName) for enriching handcrafted guides with live STRATZ stats
  const itemStatsBySlug = new Map();
  for (const entry of allStatsEntries) {
    if (entry.count < 5) continue;
    itemStatsBySlug.set(entry.meta.shortName, {
      count: entry.count,
      share: entry.share,
      pickRate: round1(Math.min(100, entry.share * 100)),
      winRate: entry.winRate,
      avgMinute: entry.avgMinute,
    });
  }
  for (const bootRow of validBoots) {
    const bm = itemMap.get(bootRow.itemId);
    if (!bm) continue;
    const bootStat = {
      count: bootRow.matchCount ?? 0,
      share: Math.min(1, (bootRow.matchCount ?? 0) / fullBase),
      pickRate: round1(Math.min(100, ((bootRow.matchCount ?? 0) / fullBase) * 100)),
      winRate: round1(((bootRow.winCount ?? 0) / Math.max(1, bootRow.matchCount ?? 1)) * 100),
      avgMinute: Math.max(3, Math.round((bootRow.timeAverage ?? 420) / 60)),
    };
    const prev = itemStatsBySlug.get(bm.shortName);
    if (!prev || bootStat.count > prev.count) {
      itemStatsBySlug.set(bm.shortName, bootStat);
    }
  }

  const candidates = allStatsEntries.filter((c) => c.share >= 0.04);
  const allCandidateUpgradeComps = collectComponentTree(
    candidates.map((c) => c.meta.id),
    itemMap,
  );

  const isPureComponentBlocked = (cand) => {
    const slug = cand.meta.shortName;
    if (PURE_COMPONENT_SLUGS.has(slug) && allCandidateUpgradeComps.has(cand.meta.id)) {
      return true;
    }
    // Late melee Dragon Lance (22m+) is just a recipe component for Harpoon / Abyssal / Hydra's Breath
    if (slug === 'dragon_lance' && cand.avgMinute >= 22 && allCandidateUpgradeComps.has(cand.meta.id)) {
      return true;
    }
    return false;
  };

  const isStandalonePowerSpike = (cand) => {
    const slug = cand.meta.shortName;
    if (!STANDALONE_UPGRADE_BASES.has(slug)) return false;
    if (slug === 'dragon_lance' && cand.avgMinute >= 22) return false;
    return true;
  };

  const bootEntryFromRow = (bootRow) => {
    if (!bootRow) return null;
    const bootMeta = itemMap.get(bootRow.itemId);
    if (!bootMeta) return null;
    return {
      id: bootMeta.id,
      name: bootMeta.name,
      shortName: bootMeta.shortName,
      cost: bootMeta.cost,
      iconUrl: itemIconUrl(bootMeta.shortName),
      avgMinute: Math.max(3, Math.round((bootRow.timeAverage ?? 420) / 60)),
      pickRate: round1(Math.min(100, ((bootRow.matchCount ?? 0) / fullBase) * 100)),
      winRate: round1(((bootRow.winCount ?? 0) / Math.max(1, bootRow.matchCount ?? 1)) * 100),
    };
  };

  const isLateTravelBoot = (bootEntry) =>
    Boolean(
      bootEntry &&
        (bootEntry.shortName === 'travel_boots' || bootEntry.shortName === 'travel_boots_2') &&
        (bootEntry.avgMinute ?? 0) > 15,
    );

  // Smart Core picker honoring: 1st-Core anchor, 7-minute upgrade time-gap rule,
  // pure component suppression, mutually exclusive farming items, and style coherence.
  const pickCoreAndUpgrades = (pool, { maxCore = 5, anchor = null, exclusiveFarm = true, forbidSlugs = null } = {}) => {
    const corePicked = [];
    const deferredUpgrades = [];
    const rivalFarmCandidates = [];
    const seenIds = new Set();

    const tryAddCandidate = (cand, { isAnchor = false } = {}) => {
      if (!cand || seenIds.has(cand.meta.id)) return;
      if (forbidSlugs && forbidSlugs.has(cand.meta.shortName)) return;
      if (!isAnchor && isPureComponentBlocked(cand)) return;

      if (exclusiveFarm && EXCLUSIVE_FARM_SLUGS.has(cand.meta.shortName)) {
        const existingFarm = corePicked.find((p) => EXCLUSIVE_FARM_SLUGS.has(p.meta.shortName));
        if (existingFarm) {
          rivalFarmCandidates.push(cand);
          return;
        }
      }

      // Style coherence guard: once top 3 core items establish a Magic core, stop low-share physical items sneaking in
      if (!isAnchor && corePicked.length >= 3 && PURE_PHYSICAL_POLLUTERS.has(cand.meta.shortName)) {
        const coreArch = dominantArchetypeId(corePicked.slice(0, 3).map((x) => x.meta));
        if (coreArch === 'magic' && cand.share < 0.28) return;
      }

      const candComps = collectComponentTree([cand.meta.id], itemMap);

      // Case A: cand is an upgrade of an already-picked Core item
      let deferredDueToBase = false;
      for (let i = corePicked.length - 1; i >= 0; i -= 1) {
        const existing = corePicked[i];
        if (!candComps.has(existing.meta.id) || existing.meta.cost >= cand.meta.cost) continue;
        const gap = (cand.avgMinute ?? 30) - (existing.avgMinute ?? 15);
        if (isStandalonePowerSpike(existing) && gap >= UPGRADE_GAP_MIN) {
          // Player actively uses base item for 7+ mins -> keep base in Core, move upgrade to Late!
          deferredUpgrades.push(cand);
          seenIds.add(cand.meta.id);
          deferredDueToBase = true;
          break;
        }
        // Bought back-to-back (<= 6 min) or pure recipe piece -> supersede existing with finished upgrade
        corePicked.splice(i, 1);
      }
      if (deferredDueToBase) return;

      // Case B: cand is a component of an already-picked Core upgrade
      for (let i = corePicked.length - 1; i >= 0; i -= 1) {
        const existing = corePicked[i];
        const existingComps = collectComponentTree([existing.meta.id], itemMap);
        if (!existingComps.has(cand.meta.id) || cand.meta.cost >= existing.meta.cost) continue;
        const gap = (existing.avgMinute ?? 30) - (cand.avgMinute ?? 15);
        if (isStandalonePowerSpike(cand) && gap >= UPGRADE_GAP_MIN) {
          // Swap: move late upgrade to Late, keep earlier mid-game power spike in Core!
          corePicked.splice(i, 1);
          deferredUpgrades.push(existing);
        } else {
          // Pure piece or rapid upgrade -> skip sub-component
          seenIds.add(cand.meta.id);
          return;
        }
      }

      if (corePicked.length >= maxCore) return;
      corePicked.push(cand);
      seenIds.add(cand.meta.id);
    };

    if (anchor) {
      tryAddCandidate(anchor, { isAnchor: true });
    }
    for (const cand of pool) {
      if (corePicked.length >= maxCore && rivalFarmCandidates.length >= 2) break;
      tryAddCandidate(cand);
    }

    return { corePicked, deferredUpgrades, rivalFarmCandidates };
  };

  const pickLateAndSituational = (basePool, deferredUpgrades, corePicked, usedIds) => {
    const coreCompIds = collectComponentTree(
      corePicked.map((x) => x.meta.id),
      itemMap,
    );
    const deferredIds = new Set(deferredUpgrades.map((d) => d.meta.id));
    const orderedPool = [
      ...deferredUpgrades.sort((a, b) => b.share - a.share),
      ...basePool.filter((x) => !deferredIds.has(x.meta.id)),
    ];

    const latePicked = [];
    const situationalPicked = [];
    const seenPostIds = new Set();
    const postCompIds = new Set();

    const addUnique = (targetArr, cand, candComps) => {
      for (let i = targetArr.length - 1; i >= 0; i -= 1) {
        if (candComps.has(targetArr[i].meta.id) && targetArr[i].meta.cost < cand.meta.cost) {
          targetArr.splice(i, 1);
        }
      }
      targetArr.push(cand);
      seenPostIds.add(cand.meta.id);
      for (const id of candComps) postCompIds.add(id);
    };

    for (const cand of orderedPool) {
      if (latePicked.length >= 5 && situationalPicked.length >= 6) break;
      if (usedIds.has(cand.meta.id) || seenPostIds.has(cand.meta.id) || postCompIds.has(cand.meta.id)) {
        continue;
      }
      if (BOOT_SLUGS.has(cand.meta.shortName) && !deferredIds.has(cand.meta.id)) continue;
      if (isPureComponentBlocked(cand)) continue;
      // Do not show a sub-component of a Core item in Late/Situational (upgrades OF Core items ARE allowed!)
      if (coreCompIds.has(cand.meta.id)) continue;

      const slug = cand.meta.shortName;
      const isDeferred = deferredIds.has(cand.meta.id);
      const isLateItem =
        isDeferred ||
        (!STRATZ_SITUATIONAL_SLUGS.has(slug) &&
          (STRATZ_LATE_LUXURY_SLUGS.has(slug) ||
            (cand.meta.cost >= 4200 && (cand.avgMinute ?? 0) >= 32) ||
            (cand.meta.cost >= 3500 && (cand.avgMinute ?? 0) >= 35)));

      const candComps = collectComponentTree([cand.meta.id], itemMap);
      if (isLateItem) {
        if (latePicked.length < 5) {
          addUnique(latePicked, cand, candComps);
        }
      } else if (situationalPicked.length < 6) {
        addUnique(situationalPicked, cand, candComps);
      }
    }

    return {
      late: latePicked.map(toItemEntry).sort(sortByTiming),
      situational: situationalPicked
        .map(toItemEntry)
        .sort((a, b) => (b.pickRate ?? 0) - (a.pickRate ?? 0) || (a.avgMinute ?? 99) - (b.avgMinute ?? 99)),
    };
  };

  const buildStandardPhases = (bootRow) => {
    const early = [];
    const usedIds = new Set();
    const bootEntry = bootEntryFromRow(bootRow);
    const lateTravel = isLateTravelBoot(bootEntry);

    if (bootEntry && !lateTravel) {
      usedIds.add(bootEntry.id);
      early.push(bootEntry);
    } else if (lateTravel) {
      // If hero buys late Boots of Travel (20m+), see if players also buy an early lane boot (<= 14m)
      const earlyLaneBoot = validBoots
        .map(bootEntryFromRow)
        .find((b) => b && b.id !== bootEntry.id && !isLateTravelBoot(b) && (b.pickRate ?? 0) >= 18 && (b.avgMinute ?? 99) <= 14);
      if (earlyLaneBoot) {
        usedIds.add(earlyLaneBoot.id);
        early.push(earlyLaneBoot);
      }
    }

    // Step 1: Lock the true 1st-Core anchor in the First-Core Window (minutes 8–23)
    const firstCoreAnchor =
      candidates
        .filter(
          (x) =>
            !usedIds.has(x.meta.id) &&
            !BOOT_SLUGS.has(x.meta.shortName) &&
            !isPureComponentBlocked(x) &&
            x.meta.cost >= 1850 &&
            x.avgMinute >= 8 &&
            x.avgMinute <= 23 &&
            x.share >= 0.14,
        )
        .sort((a, b) => b.share - a.share)[0] ?? null;

    // Step 2: Build Core pool favoring true mid-game items (<= 33m) before ultra-late items (34m+)
    const coreCandidates = candidates
      .filter(
        (x) =>
          !usedIds.has(x.meta.id) &&
          !BOOT_SLUGS.has(x.meta.shortName) &&
          !isPureComponentBlocked(x) &&
          x.meta.cost >= 1700 &&
          x.share >= 0.14,
      )
      .sort((a, b) => {
        const aLate = (a.avgMinute ?? 25) >= 34 ? 1 : 0;
        const bLate = (b.avgMinute ?? 25) >= 34 ? 1 : 0;
        if (aLate !== bLate) return aLate - bLate;
        return b.share - a.share;
      });

    const maxCoreSlots = lateTravel ? 4 : 5;
    const { corePicked, deferredUpgrades, rivalFarmCandidates } = pickCoreAndUpgrades(coreCandidates, {
      maxCore: maxCoreSlots,
      anchor: firstCoreAnchor,
      exclusiveFarm: true,
    });

    const coreComponentIds = collectComponentTree(
      corePicked.map((x) => x.meta.id),
      itemMap,
    );

    // Step 3: Fill Early Game laning items (<= 1950g, <= 14m)
    for (const c of candidates
      .filter(
        (x) =>
          !usedIds.has(x.meta.id) &&
          !BOOT_SLUGS.has(x.meta.shortName) &&
          !coreComponentIds.has(x.meta.id) &&
          !corePicked.some((p) => p.meta.id === x.meta.id) &&
          !isPureComponentBlocked(x) &&
          x.meta.cost >= 200 &&
          x.meta.cost <= 1950 &&
          x.avgMinute <= 14 &&
          x.share >= 0.14,
      )
      .sort(sortByTiming)) {
      if (early.length >= 5) break;
      usedIds.add(c.meta.id);
      early.push(toItemEntry(c));
    }
    early.sort(sortByTiming);

    const coreEntries = corePicked
      .filter((x) => !usedIds.has(x.meta.id))
      .map((c) => {
        usedIds.add(c.meta.id);
        return toItemEntry(c);
      });
    if (lateTravel && bootEntry && !usedIds.has(bootEntry.id)) {
      usedIds.add(bootEntry.id);
      coreEntries.push(bootEntry);
    }
    coreEntries.sort(sortByTiming);

    const postCorePool = candidates
      .filter((x) => !usedIds.has(x.meta.id) && x.meta.cost >= 1400)
      .sort((a, b) => b.share - a.share);
    const { late, situational } = pickLateAndSituational(
      postCorePool,
      deferredUpgrades,
      corePicked,
      usedIds,
    );

    return {
      items: { starting, early, core: coreEntries, late, situational },
      corePicked,
      rivalFarmCandidates,
    };
  };

  const stdResult = buildStandardPhases(topBoot);
  const standardItems = stdResult.items;
  const stdCoreNames = standardItems.core.slice(0, 2).map((i) => i.name).join(' → ');
  const stdTopPicks = standardItems.core
    .slice(0, 2)
    .map((i) => i.pickRate)
    .filter((v) => typeof v === 'number');
  const stdEstPick =
    stdTopPicks.length > 0
      ? round1(Math.min(99, stdTopPicks.reduce((s, v) => s + v, 0) / stdTopPicks.length))
      : undefined;

  const paths = [
    {
      id: 'stratz_meta',
      name: 'STRATZ Meta',
      tag: 'Stats',
      source: 'stratz',
      preserveOrder: false,
      summary: stdCoreNames
        ? `Live pub stats progression: ${stdCoreNames}`
        : 'Live pub stats progression for this role.',
      winRate: posWinRate,
      ...(stdEstPick !== undefined ? { pickRate: stdEstPick } : {}),
      items: standardItems,
    },
  ];

  // Discover Alternative STRATZ Build Paths:
  // (A) Strong Rival Farming Route (e.g. Maelstrom Build vs Battle Fury on Faceless Void / Juggernaut)
  const stdCoreSlugs = new Set(standardItems.core.map((i) => i.shortName));
  const stdCoreCompIds = collectComponentTree(standardItems.core.map((i) => i.id), itemMap);
  const stdFarmSlug = standardItems.core.find((i) => EXCLUSIVE_FARM_SLUGS.has(i.shortName))?.shortName ?? null;
  const altCandidates = [];

  for (const rival of stdResult.rivalFarmCandidates.filter((r) => r.share >= 0.14).slice(0, 1)) {
    const forbid = new Set(stdFarmSlug ? [stdFarmSlug] : []);
    const rivalPool = candidates
      .filter(
        (x) =>
          !BOOT_SLUGS.has(x.meta.shortName) &&
          !isPureComponentBlocked(x) &&
          x.meta.cost >= 1700 &&
          x.share >= 0.12,
      )
      .sort((a, b) => b.share - a.share);

    const { corePicked: rCorePicked, deferredUpgrades: rDeferred } = pickCoreAndUpgrades(rivalPool, {
      maxCore: 5,
      anchor: rival,
      exclusiveFarm: true,
      forbidSlugs: forbid,
    });
    const rUsed = new Set(standardItems.early.map((e) => e.id));
    const rCore = rCorePicked.sort(sortByTiming).map((c) => {
      rUsed.add(c.meta.id);
      return toItemEntry(c);
    });
    const rPostPool = candidates
      .filter((x) => !rUsed.has(x.meta.id) && !forbid.has(x.meta.shortName) && x.meta.cost >= 1400)
      .sort((a, b) => b.share - a.share);
    const { late: rLate, situational: rSituational } = pickLateAndSituational(
      rPostPool,
      rDeferred,
      rCorePicked,
      rUsed,
    );

    altCandidates.push({
      score: rival.share + 0.5,
      path: {
        id: `stratz_${rival.meta.shortName}`,
        name: `${rival.meta.name} Build`,
        tag: 'Stats',
        source: 'stratz',
        preserveOrder: false,
        summary: `Alternative ${rival.meta.name} route: ${rCore.slice(0, 2).map((i) => i.name).join(' → ')}`,
        winRate: rival.winRate,
        pickRate: round1(Math.min(99, rival.share * 100)),
        matchCount: rival.count,
        items: {
          starting,
          early: standardItems.early,
          core: rCore,
          late: rLate,
          situational: rSituational,
        },
      },
    });
  }

  // (B) Distinct Item Archetype Routes (Magic vs Physical vs Tank vs Utility)
  const primaryArchId = dominantArchetypeId(standardItems.core);
  const bootTotal = Math.max(1, validBoots.reduce((s, b) => s + b.matchCount, 0));

  for (const arch of ARCHETYPE_DEFS) {
    if (arch.id === primaryArchId) continue;
    const distinctMatches = candidates
      .filter(
        (c) =>
          !BOOT_SLUGS.has(c.meta.shortName) &&
          !stdCoreCompIds.has(c.meta.id) &&
          !isPureComponentBlocked(c) &&
          c.meta.cost >= 1700 &&
          c.share >= 0.06 &&
          arch.items.has(c.meta.shortName) &&
          !stdCoreSlugs.has(c.meta.shortName),
      )
      .sort((a, b) => b.share - a.share);

    if (distinctMatches.length < 2) continue;

    const archCorePool = [
      ...distinctMatches.slice(0, 4),
      ...candidates
        .filter(
          (c) =>
            !distinctMatches.slice(0, 4).some((d) => d.meta.id === c.meta.id) &&
            !isPureComponentBlocked(c) &&
            (arch.items.has(c.meta.shortName) || (FLEX_ANCHOR_ITEMS.has(c.meta.shortName) && c.share >= 0.35)) &&
            c.meta.cost >= 1400 &&
            c.share >= 0.1,
        )
        .sort((a, b) => b.share - a.share)
        .slice(0, 2),
    ];

    const { corePicked: archPicked, deferredUpgrades: archDeferred } = pickCoreAndUpgrades(archCorePool, {
      maxCore: 5,
      anchor: distinctMatches[0],
      exclusiveFarm: true,
    });

    const coreSorted = archPicked.sort(sortByTiming).map(toItemEntry);
    const coreIdSet = new Set(coreSorted.map((i) => i.id));
    const coreSlugSet = new Set(coreSorted.map((i) => i.shortName));
    const diffCount = [...coreSlugSet].filter((s) => !stdCoreSlugs.has(s)).length;
    if (diffCount < 2) continue;

    const archBootRow =
      validBoots.find((b) => {
        const meta = itemMap.get(b.itemId);
        return meta && b.matchCount / bootTotal >= 0.1 && arch.preferredBoots.includes(meta.shortName);
      }) ?? topBoot;
    const archBootEntry = bootEntryFromRow(archBootRow);
    const archLateTravel = isLateTravelBoot(archBootEntry);

    const earlyAlt = [];
    if (archBootEntry && !archLateTravel) {
      earlyAlt.push(archBootEntry);
    } else if (archLateTravel && !coreIdSet.has(archBootEntry.id)) {
      coreSorted.push(archBootEntry);
      coreSorted.sort(sortByTiming);
      coreIdSet.add(archBootEntry.id);
    }
    const compSet = collectComponentTree([...coreIdSet], itemMap);
    for (const e of standardItems.early) {
      if (earlyAlt.length >= 5) break;
      if (!BOOT_SLUGS.has(e.shortName) && !coreIdSet.has(e.id) && !compSet.has(e.id)) {
        earlyAlt.push(e);
      }
    }
    earlyAlt.sort(sortByTiming);

    const altUsed = new Set([...coreIdSet, ...earlyAlt.map((e) => e.id)]);
    const postAltPool = candidates
      .filter(
        (c) =>
          !altUsed.has(c.meta.id) &&
          !BOOT_SLUGS.has(c.meta.shortName) &&
          c.meta.cost >= 1400 &&
          (arch.items.has(c.meta.shortName) || c.share >= 0.08),
      )
      .sort((a, b) => {
        const aHit = arch.items.has(a.meta.shortName) ? 1 : 0;
        const bHit = arch.items.has(b.meta.shortName) ? 1 : 0;
        return bHit - aHit || b.share - a.share;
      });
    const { late: lateAlt, situational: situationalAlt } = pickLateAndSituational(
      postAltPool,
      archDeferred,
      archPicked,
      altUsed,
    );

    const score = distinctMatches.slice(0, 3).reduce((s, c) => s + c.share, 0);
    const estWr = round1(
      distinctMatches.slice(0, 3).reduce((s, c) => s + c.winRate * c.count, 0) /
        Math.max(1, distinctMatches.slice(0, 3).reduce((s, c) => s + c.count, 0)),
    );
    const coreDistinct = coreSorted.filter((i) => !stdCoreSlugs.has(i.shortName));
    const distinctPickVals = coreDistinct
      .slice(0, 2)
      .map((i) => i.pickRate)
      .filter((v) => typeof v === 'number');
    const estPick =
      distinctPickVals.length > 0
        ? round1(distinctPickVals.reduce((s, v) => s + v, 0) / distinctPickVals.length)
        : undefined;
    const anchorNames = coreDistinct.slice(0, 2).map((i) => i.name).join(' → ');

    altCandidates.push({
      score,
      path: {
        id: `stratz_${arch.id}`,
        name: arch.name,
        tag: arch.tag,
        source: 'stratz',
        preserveOrder: false,
        summary: `${arch.summaryPrefix} ${anchorNames}`,
        winRate: estWr,
        ...(estPick !== undefined ? { pickRate: estPick } : {}),
        items: {
          starting,
          early: earlyAlt,
          core: coreSorted,
          late: lateAlt,
          situational: situationalAlt,
        },
      },
    });
  }

  altCandidates
    .sort((a, b) => b.score - a.score)
    .slice(0, 2)
    .forEach((entry) => paths.push(entry.path));

  return { items: standardItems, buildPaths: paths, itemStatsBySlug };
}

// ---------------------------------------------------------------------------
// Hybrid Merger: Overlay Official Steam Guides (Torte de Lini & ImmortalFaith)
// with Live STRATZ Item Stats, Guide-Specific Skills & Talents, and Tooltips
// ---------------------------------------------------------------------------

function buildGuideAbilityTips(guide, abilities) {
  const rawTips = guide.abilityTooltips;
  if (!rawTips || Object.keys(rawTips).length === 0 || !Array.isArray(abilities)) {
    return null;
  }

  const tips = {};
  const matchedSlugs = new Set();

  for (const ab of abilities) {
    const slug = ab.slug.toLowerCase();
    let tip = rawTips[slug];
    if (tip) {
      matchedSlugs.add(slug);
    } else if (slug === 'nevermore_shadowraze1') {
      tip = rawTips.nevermore_shadowraze2 || rawTips.nevermore_shadowraze3;
      if (tip) matchedSlugs.add('nevermore_shadowraze2');
    } else if (slug === 'riki_backstab') {
      tip = rawTips.riki_permanent_invisibility;
      if (tip) matchedSlugs.add('riki_permanent_invisibility');
    }
    if (tip) {
      tips[ab.key] = tip;
    }
  }

  // Fallback for renamed ultimates (if R has no tip yet and exactly 1 hero-prefixed tooltip remains)
  if (!tips.R && abilities.some((a) => a.key === 'R')) {
    const prefix = `${guide.heroSlug}_`;
    const leftover = Object.entries(rawTips).filter(
      ([k]) => k.startsWith(prefix) && !matchedSlugs.has(k),
    );
    if (leftover.length === 1) {
      tips.R = leftover[0][1];
    }
  }

  return Object.keys(tips).length > 0 ? tips : null;
}

function slugToTitle(slug) {
  return String(slug ?? '')
    .split('_')
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
}

function stableSyntheticItemId(slug) {
  let h = 2166136261;
  for (let i = 0; i < slug.length; i += 1) {
    h ^= slug.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return 900000 + (Math.abs(h) % 90000);
}

function normalizeNeutralItems(
  neutralRows,
  fullRows,
  openDotaHeroNeutrals,
  positionId,
  itemMap,
  slugToItemId,
  valveNeutrals,
) {
  const aggByTier = new Map([
    [1, new Map()],
    [2, new Map()],
    [3, new Map()],
    [4, new Map()],
    [5, new Map()],
  ]);

  const ingestStratz = (rows, useEquipped) => {
    for (const row of rows ?? []) {
      const meta = itemMap.get(row?.itemId);
      if (!meta || !meta.neutralTier) continue;
      const slug = meta.shortName;
      if (
        slug.startsWith('enhancement_') ||
        slug.includes('token') ||
        slug.includes('madstone') ||
        meta.isRecipe
      ) {
        continue;
      }
      const count = useEquipped
        ? Number(row.equippedMatchCount || row.matchCount || 0)
        : Number(row.matchCount || 0);
      const wins = useEquipped
        ? Number(row.equippedMatchWinCount || row.winCount || 0)
        : Number(row.winCount || 0);
      if (count <= 0) continue;

      const tierMap = aggByTier.get(meta.neutralTier);
      if (!tierMap) continue;
      const prev = tierMap.get(meta.id) ?? { meta, count: 0, wins: 0 };
      prev.count += count;
      prev.wins += wins;
      tierMap.set(meta.id, prev);
    }
  };

  ingestStratz(neutralRows, true);
  let hasAny = [...aggByTier.values()].some((m) => m.size > 0);
  if (!hasAny) {
    ingestStratz(fullRows, false);
    hasAny = [...aggByTier.values()].some((m) => m.size > 0);
  }

  // Primary fallback when STRATZ itemNeutral returns empty (Patch 7.38+/7.42a):
  // use OpenDota Explorer live neutral_item_history filtered by Valve's active neutral_items.txt
  if (!hasAny && openDotaHeroNeutrals) {
    const roleBucket = positionId <= 3 ? openDotaHeroNeutrals.core : openDotaHeroNeutrals.support;
    const allBucket = openDotaHeroNeutrals.all;

    const collectForTier = (bucket, targetTier) => {
      const list = [];
      let total = 0;
      for (const [slug, st] of bucket.entries()) {
        const tier = valveNeutrals?.tierBySlug?.get(slug);
        if (tier !== targetTier || st.cnt <= 0) continue;
        const itemId = slugToItemId.get(slug);
        const existing = itemId ? itemMap.get(itemId) : null;
        const meta = existing ?? {
          id: stableSyntheticItemId(slug),
          name: slugToTitle(slug),
          shortName: slug,
          cost: 0,
          isRecipe: false,
          neutralTier: targetTier,
        };
        list.push({ meta, count: st.cnt, wins: st.wins });
        total += st.cnt;
      }
      return { list, total };
    };

    for (const tier of [1, 2, 3, 4, 5]) {
      const roleData = collectForTier(roleBucket, tier);
      const minRoleVol = tier >= 4 ? 6 : 15;
      const chosen = roleData.total >= minRoleVol ? roleData : collectForTier(allBucket, tier);
      const tierMap = aggByTier.get(tier);
      for (const e of chosen.list) {
        tierMap.set(e.meta.id, e);
      }
    }
  }

  const timingByTier = valveNeutrals?.timingByTier;
  const groups = [];
  for (const tier of [1, 2, 3, 4, 5]) {
    const minItemCount = tier >= 4 ? 1 : 2;
    const minTierTotal = tier >= 4 ? 2 : 5;
    const rawEntries = [...(aggByTier.get(tier)?.values() ?? [])];
    const filtered = rawEntries.filter((e) => e.count >= minItemCount);
    const entries = filtered.length > 0 ? filtered : rawEntries;
    const tierTotal = entries.reduce((sum, e) => sum + e.count, 0);
    if (entries.length === 0 || tierTotal < minTierTotal) continue;

    const top = entries
      .sort((a, b) => b.count - a.count || b.wins / b.count - a.wins / a.count)
      .slice(0, 3)
      .map((e) => ({
        id: e.meta.id,
        name: e.meta.name,
        shortName: e.meta.shortName,
        tier,
        iconUrl: itemIconUrl(e.meta.shortName),
        pickRate: round1((e.count / tierTotal) * 100),
        winRate: round1((e.wins / Math.max(1, e.count)) * 100),
      }));
    if (top.length > 0) {
      const timing = timingByTier?.get(tier);
      groups.push({ tier, ...(timing ? { timing } : {}), items: top });
    }
  }
  return groups;
}

function aggregateMatchupRows(list, fieldKey, selfHeroId, heroMetaById) {
  const agg = new Map();

  for (const block of list) {
    for (const row of block?.[fieldKey] ?? []) {
      const oppId = Number(row?.heroId2 ?? 0);
      if (!oppId || oppId === selfHeroId) continue;
      if (!heroMetaById.has(oppId)) continue;
      const mc = Number(row.matchCount ?? 0);
      const wc = Number(row.winCount ?? 0);
      const syn = Number(row.synergy ?? 0);
      if (mc <= 0 || !Number.isFinite(syn)) continue;
      const prev = agg.get(oppId) ?? { count: 0, wins: 0, synWeighted: 0 };
      prev.count += mc;
      prev.wins += wc;
      prev.synWeighted += syn * mc;
      agg.set(oppId, prev);
    }
  }

  if (agg.size === 0) return [];

  const rawAvgs = [...agg.values()].map((st) => st.synWeighted / Math.max(1, st.count));
  const maxAbsSyn = Math.max(0, ...rawAvgs.map((v) => Math.abs(v)));
  const synScale = maxAbsSyn > 0 && maxAbsSyn <= 0.5 ? 100 : 1;

  const all = [...agg.entries()].map(([oppId, st]) => {
    const meta = heroMetaById.get(oppId);
    return {
      heroId: oppId,
      name: meta.name,
      shortName: meta.shortName,
      iconUrl: heroIconUrl(meta.shortName),
      winRate: round1((st.wins / Math.max(1, st.count)) * 100),
      advantage: round1((st.synWeighted / Math.max(1, st.count)) * synScale),
      matchCount: st.count,
    };
  });

  const highVol = all.filter((x) => x.matchCount >= 100);
  return highVol.length >= 10 ? highVol : all.filter((x) => x.matchCount >= 25);
}

function normalizeCounters(matchUpData, selfHeroId, heroMetaById) {
  const list = Array.isArray(matchUpData) ? matchUpData : matchUpData ? [matchUpData] : [];

  const vsPool = aggregateMatchupRows(list, 'vs', selfHeroId, heroMetaById);
  const withPool = aggregateMatchupRows(list, 'with', selfHeroId, heroMetaById);

  // Negative advantage = enemy counters this hero; positive advantage = this hero counters enemy
  const worstAgainst = vsPool
    .filter((x) => x.advantage < 0)
    .sort((a, b) => a.advantage - b.advantage)
    .slice(0, 10);
  const bestAgainst = vsPool
    .filter((x) => x.advantage > 0)
    .sort((a, b) => b.advantage - a.advantage)
    .slice(0, 10);
  const bestWith = withPool
    .filter((x) => x.advantage > 0)
    .sort((a, b) => b.advantage - a.advantage)
    .slice(0, 8);

  if (worstAgainst.length === 0 && bestAgainst.length === 0 && bestWith.length === 0) {
    return null;
  }
  return {
    worstAgainst,
    bestAgainst,
    ...(bestWith.length > 0 ? { bestWith } : {}),
  };
}

function buildGuideSkillOrder(guide, abilities, fallbackSkillOrder) {
  if (!guide.abilityOrderByLevel || guide.abilityOrderByLevel.size < 6) {
    return null;
  }

  const bySlug = new Map();
  for (const ab of abilities) {
    bySlug.set(ab.slug.toLowerCase(), ab);
  }
  // Map Shadow Fiend's alternate raze slugs to Q
  const qAbility = abilities.find((a) => a.key === 'Q');
  if (qAbility && qAbility.slug === 'nevermore_shadowraze1') {
    bySlug.set('nevermore_shadowraze2', qAbility);
    bySlug.set('nevermore_shadowraze3', qAbility);
  }

  const fallbackByLevel = new Map((fallbackSkillOrder ?? []).map((s) => [s.level, s]));
  const steps = [];
  let matchedCount = 0;

  for (let level = 1; level <= 18; level += 1) {
    const rawSlug = guide.abilityOrderByLevel.get(level);
    if (rawSlug) {
      if (rawSlug.startsWith('special_bonus_attributes') || rawSlug === 'attribute_bonus') {
        steps.push({ level, slot: '+', abilityName: 'Attribute Bonus' });
        matchedCount += 1;
        continue;
      }
      if (rawSlug.startsWith('special_bonus_')) {
        steps.push({ level, slot: 'T', abilityName: `Level ${level} Talent` });
        matchedCount += 1;
        continue;
      }
      const ab = bySlug.get(rawSlug);
      if (ab) {
        steps.push({ level, slot: ab.key, abilityName: ab.name });
        matchedCount += 1;
        continue;
      }
    }

    // Handle levels intentionally left blank in Valve .build guides (e.g. talents at 10/15, stats at 16/17)
    if (level === 10 || level === 15) {
      steps.push({ level, slot: 'T', abilityName: `Level ${level} Talent` });
      continue;
    }
    if (level === 16 || level === 17) {
      steps.push({ level, slot: '+', abilityName: 'Attribute Bonus' });
      continue;
    }
    const fb = fallbackByLevel.get(level);
    if (fb) {
      steps.push(fb);
    } else {
      steps.push({ level, slot: '+', abilityName: 'Attribute Bonus' });
    }
  }

  return matchedCount >= 8 ? steps : null;
}

function buildGuideTalents(guide, rawHero, baseTalents, abilityMap) {
  if (!guide.talentSlugs?.length || !baseTalents?.length) return null;

  const chosenSlugs = new Set(guide.talentSlugs.map((t) => t.slug.toLowerCase()));
  const idToSlug = new Map();
  for (const t of rawHero.talents ?? []) {
    const ab = abilityMap.get(t.abilityId);
    if (ab?.name) idToSlug.set(t.abilityId, ab.name.toLowerCase());
  }

  let matchedTiers = 0;
  const cloned = baseTalents.map((tier) => {
    const leftSlug = idToSlug.get(tier.left.id) ?? '';
    const rightSlug = idToSlug.get(tier.right.id) ?? '';
    const leftChosen = Boolean(leftSlug && chosenSlugs.has(leftSlug));
    const rightChosen = Boolean(rightSlug && chosenSlugs.has(rightSlug));
    if (leftChosen !== rightChosen) {
      matchedTiers += 1;
      return {
        level: tier.level,
        left: { ...tier.left, recommended: leftChosen },
        right: { ...tier.right, recommended: rightChosen },
      };
    }
    return {
      level: tier.level,
      left: { ...tier.left },
      right: { ...tier.right },
    };
  });

  return matchedTiers > 0 ? cloned : null;
}

function convertGuideToBuildPath({
  guide,
  posBuild,
  posItemStats,
  abilities,
  rawHero,
  itemMap,
  slugToItemId,
  abilityMap,
}) {
  const resolveItem = (slug, { includeStats = true, qty } = {}) => {
    const itemId = slugToItemId.get(slug);
    if (!itemId) return null;
    const meta = itemMap.get(itemId);
    if (!meta || meta.isRecipe) return null;
    const stat = includeStats ? posItemStats?.get(slug) : null;
    const tip = guide.itemTooltips?.[slug];
    return {
      id: meta.id,
      name: meta.name,
      shortName: meta.shortName,
      cost: meta.cost,
      iconUrl: itemIconUrl(meta.shortName),
      ...(qty && qty > 1 ? { qty } : {}),
      ...(stat && stat.avgMinute > 0 ? { avgMinute: stat.avgMinute } : {}),
      ...(stat ? { pickRate: stat.pickRate, winRate: stat.winRate } : {}),
      ...(tip ? { tip } : {}),
    };
  };

  const starting = (guide.phases.starting ?? [])
    .map(({ slug, qty }) => resolveItem(slug, { includeStats: false, qty }))
    .filter(Boolean);
  const early = (guide.phases.early ?? [])
    .map((slug) => resolveItem(slug, { includeStats: true }))
    .filter(Boolean);
  const core = (guide.phases.core ?? [])
    .map((slug) => resolveItem(slug, { includeStats: true }))
    .filter(Boolean);
  const late = (guide.phases.late ?? [])
    .map((slug) => resolveItem(slug, { includeStats: true }))
    .filter(Boolean);
  const situational = (guide.phases.situational ?? [])
    .map((slug) => resolveItem(slug, { includeStats: true }))
    .filter(Boolean);

  if (core.length === 0 && early.length === 0) return null;

  // Estimate live STRATZ performance of this handcrafted guide from its Core items on this role
  const coreWithStats = core
    .filter((i) => !BOOT_SLUGS.has(i.shortName))
    .map((i) => ({ item: i, stat: posItemStats?.get(i.shortName) }))
    .filter((x) => x.stat && x.stat.count >= 15);

  const wrSample = coreWithStats.slice(0, 4);
  const estWr =
    wrSample.length > 0
      ? round1(
          wrSample.reduce((s, x) => s + x.stat.winRate * x.stat.count, 0) /
            Math.max(1, wrSample.reduce((s, x) => s + x.stat.count, 0)),
        )
      : posBuild.winRate;

  const pickSample = coreWithStats.slice(0, 2);
  const estMatchCount =
    pickSample.length > 0
      ? Math.min(
          posBuild.matchCount,
          Math.max(
            1,
            Math.round(pickSample.reduce((s, x) => s + x.stat.count, 0) / pickSample.length),
          ),
        )
      : undefined;
  const estPick =
    pickSample.length > 0
      ? round1(
          Math.min(
            99,
            pickSample.reduce((s, x) => s + x.stat.pickRate, 0) / pickSample.length,
          ),
        )
      : undefined;

  const displayName = guide.styleLabel
    ? `${guide.authorLabel} · ${guide.styleLabel}`
    : guide.authorLabel;
  const pathId = guide.styleLabel
    ? `${guide.author}_${guide.styleLabel.toLowerCase()}`
    : guide.author;

  const nonBootCoreNames = core
    .filter((i) => !BOOT_SLUGS.has(i.shortName))
    .slice(0, 3)
    .map((i) => i.name)
    .join(' → ');
  const patchLabel = guide.patch ? `Patch ${guide.patch}` : 'In-Game';

  const skillOrder = buildGuideSkillOrder(guide, abilities, posBuild.skillOrder);
  const talents = buildGuideTalents(guide, rawHero, posBuild.talents, abilityMap);
  const abilityTips = buildGuideAbilityTips(guide, abilities);

  return {
    id: pathId,
    name: displayName,
    tag: 'Guide',
    source: guide.author,
    preserveOrder: true,
    ...(guide.patch ? { guidePatch: guide.patch } : {}),
    summary: nonBootCoreNames
      ? `${patchLabel} guide: ${nonBootCoreNames}`
      : `${patchLabel} reference guide by ${guide.authorLabel}`,
    winRate: estWr,
    ...(estPick !== undefined ? { pickRate: estPick } : {}),
    ...(estMatchCount !== undefined ? { matchCount: estMatchCount } : {}),
    items: {
      starting: starting.length > 0 ? starting : posBuild.items.starting,
      early,
      core,
      late,
      situational,
    },
    ...(skillOrder ? { skillOrder } : {}),
    ...(talents ? { talents } : {}),
    ...(abilityTips ? { abilityTips } : {}),
  };
}

function attachSteamGuidesToHero({
  hero,
  rawHero,
  heroGuides,
  posItemStatsMap,
  itemMap,
  slugToItemId,
  abilityMap,
}) {
  if (!Array.isArray(heroGuides) || heroGuides.length === 0) return;

  const playablePosIds = POSITIONS.filter((p) => Boolean(hero.positions[p]));
  if (playablePosIds.length === 0) return;

  const corePlayable = [1, 2, 3]
    .filter((p) => Boolean(hero.positions[p]))
    .sort((a, b) => (hero.positions[b]?.matchCount ?? 0) - (hero.positions[a]?.matchCount ?? 0));
  const supPlayable = [4, 5]
    .filter((p) => Boolean(hero.positions[p]))
    .sort((a, b) => (hero.positions[b]?.matchCount ?? 0) - (hero.positions[a]?.matchCount ?? 0));

  // Track dedicated explicit positions covered per author so generic guides don't duplicate dedicated ones
  // (Mixed Core+Support guides like "Support/Mid" shouldn't block a dedicated Core guide!)
  const explicitByAuthor = { torte: new Set(), immortal: new Set() };
  for (const g of heroGuides) {
    const allCore = g.explicitPositions.length > 0 && g.explicitPositions.every((p) => p <= 3);
    const allSup = g.explicitPositions.length > 0 && g.explicitPositions.every((p) => p >= 4);
    if (allCore || allSup) {
      for (const p of g.explicitPositions) {
        explicitByAuthor[g.author]?.add(p);
      }
    }
  }

  // Assign each guide to target position(s)
  const guidesByPos = new Map(playablePosIds.map((p) => [p, []]));
  for (const g of heroGuides) {
    let targets = [];
    if (g.explicitPositions.length > 0) {
      const hasCore = g.explicitPositions.some((p) => p <= 3);
      const hasSup = g.explicitPositions.some((p) => p >= 4);
      if (g.explicitPositions.length === 2 && g.explicitPositions[0] === 4 && g.explicitPositions[1] === 5) {
        const suffSup = supPlayable.filter((p) => hero.positions[p]?.sufficientData);
        targets = suffSup.length > 0 ? suffSup : supPlayable.slice(0, 1);
      } else if (hasCore && hasSup) {
        // Mixed guide (e.g. "Invoker Support/Mid"): attach to playable support roles, and core role only if no pure-core guide exists
        const suffSup = supPlayable.filter((p) => hero.positions[p]?.sufficientData);
        targets = [...(suffSup.length > 0 ? suffSup : supPlayable.slice(0, 1))];
        const hasPureCoreGuide = heroGuides.some(
          (other) =>
            other.author === g.author &&
            other !== g &&
            (other.genericRole === 'core' ||
              (other.explicitPositions.length > 0 && other.explicitPositions.every((p) => p <= 3))),
        );
        if (!hasPureCoreGuide) {
          for (const p of g.explicitPositions.filter((x) => x <= 3 && Boolean(hero.positions[x]))) {
            targets.push(p);
          }
        }
      } else {
        targets = g.explicitPositions.filter((p) => Boolean(hero.positions[p]));
      }
    } else if (g.genericRole === 'support') {
      const suffSup = supPlayable.filter((p) => hero.positions[p]?.sufficientData);
      targets = (suffSup.length > 0 ? suffSup : supPlayable.slice(0, 1)).filter(
        (p) => !explicitByAuthor[g.author]?.has(p),
      );
    } else {
      // Generic 'core': attach to top playable Core position (+ 2nd Core role if >= 25% share & not explicitly covered)
      const primaryCore = corePlayable[0];
      if (primaryCore && !explicitByAuthor[g.author]?.has(primaryCore)) {
        targets.push(primaryCore);
      }
      for (const p of corePlayable.slice(1)) {
        const pb = hero.positions[p];
        if (pb && pb.sufficientData && pb.pickRate >= 25 && !explicitByAuthor[g.author]?.has(p)) {
          targets.push(p);
        }
      }
    }

    for (const p of targets) {
      guidesByPos.get(p)?.push(g);
    }
  }

  for (const p of playablePosIds) {
    const posBuild = hero.positions[p];
    const matchedGuides = guidesByPos.get(p) ?? [];
    if (matchedGuides.length === 0) continue;

    // Convert matched guides into BuildPaths, deduplicating IDs
    const guidePaths = [];
    const seenIds = new Set();
    for (const g of matchedGuides) {
      const bp = convertGuideToBuildPath({
        guide: g,
        posBuild,
        posItemStats: posItemStatsMap.get(p),
        abilities: hero.abilities,
        rawHero,
        itemMap,
        slugToItemId,
        abilityMap,
      });
      if (!bp || seenIds.has(bp.id)) continue;
      seenIds.add(bp.id);
      guidePaths.push(bp);
    }

    if (guidePaths.length === 0) continue;

    // Strictly order: Torte de Lini (default #1) -> ImmortalFaith -> STRATZ Meta -> STRATZ Alt (up to 4 total tabs)
    const tortePaths = guidePaths.filter((x) => x.source === 'torte').slice(0, 1);
    const immortalPaths = guidePaths.filter((x) => x.source === 'immortal').slice(0, 2);
    const stratzPaths = (posBuild.buildPaths ?? []).map((sp) => ({
      ...sp,
      skillOrder: sp.skillOrder ?? posBuild.skillOrder,
      talents: sp.talents ?? posBuild.talents,
    }));
    const stratzMeta = stratzPaths.filter((x) => x.id === 'stratz_meta');
    const stratzAlts = stratzPaths.filter((x) => x.id !== 'stratz_meta');

    const combined = [...tortePaths, ...immortalPaths, ...stratzMeta];
    if (combined.length < 4 && stratzAlts.length > 0) {
      combined.push(stratzAlts[0]);
    }

    // Cap at 4 crisp tabs (if Torte + 2 Immortal + STRATZ Meta = 4, perfect!)
    const finalPaths = combined.slice(0, 4);
    posBuild.buildPaths = finalPaths;
    // Set position default display items/skills/talents to the default #1 tab (Torte when available)
    posBuild.items = finalPaths[0].items;
    if (finalPaths[0].skillOrder) posBuild.skillOrder = finalPaths[0].skillOrder;
    if (finalPaths[0].talents) posBuild.talents = finalPaths[0].talents;
  }
}

async function runLiveSync(args) {
  const token = (process.env.STRATZ_API_TOKEN || '').trim();
  if (!token) {
    throw new Error('STRATZ_API_TOKEN environment variable is required (or pass --mock).');
  }

  console.log('[STRATZ] Probing GraphQL schema fields...');
  const schema = await probeStratzSchema(token);

  if (args.introspect) {
    console.log('HeroStatsQuery fields:', [...schema.heroStatsFields].sort().join(', '));
    console.log('ConstantQuery fields:', [...schema.constantsFields].sort().join(', '));
    console.log('HeroType fields:', [...schema.heroFields].sort().join(', '));
    return;
  }

  console.log('[STRATZ] Fetching constants (game versions, heroes, items, abilities)...');
  const [constantsData, steamGuidesByHero, valveNeutrals] = await Promise.all([
    stratzQuery(buildConstantsQuery(schema), {}, token),
    fetchSteamGuides().catch((err) => {
      console.warn(`[Steam Guides] Skipping handcrafted guides (${err.message}); STRATZ builds unaffected.`);
      return new Map();
    }),
    fetchValveNeutralTiers().catch(() => ({ tierBySlug: new Map(), timingByTier: new Map() })),
  ]);
  const openDotaNeutralsByHero = await fetchOpenDotaNeutralStats(valveNeutrals).catch(() => new Map());
  const c = constantsData?.constants ?? {};

  const versions = [...(c.gameVersions ?? [])].sort((a, b) => b.id - a.id);
  const latestPatch = versions[0]?.name ?? 'Current';

  const itemMap = new Map();
  const slugToItemId = new Map();
  for (const item of c.items ?? []) {
    const slug = cleanSlug(item.shortName || item.name, 'item_');
    if (!slug) continue;
    slugToItemId.set(slug, item.id);
    itemMap.set(item.id, {
      id: item.id,
      name: item.displayName || slug.replace(/_/g, ' '),
      shortName: slug,
      cost: Number(item.stat?.cost ?? 0),
      isRecipe: Boolean(item.stat?.isRecipe),
      neutralTier: valveNeutrals.tierBySlug.get(slug) ?? parseNeutralTier(item.stat?.neutralItemTier),
      componentIds: (item.components ?? []).map((cmp) => cmp.componentId).filter(Boolean),
    });
  }
  // Enrich componentIds using UPGRADE_COMPONENT_SLUGS fallback so sub-items (Yasha, Crystalys, Basher, etc.) are always deduped
  for (const meta of itemMap.values()) {
    const extraSlugs = UPGRADE_COMPONENT_SLUGS[meta.shortName];
    if (!extraSlugs) continue;
    const merged = new Set(meta.componentIds);
    for (const cmpSlug of extraSlugs) {
      const cmpId = slugToItemId.get(cmpSlug);
      if (cmpId) merged.add(cmpId);
    }
    meta.componentIds = [...merged];
  }

  const abilityMap = new Map((c.abilities ?? []).map((a) => [a.id, a]));
  const heroMetaById = new Map();
  for (const h of c.heroes ?? []) {
    const slug = cleanSlug(h.shortName || h.name, 'npc_dota_hero_');
    if (!slug) continue;
    heroMetaById.set(h.id, {
      id: h.id,
      name: h.displayName || slug,
      shortName: slug,
    });
  }

  const rawHeroes = (c.heroes ?? [])
    .filter((h) => !args.heroes || args.heroes.includes(h.id))
    .sort((a, b) => (a.displayName || '').localeCompare(b.displayName || ''));

  const canQueryNeutrals =
    openDotaNeutralsByHero.size === 0 && schema.heroStatsFields.has('itemNeutral');
  const canQueryMatchUp = schema.heroStatsFields.has('matchUp');
  const canQueryMatchUpWith = schema.matchUpFields?.size
    ? schema.matchUpFields.has('with')
    : true;
  console.log(
    `[STRATZ] Patch ${latestPatch} — syncing ${rawHeroes.length} heroes across Positions 1–5 (neutrals=${openDotaNeutralsByHero.size > 0 ? 'opendota' : canQueryNeutrals}, matchUp=${canQueryMatchUp}, with=${canQueryMatchUp && canQueryMatchUpWith})...`,
  );

  const normalizedHeroes = [];
  for (let idx = 0; idx < rawHeroes.length; idx += 1) {
    const rawHero = rawHeroes[idx];
    const shortName = cleanSlug(rawHero.shortName || rawHero.name, 'npc_dota_hero_');
    if (!shortName) continue;

    let stats;
    try {
      const res = await stratzQuery(
        buildHeroStatsQuery(rawHero.id, {
          includeRankBrackets: true,
          includeNeutrals: canQueryNeutrals,
          includeMatchUp: canQueryMatchUp,
          includeMatchUpWith: canQueryMatchUp && canQueryMatchUpWith,
        }),
        {},
        token,
      );
      stats = res?.heroStats ?? {};
    } catch (err) {
      try {
        console.warn(`[STRATZ] Fallback query (no neutrals/matchUp) for ${rawHero.displayName}: ${err.message}`);
        const res = await stratzQuery(
          buildHeroStatsQuery(rawHero.id, {
            includeRankBrackets: true,
            includeNeutrals: false,
            includeMatchUp: false,
          }),
          {},
          token,
        );
        stats = res?.heroStats ?? {};
      } catch (err2) {
        try {
          console.warn(`[STRATZ] Minimal fallback query for ${rawHero.displayName}: ${err2.message}`);
          const res = await stratzQuery(
            buildHeroStatsQuery(rawHero.id, {
              includeRankBrackets: false,
              includeNeutrals: false,
              includeMatchUp: false,
            }),
            {},
            token,
          );
          stats = res?.heroStats ?? {};
        } catch (err3) {
          console.warn(`[STRATZ] Skipping ${rawHero.displayName} (#${rawHero.id}): ${err3.message}`);
          continue;
        }
      }
    }

    const abilities = extractHeroAbilities(rawHero, abilityMap);

    const parsePosStatsMap = (rows) => {
      const map = new Map();
      for (const row of rows ?? []) {
        const pNum = Number(String(row.position || '').replace('POSITION_', ''));
        if (!POSITIONS.includes(pNum)) continue;
        map.set(pNum, {
          matches: Number(row.matchCount ?? 0),
          wins: Number(row.winCount ?? 0),
        });
      }
      const total = Math.max(
        1,
        ...[...map.values()].reduce((acc, cur) => [acc[0] + cur.matches], [0]),
      );
      return { map, total };
    };

    const { map: posCounts, total: totalMatches } = parsePosStatsMap(stats.posStats);
    const rankMaps = {
      low: parsePosStatsMap(stats.rank_low),
      mid: parsePosStatsMap(stats.rank_mid),
      high: parsePosStatsMap(stats.rank_high),
    };

    let defaultPosition = 1;
    let maxMatches = -1;
    for (const p of POSITIONS) {
      const m = posCounts.get(p)?.matches ?? 0;
      if (m > maxMatches) {
        maxMatches = m;
        defaultPosition = p;
      }
    }

    const positions = {};
    const posItemStatsMap = new Map();
    for (const p of POSITIONS) {
      const rec = posCounts.get(p) ?? { matches: 0, wins: 0 };
      const pickRate = round1((rec.matches / totalMatches) * 100);
      const winRate = rec.matches > 0 ? round1((rec.wins / rec.matches) * 100) : 50;
      const sufficient =
        p === defaultPosition ||
        (rec.matches >= MIN_GAMES_SUFFICIENT && pickRate >= MIN_ROLE_SHARE_PCT);

      const rankStats = {};
      for (const rk of ['low', 'mid', 'high']) {
        const rRec = rankMaps[rk].map.get(p);
        if (rRec && rRec.matches > 0) {
          rankStats[rk] = {
            matchCount: rRec.matches,
            winRate: round1((rRec.wins / rRec.matches) * 100),
            pickRate: round1((rRec.matches / rankMaps[rk].total) * 100),
          };
        }
      }
      const hasRankVolume = Object.values(rankStats).some((r) => r.matchCount >= 100);

      if (!sufficient && rec.matches < 30 && !hasRankVolume) continue;

      const { items, buildPaths, itemStatsBySlug } = normalizeItemsAndPaths(
        stats[`s${p}`] ?? [],
        stats[`b${p}`] ?? [],
        stats[`f${p}`] ?? [],
        rec.matches,
        winRate,
        itemMap,
      );
      posItemStatsMap.set(p, itemStatsBySlug);
      const skillOrder = synthesizeSkillOrder(
        abilities,
        stats[`n${p}`] ?? [],
        stats[`x${p}`] ?? [],
      );
      const talents = normalizeTalents(rawHero, stats[`t${p}`] ?? [], abilityMap);
      const neutralItems = normalizeNeutralItems(
        stats[`ni${p}`] ?? [],
        stats[`f${p}`] ?? [],
        openDotaNeutralsByHero.get(rawHero.id),
        p,
        itemMap,
        slugToItemId,
        valveNeutrals,
      );

      positions[p] = {
        position: p,
        label: POSITION_META[p].label,
        shortLabel: POSITION_META[p].shortLabel,
        sufficientData: sufficient,
        matchCount: rec.matches,
        pickRate,
        winRate,
        ...(Object.keys(rankStats).length > 0 ? { rankStats } : {}),
        items,
        ...(neutralItems.length > 0 ? { neutralItems } : {}),
        skillOrder,
        talents,
        buildPaths,
      };
    }

    const counters = normalizeCounters(stats.matchUp, rawHero.id, heroMetaById);

    const heroObj = {
      id: rawHero.id,
      name: rawHero.displayName || shortName,
      shortName,
      primaryAttr:
        HERO_ATTR_OVERRIDES[shortName] ??
        normalizeAttr(rawHero.stats?.primaryAttributeEnum ?? rawHero.stats?.primaryAttribute),
      iconUrl: heroIconUrl(shortName),
      aliases: Array.isArray(rawHero.aliases) ? rawHero.aliases : [],
      defaultPosition,
      abilities,
      ...(counters ? { counters } : {}),
      positions,
    };

    attachSteamGuidesToHero({
      hero: heroObj,
      rawHero,
      heroGuides: steamGuidesByHero.get(shortName) ?? [],
      posItemStatsMap,
      itemMap,
      slugToItemId,
      abilityMap,
    });

    normalizedHeroes.push(heroObj);

    if ((idx + 1) % 20 === 0 || idx === rawHeroes.length - 1) {
      console.log(`[STRATZ] Progress: ${idx + 1}/${rawHeroes.length} heroes normalized`);
    }
  }

  if (!args.heroes && normalizedHeroes.length < 80) {
    throw new Error(`Incomplete STRATZ sync (${normalizedHeroes.length} heroes); aborting write.`);
  }

  const dataset = {
    schemaVersion: 1,
    patch: latestPatch,
    generatedAt: new Date().toISOString(),
    source: 'stratz',
    bracket: 'Crusader – Ancient',
    heroes: normalizedHeroes,
  };

  writeAtomicJson(args.out, dataset);
  console.log(`[STRATZ] Wrote ${normalizedHeroes.length} heroes to ${args.out}`);
}


// ---------------------------------------------------------------------------
// Entry Point
// ---------------------------------------------------------------------------

async function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args.mock) {
    const dataset = buildMockDataset();
    writeAtomicJson(args.out, dataset);
    console.log(`[MOCK] Generated ${dataset.heroes.length} realistic hero builds at ${args.out}`);
    return;
  }
  await runLiveSync(args);
}

main().catch((err) => {
  console.error(`[fetch-builds] Fatal error: ${err.message}`);
  process.exit(1);
});
