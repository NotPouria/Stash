import type { HeroBuild, PositionId } from '../types/builds';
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

export interface CounterRecommendation {
  hero: HeroBuild;
  role: PositionId;
  roleWinRate: number;
  netScore: number;
  matchedEnemies: CounterEnemyBreakdown[];
  tier: TierRank | null;
}

export function computeCounterRecommendations(
  heroes: HeroBuild[],
  enemyIds: number[],
  roleFilter: CounterRoleFilter,
  roleTierLists: Record<PositionId, RoleTierList> | null,
): CounterRecommendation[] {
  if (heroes.length === 0 || enemyIds.length === 0) return [];

  const heroById = new Map<number, HeroBuild>();
  for (const h of heroes) heroById.set(h.id, h);

  const selectedEnemies = enemyIds
    .map((id) => heroById.get(id))
    .filter((h): h is HeroBuild => Boolean(h));
  if (selectedEnemies.length === 0) return [];

  const enemyIdSet = new Set(selectedEnemies.map((e) => e.id));

  // Map: candidateHeroId -> Map<enemyHeroId, signedAdvantageForCandidate>
  const signalMap = new Map<number, Map<number, number>>();

  const recordSignal = (candidateId: number, enemyId: number, adv: number) => {
    if (enemyIdSet.has(candidateId) || !heroById.has(candidateId)) return;
    let byEnemy = signalMap.get(candidateId);
    if (!byEnemy) {
      byEnemy = new Map<number, number>();
      signalMap.set(candidateId, byEnemy);
    }
    const existing = byEnemy.get(enemyId);
    // Prefer the strongest signal magnitude without double-counting reverse entries
    if (existing === undefined || Math.abs(adv) > Math.abs(existing)) {
      byEnemy.set(enemyId, adv);
    }
  };

  // Direction 1: From each selected enemy's counter lists
  for (const enemy of selectedEnemies) {
    for (const entry of enemy.counters?.worstAgainst ?? []) {
      recordSignal(entry.heroId, enemy.id, Math.abs(entry.advantage));
    }
    for (const entry of enemy.counters?.bestAgainst ?? []) {
      recordSignal(entry.heroId, enemy.id, -Math.abs(entry.advantage));
    }
  }

  // Direction 2: From each candidate hero's own counter lists
  for (const candidate of heroes) {
    if (enemyIdSet.has(candidate.id)) continue;
    for (const entry of candidate.counters?.bestAgainst ?? []) {
      if (enemyIdSet.has(entry.heroId)) {
        recordSignal(candidate.id, entry.heroId, Math.abs(entry.advantage));
      }
    }
    for (const entry of candidate.counters?.worstAgainst ?? []) {
      if (enemyIdSet.has(entry.heroId)) {
        recordSignal(candidate.id, entry.heroId, -Math.abs(entry.advantage));
      }
    }
  }

  const recommendations: CounterRecommendation[] = [];

  for (const [candidateId, byEnemy] of signalMap.entries()) {
    const hero = heroById.get(candidateId);
    if (!hero) continue;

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

    let sumAdv = 0;
    let positiveCount = 0;
    const matchedEnemies: CounterEnemyBreakdown[] = [];

    for (const enemy of selectedEnemies) {
      const adv = byEnemy.get(enemy.id);
      if (adv === undefined) continue;
      sumAdv += adv;
      if (adv > 0) positiveCount += 1;
      matchedEnemies.push({ enemy, advantage: Math.round(adv * 10) / 10 });
    }

    if (positiveCount === 0) continue;

    matchedEnemies.sort((a, b) => b.advantage - a.advantage);
    const synergyBonus = Math.max(0, positiveCount - 1) * 1.2;
    const wrTieBreak = (roleWinRate - 50) * 0.15;
    const netScore = Math.round((sumAdv + synergyBonus + wrTieBreak) * 10) / 10;

    if (netScore <= 0) continue;

    const tierEntry = findHeroRoleTier(roleTierLists, hero.id, role);

    recommendations.push({
      hero,
      role,
      roleWinRate,
      netScore,
      matchedEnemies,
      tier: tierEntry?.tier ?? null,
    });
  }

  recommendations.sort(
    (a, b) => b.netScore - a.netScore || b.roleWinRate - a.roleWinRate,
  );
  return recommendations.slice(0, 18);
}
