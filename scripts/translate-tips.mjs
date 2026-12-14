#!/usr/bin/env node
/**
 * Stash Dota 2 Incremental Persian Guide Tips Translator
 *
 * Reads public/data/builds.json, collects all unique Torte de Lini & ImmortalFaith
 * item/ability tips, reuses existing Persian translations from scripts/tips-fa-seed/*.json,
 * public/data/tips-fa.json, and optional --live-cache from GitHub Pages, and translates
 * ONLY new or edited tips.
 *
 * Translation backends (in priority order):
 *   1. Gemini API (when GEMINI_API_KEY env var is configured — best Dota 2 Persian quality)
 *   2. Free Google Translate fallback with Dota hero/item/ability name protection
 *   3. Safe preserve-existing fallback (never fails deployment)
 *
 * Usage:
 *   GEMINI_API_KEY=... node scripts/translate-tips.mjs
 *   node scripts/translate-tips.mjs --live-cache /tmp/live-tips-fa.json
 */

import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const DEFAULT_BUILDS = path.resolve(process.cwd(), 'public', 'data', 'builds.json');
const DEFAULT_SEED_DIR = path.resolve(process.cwd(), 'scripts', 'tips-fa-seed');
const DEFAULT_OUT = path.resolve(process.cwd(), 'public', 'data', 'tips-fa.json');
const REMOTE_SEED_BASE =
  'https://raw.githubusercontent.com/NotPouria/Stash/persian-i18n/scripts/tips-fa-seed';
const REMOTE_SEED_COUNT = 24;
const GEMINI_MODELS = ['gemini-2.5-flash', 'gemini-2.5-flash-lite', 'gemini-2.0-flash'];
const GEMINI_BATCH_SIZE = 35;

const SYSTEM_PROMPT = `You are an expert Dota 2 player and native Iranian Persian (فارسی) translator.
Translate the given Dota 2 item and ability guide tips into crisp, natural, modern Iranian Dota 2 Persian.

Strict rules:
1. Keep ALL Dota 2 Hero names, Item names, and Ability names in their original English (e.g., BKB, Black King Bar, Manta Style, Diffusal Blade, Blink Dagger, Aghanim's Scepter, Aghanim's Shard, Roshan, Tormentor, Force Staff, Smoke Screen, Chronosphere). NEVER translate them literally.
2. Keep universal Dota gameplay terms natural for Iranian players — use common English or familiar Persian-gamer phrasing (e.g., استان، سایلنس، دیسپل، فارم، پوش، گنک، تیم‌فایت، لین، کول‌داون، مانا، آرمور، هیل، رژن، اسلو، روت، هکس، بریک، پوش دادن، کایت کردن، های‌گراند، بای‌برک).
3. Keep each translation concise, accurate, smooth, and natural — never robotic, never overly formal, never add advice not present in the original text.
4. Preserve every exact "id" from the input 1-for-1. Return JSON: { "translations": [ { "id": "...", "fa": "..." } ] }.`;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export function normalizeTipKey(text) {
  return String(text ?? '').replace(/\s+/g, ' ').trim();
}

export function hashTip(text) {
  const s = normalizeTipKey(text);
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < s.length; i += 1) {
    const c = s.charCodeAt(i);
    h1 ^= c;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= c + i;
    h2 = Math.imul(h2, 0x85ebca6b);
  }
  return (h1 >>> 0).toString(16).padStart(8, '0') + (h2 >>> 0).toString(16).padStart(8, '0');
}

function parseArgs(argv) {
  const args = {
    builds: DEFAULT_BUILDS,
    out: DEFAULT_OUT,
    liveCache: null,
    dryRun: false,
  };
  for (let i = 0; i < argv.length; i += 1) {
    const tok = argv[i];
    if (tok === '--builds' && argv[i + 1]) args.builds = path.resolve(process.cwd(), argv[++i]);
    else if (tok === '--out' && argv[i + 1]) args.out = path.resolve(process.cwd(), argv[++i]);
    else if (tok === '--live-cache' && argv[i + 1]) args.liveCache = path.resolve(process.cwd(), argv[++i]);
    else if (tok === '--dry-run') args.dryRun = true;
  }
  return args;
}

function readJsonMapSafe(filePath) {
  if (!filePath || !fs.existsSync(filePath)) return {};
  try {
    const raw = JSON.parse(fs.readFileSync(filePath, 'utf8'));
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
    const out = {};
    for (const [k, v] of Object.entries(raw)) {
      if (typeof k === 'string' && typeof v === 'string' && v.trim().length > 0) {
        out[k] = v.trim();
      }
    }
    return out;
  } catch {
    return {};
  }
}

function readSeedDirectory(seedDir) {
  const merged = {};
  if (!seedDir || !fs.existsSync(seedDir)) return merged;
  const files = fs
    .readdirSync(seedDir)
    .filter((f) => f.endsWith('.json'))
    .sort();
  for (const file of files) {
    Object.assign(merged, readJsonMapSafe(path.join(seedDir, file)));
  }
  return merged;
}

async function fetchRemoteSeedShards() {
  const merged = {};
  const urls = Array.from(
    { length: REMOTE_SEED_COUNT },
    (_, i) => `${REMOTE_SEED_BASE}/part-${String(i + 1).padStart(2, '0')}.json`,
  );
  const parts = await Promise.all(
    urls.map(async (url) => {
      try {
        const res = await fetch(url, {
          headers: { 'User-Agent': 'StashDotaCompanion/1.0' },
          signal: AbortSignal.timeout(15_000),
        });
        if (!res.ok) return {};
        const parsed = await res.json();
        return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
      } catch {
        return {};
      }
    }),
  );
  for (const part of parts) {
    for (const [k, v] of Object.entries(part)) {
      if (typeof k === 'string' && typeof v === 'string' && v.trim().length > 0) {
        merged[k] = v.trim();
      }
    }
  }
  return merged;
}

function writeAtomicJson(outPath, obj) {
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  const tmp = `${outPath}.tmp`;
  const serialized = JSON.stringify(obj);
  JSON.parse(serialized);
  fs.writeFileSync(tmp, serialized, 'utf8');
  fs.renameSync(tmp, outPath);
}

function collectActiveTipsAndGlossary(dataset) {
  const activeTips = new Map();
  const glossary = new Set([
    'BKB',
    'Black King Bar',
    'Aghanim\'s Scepter',
    'Aghanim\'s Shard',
    'Roshan',
    'Tormentor',
    'Aegis',
    'Smoke of Deceit',
    'Dust of Appearance',
    'Observer Ward',
    'Sentry Ward',
    'Gem of True Sight',
    'Town Portal Scroll',
    'Refresher Orb',
    'Blink Dagger',
    'Force Staff',
    'Glimmer Cape',
    'Manta Style',
    'Diffusal Blade',
    'Battle Fury',
    'Hand of Midas',
    'Shadow Blade',
    'Silver Edge',
    'Linken\'s Sphere',
    'Lotus Orb',
    'Aeon Disk',
    'Scythe of Vyse',
    'Shiva\'s Guard',
    'Assault Cuirass',
    'Heart of Tarrasque',
    'Satanic',
    'Daedalus',
    'Butterfly',
    'Eye of Skadi',
    'Monkey King Bar',
    'Pipe of Insight',
    'Crimson Guard',
    'Guardian Greaves',
    'Spirit Vessel',
    'Solar Crest',
    'Eul\'s Scepter of Divinity',
    'Wind Waker',
    'Octarine Core',
    'Aether Lens',
    'Kaya and Sange',
    'Sange and Yasha',
    'Hurricane Pike',
    'Dragon Lance',
    'Desolator',
    'Orchid Malevolence',
    'Bloodthorn',
    'Nullifier',
    'Abyssal Blade',
    'Skull Basher',
    'Radiance',
    'Maelstrom',
    'Mjollnir',
    'Gleipnir',
    'Power Treads',
    'Phase Boots',
    'Arcane Boots',
    'Tranquil Boots',
    'Boots of Travel',
    'Magic Wand',
    'Soul Ring',
    'Urn of Shadows',
    'Bottle',
    'Armlet of Mordiggian',
    'Mask of Madness',
    'Echo Sabre',
    'Harpoon',
    'Witch Blade',
    'Parasma',
    'Khanda',
    'Phylactery',
    'Mage Slayer',
    'Eternal Shroud',
    'Blade Mail',
    'Heaven\'s Halberd',
    'Bloodstone',
    'Ethereal Blade',
    'Dagon',
    'Meteor Hammer',
    'Vladmir\'s Offering',
    'Drum of Endurance',
    'Boots of Bearing',
    'Holy Locket',
    'Rod of Atos',
    'Veil of Discord',
    'Ghost Scepter',
    'Tango',
    'Healing Salve',
    'Clarity',
    'Enchanted Mango',
    'Faerie Fire',
    'Blood Grenade',
    'Quelling Blade',
    'Infused Raindrops',
  ]);

  for (const hero of dataset?.heroes ?? []) {
    if (hero?.name && hero.name.length >= 4) glossary.add(hero.name);
    for (const ab of hero?.abilities ?? []) {
      if (ab?.name && ab.name.length >= 5) glossary.add(ab.name);
    }
    for (const pos of Object.values(hero?.positions ?? {})) {
      for (const bp of pos?.buildPaths ?? []) {
        for (const list of Object.values(bp?.items ?? {})) {
          for (const item of list ?? []) {
            if (item?.name && item.name.length >= 5) glossary.add(item.name);
            if (!item?.tip) continue;
            const norm = normalizeTipKey(item.tip);
            if (norm) activeTips.set(hashTip(norm), norm);
          }
        }
        for (const tip of Object.values(bp?.abilityTips ?? {})) {
          if (!tip) continue;
          const norm = normalizeTipKey(tip);
          if (norm) activeTips.set(hashTip(norm), norm);
        }
      }
    }
  }

  return {
    activeTips,
    glossaryTerms: [...glossary].sort((a, b) => b.length - a.length),
  };
}

function sanitizeErrorMsg(err) {
  return String(err?.message ?? err ?? 'Unknown error').replace(/key=[^&\s]+/gi, 'key=***');
}

async function callGeminiBatch(batch, apiKey) {
  const payload = JSON.stringify(batch);
  const body = {
    systemInstruction: {
      parts: [{ text: SYSTEM_PROMPT }],
    },
    contents: [
      {
        role: 'user',
        parts: [
          {
            text: `Translate these ${batch.length} Dota 2 guide tips into natural Iranian Persian and return strict JSON:\n${payload}`,
          },
        ],
      },
    ],
    generationConfig: {
      temperature: 0.2,
      responseMimeType: 'application/json',
      responseSchema: {
        type: 'OBJECT',
        properties: {
          translations: {
            type: 'ARRAY',
            items: {
              type: 'OBJECT',
              properties: {
                id: { type: 'STRING' },
                fa: { type: 'STRING' },
              },
              required: ['id', 'fa'],
            },
          },
        },
        required: ['translations'],
      },
    },
  };

  let lastErr = null;
  for (const model of GEMINI_MODELS) {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`;
    for (let attempt = 1; attempt <= 3; attempt += 1) {
      try {
        const res = await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
          signal: AbortSignal.timeout(45_000),
        });

        if (res.status === 404) {
          lastErr = new Error(`Model ${model} unavailable (404)`);
          break;
        }
        if (res.status === 429 || res.status >= 500) {
          lastErr = new Error(`Gemini ${model} HTTP ${res.status}`);
          if (attempt < 3) {
            await sleep(3000 * attempt);
            continue;
          }
          break;
        }
        if (!res.ok) {
          const errText = (await res.text()).slice(0, 220);
          throw new Error(`Gemini ${model} HTTP ${res.status}: ${errText}`);
        }

        const json = await res.json();
        const rawText = json?.candidates?.[0]?.content?.parts?.[0]?.text ?? '';
        const cleaned = rawText
          .trim()
          .replace(/^```json\s*/i, '')
          .replace(/^```\s*/i, '')
          .replace(/\s*```$/, '');
        const parsed = JSON.parse(cleaned);
        const list = Array.isArray(parsed?.translations)
          ? parsed.translations
          : Array.isArray(parsed)
            ? parsed
            : [];
        const out = new Map();
        for (const item of list) {
          const id = String(item?.id ?? '').trim();
          const fa = String(item?.fa ?? '').trim();
          if (id && fa) out.set(id, fa);
        }
        if (out.size > 0) {
          return { map: out, model };
        }
        lastErr = new Error(`Gemini ${model} returned empty translations`);
      } catch (err) {
        lastErr = new Error(sanitizeErrorMsg(err));
        if (attempt < 3) await sleep(2500 * attempt);
      }
    }
  }

  throw lastErr ?? new Error('All Gemini models failed.');
}

function protectGlossary(text, glossaryTerms) {
  let out = text;
  const tokens = [];
  for (const term of glossaryTerms) {
    if (!out.toLowerCase().includes(term.toLowerCase())) continue;
    const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const re = new RegExp(`\\b${escaped}\\b`, 'gi');
    out = out.replace(re, (match) => {
      const idx = tokens.length;
      tokens.push(match);
      return `XDOTATERM${idx}X`;
    });
  }
  return { protectedText: out, tokens };
}

function restoreGlossary(text, tokens) {
  let out = text;
  for (let i = 0; i < tokens.length; i += 1) {
    out = out.replace(new RegExp(`XDOTATERM\\s*${i}\\s*X`, 'gi'), tokens[i]);
  }
  return out.replace(/\s+/g, ' ').trim();
}

async function translateViaGoogleFallback(missing, glossaryTerms) {
  const result = new Map();
  // Cap fallback count per run to keep daily Actions fast even without Gemini key
  const maxItems = Math.min(missing.length, 150);
  for (let i = 0; i < maxItems; i += 1) {
    const { id, text } = missing[i];
    const { protectedText, tokens } = protectGlossary(text, glossaryTerms);
    try {
      const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=fa&dt=t&q=${encodeURIComponent(protectedText)}`;
      const res = await fetch(url, {
        headers: { 'User-Agent': 'StashDotaCompanion/1.0' },
        signal: AbortSignal.timeout(12_000),
      });
      if (!res.ok) break;
      const data = await res.json();
      const translated = Array.isArray(data?.[0])
        ? data[0].map((seg) => (Array.isArray(seg) ? seg[0] : '')).join('')
        : '';
      const restored = restoreGlossary(translated, tokens);
      if (restored) result.set(id, restored);
    } catch {
      break;
    }
    if (i < maxItems - 1) await sleep(220);
  }
  return result;
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  if (!fs.existsSync(args.builds)) {
    throw new Error(`Builds file not found: ${args.builds}`);
  }

  const dataset = JSON.parse(fs.readFileSync(args.builds, 'utf8'));
  const { activeTips, glossaryTerms } = collectActiveTipsAndGlossary(dataset);

  // Merge local seed shards + existing repo tips-fa.json + previous live GitHub Pages cache
  const seedCache = readSeedDirectory(DEFAULT_SEED_DIR);
  const repoCache = readJsonMapSafe(args.out);
  const liveCache = readJsonMapSafe(args.liveCache);
  let mergedCache = { ...seedCache, ...repoCache, ...liveCache };

  // If running in CI without local seed shards or live cache yet, pull the pre-translated 3,654-tip seed dictionary
  if (Object.keys(mergedCache).length < 1500) {
    console.log('[Tips FA] Fetching pre-translated Persian seed dictionary...');
    const remoteSeed = await fetchRemoteSeedShards();
    console.log(`[Tips FA] Loaded ${Object.keys(remoteSeed).length} pre-translated seed tips.`);
    mergedCache = { ...remoteSeed, ...mergedCache };
  }

  const missing = [];
  for (const [id, text] of activeTips.entries()) {
    if (!mergedCache[id]) {
      missing.push({ id, text });
    }
  }

  console.log(
    `[Tips FA] Active unique tips: ${activeTips.size} | Cached: ${activeTips.size - missing.length} | Missing: ${missing.length}`,
  );

  if (missing.length > 0 && !args.dryRun) {
    const geminiKey = (process.env.GEMINI_API_KEY || '').trim();
    let translatedCount = 0;

    if (geminiKey) {
      console.log(`[Tips FA] GEMINI_API_KEY detected; translating ${missing.length} new/changed tips with Gemini...`);
      for (let i = 0; i < missing.length; i += GEMINI_BATCH_SIZE) {
        const batch = missing.slice(i, i + GEMINI_BATCH_SIZE);
        try {
          const { map, model } = await callGeminiBatch(batch, geminiKey);
          for (const [id, fa] of map.entries()) {
            mergedCache[id] = fa;
            translatedCount += 1;
          }
          console.log(
            `[Tips FA] Gemini (${model}) batch ${Math.floor(i / GEMINI_BATCH_SIZE) + 1}: +${map.size}/${batch.length} tips`,
          );
          if (i + GEMINI_BATCH_SIZE < missing.length) await sleep(1200);
        } catch (err) {
          console.warn(`[Tips FA] Gemini batch failed (${sanitizeErrorMsg(err)}); continuing safely.`);
          break;
        }
      }
    } else {
      console.log('[Tips FA] GEMINI_API_KEY not set; using free fallback translator for new tips...');
      const fbMap = await translateViaGoogleFallback(missing, glossaryTerms);
      for (const [id, fa] of fbMap.entries()) {
        mergedCache[id] = fa;
        translatedCount += 1;
      }
      console.log(`[Tips FA] Free fallback translated +${fbMap.size}/${missing.length} tips.`);
    }

    // If Gemini failed partially and left untranslated items, top up with free fallback
    const stillMissing = missing.filter((m) => !mergedCache[m.id]);
    if (geminiKey && stillMissing.length > 0 && stillMissing.length <= 80) {
      const fbMap = await translateViaGoogleFallback(stillMissing, glossaryTerms);
      for (const [id, fa] of fbMap.entries()) {
        mergedCache[id] = fa;
        translatedCount += 1;
      }
    }

    console.log(`[Tips FA] Newly translated this run: ${translatedCount}`);
  }

  // Prune obsolete hashes only on full live STRATZ datasets; preserve full cache on mock/partial datasets
  const shouldPrune = dataset?.source === 'stratz' && activeTips.size >= 1500;
  const finalOut = {};
  if (shouldPrune) {
    for (const id of [...activeTips.keys()].sort()) {
      if (mergedCache[id]) {
        finalOut[id] = mergedCache[id];
      }
    }
  } else {
    for (const id of Object.keys(mergedCache).sort()) {
      finalOut[id] = mergedCache[id];
    }
  }

  if (!args.dryRun) {
    writeAtomicJson(args.out, finalOut);
    console.log(
      `[Tips FA] Wrote ${Object.keys(finalOut).length} Persian tips (${activeTips.size} active) to ${args.out}`,
    );
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  main().catch((err) => {
    console.warn(`[Tips FA] Non-fatal error: ${sanitizeErrorMsg(err)}`);
    process.exit(0);
  });
}
