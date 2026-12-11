import type { HeroBuild, PositionId, RankBracketKey } from '../types/builds';

export type TierRank = 'S' | 'A' | 'B' | 'C' | 'D';

export type TierSortMode = 'meta' | 'winRate' | 'pickRate';

export const TIER_ORDER: TierRank[] = ['S', 'A', 'B', 'C', 'D'];

export const RANK_BRACKET_ORDER: RankBracketKey[] = ['low', 'mid', 'high'];

export const RANK_BRACKET_META: Record<
  RankBracketKey,
  { shortLabel: string; label: string }
> = {
  low: { shortLabel: 'Herald–Archon', label: 'Herald – Archon' },
  mid: { shortLabel: 'Legend–Ancient', label: 'Legend – Ancient' },
  high: { shortLabel: 'Divine–Immortal', label: 'Divine – Immortal' },
};

export const TIER_META: Record<
  TierRank,
  {
    label: string;
    subtitle: string;
    badgeClass: string;
    headerBgClass: string;
    borderAccentClass: string;
    pillActiveClass: string;
  }
> = {
  S: {
    label: 'S',
    subtitle: 'Meta Kings',
    badgeClass: 'bg-[#E5B552] text-[#050608] border-[#F6D588]',
    headerBgClass: 'bg-[#E5B552]/12 border-[#E5B552]/35',
    borderAccentClass: 'border-[#E5B552]/30',
    pillActiveClass: 'bg-[#E5B552]/20 border-[#E5B552]/70 text-[#F6D588]',
  },
  A: {
    label: 'A',
    subtitle: 'Strong Picks',
    badgeClass: 'bg-[#3FD67F] text-[#050608] border-[#6EE7A2]',
    headerBgClass: 'bg-[#3FD67F]/10 border-[#3FD67F]/30',
    borderAccentClass: 'border-[#3FD67F]/25',
    pillActiveClass: 'bg-[#3FD67F]/20 border-[#3FD67F]/65 text-[#6EE7A2]',
  },
  B: {
    label: 'B',
    subtitle: 'Solid & Reliable',
    badgeClass: 'bg-[#4B9BFF] text-[#050608] border-[#7DB8FF]',
    headerBgClass: 'bg-[#4B9BFF]/10 border-[#4B9BFF]/30',
    borderAccentClass: 'border-[#4B9BFF]/25',
    pillActiveClass: 'bg-[#4B9BFF]/20 border-[#4B9BFF]/65 text-[#7DB8FF]',
  },
  C: {
    label: 'C',
    subtitle: 'Situational',
    badgeClass: 'bg-[#A78BFA] text-[#050608] border-[#C4B5FD]',
    headerBgClass: 'bg-[#A78BFA]/10 border-[#A78BFA]/30',
    borderAccentClass: 'border-[#A78BFA]/20',
    pillActiveClass: 'bg-[#A78BFA]/20 border-[#A78BFA]/65 text-[#C4B5FD]',
  },
  D: {
    label: 'D',
    subtitle: 'Out of Meta',
    badgeClass: 'bg-[#F06454] text-[#050608] border-[#F89488]',
    headerBgClass: 'bg-[#F06454]/10 border-[#F06454]/30',
    borderAccentClass: 'border-[#F06454]/20',
    pillActiveClass: 'bg-[#F06454]/20 border-[#F06454]/65 text-[#FCA5A5]',
  },
};

export interface TierHeroEntry {
  hero: HeroBuild;
  position: PositionId;
  tier: TierRank;
  rank: number;
  winRate: number;
  rolePickRate: number;
  matchCount: number;
  metaScore: number;
}

export interface RoleTierList {
  position: PositionId;
  bracket: RankBracketKey;
  totalMatches: number;
  entries: TierHeroEntry[];
  byTier: Record<TierRank, TierHeroEntry[]>;
}

const POSITIONS: PositionId[] = [1, 2, 3, 4, 5];

function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

export function hasMultiRankData(heroes: HeroBuild[]): boolean {
  for (const hero of heroes) {
    for (const pos of Object.values(hero.positions)) {
      if (pos?.rankStats?.low || pos?.rankStats?.mid || pos?.rankStats?.high) {
        return true;
      }
    }
  }
  return false;
}

export function computeRoleTierList(
  heroes: HeroBuild[],
  position: PositionId,
  bracket: RankBracketKey = 'high',
): RoleTierList {
  const raw: Array<{
    hero: HeroBuild;
    matchCount: number;
    winRate: number;
  }> = [];

  for (const hero of heroes) {
    const pos = hero.positions[position];
    if (!pos) continue;

    const rStat = pos.rankStats?.[bracket];
    if (rStat) {
      const eligibleInBracket =
        hero.defaultPosition === position ||
        (rStat.matchCount >= 100 && rStat.pickRate >= 5);
      if (!eligibleInBracket || rStat.matchCount <= 0) continue;
      raw.push({
        hero,
        matchCount: rStat.matchCount,
        winRate: rStat.winRate,
      });
    } else {
      if (!pos.sufficientData || pos.matchCount <= 0) continue;
      raw.push({
        hero,
        matchCount: pos.matchCount,
        winRate: pos.winRate,
      });
    }
  }

  const totalMatches = raw.reduce((sum, item) => sum + item.matchCount, 0);
  const isFullDataset = heroes.length > 30 && totalMatches > 30_000;
  const minShare = isFullDataset ? 0.0025 : 0;

  const eligible = raw.filter(
    (item) => totalMatches > 0 && item.matchCount / totalMatches >= minShare,
  );

  // Bayesian shrinkage toward 50% WR prevents tiny cheese picks from outranking proven meta staples
  const priorMatches = Math.max(400, totalMatches * 0.008);

  const scored = eligible
    .map((item) => {
      const wins = item.matchCount * (item.winRate / 100);
      const shrunkWr =
        ((wins + priorMatches * 0.5) / (item.matchCount + priorMatches)) * 100;
      const roleSharePct =
        totalMatches > 0 ? (item.matchCount / totalMatches) * 100 : 0;
      const popBonus =
        item.winRate >= 49.5
          ? Math.min(3.5, Math.log1p(roleSharePct) * 1.4)
          : 0;
      const metaScore = round1((shrunkWr - 50) * 10 + popBonus);

      return {
        hero: item.hero,
        matchCount: item.matchCount,
        winRate: item.winRate,
        rolePickRate: round1(roleSharePct),
        metaScore,
      };
    })
    .sort((a, b) => b.metaScore - a.metaScore || b.winRate - a.winRate);

  const byTier: Record<TierRank, TierHeroEntry[]> = {
    S: [],
    A: [],
    B: [],
    C: [],
    D: [],
  };

  const count = scored.length;
  const entries: TierHeroEntry[] = scored.map((item, idx) => {
    const pct = count > 0 ? idx / count : 1;
    let tier: TierRank = 'D';

    if (count <= 10) {
      if (idx < Math.max(1, Math.ceil(count * 0.25)) && item.winRate >= 51.0) {
        tier = 'S';
      } else if (pct < 0.6 && item.winRate >= 50.0) {
        tier = 'A';
      } else if (item.winRate >= 49.0) {
        tier = 'B';
      } else {
        tier = 'C';
      }
    } else {
      if (pct < 0.14 && item.winRate >= 51.5) tier = 'S';
      else if (pct < 0.36 && item.winRate >= 50.0) tier = 'A';
      else if (pct < 0.66 && item.winRate >= 48.0) tier = 'B';
      else if (pct < 0.86 && item.winRate >= 46.0) tier = 'C';
      else tier = 'D';
    }

    const entry: TierHeroEntry = {
      hero: item.hero,
      position,
      tier,
      rank: idx + 1,
      winRate: item.winRate,
      rolePickRate: item.rolePickRate,
      matchCount: item.matchCount,
      metaScore: item.metaScore,
    };
    byTier[tier].push(entry);
    return entry;
  });

  return {
    position,
    bracket,
    totalMatches,
    entries,
    byTier,
  };
}

export function computeAllRoleTierLists(
  heroes: HeroBuild[],
  bracket: RankBracketKey = 'high',
): Record<PositionId, RoleTierList> {
  const result = {} as Record<PositionId, RoleTierList>;
  for (const pos of POSITIONS) {
    result[pos] = computeRoleTierList(heroes, pos, bracket);
  }
  return result;
}

export function findHeroRoleTier(
  tierLists: Record<PositionId, RoleTierList> | null,
  heroId: number,
  position: PositionId,
): TierHeroEntry | null {
  if (!tierLists) return null;
  const list = tierLists[position];
  if (!list) return null;
  return list.entries.find((e) => e.hero.id === heroId) ?? null;
}
