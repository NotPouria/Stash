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
  didPlayerWin,
  formatGameModeLabel,
  formatMatchDuration,
  formatPatchLabel,
  formatRankTier,
  formatShortNumber,
  getItemIconUrl,
  getPlayerNetWorth,
  hasAghanimsScepter,
  hasAghanimsShard,
  isRadiantSlot,
  resolveHeroMeta,
  resolveItemSlug,
  toCorsSafeImageUrl,
} from '../services/opendota';

interface MatchStoryPosterProps {
  match: OpenDotaMatchDetail;
  spotlightPlayerSlot: number;
  datasetHeroes?: HeroBuild[] | null;
  constants?: OpenDotaConstants | null;
}

const StoryImg = memo(function StoryImg({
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
        className={`${className} bg-[#0D1119] flex items-center justify-center text-xs font-bold text-[#64748B] select-none`}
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

export function pickDefaultStorySlot(
  match: OpenDotaMatchDetail,
  preferredAccountId?: number | null,
): number {
  if (preferredAccountId) {
    const mine = match.players.find((p) => p.account_id === preferredAccountId);
    if (mine) return mine.player_slot;
  }
  // Pick highest-impact player on the winning team (MVP)
  const winners = match.players.filter((p) =>
    didPlayerWin(p.player_slot, match.radiant_win),
  );
  const pool = winners.length > 0 ? winners : match.players;
  let best = pool[0];
  let bestScore = -1;
  for (const p of pool) {
    const kda = (p.kills + p.assists) / Math.max(1, p.deaths);
    const score =
      kda * 10 +
      (p.hero_damage ?? 0) / 5000 +
      getPlayerNetWorth(p, match.duration) / 4000;
    if (score > bestScore) {
      bestScore = score;
      best = p;
    }
  }
  return best?.player_slot ?? 0;
}

export const MatchStoryPoster = forwardRef<HTMLDivElement, MatchStoryPosterProps>(
  function MatchStoryPoster(
    { match, spotlightPlayerSlot, datasetHeroes, constants },
    ref,
  ) {
    const computed = useMemo(() => {
      const mvpSlot = pickDefaultStorySlot(match, null);
      const target: OpenDotaMatchPlayer =
        match.players.find((p) => p.player_slot === spotlightPlayerSlot) ??
        match.players[0];

      const isRadiant = isRadiantSlot(target.player_slot);
      const isWin = didPlayerWin(target.player_slot, match.radiant_win);
      const hero = resolveHeroMeta(target.hero_id, datasetHeroes, constants);
      const displayName =
        (target.personaname || target.name || '').trim() || 'Private Acc';

      const teamPlayers = match.players.filter(
        (p) => isRadiantSlot(p.player_slot) === isRadiant,
      );
      const teamKills = Math.max(
        1,
        isRadiant ? match.radiant_score : match.dire_score,
      );
      const teamDmg = Math.max(
        1,
        teamPlayers.reduce((sum, p) => sum + (p.hero_damage ?? 0), 0),
      );

      const kdaRatio = (target.kills + target.assists) / Math.max(1, target.deaths);
      const killParticipation = Math.min(
        100,
        Math.round(((target.kills + target.assists) / teamKills) * 100),
      );
      const heroDmg = target.hero_damage ?? 0;
      const dmgShare = Math.round((heroDmg / teamDmg) * 100);
      const netWorth = getPlayerNetWorth(target, match.duration);
      const towerDmg = target.tower_damage ?? 0;
      const healing = target.hero_healing ?? 0;

      const mainItemIds = [
        target.item_0,
        target.item_1,
        target.item_2,
        target.item_3,
        target.item_4,
        target.item_5,
      ];
      const mainItems = mainItemIds.map((id) => {
        const slug = resolveItemSlug(id, constants);
        return slug ? getItemIconUrl(slug) : null;
      });
      const backpackItems = [
        target.backpack_0,
        target.backpack_1,
        target.backpack_2,
      ].map((id) => {
        const slug = resolveItemSlug(id, constants);
        return slug ? getItemIconUrl(slug) : null;
      });
      const neutralSlug =
        resolveItemSlug(target.item_neutral, constants) ??
        resolveItemSlug(target.item_neutral2, constants);
      const neutralIcon = neutralSlug ? getItemIconUrl(neutralSlug) : null;

      const radiantLineup = match.players
        .filter((p) => isRadiantSlot(p.player_slot))
        .sort((a, b) => a.player_slot - b.player_slot)
        .map((p) => ({
          slot: p.player_slot,
          hero: resolveHeroMeta(p.hero_id, datasetHeroes, constants),
        }));
      const direLineup = match.players
        .filter((p) => !isRadiantSlot(p.player_slot))
        .sort((a, b) => a.player_slot - b.player_slot)
        .map((p) => ({
          slot: p.player_slot,
          hero: resolveHeroMeta(p.hero_id, datasetHeroes, constants),
        }));

      const avgRank =
        match.average_rank ?? computeAverageRankTier(match.players);
      const rankInfo = formatRankTier(avgRank);
      const patchLabel = formatPatchLabel(match.patch, constants);
      const modeLabel = formatGameModeLabel(match.game_mode, match.lobby_type);

      return {
        target,
        isRadiant,
        isWin,
        isMvp: target.player_slot === mvpSlot && isWin,
        hero,
        displayName,
        kdaRatio,
        killParticipation,
        heroDmg,
        dmgShare,
        netWorth,
        towerDmg,
        healing,
        mainItems,
        backpackItems,
        neutralIcon,
        hasScepter: hasAghanimsScepter(target),
        hasShard: hasAghanimsShard(target),
        radiantLineup,
        direLineup,
        rankInfo,
        patchLabel,
        modeLabel,
      };
    }, [match, spotlightPlayerSlot, datasetHeroes, constants]);

    const accentHex = computed.isWin ? '#22C55E' : '#EF4444';
    const accentGlow = computed.isWin
      ? 'rgba(34, 197, 94, 0.24)'
      : 'rgba(239, 68, 68, 0.24)';
    const secondaryGlow = computed.isWin
      ? 'rgba(16, 185, 129, 0.14)'
      : 'rgba(249, 115, 22, 0.14)';

    return (
      <div
        ref={ref}
        dir="ltr"
        style={{
          width: 1080,
          height: 1920,
          boxSizing: 'border-box',
          backgroundColor: '#080B11',
          backgroundImage: `radial-gradient(ellipse 85% 42% at 50% 8%, ${accentGlow}, transparent 68%), radial-gradient(ellipse 70% 35% at 50% 96%, ${secondaryGlow}, transparent 72%)`,
          fontFamily:
            'Inter, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
        }}
        className="relative w-[1080px] h-[1920px] box-border flex flex-col text-[#F8FAFC] select-none overflow-hidden px-12 py-12"
      >
        {/* Top Broadcast Meta Strip */}
        <div className="flex items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <div
              className="w-3 h-10 rounded-full"
              style={{ backgroundColor: accentHex }}
            />
            <div>
              <div className="text-[28px] font-black tracking-[0.16em] text-white leading-none">
                STASH
              </div>
              <div className="mt-1.5 text-[16px] font-bold uppercase tracking-[0.22em] text-[#94A3B8] leading-none">
                DOTA 2 MATCH STORY
              </div>
            </div>
          </div>

          <div className="text-right tabular-nums">
            <div className="flex items-center justify-end gap-3">
              {computed.rankInfo.tier > 0 && (
                <span
                  className="px-3.5 py-1.5 rounded-xl text-[17px] font-extrabold border leading-none"
                  style={{
                    borderColor: `${computed.rankInfo.accent}60`,
                    backgroundColor: `${computed.rankInfo.accent}1A`,
                    color: computed.rankInfo.accent,
                  }}
                >
                  {computed.rankInfo.label}
                </span>
              )}
              <span className="text-[22px] font-extrabold text-white">
                {formatMatchDuration(match.duration)}
              </span>
            </div>
            <div className="mt-2 text-[17px] font-semibold text-[#94A3B8]">
              #{match.match_id} · {computed.modeLabel}
              {computed.patchLabel ? ` · ${computed.patchLabel}` : ''}
            </div>
          </div>
        </div>

        {/* Heroic Spotlight Card */}
        <div
          className="relative mt-8 h-[560px] rounded-[34px] overflow-hidden border bg-[#0E131D] shadow-2xl shrink-0"
          style={{ borderColor: `${accentHex}55` }}
        >
          <StoryImg
            rawUrl={computed.hero.iconUrl}
            alt={computed.hero.name}
            fallbackText={computed.hero.shortName.slice(0, 3).toUpperCase()}
            className="w-full h-full object-cover object-[50%_25%]"
          />

          {/* Dramatic Editorial Vignette */}
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              background:
                'linear-gradient(180deg, rgba(8,11,17,0.38) 0%, rgba(8,11,17,0.18) 38%, rgba(8,11,17,0.88) 80%, rgba(8,11,17,0.98) 100%)',
            }}
          />

          {/* Top Edge Glow Rim */}
          <div
            className="absolute inset-x-0 top-0 h-[5px]"
            style={{ backgroundColor: accentHex }}
          />

          {/* Top Floating Badges: VICTORY/DEFEAT + Team + Level/MVP */}
          <div className="absolute top-7 inset-x-8 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <span
                className="px-5 py-2.5 rounded-2xl text-[24px] font-black uppercase tracking-[0.14em] leading-none shadow-lg border"
                style={{
                  backgroundColor: `${accentHex}28`,
                  borderColor: `${accentHex}AA`,
                  color: computed.isWin ? '#4ADE80' : '#FCA5A5',
                  boxShadow: `0 0 28px ${accentGlow}`,
                }}
              >
                {computed.isWin ? 'VICTORY' : 'DEFEAT'}
              </span>
              <span className="px-4 py-2.5 rounded-2xl bg-black/65 border border-white/15 text-[18px] font-extrabold uppercase tracking-[0.12em] text-white/90 leading-none">
                {computed.isRadiant ? 'RADIANT' : 'DIRE'}
              </span>
            </div>

            <div className="flex items-center gap-3">
              {computed.isMvp && (
                <span className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-[#F5B759]/22 border border-[#F5B759]/70 text-[#FCD37D] text-[19px] font-black leading-none">
                  <Crown className="w-5 h-5" />
                  <span>MVP</span>
                </span>
              )}
              <span className="px-4 py-2.5 rounded-2xl bg-black/75 border border-white/20 text-[20px] font-black text-white tabular-nums leading-none">
                LV {computed.target.level}
              </span>
            </div>
          </div>

          {/* Bottom Overlaid Hero Name + Player Name + Score */}
          <div className="absolute inset-x-8 bottom-8 flex items-end justify-between gap-6">
            <div className="min-w-0">
              <div className="text-[24px] font-bold text-[#CBD5E1] truncate leading-tight">
                {computed.displayName}
              </div>
              <div className="mt-1 text-[64px] font-black uppercase tracking-tight text-white leading-[0.98] drop-shadow-[0_4px_16px_rgba(0,0,0,0.85)] truncate">
                {computed.hero.name}
              </div>
            </div>

            <div className="shrink-0 px-5 py-3 rounded-2xl bg-black/70 border border-white/15 text-center tabular-nums">
              <div className="text-[13px] font-bold uppercase tracking-[0.18em] text-[#94A3B8]">
                SCORE
              </div>
              <div className="mt-1 text-[30px] font-black leading-none">
                <span className="text-[#4ADE80]">{match.radiant_score}</span>
                <span className="text-[#475569] mx-2">–</span>
                <span className="text-[#F87171]">{match.dire_score}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Giant K / D / A Telemetry Hero Block */}
        <div className="mt-7 rounded-[28px] bg-[#111622] border border-white/[0.09] px-10 py-8 flex items-center justify-between gap-6">
          <div>
            <div className="text-[16px] font-extrabold uppercase tracking-[0.2em] text-[#64748B]">
              KILLS / DEATHS / ASSISTS
            </div>
            <div className="mt-2 text-[84px] font-black leading-none tabular-nums tracking-tight">
              <span className="text-[#4ADE80]">{computed.target.kills}</span>
              <span className="text-[#334155] mx-3">/</span>
              <span className="text-[#F87171]">{computed.target.deaths}</span>
              <span className="text-[#334155] mx-3">/</span>
              <span className="text-[#E2E8F0]">{computed.target.assists}</span>
            </div>
          </div>

          <div className="flex flex-col items-end gap-3 shrink-0 tabular-nums">
            <div
              className="px-5 py-2.5 rounded-2xl border text-[26px] font-black leading-none"
              style={{
                borderColor: `${accentHex}55`,
                backgroundColor: `${accentHex}18`,
                color: computed.isWin ? '#4ADE80' : '#FCA5A5',
              }}
            >
              {computed.kdaRatio.toFixed(2)}{' '}
              <span className="text-[17px] font-bold opacity-80">KDA</span>
            </div>
            <div className="px-4 py-2 rounded-xl bg-white/[0.04] border border-white/[0.08] text-[19px] font-bold text-[#CBD5E1] leading-none">
              KP {computed.killParticipation}%
            </div>
          </div>
        </div>

        {/* 2×2 Glass Bento Stats Grid */}
        <div className="mt-6 grid grid-cols-2 gap-5 tabular-nums">
          <div className="rounded-[24px] bg-[#111622] border border-white/[0.08] px-7 py-6">
            <div className="flex items-center gap-2.5 text-[16px] font-extrabold uppercase tracking-[0.16em] text-[#94A3B8]">
              <Coins className="w-5 h-5 text-[#F5B759]" />
              <span>NET WORTH</span>
            </div>
            <div className="mt-2.5 text-[46px] font-black text-[#FCD37D] leading-none">
              {formatShortNumber(computed.netWorth)}
            </div>
            <div className="mt-2 text-[19px] font-semibold text-[#94A3B8]">
              {computed.target.gold_per_min ?? 0} GPM ·{' '}
              {computed.target.xp_per_min ?? 0} XPM
            </div>
          </div>

          <div className="rounded-[24px] bg-[#111622] border border-white/[0.08] px-7 py-6">
            <div className="flex items-center gap-2.5 text-[16px] font-extrabold uppercase tracking-[0.16em] text-[#94A3B8]">
              <Flame className="w-5 h-5 text-[#F97316]" />
              <span>HERO DAMAGE</span>
            </div>
            <div className="mt-2.5 text-[46px] font-black text-white leading-none">
              {formatShortNumber(computed.heroDmg)}
            </div>
            <div className="mt-2 text-[19px] font-semibold text-[#94A3B8]">
              {computed.dmgShare}% of team damage
            </div>
          </div>

          <div className="rounded-[24px] bg-[#111622] border border-white/[0.08] px-7 py-6">
            <div className="flex items-center gap-2.5 text-[16px] font-extrabold uppercase tracking-[0.16em] text-[#94A3B8]">
              <Swords className="w-5 h-5 text-[#38BDF8]" />
              <span>LAST HITS / DENIES</span>
            </div>
            <div className="mt-2.5 text-[44px] font-black text-white leading-none">
              {computed.target.last_hits}{' '}
              <span className="text-[#475569]">/</span>{' '}
              <span className="text-[#94A3B8]">{computed.target.denies}</span>
            </div>
          </div>

          <div className="rounded-[24px] bg-[#111622] border border-white/[0.08] px-7 py-6">
            <div className="flex items-center gap-2.5 text-[16px] font-extrabold uppercase tracking-[0.16em] text-[#94A3B8]">
              <Shield className="w-5 h-5 text-[#34D399]" />
              <span>TOWER DAMAGE</span>
            </div>
            <div className="mt-2.5 text-[44px] font-black text-white leading-none">
              {formatShortNumber(computed.towerDmg)}
            </div>
            {computed.healing >= 1000 && (
              <div className="mt-1.5 text-[17px] font-semibold text-[#34D399]">
                +{formatShortNumber(computed.healing)} Healing
              </div>
            )}
          </div>
        </div>

        {/* Final Item Build Card */}
        <div className="mt-6 rounded-[28px] bg-[#111622] border border-white/[0.09] px-8 py-7 space-y-5">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-2.5 text-[18px] font-extrabold uppercase tracking-[0.18em] text-[#CBD5E1]">
              <Award className="w-5 h-5 text-[#38BDF8]" />
              <span>FINAL BUILD</span>
            </div>

            <div className="flex items-center gap-2.5">
              <span
                className={`px-3.5 py-1.5 rounded-xl border text-[15px] font-extrabold leading-none ${
                  computed.hasScepter
                    ? 'bg-[#38BDF8]/18 border-[#38BDF8]/65 text-[#7DD3FC]'
                    : 'bg-white/[0.03] border-white/[0.07] text-[#475569]'
                }`}
              >
                SCEPTER
              </span>
              <span
                className={`px-3.5 py-1.5 rounded-xl border text-[15px] font-extrabold leading-none ${
                  computed.hasShard
                    ? 'bg-[#60A5FA]/18 border-[#60A5FA]/65 text-[#93C5FD]'
                    : 'bg-white/[0.03] border-white/[0.07] text-[#475569]'
                }`}
              >
                SHARD
              </span>
            </div>
          </div>

          {/* 6 Main Inventory Slots */}
          <div className="grid grid-cols-6 gap-3.5">
            {computed.mainItems.map((url, idx) => (
              <div
                key={idx}
                className="aspect-[88/64] rounded-2xl overflow-hidden bg-[#090C12] border border-white/[0.12] shadow-inner"
              >
                {url ? (
                  <StoryImg
                    rawUrl={url}
                    alt={`Item ${idx + 1}`}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full bg-[#0A0E16]" />
                )}
              </div>
            ))}
          </div>

          {/* Neutral Item + Backpack Strip */}
          <div className="flex items-center justify-between gap-6 pt-1">
            <div className="flex items-center gap-3">
              <span className="text-[14px] font-bold uppercase tracking-[0.16em] text-[#64748B]">
                BACKPACK
              </span>
              <div className="flex items-center gap-2.5">
                {computed.backpackItems.map((url, idx) => (
                  <div
                    key={idx}
                    className="w-[78px] h-[56px] rounded-xl overflow-hidden bg-[#090C12] border border-white/[0.08] opacity-80"
                  >
                    {url ? (
                      <StoryImg
                        rawUrl={url}
                        alt={`Backpack ${idx + 1}`}
                        className="w-full h-full object-cover"
                      />
                    ) : null}
                  </div>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-3">
              <span className="text-[14px] font-bold uppercase tracking-[0.16em] text-[#64748B]">
                NEUTRAL
              </span>
              <div className="w-[68px] h-[68px] rounded-full overflow-hidden bg-[#090C12] border-2 border-[#38BDF8]/55 shadow-[0_0_16px_rgba(56,189,248,0.22)]">
                {computed.neutralIcon ? (
                  <StoryImg
                    rawUrl={computed.neutralIcon}
                    alt="Neutral item"
                    className="w-full h-full object-cover"
                  />
                ) : null}
              </div>
            </div>
          </div>
        </div>

        {/* Bottom 5v5 Match Lineup Footer */}
        <div className="mt-auto pt-8 border-t border-white/[0.08] flex items-center justify-between gap-4">
          {/* Radiant 5 */}
          <div className="flex items-center gap-1.5">
            {computed.radiantLineup.map((item) => {
              const isMe = item.slot === computed.target.player_slot;
              return (
                <div
                  key={item.slot}
                  className={`w-[74px] h-[46px] rounded-xl overflow-hidden bg-[#0D1119] border-2 ${
                    isMe
                      ? 'border-[#22C55E] ring-2 ring-[#22C55E]/50 scale-105'
                      : 'border-[#22C55E]/35 opacity-80'
                  }`}
                >
                  <StoryImg
                    rawUrl={item.hero.iconUrl}
                    alt={item.hero.name}
                    className="w-full h-full object-cover"
                  />
                </div>
              );
            })}
          </div>

          <span className="text-[16px] font-black uppercase tracking-[0.18em] text-[#64748B]">
            VS
          </span>

          {/* Dire 5 */}
          <div className="flex items-center gap-1.5">
            {computed.direLineup.map((item) => {
              const isMe = item.slot === computed.target.player_slot;
              return (
                <div
                  key={item.slot}
                  className={`w-[74px] h-[46px] rounded-xl overflow-hidden bg-[#0D1119] border-2 ${
                    isMe
                      ? 'border-[#EF4444] ring-2 ring-[#EF4444]/50 scale-105'
                      : 'border-[#EF4444]/35 opacity-80'
                  }`}
                >
                  <StoryImg
                    rawUrl={item.hero.iconUrl}
                    alt={item.hero.name}
                    className="w-full h-full object-cover"
                  />
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  },
);
