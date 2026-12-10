import type { HeroBuild, PrimaryAttribute } from '../types/builds';

export interface IndexedHero {
  hero: HeroBuild;
  nameLower: string;
  nameCompact: string;
  shortLower: string;
  initials: string;
  words: string[];
  aliases: Array<{ raw: string; compact: string }>;
}

function subsequenceScore(query: string, target: string): number {
  if (!query || !target) return 0;
  let qi = 0;
  let gaps = 0;
  let firstMatch = -1;

  for (let ti = 0; ti < target.length && qi < query.length; ti += 1) {
    if (target[ti] === query[qi]) {
      if (firstMatch === -1) firstMatch = ti;
      qi += 1;
    } else if (firstMatch !== -1) {
      gaps += 1;
    }
  }

  if (qi < query.length) return 0;
  return Math.max(150, 340 - gaps * 12 - firstMatch * 6);
}

function initialsOf(text: string): string {
  return text
    .toLowerCase()
    .split(/[\s_-]+/)
    .filter(Boolean)
    .map((part) => part[0])
    .join('');
}

export function buildHeroSearchIndex(heroes: HeroBuild[]): IndexedHero[] {
  return [...heroes]
    .sort((a, b) => a.name.localeCompare(b.name))
    .map((hero) => {
      const nameLower = hero.name.toLowerCase();
      return {
        hero,
        nameLower,
        nameCompact: nameLower.replace(/[^a-z0-9]/g, ''),
        shortLower: hero.shortName.toLowerCase().replace(/_/g, ' '),
        initials: initialsOf(hero.name),
        words: nameLower.split(/[\s-]+/),
        aliases: hero.aliases.map((a) => {
          const raw = a.toLowerCase();
          return { raw, compact: raw.replace(/[^a-z0-9]/g, '') };
        }),
      };
    });
}

function scoreIndexedHero(entry: IndexedHero, q: string, qCompact: string): number {
  let best = 0;

  for (let i = 0; i < entry.aliases.length; i += 1) {
    const { raw, compact } = entry.aliases[i];
    if (raw === q || compact === qCompact) {
      best = 1000;
      break;
    }
    if (raw.startsWith(q) || compact.startsWith(qCompact)) {
      if (720 > best) best = 720;
    } else if (raw.includes(q)) {
      if (520 > best) best = 520;
    }
  }

  if (best < 1000) {
    if (entry.nameLower === q) best = 1000;
    else if (entry.nameLower.startsWith(q) && 680 > best) best = 680;
  }

  if (best < 880) {
    if (entry.initials === qCompact) best = 880;
    else if (entry.initials.startsWith(qCompact) && 610 > best) best = 610;
  }

  if (best < 560 && entry.words.some((w) => w.startsWith(q))) {
    best = 560;
  }
  if (best < 460 && (entry.nameLower.includes(q) || entry.shortLower.includes(q))) {
    best = 460;
  }

  if (best === 0 && qCompact.length >= 2) {
    best = subsequenceScore(qCompact, entry.nameCompact);
    for (let i = 0; i < entry.aliases.length; i += 1) {
      const s = subsequenceScore(qCompact, entry.aliases[i].compact);
      if (s > best) best = s;
    }
  }

  return best;
}

export function filterIndexedHeroes(
  index: IndexedHero[],
  query: string,
  attrFilter: PrimaryAttribute | 'all_filter',
): HeroBuild[] {
  const trimmed = query.trim().toLowerCase();
  if (!trimmed) {
    if (attrFilter === 'all_filter') {
      return index.map((e) => e.hero);
    }
    return index.filter((e) => e.hero.primaryAttr === attrFilter).map((e) => e.hero);
  }

  const qCompact = trimmed.replace(/[^a-z0-9]/g, '');
  const scored: Array<{ hero: HeroBuild; score: number }> = [];

  for (let i = 0; i < index.length; i += 1) {
    const entry = index[i];
    if (attrFilter !== 'all_filter' && entry.hero.primaryAttr !== attrFilter) continue;
    const score = scoreIndexedHero(entry, trimmed, qCompact);
    if (score > 0) scored.push({ hero: entry.hero, score });
  }

  scored.sort((a, b) => b.score - a.score || a.hero.name.localeCompare(b.hero.name));
  return scored.map((s) => s.hero);
}
