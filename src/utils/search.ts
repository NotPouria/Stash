import type { HeroBuild, PrimaryAttribute } from '../types/builds';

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

export function scoreHeroMatch(hero: HeroBuild, rawQuery: string): number {
  const q = rawQuery.trim().toLowerCase();
  if (!q) return 1;

  const qCompact = q.replace(/[\s_-]+/g, '');
  const nameLower = hero.name.toLowerCase();
  const shortLower = hero.shortName.toLowerCase().replace(/_/g, ' ');
  const nameInitials = initialsOf(hero.name);

  let best = 0;

  for (const alias of hero.aliases) {
    const a = alias.toLowerCase();
    const aCompact = a.replace(/[\s_-]+/g, '');
    if (a === q || aCompact === qCompact) {
      best = Math.max(best, 1000);
    } else if (a.startsWith(q) || aCompact.startsWith(qCompact)) {
      best = Math.max(best, 720);
    } else if (a.includes(q)) {
      best = Math.max(best, 520);
    }
  }

  if (nameLower === q) {
    best = Math.max(best, 1000);
  } else if (nameLower.startsWith(q)) {
    best = Math.max(best, 680);
  }

  if (nameInitials === qCompact) {
    best = Math.max(best, 880);
  } else if (nameInitials.startsWith(qCompact)) {
    best = Math.max(best, 610);
  }

  const words = nameLower.split(/[\s-]+/);
  if (words.some((w) => w.startsWith(q))) {
    best = Math.max(best, 560);
  }
  if (nameLower.includes(q) || shortLower.includes(q)) {
    best = Math.max(best, 460);
  }

  if (best === 0 && qCompact.length >= 2) {
    best = Math.max(
      subsequenceScore(qCompact, nameLower.replace(/[^a-z0-9]/g, '')),
      ...hero.aliases.map((a) => subsequenceScore(qCompact, a.replace(/[^a-z0-9]/g, ''))),
    );
  }

  return best;
}

export function filterAndSortHeroes(
  heroes: HeroBuild[],
  query: string,
  attrFilter: PrimaryAttribute | 'all_filter',
): HeroBuild[] {
  const attrFiltered =
    attrFilter === 'all_filter'
      ? heroes
      : heroes.filter((h) => h.primaryAttr === attrFilter);

  const trimmed = query.trim();
  if (!trimmed) {
    return [...attrFiltered].sort((a, b) => a.name.localeCompare(b.name));
  }

  return attrFiltered
    .map((hero) => ({ hero, score: scoreHeroMatch(hero, trimmed) }))
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score || a.hero.name.localeCompare(b.hero.name))
    .map((entry) => entry.hero);
}
