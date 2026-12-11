#!/usr/bin/env node
/**
 * Stash Dota 2 Build Pipeline — STRATZ GraphQL Fetcher & Mock Generator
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

const STRATZ_ENDPOINT = 'https://api.stratz.com/graphql';
const VALVE_CDN_BASE = 'https://cdn.cloudflare.steamstatic.com/apps/dota2/images/dota_react';
const DEFAULT_OUT = path.resolve(process.cwd(), 'public', 'data', 'builds.json');
const BRACKETS = 'LEGEND_ANCIENT, DIVINE_IMMORTAL';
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
  overwhelming_blink: ['blink'],
  swift_blink: ['blink'],
  arcane_blink: ['blink'],
};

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
  }`;
  try {
    const data = await stratzQuery(query, {}, token);
    const toSet = (t) => new Set((t?.fields ?? []).map((f) => f.name));
    return {
      heroStatsFields: toSet(data?.heroStatsType),
      constantsFields: toSet(data?.constantsType),
      heroFields: toSet(data?.heroType),
      heroStatFields: toSet(data?.heroStatType),
      introspected: true,
    };
  } catch (err) {
    console.warn(`[STRATZ] Introspection probe skipped (${err.message}); using verified 2026 field defaults.`);
    return {
      heroStatsFields: new Set([
        'stats',
        'itemStartingPurchase',
        'itemBootPurchase',
        'itemFullPurchase',
        'talent',
        'abilityMinLevel',
        'abilityMaxLevel',
      ]),
      constantsFields: new Set(['gameVersions', 'heroes', 'items', 'abilities']),
      heroFields: new Set(['id', 'name', 'displayName', 'shortName', 'aliases', 'stats', 'abilities', 'talents']),
      heroStatFields: new Set(['primaryAttributeEnum']),
      introspected: false,
    };
  }
}

function buildConstantsQuery(schema) {
  const attrField = schema.heroStatFields.has('primaryAttributeEnum')
    ? 'primaryAttributeEnum'
    : 'primaryAttribute';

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
        stat { cost isRecipe isPurchasable }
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

function buildHeroStatsQuery(heroId, includeRankBrackets = true) {
  const posBlocks = POSITIONS.map((p) => {
    const posEnum = POSITION_META[p].enumName;
    const filter = `heroId: ${heroId}, bracketBasicIds: [${BRACKETS}], positionIds: [${posEnum}]`;
    return `
      s${p}: itemStartingPurchase(${filter}) { itemId instance wasGiven matchCount winCount }
      b${p}: itemBootPurchase(${filter}) { itemId timeAverage matchCount winCount }
      f${p}: itemFullPurchase(${filter}, matchLimit: 5) { itemId instance time matchCount winCount }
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
    if (!meta || meta.isRecipe || SKIP_BUILD_ITEMS.has(meta.shortName)) continue;
    const agg = fullAgg.get(row.itemId) ?? { count: 0, wins: 0, minutes: new Map() };
    agg.count += row.matchCount;
    agg.wins += row.winCount ?? 0;
    const min = Math.max(0, Math.round(row.time ?? 0));
    agg.minutes.set(min, (agg.minutes.get(min) ?? 0) + row.matchCount);
    fullAgg.set(row.itemId, agg);
  }

  const fullBase = Math.max(posMatches, ...[...fullAgg.values()].map((v) => v.count), 1);

  const candidates = [...fullAgg.entries()]
    .map(([itemId, agg]) => {
      const meta = itemMap.get(itemId);
      return {
        meta,
        count: agg.count,
        share: agg.count / fullBase,
        winRate: round1((agg.wins / Math.max(1, agg.count)) * 100),
        avgMinute: weightedMedian(agg.minutes),
      };
    })
    .filter((c) => c.share >= 0.04);

  const buildStandardPhases = (bootRow) => {
    const early = [];
    const usedIds = new Set();

    if (bootRow) {
      const bootMeta = itemMap.get(bootRow.itemId);
      if (bootMeta) {
        usedIds.add(bootMeta.id);
        early.push({
          id: bootMeta.id,
          name: bootMeta.name,
          shortName: bootMeta.shortName,
          cost: bootMeta.cost,
          iconUrl: itemIconUrl(bootMeta.shortName),
          avgMinute: Math.max(3, Math.round((bootRow.timeAverage ?? 420) / 60)),
          pickRate: round1(Math.min(100, ((bootRow.matchCount ?? 0) / fullBase) * 100)),
          winRate: round1(((bootRow.winCount ?? 0) / Math.max(1, bootRow.matchCount ?? 1)) * 100),
        });
      }
    }

    const corePool = candidates
      .filter((x) => !usedIds.has(x.meta.id) && !BOOT_SLUGS.has(x.meta.shortName) && x.meta.cost >= 1700 && x.share >= 0.14)
      .sort((a, b) => b.share - a.share);

    // Pick top 6 completed core items while stripping sub-components of already picked upgrades
    const corePicked = [];
    const pickedCompIds = new Set();
    for (const cand of corePool) {
      if (corePicked.length >= 6) break;
      if (pickedCompIds.has(cand.meta.id)) continue;
      const candComps = collectComponentTree([cand.meta.id], itemMap);
      // Remove any previously picked sub-component now superseded by this full upgrade
      for (let i = corePicked.length - 1; i >= 0; i -= 1) {
        if (candComps.has(corePicked[i].meta.id) && corePicked[i].meta.cost < cand.meta.cost) {
          corePicked.splice(i, 1);
        }
      }
      corePicked.push(cand);
      for (const id of candComps) pickedCompIds.add(id);
    }

    const coreComponentIds = collectComponentTree(corePicked.map((x) => x.meta.id), itemMap);

    for (const c of candidates
      .filter(
        (x) =>
          !usedIds.has(x.meta.id) &&
          !BOOT_SLUGS.has(x.meta.shortName) &&
          !coreComponentIds.has(x.meta.id) &&
          x.meta.cost >= 200 &&
          x.meta.cost <= 1950 &&
          x.avgMinute <= 14 &&
          x.share >= 0.14,
      )
      .sort(sortByTiming)) {
      if (early.length >= 6) break;
      usedIds.add(c.meta.id);
      early.push(toItemEntry(c));
    }

    early.sort(sortByTiming);

    const core = corePicked
      .filter((x) => !usedIds.has(x.meta.id))
      .sort(sortByTiming)
      .slice(0, 6)
      .map((c) => {
        usedIds.add(c.meta.id);
        return toItemEntry(c);
      });

    const latePool = candidates
      .filter(
        (x) =>
          !usedIds.has(x.meta.id) &&
          !BOOT_SLUGS.has(x.meta.shortName) &&
          !coreComponentIds.has(x.meta.id) &&
          x.meta.cost >= 1400,
      )
      .sort((a, b) => b.share - a.share);

    const latePicked = [];
    const lateCompIds = new Set();
    for (const cand of latePool) {
      if (latePicked.length >= 6) break;
      if (lateCompIds.has(cand.meta.id)) continue;
      const candComps = collectComponentTree([cand.meta.id], itemMap);
      for (let i = latePicked.length - 1; i >= 0; i -= 1) {
        if (candComps.has(latePicked[i].meta.id) && latePicked[i].meta.cost < cand.meta.cost) {
          latePicked.splice(i, 1);
        }
      }
      latePicked.push(cand);
      for (const id of candComps) lateCompIds.add(id);
    }

    return {
      starting,
      early,
      core,
      late: latePicked.map(toItemEntry).sort(sortByTiming),
    };
  };

  const standardItems = buildStandardPhases(topBoot);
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
      id: 'standard',
      name: 'Meta Build',
      tag: 'Popular',
      summary: stdCoreNames ? `Most popular progression: ${stdCoreNames}` : 'Most popular progression for this role.',
      winRate: posWinRate,
      ...(stdEstPick !== undefined ? { pickRate: stdEstPick } : {}),
      items: standardItems,
    },
  ];

  // Discover up to 2 genuine alternative Build Paths from distinct item archetypes in STRATZ data
  const stdCoreSlugs = new Set(standardItems.core.map((i) => i.shortName));
  const stdCoreCompIds = collectComponentTree(standardItems.core.map((i) => i.id), itemMap);
  const primaryArchId = dominantArchetypeId(standardItems.core);
  const bootTotal = Math.max(1, validBoots.reduce((s, b) => s + b.matchCount, 0));

  const archCandidates = [];
  for (const arch of ARCHETYPE_DEFS) {
    if (arch.id === primaryArchId) continue;
    const distinctMatches = candidates
      .filter(
        (c) =>
          !BOOT_SLUGS.has(c.meta.shortName) &&
          !stdCoreCompIds.has(c.meta.id) &&
          c.meta.cost >= 1700 &&
          c.share >= 0.055 &&
          arch.items.has(c.meta.shortName) &&
          !stdCoreSlugs.has(c.meta.shortName),
      )
      .sort((a, b) => b.share - a.share);

    if (distinctMatches.length < 2) continue;

    // Pick top archetype core items + essential hero flex items (e.g. Blink / BKB if >= 35% share)
    const archCorePool = [
      ...distinctMatches.slice(0, 4),
      ...candidates
        .filter(
          (c) =>
            !distinctMatches.slice(0, 4).some((d) => d.meta.id === c.meta.id) &&
            (arch.items.has(c.meta.shortName) || (FLEX_ANCHOR_ITEMS.has(c.meta.shortName) && c.share >= 0.35)) &&
            c.meta.cost >= 1400 &&
            c.share >= 0.1,
        )
        .sort((a, b) => b.share - a.share)
        .slice(0, 2),
    ];

    const corePicked = [];
    const compSet = new Set();
    for (const c of archCorePool) {
      if (corePicked.length >= 6) break;
      if (compSet.has(c.meta.id)) continue;
      const candComps = collectComponentTree([c.meta.id], itemMap);
      for (let i = corePicked.length - 1; i >= 0; i -= 1) {
        if (candComps.has(corePicked[i].meta.id) && corePicked[i].meta.cost < c.meta.cost) {
          corePicked.splice(i, 1);
        }
      }
      corePicked.push(c);
      for (const id of candComps) compSet.add(id);
    }

    const coreSorted = corePicked.sort(sortByTiming).map(toItemEntry);
    const coreIdSet = new Set(coreSorted.map((i) => i.id));
    const coreSlugSet = new Set(coreSorted.map((i) => i.shortName));
    const diffCount = [...coreSlugSet].filter((s) => !stdCoreSlugs.has(s)).length;
    if (diffCount < 2) continue;

    // Pick a boot that fits this archetype if players actually buy it (>= 10% boot share)
    const archBoot =
      validBoots.find((b) => {
        const meta = itemMap.get(b.itemId);
        return meta && b.matchCount / bootTotal >= 0.1 && arch.preferredBoots.includes(meta.shortName);
      }) ?? topBoot;

    const earlyAlt = [];
    if (archBoot) {
      const bm = itemMap.get(archBoot.itemId);
      if (bm) {
        earlyAlt.push({
          id: bm.id,
          name: bm.name,
          shortName: bm.shortName,
          cost: bm.cost,
          iconUrl: itemIconUrl(bm.shortName),
          avgMinute: Math.max(3, Math.round((archBoot.timeAverage ?? 420) / 60)),
          pickRate: round1(Math.min(100, ((archBoot.matchCount ?? 0) / fullBase) * 100)),
          winRate: round1(((archBoot.winCount ?? 0) / Math.max(1, archBoot.matchCount ?? 1)) * 100),
        });
      }
    }
    for (const e of standardItems.early) {
      if (earlyAlt.length >= 6) break;
      if (!BOOT_SLUGS.has(e.shortName) && !coreIdSet.has(e.id) && !compSet.has(e.id)) {
        earlyAlt.push(e);
      }
    }
    earlyAlt.sort(sortByTiming);

    const lateAltPool = candidates
      .filter(
        (c) =>
          !coreIdSet.has(c.meta.id) &&
          !compSet.has(c.meta.id) &&
          !BOOT_SLUGS.has(c.meta.shortName) &&
          c.meta.cost >= 1400 &&
          (arch.items.has(c.meta.shortName) || c.share >= 0.12),
      )
      .sort((a, b) => {
        const aHit = arch.items.has(a.meta.shortName) ? 1 : 0;
        const bHit = arch.items.has(b.meta.shortName) ? 1 : 0;
        return bHit - aHit || b.winRate - a.winRate;
      });
    const lateAltPicked = [];
    const lateAltComp = new Set();
    for (const c of lateAltPool) {
      if (lateAltPicked.length >= 6) break;
      if (lateAltComp.has(c.meta.id)) continue;
      const cc = collectComponentTree([c.meta.id], itemMap);
      for (let i = lateAltPicked.length - 1; i >= 0; i -= 1) {
        if (cc.has(lateAltPicked[i].meta.id) && lateAltPicked[i].meta.cost < c.meta.cost) {
          lateAltPicked.splice(i, 1);
        }
      }
      lateAltPicked.push(c);
      for (const id of cc) lateAltComp.add(id);
    }
    const lateAlt = lateAltPicked.map(toItemEntry).sort(sortByTiming);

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

    archCandidates.push({
      score,
      path: {
        id: arch.id,
        name: arch.name,
        tag: arch.tag,
        summary: `${arch.summaryPrefix} ${anchorNames}`,
        winRate: estWr,
        ...(estPick !== undefined ? { pickRate: estPick } : {}),
        items: {
          starting,
          early: earlyAlt,
          core: coreSorted,
          late: lateAlt,
        },
      },
    });
  }

  archCandidates
    .sort((a, b) => b.score - a.score)
    .slice(0, 2)
    .forEach((entry) => paths.push(entry.path));

  // If no distinct archetype qualified, offer a High Winrate path when strong alt items exist
  if (paths.length === 1) {
    const highWrDistinct = candidates
      .filter(
        (c) =>
          !BOOT_SLUGS.has(c.meta.shortName) &&
          !stdCoreSlugs.has(c.meta.shortName) &&
          !stdCoreCompIds.has(c.meta.id) &&
          c.meta.cost >= 2000 &&
          c.share >= 0.06 &&
          c.winRate >= posWinRate + 2.5,
      )
      .sort((a, b) => b.winRate - a.winRate)
      .slice(0, 5);

    if (highWrDistinct.length >= 2) {
      const highPool = [
        ...highWrDistinct,
        ...candidates
          .filter((c) => stdCoreSlugs.has(c.meta.shortName) && c.share >= 0.35)
          .sort((a, b) => b.share - a.share)
          .slice(0, 2),
      ];
      const highPicked = [];
      const highCompSet = new Set();
      for (const c of highPool) {
        if (highPicked.length >= 5) break;
        if (highCompSet.has(c.meta.id)) continue;
        const candComps = collectComponentTree([c.meta.id], itemMap);
        for (let i = highPicked.length - 1; i >= 0; i -= 1) {
          if (candComps.has(highPicked[i].meta.id) && highPicked[i].meta.cost < c.meta.cost) {
            highPicked.splice(i, 1);
          }
        }
        highPicked.push(c);
        for (const id of candComps) highCompSet.add(id);
      }
      const distinctPicked = highPicked.filter((c) => !stdCoreSlugs.has(c.meta.shortName));
      if (distinctPicked.length >= 2) {
        const coreHigh = highPicked
          .sort(sortByTiming)
          .map(toItemEntry);
        const coreIds = new Set(coreHigh.map((i) => i.id));
        const estWr = round1(
          distinctPicked.reduce((s, c) => s + c.winRate, 0) / distinctPicked.length,
        );
        const estPick = round1(
          (distinctPicked.slice(0, 2).reduce((s, c) => s + c.share, 0) / Math.min(2, distinctPicked.length)) * 100,
        );
        paths.push({
          id: 'high_wr',
          name: 'High Winrate',
          tag: 'High WR',
          summary: `Snowball / high-winrate items: ${distinctPicked.slice(0, 2).map((c) => c.meta.name).join(' → ')}`,
          winRate: estWr,
          pickRate: estPick,
          items: {
            starting,
            early: standardItems.early,
            core: coreHigh,
            late: standardItems.late.filter((i) => !coreIds.has(i.id) && !highCompSet.has(i.id)),
          },
        });
      }
    }
  }

  return { items: standardItems, buildPaths: paths };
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
  const constantsData = await stratzQuery(buildConstantsQuery(schema), {}, token);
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

  const rawHeroes = (c.heroes ?? [])
    .filter((h) => !args.heroes || args.heroes.includes(h.id))
    .sort((a, b) => (a.displayName || '').localeCompare(b.displayName || ''));

  console.log(`[STRATZ] Patch ${latestPatch} — syncing ${rawHeroes.length} heroes across Positions 1–5...`);

  const normalizedHeroes = [];
  for (let idx = 0; idx < rawHeroes.length; idx += 1) {
    const rawHero = rawHeroes[idx];
    const shortName = cleanSlug(rawHero.shortName || rawHero.name, 'npc_dota_hero_');
    if (!shortName) continue;

    let stats;
    try {
      const res = await stratzQuery(buildHeroStatsQuery(rawHero.id, true), {}, token);
      stats = res?.heroStats ?? {};
    } catch (err) {
      try {
        console.warn(`[STRATZ] Multi-rank query fallback for ${rawHero.displayName}: ${err.message}`);
        const res = await stratzQuery(buildHeroStatsQuery(rawHero.id, false), {}, token);
        stats = res?.heroStats ?? {};
      } catch (err2) {
        console.warn(`[STRATZ] Skipping ${rawHero.displayName} (#${rawHero.id}): ${err2.message}`);
        continue;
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

      const { items, buildPaths } = normalizeItemsAndPaths(
        stats[`s${p}`] ?? [],
        stats[`b${p}`] ?? [],
        stats[`f${p}`] ?? [],
        rec.matches,
        winRate,
        itemMap,
      );
      const skillOrder = synthesizeSkillOrder(
        abilities,
        stats[`n${p}`] ?? [],
        stats[`x${p}`] ?? [],
      );
      const talents = normalizeTalents(rawHero, stats[`t${p}`] ?? [], abilityMap);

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
        skillOrder,
        talents,
        buildPaths,
      };
    }

    normalizedHeroes.push({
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
      positions,
    });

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
    bracket: 'Legend – Immortal',
    heroes: normalizedHeroes,
  };

  writeAtomicJson(args.out, dataset);
  console.log(`[STRATZ] Wrote ${normalizedHeroes.length} heroes to ${args.out}`);
}

// ---------------------------------------------------------------------------
// Rich Realistic Mock Generator (--mock) — 16 Iconic Heroes across All 5 Roles
// ---------------------------------------------------------------------------

const MOCK_ITEMS = {
  tango: [44, 'Tango', 90],
  flask: [39, 'Healing Salve', 100],
  branches: [16, 'Iron Branch', 50],
  quelling_blade: [11, 'Quelling Blade', 100],
  circlet: [20, 'Circlet', 155],
  slippers: [14, 'Slippers of Agility', 140],
  gauntlets: [13, 'Gauntlets of Strength', 140],
  mantle: [15, 'Mantle of Intelligence', 140],
  faerie_fire: [237, 'Faerie Fire', 65],
  magic_stick: [34, 'Magic Stick', 200],
  magic_wand: [36, 'Magic Wand', 450],
  blood_grenade: [1122, 'Blood Grenade', 50],
  clarity: [38, 'Clarity', 50],
  enchanted_mango: [216, 'Enchanted Mango', 65],
  wind_lace: [244, 'Wind Lace', 250],
  boots: [29, 'Boots of Speed', 500],
  blight_stone: [240, 'Blight Stone', 300],
  ward_sentry: [43, 'Sentry Ward', 50],
  ring_of_protection: [12, 'Ring of Protection', 175],
  power_treads: [63, 'Power Treads', 1400],
  phase_boots: [50, 'Phase Boots', 1500],
  arcane_boots: [180, 'Arcane Boots', 1400],
  tranquil_boots: [214, 'Tranquil Boots', 900],
  travel_boots: [48, 'Boots of Travel', 2500],
  wraith_band: [75, 'Wraith Band', 505],
  bracer: [73, 'Bracer', 505],
  null_talisman: [77, 'Null Talisman', 505],
  bottle: [41, 'Bottle', 675],
  falcon_blade: [569, 'Falcon Blade', 1125],
  soul_ring: [178, 'Soul Ring', 805],
  orb_of_corrosion: [5690, 'Orb of Corrosion', 1050],
  urn_of_shadows: [92, 'Urn of Shadows', 880],
  spirit_vessel: [267, 'Spirit Vessel', 2780],
  solar_crest: [229, 'Solar Crest', 2700],
  hand_of_midas: [65, 'Hand of Midas', 2200],
  armlet: [151, 'Armlet of Mordiggian', 2500],
  mask_of_madness: [172, 'Mask of Madness', 1900],
  witch_blade: [534, 'Witch Blade', 2775],
  devastator: [1806, 'Parasma', 5975],
  phylactery: [1107, 'Phylactery', 2400],
  khanda: [1808, 'Khanda', 5200],
  mage_slayer: [596, 'Mage Slayer', 2825],
  blade_mail: [127, 'Blade Mail', 2100],
  glimmer_cape: [254, 'Glimmer Cape', 2150],
  force_staff: [102, 'Force Staff', 2200],
  aether_lens: [232, 'Aether Lens', 2275],
  blink: [1, 'Blink Dagger', 2250],
  echo_sabre: [252, 'Echo Sabre', 2700],
  harpoon: [939, 'Harpoon', 4700],
  bfury: [145, 'Battle Fury', 4100],
  manta: [147, 'Manta Style', 4650],
  black_king_bar: [116, 'Black King Bar', 4050],
  desolator: [168, 'Desolator', 3500],
  maelstrom: [166, 'Maelstrom', 2950],
  mjollnir: [158, 'Mjollnir', 5500],
  gungir: [1466, 'Gleipnir', 5650],
  diffusal_blade: [174, 'Diffusal Blade', 2500],
  disperser: [1097, 'Disperser', 6100],
  dragon_lance: [236, 'Dragon Lance', 1900],
  hurricane_pike: [263, 'Hurricane Pike', 4450],
  sange_and_yasha: [154, 'Sange & Yasha', 4200],
  kaya_and_sange: [273, 'Kaya & Sange', 4200],
  radiance: [137, 'Radiance', 4700],
  orchid: [98, 'Orchid Malevolence', 3275],
  bloodthorn: [250, 'Bloodthorn', 6625],
  cyclone: [100, "Eul's Scepter", 2600],
  wind_waker: [610, 'Wind Waker', 6825],
  ultimate_scepter: [108, "Aghanim's Scepter", 4200],
  aghanims_shard: [609, "Aghanim's Shard", 1400],
  invis_sword: [152, 'Shadow Blade', 3000],
  silver_edge: [249, 'Silver Edge', 5450],
  shivas_guard: [119, "Shiva's Guard", 5175],
  crimson_guard: [242, 'Crimson Guard', 3725],
  pipe: [90, 'Pipe of Insight', 3725],
  lotus_orb: [226, 'Lotus Orb', 3850],
  octarine_core: [235, 'Octarine Core', 4800],
  greater_crit: [141, 'Daedalus', 5100],
  lesser_crit: [149, 'Crystalys', 2000],
  basher: [143, 'Skull Basher', 2875],
  abyssal_blade: [208, 'Abyssal Blade', 6250],
  butterfly: [139, 'Butterfly', 5450],
  skadi: [160, 'Eye of Skadi', 5300],
  satanic: [156, 'Satanic', 5050],
  monkey_king_bar: [135, 'Monkey King Bar', 4700],
  assault: [112, 'Assault Cuirass', 5125],
  heart: [114, 'Heart of Tarrasque', 5200],
  sheepstick: [96, 'Scythe of Vyse', 5200],
  sphere: [123, "Linken's Sphere", 4800],
  nullifier: [225, 'Nullifier', 4375],
  refresher: [110, 'Refresher Orb', 5000],
  aeon_disk: [256, 'Aeon Disk', 3000],
  ghost: [37, 'Ghost Scepter', 1500],
  ethereal_blade: [176, 'Ethereal Blade', 5375],
  boots_of_bearing: [931, 'Boots of Bearing', 4225],
  guardian_greaves: [231, 'Guardian Greaves', 4950],
  rod_of_atos: [206, 'Rod of Atos', 2250],
};

function mkItem(slug, opts = {}) {
  const def = MOCK_ITEMS[slug];
  if (!def) throw new Error(`Unknown mock item slug: ${slug}`);
  const [id, name, cost] = def;
  return {
    id,
    name,
    shortName: slug,
    cost,
    iconUrl: itemIconUrl(slug),
    ...opts,
  };
}

function mkAbilities(list) {
  return list.map(([id, key, name, slug]) => ({
    id,
    key,
    name,
    slug,
    iconUrl: abilityIconUrl(slug),
  }));
}

function mkSkillSteps(abilities, keys) {
  const byKey = new Map(abilities.map((a) => [a.key, a.name]));
  return keys.map((slot, idx) => {
    const level = idx + 1;
    let abilityName = byKey.get(slot) || 'Attribute Bonus';
    if (slot === 'T') abilityName = `Level ${level} Talent`;
    if (slot === '+') abilityName = 'Attribute Bonus';
    return { level, slot, abilityName };
  });
}

function mkTalent(level, leftName, leftPick, leftWr, rightName, rightPick, rightWr, baseId) {
  const leftRec = leftPick >= rightPick;
  return {
    level,
    left: { id: baseId, name: leftName, pickRate: leftPick, winRate: leftWr, recommended: leftRec },
    right: { id: baseId + 1, name: rightName, pickRate: rightPick, winRate: rightWr, recommended: !leftRec },
  };
}

function sortMockItems(items) {
  return {
    starting: items.starting,
    early: [...items.early].sort(sortByTiming),
    core: [...items.core].sort(sortByTiming),
    late: [...items.late].sort(sortByTiming),
  };
}

function mkPos(pos, matchCount, pickRate, winRate, items, abilities, skillKeys, talents, extraPaths = [], sufficientData = true) {
  const defaultSkillOrder = mkSkillSteps(abilities, skillKeys);
  const sortedItems = sortMockItems(items);
  const stdCoreNames = sortedItems.core.slice(0, 2).map((i) => i.name).join(' → ');
  const hashSeed = ((abilities[0]?.id ?? 5000) * 17 + pos * 31) % 100;
  const lowDelta = round1(((hashSeed % 7) - 3) * 0.7);
  const highDelta = round1((((hashSeed * 3) % 7) - 3) * 0.6);

  const buildPaths = [
    {
      id: 'standard',
      name: 'Meta Build',
      tag: 'Popular',
      summary: stdCoreNames ? `Most popular progression: ${stdCoreNames}` : 'Standard progression for this role.',
      winRate,
      pickRate: extraPaths.length > 0 ? round1(74 - extraPaths.length * 8) : 86,
      items: sortedItems,
      skillOrder: defaultSkillOrder,
      talents,
    },
    ...extraPaths.map(({ skillKeys: pathSkillKeys, ...rest }, idx) => ({
      ...rest,
      pickRate: rest.pickRate ?? round1(Math.max(8, 22 - idx * 7)),
      items: sortMockItems(rest.items),
      skillOrder: pathSkillKeys ? mkSkillSteps(abilities, pathSkillKeys) : defaultSkillOrder,
      talents: rest.talents ?? talents,
    })),
  ];

  return {
    position: pos,
    label: POSITION_META[pos].label,
    shortLabel: POSITION_META[pos].shortLabel,
    sufficientData,
    matchCount,
    pickRate,
    winRate,
    rankStats: {
      low: {
        matchCount: Math.round(matchCount * 1.45),
        winRate: round1(Math.max(42, Math.min(59, winRate + lowDelta))),
        pickRate,
      },
      mid: {
        matchCount: Math.round(matchCount * 0.72),
        winRate,
        pickRate,
      },
      high: {
        matchCount: Math.round(matchCount * 0.42),
        winRate: round1(Math.max(42, Math.min(59, winRate + highDelta))),
        pickRate,
      },
    },
    items: sortedItems,
    skillOrder: defaultSkillOrder,
    talents,
    buildPaths,
  };
}

function buildMockDataset() {
  const heroes = [];

  // 1. Anti-Mage (AM) — AGI — Pos 1
  {
    const abilities = mkAbilities([
      [5003, 'Q', 'Mana Break', 'antimage_mana_break'],
      [5004, 'W', 'Blink', 'antimage_blink'],
      [7314, 'E', 'Counterspell', 'antimage_counterspell'],
      [5006, 'R', 'Mana Void', 'antimage_mana_void'],
    ]);
    const talents = [
      mkTalent(10, '+9 Strength', 38.4, 50.1, '-1s Blink Cooldown', 61.6, 52.8, 6010),
      mkTalent(15, '+0.6% Max Mana Burn', 64.2, 53.2, '+150 Blink Cast Range', 35.8, 51.4, 6012),
      mkTalent(20, '+150 Mana Void Radius', 29.1, 51.9, '+0.15 Mana Void Multiplier', 70.9, 54.6, 6014),
      mkTalent(25, '-50s Mana Void Cooldown', 58.3, 56.1, '+20% Counterspell Magic Res', 41.7, 54.3, 6016),
    ];
    heroes.push({
      id: 1,
      name: 'Anti-Mage',
      shortName: 'antimage',
      primaryAttr: 'agi',
      iconUrl: heroIconUrl('antimage'),
      aliases: ['am', 'magina'],
      defaultPosition: 1,
      abilities,
      positions: {
        1: mkPos(
          1,
          28410,
          93.4,
          51.6,
          {
            starting: [mkItem('tango'), mkItem('quelling_blade'), mkItem('slippers'), mkItem('circlet'), mkItem('branches', { qty: 2 })],
            early: [mkItem('power_treads', { avgMinute: 6 }), mkItem('wraith_band', { avgMinute: 5 }), mkItem('magic_wand', { avgMinute: 7 })],
            core: [mkItem('bfury', { avgMinute: 14 }), mkItem('manta', { avgMinute: 21 }), mkItem('skadi', { avgMinute: 28 }), mkItem('abyssal_blade', { avgMinute: 33 })],
            late: [mkItem('butterfly', { avgMinute: 35 }), mkItem('black_king_bar', { avgMinute: 30 }), mkItem('nullifier', { avgMinute: 37 }), mkItem('aghanims_shard', { avgMinute: 25 })],
          },
          abilities,
          ['Q', 'W', 'Q', 'E', 'W', 'R', 'W', 'W', 'Q', 'T', 'Q', 'R', 'E', 'E', 'T', 'E', '+', 'R'],
          talents,
          [
            {
              id: 'tempo_fight',
              name: 'Tempo / Diffusal',
              tag: 'Early Fight',
              summary: 'Skip Battle Fury to join mid-game fights early against mana-hungry cores.',
              winRate: 50.8,
              items: {
                starting: [mkItem('tango'), mkItem('quelling_blade'), mkItem('slippers'), mkItem('circlet'), mkItem('branches', { qty: 2 })],
                early: [mkItem('power_treads', { avgMinute: 6 }), mkItem('wraith_band', { avgMinute: 5 }), mkItem('orb_of_corrosion', { avgMinute: 8 })],
                core: [mkItem('diffusal_blade', { avgMinute: 13 }), mkItem('manta', { avgMinute: 20 }), mkItem('disperser', { avgMinute: 26 }), mkItem('abyssal_blade', { avgMinute: 32 })],
                late: [mkItem('skadi', { avgMinute: 35 }), mkItem('black_king_bar', { avgMinute: 29 }), mkItem('butterfly', { avgMinute: 37 })],
              },
              skillKeys: ['Q', 'W', 'Q', 'E', 'Q', 'R', 'Q', 'W', 'W', 'T', 'W', 'R', 'E', 'E', 'T', 'E', '+', 'R'],
            },
          ],
        ),
      },
    });
  }

  // 2. Phantom Assassin (PA) — AGI — Pos 1
  {
    const abilities = mkAbilities([
      [5190, 'Q', 'Stifling Dagger', 'phantom_assassin_stifling_dagger'],
      [5191, 'W', 'Phantom Strike', 'phantom_assassin_phantom_strike'],
      [5192, 'E', 'Blur', 'phantom_assassin_blur'],
      [5193, 'R', 'Coup de Grace', 'phantom_assassin_coup_de_grace'],
    ]);
    const talents = [
      mkTalent(10, '+0.5s Phantom Strike Duration', 71.5, 52.4, '-1.5s Stifling Dagger CD', 28.5, 49.9, 6020),
      mkTalent(15, '+25% Blur Evasion', 36.0, 50.8, '+250 Phantom Strike Cast Range', 64.0, 53.3, 6022),
      mkTalent(20, '+60 Phantom Strike Attack Speed', 68.7, 54.5, '+30% Stifling Dagger Damage', 31.3, 52.1, 6024),
      mkTalent(25, 'Triple Strike Stifling Dagger', 44.2, 55.8, '+7% Coup de Grace Proc Chance', 55.8, 57.2, 6026),
    ];
    heroes.push({
      id: 44,
      name: 'Phantom Assassin',
      shortName: 'phantom_assassin',
      primaryAttr: 'agi',
      iconUrl: heroIconUrl('phantom_assassin'),
      aliases: ['pa', 'mortred'],
      defaultPosition: 1,
      abilities,
      positions: {
        1: mkPos(
          1,
          34120,
          91.8,
          50.9,
          {
            starting: [mkItem('tango'), mkItem('quelling_blade'), mkItem('magic_stick'), mkItem('branches', { qty: 3 })],
            early: [mkItem('power_treads', { avgMinute: 7 }), mkItem('magic_wand', { avgMinute: 5 }), mkItem('orb_of_corrosion', { avgMinute: 8 })],
            core: [mkItem('bfury', { avgMinute: 15 }), mkItem('desolator', { avgMinute: 21 }), mkItem('black_king_bar', { avgMinute: 25 }), mkItem('aghanims_shard', { avgMinute: 23 })],
            late: [mkItem('satanic', { avgMinute: 32 }), mkItem('abyssal_blade', { avgMinute: 35 }), mkItem('nullifier', { avgMinute: 34 }), mkItem('ultimate_scepter', { avgMinute: 36 })],
          },
          abilities,
          ['Q', 'W', 'Q', 'W', 'W', 'R', 'W', 'Q', 'Q', 'T', 'E', 'R', 'E', 'E', 'T', 'E', '+', 'R'],
          talents,
        ),
      },
    });
  }

  // 3. Wraith King (WK) — STR — Pos 1 & Pos 3
  {
    const abilities = mkAbilities([
      [5086, 'Q', 'Wraithfire Blast', 'skeleton_king_hellfire_blast'],
      [5087, 'W', 'Bone Guard', 'skeleton_king_bone_guard'],
      [5088, 'E', 'Mortal Strike', 'skeleton_king_mortal_strike'],
      [5089, 'R', 'Reincarnation', 'skeleton_king_reincarnation'],
    ]);
    const talents = [
      mkTalent(10, '+25% Wraithfire Blast Slow/DPS', 34.1, 51.6, '-1.5s Mortal Strike CD', 65.9, 54.1, 6030),
      mkTalent(15, '+400 Health', 61.3, 54.4, '+26 Skeleton Attack Damage', 38.7, 52.8, 6032),
      mkTalent(20, '+25% Cleave', 47.4, 54.9, '+60 Attack Speed', 52.6, 55.6, 6034),
      mkTalent(25, 'Reincarnation Casts Wraithfire Blast', 72.8, 58.1, '-25s Reincarnation CD', 27.2, 55.2, 6036),
    ];
    heroes.push({
      id: 42,
      name: 'Wraith King',
      shortName: 'skeleton_king',
      primaryAttr: 'str',
      iconUrl: heroIconUrl('skeleton_king'),
      aliases: ['wk', 'leoric', 'wraith'],
      defaultPosition: 1,
      abilities,
      positions: {
        1: mkPos(
          1,
          24600,
          64.5,
          53.4,
          {
            starting: [mkItem('tango'), mkItem('quelling_blade'), mkItem('gauntlets', { qty: 2 }), mkItem('branches', { qty: 2 })],
            early: [mkItem('phase_boots', { avgMinute: 6 }), mkItem('bracer', { avgMinute: 5 }), mkItem('armlet', { avgMinute: 11 })],
            core: [mkItem('radiance', { avgMinute: 17 }), mkItem('blink', { avgMinute: 21 }), mkItem('black_king_bar', { avgMinute: 26 }), mkItem('assault', { avgMinute: 31 })],
            late: [mkItem('abyssal_blade', { avgMinute: 35 }), mkItem('silver_edge', { avgMinute: 33 }), mkItem('aghanims_shard', { avgMinute: 24 }), mkItem('ultimate_scepter', { avgMinute: 38 })],
          },
          abilities,
          ['Q', 'E', 'W', 'E', 'E', 'R', 'E', 'W', 'W', 'T', 'W', 'R', 'Q', 'Q', 'T', 'Q', '+', 'R'],
          talents,
          [
            {
              id: 'physical_tempo',
              name: 'Armlet / Deso Fight',
              tag: 'Physical',
              summary: 'High-tempo burst & Roshan timing without waiting for Radiance.',
              winRate: 52.9,
              items: {
                starting: [mkItem('tango'), mkItem('quelling_blade'), mkItem('gauntlets', { qty: 2 }), mkItem('branches', { qty: 2 })],
                early: [mkItem('phase_boots', { avgMinute: 6 }), mkItem('bracer', { avgMinute: 5 }), mkItem('armlet', { avgMinute: 11 })],
                core: [mkItem('desolator', { avgMinute: 16 }), mkItem('blink', { avgMinute: 20 }), mkItem('black_king_bar', { avgMinute: 25 }), mkItem('assault', { avgMinute: 30 })],
                late: [mkItem('abyssal_blade', { avgMinute: 34 }), mkItem('silver_edge', { avgMinute: 32 }), mkItem('nullifier', { avgMinute: 36 })],
              },
            },
          ],
        ),
        3: mkPos(
          3,
          12100,
          31.8,
          52.1,
          {
            starting: [mkItem('tango'), mkItem('quelling_blade'), mkItem('circlet'), mkItem('gauntlets'), mkItem('branches', { qty: 2 })],
            early: [mkItem('phase_boots', { avgMinute: 6 }), mkItem('bracer', { avgMinute: 5 }), mkItem('magic_wand', { avgMinute: 7 })],
            core: [mkItem('blade_mail', { avgMinute: 13 }), mkItem('radiance', { avgMinute: 19 }), mkItem('blink', { avgMinute: 23 }), mkItem('aghanims_shard', { avgMinute: 22 })],
            late: [mkItem('ultimate_scepter', { avgMinute: 30 }), mkItem('assault', { avgMinute: 34 }), mkItem('black_king_bar', { avgMinute: 29 }), mkItem('crimson_guard', { avgMinute: 26 })],
          },
          abilities,
          ['Q', 'W', 'E', 'W', 'W', 'R', 'W', 'E', 'E', 'T', 'E', 'R', 'Q', 'Q', 'T', 'Q', '+', 'R'],
          talents,
        ),
      },
    });
  }

  // 4. Lifestealer (Naix) — STR — Pos 1
  {
    const abilities = mkAbilities([
      [5249, 'Q', 'Rage', 'life_stealer_rage'],
      [5250, 'W', 'Feast', 'life_stealer_feast'],
      [5251, 'E', 'Ghoul Frenzy', 'life_stealer_ghoul_frenzy'],
      [5252, 'R', 'Infest', 'life_stealer_infest'],
    ]);
    const talents = [
      mkTalent(10, '+15% Open Wounds Lifesteal', 31.2, 51.0, '+1.2s Rage Duration', 68.8, 53.5, 6040),
      mkTalent(15, '+25 Damage', 59.4, 53.6, '+325 Health', 40.6, 52.2, 6042),
      mkTalent(20, '+15% Ghoul Frenzy Slow', 33.9, 53.1, '+1.0% Feast Lifesteal/Dmg', 66.1, 55.3, 6044),
      mkTalent(25, '+2.0s Rage Duration', 74.0, 57.4, '-4s Rage Cooldown', 26.0, 55.1, 6046),
    ];
    heroes.push({
      id: 54,
      name: 'Lifestealer',
      shortName: 'life_stealer',
      primaryAttr: 'str',
      iconUrl: heroIconUrl('life_stealer'),
      aliases: ['naix', 'ls'],
      defaultPosition: 1,
      abilities,
      positions: {
        1: mkPos(
          1,
          26840,
          94.2,
          52.5,
          {
            starting: [mkItem('tango'), mkItem('quelling_blade'), mkItem('gauntlets'), mkItem('circlet'), mkItem('branches', { qty: 2 })],
            early: [mkItem('phase_boots', { avgMinute: 6 }), mkItem('bracer', { avgMinute: 5 }), mkItem('armlet', { avgMinute: 11 })],
            core: [mkItem('radiance', { avgMinute: 17 }), mkItem('sange_and_yasha', { avgMinute: 23 }), mkItem('basher', { avgMinute: 28 }), mkItem('aghanims_shard', { avgMinute: 21 })],
            late: [mkItem('abyssal_blade', { avgMinute: 34 }), mkItem('assault', { avgMinute: 35 }), mkItem('nullifier', { avgMinute: 36 }), mkItem('skadi', { avgMinute: 37 })],
          },
          abilities,
          ['W', 'Q', 'E', 'W', 'W', 'R', 'W', 'E', 'E', 'T', 'E', 'R', 'Q', 'Q', 'T', 'Q', '+', 'R'],
          talents,
        ),
      },
    });
  }

  // 5. Phantom Lancer (PL) — AGI — Pos 1
  {
    const abilities = mkAbilities([
      [5065, 'Q', 'Spirit Lance', 'phantom_lancer_spirit_lance'],
      [5066, 'W', 'Doppelganger', 'phantom_lancer_doppelwalk'],
      [5067, 'E', 'Phantom Rush', 'phantom_lancer_phantom_edge'],
      [5068, 'R', 'Juxtapose', 'phantom_lancer_juxtapose'],
    ]);
    const talents = [
      mkTalent(10, '+40 Spirit Lance Damage', 58.6, 51.3, '+2.5s Phantom Rush Agi Duration', 41.4, 50.2, 6050),
      mkTalent(15, '-1.5s Spirit Lance CD', 67.2, 52.8, '+15% Juxtapose Illusion Damage', 32.8, 51.1, 6052),
      mkTalent(20, '+10% Juxtapose Proc Chance', 62.5, 54.0, '-3s Doppelganger CD', 37.5, 52.6, 6054),
      mkTalent(25, '+22% Critical Strike (200%)', 54.3, 56.4, '-4s Doppelganger Cooldown', 45.7, 55.1, 6056),
    ];
    heroes.push({
      id: 12,
      name: 'Phantom Lancer',
      shortName: 'phantom_lancer',
      primaryAttr: 'agi',
      iconUrl: heroIconUrl('phantom_lancer'),
      aliases: ['pl', 'azwraith'],
      defaultPosition: 1,
      abilities,
      positions: {
        1: mkPos(
          1,
          17950,
          95.1,
          50.7,
          {
            starting: [mkItem('tango'), mkItem('quelling_blade'), mkItem('slippers'), mkItem('circlet'), mkItem('branches', { qty: 2 })],
            early: [mkItem('power_treads', { avgMinute: 7 }), mkItem('wraith_band', { avgMinute: 5 }), mkItem('magic_wand', { avgMinute: 6 })],
            core: [mkItem('diffusal_blade', { avgMinute: 14 }), mkItem('manta', { avgMinute: 21 }), mkItem('heart', { avgMinute: 27 }), mkItem('disperser', { avgMinute: 31 })],
            late: [mkItem('ultimate_scepter', { avgMinute: 29 }), mkItem('skadi', { avgMinute: 35 }), mkItem('butterfly', { avgMinute: 36 }), mkItem('bloodthorn', { avgMinute: 38 })],
          },
          abilities,
          ['Q', 'W', 'Q', 'E', 'Q', 'R', 'Q', 'E', 'E', 'T', 'E', 'R', 'W', 'W', 'T', 'W', '+', 'R'],
          talents,
        ),
      },
    });
  }

  // 6. Queen of Pain (QoP) — INT — Pos 2 & Pos 4
  {
    const abilities = mkAbilities([
      [5173, 'Q', 'Shadow Strike', 'queenofpain_shadow_strike'],
      [5174, 'W', 'Blink', 'queenofpain_blink'],
      [5175, 'E', 'Scream of Pain', 'queenofpain_scream_of_pain'],
      [5176, 'R', 'Sonic Wave', 'queenofpain_sonic_wave'],
    ]);
    const talents = [
      mkTalent(10, '+20 Damage', 35.4, 50.8, '+8 Strength', 64.6, 52.9, 6060),
      mkTalent(15, '-1s Blink Cooldown', 72.1, 53.7, '+30 Attack Speed', 27.9, 51.0, 6062),
      mkTalent(20, '+120 Scream of Pain Damage', 69.8, 54.8, '+40 Shadow Strike DPS', 30.2, 52.3, 6064),
      mkTalent(25, '-40s Sonic Wave Cooldown', 61.5, 56.9, '15s Spell Block Linken', 38.5, 55.4, 6066),
    ];
    heroes.push({
      id: 39,
      name: 'Queen of Pain',
      shortName: 'queenofpain',
      primaryAttr: 'int',
      iconUrl: heroIconUrl('queenofpain'),
      aliases: ['qop', 'akasha'],
      defaultPosition: 2,
      abilities,
      positions: {
        2: mkPos(
          2,
          29300,
          79.4,
          51.8,
          {
            starting: [mkItem('tango'), mkItem('circlet'), mkItem('mantle'), mkItem('faerie_fire'), mkItem('branches', { qty: 3 })],
            early: [mkItem('bottle', { avgMinute: 3 }), mkItem('power_treads', { avgMinute: 7 }), mkItem('null_talisman', { avgMinute: 5 }), mkItem('magic_wand', { avgMinute: 6 })],
            core: [mkItem('witch_blade', { avgMinute: 13 }), mkItem('kaya_and_sange', { avgMinute: 20 }), mkItem('black_king_bar', { avgMinute: 25 }), mkItem('aghanims_shard', { avgMinute: 21 })],
            late: [mkItem('shivas_guard', { avgMinute: 31 }), mkItem('devastator', { avgMinute: 34 }), mkItem('sheepstick', { avgMinute: 36 }), mkItem('ultimate_scepter', { avgMinute: 33 })],
          },
          abilities,
          ['Q', 'W', 'Q', 'E', 'E', 'R', 'E', 'E', 'W', 'T', 'W', 'R', 'W', 'Q', 'T', 'Q', '+', 'R'],
          talents,
          [
            {
              id: 'physical_orchid',
              name: 'Right-Click / Orchid',
              tag: 'Physical',
              summary: 'High pickoff pressure against elusive mids with Orchid into Parasma.',
              winRate: 52.7,
              items: {
                starting: [mkItem('tango'), mkItem('circlet'), mkItem('mantle'), mkItem('faerie_fire'), mkItem('branches', { qty: 3 })],
                early: [mkItem('bottle', { avgMinute: 3 }), mkItem('power_treads', { avgMinute: 7 }), mkItem('null_talisman', { avgMinute: 5 })],
                core: [mkItem('orchid', { avgMinute: 13 }), mkItem('witch_blade', { avgMinute: 19 }), mkItem('black_king_bar', { avgMinute: 24 }), mkItem('devastator', { avgMinute: 29 })],
                late: [mkItem('bloodthorn', { avgMinute: 34 }), mkItem('sheepstick', { avgMinute: 36 }), mkItem('linkens' in MOCK_ITEMS ? 'linkens' : 'sphere', { avgMinute: 33 })],
              },
            },
          ],
        ),
        4: mkPos(
          4,
          5420,
          14.7,
          49.8,
          {
            starting: [mkItem('tango'), mkItem('blood_grenade'), mkItem('ward_sentry'), mkItem('circlet'), mkItem('branches', { qty: 3 })],
            early: [mkItem('arcane_boots', { avgMinute: 8 }), mkItem('magic_wand', { avgMinute: 6 }), mkItem('urn_of_shadows', { avgMinute: 10 })],
            core: [mkItem('spirit_vessel', { avgMinute: 18 }), mkItem('cyclone', { avgMinute: 24 }), mkItem('aghanims_shard', { avgMinute: 22 }), mkItem('glimmer_cape', { avgMinute: 27 })],
            late: [mkItem('ultimate_scepter', { avgMinute: 34 }), mkItem('shivas_guard', { avgMinute: 37 }), mkItem('sheepstick', { avgMinute: 40 })],
          },
          abilities,
          ['Q', 'W', 'Q', 'E', 'Q', 'R', 'E', 'E', 'E', 'T', 'W', 'R', 'W', 'W', 'T', 'Q', '+', 'R'],
          talents,
        ),
      },
    });
  }

  // 7. Shadow Fiend (SF) — AGI — Pos 2 & Pos 1
  {
    const abilities = mkAbilities([
      [5059, 'Q', 'Shadowraze', 'nevermore_shadowraze1'],
      [5062, 'W', 'Feast of Souls', 'nevermore_frenzy'],
      [5063, 'E', 'Presence of the Dark Lord', 'nevermore_dark_lord'],
      [5064, 'R', 'Requiem of Souls', 'nevermore_requiem'],
    ]);
    const talents = [
      mkTalent(10, '+25 Attack Speed', 66.4, 52.6, '+25 Shadowraze Stack Damage', 33.6, 51.1, 6070),
      mkTalent(15, '+115 Shadowraze Damage', 41.2, 51.9, 'Presence Affects Buildings', 58.8, 53.7, 6072),
      mkTalent(20, '+2 Damage Per Soul', 73.2, 55.1, '+0.3s Requiem Fear Per Line', 26.8, 52.9, 6074),
      mkTalent(25, '-40s Requiem Cooldown', 39.5, 55.8, '+30% Feast of Souls Attack Speed', 60.5, 57.3, 6076),
    ];
    heroes.push({
      id: 11,
      name: 'Shadow Fiend',
      shortName: 'nevermore',
      primaryAttr: 'agi',
      iconUrl: heroIconUrl('nevermore'),
      aliases: ['sf', 'nevermore'],
      defaultPosition: 2,
      abilities,
      positions: {
        2: mkPos(
          2,
          25180,
          57.2,
          51.4,
          {
            starting: [mkItem('tango'), mkItem('faerie_fire'), mkItem('circlet'), mkItem('slippers'), mkItem('branches', { qty: 3 })],
            early: [mkItem('bottle', { avgMinute: 3 }), mkItem('power_treads', { avgMinute: 7 }), mkItem('wraith_band', { avgMinute: 5 }), mkItem('dragon_lance', { avgMinute: 12 })],
            core: [mkItem('manta', { avgMinute: 19 }), mkItem('black_king_bar', { avgMinute: 24 }), mkItem('greater_crit', { avgMinute: 29 }), mkItem('hurricane_pike', { avgMinute: 27 })],
            late: [mkItem('satanic', { avgMinute: 34 }), mkItem('butterfly', { avgMinute: 35 }), mkItem('blink', { avgMinute: 31 }), mkItem('silver_edge', { avgMinute: 33 })],
          },
          abilities,
          ['Q', 'E', 'Q', 'W', 'Q', 'R', 'Q', 'W', 'W', 'T', 'W', 'R', 'E', 'E', 'T', 'E', '+', 'R'],
          talents,
          [
            {
              id: 'magic_requiem',
              name: 'Magic / Eul-Blink',
              tag: 'Spell',
              summary: 'Classic spell-burst combo with Travels, Eul, Blink & Aghanim Scepter.',
              winRate: 52.5,
              items: {
                starting: [mkItem('tango'), mkItem('faerie_fire'), mkItem('circlet'), mkItem('mantle'), mkItem('branches', { qty: 3 })],
                early: [mkItem('bottle', { avgMinute: 3 }), mkItem('travel_boots', { avgMinute: 10 }), mkItem('magic_wand', { avgMinute: 6 })],
                core: [mkItem('cyclone', { avgMinute: 15 }), mkItem('blink', { avgMinute: 19 }), mkItem('black_king_bar', { avgMinute: 24 }), mkItem('ultimate_scepter', { avgMinute: 28 })],
                late: [mkItem('refresher', { avgMinute: 34 }), mkItem('wind_waker', { avgMinute: 36 }), mkItem('sheepstick', { avgMinute: 38 }), mkItem('octarine_core', { avgMinute: 35 })],
              },
              skillKeys: ['Q', 'W', 'Q', 'W', 'Q', 'R', 'Q', 'W', 'W', 'T', 'E', 'R', 'E', 'E', 'T', 'E', '+', 'R'],
            },
          ],
        ),
        1: mkPos(
          1,
          17420,
          39.6,
          52.2,
          {
            starting: [mkItem('tango'), mkItem('slippers'), mkItem('circlet'), mkItem('branches', { qty: 3 })],
            early: [mkItem('power_treads', { avgMinute: 6 }), mkItem('falcon_blade', { avgMinute: 7 }), mkItem('mask_of_madness', { avgMinute: 11 })],
            core: [mkItem('dragon_lance', { avgMinute: 14 }), mkItem('manta', { avgMinute: 20 }), mkItem('black_king_bar', { avgMinute: 25 }), mkItem('greater_crit', { avgMinute: 30 })],
            late: [mkItem('satanic', { avgMinute: 34 }), mkItem('butterfly', { avgMinute: 36 }), mkItem('hurricane_pike', { avgMinute: 32 }), mkItem('skadi', { avgMinute: 37 })],
          },
          abilities,
          ['Q', 'E', 'Q', 'W', 'Q', 'R', 'Q', 'E', 'E', 'T', 'E', 'R', 'W', 'W', 'T', 'W', '+', 'R'],
          talents,
        ),
      },
    });
  }

  // 8. Outworld Destroyer (OD) — INT — Pos 2
  {
    const abilities = mkAbilities([
      [5391, 'Q', 'Arcane Orb', 'obsidian_destroyer_arcane_orb'],
      [5392, 'W', 'Astral Imprisonment', 'obsidian_destroyer_astral_imprisonment'],
      [5683, 'E', 'Essence Flux', 'obsidian_destroyer_equilibrium'],
      [5394, 'R', "Sanity's Eclipse", 'obsidian_destroyer_sanity_eclipse'],
    ]);
    const talents = [
      mkTalent(10, '+250 Health', 57.3, 52.4, '+15% Movement Speed', 42.7, 51.3, 6080),
      mkTalent(15, '+250 Mana', 34.8, 51.5, '+30 Attack Speed', 65.2, 53.6, 6082),
      mkTalent(20, '+0.15 Sanity Eclipse Multiplier', 63.4, 55.1, '+2% Arcane Orb Damage', 36.6, 53.9, 6084),
      mkTalent(25, '-60s Sanity Eclipse CD', 46.1, 56.2, '+20% Spell Lifesteal', 53.9, 57.0, 6086),
    ];
    heroes.push({
      id: 76,
      name: 'Outworld Destroyer',
      shortName: 'obsidian_destroyer',
      primaryAttr: 'int',
      iconUrl: heroIconUrl('obsidian_destroyer'),
      aliases: ['od', 'outworld'],
      defaultPosition: 2,
      abilities,
      positions: {
        2: mkPos(
          2,
          19820,
          87.6,
          52.0,
          {
            starting: [mkItem('tango'), mkItem('circlet'), mkItem('mantle'), mkItem('faerie_fire'), mkItem('branches', { qty: 3 })],
            early: [mkItem('power_treads', { avgMinute: 7 }), mkItem('null_talisman', { avgMinute: 5 }), mkItem('witch_blade', { avgMinute: 12 })],
            core: [mkItem('hurricane_pike', { avgMinute: 19 }), mkItem('black_king_bar', { avgMinute: 24 }), mkItem('devastator', { avgMinute: 29 }), mkItem('ultimate_scepter', { avgMinute: 31 })],
            late: [mkItem('sheepstick', { avgMinute: 34 }), mkItem('blink', { avgMinute: 27 }), mkItem('refresher', { avgMinute: 39 }), mkItem('moon_shard' in MOCK_ITEMS ? 'moon_shard' : 'shivas_guard', { avgMinute: 36 })],
          },
          abilities,
          ['W', 'Q', 'W', 'E', 'Q', 'R', 'Q', 'Q', 'E', 'T', 'E', 'R', 'E', 'W', 'T', 'W', '+', 'R'],
          talents,
        ),
      },
    });
  }

  // 9. Templar Assassin (TA) — AGI — Pos 2 & Pos 1
  {
    const abilities = mkAbilities([
      [5194, 'Q', 'Refraction', 'templar_assassin_refraction'],
      [5195, 'W', 'Meld', 'templar_assassin_meld'],
      [5196, 'E', 'Psi Blades', 'templar_assassin_psi_blades'],
      [5197, 'R', 'Psionic Trap', 'templar_assassin_psionic_trap'],
    ]);
    const talents = [
      mkTalent(10, '+20 Refraction Bonus Damage', 67.4, 52.5, '+110 Psionic Trap Damage', 32.6, 50.7, 6090),
      mkTalent(15, '+100 Psi Blades Range', 62.1, 53.4, '+120 Meld Bonus Damage', 37.9, 51.8, 6092),
      mkTalent(20, 'Meld Dispels', 48.2, 54.0, '-3 Meld Armor Reduction', 51.8, 54.7, 6094),
      mkTalent(25, '+4 Refraction Instances', 71.9, 57.5, '1s Meld Bash', 28.1, 55.0, 6096),
    ];
    heroes.push({
      id: 46,
      name: 'Templar Assassin',
      shortName: 'templar_assassin',
      primaryAttr: 'agi',
      iconUrl: heroIconUrl('templar_assassin'),
      aliases: ['ta', 'lanaya'],
      defaultPosition: 2,
      abilities,
      positions: {
        2: mkPos(
          2,
          16400,
          56.8,
          51.2,
          {
            starting: [mkItem('tango'), mkItem('circlet'), mkItem('slippers'), mkItem('faerie_fire'), mkItem('branches', { qty: 3 })],
            early: [mkItem('bottle', { avgMinute: 3 }), mkItem('power_treads', { avgMinute: 7 }), mkItem('blight_stone', { avgMinute: 5 }), mkItem('dragon_lance', { avgMinute: 12 })],
            core: [mkItem('desolator', { avgMinute: 17 }), mkItem('blink', { avgMinute: 21 }), mkItem('black_king_bar', { avgMinute: 25 }), mkItem('greater_crit', { avgMinute: 30 })],
            late: [mkItem('hurricane_pike', { avgMinute: 28 }), mkItem('nullifier', { avgMinute: 34 }), mkItem('aghanims_shard', { avgMinute: 23 }), mkItem('butterfly', { avgMinute: 36 })],
          },
          abilities,
          ['Q', 'E', 'Q', 'W', 'Q', 'R', 'Q', 'W', 'W', 'T', 'W', 'R', 'E', 'E', 'T', 'E', '+', 'R'],
          talents,
          [
            {
              id: 'global_aghs',
              name: 'Aghs / Global Map',
              tag: 'Split Push',
              summary: 'Global trap teleport pressure with Dragon Lance, Desolator & Aghanim Scepter.',
              winRate: 52.3,
              items: {
                starting: [mkItem('tango'), mkItem('circlet'), mkItem('slippers'), mkItem('faerie_fire'), mkItem('branches', { qty: 3 })],
                early: [mkItem('bottle', { avgMinute: 3 }), mkItem('power_treads', { avgMinute: 7 }), mkItem('dragon_lance', { avgMinute: 12 })],
                core: [mkItem('desolator', { avgMinute: 17 }), mkItem('ultimate_scepter', { avgMinute: 22 }), mkItem('hurricane_pike', { avgMinute: 26 }), mkItem('black_king_bar', { avgMinute: 30 })],
                late: [mkItem('greater_crit', { avgMinute: 34 }), mkItem('aghanims_shard', { avgMinute: 24 }), mkItem('nullifier', { avgMinute: 36 })],
              },
            },
          ],
        ),
        1: mkPos(
          1,
          11800,
          40.9,
          51.7,
          {
            starting: [mkItem('tango'), mkItem('slippers'), mkItem('circlet'), mkItem('branches', { qty: 3 })],
            early: [mkItem('power_treads', { avgMinute: 6 }), mkItem('falcon_blade', { avgMinute: 8 }), mkItem('dragon_lance', { avgMinute: 12 })],
            core: [mkItem('desolator', { avgMinute: 17 }), mkItem('blink', { avgMinute: 21 }), mkItem('black_king_bar', { avgMinute: 25 }), mkItem('greater_crit', { avgMinute: 31 })],
            late: [mkItem('hurricane_pike', { avgMinute: 29 }), mkItem('satanic', { avgMinute: 35 }), mkItem('nullifier', { avgMinute: 36 }), mkItem('aghanims_shard', { avgMinute: 24 })],
          },
          abilities,
          ['Q', 'E', 'Q', 'W', 'Q', 'R', 'Q', 'E', 'W', 'T', 'W', 'R', 'W', 'E', 'T', 'E', '+', 'R'],
          talents,
        ),
      },
    });
  }

  // 10. Windranger (WR) — Universal — Pos 2, Pos 4 & Pos 1
  {
    const abilities = mkAbilities([
      [5130, 'Q', 'Shackleshot', 'windrunner_shackleshot'],
      [5131, 'W', 'Powershot', 'windrunner_powershot'],
      [5132, 'E', 'Windrun', 'windrunner_windrun'],
      [5133, 'R', 'Focus Fire', 'windrunner_focusfire'],
    ]);
    const talents = [
      mkTalent(10, '+15% Windrun Slow', 36.2, 50.9, '-2s Powershot Cooldown', 63.8, 52.5, 6100),
      mkTalent(15, '+0.65s Shackleshot Duration', 66.1, 53.6, '+125 Powershot Damage', 33.9, 51.4, 6102),
      mkTalent(20, 'Windrun Cannot Be Dispelled', 68.4, 55.2, '-16% Focus Fire Dmg Penalty', 31.6, 53.3, 6104),
      mkTalent(25, '-20s Focus Fire Cooldown', 54.0, 56.1, 'Focus Fire Kills Advance CD', 46.0, 55.8, 6106),
    ];
    heroes.push({
      id: 21,
      name: 'Windranger',
      shortName: 'windrunner',
      primaryAttr: 'all',
      iconUrl: heroIconUrl('windrunner'),
      aliases: ['wr', 'windrunner', 'lyralei'],
      defaultPosition: 2,
      abilities,
      positions: {
        2: mkPos(
          2,
          15400,
          44.2,
          51.5,
          {
            starting: [mkItem('tango'), mkItem('circlet', { qty: 2 }), mkItem('branches', { qty: 3 })],
            early: [mkItem('bottle', { avgMinute: 3 }), mkItem('power_treads', { avgMinute: 7 }), mkItem('bracer', { avgMinute: 5 })],
            core: [mkItem('maelstrom', { avgMinute: 13 }), mkItem('gungir', { avgMinute: 21 }), mkItem('black_king_bar', { avgMinute: 25 }), mkItem('greater_crit', { avgMinute: 31 })],
            late: [mkItem('ultimate_scepter', { avgMinute: 30 }), mkItem('blink', { avgMinute: 27 }), mkItem('aghanims_shard', { avgMinute: 22 }), mkItem('nullifier', { avgMinute: 36 })],
          },
          abilities,
          ['W', 'E', 'W', 'Q', 'W', 'R', 'W', 'E', 'E', 'T', 'E', 'R', 'Q', 'Q', 'T', 'Q', '+', 'R'],
          talents,
        ),
        4: mkPos(
          4,
          11900,
          34.1,
          50.4,
          {
            starting: [mkItem('tango'), mkItem('blood_grenade'), mkItem('ward_sentry'), mkItem('circlet'), mkItem('branches', { qty: 3 })],
            early: [mkItem('arcane_boots', { avgMinute: 8 }), mkItem('magic_wand', { avgMinute: 6 }), mkItem('wind_lace', { avgMinute: 5 })],
            core: [mkItem('rod_of_atos', { avgMinute: 17 }), mkItem('gungir', { avgMinute: 25 }), mkItem('force_staff', { avgMinute: 22 }), mkItem('aghanims_shard', { avgMinute: 21 })],
            late: [mkItem('blink', { avgMinute: 29 }), mkItem('sheepstick', { avgMinute: 37 }), mkItem('wind_waker', { avgMinute: 39 })],
          },
          abilities,
          ['W', 'Q', 'W', 'E', 'W', 'R', 'W', 'Q', 'Q', 'T', 'Q', 'R', 'E', 'E', 'T', 'E', '+', 'R'],
          talents,
        ),
        1: mkPos(
          1,
          6100,
          17.5,
          51.9,
          {
            starting: [mkItem('tango'), mkItem('circlet', { qty: 2 }), mkItem('branches', { qty: 3 })],
            early: [mkItem('power_treads', { avgMinute: 6 }), mkItem('bracer', { avgMinute: 5 }), mkItem('maelstrom', { avgMinute: 13 })],
            core: [mkItem('gungir', { avgMinute: 20 }), mkItem('black_king_bar', { avgMinute: 24 }), mkItem('greater_crit', { avgMinute: 29 }), mkItem('ultimate_scepter', { avgMinute: 32 })],
            late: [mkItem('monkey_king_bar', { avgMinute: 35 }), mkItem('satanic', { avgMinute: 36 }), mkItem('nullifier', { avgMinute: 37 })],
          },
          abilities,
          ['W', 'E', 'W', 'Q', 'W', 'R', 'W', 'E', 'E', 'T', 'E', 'R', 'Q', 'Q', 'T', 'Q', '+', 'R'],
          talents,
        ),
      },
    });
  }

  // 11. Legion Commander (LC) — STR — Pos 3
  {
    const abilities = mkAbilities([
      [5595, 'Q', 'Overwhelming Odds', 'legion_commander_overwhelming_odds'],
      [5596, 'W', 'Press the Attack', 'legion_commander_press_the_attack'],
      [5597, 'E', 'Moment of Courage', 'legion_commander_moment_of_courage'],
      [5598, 'R', 'Duel', 'legion_commander_duel'],
    ]);
    const talents = [
      mkTalent(10, '+1.5s Press the Attack Duration', 38.2, 51.4, '+8 Duel Victory Damage', 61.8, 53.3, 6110),
      mkTalent(15, '+75 Overwhelming Odds Dmg/Hero', 64.5, 53.8, '+30 Press the Attack HP Regen', 35.5, 52.0, 6112),
      mkTalent(20, '+10% Moment of Courage Proc', 67.3, 55.1, '+25% Press the Attack Move Speed', 32.7, 53.1, 6114),
      mkTalent(25, 'Press the Attack Grants 1.75s BKB', 62.9, 57.6, '250 AoE Press the Attack', 37.1, 56.0, 6116),
    ];
    heroes.push({
      id: 104,
      name: 'Legion Commander',
      shortName: 'legion_commander',
      primaryAttr: 'str',
      iconUrl: heroIconUrl('legion_commander'),
      aliases: ['lc', 'legion', 'tresdin'],
      defaultPosition: 3,
      abilities,
      positions: {
        3: mkPos(
          3,
          31450,
          89.5,
          52.4,
          {
            starting: [mkItem('tango'), mkItem('quelling_blade'), mkItem('gauntlets'), mkItem('circlet'), mkItem('branches', { qty: 2 })],
            early: [mkItem('phase_boots', { avgMinute: 6 }), mkItem('bracer', { avgMinute: 5 }), mkItem('magic_wand', { avgMinute: 7 })],
            core: [mkItem('blade_mail', { avgMinute: 12 }), mkItem('blink', { avgMinute: 16 }), mkItem('black_king_bar', { avgMinute: 23 }), mkItem('aghanims_shard', { avgMinute: 21 })],
            late: [mkItem('ultimate_scepter', { avgMinute: 29 }), mkItem('assault', { avgMinute: 33 }), mkItem('nullifier', { avgMinute: 35 }), mkItem('silver_edge', { avgMinute: 34 })],
          },
          abilities,
          ['Q', 'E', 'Q', 'W', 'Q', 'R', 'Q', 'W', 'W', 'T', 'W', 'R', 'E', 'E', 'T', 'E', '+', 'R'],
          talents,
        ),
      },
    });
  }

  // 12. Magnus (Mag) — Universal — Pos 3, Pos 2 & Pos 4
  {
    const abilities = mkAbilities([
      [5518, 'Q', 'Shockwave', 'magnataur_shockwave'],
      [5519, 'W', 'Empower', 'magnataur_empower'],
      [5520, 'E', 'Skewer', 'magnataur_skewer'],
      [5521, 'R', 'Reverse Polarity', 'magnataur_reverse_polarity'],
    ]);
    const talents = [
      mkTalent(10, '+125 Shockwave Distance', 41.2, 50.8, '+0.5s Shockwave Slow', 58.8, 52.1, 6120),
      mkTalent(15, '+12 All Stats', 63.4, 53.0, '-7s Skewer Cooldown', 36.6, 52.4, 6122),
      mkTalent(20, '+350 Skewer Range', 69.5, 54.9, '+10% Empower Damage/Cleave', 30.5, 53.2, 6124),
      mkTalent(25, '+0.8s Reverse Polarity Stun', 64.1, 57.2, '+80% Empower Bonus on Self', 35.9, 55.6, 6126),
    ];
    heroes.push({
      id: 97,
      name: 'Magnus',
      shortName: 'magnataur',
      primaryAttr: 'all',
      iconUrl: heroIconUrl('magnataur'),
      aliases: ['mag', 'magnus'],
      defaultPosition: 3,
      abilities,
      positions: {
        3: mkPos(
          3,
          16850,
          58.4,
          51.1,
          {
            starting: [mkItem('tango'), mkItem('quelling_blade'), mkItem('circlet', { qty: 2 }), mkItem('branches', { qty: 2 })],
            early: [mkItem('arcane_boots', { avgMinute: 7 }), mkItem('bracer', { avgMinute: 5 }), mkItem('magic_wand', { avgMinute: 6 })],
            core: [mkItem('blink', { avgMinute: 14 }), mkItem('harpoon', { avgMinute: 21 }), mkItem('black_king_bar', { avgMinute: 26 }), mkItem('aghanims_shard', { avgMinute: 22 })],
            late: [mkItem('refresher', { avgMinute: 34 }), mkItem('force_staff', { avgMinute: 28 }), mkItem('octarine_core', { avgMinute: 36 }), mkItem('lotus_orb', { avgMinute: 32 })],
          },
          abilities,
          ['Q', 'W', 'Q', 'E', 'Q', 'R', 'Q', 'E', 'E', 'T', 'E', 'R', 'W', 'W', 'T', 'W', '+', 'R'],
          talents,
        ),
        2: mkPos(
          2,
          7120,
          24.7,
          51.6,
          {
            starting: [mkItem('tango'), mkItem('quelling_blade'), mkItem('circlet', { qty: 2 }), mkItem('branches', { qty: 2 })],
            early: [mkItem('bottle', { avgMinute: 3 }), mkItem('power_treads', { avgMinute: 7 }), mkItem('echo_sabre', { avgMinute: 12 })],
            core: [mkItem('blink', { avgMinute: 16 }), mkItem('harpoon', { avgMinute: 21 }), mkItem('black_king_bar', { avgMinute: 25 }), mkItem('greater_crit', { avgMinute: 31 })],
            late: [mkItem('refresher', { avgMinute: 36 }), mkItem('aghanims_shard', { avgMinute: 23 }), mkItem('satanic', { avgMinute: 35 })],
          },
          abilities,
          ['Q', 'W', 'W', 'E', 'W', 'R', 'W', 'Q', 'Q', 'T', 'Q', 'R', 'E', 'E', 'T', 'E', '+', 'R'],
          talents,
        ),
        4: mkPos(
          4,
          4120,
          14.3,
          49.7,
          {
            starting: [mkItem('tango'), mkItem('blood_grenade'), mkItem('ward_sentry'), mkItem('wind_lace'), mkItem('branches', { qty: 2 })],
            early: [mkItem('arcane_boots', { avgMinute: 8 }), mkItem('magic_wand', { avgMinute: 6 })],
            core: [mkItem('blink', { avgMinute: 17 }), mkItem('force_staff', { avgMinute: 24 }), mkItem('aghanims_shard', { avgMinute: 22 }), mkItem('glimmer_cape', { avgMinute: 28 })],
            late: [mkItem('refresher', { avgMinute: 39 }), mkItem('aeon_disk', { avgMinute: 34 }), mkItem('lotus_orb', { avgMinute: 36 })],
          },
          abilities,
          ['Q', 'E', 'W', 'E', 'E', 'R', 'E', 'W', 'W', 'T', 'W', 'R', 'Q', 'Q', 'T', 'Q', '+', 'R'],
          talents,
        ),
      },
    });
  }

  // 13. Spirit Breaker (Bara) — STR — Pos 4 & Pos 3
  {
    const abilities = mkAbilities([
      [5353, 'Q', 'Charge of Darkness', 'spirit_breaker_charge_of_darkness'],
      [5354, 'W', 'Bulldoze', 'spirit_breaker_bulldoze'],
      [5355, 'E', 'Greater Bash', 'spirit_breaker_greater_bash'],
      [5356, 'R', 'Nether Strike', 'spirit_breaker_nether_strike'],
    ]);
    const talents = [
      mkTalent(10, '+4 Armor', 43.1, 51.2, '+500 Night Vision', 56.9, 52.8, 6130),
      mkTalent(15, '-4s Bulldoze Cooldown', 69.2, 53.9, '+45 Damage', 30.8, 51.5, 6132),
      mkTalent(20, '+17% Greater Bash Damage', 71.4, 55.2, '+200 Charge Speed', 28.6, 53.7, 6134),
      mkTalent(25, '+25% Bulldoze Barrier/Status Res', 65.8, 57.4, '+25% Greater Bash Chance', 34.2, 56.1, 6136),
    ];
    heroes.push({
      id: 71,
      name: 'Spirit Breaker',
      shortName: 'spirit_breaker',
      primaryAttr: 'str',
      iconUrl: heroIconUrl('spirit_breaker'),
      aliases: ['bara', 'sb', 'barathrum', 'space cow'],
      defaultPosition: 4,
      abilities,
      positions: {
        4: mkPos(
          4,
          23400,
          62.3,
          52.3,
          {
            starting: [mkItem('tango'), mkItem('blood_grenade'), mkItem('wind_lace'), mkItem('ward_sentry'), mkItem('branches', { qty: 2 })],
            early: [mkItem('phase_boots', { avgMinute: 8 }), mkItem('magic_wand', { avgMinute: 6 }), mkItem('urn_of_shadows', { avgMinute: 10 })],
            core: [mkItem('spirit_vessel', { avgMinute: 18 }), mkItem('invis_sword', { avgMinute: 23 }), mkItem('octarine_core', { avgMinute: 31 }), mkItem('aghanims_shard', { avgMinute: 21 })],
            late: [mkItem('ultimate_scepter', { avgMinute: 33 }), mkItem('black_king_bar', { avgMinute: 30 }), mkItem('wind_waker', { avgMinute: 38 }), mkItem('silver_edge', { avgMinute: 35 })],
          },
          abilities,
          ['Q', 'E', 'W', 'Q', 'Q', 'R', 'Q', 'W', 'W', 'T', 'W', 'R', 'E', 'E', 'T', 'E', '+', 'R'],
          talents,
        ),
        3: mkPos(
          3,
          12650,
          33.7,
          51.7,
          {
            starting: [mkItem('tango'), mkItem('quelling_blade'), mkItem('wind_lace'), mkItem('branches', { qty: 3 })],
            early: [mkItem('phase_boots', { avgMinute: 6 }), mkItem('bracer', { avgMinute: 5 }), mkItem('hand_of_midas', { avgMinute: 11 })],
            core: [mkItem('invis_sword', { avgMinute: 18 }), mkItem('black_king_bar', { avgMinute: 24 }), mkItem('octarine_core', { avgMinute: 29 }), mkItem('aghanims_shard', { avgMinute: 21 })],
            late: [mkItem('ultimate_scepter', { avgMinute: 32 }), mkItem('silver_edge', { avgMinute: 34 }), mkItem('wind_waker', { avgMinute: 38 }), mkItem('kaya_and_sange', { avgMinute: 30 })],
          },
          abilities,
          ['Q', 'E', 'W', 'Q', 'Q', 'R', 'Q', 'E', 'W', 'T', 'W', 'R', 'W', 'E', 'T', 'E', '+', 'R'],
          talents,
        ),
      },
    });
  }

  // 14. Earthshaker (ES) — STR — Pos 4, Pos 2 & Pos 3
  {
    const abilities = mkAbilities([
      [5023, 'Q', 'Fissure', 'earthshaker_fissure'],
      [5024, 'W', 'Enchant Totem', 'earthshaker_enchant_totem'],
      [5025, 'E', 'Aftershock', 'earthshaker_aftershock'],
      [5026, 'R', 'Echo Slam', 'earthshaker_echo_slam'],
    ]);
    const talents = [
      mkTalent(10, '+30 Base Damage', 39.6, 51.3, '+90 Fissure Damage', 60.4, 52.7, 6140),
      mkTalent(15, '+50 Aftershock Damage', 68.5, 53.9, '+250 Fissure Range', 31.5, 51.8, 6142),
      mkTalent(20, '+40 Echo Damage', 71.2, 55.4, '+50% Enchant Totem Damage', 28.8, 53.6, 6144),
      mkTalent(25, '+200 Aftershock Range', 59.3, 57.5, '-1.5s Enchant Totem CD', 40.7, 56.2, 6146),
    ];
    heroes.push({
      id: 7,
      name: 'Earthshaker',
      shortName: 'earthshaker',
      primaryAttr: 'str',
      iconUrl: heroIconUrl('earthshaker'),
      aliases: ['es', 'shaker', 'raigor'],
      defaultPosition: 4,
      abilities,
      positions: {
        4: mkPos(
          4,
          27900,
          58.9,
          51.9,
          {
            starting: [mkItem('tango'), mkItem('blood_grenade'), mkItem('clarity', { qty: 2 }), mkItem('ward_sentry'), mkItem('branches', { qty: 3 })],
            early: [mkItem('arcane_boots', { avgMinute: 8 }), mkItem('magic_wand', { avgMinute: 6 }), mkItem('wind_lace', { avgMinute: 9 })],
            core: [mkItem('blink', { avgMinute: 16 }), mkItem('aghanims_shard', { avgMinute: 21 }), mkItem('force_staff', { avgMinute: 25 }), mkItem('cyclone', { avgMinute: 28 })],
            late: [mkItem('octarine_core', { avgMinute: 34 }), mkItem('ultimate_scepter', { avgMinute: 33 }), mkItem('refresher', { avgMinute: 40 }), mkItem('aeon_disk', { avgMinute: 35 })],
          },
          abilities,
          ['Q', 'W', 'E', 'Q', 'Q', 'R', 'Q', 'E', 'E', 'T', 'E', 'R', 'W', 'W', 'T', 'W', '+', 'R'],
          talents,
          [
            {
              id: 'aghs_mobility',
              name: 'Aghs / Carry-Killer',
              tag: 'Spell',
              summary: 'Greedy mid-game scaling with Aghanim Scepter jump & Octarine chain stuns.',
              winRate: 53.1,
              items: {
                starting: [mkItem('tango'), mkItem('blood_grenade'), mkItem('clarity', { qty: 2 }), mkItem('ward_sentry'), mkItem('branches', { qty: 3 })],
                early: [mkItem('arcane_boots', { avgMinute: 8 }), mkItem('magic_wand', { avgMinute: 6 })],
                core: [mkItem('blink', { avgMinute: 16 }), mkItem('ultimate_scepter', { avgMinute: 24 }), mkItem('aghanims_shard', { avgMinute: 21 }), mkItem('octarine_core', { avgMinute: 32 })],
                late: [mkItem('black_king_bar', { avgMinute: 34 }), mkItem('refresher', { avgMinute: 39 }), mkItem('shivas_guard', { avgMinute: 37 })],
              },
              skillKeys: ['Q', 'W', 'E', 'W', 'Q', 'R', 'E', 'E', 'E', 'T', 'W', 'R', 'W', 'Q', 'T', 'Q', '+', 'R'],
            },
            {
              id: 'save_utility',
              name: 'Save / Defensive',
              tag: 'Utility',
              summary: 'Backline counter-initiation with Force Staff, Glimmer & Lotus Orb.',
              winRate: 51.4,
              items: {
                starting: [mkItem('tango'), mkItem('blood_grenade'), mkItem('clarity', { qty: 2 }), mkItem('ward_sentry'), mkItem('branches', { qty: 3 })],
                early: [mkItem('arcane_boots', { avgMinute: 8 }), mkItem('magic_wand', { avgMinute: 6 }), mkItem('wind_lace', { avgMinute: 9 })],
                core: [mkItem('force_staff', { avgMinute: 17 }), mkItem('blink', { avgMinute: 22 }), mkItem('glimmer_cape', { avgMinute: 26 }), mkItem('aghanims_shard', { avgMinute: 21 })],
                late: [mkItem('lotus_orb', { avgMinute: 33 }), mkItem('aeon_disk', { avgMinute: 35 }), mkItem('guardian_greaves', { avgMinute: 37 })],
              },
            },
          ],
        ),
        2: mkPos(
          2,
          10400,
          22.0,
          52.6,
          {
            starting: [mkItem('tango'), mkItem('quelling_blade'), mkItem('gauntlets'), mkItem('circlet'), mkItem('branches', { qty: 2 })],
            early: [mkItem('bottle', { avgMinute: 3 }), mkItem('phase_boots', { avgMinute: 7 }), mkItem('magic_wand', { avgMinute: 6 })],
            core: [mkItem('blink', { avgMinute: 13 }), mkItem('ultimate_scepter', { avgMinute: 19 }), mkItem('black_king_bar', { avgMinute: 25 }), mkItem('greater_crit', { avgMinute: 30 })],
            late: [mkItem('aghanims_shard', { avgMinute: 22 }), mkItem('octarine_core', { avgMinute: 34 }), mkItem('silver_edge', { avgMinute: 33 }), mkItem('refresher', { avgMinute: 38 })],
          },
          abilities,
          ['W', 'Q', 'E', 'W', 'W', 'R', 'W', 'E', 'E', 'T', 'E', 'R', 'Q', 'Q', 'T', 'Q', '+', 'R'],
          talents,
        ),
        3: mkPos(
          3,
          7620,
          16.1,
          51.1,
          {
            starting: [mkItem('tango'), mkItem('quelling_blade'), mkItem('gauntlets'), mkItem('circlet'), mkItem('branches', { qty: 2 })],
            early: [mkItem('arcane_boots', { avgMinute: 7 }), mkItem('soul_ring', { avgMinute: 6 }), mkItem('magic_wand', { avgMinute: 7 })],
            core: [mkItem('blink', { avgMinute: 14 }), mkItem('aghanims_shard', { avgMinute: 20 }), mkItem('ultimate_scepter', { avgMinute: 24 }), mkItem('black_king_bar', { avgMinute: 28 })],
            late: [mkItem('octarine_core', { avgMinute: 34 }), mkItem('shivas_guard', { avgMinute: 36 }), mkItem('refresher', { avgMinute: 40 })],
          },
          abilities,
          ['Q', 'W', 'E', 'W', 'Q', 'R', 'Q', 'E', 'E', 'T', 'E', 'R', 'Q', 'W', 'T', 'W', '+', 'R'],
          talents,
        ),
      },
    });
  }

  // 15. Nature's Prophet (NP / Furion) — Universal — Pos 5, Pos 4, Pos 1 & Pos 3
  {
    const abilities = mkAbilities([
      [5245, 'Q', 'Sprout', 'furion_sprout'],
      [5246, 'W', 'Teleportation', 'furion_teleportation'],
      [5247, 'E', "Nature's Call", 'furion_force_of_nature'],
      [5248, 'R', 'Wrath of Nature', 'furion_wrath_of_nature'],
    ]);
    const talents = [
      mkTalent(10, '-8s Teleportation Cooldown', 62.5, 51.9, '+150 Sprout Heal/Dmg', 37.5, 50.8, 6150),
      mkTalent(15, '+4 Treants Summoned', 38.4, 51.0, 'Teleportation Grants Barrier', 61.6, 52.8, 6152),
      mkTalent(20, 'Sprout Leashes', 74.1, 54.6, '-15s Wrath of Nature CD', 25.9, 52.1, 6154),
      mkTalent(25, 'No Teleportation Cooldown', 66.8, 56.9, '2.5x Treant HP/Damage', 33.2, 54.4, 6156),
    ];
    heroes.push({
      id: 53,
      name: "Nature's Prophet",
      shortName: 'furion',
      primaryAttr: 'all',
      iconUrl: heroIconUrl('furion'),
      aliases: ['np', 'furion', 'prophet'],
      defaultPosition: 5,
      abilities,
      positions: {
        5: mkPos(
          5,
          14900,
          41.2,
          51.3,
          {
            starting: [mkItem('tango'), mkItem('blood_grenade'), mkItem('blight_stone'), mkItem('ward_sentry'), mkItem('branches', { qty: 2 })],
            early: [mkItem('power_treads', { avgMinute: 9 }), mkItem('magic_wand', { avgMinute: 6 }), mkItem('urn_of_shadows', { avgMinute: 11 })],
            core: [mkItem('solar_crest', { avgMinute: 18 }), mkItem('spirit_vessel', { avgMinute: 21 }), mkItem('force_staff', { avgMinute: 25 }), mkItem('aghanims_shard', { avgMinute: 22 })],
            late: [mkItem('orchid', { avgMinute: 28 }), mkItem('sheepstick', { avgMinute: 36 }), mkItem('glimmer_cape', { avgMinute: 30 }), mkItem('boots_of_bearing', { avgMinute: 34 })],
          },
          abilities,
          ['Q', 'W', 'Q', 'W', 'Q', 'R', 'Q', 'W', 'W', 'T', 'E', 'R', 'E', 'E', 'T', 'E', '+', 'R'],
          talents,
        ),
        4: mkPos(
          4,
          10800,
          29.9,
          50.8,
          {
            starting: [mkItem('tango'), mkItem('blood_grenade'), mkItem('blight_stone'), mkItem('ward_sentry'), mkItem('branches', { qty: 2 })],
            early: [mkItem('power_treads', { avgMinute: 9 }), mkItem('urn_of_shadows', { avgMinute: 10 }), mkItem('magic_wand', { avgMinute: 6 })],
            core: [mkItem('spirit_vessel', { avgMinute: 18 }), mkItem('orchid', { avgMinute: 23 }), mkItem('aghanims_shard', { avgMinute: 21 }), mkItem('force_staff', { avgMinute: 27 })],
            late: [mkItem('sheepstick', { avgMinute: 35 }), mkItem('bloodthorn', { avgMinute: 38 }), mkItem('black_king_bar', { avgMinute: 32 })],
          },
          abilities,
          ['Q', 'W', 'Q', 'W', 'Q', 'R', 'Q', 'W', 'W', 'T', 'E', 'R', 'E', 'E', 'T', 'E', '+', 'R'],
          talents,
        ),
        1: mkPos(
          1,
          7240,
          20.0,
          51.6,
          {
            starting: [mkItem('tango'), mkItem('circlet'), mkItem('mantle'), mkItem('branches', { qty: 3 })],
            early: [mkItem('power_treads', { avgMinute: 6 }), mkItem('null_talisman', { avgMinute: 5 }), mkItem('maelstrom', { avgMinute: 12 })],
            core: [mkItem('mjollnir', { avgMinute: 19 }), mkItem('hurricane_pike', { avgMinute: 23 }), mkItem('black_king_bar', { avgMinute: 26 }), mkItem('greater_crit', { avgMinute: 31 })],
            late: [mkItem('satanic', { avgMinute: 35 }), mkItem('bloodthorn', { avgMinute: 37 }), mkItem('sheepstick', { avgMinute: 36 }), mkItem('nullifier', { avgMinute: 38 })],
          },
          abilities,
          ['E', 'Q', 'W', 'Q', 'Q', 'R', 'Q', 'W', 'W', 'T', 'W', 'R', 'E', 'E', 'T', 'E', '+', 'R'],
          talents,
        ),
      },
    });
  }

  // 16. Crystal Maiden (CM) — INT — Pos 5 & Pos 4
  {
    const abilities = mkAbilities([
      [5126, 'Q', 'Crystal Nova', 'crystal_maiden_crystal_nova'],
      [5127, 'W', 'Frostbite', 'crystal_maiden_frostbite'],
      [5128, 'E', 'Arcane Aura', 'crystal_maiden_brilliance_aura'],
      [5129, 'R', 'Freezing Field', 'crystal_maiden_freezing_field'],
    ]);
    const talents = [
      mkTalent(10, '+200 Health', 63.4, 52.7, '+125 Crystal Nova AoE', 36.6, 51.3, 6160),
      mkTalent(15, '-3s Crystal Nova Cooldown', 54.8, 53.6, '+12% Arcane Aura Magic Res', 45.2, 52.8, 6162),
      mkTalent(20, '+225 Attack Speed', 29.4, 53.0, '+50 Freezing Field Damage', 70.6, 55.4, 6164),
      mkTalent(25, '+240 Crystal Nova Damage', 43.7, 56.1, '+1.25s Frostbite Duration', 56.3, 57.8, 6166),
    ];
    heroes.push({
      id: 5,
      name: 'Crystal Maiden',
      shortName: 'crystal_maiden',
      primaryAttr: 'int',
      iconUrl: heroIconUrl('crystal_maiden'),
      aliases: ['cm', 'rylai', 'maiden'],
      defaultPosition: 5,
      abilities,
      positions: {
        5: mkPos(
          5,
          36200,
          76.4,
          52.4,
          {
            starting: [mkItem('tango'), mkItem('blood_grenade'), mkItem('enchanted_mango', { qty: 2 }), mkItem('ward_sentry'), mkItem('branches', { qty: 3 })],
            early: [mkItem('tranquil_boots', { avgMinute: 8 }), mkItem('magic_wand', { avgMinute: 6 }), mkItem('wind_lace', { avgMinute: 5 })],
            core: [mkItem('glimmer_cape', { avgMinute: 17 }), mkItem('force_staff', { avgMinute: 23 }), mkItem('aghanims_shard', { avgMinute: 21 }), mkItem('blink', { avgMinute: 27 })],
            late: [mkItem('black_king_bar', { avgMinute: 32 }), mkItem('ultimate_scepter', { avgMinute: 34 }), mkItem('boots_of_bearing', { avgMinute: 30 }), mkItem('ghost', { avgMinute: 29 })],
          },
          abilities,
          ['Q', 'W', 'Q', 'E', 'Q', 'R', 'Q', 'W', 'W', 'T', 'W', 'R', 'E', 'E', 'T', 'E', '+', 'R'],
          talents,
          [
            {
              id: 'teamfight_ult',
              name: 'Blink / BKB Ult',
              tag: 'Teamfight',
              summary: 'High-impact Freezing Field initiation with Blink, BKB & Aghs Scepter.',
              winRate: 53.5,
              items: {
                starting: [mkItem('tango'), mkItem('blood_grenade'), mkItem('enchanted_mango', { qty: 2 }), mkItem('ward_sentry'), mkItem('branches', { qty: 3 })],
                early: [mkItem('tranquil_boots', { avgMinute: 8 }), mkItem('magic_wand', { avgMinute: 6 })],
                core: [mkItem('glimmer_cape', { avgMinute: 16 }), mkItem('blink', { avgMinute: 22 }), mkItem('black_king_bar', { avgMinute: 28 }), mkItem('aghanims_shard', { avgMinute: 21 })],
                late: [mkItem('ultimate_scepter', { avgMinute: 34 }), mkItem('aeon_disk', { avgMinute: 36 }), mkItem('wind_waker', { avgMinute: 39 })],
              },
            },
          ],
        ),
        4: mkPos(
          4,
          9850,
          20.8,
          51.2,
          {
            starting: [mkItem('tango'), mkItem('blood_grenade'), mkItem('clarity'), mkItem('ward_sentry'), mkItem('branches', { qty: 3 })],
            early: [mkItem('tranquil_boots', { avgMinute: 8 }), mkItem('magic_wand', { avgMinute: 6 }), mkItem('wind_lace', { avgMinute: 5 })],
            core: [mkItem('glimmer_cape', { avgMinute: 17 }), mkItem('blink', { avgMinute: 23 }), mkItem('aghanims_shard', { avgMinute: 21 }), mkItem('force_staff', { avgMinute: 26 })],
            late: [mkItem('black_king_bar', { avgMinute: 31 }), mkItem('ultimate_scepter', { avgMinute: 35 }), mkItem('aether_lens', { avgMinute: 28 })],
          },
          abilities,
          ['Q', 'W', 'E', 'Q', 'Q', 'R', 'Q', 'W', 'W', 'T', 'W', 'R', 'E', 'E', 'T', 'E', '+', 'R'],
          talents,
        ),
      },
    });
  }

  return {
    schemaVersion: 1,
    patch: '7.42a',
    generatedAt: new Date().toISOString(),
    source: 'mock',
    bracket: 'Divine & Immortal (Sample)',
    heroes: heroes.sort((a, b) => a.name.localeCompare(b.name)),
  };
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
