import { forwardRef, memo, useMemo, useState } from 'react';
import { Award, Coins, Crown, Flame, Shield, Swords } from 'lucide-react';
import type { HeroBuild } from '../types/builds';
import type {
  OpenDotaConstants,
  OpenDotaMatchDetail,
  OpenDotaMatchPlayer,
} from '../types/matches';
import {
  computeAverageRankTier,
  formatGameModeLabel,
  formatMatchDuration,
  formatPatchLabel,
  formatRankTier,
  formatShortNumber,
  getItemIconUrl,
  getPlayerNetWorth,
  getPlayerTotalGold,
  hasAghanimsScepter,
  hasAghanimsShard,
  isRadiantSlot,
  resolveHeroMeta,
  resolveItemSlug,
  toCorsSafeImageUrl,
} from '../services/opendota';
import { MatchMinimap } from './MatchMinimap';

interface MatchPosterProps {
  match: OpenDotaMatchDetail;
  datasetHeroes?: HeroBuild[] | null;
  constants?: OpenDotaConstants | null;
  highlightAccountId?: number | null;
}

const PosterImg = memo(function PosterImg({
  rawUrl,
  alt,
  className,
  fallbackText,
}: {
  rawUrl: string;
  alt: string;
  className: string;
  fallbackText?: string;
}) {
  const [step, setStep] = useState<'proxy' | 'direct' | 'failed'>(
    rawUrl ? 'proxy' : 'failed',
  );

  if (step === 'failed' || !rawUrl) {
    return (
      <div
        className={`${className} bg-[#0D1119] flex items-center justify-center text-[9px] font-bold text-[#64748B] select-none`}
      >
        {fallbackText ?? ''}
      </div>
    );
  }

  const src = step === 'proxy' ? toCorsSafeImageUrl(rawUrl) : rawUrl;
  return (
    <img
      src={src}
      alt={alt}
      crossOrigin="anonymous"
      loading="eager"
      decoding="sync"
      onError={() =>
        setStep((prev) => (prev === 'proxy' ? 'direct' : 'failed'))
      }
      className={className}
    />
  );
});

function AghsScepterBadge({ active }: { active: boolean }) {
  return (
    <span
      title={active ? "Aghanim's Scepter" : "No Aghanim's Scepter"}
      className={`inline-flex items-center justify-center w-[20px] h-[20px] rounded-md border ${
        active
          ? 'bg-[#38BDF8]/18 border-[#38BDF8]/60 text-[#7DD3FC] shadow-[0_0_8px_rgba(56,189,248,0.35)]'
          : 'bg-[#0B0E14] border-white/[0.06] text-[#334155]'
      }`}
    >
      <svg viewBox="0 0 16 16" className="w-3 h-3" fill="none">
        <path
          d="M8 1.5L10.4 4.8L8 8.2L5.6 4.8L8 1.5Z"
          fill="currentColor"
          fillOpacity={active ? 0.95 : 0.45}
        />
        <path
          d="M8 8.2V14.5M5.8 11.2H10.2"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
      </svg>
    </span>
  );
}

function AghsShardBadge({ active }: { active: boolean }) {
  return (
    <span
      title={active ? "Aghanim's Shard" : "No Aghanim's Shard"}
      className={`inline-flex items-center justify-center w-[20px] h-[20px] rounded-md border ${
        active
          ? 'bg-[#60A5FA]/18 border-[#60A5FA]/60 text-[#93C5FD] shadow-[0_0_8px_rgba(96,165,250,0.35)]'
          : 'bg-[#0B0E14] border-white/[0.06] text-[#334155]'
      }`}
    >
      <svg viewBox="0 0 16 16" className="w-3 h-3" fill="none">
        <path
          d="M8 2L12.5 8L8 14L3.5 8L8 2Z"
          fill="currentColor"
          fillOpacity={active ? 0.95 : 0.4}
        />
        <path
          d="M8 4.4L10.3 8L8 11.6L5.7 8L8 4.4Z"
          fill="#0B0E14"
          fillOpacity={active ? 0.35 : 0.6}
        />
      </svg>
    </span>
  );
}

interface EnrichedPlayer {
  raw: OpenDotaMatchPlayer;
  isRadiant: boolean;
  heroName: string;
  heroShort: string;
  heroIcon: string;
  displayName: string;
  netWorth: number;
  totalGold: number;
  heroDamage: number;
  towerDamage: number;
  kdaRatio: number;
  mainItems: (string | null)[];
  backpackItems: (string | null)[];
  neutralItem: string | null;
  hasScepter: boolean;
  hasShard: boolean;
}

const PlayerCard = memo(function PlayerCard({
  player,
  isHighlighted,
}: {
  player: EnrichedPlayer;
  isHighlighted: boolean;
}) {
  const accentBar = player.isRadiant ? 'bg-[#22C55E]' : 'bg-[#EF4444]';
  const borderClass = isHighlighted
    ? player.isRadiant
      ? 'border-[#22C55E]/70 bg-[#151D26]'
      : 'border-[#EF4444]/70 bg-[#1E161C]'
    : 'border-white/[0.08] bg-[#131822]';

  return (
    <div
      className={`relative rounded-xl border ${borderClass} p-2 flex flex-col justify-between h-full overflow-hidden`}
    >
      {/* Top 2px team accent */}
      <div className={`absolute top-0 inset-x-0 h-[2px] ${accentBar} opacity-85`} />

      {/* Hero Portrait + Level Badge */}
      <div>
        <div className="relative w-full h-[84px] rounded-lg overflow-hidden bg-[#0B0E14] border border-white/[0.08]">
          <PosterImg
            rawUrl={player.heroIcon}
            alt={player.heroName}
            fallbackText={player.heroShort.slice(0, 3).toUpperCase()}
            className="w-full h-full object-cover"
          />
          <div
            className="absolute inset-x-0 bottom-0 h-8 pointer-events-none"
            style={{
              background:
                'linear-gradient(to top, rgba(11,14,20,0.92), rgba(11,14,20,0))',
            }}
          />
          <span className="absolute bottom-1 left-1.5 text-[10px] font-bold text-[#CBD5E1] truncate max-w-[82px]">
            {player.heroName}
          </span>
          <span className="absolute bottom-1 right-1 px-1.5 py-0.5 rounded bg-[#0B0E14]/90 border border-white/15 text-[10px] font-extrabold text-[#F8FAFC] tabular-nums leading-none">
            Lv {player.raw.level}
          </span>
        </div>

        {/* Player Name */}
        <div className="mt-1.5 flex items-center justify-between gap-1">
          <span
            className={`text-[12px] font-bold truncate leading-tight ${
              player.displayName === 'Private Acc'
                ? 'text-[#64748B] italic font-medium'
                : isHighlighted
                  ? 'text-[#F8FAFC]'
                  : 'text-[#E2E8F0]'
            }`}
          >
            {player.displayName}
          </span>
        </div>

        {/* Net Worth & LH/DN */}
        <div className="mt-1.5 rounded-lg bg-[#0B0E14]/90 border border-white/[0.06] px-2 py-1 flex items-center justify-between tabular-nums">
          <div className="flex items-center gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-[#F59E0B] shrink-0" />
            <span className="text-[12px] font-extrabold text-[#FDE68A] leading-none">
              {formatShortNumber(player.netWorth)}
            </span>
          </div>
          <div className="text-[10.5px] font-semibold text-[#94A3B8] leading-none">
            <span className="text-[#E2E8F0]">{player.raw.last_hits}</span>
            <span className="text-[#475569] mx-0.5">/</span>
            <span>{player.raw.denies}</span>
          </div>
        </div>
      </div>

      {/* 3x2 Main Inventory Items */}
      <div className="mt-2 grid grid-cols-3 gap-1">
        {player.mainItems.map((slug, idx) => (
          <div
            key={`main-${idx}-${slug ?? 'empty'}`}
            className="h-[36px] rounded-[5px] overflow-hidden bg-[#0B0E14] border border-white/[0.08]"
          >
            {slug ? (
              <PosterImg
                rawUrl={getItemIconUrl(slug)}
                alt={slug}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full bg-[#0A0D13]" />
            )}
          </div>
        ))}
      </div>

      {/* Bottom Row: 3 Dimmed Backpack Slots + Circular Neutral Slot + Aghs/Shard */}
      <div className="mt-2 pt-2 border-t border-white/[0.06] flex items-center justify-between gap-1.5">
        <div className="flex flex-col gap-1.5">
          {/* 3 smaller slightly dimmed backpack slots */}
          <div className="flex items-center gap-1">
            {player.backpackItems.map((slug, idx) => (
              <div
                key={`bp-${idx}-${slug ?? 'empty'}`}
                className="w-[26px] h-[19px] rounded-[4px] overflow-hidden bg-[#0B0E14] border border-white/[0.06] opacity-60"
              >
                {slug ? (
                  <PosterImg
                    rawUrl={getItemIconUrl(slug)}
                    alt={slug}
                    className="w-full h-full object-cover grayscale-[20%]"
                  />
                ) : (
                  <div className="w-full h-full bg-[#090C11]" />
                )}
              </div>
            ))}
          </div>

          {/* Aghanim's Scepter & Shard indicators */}
          <div className="flex items-center gap-1.5">
            <AghsScepterBadge active={player.hasScepter} />
            <AghsShardBadge active={player.hasShard} />
            <span className="text-[10px] font-bold tabular-nums text-[#94A3B8] ml-0.5">
              {player.raw.kills}/{player.raw.deaths}/{player.raw.assists}
            </span>
          </div>
        </div>

        {/* Distinct circular Neutral Item slot */}
        <div className="w-[38px] h-[38px] rounded-full overflow-hidden bg-[#0B0E14] border-2 border-[#38BDF8]/40 shadow-[0_0_10px_rgba(56,189,248,0.16)] shrink-0">
          {player.neutralItem ? (
            <PosterImg
              rawUrl={getItemIconUrl(player.neutralItem)}
              alt={player.neutralItem}
              className="w-full h-full object-cover scale-110"
            />
          ) : (
            <div className="w-full h-full bg-[#0A0D13] flex items-center justify-center text-[8px] font-bold text-[#334155]">
              N
            </div>
          )}
        </div>
      </div>
    </div>
  );
});

export const MatchPoster = forwardRef<HTMLDivElement, MatchPosterProps>(
  function MatchPoster(
    { match, datasetHeroes, constants, highlightAccountId },
    ref,
  ) {
    const {
      radiantPlayers,
      direPlayers,
      radiantTowerRanked,
      direTowerRanked,
      maxTowerDamage,
      radiantHeroDmgRanked,
      direHeroDmgRanked,
      maxHeroDamage,
      radiantTotalGold,
      direTotalGold,
      draftPicks,
      highlights,
      avgRankInfo,
      patchLabel,
      modeLabel,
    } = useMemo(() => {
      const enriched: EnrichedPlayer[] = match.players.map((raw) => {
        const hero = resolveHeroMeta(raw.hero_id, datasetHeroes, constants);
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

        return {
          raw,
          isRadiant: isRadiantSlot(raw.player_slot),
          heroName: hero.name,
          heroShort: hero.shortName,
          heroIcon: hero.iconUrl,
          displayName: raw.name?.trim() || raw.personaname?.trim() || 'Private Acc',
          netWorth: getPlayerNetWorth(raw, match.duration),
          totalGold: getPlayerTotalGold(raw, match.duration),
          heroDamage: Number(raw.hero_damage ?? 0),
          towerDamage: Number(raw.tower_damage ?? 0),
          kdaRatio: (raw.kills + raw.assists) / Math.max(1, raw.deaths),
          mainItems: mainIds.map((id) => resolveItemSlug(id, constants)),
          backpackItems: bpIds.map((id) => resolveItemSlug(id, constants)),
          neutralItem: resolveItemSlug(neutralId, constants),
          hasScepter: hasAghanimsScepter(raw),
          hasShard: hasAghanimsShard(raw),
        };
      });

      const rad = enriched
        .filter((p) => p.isRadiant)
        .sort((a, b) => a.raw.player_slot - b.raw.player_slot);
      const dire = enriched
        .filter((p) => !p.isRadiant)
        .sort((a, b) => a.raw.player_slot - b.raw.player_slot);

      const radTd = [...rad].sort((a, b) => b.towerDamage - a.towerDamage);
      const direTd = [...dire].sort((a, b) => b.towerDamage - a.towerDamage);
      const maxTd = Math.max(
        1,
        ...enriched.map((p) => p.towerDamage),
      );

      const radHd = [...rad].sort((a, b) => b.heroDamage - a.heroDamage);
      const direHd = [...dire].sort((a, b) => b.heroDamage - a.heroDamage);
      const maxHd = Math.max(
        1,
        ...enriched.map((p) => p.heroDamage),
      );

      const radGold = rad.reduce((acc, p) => acc + p.totalGold, 0);
      const direGold = dire.reduce((acc, p) => acc + p.totalGold, 0);

      const picks = Array.isArray(match.picks_bans)
        ? match.picks_bans
            .filter((pb) => pb.is_pick && pb.hero_id > 0)
            .sort((a, b) => a.order - b.order)
            .slice(0, 10)
            .map((pb, idx) => ({
              pickNumber: idx + 1,
              team: pb.team,
              hero: resolveHeroMeta(pb.hero_id, datasetHeroes, constants),
            }))
        : [];

      const topHeroDmg = [...enriched].sort(
        (a, b) => b.heroDamage - a.heroDamage,
      )[0];
      const topTowerDmg = [...enriched].sort(
        (a, b) => b.towerDamage - a.towerDamage,
      )[0];
      const topKda = [...enriched].sort((a, b) => b.kdaRatio - a.kdaRatio)[0];

      const avgTier =
        match.average_rank ?? computeAverageRankTier(match.players);

      return {
        radiantPlayers: rad,
        direPlayers: dire,
        radiantTowerRanked: radTd,
        direTowerRanked: direTd,
        maxTowerDamage: maxTd,
        radiantHeroDmgRanked: radHd,
        direHeroDmgRanked: direHd,
        maxHeroDamage: maxHd,
        radiantTotalGold: radGold,
        direTotalGold: direGold,
        draftPicks: picks,
        highlights: {
          goldLeader: radGold >= direGold ? 'Radiant' : 'Dire',
          goldLead: Math.abs(radGold - direGold),
          topHeroDmg,
          topTowerDmg,
          topKda,
        },
        avgRankInfo: formatRankTier(avgTier),
        patchLabel: formatPatchLabel(match.patch, constants),
        modeLabel: formatGameModeLabel(match.game_mode, match.lobby_type),
      };
    }, [match, datasetHeroes, constants]);

    const totalGoldSum = Math.max(1, radiantTotalGold + direTotalGold);
    const radGoldPct = Math.round((radiantTotalGold / totalGoldSum) * 100);
    const direGoldPct = 100 - radGoldPct;
    const goldDiff = Math.abs(radiantTotalGold - direTotalGold);
    const radAheadGold = radiantTotalGold >= direTotalGold;

    return (
      <div
        ref={ref}
        dir="ltr"
        className="w-[1600px] h-[900px] bg-[#0B0E14] text-[#F8FAFC] p-5 flex flex-col gap-3.5 select-none overflow-hidden relative"
        style={{
          width: 1600,
          height: 900,
          fontFamily:
            'Inter, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
        }}
      >
        {/* Subtle broadcast ambient lighting */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              'radial-gradient(520px circle at 10% 0%, rgba(34,197,94,0.08), transparent 65%), radial-gradient(520px circle at 90% 0%, rgba(239,68,68,0.08), transparent 65%)',
          }}
        />

        {/* ==================== 1. TOP BROADCAST HEADER ==================== */}
        <header className="relative h-[86px] shrink-0 rounded-2xl bg-[#131822] border border-white/[0.08] px-6 flex items-center justify-between overflow-hidden">
          {/* Radiant Left Side */}
          <div className="flex items-center gap-5 w-[440px]">
            <div className="flex flex-col">
              <span className="text-[11px] font-extrabold uppercase tracking-[0.22em] text-[#22C55E]">
                THE RADIANT
              </span>
              <span className="text-[44px] font-black leading-none tracking-tight text-[#F8FAFC] tabular-nums">
                {match.radiant_score}
              </span>
            </div>
            {match.radiant_win && (
              <div className="px-4 py-1.5 rounded-full bg-[#22C55E]/15 border border-[#22C55E]/60 text-[#4ADE80] text-[13px] font-black uppercase tracking-[0.22em] shadow-[0_0_22px_rgba(34,197,94,0.35)] flex items-center gap-1.5">
                <Crown className="w-4 h-4" />
                <span>VICTORY</span>
              </div>
            )}
          </div>

          {/* Center Match Telemetry */}
          <div className="flex flex-col items-center justify-center text-center">
            <div className="flex items-center gap-3">
              <span className="text-[34px] font-black leading-none tracking-tight text-[#F8FAFC] tabular-nums">
                {formatMatchDuration(match.duration)}
              </span>
              <span
                className="px-2.5 py-1 rounded-lg border text-[11px] font-extrabold uppercase tracking-wider flex items-center gap-1.5"
                style={{
                  borderColor: `${avgRankInfo.accent}55`,
                  backgroundColor: `${avgRankInfo.accent}18`,
                  color: avgRankInfo.accent,
                }}
              >
                <Award className="w-3.5 h-3.5" />
                <span>{avgRankInfo.label}</span>
              </span>
            </div>
            <div className="mt-1.5 flex items-center gap-2.5 text-[11.5px] font-semibold text-[#94A3B8] tabular-nums">
              <span className="text-[#CBD5E1] font-bold">
                MATCH #{match.match_id}
              </span>
              <span className="text-white/20">•</span>
              <span>{modeLabel}</span>
              {patchLabel && (
                <>
                  <span className="text-white/20">•</span>
                  <span>Patch {patchLabel}</span>
                </>
              )}
              {match.isDemo && (
                <>
                  <span className="text-white/20">•</span>
                  <span className="text-[#38BDF8]">Demo Showcase</span>
                </>
              )}
            </div>
          </div>

          {/* Dire Right Side */}
          <div className="flex items-center justify-end gap-5 w-[440px]">
            {!match.radiant_win && (
              <div className="px-4 py-1.5 rounded-full bg-[#EF4444]/15 border border-[#EF4444]/60 text-[#F87171] text-[13px] font-black uppercase tracking-[0.22em] shadow-[0_0_22px_rgba(239,68,68,0.35)] flex items-center gap-1.5">
                <Crown className="w-4 h-4" />
                <span>VICTORY</span>
              </div>
            )}
            <div className="flex flex-col items-end">
              <span className="text-[11px] font-extrabold uppercase tracking-[0.22em] text-[#EF4444]">
                THE DIRE
              </span>
              <span className="text-[44px] font-black leading-none tracking-tight text-[#F8FAFC] tabular-nums">
                {match.dire_score}
              </span>
            </div>
          </div>
        </header>

        {/* ==================== 2. MIDDLE 10-PLAYER ROW ==================== */}
        <section className="relative h-[350px] shrink-0 grid grid-cols-2 gap-4">
          {/* 5 Radiant Players */}
          <div className="grid grid-cols-5 gap-2 h-full">
            {radiantPlayers.map((p) => (
              <PlayerCard
                key={p.raw.player_slot}
                player={p}
                isHighlighted={
                  Boolean(highlightAccountId) &&
                  p.raw.account_id === highlightAccountId
                }
              />
            ))}
          </div>

          {/* 5 Dire Players */}
          <div className="grid grid-cols-5 gap-2 h-full">
            {direPlayers.map((p) => (
              <PlayerCard
                key={p.raw.player_slot}
                player={p}
                isHighlighted={
                  Boolean(highlightAccountId) &&
                  p.raw.account_id === highlightAccountId
                }
              />
            ))}
          </div>
        </section>

        {/* ==================== 3. BOTTOM 3-COLUMN BENTO GRID ==================== */}
        <section className="relative h-[396px] shrink-0 flex gap-3.5">
          {/* ---------- LEFT COLUMN: TOWER DAMAGE & LIVE MINIMAP ---------- */}
          <div className="w-[552px] shrink-0 rounded-2xl bg-[#131822] border border-white/[0.08] p-4 flex flex-col">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <Shield className="w-4 h-4 text-[#94A3B8]" />
                <h3 className="text-[11.5px] font-extrabold uppercase tracking-[0.16em] text-[#CBD5E1]">
                  Tower Damage &amp; Structures
                </h3>
              </div>
              <span className="text-[10.5px] font-semibold text-[#64748B] uppercase tracking-wider">
                Live Bitmask Map
              </span>
            </div>

            <div className="flex-1 flex items-center justify-between gap-2.5 min-h-0">
              {/* Radiant Tower Damage Ranking */}
              <div className="w-[126px] shrink-0 flex flex-col gap-2">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#22C55E] px-1">
                  Radiant TD
                </span>
                {radiantTowerRanked.map((p) => {
                  const pct = Math.max(
                    4,
                    Math.round((p.towerDamage / maxTowerDamage) * 100),
                  );
                  return (
                    <div
                      key={p.raw.player_slot}
                      className="relative h-[40px] rounded-lg bg-[#0B0E14] border border-white/[0.06] px-1.5 flex items-center justify-between overflow-hidden"
                    >
                      <div
                        className="absolute inset-y-0 left-0 bg-[#22C55E]/20"
                        style={{ width: `${pct}%` }}
                      />
                      <div className="relative w-[34px] h-[22px] rounded overflow-hidden border border-white/10 shrink-0">
                        <PosterImg
                          rawUrl={p.heroIcon}
                          alt={p.heroName}
                          fallbackText={p.heroShort.slice(0, 2).toUpperCase()}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <span className="relative text-[12px] font-extrabold tabular-nums text-[#E2E8F0]">
                        {formatShortNumber(p.towerDamage)}
                      </span>
                    </div>
                  );
                })}
              </div>

              {/* Center Live Dota 2 Minimap */}
              <MatchMinimap
                towerStatusRadiant={match.tower_status_radiant}
                towerStatusDire={match.tower_status_dire}
                barracksStatusRadiant={match.barracks_status_radiant}
                barracksStatusDire={match.barracks_status_dire}
                radiantWin={match.radiant_win}
                size={252}
              />

              {/* Dire Tower Damage Ranking */}
              <div className="w-[126px] shrink-0 flex flex-col gap-2">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#EF4444] text-right px-1">
                  Dire TD
                </span>
                {direTowerRanked.map((p) => {
                  const pct = Math.max(
                    4,
                    Math.round((p.towerDamage / maxTowerDamage) * 100),
                  );
                  return (
                    <div
                      key={p.raw.player_slot}
                      className="relative h-[40px] rounded-lg bg-[#0B0E14] border border-white/[0.06] px-1.5 flex items-center justify-between overflow-hidden"
                    >
                      <div
                        className="absolute inset-y-0 right-0 bg-[#EF4444]/20"
                        style={{ width: `${pct}%` }}
                      />
                      <span className="relative text-[12px] font-extrabold tabular-nums text-[#E2E8F0]">
                        {formatShortNumber(p.towerDamage)}
                      </span>
                      <div className="relative w-[34px] h-[22px] rounded overflow-hidden border border-white/10 shrink-0">
                        <PosterImg
                          rawUrl={p.heroIcon}
                          alt={p.heroName}
                          fallbackText={p.heroShort.slice(0, 2).toUpperCase()}
                          className="w-full h-full object-cover"
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* ---------- CENTER COLUMN: PICK ORDER (1-10) OR HIGHLIGHTS ---------- */}
          <div className="w-[376px] shrink-0 rounded-2xl bg-[#131822] border border-white/[0.08] p-4 flex flex-col">
            {draftPicks.length >= 6 ? (
              <>
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <Swords className="w-4 h-4 text-[#94A3B8]" />
                    <h3 className="text-[11.5px] font-extrabold uppercase tracking-[0.16em] text-[#CBD5E1]">
                      Draft Pick Order
                    </h3>
                  </div>
                  <span className="text-[10.5px] font-semibold text-[#64748B] tabular-nums">
                    1 – {draftPicks.length}
                  </span>
                </div>

                <div className="flex-1 grid grid-cols-2 gap-2 content-between">
                  {draftPicks.map((pick) => {
                    const isRad = pick.team === 0;
                    return (
                      <div
                        key={pick.pickNumber}
                        className={`h-[58px] rounded-xl bg-[#0B0E14] border ${
                          isRad
                            ? 'border-[#22C55E]/35'
                            : 'border-[#EF4444]/35'
                        } px-2 flex items-center gap-2 overflow-hidden relative`}
                      >
                        <div
                          className={`absolute inset-y-0 left-0 w-[3px] ${
                            isRad ? 'bg-[#22C55E]' : 'bg-[#EF4444]'
                          }`}
                        />
                        <span
                          className={`w-[22px] h-[22px] rounded-md text-[11px] font-black tabular-nums flex items-center justify-center shrink-0 ${
                            isRad
                              ? 'bg-[#22C55E]/15 text-[#4ADE80]'
                              : 'bg-[#EF4444]/15 text-[#F87171]'
                          }`}
                        >
                          {pick.pickNumber}
                        </span>
                        <div className="w-[52px] h-[34px] rounded-md overflow-hidden border border-white/10 shrink-0">
                          <PosterImg
                            rawUrl={pick.hero.iconUrl}
                            alt={pick.hero.name}
                            fallbackText={pick.hero.shortName
                              .slice(0, 3)
                              .toUpperCase()}
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="text-[11.5px] font-bold text-[#E2E8F0] truncate leading-tight">
                            {pick.hero.name}
                          </div>
                          <div
                            className={`text-[9.5px] font-bold uppercase tracking-wider mt-0.5 ${
                              isRad ? 'text-[#22C55E]' : 'text-[#EF4444]'
                            }`}
                          >
                            {isRad ? 'Radiant' : 'Dire'}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </>
            ) : (
              <>
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <Flame className="w-4 h-4 text-[#F59E0B]" />
                    <h3 className="text-[11.5px] font-extrabold uppercase tracking-[0.16em] text-[#CBD5E1]">
                      Match Highlights
                    </h3>
                  </div>
                  <span className="text-[10.5px] font-semibold text-[#64748B]">
                    Top Performers
                  </span>
                </div>

                <div className="flex-1 flex flex-col justify-between gap-2.5">
                  {/* 1. Team Gold Lead */}
                  <div className="flex-1 rounded-xl bg-[#0B0E14] border border-white/[0.07] px-3.5 py-2.5 flex items-center justify-between">
                    <div>
                      <div className="text-[10px] font-bold uppercase tracking-wider text-[#64748B]">
                        Team Gold Lead
                      </div>
                      <div
                        className={`text-[18px] font-black tabular-nums mt-0.5 ${
                          highlights.goldLeader === 'Radiant'
                            ? 'text-[#22C55E]'
                            : 'text-[#EF4444]'
                        }`}
                      >
                        {highlights.goldLeader} +{formatShortNumber(highlights.goldLead)}
                      </div>
                    </div>
                    <div className="w-10 h-10 rounded-xl bg-[#F59E0B]/12 border border-[#F59E0B]/30 flex items-center justify-center text-[#FBBF24]">
                      <Coins className="w-5 h-5" />
                    </div>
                  </div>

                  {/* 2. Most Hero Damage */}
                  {highlights.topHeroDmg && (
                    <div className="flex-1 rounded-xl bg-[#0B0E14] border border-white/[0.07] px-3 py-2 flex items-center gap-3">
                      <div className="w-[54px] h-[36px] rounded-lg overflow-hidden border border-white/10 shrink-0">
                        <PosterImg
                          rawUrl={highlights.topHeroDmg.heroIcon}
                          alt={highlights.topHeroDmg.heroName}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="text-[10px] font-bold uppercase tracking-wider text-[#64748B]">
                          Most Hero Damage
                        </div>
                        <div className="text-[12.5px] font-bold text-[#E2E8F0] truncate">
                          {highlights.topHeroDmg.displayName}
                        </div>
                      </div>
                      <span className="text-[16px] font-black tabular-nums text-[#F87171] shrink-0">
                        {formatShortNumber(highlights.topHeroDmg.heroDamage)}
                      </span>
                    </div>
                  )}

                  {/* 3. Most Tower Damage */}
                  {highlights.topTowerDmg && (
                    <div className="flex-1 rounded-xl bg-[#0B0E14] border border-white/[0.07] px-3 py-2 flex items-center gap-3">
                      <div className="w-[54px] h-[36px] rounded-lg overflow-hidden border border-white/10 shrink-0">
                        <PosterImg
                          rawUrl={highlights.topTowerDmg.heroIcon}
                          alt={highlights.topTowerDmg.heroName}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="text-[10px] font-bold uppercase tracking-wider text-[#64748B]">
                          Most Tower Damage
                        </div>
                        <div className="text-[12.5px] font-bold text-[#E2E8F0] truncate">
                          {highlights.topTowerDmg.displayName}
                        </div>
                      </div>
                      <span className="text-[16px] font-black tabular-nums text-[#FBBF24] shrink-0">
                        {formatShortNumber(highlights.topTowerDmg.towerDamage)}
                      </span>
                    </div>
                  )}

                  {/* 4. Highest KDA */}
                  {highlights.topKda && (
                    <div className="flex-1 rounded-xl bg-[#0B0E14] border border-white/[0.07] px-3 py-2 flex items-center gap-3">
                      <div className="w-[54px] h-[36px] rounded-lg overflow-hidden border border-white/10 shrink-0">
                        <PosterImg
                          rawUrl={highlights.topKda.heroIcon}
                          alt={highlights.topKda.heroName}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="text-[10px] font-bold uppercase tracking-wider text-[#64748B]">
                          Highest KDA
                        </div>
                        <div className="text-[12.5px] font-bold text-[#E2E8F0] truncate">
                          {highlights.topKda.displayName}
                        </div>
                      </div>
                      <div className="text-right shrink-0 tabular-nums">
                        <div className="text-[14px] font-black text-[#4ADE80] leading-none">
                          {highlights.topKda.kdaRatio.toFixed(1)}
                        </div>
                        <div className="text-[10px] font-semibold text-[#94A3B8] mt-0.5">
                          {highlights.topKda.raw.kills}/{highlights.topKda.raw.deaths}/
                          {highlights.topKda.raw.assists}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </>
            )}
          </div>

          {/* ---------- RIGHT COLUMN: TOTAL GOLD, HERO DAMAGE & KDA ---------- */}
          <div className="flex-1 min-w-0 rounded-2xl bg-[#131822] border border-white/[0.08] p-4 flex flex-col gap-3">
            {/* Total Team Gold Comparison Bar */}
            <div className="rounded-xl bg-[#0B0E14] border border-white/[0.07] px-3.5 py-2.5">
              <div className="flex items-center justify-between mb-2 tabular-nums">
                <div className="flex items-baseline gap-2">
                  <span className="text-[10.5px] font-bold uppercase tracking-wider text-[#22C55E]">
                    Radiant Gold
                  </span>
                  <span className="text-[17px] font-black text-[#F8FAFC] leading-none">
                    {formatShortNumber(radiantTotalGold)}
                  </span>
                </div>
                <span
                  className={`px-2 py-0.5 rounded-full text-[10.5px] font-extrabold border ${
                    radAheadGold
                      ? 'bg-[#22C55E]/15 border-[#22C55E]/40 text-[#4ADE80]'
                      : 'bg-[#EF4444]/15 border-[#EF4444]/40 text-[#F87171]'
                  }`}
                >
                  {radAheadGold ? 'RAD' : 'DIRE'} +{formatShortNumber(goldDiff)}
                </span>
                <div className="flex items-baseline gap-2">
                  <span className="text-[17px] font-black text-[#F8FAFC] leading-none">
                    {formatShortNumber(direTotalGold)}
                  </span>
                  <span className="text-[10.5px] font-bold uppercase tracking-wider text-[#EF4444]">
                    Dire Gold
                  </span>
                </div>
              </div>
              <div className="h-[8px] rounded-full bg-[#1E293B] overflow-hidden flex gap-[2px]">
                <div
                  className="h-full bg-[#22C55E] rounded-l-full shadow-[0_0_12px_rgba(34,197,94,0.45)]"
                  style={{ width: `${radGoldPct}%` }}
                />
                <div
                  className="h-full bg-[#EF4444] rounded-r-full shadow-[0_0_12px_rgba(239,68,68,0.45)]"
                  style={{ width: `${direGoldPct}%` }}
                />
              </div>
            </div>

            {/* Radiant & Dire Hero Damage + Aligned K/D/A Tables */}
            <div className="flex-1 grid grid-cols-2 gap-3 min-h-0">
              {/* Radiant Table */}
              <div className="flex flex-col justify-between">
                <div className="flex items-center justify-between px-1 pb-1 border-b border-white/[0.06] text-[10px] font-extrabold uppercase tracking-wider text-[#64748B]">
                  <span className="text-[#22C55E]">Radiant Hero Damage</span>
                  <span className="w-[74px] text-right">K / D / A</span>
                </div>
                <div className="flex-1 flex flex-col justify-between pt-1.5 gap-1.5">
                  {radiantHeroDmgRanked.map((p) => {
                    const pct = Math.max(
                      6,
                      Math.round((p.heroDamage / maxHeroDamage) * 100),
                    );
                    return (
                      <div
                        key={p.raw.player_slot}
                        className="h-[42px] rounded-lg bg-[#0B0E14] border border-white/[0.06] px-2 flex items-center gap-2"
                      >
                        <div className="w-[36px] h-[23px] rounded overflow-hidden border border-white/10 shrink-0">
                          <PosterImg
                            rawUrl={p.heroIcon}
                            alt={p.heroName}
                            fallbackText={p.heroShort.slice(0, 2).toUpperCase()}
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between text-[11px] leading-none mb-1.5">
                            <span className="font-semibold text-[#CBD5E1] truncate max-w-[92px]">
                              {p.heroName}
                            </span>
                            <span className="font-extrabold text-[#4ADE80] tabular-nums">
                              {formatShortNumber(p.heroDamage)}
                            </span>
                          </div>
                          <div className="h-[5px] rounded-full bg-[#161C27] overflow-hidden">
                            <div
                              className="h-full rounded-full bg-[#22C55E] shadow-[0_0_8px_rgba(34,197,94,0.55)]"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                        <div className="w-[72px] shrink-0 grid grid-cols-3 text-right text-[11.5px] font-bold tabular-nums">
                          <span className="text-[#4ADE80]">{p.raw.kills}</span>
                          <span className="text-[#F87171]">{p.raw.deaths}</span>
                          <span className="text-[#CBD5E1]">{p.raw.assists}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Dire Table */}
              <div className="flex flex-col justify-between">
                <div className="flex items-center justify-between px-1 pb-1 border-b border-white/[0.06] text-[10px] font-extrabold uppercase tracking-wider text-[#64748B]">
                  <span className="text-[#EF4444]">Dire Hero Damage</span>
                  <span className="w-[74px] text-right">K / D / A</span>
                </div>
                <div className="flex-1 flex flex-col justify-between pt-1.5 gap-1.5">
                  {direHeroDmgRanked.map((p) => {
                    const pct = Math.max(
                      6,
                      Math.round((p.heroDamage / maxHeroDamage) * 100),
                    );
                    return (
                      <div
                        key={p.raw.player_slot}
                        className="h-[42px] rounded-lg bg-[#0B0E14] border border-white/[0.06] px-2 flex items-center gap-2"
                      >
                        <div className="w-[36px] h-[23px] rounded overflow-hidden border border-white/10 shrink-0">
                          <PosterImg
                            rawUrl={p.heroIcon}
                            alt={p.heroName}
                            fallbackText={p.heroShort.slice(0, 2).toUpperCase()}
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between text-[11px] leading-none mb-1.5">
                            <span className="font-semibold text-[#CBD5E1] truncate max-w-[92px]">
                              {p.heroName}
                            </span>
                            <span className="font-extrabold text-[#F87171] tabular-nums">
                              {formatShortNumber(p.heroDamage)}
                            </span>
                          </div>
                          <div className="h-[5px] rounded-full bg-[#161C27] overflow-hidden">
                            <div
                              className="h-full rounded-full bg-[#EF4444] shadow-[0_0_8px_rgba(239,68,68,0.55)]"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                        <div className="w-[72px] shrink-0 grid grid-cols-3 text-right text-[11.5px] font-bold tabular-nums">
                          <span className="text-[#4ADE80]">{p.raw.kills}</span>
                          <span className="text-[#F87171]">{p.raw.deaths}</span>
                          <span className="text-[#CBD5E1]">{p.raw.assists}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </section>
      </div>
    );
  },
);
