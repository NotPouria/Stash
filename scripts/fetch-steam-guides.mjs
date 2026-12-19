/**
 * Official Steam Workshop Dota 2 Hero Guide Fetcher & VDF Parser
 *
 * Fetches public in-game hero guides from Valve's Steam Workshop & CDN for:
 *   - Torte de Lini (default beginner/mid-rank friendly reference guides)
 *   - ImmortalFaith / MOUZ Guides (high-level meta & alternate playstyle guides)
 *
 * Uses Valve's public ISteamRemoteStorage/GetPublishedFileDetails/v1/ endpoint
 * and public Steam UGC CDN file URLs (no API key required).
 */

const STEAM_DETAILS_URL =
  'https://api.steampowered.com/ISteamRemoteStorage/GetPublishedFileDetails/v1/';

const GUIDE_AUTHORS = [
  {
    id: 'torte',
    label: 'Torte de Lini',
    listUrl: 'https://steamcommunity.com/id/0825771/myworkshopfiles/?section=guides&appid=570',
    maxPages: 8,
  },
  {
    id: 'immortal',
    label: 'ImmortalFaith',
    listUrl:
      'https://steamcommunity.com/profiles/76561198064078512/myworkshopfiles/?section=guides&appid=570',
    maxPages: 9,
  },
];

// Noise / promo / non-build sections found in Workshop guides
const IGNORED_SECTION_PATTERNS = [
  /consumable/i,
  /visit\s/i,
  /mouz\.gg/i,
  /youtube/i,
  /twitch/i,
  /discord/i,
  /patreon/i,
  /twitter/i,
  /gain\s*mmr/i,
  /subscribe/i,
  /sponsor/i,
  /neutral/i,
  /^basic\s*items$/i,
  /^\s*$/,
];

const SKIP_GUIDE_ITEMS = new Set([
  'tpscroll',
  'ward_observer',
  'ward_sentry',
  'ward_dispenser',
  'smoke_of_deceit',
  'dust',
  'gem',
  'aegis',
  'cheese',
  'refresher_shard',
  'aghanims_shard_roshan',
  'ultimate_scepter_roshan',
  'ultimate_scepter_2',
]);

const STARTING_CONSUMABLES = new Set([
  'tango',
  'flask',
  'clarity',
  'enchanted_mango',
  'faerie_fire',
  'blood_grenade',
  'branches',
]);

const UPGRADED_BOOTS = new Set([
  'power_treads',
  'phase_boots',
  'arcane_boots',
  'tranquil_boots',
  'travel_boots',
  'travel_boots_2',
  'guardian_greaves',
  'boots_of_bearing',
]);

// Used ONLY as a fallback when a Workshop guide lumps all post-core items into a single block
const GUIDE_SITUATIONAL_SLUGS = new Set([
  'black_king_bar',
  'sphere',
  'lotus_orb',
  'nullifier',
  'monkey_king_bar',
  'aeon_disk',
  'ghost',
  'pipe',
  'crimson_guard',
  'heavens_halberd',
  'silver_edge',
  'spirit_vessel',
  'force_staff',
  'glimmer_cape',
  'cyclone',
  'blade_mail',
  'eternal_shroud',
  'mage_slayer',
  'orchid',
  'rod_of_atos',
  'orb_of_corrosion',
  'soul_ring',
  'vanguard',
  'magic_wand',
  'urn_of_shadows',
  'pavise',
  'solar_crest',
  'holy_locket',
  'vladmir',
  'mekansm',
  'ancient_janggo',
  'aether_lens',
  'aghanims_shard',
  'blink',
  'invis_sword',
  'consecrated_wraps',
  'bloodslinger',
  'diffusal_blade',
  'phylactery',
  'desolator',
  'armlet',
  'mask_of_madness',
  'echo_sabre',
  'dragon_lance',
  'witch_blade',
  'hand_of_midas',
]);

const GUIDE_LATE_LUXURY_SLUGS = new Set([
  'abyssal_blade',
  'bloodthorn',
  'butterfly',
  'disperser',
  'greater_crit',
  'heart',
  'mjollnir',
  'moon_shard',
  'octarine_core',
  'overwhelming_blink',
  'swift_blink',
  'arcane_blink',
  'devastator',
  'rapier',
  'refresher',
  'satanic',
  'sheepstick',
  'shivas_guard',
  'skadi',
  'assault',
  'ultimate_scepter',
  'wind_waker',
  'travel_boots',
  'travel_boots_2',
  'boots_of_bearing',
  'guardian_greaves',
  'hurricane_pike',
  'harpoon',
  'gungir',
  'khanda',
  'bloodstone',
  'ethereal_blade',
  'dagon_5',
  'radiance',
  'crellas_crozier',
  'hydras_breath',
]);

const HERO_SLUG_ALIASES = {
  bex_and_bogg: 'bex',
  bex_bogg: 'bex',
  ringmaster: 'ringmaster',
  ring_master: 'ringmaster',
  outworld_devourer: 'obsidian_destroyer',
  outworld_destroyer: 'obsidian_destroyer',
  wraith_king: 'skeleton_king',
  natures_prophet: 'furion',
  necrophos: 'necrolyte',
  queen_of_pain: 'queenofpain',
  shadow_fiend: 'nevermore',
  clockwerk: 'rattletrap',
  lifestealer: 'life_stealer',
  doom_bringer: 'doom_bringer',
  doom: 'doom_bringer',
  timbersaw: 'shredder',
  treant_protector: 'treant',
  io: 'wisp',
  centaur_warrunner: 'centaur',
  magnus: 'magnataur',
  underlord: 'abyssal_underlord',
  zeus: 'zuus',
  windranger: 'windrunner',
  vengeful_spirit: 'vengefulspirit',
};

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function decodeHtmlEntities(raw) {
  if (!raw || typeof raw !== 'string') return '';
  let text = raw;
  // Unescape repeatedly because Steam Workshop sometimes double/multi-encodes entities
  for (let i = 0; i < 12; i += 1) {
    const next = text
      .replace(/&amp;/gi, '&')
      .replace(/&apos;/gi, "'")
      .replace(/&#39;/g, "'")
      .replace(/&quot;/gi, '"')
      .replace(/&lt;/gi, '<')
      .replace(/&gt;/gi, '>')
      .replace(/&nbsp;/gi, ' ');
    if (next === text) break;
    text = next;
  }
  return text
    .replace(/\r\n/g, '\n')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .replace(/[ \t]{2,}/g, ' ')
    .trim();
}

function cleanTooltip(raw) {
  const decoded = decodeHtmlEntities(raw);
  if (!decoded) return '';
  // Collapse newlines into clean prose separated by spaces for compact mobile drawer
  const compact = decoded
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .join(' ');
  if (compact.length <= 280) return compact;
  const cut = compact.slice(0, 277);
  const lastSpace = cut.lastIndexOf(' ');
  return `${(lastSpace > 180 ? cut.slice(0, lastSpace) : cut).trim()}…`;
}

/**
 * Tokenizer & recursive parser for Valve KeyValues (.build / VDF) text.
 * Supports multi-line quoted strings, escaped quotes, and repeated keys
 * (e.g. multiple "item" entries inside an item phase block).
 */
export function parseValveVdf(input) {
  const tokens = [];
  const len = input.length;
  let i = 0;

  while (i < len) {
    const ch = input[i];
    // Skip whitespace & BOM
    if (ch <= ' ' || ch === '\uFEFF') {
      i += 1;
      continue;
    }
    // Line comments (// ...)
    if (ch === '/' && input[i + 1] === '/') {
      while (i < len && input[i] !== '\n') i += 1;
      continue;
    }
    if (ch === '{' || ch === '}') {
      tokens.push({ type: ch });
      i += 1;
      continue;
    }
    if (ch === '"') {
      i += 1;
      let val = '';
      while (i < len) {
        const c = input[i];
        if (c === '\\' && i + 1 < len) {
          const next = input[i + 1];
          if (next === 'n') val += '\n';
          else if (next === 't') val += '\t';
          else if (next === '"' || next === '\\') val += next;
          else val += next;
          i += 2;
          continue;
        }
        if (c === '"') {
          i += 1;
          break;
        }
        val += c;
        i += 1;
      }
      tokens.push({ type: 'str', value: val });
      continue;
    }
    // Unquoted token
    let val = '';
    while (i < len && input[i] > ' ' && input[i] !== '{' && input[i] !== '}' && input[i] !== '"') {
      val += input[i];
      i += 1;
    }
    if (val) tokens.push({ type: 'str', value: val });
  }

  let cursor = 0;

  function parseBlock() {
    const entries = [];
    while (cursor < tokens.length) {
      const tok = tokens[cursor];
      if (tok.type === '}') {
        cursor += 1;
        break;
      }
      if (tok.type !== 'str') {
        cursor += 1;
        continue;
      }
      const key = tok.value;
      cursor += 1;
      const next = tokens[cursor];
      if (!next) break;
      if (next.type === '{') {
        cursor += 1;
        entries.push({ key, value: parseBlock(), isBlock: true });
      } else if (next.type === 'str') {
        cursor += 1;
        entries.push({ key, value: next.value, isBlock: false });
      }
    }
    return entries;
  }

  return parseBlock();
}

function findEntry(entries, keyName) {
  if (!Array.isArray(entries)) return null;
  const lower = keyName.toLowerCase();
  return entries.find((e) => e.key.toLowerCase() === lower) ?? null;
}

function getStringField(entries, keyName) {
  const e = findEntry(entries, keyName);
  return e && !e.isBlock ? String(e.value ?? '') : '';
}

function getBlockField(entries, keyName) {
  const e = findEntry(entries, keyName);
  return e && e.isBlock ? e.value : [];
}

function cleanItemSlug(raw) {
  const s = String(raw ?? '').trim().toLowerCase();
  return s.startsWith('item_') ? s.slice(5) : s;
}

function classifyItemSection(sectionTitle) {
  const t = String(sectionTitle ?? '').trim();
  if (!t) return null;
  if (IGNORED_SECTION_PATTERNS.some((re) => re.test(t))) return null;

  const lower = t.toLowerCase();
  if (lower.includes('starting') || /\bstart\b/.test(lower)) return 'starting';
  if (lower.includes('early') || lower.includes('laning') || /\blane\b/.test(lower)) {
    return 'early';
  }
  if (
    lower.includes('core') ||
    lower.includes('mid_game') ||
    lower.includes('mid game') ||
    lower.includes('midgame') ||
    lower.includes('essential') ||
    /\bmain\b/.test(lower)
  ) {
    return 'core';
  }
  // Situational / matchup-specific / counter / optional blocks
  if (
    lower.includes('situational') ||
    lower.includes('option') ||
    lower.includes('counter') ||
    lower.includes('defensive') ||
    lower.includes('survival') ||
    lower.includes('alternative') ||
    lower.includes('utility') ||
    lower.includes('niche') ||
    lower.includes('flex') ||
    lower.includes('other') ||
    lower.includes('misc') ||
    lower.includes('against') ||
    /\balt\b/.test(lower)
  ) {
    return 'situational';
  }
  // Dedicated Late Game / Extension / Luxury / Upgrade blocks
  if (
    lower.includes('late') ||
    lower.includes('luxury') ||
    lower.includes('extension') ||
    lower.includes('upgrade') ||
    lower.includes('endgame') ||
    lower.includes('end game') ||
    lower.includes('final') ||
    lower.includes('6th') ||
    lower.includes('sixth') ||
    lower.includes('offensive') ||
    lower.includes('damage') ||
    lower.includes('blink')
  ) {
    return 'late';
  }
  // Unrecognized non-ignored named section: treat as situational
  return 'situational';
}

function inferPositionsAndStyle(title, roleRaw) {
  const t = String(title ?? '');
  const lower = t.toLowerCase();
  const positions = new Set();

  // 1. Explicit "Position N" / "Pos N" markers (Torte de Lini uses these consistently)
  for (const m of lower.matchAll(/\b(?:position|pos)\s*([1-5])\b/g)) {
    positions.add(Number(m[1]));
  }
  // e.g. "Pos 4/5" or "Position 1/2"
  for (const m of lower.matchAll(/\b(?:position|pos)\s*([1-5])\s*[/,&-]\s*([1-5])\b/g)) {
    positions.add(Number(m[1]));
    positions.add(Number(m[2]));
  }

  // 2. Lane / role keywords in title (ImmortalFaith uses these)
  if (/\b(?:carry|safelane|safe\s*lane)\b/.test(lower)) positions.add(1);
  if (/\b(?:midlane|mid\s*lane|mid)\b/.test(lower)) positions.add(2);
  if (/\b(?:offlane|off\s*lane)\b/.test(lower) && !/\b(?:position|pos)\s*[1245]\b/.test(lower)) {
    positions.add(3);
  }
  if (/\b(?:roam|roamer|soft\s*support)\b/.test(lower)) positions.add(4);
  if (/\b(?:hard\s*support)\b/.test(lower)) positions.add(5);

  const mentionsSupport = /\bsupport\b/.test(lower);
  if (mentionsSupport && !positions.has(4) && !positions.has(5)) {
    positions.add(4);
    positions.add(5);
  }

  // 3. Fallback to Valve Role enum if title didn't name a specific position
  const roleLower = String(roleRaw ?? '').toLowerCase();
  let genericRole = null; // 'core' | 'support' | null
  if (positions.size === 0) {
    if (roleLower.includes('safelane')) positions.add(1);
    else if (roleLower.includes('midlane')) positions.add(2);
    else if (roleLower.includes('offlane')) positions.add(3);
    else if (roleLower.includes('roamer')) positions.add(4);
    else if (roleLower.includes('support')) genericRole = 'support';
    else if (roleLower.includes('core')) genericRole = 'core';
    else genericRole = 'core';
  }

  // 4. Detect explicit alternate playstyle label in title (e.g. "Shadow Fiend Magic")
  let styleLabel = null;
  if (/\bmagic\b|\bspell\b|\bcaster\b/.test(lower)) styleLabel = 'Magic';
  else if (/\bphysical\b|\bright[\s-]*click\b/.test(lower)) styleLabel = 'Physical';
  else if (/\baghanim|\baghs\b/.test(lower)) styleLabel = 'Aghs';
  else if (/\bfarm\b|\bgreedy\b/.test(lower)) styleLabel = 'Farm';
  else if (/\btank\b|\baura\b/.test(lower)) styleLabel = 'Tank';
  else if (/\bjungle\b/.test(lower)) styleLabel = 'Jungle';

  return {
    explicitPositions: [...positions].sort((a, b) => a - b),
    genericRole,
    styleLabel,
  };
}

function parseGuideDocument(rawText, meta, author) {
  const root = parseValveVdf(rawText);
  const guideData = getBlockField(root, 'guidedata');
  if (!guideData.length) return null;

  const rawHero = getStringField(guideData, 'Hero').trim().toLowerCase();
  if (!rawHero) return null;
  const heroSlug = HERO_SLUG_ALIASES[rawHero] ?? rawHero;

  const docTitle = getStringField(guideData, 'Title').trim();
  const fullTitle = String(meta.title ?? docTitle).trim();
  const roleRaw = getStringField(guideData, 'Role').trim();
  const patch = getStringField(guideData, 'GameplayVersion').trim() || '';

  // Parse ItemBuild
  const itemBuildBlock = getBlockField(guideData, 'ItemBuild');
  const itemsBlock = getBlockField(itemBuildBlock, 'Items');
  const tooltipsBlock = getBlockField(itemBuildBlock, 'ItemTooltips');

  const phases = {
    starting: [], // array of { slug, qty }
    early: [], // array of slug
    core: [], // array of slug
    late: [], // array of slug
    situational: [], // array of slug
  };

  const startingCounts = new Map();
  const startingOrder = [];
  const earlySeen = new Set();
  const coreSeen = new Set();
  const lateSeen = new Set();
  const situationalSeen = new Set();

  for (const section of itemsBlock) {
    if (!section.isBlock) continue;
    const phase = classifyItemSection(section.key);
    if (!phase) continue;

    const rawItems = section.value
      .filter((entry) => !entry.isBlock && entry.key.toLowerCase() === 'item')
      .map((entry) => cleanItemSlug(entry.value))
      .filter((slug) => slug && !SKIP_GUIDE_ITEMS.has(slug));

    if (rawItems.length === 0) continue;

    if (phase === 'starting') {
      // Only take the first non-empty starting items block so secondary starting blocks don't double-count
      if (startingOrder.length > 0) continue;
      for (const slug of rawItems) {
        if (!startingCounts.has(slug)) startingOrder.push(slug);
        startingCounts.set(slug, Math.min(3, (startingCounts.get(slug) ?? 0) + 1));
      }
    } else if (phase === 'early') {
      for (const slug of rawItems) {
        if (STARTING_CONSUMABLES.has(slug) || earlySeen.has(slug)) continue;
        earlySeen.add(slug);
        phases.early.push(slug);
      }
    } else if (phase === 'core') {
      for (const slug of rawItems) {
        if (STARTING_CONSUMABLES.has(slug) || coreSeen.has(slug)) continue;
        coreSeen.add(slug);
        phases.core.push(slug);
      }
    } else if (phase === 'late') {
      for (const slug of rawItems) {
        if (STARTING_CONSUMABLES.has(slug) || coreSeen.has(slug) || lateSeen.has(slug)) continue;
        lateSeen.add(slug);
        phases.late.push(slug);
      }
    } else if (phase === 'situational') {
      for (const slug of rawItems) {
        if (STARTING_CONSUMABLES.has(slug) || coreSeen.has(slug) || situationalSeen.has(slug)) {
          continue;
        }
        situationalSeen.add(slug);
        phases.situational.push(slug);
      }
    }
  }

  for (const slug of startingOrder.slice(0, 6)) {
    phases.starting.push({ slug, qty: startingCounts.get(slug) ?? 1 });
  }

  // Clean redundant base Brown Boots if upgraded boots already exist in Early or Core
  const hasUpgradedBoot = [...phases.early, ...phases.core].some((s) => UPGRADED_BOOTS.has(s));
  if (hasUpgradedBoot) {
    phases.early = phases.early.filter((s) => s !== 'boots');
  }
  // Remove early items that also appear verbatim in Core (except upgraded boots if placed in Core by Torte)
  const coreSet = new Set(phases.core);
  phases.early = phases.early.filter((s) => !coreSet.has(s)).slice(0, 6);
  // Safety fallback if a custom section header left Core empty
  if (phases.core.length === 0 && phases.late.length > 0) {
    phases.core = phases.late.splice(0, 5);
  } else if (phases.core.length === 0 && phases.situational.length > 0) {
    phases.core = phases.situational.splice(0, 5);
  }
  // Keep Core concise & accurate (max 7 handcrafted items)
  phases.core = phases.core.slice(0, 7);
  const finalCoreSet = new Set(phases.core);
  const finalEarlySet = new Set(phases.early);

  phases.late = phases.late.filter((s) => !finalCoreSet.has(s) && !finalEarlySet.has(s));
  const finalLateSet = new Set(phases.late);
  phases.situational = phases.situational.filter(
    (s) => !finalCoreSet.has(s) && !finalEarlySet.has(s) && !finalLateSet.has(s),
  );

  // If the Workshop author put all post-core items into only ONE block (only Situational OR only Late),
  // cleanly separate late-game luxury/upgrades from situational counters so both sections are clear.
  if (phases.late.length === 0 && phases.situational.length >= 4) {
    const promotedLate = [];
    const remainingSit = [];
    for (const slug of phases.situational) {
      if (GUIDE_LATE_LUXURY_SLUGS.has(slug) && !GUIDE_SITUATIONAL_SLUGS.has(slug)) {
        promotedLate.push(slug);
      } else {
        remainingSit.push(slug);
      }
    }
    if (promotedLate.length > 0 && remainingSit.length >= 2) {
      phases.late = promotedLate;
      phases.situational = remainingSit;
    }
  } else if (phases.situational.length === 0 && phases.late.length >= 4) {
    const movedSit = [];
    const remainingLate = [];
    for (const slug of phases.late) {
      if (GUIDE_SITUATIONAL_SLUGS.has(slug)) {
        movedSit.push(slug);
      } else {
        remainingLate.push(slug);
      }
    }
    if (movedSit.length > 0 && remainingLate.length >= 2) {
      phases.late = remainingLate;
      phases.situational = movedSit;
    }
  }

  phases.late = phases.late.slice(0, 6);
  phases.situational = phases.situational.slice(0, 8);

  if (phases.core.length === 0 && phases.early.length === 0) return null;

  // Parse ItemTooltips
  const itemTooltips = {};
  for (const entry of tooltipsBlock) {
    if (entry.isBlock) continue;
    const slug = cleanItemSlug(entry.key);
    const tip = cleanTooltip(entry.value);
    if (slug && tip) {
      itemTooltips[slug] = tip;
    }
  }

  // Parse AbilityBuild
  const abilityBuildBlock = getBlockField(guideData, 'AbilityBuild');
  const abilityOrderBlock = getBlockField(abilityBuildBlock, 'AbilityOrder');
  const abilityTooltipsBlock = getBlockField(abilityBuildBlock, 'AbilityTooltips');
  const abilityOrderByLevel = new Map();
  const talentSlugs = [];

  for (const entry of abilityOrderBlock) {
    if (entry.isBlock) continue;
    const lvl = Number(entry.key);
    const abSlug = String(entry.value ?? '').trim().toLowerCase();
    if (!Number.isSafeInteger(lvl) || !abSlug) continue;
    if (abSlug.startsWith('special_bonus_')) {
      talentSlugs.push({ level: lvl, slug: abSlug });
      if (lvl >= 1 && lvl <= 18) {
        abilityOrderByLevel.set(lvl, abSlug);
      }
    } else if (lvl >= 1 && lvl <= 18) {
      abilityOrderByLevel.set(lvl, abSlug);
    }
  }

  const abilityTooltips = {};
  for (const entry of abilityTooltipsBlock) {
    if (entry.isBlock) continue;
    const abSlug = String(entry.key ?? '').trim().toLowerCase();
    const tip = cleanTooltip(entry.value);
    if (abSlug && tip && !abSlug.startsWith('special_bonus_')) {
      abilityTooltips[abSlug] = tip;
    }
  }

  const { explicitPositions, genericRole, styleLabel } = inferPositionsAndStyle(fullTitle, roleRaw);

  return {
    id: String(meta.publishedfileid),
    author: author.id,
    authorLabel: author.label,
    heroSlug,
    title: fullTitle,
    docTitle,
    patch,
    roleRaw,
    explicitPositions,
    genericRole,
    styleLabel,
    timeUpdated: Number(meta.time_updated ?? 0),
    subscriptions: Number(meta.subscriptions ?? 0),
    phases,
    itemTooltips,
    abilityTooltips,
    abilityOrderByLevel,
    talentSlugs,
  };
}

async function fetchWithRetry(url, options = {}, retries = 3) {
  for (let attempt = 1; attempt <= retries; attempt += 1) {
    try {
      const res = await fetch(url, {
        ...options,
        signal: AbortSignal.timeout(20_000),
      });
      if (res.status === 429 || res.status >= 500) {
        if (attempt < retries) {
          await sleep(1500 * attempt);
          continue;
        }
      }
      return res;
    } catch (err) {
      if (attempt < retries) {
        await sleep(1500 * attempt);
        continue;
      }
      throw err;
    }
  }
  throw new Error(`Failed after ${retries} retries: ${url}`);
}

async function listAuthorWorkshopIds(author) {
  const ids = new Set();
  for (let page = 1; page <= author.maxPages; page += 1) {
    const url = `${author.listUrl}&p=${page}&numperpage=30`;
    const res = await fetchWithRetry(url, {
      headers: {
        'User-Agent': 'StashDotaCompanion/1.0',
        Accept: 'text/html',
      },
    });
    if (!res.ok) break;
    const html = await res.text();
    let added = 0;
    for (const m of html.matchAll(/sharedfiles\/filedetails\/\?id=(\d+)/g)) {
      if (!ids.has(m[1])) {
        ids.add(m[1]);
        added += 1;
      }
    }
    if (added === 0) break;
    await sleep(250);
  }
  return [...ids];
}

async function fetchPublishedFileDetails(ids) {
  const details = [];
  for (let i = 0; i < ids.length; i += 100) {
    const chunk = ids.slice(i, i + 100);
    const body = new URLSearchParams();
    body.set('itemcount', String(chunk.length));
    chunk.forEach((id, idx) => body.set(`publishedfileids[${idx}]`, id));

    const res = await fetchWithRetry(STEAM_DETAILS_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body,
    });
    if (!res.ok) continue;
    const json = await res.json();
    const list = json?.response?.publishedfiledetails ?? [];
    details.push(...list);
  }
  return details;
}

async function runPool(items, concurrency, worker) {
  const results = new Array(items.length);
  let nextIdx = 0;
  async function runner() {
    while (nextIdx < items.length) {
      const idx = nextIdx;
      nextIdx += 1;
      try {
        results[idx] = await worker(items[idx], idx);
      } catch {
        results[idx] = null;
      }
    }
  }
  const workers = Array.from({ length: Math.min(concurrency, items.length) }, () => runner());
  await Promise.all(workers);
  return results;
}

/**
 * Fetches and parses all official Steam Workshop hero guides for Torte de Lini
 * and ImmortalFaith.
 *
 * Returns a Map<heroSlug, ParsedGuide[]> sorted with Torte de Lini first, then ImmortalFaith.
 */
export async function fetchSteamGuides({ onlyHeroes = null } = {}) {
  const heroFilter = onlyHeroes ? new Set(onlyHeroes.map((s) => s.toLowerCase())) : null;
  const byHero = new Map();
  let totalGuides = 0;

  for (const author of GUIDE_AUTHORS) {
    try {
      const ids = await listAuthorWorkshopIds(author);
      if (ids.length === 0) {
        console.warn(`[Steam Guides] No workshop IDs found for ${author.label}.`);
        continue;
      }

      const details = await fetchPublishedFileDetails(ids);
      const validMeta = details.filter(
        (d) =>
          d &&
          d.result === 1 &&
          typeof d.file_url === 'string' &&
          d.file_url.startsWith('https://') &&
          typeof d.filename === 'string' &&
          d.filename.endsWith('.build'),
      );

      console.log(
        `[Steam Guides] ${author.label}: ${validMeta.length} .build guides discovered; downloading...`,
      );

      const parsedList = await runPool(validMeta, 12, async (meta) => {
        const res = await fetchWithRetry(meta.file_url);
        if (!res.ok) return null;
        const text = await res.text();
        const parsed = parseGuideDocument(text, meta, author);
        if (!parsed) return null;
        if (heroFilter && !heroFilter.has(parsed.heroSlug)) return null;
        return parsed;
      });

      let kept = 0;
      for (const guide of parsedList) {
        if (!guide) continue;
        const arr = byHero.get(guide.heroSlug) ?? [];
        arr.push(guide);
        byHero.set(guide.heroSlug, arr);
        kept += 1;
        totalGuides += 1;
      }
      console.log(`[Steam Guides] ${author.label}: parsed ${kept} hero guides.`);
    } catch (err) {
      console.warn(`[Steam Guides] Failed to fetch ${author.label}: ${err.message}`);
    }
  }

  // Deduplicate within each hero when the same author has duplicate guides for identical role+style
  for (const [slug, guides] of byHero.entries()) {
    const dedup = new Map();
    for (const g of guides) {
      const roleKey =
        g.explicitPositions.length > 0
          ? `pos:${g.explicitPositions.join(',')}`
          : `gen:${g.genericRole ?? 'core'}`;
      const key = `${g.author}|${roleKey}|${g.styleLabel ?? 'main'}`;
      const existing = dedup.get(key);
      if (
        !existing ||
        g.timeUpdated > existing.timeUpdated ||
        (g.timeUpdated === existing.timeUpdated && g.subscriptions > existing.subscriptions)
      ) {
        dedup.set(key, g);
      }
    }
    // Sort Torte de Lini first, then ImmortalFaith (main style before alt styles)
    const sorted = [...dedup.values()].sort((a, b) => {
      if (a.author !== b.author) return a.author === 'torte' ? -1 : 1;
      const aMain = a.styleLabel ? 1 : 0;
      const bMain = b.styleLabel ? 1 : 0;
      if (aMain !== bMain) return aMain - bMain;
      return b.timeUpdated - a.timeUpdated;
    });
    byHero.set(slug, sorted);
  }

  console.log(
    `[Steam Guides] Ready: ${totalGuides} parsed guides across ${byHero.size} heroes.`,
  );
  return byHero;
}

const VALVE_NEUTRAL_URLS = [
  'https://raw.githubusercontent.com/SteamDatabase/GameTracking-Dota2/master/game/dota/pak01_dir/scripts/npc/neutral_items.txt',
  'https://raw.githubusercontent.com/dotabuff/d2vpkr/master/dota/scripts/npc/neutral_items.txt',
];

function formatStartMinute(raw) {
  const m = String(raw ?? '').match(/^(\d+)/);
  return m ? `${Number(m[1])}m` : undefined;
}

/**
 * Fetches Valve's official live neutral_items.txt so Tier 1–4/5 neutral artifact
 * classifications and unlock timings always match the active Dota 2 patch.
 */
export async function fetchValveNeutralTiers() {
  const tierBySlug = new Map();
  const timingByTier = new Map();

  for (const url of VALVE_NEUTRAL_URLS) {
    try {
      const res = await fetchWithRetry(url, {
        headers: { 'User-Agent': 'StashDotaCompanion/1.0' },
      });
      if (!res.ok) continue;
      const text = await res.text();
      const root = parseValveVdf(text);
      const ni = getBlockField(root, 'neutral_items');
      const tiers = getBlockField(ni, 'neutral_tiers');
      if (!tiers.length) continue;

      for (const tierBlock of tiers) {
        if (!tierBlock.isBlock) continue;
        const tNum = Number(tierBlock.key);
        if (!Number.isSafeInteger(tNum) || tNum < 1 || tNum > 5) continue;

        const startTime = formatStartMinute(getStringField(tierBlock.value, 'start_time'));
        if (startTime) timingByTier.set(tNum, startTime);

        const directItems = getBlockField(tierBlock.value, 'items');
        for (const it of directItems) {
          if (!it.isBlock && it.key.toLowerCase().startsWith('item_') && it.value !== '0') {
            tierBySlug.set(cleanItemSlug(it.key), tNum);
          }
        }
        const pools = getBlockField(tierBlock.value, 'item_pools');
        for (const pool of pools) {
          if (!pool.isBlock) continue;
          const pItems = getBlockField(pool.value, 'items');
          for (const it of pItems) {
            if (!it.isBlock && it.key.toLowerCase().startsWith('item_') && it.value !== '0') {
              tierBySlug.set(cleanItemSlug(it.key), tNum);
            }
          }
        }
      }

      if (tierBySlug.size > 0) {
        console.log(
          `[Valve Neutrals] Loaded ${tierBySlug.size} active neutral artifacts across ${timingByTier.size} tiers.`,
        );
        return { tierBySlug, timingByTier };
      }
    } catch (err) {
      console.warn(`[Valve Neutrals] Mirror failed (${url}): ${err.message}`);
    }
  }

  console.warn('[Valve Neutrals] Could not load neutral_items.txt; falling back to STRATZ constants.');
  return { tierBySlug, timingByTier };
}

const OPENDOTA_EXPLORER_URL = 'https://api.opendota.com/api/explorer?sql=';

async function queryOpenDotaExplorer(sql) {
  const url = `${OPENDOTA_EXPLORER_URL}${encodeURIComponent(sql)}`;
  for (let attempt = 1; attempt <= 4; attempt += 1) {
    try {
      const res = await fetch(url, {
        headers: { 'User-Agent': 'StashDotaCompanion/1.0', Accept: 'application/json' },
      });
      if (res.status === 429 || res.status >= 500) {
        const waitMs = Math.min(12000, 1800 * attempt);
        await sleep(waitMs);
        continue;
      }
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      const json = await res.json();
      if (json?.err) {
        throw new Error(String(json.err));
      }
      return Array.isArray(json?.rows) ? json.rows : [];
    } catch (err) {
      if (attempt === 4) throw err;
      await sleep(1600 * attempt);
    }
  }
  return [];
}

/**
 * Fetches live per-hero Neutral Item craft/equip history from OpenDota's public
 * Explorer SQL endpoint across the latest 2 patches (chunked into fast indexed
 * match_id slices), strictly filtered to active Valve neutral_items.txt artifacts.
 *
 * Returns Map<heroId, { core: Map<slug, {cnt, wins}>, support: Map<slug, {cnt, wins}>, all: Map<slug, {cnt, wins}> }>
 */
export async function fetchOpenDotaNeutralStats(valveNeutrals) {
  const byHero = new Map();
  if (!valveNeutrals?.tierBySlug || valveNeutrals.tierBySlug.size === 0) {
    return byHero;
  }

  try {
    const patches = await queryOpenDotaExplorer(
      'SELECT patch, count(*)::int AS cnt, min(match_id)::bigint AS min_id, max(match_id)::bigint AS max_id FROM match_patch GROUP BY patch ORDER BY max(match_id) DESC LIMIT 2',
    );
    if (!patches.length) return byHero;

    const minId = Math.min(...patches.map((p) => Number(p.min_id)).filter(Number.isFinite));
    const maxId = Math.max(...patches.map((p) => Number(p.max_id)).filter(Number.isFinite));
    if (!Number.isFinite(minId) || !Number.isFinite(maxId) || maxId <= minId) {
      return byHero;
    }

    const chunks = 5;
    const step = Math.ceil((maxId - minId + 1) / chunks);
    let okChunks = 0;

    for (let i = 0; i < chunks; i += 1) {
      if (i > 0) await sleep(1250);
      const lo = minId + i * step;
      const hi = i === chunks - 1 ? maxId + 1 : minId + (i + 1) * step;
      try {
        const rows = await queryOpenDotaExplorer(`
          SELECT
            pm.hero_id,
            (COALESCE(pm.gold_per_min, 0) >= 430)::int AS is_core,
            elem->>'item_neutral' AS item_slug,
            count(*)::int AS cnt,
            sum(CASE WHEN (pm.player_slot < 128) = m.radiant_win THEN 1 ELSE 0 END)::int AS wins
          FROM player_matches pm
          JOIN matches m ON m.match_id = pm.match_id
          CROSS JOIN LATERAL unnest(pm.neutral_item_history) AS elem
          WHERE pm.match_id >= ${lo} AND pm.match_id < ${hi}
            AND pm.neutral_item_history IS NOT NULL
          GROUP BY pm.hero_id, (COALESCE(pm.gold_per_min, 0) >= 430)::int, elem->>'item_neutral'
        `);
        okChunks += 1;

        for (const r of rows) {
          const heroId = Number(r?.hero_id ?? 0);
          const slug = cleanItemSlug(r?.item_slug);
          const cnt = Number(r?.cnt ?? 0);
          const wins = Number(r?.wins ?? 0);
          if (!heroId || !slug || cnt <= 0 || !valveNeutrals.tierBySlug.has(slug)) continue;

          let heroRec = byHero.get(heroId);
          if (!heroRec) {
            heroRec = { core: new Map(), support: new Map(), all: new Map() };
            byHero.set(heroId, heroRec);
          }

          const addTo = (map) => {
            const prev = map.get(slug) ?? { cnt: 0, wins: 0 };
            prev.cnt += cnt;
            prev.wins += wins;
            map.set(slug, prev);
          };

          addTo(heroRec.all);
          addTo(Number(r.is_core) === 1 ? heroRec.core : heroRec.support);
        }
      } catch (chunkErr) {
        console.warn(`[OpenDota Neutrals] Chunk ${i + 1}/${chunks} skipped: ${chunkErr.message}`);
      }
    }

    const patchNames = patches.map((p) => p.patch).join(' + ');
    console.log(
      `[OpenDota Neutrals] Loaded active neutral stats for ${byHero.size} heroes (${okChunks}/${chunks} slices, patches ${patchNames}).`,
    );
  } catch (err) {
    console.warn(`[OpenDota Neutrals] Skipping OpenDota neutral stats (${err.message}).`);
  }

  return byHero;
}
