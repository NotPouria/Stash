import type { HeroBuild, PositionId } from '../types/builds';
import type { OpenDotaPlayerHeroStat } from '../types/matches';
import {
  findHeroRoleTier,
  type RoleTierList,
  type TierRank,
} from './tierList';

export type CounterRoleFilter = PositionId | 'all';

export interface CounterEnemyBreakdown {
  enemy: HeroBuild;
  advantage: number;
}

export interface CounterAllyBreakdown {
  ally: HeroBuild;
  synergy: number;
}

export interface CounterRecommendation {
  hero: HeroBuild;
  role: PositionId;
  roleWinRate: number;
  netScore: number;
  matchedEnemies: CounterEnemyBreakdown[];
  matchedAllies: CounterAllyBreakdown[];
  tier: TierRank | null;
  personalStat: OpenDotaPlayerHeroStat | null;
}

export interface CounterPickerOptions {
  allyIds?: number[];
  myHeroStatsById?: Map<number, OpenDotaPlayerHeroStat> | null;
  onlyMyPool?: boolean;
}

export function computeCounterRecommendations(
  heroes: HeroBuild[],
  enemyIds: number[],
  roleFilter: CounterRoleFilter,
  roleTierLists: Record<PositionId, RoleTierList> | null,
  options?: CounterPickerOptions,
): CounterRecommendation[] {
  const allyIds = options?.allyIds ?? [];
  const myHeroStatsById = options?.myHeroStatsById ?? null;
  const onlyMyPool = Boolean(options?.onlyMyPool);

  if (heroes.length === 0 || (enemyIds.length === 0 && allyIds.length === 0)) {
    return [];
  }

  const heroById = new Map<number, HeroBuild>();
  for (const h of heroes) heroById.set(h.id, h);

  const selectedEnemies = enemyIds
    .map((id) => heroById.get(id))
    .filter((h): h is HeroBuild => Boolean(h));
  const selectedAllies = allyIds
    .map((id) => heroById.get(id))
    .filter((h): h is HeroBuild => Boolean(h));

  if (selectedEnemies.length === 0 && selectedAllies.length === 0) return [];

  const enemyIdSet = new Set(selectedEnemies.map((e) => e.id));
  const allyIdSet = new Set(selectedAllies.map((a) => a.id));
  const excludedIdSet = new Set<number>([...enemyIdSet, ...allyIdSet]);

  // Map: candidateHeroId -> Map<enemyHeroId, signedAdvantageForCandidate>
  const enemySignalMap = new Map<number, Map<number, number>>();
  // Map: candidateHeroId -> Map<allyHeroId, positiveSynergyForCandidate>
  const allySignalMap = new Map<number, Map<number, number>>();

  const recordEnemySignal = (candidateId: number, enemyId: number, adv: number) => {
    if (excludedIdSet.has(candidateId) || !heroById.has(candidateId)) return;
    let byEnemy = enemySignalMap.get(candidateId);
    if (!byEnemy) {
      byEnemy = new Map<number, number>();
      enemySignalMap.set(candidateId, byEnemy);
    }
    const existing = byEnemy.get(enemyId);
    if (existing === undefined || Math.abs(adv) > Math.abs(existing)) {
      byEnemy.set(enemyId, adv);
    }
  };

  const recordAllySignal = (candidateId: number, allyId: number, syn: number) => {
    if (excludedIdSet.has(candidateId) || !heroById.has(candidateId)) return;
    if (syn <= 0) return;
    let byAlly = allySignalMap.get(candidateId);
    if (!byAlly) {
      byAlly = new Map<number, number>();
      allySignalMap.set(candidateId, byAlly);
    }
    const existing = byAlly.get(allyId);
    if (existing === undefined || syn > existing) {
      byAlly.set(allyId, syn);
    }
  };

  // Enemy Direction 1: From each selected enemy's counter lists
  for (const enemy of selectedEnemies) {
    for (const entry of enemy.counters?.worstAgainst ?? []) {
      recordEnemySignal(entry.heroId, enemy.id, Math.abs(entry.advantage));
    }
    for (const entry of enemy.counters?.bestAgainst ?? []) {
      recordEnemySignal(entry.heroId, enemy.id, -Math.abs(entry.advantage));
    }
  }

  // Ally Direction 1: From each selected ally's bestWith list
  for (const ally of selectedAllies) {
    for (const entry of ally.counters?.bestWith ?? []) {
      recordAllySignal(entry.heroId, ally.id, Math.abs(entry.advantage));
    }
  }

  // Direction 2: From each candidate hero's own counter & synergy lists
  for (const candidate of heroes) {
    if (excludedIdSet.has(candidate.id)) continue;
    for (const entry of candidate.counters?.bestAgainst ?? []) {
      if (enemyIdSet.has(entry.heroId)) {
        recordEnemySignal(candidate.id, entry.heroId, Math.abs(entry.advantage));
      }
    }
    for (const entry of candidate.counters?.worstAgainst ?? []) {
      if (enemyIdSet.has(entry.heroId)) {
        recordEnemySignal(candidate.id, entry.heroId, -Math.abs(entry.advantage));
      }
    }
    for (const entry of candidate.counters?.bestWith ?? []) {
      if (allyIdSet.has(entry.heroId)) {
        recordAllySignal(candidate.id, entry.heroId, Math.abs(entry.advantage));
      }
    }
  }

  const candidateIds = new Set<number>([
    ...enemySignalMap.keys(),
    ...allySignalMap.keys(),
  ]);

  const recommendations: CounterRecommendation[] = [];

  for (const candidateId of candidateIds) {
    const hero = heroById.get(candidateId);
    if (!hero) continue;

    const personalStat = myHeroStatsById?.get(candidateId) ?? null;
    if (onlyMyPool && (!personalStat || personalStat.games <= 0)) {
      continue;
    }

    let role: PositionId;
    if (roleFilter === 'all') {
      role = hero.defaultPosition;
    } else {
      const posBuild = hero.positions[roleFilter];
      if (!posBuild?.sufficientData) continue;
      role = roleFilter;
    }

    const posBuild = hero.positions[role];
    const roleWinRate = posBuild?.winRate ?? 50;

    let sumEnemyAdv = 0;
    let sumAllySyn = 0;
    let positiveSignals = 0;
    const matchedEnemies: CounterEnemyBreakdown[] = [];
    const matchedAllies: CounterAllyBreakdown[] = [];

    const byEnemy = enemySignalMap.get(candidateId);
    if (byEnemy) {
      for (const enemy of selectedEnemies) {
        const adv = byEnemy.get(enemy.id);
        if (adv === undefined) continue;
        sumEnemyAdv += adv;
        if (adv > 0) positiveSignals += 1;
        matchedEnemies.push({ enemy, advantage: Math.round(adv * 10) / 10 });
      }
    }

    const byAlly = allySignalMap.get(candidateId);
    if (byAlly) {
      for (const ally of selectedAllies) {
        const syn = byAlly.get(ally.id);
        if (syn === undefined) continue;
        sumAllySyn += syn;
        if (syn > 0) positiveSignals += 1;
        matchedAllies.push({ ally, synergy: Math.round(syn * 10) / 10 });
      }
    }

    if (positiveSignals === 0) continue;

    matchedEnemies.sort((a, b) => b.advantage - a.advantage);
    matchedAllies.sort((a, b) => b.synergy - a.synergy);

    const multiMatchBonus = Math.max(0, positiveSignals - 1) * 1.1;
    const wrTieBreak = (roleWinRate - 50) * 0.15;
    const netScore =
      Math.round((sumEnemyAdv + sumAllySyn * 0.85 + multiMatchBonus + wrTieBreak) * 10) /
      10;

    if (netScore <= 0) continue;

    const tierEntry = findHeroRoleTier(roleTierLists, hero.id, role);

    recommendations.push({
      hero,
      role,
      roleWinRate,
      netScore,
      matchedEnemies,
      matchedAllies,
      tier: tierEntry?.tier ?? null,
      personalStat,
    });
  }

  recommendations.sort(
    (a, b) =>
      b.netScore - a.netScore ||
      (b.personalStat?.games ?? 0) - (a.personalStat?.games ?? 0) ||
      b.roleWinRate - a.roleWinRate,
  );
  return recommendations.slice(0, 20);
}
