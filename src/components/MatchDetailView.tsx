import { memo, useCallback, useMemo, useRef, useState } from 'react';
import {
  Award,
  BarChart3,
  BookOpen,
  ChevronDown,
  ChevronUp,
  Clock,
  Coins,
  Crown,
  Eye,
  Flame,
  Image as ImageIcon,
  Loader2,
  Map as MapIcon,
  RefreshCw,
  Shield,
  Smartphone,
  Sparkles,
  Swords,
  Table2,
  TrendingUp,
  User,
  Zap,
} from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';
import { formatRelativeTimeLocalized } from '../i18n/translations';
import {
  computeAverageRankTier,
  didPlayerWin,
  formatAbilityName,
  formatGameModeLabel,
  formatItemName,
  formatMatchDuration,
  formatPatchLabel,
  formatRankTier,
  formatShortNumber,
  getAbilityIconUrl,
  getItemIconUrl,
  getPlayerNetWorth,
  getPlayerTotalGold,
  hasAghanimsScepter,
  hasAghanimsShard,
  hasMoonShard,
  isRadiantSlot,
  pickDefaultStorySlot,
  requestMatchParse,
  resolveAbilitySlug,
  resolveHeroMeta,
  resolveItemSlug,
} from '../services/opendota';
import type { HeroBuild } from '../types/builds';
import type {
  MatchPosterStyle,
  OpenDotaConstants,
  OpenDotaMatchDetail,
  OpenDotaMatchPlayer,
  OpenDotaObjective,
  OpenDotaTeamfightSummary,
} from '../types/matches';
import { MatchMinimap } from './MatchMinimap';

type PostMatchTab = 'overview' | 'graphs' | 'map' | 'builds';
type ScoreboardMode = 'items' | 'combat' | 'farm' | 'support';
type GraphMode = 'gold' | 'xp' | 'networth';
type PlayerRankMetric =
  | 'heroDamage'
  | 'netWorth'
  | 'towerDamage'
  | 'gpm'
  | 'xpm'
  | 'healing'
  | 'kda';
type TeamFilter = 'all' | 'radiant' | 'dire';
type TimelineFilter = 'all' | 'objectives' | 'teamfights';

export interface MatchDetailViewProps {
  match: OpenDotaMatchDetail;
  fromCache?: boolean;
  datasetHeroes?: HeroBuild[] | null;
  constants?: OpenDotaConstants | null;
  highlightAccountId?: number | null;
  online: boolean;
  refreshing?: boolean;
  onRefreshMatch?: () => void;
  onOpenPoster: (style: MatchPosterStyle, storySlot?: number) => void;
  onSelectHeroSlug?: (shortName: string) => void;
  onInspectPlayer?: (accountId: number) => void;
  onToast: (message: string) => void;
}

const PARTY_COLORS = ['#38BDF8', '#F59E0B', '#A855F7', '#EC4899', '#14B8A6'];
const RADIANT_LINE_COLORS = ['#22C55E', '#34D399', '#10B981', '#84CC16', '#38BDF8'];
const DIRE_LINE_COLORS = ['#EF4444', '#F97316', '#F59E0B', '#FB7185', '#E879F9'];

interface EnrichedMatchPlayer {
  raw: OpenDotaMatchPlayer;
  isRadiant: boolean;
  heroId: number;
  heroName: string;
  heroShort: string;
  heroIcon: string;
  heroBuild: HeroBuild | null;
  displayName: string;
  isAnonymous: boolean;
  isMe: boolean;
  isMvp: boolean;
  partyColor: string | null;
  partyCount: number;
  netWorth: number;
  totalGold: number;
  gpm: number;
  xpm: number;
  heroDamage: number;
  towerDamage: number;
  heroHealing: number;
  kdaRatio: number;
  killParticipation: number;
  dmgShare: number;
  mainItems: (string | null)[];
  backpackItems: (string | null)[];
  neutralItem: string | null;
  hasScepter: boolean;
  hasShard: boolean;
  hasMoon: boolean;
  purchaseTimeBySlug: Record<string, number>;
  rankInfo: ReturnType<typeof formatRankTier>;
}

function isStructureStanding(mask: number, bit: number): boolean {
  return ((mask >>> bit) & 1) === 1;
}

function formatClockSigned(seconds: number): string {
  const neg = seconds < 0;
  const abs = Math.abs(Math.round(seconds));
  const m = Math.floor(abs / 60);
  const s = abs % 60;
  return `${neg ? '-' : ''}${m}:${String(s).padStart(2, '0')}`;
}

function formatBuildingKey(key: string): string {
  const isRad = key.includes('goodguys');
  const side = isRad ? 'Radiant' : 'Dire';
  if (key.includes('fort')) return `${side} Ancient`;
  if (key.includes('melee_rax')) {
    const lane = key.includes('top') ? 'Top' : key.includes('mid') ? 'Mid' : 'Bot';
    return `${side} ${lane} Melee Rax`;
  }
  if (key.includes('range_rax')) {
    const lane = key.includes('top') ? 'Top' : key.includes('mid') ? 'Mid' : 'Bot';
    return `${side} ${lane} Ranged Rax`;
  }
  const tierMatch = key.match(/tower([1-4])/);
  const tier = tierMatch ? `T${tierMatch[1]}` : 'Tower';
  const lane = key.includes('top')
    ? 'Top'
    : key.includes('mid')
      ? 'Mid'
      : key.includes('bot')
        ? 'Bot'
        : '';
  return `${side} ${tier}${lane ? ` ${lane}` : ''}`;
}

interface ResolvedSkillStep {
  level: number;
  kind: 'ability' | 'talent' | 'stats';
  keyLabel?: string;
  name: string;
  iconUrl?: string;
}

function resolvePlayerSkillSteps(
  player: EnrichedMatchPlayer,
  constants?: OpenDotaConstants | null,
): ResolvedSkillStep[] {
  const arr = player.raw.ability_upgrades_arr;
  if (!Array.isArray(arr) || arr.length === 0) return [];
  const heroAbilById = new Map(
    (player.heroBuild?.abilities ?? []).map((a) => [a.id, a]),
  );

  return arr.slice(0, 18).map((abilId, idx) => {
    const level = idx + 1;
    const fromHero = heroAbilById.get(abilId);
    if (fromHero) {
      return {
        level,
        kind: 'ability',
        keyLabel: fromHero.key,
        name: fromHero.name,
        iconUrl: fromHero.iconUrl,
      };
    }
    const slug = resolveAbilitySlug(abilId, constants);
    if (!slug) {
      return {
        level,
        kind: level === 10 || level === 15 ? 'talent' : 'stats',
        keyLabel: level === 10 || level === 15 ? 'T' : '+',
        name: level === 10 || level === 15 ? `Lv ${level} Talent` : '+Stats',
      };
    }
    if (slug.startsWith('special_bonus_')) {
      return {
        level,
        kind: 'talent',
        keyLabel: 'T',
        name: `Lv ${level} Talent`,
      };
    }
    if (slug === 'attribute_bonus' || slug === 'generic_hidden') {
      return {
        level,
        kind: 'stats',
        keyLabel: '+',
        name: '+Stats',
      };
    }
    return {
      level,
      kind: 'ability',
      name: formatAbilityName(slug, player.heroShort),
      iconUrl: getAbilityIconUrl(slug),
    };
  });
}

const SmallItemIcon = memo(function SmallItemIcon({
  slug,
  sizeClass = 'w-7 h-[21px]',
  dimmed = false,
  selected = false,
  minuteBadge,
  onClick,
}: {
  slug: string | null;
  sizeClass?: string;
  dimmed?: boolean;
  selected?: boolean;
  minuteBadge?: number | null;
  onClick?: () => void;
}) {
  const [failed, setFailed] = useState(false);

  const inner = (
    <div
      className={`relative ${sizeClass} rounded-[4px] overflow-hidden bg-[var(--bg-inset)] border transition-all shrink-0 ${
        selected
          ? 'border-[var(--accent)] ring-1 ring-[var(--accent)] scale-105'
          : 'border-[var(--border-subtle)]'
      } ${dimmed ? 'opacity-60' : ''}`}
    >
      {slug && !failed ? (
        <img
          src={getItemIconUrl(slug)}
          alt={formatItemName(slug)}
          loading="lazy"
          decoding="async"
          onError={() => setFailed(true)}
          className="w-full h-full object-cover"
        />
      ) : (
        <div className="w-full h-full bg-black/25" />
      )}
      {typeof minuteBadge === 'number' && (
        <span
          dir="ltr"
          className="absolute bottom-0 right-0 px-0.5 bg-black/85 text-[7.5px] font-black text-white leading-tight tabular-nums"
        >
          {Math.max(0, Math.round(minuteBadge / 60))}m
        </span>
      )}
    </div>
  );

  if (onClick && slug) {
    return (
      <button
        type="button"
        onClick={onClick}
        aria-label={formatItemName(slug)}
        className="focus:outline-none active:scale-95 transition-transform"
      >
        {inner}
      </button>
    );
  }
  return inner;
});

const SkillOrderStrip = memo(function SkillOrderStrip({
  steps,
}: {
  steps: ResolvedSkillStep[];
}) {
  if (steps.length === 0) return null;
  return (
    <div
      dir="ltr"
      className="flex items-center gap-1 overflow-x-auto no-scrollbar py-0.5"
    >
      {steps.map((step) => (
        <div
          key={step.level}
          title={`Lv ${step.level}: ${step.name}`}
          className="shrink-0 flex flex-col items-center gap-0.5"
        >
          <div
            className={`relative w-7 h-7 rounded-md overflow-hidden border flex items-center justify-center ${
              step.kind === 'talent'
                ? 'bg-[#F59E0B]/18 border-[#F59E0B]/60 text-[#FBBF24]'
                : step.kind === 'stats'
                  ? 'bg-[var(--bg-inset)] border-[var(--border-strong)] text-[var(--text-secondary)]'
                  : 'bg-black/60 border-[var(--border-subtle)]'
            }`}
          >
            {step.kind === 'ability' && step.iconUrl ? (
              <img
                src={step.iconUrl}
                alt={step.name}
                loading="lazy"
                decoding="async"
                className="w-full h-full object-cover"
              />
            ) : (
              <span className="text-[11px] font-black leading-none">
                {step.keyLabel ?? '+'}
              </span>
            )}
            {step.kind === 'ability' && step.keyLabel && (
              <span className="absolute bottom-0 right-0 px-0.5 rounded-tl-[2px] bg-black/85 text-[7.5px] font-black text-white leading-none">
                {step.keyLabel}
              </span>
            )}
          </div>
          <span className="text-[8.5px] font-bold text-[var(--text-muted)] tabular-nums leading-none">
            {step.level}
          </span>
        </div>
      ))}
    </div>
  );
});

const AdvantageSvgChart = memo(function AdvantageSvgChart({
  series,
  unitLabel,
  scrubMin,
  onScrubMin,
}: {
  series: number[];
  unitLabel: string;
  scrubMin: number;
  onScrubMin: (minute: number) => void;
}) {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const w = 640;
  const h = 216;
  const padL = 44;
  const padR = 14;
  const padT = 16;
  const padB = 26;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;
  const midY = padT + plotH / 2;

  const maxAbs = useMemo(() => {
    const peak = Math.max(...series.map((v) => Math.abs(v)), 2000);
    return Math.ceil(peak / 2000) * 2000;
  }, [series]);

  const len = series.length;
  const clampedMin = Math.min(Math.max(0, scrubMin), len - 1);

  const coords = useMemo(() => {
    return series.map((val, i) => {
      const x = padL + (len > 1 ? (i / (len - 1)) * plotW : 0);
      const y = midY - (val / maxAbs) * (plotH / 2);
      return { x, y, val, minute: i };
    });
  }, [series, len, maxAbs, midY, plotH, plotW]);

  const linePath = useMemo(() => {
    if (coords.length === 0) return '';
    return coords
      .map((c, idx) => `${idx === 0 ? 'M' : 'L'} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`)
      .join(' ');
  }, [coords]);

  const areaPath = useMemo(() => {
    if (coords.length < 2) return '';
    const first = coords[0];
    const last = coords[coords.length - 1];
    return `${linePath} L ${last.x.toFixed(1)} ${midY.toFixed(1)} L ${first.x.toFixed(1)} ${midY.toFixed(1)} Z`;
  }, [coords, linePath, midY]);

  const handlePointer = useCallback(
    (clientX: number) => {
      const el = svgRef.current;
      if (!el || len <= 1) return;
      const rect = el.getBoundingClientRect();
      const relX = ((clientX - rect.left) / rect.width) * w;
      const tNorm = Math.max(0, Math.min(1, (relX - padL) / plotW));
      onScrubMin(Math.round(tNorm * (len - 1)));
    },
    [len, onScrubMin, plotW],
  );

  const active = coords[clampedMin] ?? coords[coords.length - 1];
  const isRadLead = (active?.val ?? 0) >= 0;

  const tickStep = Math.max(5, Math.ceil((len - 1) / 5 / 5) * 5);
  const xTicks: number[] = [];
  for (let m = 0; m < len; m += tickStep) xTicks.push(m);
  if (xTicks[xTicks.length - 1] !== len - 1) xTicks.push(len - 1);

  return (
    <div className="space-y-2">
      {/* Live Scrub Readout */}
      <div
        dir="ltr"
        className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl bg-[var(--bg-inset)] border border-[var(--border-subtle)] text-xs tabular-nums"
      >
        <span className="font-extrabold text-[var(--text-secondary)]">
          Min {clampedMin}
        </span>
        <span
          className={`font-black ${
            isRadLead ? 'text-[#22C55E]' : 'text-[#EF4444]'
          }`}
        >
          {isRadLead ? 'Radiant' : 'Dire'} +
          {formatShortNumber(Math.abs(active?.val ?? 0))} {unitLabel}
        </span>
      </div>

      <svg
        ref={svgRef}
        viewBox={`0 0 ${w} ${h}`}
        className="w-full h-auto select-none cursor-crosshair touch-none rounded-xl bg-[var(--bg-inset)] border border-[var(--border-subtle)]"
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          handlePointer(e.clientX);
        }}
        onPointerMove={(e) => {
          if (e.buttons > 0 || e.pointerType === 'touch') {
            handlePointer(e.clientX);
          }
        }}
        onClick={(e) => handlePointer(e.clientX)}
      >
        <defs>
          <clipPath id="pm-rad-clip">
            <rect x={padL} y={padT} width={plotW} height={midY - padT} />
          </clipPath>
          <clipPath id="pm-dire-clip">
            <rect x={padL} y={midY} width={plotW} height={padT + plotH - midY} />
          </clipPath>
          <linearGradient id="pm-rad-fill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#22C55E" stopOpacity="0.46" />
            <stop offset="100%" stopColor="#22C55E" stopOpacity="0.06" />
          </linearGradient>
          <linearGradient id="pm-dire-fill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#EF4444" stopOpacity="0.06" />
            <stop offset="100%" stopColor="#EF4444" stopOpacity="0.46" />
          </linearGradient>
        </defs>

        {/* Horizontal grid lines */}
        {[1, 0.5, 0, -0.5, -1].map((frac) => {
          const y = midY - frac * (plotH / 2);
          const val = Math.round(Math.abs(frac * maxAbs));
          return (
            <g key={frac}>
              <line
                x1={padL}
                y1={y}
                x2={w - padR}
                y2={y}
                stroke={frac === 0 ? 'rgba(148,163,184,0.45)' : 'rgba(148,163,184,0.12)'}
                strokeWidth={frac === 0 ? 1.2 : 1}
                strokeDasharray={frac === 0 ? undefined : '3 4'}
              />
              {(frac === 1 || frac === 0 || frac === -1) && (
                <text
                  x={padL - 6}
                  y={y + 3.5}
                  textAnchor="end"
                  fill={
                    frac > 0
                      ? '#4ADE80'
                      : frac < 0
                        ? '#F87171'
                        : '#94A3B8'
                  }
                  fontSize="10"
                  fontWeight="700"
                >
                  {frac === 0 ? '0' : `${formatShortNumber(val)}`}
                </text>
              )}
            </g>
          );
        })}

        {/* Radiant & Dire Clipped Areas */}
        <path
          d={areaPath}
          fill="url(#pm-rad-fill)"
          clipPath="url(#pm-rad-clip)"
        />
        <path
          d={areaPath}
          fill="url(#pm-dire-fill)"
          clipPath="url(#pm-dire-clip)"
        />

        {/* Radiant & Dire Clipped Lines */}
        <path
          d={linePath}
          fill="none"
          stroke="#22C55E"
          strokeWidth="2.4"
          strokeLinejoin="round"
          strokeLinecap="round"
          clipPath="url(#pm-rad-clip)"
        />
        <path
          d={linePath}
          fill="none"
          stroke="#EF4444"
          strokeWidth="2.4"
          strokeLinejoin="round"
          strokeLinecap="round"
          clipPath="url(#pm-dire-clip)"
        />

        {/* X Axis Minute Labels */}
        {xTicks.map((m) => {
          const x = padL + (len > 1 ? (m / (len - 1)) * plotW : 0);
          return (
            <text
              key={m}
              x={x}
              y={h - 7}
              textAnchor="middle"
              fill="#94A3B8"
              fontSize="10"
              fontWeight="700"
            >
              {m}m
            </text>
          );
        })}

        {/* Active Scrub Crosshair */}
        {active && (
          <g>
            <line
              x1={active.x}
              y1={padT}
              x2={active.x}
              y2={padT + plotH}
              stroke="rgba(248,250,252,0.55)"
              strokeWidth="1.2"
              strokeDasharray="3 3"
            />
            <circle
              cx={active.x}
              cy={active.y}
              r={5.5}
              fill={isRadLead ? '#22C55E' : '#EF4444'}
              stroke="#0B0E14"
              strokeWidth="2"
            />
          </g>
        )}
      </svg>
    </div>
  );
});

const PlayerNetWorthChart = memo(function PlayerNetWorthChart({
  players,
  scrubMin,
  onScrubMin,
  focusedSlot,
  onToggleFocus,
}: {
  players: EnrichedMatchPlayer[];
  scrubMin: number;
  onScrubMin: (minute: number) => void;
  focusedSlot: number | null;
  onToggleFocus: (slot: number) => void;
}) {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const w = 640;
  const h = 216;
  const padL = 44;
  const padR = 14;
  const padT = 16;
  const padB = 26;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;

  const seriesPlayers = useMemo(() => {
    let radIdx = 0;
    let direIdx = 0;
    return players
      .filter((p) => Array.isArray(p.raw.networth_t) && p.raw.networth_t.length > 1)
      .map((p) => {
        const color = p.isRadiant
          ? RADIANT_LINE_COLORS[radIdx++ % RADIANT_LINE_COLORS.length]
          : DIRE_LINE_COLORS[direIdx++ % DIRE_LINE_COLORS.length];
        return { player: p, series: p.raw.networth_t!, color };
      });
  }, [players]);

  const maxLen = useMemo(
    () => Math.max(2, ...seriesPlayers.map((s) => s.series.length)),
    [seriesPlayers],
  );
  const maxVal = useMemo(() => {
    const peak = Math.max(
      5000,
      ...seriesPlayers.flatMap((s) => s.series),
    );
    return Math.ceil(peak / 5000) * 5000;
  }, [seriesPlayers]);

  const clampedMin = Math.min(Math.max(0, scrubMin), maxLen - 1);

  const handlePointer = useCallback(
    (clientX: number) => {
      const el = svgRef.current;
      if (!el || maxLen <= 1) return;
      const rect = el.getBoundingClientRect();
      const relX = ((clientX - rect.left) / rect.width) * w;
      const tNorm = Math.max(0, Math.min(1, (relX - padL) / plotW));
      onScrubMin(Math.round(tNorm * (maxLen - 1)));
    },
    [maxLen, onScrubMin, plotW],
  );

  const rankedAtMin = useMemo(() => {
    return [...seriesPlayers]
      .map((entry) => ({
        ...entry,
        valAtMin:
          entry.series[Math.min(clampedMin, entry.series.length - 1)] ?? 0,
      }))
      .sort((a, b) => b.valAtMin - a.valAtMin);
  }, [seriesPlayers, clampedMin]);

  const activeX = padL + (maxLen > 1 ? (clampedMin / (maxLen - 1)) * plotW : 0);

  return (
    <div className="space-y-2">
      {/* Live top-3 snapshot at scrubbed minute */}
      <div
        dir="ltr"
        className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl bg-[var(--bg-inset)] border border-[var(--border-subtle)] text-[11px] tabular-nums overflow-x-auto no-scrollbar"
      >
        <span className="font-extrabold text-[var(--text-secondary)] shrink-0">
          Min {clampedMin}
        </span>
        <div className="flex items-center gap-2.5 shrink-0">
          {(focusedSlot !== null
            ? rankedAtMin.filter((r) => r.player.raw.player_slot === focusedSlot)
            : rankedAtMin.slice(0, 3)
          ).map((r) => (
            <span key={r.player.raw.player_slot} className="inline-flex items-center gap-1 font-bold">
              <span
                className="w-2 h-2 rounded-full shrink-0"
                style={{ backgroundColor: r.color }}
              />
              <span className="text-[var(--text-primary)]">{r.player.heroName.split(' ')[0]}</span>
              <span className="text-[var(--accent-text)] font-extrabold">
                {formatShortNumber(r.valAtMin)}
              </span>
            </span>
          ))}
        </div>
      </div>

      <svg
        ref={svgRef}
        viewBox={`0 0 ${w} ${h}`}
        className="w-full h-auto select-none cursor-crosshair touch-none rounded-xl bg-[var(--bg-inset)] border border-[var(--border-subtle)]"
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          handlePointer(e.clientX);
        }}
        onPointerMove={(e) => {
          if (e.buttons > 0 || e.pointerType === 'touch') {
            handlePointer(e.clientX);
          }
        }}
        onClick={(e) => handlePointer(e.clientX)}
      >
        {[0, 0.25, 0.5, 0.75, 1].map((frac) => {
          const y = padT + (1 - frac) * plotH;
          return (
            <g key={frac}>
              <line
                x1={padL}
                y1={y}
                x2={w - padR}
                y2={y}
                stroke="rgba(148,163,184,0.14)"
                strokeDasharray="3 4"
              />
              {(frac === 0 || frac === 0.5 || frac === 1) && (
                <text
                  x={padL - 6}
                  y={y + 3.5}
                  textAnchor="end"
                  fill="#94A3B8"
                  fontSize="10"
                  fontWeight="700"
                >
                  {formatShortNumber(frac * maxVal)}
                </text>
              )}
            </g>
          );
        })}

        {seriesPlayers.map((entry) => {
          const isFocused =
            focusedSlot === null || focusedSlot === entry.player.raw.player_slot;
          const d = entry.series
            .map((val, i) => {
              const x = padL + (maxLen > 1 ? (i / (maxLen - 1)) * plotW : 0);
              const y = padT + (1 - val / maxVal) * plotH;
              return `${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
            })
            .join(' ');
          return (
            <path
              key={entry.player.raw.player_slot}
              d={d}
              fill="none"
              stroke={entry.color}
              strokeWidth={focusedSlot === entry.player.raw.player_slot ? 3 : 1.7}
              strokeOpacity={isFocused ? 0.95 : 0.16}
              strokeLinejoin="round"
              strokeLinecap="round"
            />
          );
        })}

        <line
          x1={activeX}
          y1={padT}
          x2={activeX}
          y2={padT + plotH}
          stroke="rgba(248,250,252,0.5)"
          strokeWidth="1.2"
          strokeDasharray="3 3"
        />

        {[0, Math.floor((maxLen - 1) / 2), maxLen - 1].map((m) => {
          const x = padL + (maxLen > 1 ? (m / (maxLen - 1)) * plotW : 0);
          return (
            <text
              key={m}
              x={x}
              y={h - 7}
              textAnchor="middle"
              fill="#94A3B8"
              fontSize="10"
              fontWeight="700"
            >
              {m}m
            </text>
          );
        })}
      </svg>

      {/* Interactive Hero Legend Chips to Isolate Curves */}
      <div dir="ltr" className="grid grid-cols-5 gap-1">
        {seriesPlayers.map((entry) => {
          const active = focusedSlot === entry.player.raw.player_slot;
          return (
            <button
              key={entry.player.raw.player_slot}
              type="button"
              onClick={() => onToggleFocus(entry.player.raw.player_slot)}
              className={`px-1 py-1 rounded-lg border flex items-center gap-1 min-w-0 transition-all active:scale-95 ${
                active
                  ? 'bg-[var(--accent-soft)] border-[var(--accent-border)]'
                  : focusedSlot !== null
                    ? 'bg-[var(--bg-inset)] border-[var(--border-subtle)] opacity-45'
                    : 'bg-[var(--bg-inset)] border-[var(--border-subtle)]'
              }`}
            >
              <span
                className="w-2 h-2 rounded-full shrink-0"
                style={{ backgroundColor: entry.color }}
              />
              <img
                src={entry.player.heroIcon}
                alt={entry.player.heroName}
                className="w-5 h-3.5 rounded-[2px] object-cover shrink-0"
              />
              <span className="text-[9px] font-bold text-[var(--text-primary)] truncate tabular-nums">
                {formatShortNumber(entry.player.netWorth)}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
});

export const MatchDetailView = memo(function MatchDetailView({
  match,
  fromCache = false,
  datasetHeroes,
  constants,
  highlightAccountId,
  online,
  refreshing = false,
  onRefreshMatch,
  onOpenPoster,
  onSelectHeroSlug,
  onInspectPlayer,
  onToast,
}: MatchDetailViewProps) {
  const { lang, t } = useI18n();

  const [activeTab, setActiveTab] = useState<PostMatchTab>('overview');
  const [scoreboardMode, setScoreboardMode] = useState<ScoreboardMode>('items');
  const [expandedSlot, setExpandedSlot] = useState<number | null>(() => {
    if (highlightAccountId) {
      const mine = match.players.find((p) => p.account_id === highlightAccountId);
      if (mine) return mine.player_slot;
    }
    return null;
  });
  const [selectedItemInfo, setSelectedItemInfo] = useState<{
    slot: number;
    slug: string;
    time: number | null;
  } | null>(null);

  const [graphMode, setGraphMode] = useState<GraphMode>('gold');
  const [scrubMinOverride, setScrubMinOverride] = useState<number | null>(null);
  const defaultScrubMin = Math.max(0, (match.radiant_gold_adv?.length ?? 1) - 1);
  const scrubMin = scrubMinOverride ?? defaultScrubMin;
  const [focusedNwSlot, setFocusedNwSlot] = useState<number | null>(null);
  const [rankMetric, setRankMetric] = useState<PlayerRankMetric>('heroDamage');
  const [buildsTeamFilter, setBuildsTeamFilter] = useState<TeamFilter>('all');
  const [timelineFilter, setTimelineFilter] = useState<TimelineFilter>('all');
  const [parseState, setParseState] = useState<'idle' | 'loading' | 'requested'>(
    'idle',
  );

  // Core computed post-match dataset
  const computed = useMemo(() => {
    const heroBuildById = new Map<number, HeroBuild>();
    for (const hb of datasetHeroes ?? []) heroBuildById.set(hb.id, hb);

    // Detect real parties per team (only when party_size is 2..5 and 2..5 teammates share party_id)
    const partyCounts = new Map<string, number>();
    for (const p of match.players) {
      if (
        typeof p.party_id === 'number' &&
        typeof p.party_size === 'number' &&
        p.party_size >= 2 &&
        p.party_size <= 5
      ) {
        const key = `${isRadiantSlot(p.player_slot) ? 'R' : 'D'}:${p.party_id}`;
        partyCounts.set(key, (partyCounts.get(key) ?? 0) + 1);
      }
    }
    const partyColorMap = new Map<string, string>();
    let partyColorIdx = 0;
    for (const [key, count] of partyCounts.entries()) {
      if (count >= 2 && count <= 5) {
        partyColorMap.set(key, PARTY_COLORS[partyColorIdx++ % PARTY_COLORS.length]);
      }
    }

    const mvpSlot = pickDefaultStorySlot(match, null);

    const radTeamDmg = Math.max(
      1,
      match.players
        .filter((p) => isRadiantSlot(p.player_slot))
        .reduce((s, p) => s + (p.hero_damage ?? 0), 0),
    );
    const direTeamDmg = Math.max(
      1,
      match.players
        .filter((p) => !isRadiantSlot(p.player_slot))
        .reduce((s, p) => s + (p.hero_damage ?? 0), 0),
    );

    const allPlayers: EnrichedMatchPlayer[] = match.players.map((raw) => {
      const isRad = isRadiantSlot(raw.player_slot);
      const hero = resolveHeroMeta(raw.hero_id, datasetHeroes, constants);
      const heroBuild = heroBuildById.get(raw.hero_id) ?? null;
      const rawName = (raw.personaname || raw.name || '').trim();
      const teamKills = Math.max(1, isRad ? match.radiant_score : match.dire_score);
      const teamDmg = isRad ? radTeamDmg : direTeamDmg;
      const heroDmg = Number(raw.hero_damage ?? 0);
      const nw = getPlayerNetWorth(raw, match.duration);
      const mainIds = [
        raw.item_0,
        raw.item_1,
        raw.item_2,
        raw.item_3,
        raw.item_4,
        raw.item_5,
      ];
      const bpIds = [raw.backpack_0, raw.backpack_1, raw.backpack_2];
      const neutralId =
        raw.item_neutral && raw.item_neutral > 0
          ? raw.item_neutral
          : raw.item_neutral2;

      const purchaseTimeBySlug: Record<string, number> = {};
      if (Array.isArray(raw.purchase_log)) {
        for (const entry of raw.purchase_log) {
          if (entry.key && purchaseTimeBySlug[entry.key] === undefined) {
            purchaseTimeBySlug[entry.key] = entry.time;
          }
        }
      }

      const partyKey =
        typeof raw.party_id === 'number' &&
        typeof raw.party_size === 'number' &&
        raw.party_size >= 2 &&
        raw.party_size <= 5
          ? `${isRad ? 'R' : 'D'}:${raw.party_id}`
          : null;
      const pCount = partyKey ? (partyCounts.get(partyKey) ?? 1) : 1;

      return {
        raw,
        isRadiant: isRad,
        heroId: raw.hero_id,
        heroName: hero.name,
        heroShort: hero.shortName,
        heroIcon: hero.iconUrl,
        heroBuild,
        displayName: rawName || 'Private Acc',
        isAnonymous: !rawName,
        isMe: Boolean(highlightAccountId && raw.account_id === highlightAccountId),
        isMvp:
          raw.player_slot === mvpSlot &&
          didPlayerWin(raw.player_slot, match.radiant_win),
        partyColor: partyKey ? (partyColorMap.get(partyKey) ?? null) : null,
        partyCount: pCount,
        netWorth: nw,
        totalGold: getPlayerTotalGold(raw, match.duration),
        gpm: Number(raw.gold_per_min ?? 0),
        xpm: Number(raw.xp_per_min ?? 0),
        heroDamage: heroDmg,
        towerDamage: Number(raw.tower_damage ?? 0),
        heroHealing: Number(raw.hero_healing ?? 0),
        kdaRatio: (raw.kills + raw.assists) / Math.max(1, raw.deaths),
        killParticipation: Math.min(
          100,
          Math.round(((raw.kills + raw.assists) / teamKills) * 100),
        ),
        dmgShare: Math.round((heroDmg / teamDmg) * 100),
        mainItems: mainIds.map((id) => resolveItemSlug(id, constants)),
        backpackItems: bpIds.map((id) => resolveItemSlug(id, constants)),
        neutralItem: resolveItemSlug(neutralId, constants),
        hasScepter: hasAghanimsScepter(raw),
        hasShard: hasAghanimsShard(raw),
        hasMoon: hasMoonShard(raw),
        purchaseTimeBySlug,
        rankInfo: formatRankTier(raw.rank_tier),
      };
    });

    const radiant = allPlayers
      .filter((p) => p.isRadiant)
      .sort((a, b) => a.raw.player_slot - b.raw.player_slot);
    const dire = allPlayers
      .filter((p) => !p.isRadiant)
      .sort((a, b) => a.raw.player_slot - b.raw.player_slot);

    const sum = (list: EnrichedMatchPlayer[], fn: (p: EnrichedMatchPlayer) => number) =>
      list.reduce((acc, p) => acc + fn(p), 0);

    const teamTotals = {
      radNw: sum(radiant, (p) => p.netWorth),
      direNw: sum(dire, (p) => p.netWorth),
      radHd: sum(radiant, (p) => p.heroDamage),
      direHd: sum(dire, (p) => p.heroDamage),
      radTd: sum(radiant, (p) => p.towerDamage),
      direTd: sum(dire, (p) => p.towerDamage),
      radHeal: sum(radiant, (p) => p.heroHealing),
      direHeal: sum(dire, (p) => p.heroHealing),
      radLh: sum(radiant, (p) => p.raw.last_hits),
      direLh: sum(dire, (p) => p.raw.last_hits),
    };

    const maxHeroDmg = Math.max(1, ...allPlayers.map((p) => p.heroDamage));
    const mvpPlayer =
      allPlayers.find((p) => p.isMvp) ??
      [...allPlayers].sort((a, b) => b.kdaRatio - a.kdaRatio)[0];
    const topHeroDmg = [...allPlayers].sort(
      (a, b) => b.heroDamage - a.heroDamage,
    )[0];
    const topTowerDmg = [...allPlayers].sort(
      (a, b) => b.towerDamage - a.towerDamage,
    )[0];
    const topNetWorth = [...allPlayers].sort(
      (a, b) => b.netWorth - a.netWorth,
    )[0];

    const avgRankTier =
      match.average_rank ?? computeAverageRankTier(match.players);
    const avgRankInfo = formatRankTier(avgRankTier);
    const patchLabel = formatPatchLabel(match.patch, constants);
    const modeLabel = formatGameModeLabel(match.game_mode, match.lobby_type);

    const hasGoldAdv =
      Array.isArray(match.radiant_gold_adv) && match.radiant_gold_adv.length > 1;
    const hasXpAdv =
      Array.isArray(match.radiant_xp_adv) && match.radiant_xp_adv.length > 1;
    const hasNetWorthCurves = allPlayers.some(
      (p) => Array.isArray(p.raw.networth_t) && p.raw.networth_t.length > 1,
    );
    const hasSupportData = allPlayers.some(
      (p) =>
        p.raw.obs_placed !== null ||
        p.raw.sen_placed !== null ||
        p.raw.camps_stacked !== null ||
        p.raw.actions_per_min !== null,
    );

    const picks = Array.isArray(match.picks_bans)
      ? match.picks_bans
          .filter((pb) => pb.is_pick && pb.hero_id > 0)
          .sort((a, b) => a.order - b.order)
          .map((pb, idx) => ({
            num: idx + 1,
            team: pb.team,
            hero: resolveHeroMeta(pb.hero_id, datasetHeroes, constants),
            heroBuild: heroBuildById.get(pb.hero_id) ?? null,
          }))
      : [];
    const bans = Array.isArray(match.picks_bans)
      ? match.picks_bans
          .filter((pb) => !pb.is_pick && pb.hero_id > 0)
          .sort((a, b) => a.order - b.order)
          .map((pb, idx) => ({
            num: idx + 1,
            team: pb.team,
            hero: resolveHeroMeta(pb.hero_id, datasetHeroes, constants),
            heroBuild: heroBuildById.get(pb.hero_id) ?? null,
          }))
      : [];

    const playerBySlot = new Map<number, EnrichedMatchPlayer>();
    for (const p of allPlayers) playerBySlot.set(p.raw.player_slot, p);

    return {
      allPlayers,
      radiant,
      dire,
      teamTotals,
      maxHeroDmg,
      mvpPlayer,
      topHeroDmg,
      topTowerDmg,
      topNetWorth,
      avgRankInfo,
      patchLabel,
      modeLabel,
      hasGoldAdv,
      hasXpAdv,
      hasNetWorthCurves,
      hasSupportData,
      isParsed: Boolean(match.version || hasGoldAdv),
      picks,
      bans,
      playerBySlot,
    };
  }, [match, datasetHeroes, constants, highlightAccountId]);

  const goldPeak = useMemo(() => {
    const arr =
      graphMode === 'xp'
        ? (match.radiant_xp_adv ?? [])
        : (match.radiant_gold_adv ?? []);
    if (arr.length === 0) return null;
    let maxRad = 0;
    let maxRadMin = 0;
    let maxDire = 0;
    let maxDireMin = 0;
    arr.forEach((v, i) => {
      if (v > maxRad) {
        maxRad = v;
        maxRadMin = i;
      }
      if (v < maxDire) {
        maxDire = v;
        maxDireMin = i;
      }
    });
    return {
      maxRad,
      maxRadMin,
      maxDire: Math.abs(maxDire),
      maxDireMin,
    };
  }, [graphMode, match.radiant_gold_adv, match.radiant_xp_adv]);

  const rankedPlayers = useMemo(() => {
    const getVal = (p: EnrichedMatchPlayer): number => {
      switch (rankMetric) {
        case 'heroDamage':
          return p.heroDamage;
        case 'netWorth':
          return p.netWorth;
        case 'towerDamage':
          return p.towerDamage;
        case 'gpm':
          return p.gpm;
        case 'xpm':
          return p.xpm;
        case 'healing':
          return p.heroHealing;
        case 'kda':
          return p.kdaRatio;
      }
    };
    const sorted = [...computed.allPlayers].sort((a, b) => getVal(b) - getVal(a));
    const maxVal = Math.max(1, getVal(sorted[0]));
    return sorted.map((p) => ({
      player: p,
      value: getVal(p),
      pct: Math.max(4, Math.round((getVal(p) / maxVal) * 100)),
    }));
  }, [computed.allPlayers, rankMetric]);

  const timelineEvents = useMemo(() => {
    type TimelineItem =
      | { kind: 'objective'; time: number; obj: OpenDotaObjective }
      | { kind: 'teamfight'; time: number; tf: OpenDotaTeamfightSummary };

    const items: TimelineItem[] = [];
    if (timelineFilter !== 'teamfights' && Array.isArray(match.objectives)) {
      for (const obj of match.objectives) {
        items.push({ kind: 'objective', time: obj.time, obj });
      }
    }
    if (timelineFilter !== 'objectives' && Array.isArray(match.teamfights)) {
      for (const tf of match.teamfights) {
        items.push({ kind: 'teamfight', time: tf.start, tf });
      }
    }
    return items.sort((a, b) => a.time - b.time);
  }, [match.objectives, match.teamfights, timelineFilter]);

  const handleRequestParse = async () => {
    if (!online || parseState !== 'idle') return;
    setParseState('loading');
    const res = await requestMatchParse(match.match_id);
    if (res.ok) {
      setParseState('requested');
      onToast(t.postMatchParseRequestedMsg);
    } else {
      setParseState('idle');
      onToast(t.postMatchParseFailedMsg);
    }
  };

  const handleTogglePlayerRow = (slot: number) => {
    setExpandedSlot((prev) => (prev === slot ? null : slot));
    setSelectedItemInfo(null);
  };

  const relPlayedTime = match.start_time
    ? formatRelativeTimeLocalized(
        new Date(match.start_time * 1000).toISOString(),
        lang,
      )
    : null;

  const renderTeamScoreboard = (
    teamName: string,
    isRadiant: boolean,
    players: EnrichedMatchPlayer[],
    teamKills: number,
    teamNw: number,
    teamHd: number,
    won: boolean,
  ) => (
    <section className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-subtle)] stash-card-shadow overflow-hidden">
      {/* Team Header */}
      <div
        className={`px-3 py-2 flex items-center justify-between gap-2 border-b border-[var(--border-subtle)] ${
          isRadiant ? 'bg-[#22C55E]/[0.07]' : 'bg-[#EF4444]/[0.07]'
        }`}
      >
        <div className="flex items-center gap-2 min-w-0">
          <span
            className={`w-2 h-2 rounded-full shrink-0 ${
              isRadiant ? 'bg-[#22C55E]' : 'bg-[#EF4444]'
            }`}
          />
          <span
            dir="ltr"
            className={`text-xs font-black uppercase tracking-wider ${
              isRadiant ? 'text-[#22C55E]' : 'text-[#EF4444]'
            }`}
          >
            {teamName}
          </span>
          {won && (
            <span
              className={`px-1.5 py-0.5 rounded text-[9px] font-black uppercase border leading-none inline-flex items-center gap-0.5 ${
                isRadiant
                  ? 'bg-[#22C55E]/15 border-[#22C55E]/50 text-[#4ADE80]'
                  : 'bg-[#EF4444]/15 border-[#EF4444]/50 text-[#F87171]'
              }`}
            >
              <Crown className="w-2.5 h-2.5" />
              <span>WIN</span>
            </span>
          )}
        </div>

        <div
          dir="ltr"
          className="flex items-center gap-2.5 text-[10.5px] font-bold text-[var(--text-secondary)] tabular-nums shrink-0"
        >
          <span>{teamKills} K</span>
          <span className="opacity-30">·</span>
          <span className="text-[#FBBF24]">{formatShortNumber(teamNw)} NW</span>
          <span className="opacity-30 hidden sm:inline">·</span>
          <span className="hidden sm:inline">{formatShortNumber(teamHd)} DMG</span>
        </div>
      </div>

      {/* 5 Player Rows */}
      <div className="divide-y divide-[var(--border-subtle)]">
        {players.map((p) => {
          const isExpanded = expandedSlot === p.raw.player_slot;
          const dmgBarPct = Math.max(
            4,
            Math.round((p.heroDamage / computed.maxHeroDmg) * 100),
          );
          const skillSteps = isExpanded
            ? resolvePlayerSkillSteps(p, constants)
            : [];
          const benchRaw: Array<
            [string, { raw: number; pct: number } | undefined]
          > =
            isExpanded && p.raw.benchmarks
              ? [
                  ['GPM', p.raw.benchmarks.gold_per_min],
                  ['XPM', p.raw.benchmarks.xp_per_min],
                  ['Hero Dmg/m', p.raw.benchmarks.hero_damage_per_min],
                  ['LH/m', p.raw.benchmarks.last_hits_per_min],
                  ['Tower Dmg', p.raw.benchmarks.tower_damage],
                  ['Healing/m', p.raw.benchmarks.hero_healing_per_min],
                ]
              : [];
          const benchEntries = benchRaw.filter(
            (entry): entry is [string, { raw: number; pct: number }] =>
              Boolean(entry[1] && (entry[1].raw > 0 || entry[1].pct > 0)),
          );

          return (
            <div
              key={p.raw.player_slot}
              className={
                p.isMe
                  ? isRadiant
                    ? 'bg-[#22C55E]/[0.05]'
                    : 'bg-[#EF4444]/[0.05]'
                  : ''
              }
            >
              {/* Main Interactive Row */}
              <button
                type="button"
                onClick={() => handleTogglePlayerRow(p.raw.player_slot)}
                aria-expanded={isExpanded}
                className="w-full px-2.5 py-2 text-start hover:bg-[var(--bg-elevated)]/60 transition-colors"
              >
                {/* Row Top: Hero Portrait + Identity + KDA + Net Worth + Chevron */}
                <div className="flex items-center gap-2">
                  {/* Party vertical rim */}
                  <span
                    aria-hidden="true"
                    className="w-[3px] h-9 rounded-full shrink-0"
                    style={{
                      backgroundColor:
                        p.partyColor ??
                        (isRadiant ? 'rgba(34,197,94,0.35)' : 'rgba(239,68,68,0.35)'),
                    }}
                  />

                  {/* Hero Portrait + Level */}
                  <div className="relative w-[50px] h-[31px] rounded-md overflow-hidden bg-black/50 border border-[var(--border-subtle)] shrink-0">
                    {p.heroIcon ? (
                      <img
                        src={p.heroIcon}
                        alt={p.heroName}
                        loading="lazy"
                        decoding="async"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-[9px] font-bold text-[var(--text-secondary)]">
                        #{p.heroId}
                      </div>
                    )}
                    <span
                      dir="ltr"
                      className="absolute bottom-0 right-0 px-1 rounded-tl-[3px] bg-black/85 text-[8.5px] font-black text-white tabular-nums leading-tight"
                    >
                      {p.raw.level}
                    </span>
                  </div>

                  {/* Player Name + Hero Name + Badges */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1 min-w-0">
                      <span
                        className={`text-xs font-extrabold truncate leading-tight ${
                          p.isAnonymous
                            ? 'text-[var(--text-muted)] italic font-semibold'
                            : 'text-[var(--text-primary)]'
                        }`}
                      >
                        {p.displayName}
                      </span>
                      {p.isMe && (
                        <span className="px-1 py-0.5 rounded bg-[var(--accent-soft)] border border-[var(--accent-border)] text-[8.5px] font-black text-[var(--accent-text)] leading-none shrink-0">
                          {t.postMatchYouBadge}
                        </span>
                      )}
                      {p.isMvp && (
                        <span className="px-1 py-0.5 rounded bg-[#F59E0B]/18 border border-[#F59E0B]/55 text-[8.5px] font-black text-[#FBBF24] leading-none shrink-0 inline-flex items-center gap-0.5">
                          <Crown className="w-2.5 h-2.5" />
                          <span>MVP</span>
                        </span>
                      )}
                      {typeof p.raw.leaver_status === 'number' &&
                        p.raw.leaver_status >= 2 && (
                          <span className="px-1 py-0.5 rounded bg-[var(--loss-soft)] text-[8.5px] font-bold text-[var(--loss)] leading-none shrink-0">
                            {t.postMatchAbandonedBadge}
                          </span>
                        )}
                    </div>
                    <div className="mt-0.5 flex items-center gap-1.5 text-[10px] text-[var(--text-secondary)] leading-tight truncate">
                      <span dir="ltr" className="truncate font-semibold">
                        {p.heroName}
                      </span>
                      {p.rankInfo.tier > 0 && (
                        <span
                          dir="ltr"
                          className="text-[9px] font-bold shrink-0"
                          style={{ color: p.rankInfo.accent }}
                        >
                          · {p.rankInfo.label}
                        </span>
                      )}
                      {p.partyColor && p.partyCount >= 2 && (
                        <span
                          dir="ltr"
                          className="text-[8.5px] font-extrabold shrink-0"
                          style={{ color: p.partyColor }}
                        >
                          · P{p.partyCount}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Right Summary: K/D/A + Primary Mode Stat */}
                  <div className="text-end shrink-0 tabular-nums">
                    <div
                      dir="ltr"
                      className="text-xs font-black text-[var(--text-primary)] leading-tight"
                    >
                      <span className="text-[var(--win)]">{p.raw.kills}</span>
                      <span className="text-[var(--text-muted)] mx-0.5">/</span>
                      <span className="text-[var(--loss)]">{p.raw.deaths}</span>
                      <span className="text-[var(--text-muted)] mx-0.5">/</span>
                      <span className="text-[var(--text-secondary)]">
                        {p.raw.assists}
                      </span>
                    </div>
                    <div
                      dir="ltr"
                      className="mt-0.5 text-[10px] font-bold text-[#FBBF24] leading-tight"
                    >
                      {formatShortNumber(p.netWorth)}
                    </div>
                  </div>

                  {isExpanded ? (
                    <ChevronUp className="w-3.5 h-3.5 text-[var(--accent)] shrink-0" />
                  ) : (
                    <ChevronDown className="w-3.5 h-3.5 text-[var(--text-muted)] shrink-0" />
                  )}
                </div>

                {/* Row Bottom: Mode-Specific Telemetry Strip */}
                <div className="mt-2 ps-2.5">
                  {scoreboardMode === 'items' && (
                    <div
                      dir="ltr"
                      className="flex items-center justify-between gap-1.5"
                    >
                      <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
                        {p.mainItems.map((slug, idx) => (
                          <SmallItemIcon
                            key={`row-${idx}-${slug ?? 'empty'}`}
                            slug={slug}
                            sizeClass="w-[30px] h-[22px]"
                          />
                        ))}
                        {/* Neutral Circle */}
                        <div className="w-[22px] h-[22px] rounded-full overflow-hidden bg-[var(--bg-inset)] border border-[#38BDF8]/55 shrink-0 ms-0.5">
                          {p.neutralItem ? (
                            <img
                              src={getItemIconUrl(p.neutralItem)}
                              alt={formatItemName(p.neutralItem)}
                              loading="lazy"
                              className="w-full h-full object-cover scale-110"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-[7px] font-bold text-[var(--text-muted)]">
                              N
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Aghs / Shard / Moonshard mini badges */}
                      <div className="flex items-center gap-1 shrink-0">
                        {p.hasScepter && (
                          <span
                            title="Aghanim's Scepter"
                            className="px-1 py-0.5 rounded bg-[#38BDF8]/18 border border-[#38BDF8]/55 text-[8px] font-black text-[#7DD3FC] leading-none"
                          >
                            AGH
                          </span>
                        )}
                        {p.hasShard && (
                          <span
                            title="Aghanim's Shard"
                            className="px-1 py-0.5 rounded bg-[#60A5FA]/18 border border-[#60A5FA]/55 text-[8px] font-black text-[#93C5FD] leading-none"
                          >
                            SHD
                          </span>
                        )}
                        {p.hasMoon && (
                          <span
                            title="Moon Shard"
                            className="px-1 py-0.5 rounded bg-[#818CF8]/18 border border-[#818CF8]/55 text-[8px] font-black text-[#C7D2FE] leading-none"
                          >
                            MS
                          </span>
                        )}
                      </div>
                    </div>
                  )}

                  {scoreboardMode === 'combat' && (
                    <div className="space-y-1">
                      <div
                        dir="ltr"
                        className="flex items-center justify-between gap-2 text-[10.5px] tabular-nums"
                      >
                        <span className="font-bold text-[var(--text-primary)]">
                          <span className="text-[var(--text-muted)] font-semibold">
                            HD{' '}
                          </span>
                          {formatShortNumber(p.heroDamage)}{' '}
                          <span className="text-[9.5px] text-[var(--text-muted)]">
                            ({p.dmgShare}%)
                          </span>
                        </span>
                        <span className="font-bold text-[var(--text-secondary)]">
                          TD {formatShortNumber(p.towerDamage)}
                        </span>
                        <span className="font-bold text-[#34D399]">
                          HL {formatShortNumber(p.heroHealing)}
                        </span>
                        <span className="font-bold text-[var(--accent-text)]">
                          KP {p.killParticipation}%
                        </span>
                      </div>
                      <div className="w-full h-1.5 rounded-full bg-[var(--bg-inset)] overflow-hidden">
                        <div
                          className="h-full rounded-full"
                          style={{
                            width: `${dmgBarPct}%`,
                            backgroundColor: isRadiant ? '#22C55E' : '#EF4444',
                          }}
                        />
                      </div>
                    </div>
                  )}

                  {scoreboardMode === 'farm' && (
                    <div
                      dir="ltr"
                      className="grid grid-cols-4 gap-1.5 text-[10.5px] tabular-nums"
                    >
                      <div className="rounded-md bg-[var(--bg-inset)] px-1.5 py-1">
                        <div className="text-[8.5px] text-[var(--text-muted)] font-bold">
                          LH / DN
                        </div>
                        <div className="font-extrabold text-[var(--text-primary)]">
                          {p.raw.last_hits}/{p.raw.denies}
                        </div>
                      </div>
                      <div className="rounded-md bg-[var(--bg-inset)] px-1.5 py-1">
                        <div className="text-[8.5px] text-[var(--text-muted)] font-bold">
                          GPM
                        </div>
                        <div className="font-extrabold text-[#FBBF24]">
                          {p.gpm}
                        </div>
                      </div>
                      <div className="rounded-md bg-[var(--bg-inset)] px-1.5 py-1">
                        <div className="text-[8.5px] text-[var(--text-muted)] font-bold">
                          XPM
                        </div>
                        <div className="font-extrabold text-[#38BDF8]">
                          {p.xpm}
                        </div>
                      </div>
                      <div className="rounded-md bg-[var(--bg-inset)] px-1.5 py-1">
                        <div className="text-[8.5px] text-[var(--text-muted)] font-bold">
                          {p.raw.lane_efficiency_pct !== null &&
                          p.raw.lane_efficiency_pct !== undefined
                            ? 'LANE'
                            : 'KDA'}
                        </div>
                        <div className="font-extrabold text-[var(--text-primary)]">
                          {p.raw.lane_efficiency_pct !== null &&
                          p.raw.lane_efficiency_pct !== undefined
                            ? `${Math.round(p.raw.lane_efficiency_pct)}%`
                            : p.kdaRatio.toFixed(1)}
                        </div>
                      </div>
                    </div>
                  )}

                  {scoreboardMode === 'support' && (
                    <div
                      dir="ltr"
                      className="grid grid-cols-4 gap-1.5 text-[10.5px] tabular-nums"
                    >
                      <div className="rounded-md bg-[var(--bg-inset)] px-1.5 py-1">
                        <div className="text-[8.5px] text-[var(--text-muted)] font-bold">
                          OBS / SEN
                        </div>
                        <div className="font-extrabold text-[var(--text-primary)]">
                          {p.raw.obs_placed !== null && p.raw.obs_placed !== undefined
                            ? `${p.raw.obs_placed}/${p.raw.sen_placed ?? 0}`
                            : '—'}
                        </div>
                      </div>
                      <div className="rounded-md bg-[var(--bg-inset)] px-1.5 py-1">
                        <div className="text-[8.5px] text-[var(--text-muted)] font-bold">
                          STACKS
                        </div>
                        <div className="font-extrabold text-[var(--text-primary)]">
                          {p.raw.camps_stacked !== null &&
                          p.raw.camps_stacked !== undefined
                            ? p.raw.camps_stacked
                            : '—'}
                        </div>
                      </div>
                      <div className="rounded-md bg-[var(--bg-inset)] px-1.5 py-1">
                        <div className="text-[8.5px] text-[var(--text-muted)] font-bold">
                          STUNS
                        </div>
                        <div className="font-extrabold text-[#38BDF8]">
                          {p.raw.stuns !== null && p.raw.stuns !== undefined
                            ? `${p.raw.stuns}s`
                            : '—'}
                        </div>
                      </div>
                      <div className="rounded-md bg-[var(--bg-inset)] px-1.5 py-1">
                        <div className="text-[8.5px] text-[var(--text-muted)] font-bold">
                          APM
                        </div>
                        <div className="font-extrabold text-[var(--text-secondary)]">
                          {p.raw.actions_per_min !== null &&
                          p.raw.actions_per_min !== undefined
                            ? p.raw.actions_per_min
                            : '—'}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </button>

              {/* ==================== EXPANDED INTERACTIVE PLAYER DRAWER ==================== */}
              {isExpanded && (
                <div className="px-3 pb-3 pt-2 bg-[var(--bg-inset)]/70 border-t border-[var(--border-subtle)] space-y-3">
                  {/* Quick Action Buttons */}
                  <div className="flex flex-wrap items-center gap-1.5">
                    {onSelectHeroSlug && p.heroShort && !p.heroShort.startsWith('hero_') && (
                      <button
                        type="button"
                        onClick={() => onSelectHeroSlug(p.heroShort)}
                        className="h-7.5 px-2.5 rounded-lg bg-[var(--accent-soft)] border border-[var(--accent-border)] text-[11px] font-extrabold text-[var(--accent-text)] inline-flex items-center gap-1 active:scale-95 transition-transform"
                      >
                        <BookOpen className="w-3 h-3" />
                        <span>{t.postMatchViewHeroBuild}</span>
                      </button>
                    )}

                    {onInspectPlayer &&
                      typeof p.raw.account_id === 'number' &&
                      p.raw.account_id > 0 && (
                        <button
                          type="button"
                          onClick={() => onInspectPlayer(p.raw.account_id!)}
                          className="h-7.5 px-2.5 rounded-lg bg-[var(--bg-card)] border border-[var(--border-strong)] text-[11px] font-bold text-[var(--text-primary)] inline-flex items-center gap-1 active:scale-95 transition-transform"
                        >
                          <User className="w-3 h-3 text-[var(--accent)]" />
                          <span>{t.postMatchViewPlayerHistory}</span>
                        </button>
                      )}

                    <button
                      type="button"
                      onClick={() => onOpenPoster('story', p.raw.player_slot)}
                      className="h-7.5 px-2.5 rounded-lg bg-[var(--bg-card)] border border-[var(--border-strong)] text-[11px] font-bold text-[var(--text-primary)] inline-flex items-center gap-1 active:scale-95 transition-transform"
                    >
                      <Smartphone className="w-3 h-3 text-[#38BDF8]" />
                      <span>{t.postMatchStoryCardBtn}</span>
                    </button>
                  </div>

                  {/* Full Inventory (6 Main + 3 Backpack + Neutral) with Tap-to-Inspect Name & Timing */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-[10px] text-[var(--text-muted)]">
                      <span className="font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                        {t.postMatchScoreboardItems}
                      </span>
                      <span>{t.postMatchTapItemHint}</span>
                    </div>

                    <div
                      dir="ltr"
                      className="flex flex-wrap items-center gap-1.5"
                    >
                      {p.mainItems.map((slug, idx) => (
                        <SmallItemIcon
                          key={`m-${idx}-${slug ?? 'empty'}`}
                          slug={slug}
                          sizeClass="w-10 h-[29px]"
                          minuteBadge={
                            slug ? (p.purchaseTimeBySlug[slug] ?? null) : null
                          }
                          selected={
                            selectedItemInfo?.slot === p.raw.player_slot &&
                            selectedItemInfo.slug === slug
                          }
                          onClick={
                            slug
                              ? () =>
                                  setSelectedItemInfo((prev) =>
                                    prev?.slot === p.raw.player_slot &&
                                    prev.slug === slug
                                      ? null
                                      : {
                                          slot: p.raw.player_slot,
                                          slug,
                                          time: p.purchaseTimeBySlug[slug] ?? null,
                                        },
                                  )
                              : undefined
                          }
                        />
                      ))}

                      <span className="w-px h-5 bg-[var(--border-strong)] mx-0.5" />

                      {p.backpackItems.map((slug, idx) => (
                        <SmallItemIcon
                          key={`bp-${idx}-${slug ?? 'empty'}`}
                          slug={slug}
                          sizeClass="w-8 h-[23px]"
                          dimmed
                          selected={
                            selectedItemInfo?.slot === p.raw.player_slot &&
                            selectedItemInfo.slug === slug
                          }
                          onClick={
                            slug
                              ? () =>
                                  setSelectedItemInfo((prev) =>
                                    prev?.slot === p.raw.player_slot &&
                                    prev.slug === slug
                                      ? null
                                      : {
                                          slot: p.raw.player_slot,
                                          slug,
                                          time: p.purchaseTimeBySlug[slug] ?? null,
                                        },
                                  )
                              : undefined
                          }
                        />
                      ))}

                      {p.neutralItem && (
                        <button
                          type="button"
                          onClick={() =>
                            setSelectedItemInfo((prev) =>
                              prev?.slot === p.raw.player_slot &&
                              prev.slug === p.neutralItem
                                ? null
                                : {
                                    slot: p.raw.player_slot,
                                    slug: p.neutralItem!,
                                    time: null,
                                  },
                            )
                          }
                          className="w-8 h-8 rounded-full overflow-hidden border-2 border-[#38BDF8]/60 bg-black/50 shrink-0 active:scale-95 transition-transform"
                        >
                          <img
                            src={getItemIconUrl(p.neutralItem)}
                            alt={formatItemName(p.neutralItem)}
                            className="w-full h-full object-cover scale-110"
                          />
                        </button>
                      )}
                    </div>

                    {selectedItemInfo &&
                      selectedItemInfo.slot === p.raw.player_slot && (
                        <div className="px-2.5 py-1.5 rounded-lg bg-[var(--bg-card)] border border-[var(--accent-border)] flex items-center justify-between gap-2 text-xs">
                          <span
                            dir="ltr"
                            className="font-extrabold text-[var(--text-primary)]"
                          >
                            {formatItemName(selectedItemInfo.slug)}
                          </span>
                          {typeof selectedItemInfo.time === 'number' && (
                            <span className="text-[11px] font-bold text-[var(--accent-text)] tabular-nums">
                              {t.postMatchBoughtAt(
                                Math.max(0, Math.round(selectedItemInfo.time / 60)),
                              )}
                            </span>
                          )}
                        </div>
                      )}
                  </div>

                  {/* Full Detailed Stats Mini-Grid */}
                  <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5 text-[10.5px] tabular-nums">
                    <div className="rounded-lg bg-[var(--bg-card)] border border-[var(--border-subtle)] px-2 py-1.5">
                      <div className="text-[9px] font-bold text-[var(--text-muted)]">
                        GPM / XPM
                      </div>
                      <div dir="ltr" className="font-extrabold text-[var(--text-primary)] mt-0.5">
                        <span className="text-[#FBBF24]">{p.gpm}</span> /{' '}
                        <span className="text-[#38BDF8]">{p.xpm}</span>
                      </div>
                    </div>
                    <div className="rounded-lg bg-[var(--bg-card)] border border-[var(--border-subtle)] px-2 py-1.5">
                      <div className="text-[9px] font-bold text-[var(--text-muted)]">
                        {t.postMatchHeroDmg}
                      </div>
                      <div dir="ltr" className="font-extrabold text-[var(--text-primary)] mt-0.5">
                        {formatShortNumber(p.heroDamage)}{' '}
                        <span className="text-[9px] text-[var(--text-muted)]">
                          ({p.dmgShare}%)
                        </span>
                      </div>
                    </div>
                    <div className="rounded-lg bg-[var(--bg-card)] border border-[var(--border-subtle)] px-2 py-1.5">
                      <div className="text-[9px] font-bold text-[var(--text-muted)]">
                        {t.postMatchTowerDmg}
                      </div>
                      <div dir="ltr" className="font-extrabold text-[var(--text-primary)] mt-0.5">
                        {formatShortNumber(p.towerDamage)}
                      </div>
                    </div>
                    <div className="rounded-lg bg-[var(--bg-card)] border border-[var(--border-subtle)] px-2 py-1.5">
                      <div className="text-[9px] font-bold text-[var(--text-muted)]">
                        {t.postMatchHealing}
                      </div>
                      <div dir="ltr" className="font-extrabold text-[#34D399] mt-0.5">
                        {formatShortNumber(p.heroHealing)}
                      </div>
                    </div>
                    <div className="rounded-lg bg-[var(--bg-card)] border border-[var(--border-subtle)] px-2 py-1.5">
                      <div className="text-[9px] font-bold text-[var(--text-muted)]">
                        LH / DN
                      </div>
                      <div dir="ltr" className="font-extrabold text-[var(--text-primary)] mt-0.5">
                        {p.raw.last_hits} / {p.raw.denies}
                      </div>
                    </div>
                    <div className="rounded-lg bg-[var(--bg-card)] border border-[var(--border-subtle)] px-2 py-1.5">
                      <div className="text-[9px] font-bold text-[var(--text-muted)]">
                        {t.postMatchKp}
                      </div>
                      <div dir="ltr" className="font-extrabold text-[var(--accent-text)] mt-0.5">
                        {p.killParticipation}%
                      </div>
                    </div>
                  </div>

                  {/* Extra Parsed Utility Telemetry (Wards / Stacks / Stuns / Buybacks / APM) */}
                  {(p.raw.obs_placed !== null ||
                    p.raw.camps_stacked !== null ||
                    p.raw.stuns !== null ||
                    p.raw.actions_per_min !== null) && (
                    <div className="flex flex-wrap items-center gap-1.5 text-[10.5px] tabular-nums">
                      {p.raw.obs_placed !== null &&
                        p.raw.obs_placed !== undefined && (
                          <span className="px-2 py-1 rounded-lg bg-[var(--bg-card)] border border-[var(--border-subtle)] text-[var(--text-secondary)]">
                            {t.postMatchWards}:{' '}
                            <strong dir="ltr" className="text-[var(--text-primary)]">
                              {p.raw.obs_placed} / {p.raw.sen_placed ?? 0}
                            </strong>
                          </span>
                        )}
                      {typeof p.raw.observer_kills === 'number' && (
                        <span className="px-2 py-1 rounded-lg bg-[var(--bg-card)] border border-[var(--border-subtle)] text-[var(--text-secondary)]">
                          {t.postMatchDewards}:{' '}
                          <strong dir="ltr" className="text-[var(--text-primary)]">
                            {p.raw.observer_kills + (p.raw.sentry_kills ?? 0)}
                          </strong>
                        </span>
                      )}
                      {typeof p.raw.camps_stacked === 'number' && (
                        <span className="px-2 py-1 rounded-lg bg-[var(--bg-card)] border border-[var(--border-subtle)] text-[var(--text-secondary)]">
                          {t.postMatchStacks}:{' '}
                          <strong dir="ltr" className="text-[var(--text-primary)]">
                            {p.raw.camps_stacked}
                          </strong>
                        </span>
                      )}
                      {typeof p.raw.stuns === 'number' && p.raw.stuns > 0 && (
                        <span className="px-2 py-1 rounded-lg bg-[var(--bg-card)] border border-[var(--border-subtle)] text-[var(--text-secondary)]">
                          {t.postMatchStuns}:{' '}
                          <strong dir="ltr" className="text-[#38BDF8]">
                            {p.raw.stuns}s
                          </strong>
                        </span>
                      )}
                      {typeof p.raw.buyback_count === 'number' &&
                        p.raw.buyback_count > 0 && (
                          <span className="px-2 py-1 rounded-lg bg-[var(--bg-card)] border border-[var(--border-subtle)] text-[var(--text-secondary)]">
                            {t.postMatchBuybacks}:{' '}
                            <strong dir="ltr" className="text-[#FBBF24]">
                              {p.raw.buyback_count}
                            </strong>
                          </span>
                        )}
                      {typeof p.raw.actions_per_min === 'number' && (
                        <span className="px-2 py-1 rounded-lg bg-[var(--bg-card)] border border-[var(--border-subtle)] text-[var(--text-secondary)]">
                          {t.postMatchApm}:{' '}
                          <strong dir="ltr" className="text-[var(--text-primary)]">
                            {p.raw.actions_per_min}
                          </strong>
                        </span>
                      )}
                    </div>
                  )}

                  {/* Benchmarks vs Hero Average */}
                  {benchEntries.length > 0 && (
                    <div className="rounded-xl bg-[var(--bg-card)] border border-[var(--border-subtle)] p-2.5 space-y-1.5">
                      <div className="text-[10px] font-black uppercase tracking-wider text-[var(--text-secondary)] flex items-center gap-1">
                        <Award className="w-3 h-3 text-[#FBBF24]" />
                        <span>{t.postMatchBenchmarksTitle}</span>
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                        {benchEntries.map(([label, metric]) => {
                          const pctNum = Math.round(metric.pct * 100);
                          const topPct = Math.max(1, 100 - pctNum);
                          const barColor =
                            pctNum >= 85
                              ? '#FBBF24'
                              : pctNum >= 65
                                ? '#22C55E'
                                : pctNum >= 40
                                  ? '#38BDF8'
                                  : '#94A3B8';
                          return (
                            <div key={label} className="space-y-0.5 tabular-nums">
                              <div className="flex items-center justify-between text-[10px]">
                                <span
                                  dir="ltr"
                                  className="font-bold text-[var(--text-secondary)]"
                                >
                                  {label}
                                </span>
                                <span
                                  className="font-extrabold"
                                  style={{ color: barColor }}
                                >
                                  {t.postMatchBenchTopPct(topPct)}
                                </span>
                              </div>
                              <div className="w-full h-1.5 rounded-full bg-[var(--bg-inset)] overflow-hidden">
                                <div
                                  className="h-full rounded-full"
                                  style={{
                                    width: `${Math.max(6, pctNum)}%`,
                                    backgroundColor: barColor,
                                  }}
                                />
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Item Purchase Timeline (when parsed) */}
                  {Array.isArray(p.raw.purchase_log) &&
                    p.raw.purchase_log.length > 0 && (
                      <div className="space-y-1">
                        <div className="text-[10px] font-black uppercase tracking-wider text-[var(--text-secondary)]">
                          {t.postMatchItemTimingsTitle}
                        </div>
                        <div
                          dir="ltr"
                          className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5"
                        >
                          {p.raw.purchase_log.map((entry, idx) => (
                            <div
                              key={`${entry.key}-${idx}`}
                              className="shrink-0 flex flex-col items-center gap-0.5"
                            >
                              <SmallItemIcon
                                slug={entry.key}
                                sizeClass="w-8 h-[23px]"
                                onClick={() =>
                                  setSelectedItemInfo({
                                    slot: p.raw.player_slot,
                                    slug: entry.key,
                                    time: entry.time,
                                  })
                                }
                              />
                              <span className="text-[8.5px] font-bold text-[var(--text-muted)] tabular-nums leading-none">
                                {Math.round(entry.time / 60)}m
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                  {/* Skill Build Taken (Lv 1-18) */}
                  <div className="space-y-1">
                    <div className="text-[10px] font-black uppercase tracking-wider text-[var(--text-secondary)] flex items-center gap-1">
                      <Zap className="w-3 h-3 text-[var(--accent)]" />
                      <span>{t.postMatchSkillOrderTitle}</span>
                    </div>
                    {skillSteps.length > 0 ? (
                      <SkillOrderStrip steps={skillSteps} />
                    ) : (
                      <p className="text-[10.5px] text-[var(--text-muted)]">
                        {t.postMatchNoSkillOrder}
                      </p>
                    )}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );

  const navTabs: Array<{
    id: PostMatchTab;
    label: string;
    icon: typeof Table2;
  }> = [
    { id: 'overview', label: t.postMatchTabOverview, icon: Table2 },
    { id: 'graphs', label: t.postMatchTabGraphs, icon: TrendingUp },
    { id: 'map', label: t.postMatchTabMapDraft, icon: MapIcon },
    { id: 'builds', label: t.postMatchTabBuilds, icon: Zap },
  ];

  const handleSelectTab = (tab: PostMatchTab) => {
    if (tab === activeTab) return;
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  };

  return (
    <>
      <div className="max-w-5xl mx-auto px-3 pt-2.5 pb-24 space-y-3">
        {/* ==================== TOP HEROIC POST-MATCH BANNER ==================== */}
        <section
          className="relative rounded-2xl bg-[var(--bg-card)] border border-[var(--border-subtle)] stash-card-shadow overflow-hidden p-3 space-y-2.5"
          style={{
            borderTopWidth: 2,
            borderTopColor: match.radiant_win ? '#22C55E' : '#EF4444',
          }}
        >
          {/* Row 1: Radiant Score — Duration & Victory — Dire Score */}
          <div dir="ltr" className="grid grid-cols-[1fr_auto_1fr] items-center gap-2">
            {/* Radiant Side */}
            <div className="flex flex-col items-start">
              <span className="text-[10px] font-black uppercase tracking-[0.14em] text-[#22C55E]">
                RADIANT
              </span>
              <span className="text-[28px] sm:text-[34px] font-black leading-none text-[var(--text-primary)] tabular-nums">
                {match.radiant_score}
              </span>
            </div>

            {/* Center Telemetry */}
            <div className="flex flex-col items-center text-center">
              <span
                className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider border inline-flex items-center gap-1 ${
                  match.radiant_win
                    ? 'bg-[#22C55E]/15 border-[#22C55E]/55 text-[#4ADE80]'
                    : 'bg-[#EF4444]/15 border-[#EF4444]/55 text-[#F87171]'
                }`}
              >
                <Crown className="w-3 h-3" />
                <span>
                  {match.radiant_win
                    ? t.postMatchRadiantVictory
                    : t.postMatchDireVictory}
                </span>
              </span>
              <span className="mt-1 text-lg sm:text-xl font-black text-[var(--text-primary)] tabular-nums leading-none">
                {formatMatchDuration(match.duration)}
              </span>
              <div className="mt-1 flex flex-wrap items-center justify-center gap-1.5 text-[10px] font-semibold text-[var(--text-secondary)]">
                <span>{computed.modeLabel}</span>
                {computed.patchLabel && (
                  <>
                    <span className="opacity-35">·</span>
                    <span>{computed.patchLabel}</span>
                  </>
                )}
                {relPlayedTime && (
                  <>
                    <span className="opacity-35">·</span>
                    <span>{relPlayedTime}</span>
                  </>
                )}
              </div>
            </div>

            {/* Dire Side */}
            <div className="flex flex-col items-end">
              <span className="text-[10px] font-black uppercase tracking-[0.14em] text-[#EF4444]">
                DIRE
              </span>
              <span className="text-[28px] sm:text-[34px] font-black leading-none text-[var(--text-primary)] tabular-nums">
                {match.dire_score}
              </span>
            </div>
          </div>

          {/* Row 2: Rank Badge + First Blood + Summary Poster PNG CTA */}
          <div className="pt-2 border-t border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5 text-[10.5px] tabular-nums">
              {computed.avgRankInfo.tier > 0 && (
                <span
                  dir="ltr"
                  className="px-2 py-0.5 rounded-md border font-extrabold inline-flex items-center gap-1"
                  style={{
                    borderColor: `${computed.avgRankInfo.accent}55`,
                    backgroundColor: `${computed.avgRankInfo.accent}18`,
                    color: computed.avgRankInfo.accent,
                  }}
                >
                  <Award className="w-3 h-3" />
                  <span>{computed.avgRankInfo.label}</span>
                </span>
              )}
              {typeof match.first_blood_time === 'number' &&
                match.first_blood_time > 0 && (
                  <span className="px-2 py-0.5 rounded-md bg-[var(--bg-inset)] border border-[var(--border-subtle)] text-[var(--text-secondary)] font-bold inline-flex items-center gap-1">
                    <Clock className="w-2.5 h-2.5 text-[var(--loss)]" />
                    <span>{t.postMatchFirstBlood}:</span>
                    <strong dir="ltr" className="text-[var(--text-primary)]">
                      {formatMatchDuration(match.first_blood_time)}
                    </strong>
                  </span>
                )}
              {fromCache && (
                <span className="px-1.5 py-0.5 rounded-md bg-[var(--bg-inset)] border border-[var(--border-subtle)] text-[9.5px] font-semibold text-[var(--text-secondary)]">
                  {t.offline}
                </span>
              )}
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              {onRefreshMatch && (
                <button
                  type="button"
                  onClick={onRefreshMatch}
                  disabled={refreshing || !online}
                  aria-label={t.refreshAria}
                  title={t.refreshAria}
                  className="w-8 h-8 rounded-xl bg-[var(--bg-inset)] border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] flex items-center justify-center active:scale-95 transition-transform disabled:opacity-45"
                >
                  <RefreshCw
                    className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin text-[var(--accent)]' : ''}`}
                  />
                </button>
              )}

              <button
                type="button"
                onClick={() => onOpenPoster('broadcast')}
                className="h-8 px-3 rounded-xl bg-[var(--accent)] text-[var(--accent-on)] text-xs font-extrabold inline-flex items-center gap-1.5 shadow-xs active:scale-95 transition-transform"
              >
                <ImageIcon className="w-3.5 h-3.5" />
                <span>{t.postMatchPosterBtn}</span>
              </button>
            </div>
          </div>
        </section>

        {/* ==================== TAB 1: OVERVIEW (SCOREBOARD) ==================== */}
        {activeTab === 'overview' && (
          <div className="space-y-3">
            {/* MVP & Match Awards Strip */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
              {[
                {
                  label: t.postMatchMvpBadge,
                  player: computed.mvpPlayer,
                  stat: computed.mvpPlayer
                    ? `${computed.mvpPlayer.raw.kills}/${computed.mvpPlayer.raw.deaths}/${computed.mvpPlayer.raw.assists}`
                    : '',
                  accent: '#FBBF24',
                  icon: Crown,
                },
                {
                  label: t.postMatchMostHeroDmg,
                  player: computed.topHeroDmg,
                  stat: computed.topHeroDmg
                    ? formatShortNumber(computed.topHeroDmg.heroDamage)
                    : '',
                  accent: '#F97316',
                  icon: Flame,
                },
                {
                  label: t.postMatchMostTowerDmg,
                  player: computed.topTowerDmg,
                  stat: computed.topTowerDmg
                    ? formatShortNumber(computed.topTowerDmg.towerDamage)
                    : '',
                  accent: '#34D399',
                  icon: Shield,
                },
                {
                  label: t.postMatchHighestNw,
                  player: computed.topNetWorth,
                  stat: computed.topNetWorth
                    ? formatShortNumber(computed.topNetWorth.netWorth)
                    : '',
                  accent: '#38BDF8',
                  icon: Coins,
                },
              ].map((card) => {
                if (!card.player) return null;
                const Icon = card.icon;
                const isSelected = expandedSlot === card.player.raw.player_slot;
                return (
                  <button
                    key={card.label}
                    type="button"
                    onClick={() =>
                      handleTogglePlayerRow(card.player!.raw.player_slot)
                    }
                    className={`rounded-xl bg-[var(--bg-card)] border p-2 flex items-center gap-2 text-start transition-all active:scale-[0.98] ${
                      isSelected
                        ? 'border-[var(--accent-border)] ring-1 ring-[var(--accent-soft)]'
                        : 'border-[var(--border-subtle)] hover:border-[var(--border-strong)]'
                    }`}
                  >
                    <div className="w-9 h-6 rounded overflow-hidden bg-black/50 border border-[var(--border-subtle)] shrink-0">
                      {card.player.heroIcon && (
                        <img
                          src={card.player.heroIcon}
                          alt={card.player.heroName}
                          className="w-full h-full object-cover"
                        />
                      )}
                    </div>
                    <div className="min-w-0 flex-1 leading-tight">
                      <div className="flex items-center gap-1 text-[9.5px] font-extrabold uppercase tracking-wider text-[var(--text-muted)]">
                        <Icon
                          className="w-2.5 h-2.5 shrink-0"
                          style={{ color: card.accent }}
                        />
                        <span className="truncate">{card.label}</span>
                      </div>
                      <div className="mt-0.5 flex items-baseline justify-between gap-1">
                        <span className="text-[11px] font-bold text-[var(--text-primary)] truncate">
                          {card.player.displayName}
                        </span>
                        <span
                          dir="ltr"
                          className="text-[11px] font-black tabular-nums shrink-0"
                          style={{ color: card.accent }}
                        >
                          {card.stat}
                        </span>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Scoreboard Mode Switcher Pills */}
            <div className="space-y-1">
              <div
                role="tablist"
                aria-label="Scoreboard columns"
                className="grid grid-cols-4 gap-1 p-1 rounded-xl bg-[var(--bg-inset)] border border-[var(--border-subtle)]"
              >
                {(
                  [
                    { id: 'items', label: t.postMatchScoreboardItems },
                    { id: 'combat', label: t.postMatchScoreboardCombat },
                    { id: 'farm', label: t.postMatchScoreboardFarm },
                    { id: 'support', label: t.postMatchScoreboardSupport },
                  ] as const
                ).map((mode) => {
                  const active = scoreboardMode === mode.id;
                  return (
                    <button
                      key={mode.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setScoreboardMode(mode.id)}
                      className={`h-8 rounded-lg text-[11px] font-extrabold transition-all ${
                        active
                          ? 'bg-[var(--accent)] text-[var(--accent-on)] shadow-xs'
                          : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      {mode.label}
                    </button>
                  );
                })}
              </div>
              <p className="px-1 text-[10.5px] text-[var(--text-muted)]">
                {scoreboardMode === 'support' && !computed.hasSupportData
                  ? t.postMatchSupportUnparsedHint
                  : t.postMatchTapPlayerHint}
              </p>
            </div>

            {/* Radiant & Dire Interactive Scoreboards */}
            {renderTeamScoreboard(
              'THE RADIANT',
              true,
              computed.radiant,
              match.radiant_score,
              computed.teamTotals.radNw,
              computed.teamTotals.radHd,
              match.radiant_win,
            )}
            {renderTeamScoreboard(
              'THE DIRE',
              false,
              computed.dire,
              match.dire_score,
              computed.teamTotals.direNw,
              computed.teamTotals.direHd,
              !match.radiant_win,
            )}
          </div>
        )}

        {/* ==================== TAB 2: GRAPHS & BREAKDOWN ==================== */}
        {activeTab === 'graphs' && (
          <div className="space-y-3">
            {/* 1. Minute-by-Minute Interactive Graph (or Request Parse Banner) */}
            <section className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-subtle)] stash-card-shadow p-3 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-xs font-black uppercase tracking-wider text-[var(--text-primary)] flex items-center gap-1.5">
                  <TrendingUp className="w-3.5 h-3.5 text-[var(--accent)]" />
                  <span>{t.postMatchTabGraphs}</span>
                </h2>

                {(computed.hasGoldAdv ||
                  computed.hasXpAdv ||
                  computed.hasNetWorthCurves) && (
                  <div className="flex items-center gap-1 p-0.5 rounded-lg bg-[var(--bg-inset)] border border-[var(--border-subtle)]">
                    {computed.hasGoldAdv && (
                      <button
                        type="button"
                        onClick={() => setGraphMode('gold')}
                        className={`px-2 py-1 rounded-md text-[10.5px] font-extrabold ${
                          graphMode === 'gold'
                            ? 'bg-[var(--accent)] text-[var(--accent-on)]'
                            : 'text-[var(--text-secondary)]'
                        }`}
                      >
                        {t.postMatchGraphGoldAdv}
                      </button>
                    )}
                    {computed.hasXpAdv && (
                      <button
                        type="button"
                        onClick={() => setGraphMode('xp')}
                        className={`px-2 py-1 rounded-md text-[10.5px] font-extrabold ${
                          graphMode === 'xp'
                            ? 'bg-[var(--accent)] text-[var(--accent-on)]'
                            : 'text-[var(--text-secondary)]'
                        }`}
                      >
                        {t.postMatchGraphXpAdv}
                      </button>
                    )}
                    {computed.hasNetWorthCurves && (
                      <button
                        type="button"
                        onClick={() => setGraphMode('networth')}
                        className={`px-2 py-1 rounded-md text-[10.5px] font-extrabold ${
                          graphMode === 'networth'
                            ? 'bg-[var(--accent)] text-[var(--accent-on)]'
                            : 'text-[var(--text-secondary)]'
                        }`}
                      >
                        {t.postMatchGraphNetWorth}
                      </button>
                    )}
                  </div>
                )}
              </div>

              {computed.hasGoldAdv ||
              computed.hasXpAdv ||
              computed.hasNetWorthCurves ? (
                <>
                  {graphMode === 'networth' && computed.hasNetWorthCurves ? (
                    <PlayerNetWorthChart
                      players={computed.allPlayers}
                      scrubMin={scrubMin}
                      onScrubMin={setScrubMinOverride}
                      focusedSlot={focusedNwSlot}
                      onToggleFocus={(slot) =>
                        setFocusedNwSlot((prev) => (prev === slot ? null : slot))
                      }
                    />
                  ) : (
                    <>
                      <AdvantageSvgChart
                        series={
                          graphMode === 'xp' && computed.hasXpAdv
                            ? match.radiant_xp_adv!
                            : match.radiant_gold_adv!
                        }
                        unitLabel={graphMode === 'xp' ? 'XP' : 'Gold'}
                        scrubMin={scrubMin}
                        onScrubMin={setScrubMinOverride}
                      />
                      {goldPeak && (
                        <div className="grid grid-cols-2 gap-2 text-[11px] tabular-nums">
                          <div className="rounded-xl bg-[#22C55E]/[0.08] border border-[#22C55E]/25 px-2.5 py-1.5 flex items-center justify-between">
                            <span className="text-[var(--text-secondary)] font-semibold">
                              {t.postMatchPeakRadiant}
                            </span>
                            <span dir="ltr" className="font-black text-[#22C55E]">
                              +{formatShortNumber(goldPeak.maxRad)} @ {goldPeak.maxRadMin}m
                            </span>
                          </div>
                          <div className="rounded-xl bg-[#EF4444]/[0.08] border border-[#EF4444]/25 px-2.5 py-1.5 flex items-center justify-between">
                            <span className="text-[var(--text-secondary)] font-semibold">
                              {t.postMatchPeakDire}
                            </span>
                            <span dir="ltr" className="font-black text-[#EF4444]">
                              +{formatShortNumber(goldPeak.maxDire)} @ {goldPeak.maxDireMin}m
                            </span>
                          </div>
                        </div>
                      )}
                    </>
                  )}
                  <p className="text-[10.5px] text-[var(--text-muted)] px-0.5">
                    {t.postMatchGraphScrubHint}
                  </p>
                </>
              ) : (
                <div className="rounded-xl bg-[var(--bg-inset)] border border-[var(--border-subtle)] p-3.5 space-y-2.5">
                  <div className="flex items-start gap-2">
                    <Sparkles className="w-4 h-4 text-[var(--accent)] shrink-0 mt-0.5" />
                    <div className="space-y-1">
                      <h3 className="text-xs font-extrabold text-[var(--text-primary)]">
                        {t.postMatchUnparsedTitle}
                      </h3>
                      <p className="text-[11px] text-[var(--text-secondary)] leading-relaxed">
                        {t.postMatchUnparsedDesc}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={!online || parseState !== 'idle'}
                    onClick={() => void handleRequestParse()}
                    className="h-8.5 px-3 rounded-xl bg-[var(--accent-soft)] border border-[var(--accent-border)] text-xs font-extrabold text-[var(--accent-text)] inline-flex items-center gap-1.5 disabled:opacity-55 active:scale-95 transition-transform"
                  >
                    {parseState === 'loading' ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        <span>{t.postMatchRequestingParseBtn}</span>
                      </>
                    ) : parseState === 'requested' ? (
                      <span>{t.postMatchParseRequestedMsg}</span>
                    ) : (
                      <>
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>{t.postMatchRequestParseBtn}</span>
                      </>
                    )}
                  </button>
                </div>
              )}
            </section>

            {/* 2. Always-Available Team Head-to-Head Comparison */}
            <section className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-subtle)] stash-card-shadow p-3 space-y-2.5">
              <div className="flex items-center justify-between">
                <h2 className="text-xs font-black uppercase tracking-wider text-[var(--text-primary)] flex items-center gap-1.5">
                  <Swords className="w-3.5 h-3.5 text-[var(--accent)]" />
                  <span>{t.postMatchTeamComparisonTitle}</span>
                </h2>
                <div dir="ltr" className="flex items-center gap-2 text-[10px] font-black">
                  <span className="text-[#22C55E]">RADIANT</span>
                  <span className="text-[var(--text-muted)]">vs</span>
                  <span className="text-[#EF4444]">DIRE</span>
                </div>
              </div>

              <div className="space-y-2.5">
                {[
                  {
                    label: t.postMatchNetWorth,
                    rad: computed.teamTotals.radNw,
                    dire: computed.teamTotals.direNw,
                    fmt: formatShortNumber,
                  },
                  {
                    label: t.postMatchHeroDmg,
                    rad: computed.teamTotals.radHd,
                    dire: computed.teamTotals.direHd,
                    fmt: formatShortNumber,
                  },
                  {
                    label: t.postMatchTowerDmg,
                    rad: computed.teamTotals.radTd,
                    dire: computed.teamTotals.direTd,
                    fmt: formatShortNumber,
                  },
                  {
                    label: t.postMatchHealing,
                    rad: computed.teamTotals.radHeal,
                    dire: computed.teamTotals.direHeal,
                    fmt: formatShortNumber,
                  },
                  {
                    label: t.postMatchLastHits,
                    rad: computed.teamTotals.radLh,
                    dire: computed.teamTotals.direLh,
                    fmt: (v: number) => String(v),
                  },
                  {
                    label: t.postMatchKills,
                    rad: match.radiant_score,
                    dire: match.dire_score,
                    fmt: (v: number) => String(v),
                  },
                ].map((row) => {
                  const total = Math.max(1, row.rad + row.dire);
                  const radPct = Math.round((row.rad / total) * 100);
                  return (
                    <div key={row.label} className="space-y-1">
                      <div className="flex items-center justify-between text-[11px] tabular-nums">
                        <span dir="ltr" className="font-extrabold text-[#22C55E]">
                          {row.fmt(row.rad)}
                        </span>
                        <span className="text-[10.5px] font-bold text-[var(--text-secondary)]">
                          {row.label}
                        </span>
                        <span dir="ltr" className="font-extrabold text-[#EF4444]">
                          {row.fmt(row.dire)}
                        </span>
                      </div>
                      <div
                        dir="ltr"
                        className="h-2 rounded-full bg-[var(--bg-inset)] overflow-hidden flex gap-0.5"
                      >
                        <div
                          className="h-full bg-[#22C55E] rounded-l-full"
                          style={{ width: `${radPct}%` }}
                        />
                        <div
                          className="h-full bg-[#EF4444] rounded-r-full flex-1"
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* 3. Interactive 10-Player Metric Breakdown */}
            <section className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-subtle)] stash-card-shadow p-3 space-y-2.5">
              <h2 className="text-xs font-black uppercase tracking-wider text-[var(--text-primary)] flex items-center gap-1.5">
                <BarChart3 className="w-3.5 h-3.5 text-[var(--accent)]" />
                <span>{t.postMatchPlayerRankingTitle}</span>
              </h2>

              <div className="flex items-center gap-1 overflow-x-auto no-scrollbar pb-0.5">
                {(
                  [
                    { id: 'heroDamage', label: t.postMatchHeroDmg },
                    { id: 'netWorth', label: t.postMatchNetWorth },
                    { id: 'towerDamage', label: t.postMatchTowerDmg },
                    { id: 'gpm', label: 'GPM' },
                    { id: 'xpm', label: 'XPM' },
                    { id: 'healing', label: t.postMatchHealing },
                    { id: 'kda', label: 'KDA' },
                  ] as const
                ).map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setRankMetric(m.id)}
                    className={`shrink-0 h-7 px-2.5 rounded-lg border text-[11px] font-extrabold transition-colors ${
                      rankMetric === m.id
                        ? 'bg-[var(--accent)] border-[var(--accent)] text-[var(--accent-on)]'
                        : 'bg-[var(--bg-inset)] border-[var(--border-subtle)] text-[var(--text-secondary)]'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>

              <div className="space-y-1.5">
                {rankedPlayers.map(({ player, value, pct }, idx) => (
                  <div
                    key={player.raw.player_slot}
                    className="relative rounded-xl bg-[var(--bg-inset)] border border-[var(--border-subtle)] px-2.5 py-1.5 flex items-center gap-2 overflow-hidden"
                  >
                    <div
                      className="absolute inset-y-0 start-0 pointer-events-none"
                      style={{
                        width: `${pct}%`,
                        backgroundColor: player.isRadiant
                          ? 'rgba(34,197,94,0.16)'
                          : 'rgba(239,68,68,0.16)',
                      }}
                    />
                    <span
                      dir="ltr"
                      className="relative w-4 text-[10px] font-black text-[var(--text-muted)] tabular-nums shrink-0"
                    >
                      {idx + 1}
                    </span>
                    <div className="relative w-9 h-6 rounded overflow-hidden border border-white/10 shrink-0">
                      {player.heroIcon && (
                        <img
                          src={player.heroIcon}
                          alt={player.heroName}
                          className="w-full h-full object-cover"
                        />
                      )}
                    </div>
                    <div className="relative flex-1 min-w-0">
                      <div className="text-xs font-bold text-[var(--text-primary)] truncate">
                        {player.displayName}
                      </div>
                      <div
                        dir="ltr"
                        className="text-[9.5px] text-[var(--text-secondary)] truncate"
                      >
                        {player.heroName}
                      </div>
                    </div>
                    <span
                      dir="ltr"
                      className={`relative text-xs font-black tabular-nums shrink-0 ${
                        player.isRadiant ? 'text-[#22C55E]' : 'text-[#EF4444]'
                      }`}
                    >
                      {rankMetric === 'kda'
                        ? value.toFixed(2)
                        : rankMetric === 'gpm' || rankMetric === 'xpm'
                          ? Math.round(value)
                          : formatShortNumber(value)}
                    </span>
                  </div>
                ))}
              </div>
            </section>
          </div>
        )}

        {/* ==================== TAB 3: MAP, DRAFT & TIMELINE ==================== */}
        {activeTab === 'map' && (
          <div className="space-y-3">
            {/* 1. Live Structure Minimap + Lane-by-Lane Tower & Barracks Status */}
            <section className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-subtle)] stash-card-shadow p-3 space-y-3">
              <h2 className="text-xs font-black uppercase tracking-wider text-[var(--text-primary)] flex items-center gap-1.5">
                <Shield className="w-3.5 h-3.5 text-[var(--accent)]" />
                <span>{t.postMatchStructuresTitle}</span>
              </h2>

              <div className="flex flex-col sm:flex-row items-center justify-around gap-3">
                <MatchMinimap
                  towerStatusRadiant={match.tower_status_radiant}
                  towerStatusDire={match.tower_status_dire}
                  barracksStatusRadiant={match.barracks_status_radiant}
                  barracksStatusDire={match.barracks_status_dire}
                  radiantWin={match.radiant_win}
                  size={232}
                />

                {/* Lane-by-Lane Breakdown */}
                <div className="w-full sm:flex-1 space-y-2">
                  {[
                    {
                      title: 'RADIANT',
                      color: '#22C55E',
                      tMask: match.tower_status_radiant,
                      bMask: match.barracks_status_radiant,
                    },
                    {
                      title: 'DIRE',
                      color: '#EF4444',
                      tMask: match.tower_status_dire,
                      bMask: match.barracks_status_dire,
                    },
                  ].map((side) => (
                    <div
                      key={side.title}
                      className="rounded-xl bg-[var(--bg-inset)] border border-[var(--border-subtle)] p-2.5 space-y-1.5"
                    >
                      <div
                        dir="ltr"
                        className="text-[10px] font-black uppercase tracking-wider"
                        style={{ color: side.color }}
                      >
                        {side.title}
                      </div>
                      <div className="grid grid-cols-3 gap-1.5 text-[10px]">
                        {[
                          {
                            lane: t.postMatchLaneTop,
                            tBits: [0, 1, 2],
                            bBits: [0, 1],
                          },
                          {
                            lane: t.postMatchLaneMid,
                            tBits: [3, 4, 5],
                            bBits: [2, 3],
                          },
                          {
                            lane: t.postMatchLaneBot,
                            tBits: [6, 7, 8],
                            bBits: [4, 5],
                          },
                        ].map((ln) => (
                          <div
                            key={ln.lane}
                            className="rounded-lg bg-[var(--bg-card)] border border-[var(--border-subtle)] px-2 py-1.5 space-y-1"
                          >
                            <div className="font-bold text-[var(--text-secondary)]">
                              {ln.lane}
                            </div>
                            <div dir="ltr" className="flex items-center gap-1">
                              {ln.tBits.map((bit, i) => {
                                const up = isStructureStanding(side.tMask, bit);
                                return (
                                  <span
                                    key={bit}
                                    title={`T${i + 1}`}
                                    className="w-2.5 h-2.5 rounded-full border"
                                    style={{
                                      backgroundColor: up
                                        ? side.color
                                        : 'transparent',
                                      borderColor: up
                                        ? side.color
                                        : 'var(--border-strong)',
                                      opacity: up ? 1 : 0.4,
                                    }}
                                  />
                                );
                              })}
                              <span className="w-px h-2.5 bg-[var(--border-subtle)] mx-0.5" />
                              {ln.bBits.map((bit) => {
                                const up = isStructureStanding(side.bMask, bit);
                                return (
                                  <span
                                    key={bit}
                                    title="Barracks"
                                    className="w-2 h-2 rounded-[2px] border"
                                    style={{
                                      backgroundColor: up
                                        ? side.color
                                        : 'transparent',
                                      borderColor: up
                                        ? side.color
                                        : 'var(--border-strong)',
                                      opacity: up ? 1 : 0.4,
                                    }}
                                  />
                                );
                              })}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </section>

            {/* 2. Interactive Draft Picks & Bans */}
            <section className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-subtle)] stash-card-shadow p-3 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-xs font-black uppercase tracking-wider text-[var(--text-primary)] flex items-center gap-1.5">
                  <Swords className="w-3.5 h-3.5 text-[var(--accent)]" />
                  <span>{t.postMatchDraftPicksTitle}</span>
                </h2>
                <span className="text-[10px] text-[var(--text-muted)]">
                  {t.tierTapHeroHint}
                </span>
              </div>

              {computed.picks.length > 0 ? (
                <div className="space-y-3">
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5">
                    {computed.picks.map((pick) => {
                      const isRad = pick.team === 0;
                      return (
                        <button
                          key={`pick-${pick.num}`}
                          type="button"
                          onClick={() => {
                            if (
                              onSelectHeroSlug &&
                              pick.hero.shortName &&
                              !pick.hero.shortName.startsWith('hero_')
                            ) {
                              onSelectHeroSlug(pick.hero.shortName);
                            }
                          }}
                          className={`rounded-xl bg-[var(--bg-inset)] border p-1.5 flex items-center gap-2 text-start active:scale-95 transition-transform ${
                            isRad
                              ? 'border-[#22C55E]/35 hover:border-[#22C55E]/70'
                              : 'border-[#EF4444]/35 hover:border-[#EF4444]/70'
                          }`}
                        >
                          <span
                            dir="ltr"
                            className={`w-5 h-5 rounded-md text-[10px] font-black tabular-nums flex items-center justify-center shrink-0 ${
                              isRad
                                ? 'bg-[#22C55E]/18 text-[#22C55E]'
                                : 'bg-[#EF4444]/18 text-[#EF4444]'
                            }`}
                          >
                            {pick.num}
                          </span>
                          <div className="w-9 h-6 rounded overflow-hidden border border-white/10 shrink-0">
                            {pick.hero.iconUrl && (
                              <img
                                src={pick.hero.iconUrl}
                                alt={pick.hero.name}
                                className="w-full h-full object-cover"
                              />
                            )}
                          </div>
                          <div className="min-w-0 flex-1">
                            <div
                              dir="ltr"
                              className="text-[11px] font-bold text-[var(--text-primary)] truncate leading-tight"
                            >
                              {pick.hero.name}
                            </div>
                            <div
                              dir="ltr"
                              className={`text-[9px] font-extrabold uppercase ${
                                isRad ? 'text-[#22C55E]' : 'text-[#EF4444]'
                              }`}
                            >
                              {isRad ? 'Radiant' : 'Dire'}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {computed.bans.length > 0 && (
                    <div className="space-y-1.5 pt-2 border-t border-[var(--border-subtle)]">
                      <div className="text-[10.5px] font-extrabold uppercase tracking-wider text-[var(--text-secondary)]">
                        {t.postMatchDraftBansTitle} ({computed.bans.length})
                      </div>
                      <div
                        dir="ltr"
                        className="flex flex-wrap items-center gap-1.5"
                      >
                        {computed.bans.map((ban) => (
                          <button
                            key={`ban-${ban.num}`}
                            type="button"
                            onClick={() => {
                              if (
                                onSelectHeroSlug &&
                                ban.hero.shortName &&
                                !ban.hero.shortName.startsWith('hero_')
                              ) {
                                onSelectHeroSlug(ban.hero.shortName);
                              }
                            }}
                            title={`Ban #${ban.num}: ${ban.hero.name}`}
                            className={`relative w-11 h-7 rounded-md overflow-hidden border opacity-75 hover:opacity-100 active:scale-95 transition-all ${
                              ban.team === 0
                                ? 'border-[#22C55E]/40'
                                : 'border-[#EF4444]/40'
                            }`}
                          >
                            {ban.hero.iconUrl && (
                              <img
                                src={ban.hero.iconUrl}
                                alt={ban.hero.name}
                                className="w-full h-full object-cover grayscale-[65%]"
                              />
                            )}
                            <span className="absolute inset-0 bg-gradient-to-tr from-transparent via-[#EF4444]/50 to-transparent pointer-events-none" />
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <p className="text-xs text-[var(--text-muted)]">
                  {t.postMatchDraftEmpty}
                </p>
              )}
            </section>

            {/* 3. Match Events & Teamfights Timeline (when parsed) */}
            {(Array.isArray(match.objectives) && match.objectives.length > 0) ||
            (Array.isArray(match.teamfights) && match.teamfights.length > 0) ? (
              <section className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-subtle)] stash-card-shadow p-3 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-xs font-black uppercase tracking-wider text-[var(--text-primary)] flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-[var(--accent)]" />
                    <span>{t.postMatchTimelineTitle}</span>
                  </h2>
                  <div className="flex items-center gap-1 p-0.5 rounded-lg bg-[var(--bg-inset)] border border-[var(--border-subtle)]">
                    {(
                      [
                        { id: 'all', label: t.postMatchTimelineAll },
                        { id: 'objectives', label: t.postMatchTimelineObjectives },
                        { id: 'teamfights', label: t.postMatchTimelineTeamfights },
                      ] as const
                    ).map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => setTimelineFilter(f.id)}
                        className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                          timelineFilter === f.id
                            ? 'bg-[var(--accent)] text-[var(--accent-on)]'
                            : 'text-[var(--text-secondary)]'
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5 max-h-[380px] overflow-y-auto pe-0.5">
                  {timelineEvents.map((ev, idx) => {
                    if (ev.kind === 'teamfight') {
                      const radWon = ev.tf.radiantGoldDelta >= 0;
                      return (
                        <div
                          key={`tf-${idx}`}
                          className="timeline-row-perf rounded-xl bg-[var(--bg-inset)] border border-[var(--accent-border)]/45 px-2.5 py-2 flex items-center justify-between gap-2 text-xs"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <span
                              dir="ltr"
                              className="px-1.5 py-0.5 rounded bg-[var(--bg-card)] border border-[var(--border-subtle)] text-[10.5px] font-black text-[var(--text-primary)] tabular-nums shrink-0"
                            >
                              {formatClockSigned(ev.tf.start)}
                            </span>
                            <Swords className="w-3.5 h-3.5 text-[var(--accent)] shrink-0" />
                            <span className="font-bold text-[var(--text-primary)] truncate">
                              Teamfight · {t.postMatchTeamfightDeaths(ev.tf.deaths)}
                            </span>
                          </div>
                          <span
                            dir="ltr"
                            className={`text-[11px] font-black tabular-nums shrink-0 ${
                              radWon ? 'text-[#22C55E]' : 'text-[#EF4444]'
                            }`}
                          >
                            {radWon ? 'Rad' : 'Dire'} +
                            {formatShortNumber(Math.abs(ev.tf.radiantGoldDelta))}
                          </span>
                        </div>
                      );
                    }

                    const obj = ev.obj;
                    const actor =
                      typeof obj.player_slot === 'number'
                        ? computed.playerBySlot.get(obj.player_slot)
                        : null;
                    let label = obj.type;
                    if (obj.type === 'CHAT_MESSAGE_FIRSTBLOOD') {
                      label = 'First Blood';
                    } else if (obj.type === 'CHAT_MESSAGE_ROSHAN_KILL') {
                      label = `${obj.team === 2 ? 'Radiant' : obj.team === 3 ? 'Dire' : ''} Roshan Slain`.trim();
                    } else if (obj.type === 'CHAT_MESSAGE_AEGIS') {
                      label = 'Aegis Picked Up';
                    } else if (obj.type === 'CHAT_MESSAGE_MINIBOSS_KILL') {
                      label = 'Tormentor Destroyed';
                    } else if (
                      obj.type === 'building_kill' &&
                      typeof obj.key === 'string'
                    ) {
                      label = `${formatBuildingKey(obj.key)} Destroyed`;
                    }

                    return (
                      <div
                        key={`obj-${idx}`}
                        className="timeline-row-perf rounded-xl bg-[var(--bg-inset)] border border-[var(--border-subtle)] px-2.5 py-1.5 flex items-center gap-2 text-xs"
                      >
                        <span
                          dir="ltr"
                          className="px-1.5 py-0.5 rounded bg-[var(--bg-card)] border border-[var(--border-subtle)] text-[10.5px] font-extrabold text-[var(--text-secondary)] tabular-nums shrink-0"
                        >
                          {formatClockSigned(obj.time)}
                        </span>
                        {actor?.heroIcon && (
                          <img
                            src={actor.heroIcon}
                            alt={actor.heroName}
                            className="w-7 h-4.5 rounded object-cover border border-white/10 shrink-0"
                          />
                        )}
                        <span
                          dir="ltr"
                          className="text-[11.5px] font-bold text-[var(--text-primary)] truncate"
                        >
                          {label}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </section>
            ) : null}
          </div>
        )}

        {/* ==================== TAB 4: FULL MATCH SKILL & ITEM BUILDS ==================== */}
        {activeTab === 'builds' && (
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1 p-0.5 rounded-xl bg-[var(--bg-inset)] border border-[var(--border-subtle)]">
                {(
                  [
                    { id: 'all', label: t.postMatchAllPlayers },
                    { id: 'radiant', label: t.postMatchRadiant },
                    { id: 'dire', label: t.postMatchDire },
                  ] as const
                ).map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setBuildsTeamFilter(f.id)}
                    className={`h-7 px-2.5 rounded-lg text-[11px] font-extrabold ${
                      buildsTeamFilter === f.id
                        ? 'bg-[var(--accent)] text-[var(--accent-on)]'
                        : 'text-[var(--text-secondary)]'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
              <span className="text-[10.5px] text-[var(--text-muted)]">
                {t.postMatchBuildsCompareHint}
              </span>
            </div>

            {(buildsTeamFilter === 'all'
              ? [...computed.radiant, ...computed.dire]
              : buildsTeamFilter === 'radiant'
                ? computed.radiant
                : computed.dire
            ).map((p) => {
              const steps = resolvePlayerSkillSteps(p, constants);
              return (
                <section
                  key={p.raw.player_slot}
                  className="match-build-card-perf rounded-2xl bg-[var(--bg-card)] border border-[var(--border-subtle)] stash-card-shadow p-3 space-y-2.5"
                >
                  {/* Player Header */}
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className={`w-1 h-8 rounded-full shrink-0 ${
                          p.isRadiant ? 'bg-[#22C55E]' : 'bg-[#EF4444]'
                        }`}
                      />
                      <div className="w-11 h-7 rounded-md overflow-hidden bg-black/50 border border-[var(--border-subtle)] shrink-0">
                        {p.heroIcon && (
                          <img
                            src={p.heroIcon}
                            alt={p.heroName}
                            className="w-full h-full object-cover"
                          />
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span
                            dir="ltr"
                            className="text-xs font-extrabold text-[var(--text-primary)] truncate"
                          >
                            {p.heroName}
                          </span>
                          <span
                            dir="ltr"
                            className="text-[10.5px] font-bold text-[var(--text-secondary)] tabular-nums"
                          >
                            {p.raw.kills}/{p.raw.deaths}/{p.raw.assists}
                          </span>
                        </div>
                        <div className="text-[10px] text-[var(--text-muted)] truncate">
                          {p.displayName} ·{' '}
                          <span dir="ltr" className="text-[#FBBF24] font-bold">
                            {formatShortNumber(p.netWorth)}
                          </span>
                        </div>
                      </div>
                    </div>

                    {onSelectHeroSlug &&
                      p.heroShort &&
                      !p.heroShort.startsWith('hero_') && (
                        <button
                          type="button"
                          onClick={() => onSelectHeroSlug(p.heroShort)}
                          className="h-7 px-2 rounded-lg bg-[var(--accent-soft)] border border-[var(--accent-border)] text-[10.5px] font-extrabold text-[var(--accent-text)] inline-flex items-center gap-1 shrink-0 active:scale-95 transition-transform"
                        >
                          <BookOpen className="w-3 h-3" />
                          <span>{t.postMatchViewHeroBuild}</span>
                        </button>
                      )}
                  </div>

                  {/* Item Build Row (Timeline if parsed, else Final Items) */}
                  <div
                    dir="ltr"
                    className="flex items-center gap-1.5 overflow-x-auto no-scrollbar"
                  >
                    {Array.isArray(p.raw.purchase_log) &&
                    p.raw.purchase_log.length > 0
                      ? p.raw.purchase_log.map((entry, idx) => (
                          <div
                            key={`${entry.key}-${idx}`}
                            className="shrink-0 flex flex-col items-center gap-0.5"
                          >
                            <SmallItemIcon
                              slug={entry.key}
                              sizeClass="w-8 h-[23px]"
                            />
                            <span className="text-[8px] font-bold text-[var(--text-muted)] tabular-nums">
                              {Math.round(entry.time / 60)}m
                            </span>
                          </div>
                        ))
                      : p.mainItems.map((slug, idx) => (
                          <SmallItemIcon
                            key={`final-${idx}-${slug ?? 'empty'}`}
                            slug={slug}
                            sizeClass="w-9 h-[26px]"
                          />
                        ))}
                  </div>

                  {/* Skill Order Strip */}
                  {steps.length > 0 ? (
                    <SkillOrderStrip steps={steps} />
                  ) : (
                    <p className="text-[10.5px] text-[var(--text-muted)] flex items-center gap-1">
                      <Eye className="w-3 h-3 opacity-60" />
                      <span>{t.postMatchNoSkillOrder}</span>
                    </p>
                  )}
                </section>
              );
            })}
          </div>
        )}
      </div>

      {/* Fixed One-Handed Bottom Post-Match Navigation Dock */}
      <nav
        aria-label="Post-match sections"
        style={{ backgroundColor: 'var(--bg-nav)' }}
        className="fixed bottom-0 inset-x-0 z-30 backdrop-blur-md border-t border-[var(--border-strong)] pb-[var(--safe-area-inset-bottom,env(safe-area-inset-bottom,0px))]"
      >
        <div
          role="tablist"
          aria-label="Post-match tabs"
          className="max-w-4xl mx-auto px-2 py-1.5 grid grid-cols-4 gap-1"
        >
          {navTabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => handleSelectTab(tab.id)}
                className={`min-h-[44px] px-1 py-1 rounded-lg border flex flex-col items-center justify-center gap-1 transition-transform active:scale-95 ${
                  isActive
                    ? 'bg-[var(--accent-soft)] border-[var(--accent-border)] text-[var(--accent-text)] shadow-xs'
                    : 'bg-transparent border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="text-[10px] font-bold leading-none whitespace-nowrap">
                  {tab.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
});
