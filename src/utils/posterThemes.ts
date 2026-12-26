import type { ThemeId } from '../theme/ThemeContext';
import type { OpenDotaMatchDetail, OpenDotaMatchPlayer } from '../types/matches';
import {
  didPlayerWin,
  getPlayerNetWorth,
  isRadiantSlot,
} from '../services/opendota';

export interface PosterPalette {
  id: ThemeId;
  isLight: boolean;
  canvasBg: string;
  cardBg: string;
  insetBg: string;
  elevatedBg: string;
  border: string;
  borderStrong: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  divider: string;
  accent: string;
  accentGlow: string;
  accentSoft: string;
  accentBorder: string;
  accentText: string;
  winColor: string;
  winText: string;
  winSoft: string;
  winBorder: string;
  lossColor: string;
  lossText: string;
  lossSoft: string;
  lossBorder: string;
  goldText: string;
  barTrack: string;
  ambientTop: string;
  ambientBottom: string;
  radiantGlow: string;
  direGlow: string;
}

export const POSTER_THEMES: Record<ThemeId, PosterPalette> = {
  crimson: {
    id: 'crimson',
    isLight: false,
    canvasBg: '#090607',
    cardBg: '#140E10',
    insetBg: '#0D080A',
    elevatedBg: '#1E1518',
    border: 'rgba(255, 224, 224, 0.09)',
    borderStrong: 'rgba(255, 212, 212, 0.18)',
    textPrimary: '#FAF5F5',
    textSecondary: '#C4B0B5',
    textMuted: '#867378',
    divider: 'rgba(255, 224, 224, 0.14)',
    accent: '#EF4444',
    accentGlow: 'rgba(239, 68, 68, 0.24)',
    accentSoft: 'rgba(239, 68, 68, 0.16)',
    accentBorder: 'rgba(239, 68, 68, 0.55)',
    accentText: '#FCA5A5',
    winColor: '#22C55E',
    winText: '#4ADE80',
    winSoft: 'rgba(34, 197, 94, 0.16)',
    winBorder: 'rgba(34, 197, 94, 0.55)',
    lossColor: '#EF4444',
    lossText: '#F87171',
    lossSoft: 'rgba(239, 68, 68, 0.16)',
    lossBorder: 'rgba(239, 68, 68, 0.55)',
    goldText: '#FCD37D',
    barTrack: '#22171B',
    ambientTop: 'rgba(239, 68, 68, 0.20)',
    ambientBottom: 'rgba(249, 115, 22, 0.14)',
    radiantGlow: 'rgba(34, 197, 94, 0.10)',
    direGlow: 'rgba(239, 68, 68, 0.14)',
  },
  void: {
    id: 'void',
    isLight: false,
    canvasBg: '#07050E',
    cardBg: '#120D1F',
    insetBg: '#0A0714',
    elevatedBg: '#1C1430',
    border: 'rgba(216, 180, 254, 0.11)',
    borderStrong: 'rgba(216, 180, 254, 0.22)',
    textPrimary: '#F6F2FF',
    textSecondary: '#B8ACD3',
    textMuted: '#7E729E',
    divider: 'rgba(216, 180, 254, 0.16)',
    accent: '#A855F7',
    accentGlow: 'rgba(168, 85, 247, 0.26)',
    accentSoft: 'rgba(168, 85, 247, 0.18)',
    accentBorder: 'rgba(168, 85, 247, 0.58)',
    accentText: '#D8B4FE',
    winColor: '#22C55E',
    winText: '#4ADE80',
    winSoft: 'rgba(34, 197, 94, 0.16)',
    winBorder: 'rgba(34, 197, 94, 0.55)',
    lossColor: '#FB7185',
    lossText: '#FDA4AF',
    lossSoft: 'rgba(251, 113, 133, 0.16)',
    lossBorder: 'rgba(251, 113, 133, 0.55)',
    goldText: '#FCD37D',
    barTrack: '#1E1633',
    ambientTop: 'rgba(168, 85, 247, 0.24)',
    ambientBottom: 'rgba(232, 121, 249, 0.14)',
    radiantGlow: 'rgba(34, 197, 94, 0.09)',
    direGlow: 'rgba(168, 85, 247, 0.16)',
  },
  stealth: {
    id: 'stealth',
    isLight: false,
    canvasBg: '#000000',
    cardBg: '#101113',
    insetBg: '#070809',
    elevatedBg: '#191B1F',
    border: 'rgba(255, 255, 255, 0.10)',
    borderStrong: 'rgba(255, 255, 255, 0.22)',
    textPrimary: '#FAFAFA',
    textSecondary: '#A1A1AA',
    textMuted: '#71717A',
    divider: 'rgba(255, 255, 255, 0.14)',
    accent: '#FAFAFA',
    accentGlow: 'rgba(255, 255, 255, 0.12)',
    accentSoft: 'rgba(255, 255, 255, 0.10)',
    accentBorder: 'rgba(255, 255, 255, 0.38)',
    accentText: '#FFFFFF',
    winColor: '#22C55E',
    winText: '#4ADE80',
    winSoft: 'rgba(34, 197, 94, 0.16)',
    winBorder: 'rgba(34, 197, 94, 0.52)',
    lossColor: '#EF4444',
    lossText: '#F87171',
    lossSoft: 'rgba(239, 68, 68, 0.16)',
    lossBorder: 'rgba(239, 68, 68, 0.52)',
    goldText: '#FDE68A',
    barTrack: '#1E2025',
    ambientTop: 'rgba(255, 255, 255, 0.07)',
    ambientBottom: 'rgba(161, 161, 170, 0.06)',
    radiantGlow: 'rgba(34, 197, 94, 0.07)',
    direGlow: 'rgba(239, 68, 68, 0.07)',
  },
  frost: {
    id: 'frost',
    isLight: true,
    canvasBg: '#E6EEF6',
    cardBg: '#FFFFFF',
    insetBg: '#EFF4FA',
    elevatedBg: '#F8FAFC',
    border: 'rgba(15, 23, 42, 0.11)',
    borderStrong: 'rgba(15, 23, 42, 0.20)',
    textPrimary: '#0F172A',
    textSecondary: '#475569',
    textMuted: '#64748B',
    divider: 'rgba(15, 23, 42, 0.14)',
    accent: '#0284C7',
    accentGlow: 'rgba(14, 165, 233, 0.18)',
    accentSoft: 'rgba(2, 132, 199, 0.11)',
    accentBorder: 'rgba(2, 132, 199, 0.45)',
    accentText: '#0369A1',
    winColor: '#059669',
    winText: '#047857',
    winSoft: 'rgba(5, 150, 105, 0.12)',
    winBorder: 'rgba(5, 150, 105, 0.45)',
    lossColor: '#DC2626',
    lossText: '#B91C1C',
    lossSoft: 'rgba(220, 38, 38, 0.11)',
    lossBorder: 'rgba(220, 38, 38, 0.42)',
    goldText: '#B45309',
    barTrack: '#CBD5E1',
    ambientTop: 'rgba(14, 165, 233, 0.16)',
    ambientBottom: 'rgba(56, 189, 248, 0.12)',
    radiantGlow: 'rgba(5, 150, 105, 0.10)',
    direGlow: 'rgba(220, 38, 38, 0.09)',
  },
  arcane: {
    id: 'arcane',
    isLight: false,
    canvasBg: '#050A14',
    cardBg: '#0D1628',
    insetBg: '#070E1C',
    elevatedBg: '#14223B',
    border: 'rgba(147, 197, 253, 0.12)',
    borderStrong: 'rgba(96, 165, 250, 0.24)',
    textPrimary: '#F0F6FF',
    textSecondary: '#9CB7D4',
    textMuted: '#6380A0',
    divider: 'rgba(147, 197, 253, 0.16)',
    accent: '#38BDF8',
    accentGlow: 'rgba(56, 189, 248, 0.22)',
    accentSoft: 'rgba(56, 189, 248, 0.15)',
    accentBorder: 'rgba(56, 189, 248, 0.52)',
    accentText: '#7DD3FC',
    winColor: '#22C55E',
    winText: '#4ADE80',
    winSoft: 'rgba(34, 197, 94, 0.16)',
    winBorder: 'rgba(34, 197, 94, 0.55)',
    lossColor: '#EF4444',
    lossText: '#F87171',
    lossSoft: 'rgba(239, 68, 68, 0.16)',
    lossBorder: 'rgba(239, 68, 68, 0.55)',
    goldText: '#F6C86E',
    barTrack: '#16243D',
    ambientTop: 'rgba(56, 189, 248, 0.22)',
    ambientBottom: 'rgba(96, 165, 250, 0.14)',
    radiantGlow: 'rgba(34, 197, 94, 0.10)',
    direGlow: 'rgba(56, 189, 248, 0.14)',
  },
};

export type HighlightBadgeIcon =
  | 'crown'
  | 'flame'
  | 'shield'
  | 'zap'
  | 'skull'
  | 'coins'
  | 'heart'
  | 'target';

export type HighlightBadgeTone =
  | 'gold'
  | 'crimson'
  | 'emerald'
  | 'cyan'
  | 'violet';

export interface StoryHighlightBadge {
  id: string;
  label: string;
  icon: HighlightBadgeIcon;
  tone: HighlightBadgeTone;
}

export function computeStoryHighlightBadges(
  match: OpenDotaMatchDetail,
  target: OpenDotaMatchPlayer,
  mvpSlot: number,
): StoryHighlightBadge[] {
  const badges: StoryHighlightBadge[] = [];
  const isRad = isRadiantSlot(target.player_slot);
  const isWin = didPlayerWin(target.player_slot, match.radiant_win);

  // 1. Rampage / Ultra Kill (from parsed multi_kills)
  if ((target.max_multi_kill ?? 0) >= 5) {
    badges.push({
      id: 'rampage',
      label: 'RAMPAGE',
      icon: 'skull',
      tone: 'crimson',
    });
  } else if ((target.max_multi_kill ?? 0) === 4) {
    badges.push({
      id: 'ultra',
      label: 'ULTRA KILL',
      icon: 'skull',
      tone: 'crimson',
    });
  }

  // 2. Match MVP
  if (target.player_slot === mvpSlot && isWin) {
    badges.push({
      id: 'mvp',
      label: 'MATCH MVP',
      icon: 'crown',
      tone: 'gold',
    });
  }

  // 3. Godlike streak
  if ((target.max_kill_streak ?? 0) >= 9) {
    badges.push({
      id: 'godlike',
      label: 'GODLIKE',
      icon: 'zap',
      tone: 'violet',
    });
  }

  // 4. Deathless (0 deaths in real match >= 10m)
  if (target.deaths === 0 && match.duration >= 600) {
    badges.push({
      id: 'deathless',
      label: '0 DEATHS',
      icon: 'shield',
      tone: 'emerald',
    });
  }

  // 5. Big Comeback (won after trailing by >= 8k gold)
  if (
    isWin &&
    Array.isArray(match.radiant_gold_adv) &&
    match.radiant_gold_adv.length > 5
  ) {
    let worstDeficit = 0;
    for (const adv of match.radiant_gold_adv) {
      const teamLead = isRad ? adv : -adv;
      if (teamLead < worstDeficit) worstDeficit = teamLead;
    }
    if (worstDeficit <= -8000) {
      badges.push({
        id: 'comeback',
        label: 'COMEBACK',
        icon: 'zap',
        tone: 'cyan',
      });
    }
  }

  // 6. Top Hero Damage
  const targetDmg = target.hero_damage ?? 0;
  const maxHeroDmg = Math.max(
    0,
    ...match.players.map((p) => p.hero_damage ?? 0),
  );
  if (targetDmg >= 12000 && targetDmg === maxHeroDmg) {
    badges.push({
      id: 'top_dmg',
      label: 'TOP DAMAGE',
      icon: 'flame',
      tone: 'crimson',
    });
  }

  // 7. Siege Master (Top Tower Damage)
  const targetTd = target.tower_damage ?? 0;
  const maxTd = Math.max(0, ...match.players.map((p) => p.tower_damage ?? 0));
  if (targetTd >= 4000 && targetTd === maxTd) {
    badges.push({
      id: 'siege',
      label: 'TOWER BREAKER',
      icon: 'shield',
      tone: 'gold',
    });
  }

  // 8. Top Healer
  const targetHeal = target.hero_healing ?? 0;
  const maxHeal = Math.max(0, ...match.players.map((p) => p.hero_healing ?? 0));
  if (targetHeal >= 4000 && targetHeal === maxHeal) {
    badges.push({
      id: 'healer',
      label: 'TOP HEALER',
      icon: 'heart',
      tone: 'emerald',
    });
  }

  // 9. Richest Player
  const targetNw = getPlayerNetWorth(target, match.duration);
  const maxNw = Math.max(
    0,
    ...match.players.map((p) => getPlayerNetWorth(p, match.duration)),
  );
  if (targetNw > 0 && targetNw === maxNw) {
    badges.push({
      id: 'richest',
      label: 'RICHEST',
      icon: 'coins',
      tone: 'gold',
    });
  }

  // 10. Playmaker (High KP >= 70% & >= 12 kill participation)
  const teamKills = Math.max(
    1,
    isRad ? match.radiant_score : match.dire_score,
  );
  const kp = Math.round(((target.kills + target.assists) / teamKills) * 100);
  if (kp >= 70 && target.kills + target.assists >= 12) {
    badges.push({
      id: 'playmaker',
      label: `${kp}% KP`,
      icon: 'target',
      tone: 'cyan',
    });
  }

  return badges.slice(0, 3);
}
