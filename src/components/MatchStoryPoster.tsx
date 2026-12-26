import { forwardRef, memo, useEffect, useMemo, useState } from 'react';
import {
  Award,
  Coins,
  Crown,
  Flame,
  Heart,
  Shield,
  Skull,
  Swords,
  Target,
  User,
  Zap,
} from 'lucide-react';
import type { ThemeId } from '../theme/ThemeContext';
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
  pickDefaultStorySlot,
  resolveHeroMeta,
  resolveItemSlug,
  toCorsSafeImageUrl,
} from '../services/opendota';
import {
  computeStoryHighlightBadges,
  POSTER_THEMES,
  type HighlightBadgeIcon,
  type HighlightBadgeTone,
  type PosterPalette,
} from '../utils/posterThemes';

export { pickDefaultStorySlot };

interface MatchStoryPosterProps {
  match: OpenDotaMatchDetail;
  spotlightPlayerSlot: number;
  posterTheme?: ThemeId;
  playerAvatarUrl?: string | null;
  datasetHeroes?: HeroBuild[] | null;
  constants?: OpenDotaConstants | null;
}

const StoryImg = memo(function StoryImg({
  rawUrl,
  alt,
  className,
  fallbackText,
  fallbackBg,
  fallbackColor,
}: {
  rawUrl: string;
  alt: string;
  className: string;
  fallbackText?: string;
  fallbackBg?: string;
  fallbackColor?: string;
}) {
  const [step, setStep] = useState<'proxy' | 'direct' | 'failed'>(
    rawUrl ? 'proxy' : 'failed',
  );

  useEffect(() => {
    setStep(rawUrl ? 'proxy' : 'failed');
  }, [rawUrl]);

  if (step === 'failed' || !rawUrl) {
    return (
      <div
        style={{
          backgroundColor: fallbackBg ?? '#0D1119',
          color: fallbackColor ?? '#64748B',
        }}
        className={`${className} flex items-center justify-center text-xs font-bold select-none`}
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

function BadgeIcon({ icon, className }: { icon: HighlightBadgeIcon; className?: string }) {
  switch (icon) {
    case 'crown':
      return <Crown className={className} />;
    case 'flame':
      return <Flame className={className} />;
    case 'shield':
      return <Shield className={className} />;
    case 'zap':
      return <Zap className={className} />;
    case 'skull':
      return <Skull className={className} />;
    case 'coins':
      return <Coins className={className} />;
    case 'heart':
      return <Heart className={className} />;
    case 'target':
      return <Target className={className} />;
  }
}

function getBadgeColors(
  tone: HighlightBadgeTone,
  isLight: boolean,
): { bg: string; border: string; text: string } {
  if (isLight) {
    switch (tone) {
      case 'gold':
        return {
          bg: 'rgba(217, 119, 6, 0.13)',
          border: 'rgba(217, 119, 6, 0.45)',
          text: '#92400E',
        };
      case 'crimson':
        return {
          bg: 'rgba(220, 38, 38, 0.12)',
          border: 'rgba(220, 38, 38, 0.42)',
          text: '#991B1B',
        };
      case 'emerald':
        return {
          bg: 'rgba(5, 150, 105, 0.12)',
          border: 'rgba(5, 150, 105, 0.42)',
          text: '#065F46',
        };
      case 'cyan':
        return {
          bg: 'rgba(2, 132, 199, 0.12)',
          border: 'rgba(2, 132, 199, 0.42)',
          text: '#075985',
        };
      case 'violet':
        return {
          bg: 'rgba(124, 58, 237, 0.12)',
          border: 'rgba(124, 58, 237, 0.42)',
          text: '#5B21B6',
        };
    }
  }

  switch (tone) {
    case 'gold':
      return {
        bg: 'rgba(245, 183, 89, 0.18)',
        border: 'rgba(245, 183, 89, 0.62)',
        text: '#FCD37D',
      };
    case 'crimson':
      return {
        bg: 'rgba(239, 68, 68, 0.18)',
        border: 'rgba(239, 68, 68, 0.62)',
        text: '#FCA5A5',
      };
    case 'emerald':
      return {
        bg: 'rgba(52, 211, 153, 0.18)',
        border: 'rgba(52, 211, 153, 0.58)',
        text: '#6EE7B7',
      };
    case 'cyan':
      return {
        bg: 'rgba(56, 189, 248, 0.18)',
        border: 'rgba(56, 189, 248, 0.58)',
        text: '#7DD3FC',
      };
    case 'violet':
      return {
        bg: 'rgba(168, 85, 247, 0.18)',
        border: 'rgba(168, 85, 247, 0.62)',
        text: '#D8B4FE',
      };
  }
}

function getInitials(name: string): string {
  const cleaned = name.replace(/[^\p{L}\p{N}\s]/gu, '').trim();
  if (!cleaned || cleaned.toLowerCase() === 'private acc') return '';
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }
  return cleaned.slice(0, 2).toUpperCase();
}

export const MatchStoryPoster = forwardRef<HTMLDivElement, MatchStoryPosterProps>(
  function MatchStoryPoster(
    {
      match,
      spotlightPlayerSlot,
      posterTheme = 'crimson',
      playerAvatarUrl = null,
      datasetHeroes,
      constants,
    },
    ref,
  ) {
    const palette: PosterPalette =
      POSTER_THEMES[posterTheme] ?? POSTER_THEMES.crimson;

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
      const playerInitials = getInitials(displayName);
      const playerRankInfo = formatRankTier(target.rank_tier);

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

      const kdaRatio =
        (target.kills + target.assists) / Math.max(1, target.deaths);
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
      const highlightBadges = computeStoryHighlightBadges(match, target, mvpSlot);

      return {
        target,
        isRadiant,
        isWin,
        hero,
        displayName,
        playerInitials,
        playerRankInfo,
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
        highlightBadges,
      };
    }, [match, spotlightPlayerSlot, datasetHeroes, constants]);

    const outcomeColor = computed.isWin ? palette.winColor : palette.lossColor;
    const outcomeText = computed.isWin ? palette.winText : palette.lossText;
    const outcomeSoft = computed.isWin ? palette.winSoft : palette.lossSoft;
    const outcomeBorder = computed.isWin ? palette.winBorder : palette.lossBorder;
    const teamColor = computed.isRadiant ? palette.winColor : palette.lossColor;

    return (
      <div
        ref={ref}
        dir="ltr"
        style={{
          width: 1080,
          height: 1920,
          boxSizing: 'border-box',
          backgroundColor: palette.canvasBg,
          color: palette.textPrimary,
          backgroundImage: `radial-gradient(ellipse 85% 42% at 50% 6%, ${palette.ambientTop}, transparent 68%), radial-gradient(ellipse 70% 35% at 50% 96%, ${palette.ambientBottom}, transparent 72%)`,
          fontFamily:
            'Inter, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
        }}
        className="relative w-[1080px] h-[1920px] box-border flex flex-col select-none overflow-hidden px-12 py-11"
      >
        {/* Top Broadcast Meta Strip */}
        <div className="flex items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <div
              className="w-3 h-10 rounded-full"
              style={{ backgroundColor: palette.accent }}
            />
            <div>
              <div
                style={{ color: palette.textPrimary }}
                className="text-[28px] font-black tracking-[0.16em] leading-none"
              >
                STASH
              </div>
              <div
                style={{ color: palette.textSecondary }}
                className="mt-1.5 text-[16px] font-bold uppercase tracking-[0.22em] leading-none"
              >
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
              <span
                style={{ color: palette.textPrimary }}
                className="text-[22px] font-extrabold"
              >
                {formatMatchDuration(match.duration)}
              </span>
            </div>
            <div
              style={{ color: palette.textSecondary }}
              className="mt-2 text-[17px] font-semibold"
            >
              #{match.match_id} · {computed.modeLabel}
              {computed.patchLabel ? ` · ${computed.patchLabel}` : ''}
            </div>
          </div>
        </div>

        {/* ==================== 50/50 SPLIT SPOTLIGHT CARD (PLAYER AVATAR + CRISP HERO) ==================== */}
        <div
          className="relative mt-7 rounded-[34px] overflow-hidden border shadow-2xl shrink-0"
          style={{
            backgroundColor: palette.cardBg,
            borderColor: outcomeBorder,
            backgroundImage: `radial-gradient(ellipse 65% 75% at 24% 38%, ${palette.accentGlow}, transparent 68%), radial-gradient(ellipse 65% 75% at 76% 38%, ${outcomeSoft}, transparent 68%)`,
          }}
        >
          {/* Top Outcome Edge Glow Rim */}
          <div
            className="absolute inset-x-0 top-0 h-[5px]"
            style={{ backgroundColor: outcomeColor }}
          />

          <div className="px-8 pt-7 pb-7 space-y-6">
            {/* Header Row: VICTORY/DEFEAT + Team + Level + Match Score */}
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <span
                  className="px-5 py-2.5 rounded-2xl text-[23px] font-black uppercase tracking-[0.14em] leading-none border"
                  style={{
                    backgroundColor: outcomeSoft,
                    borderColor: outcomeBorder,
                    color: outcomeText,
                  }}
                >
                  {computed.isWin ? 'VICTORY' : 'DEFEAT'}
                </span>
                <span
                  className="px-4 py-2.5 rounded-2xl border text-[18px] font-extrabold uppercase tracking-[0.12em] leading-none"
                  style={{
                    backgroundColor: palette.insetBg,
                    borderColor: palette.borderStrong,
                    color: teamColor,
                  }}
                >
                  {computed.isRadiant ? 'RADIANT' : 'DIRE'}
                </span>
                <span
                  className="px-3.5 py-2.5 rounded-2xl border text-[18px] font-black tabular-nums leading-none"
                  style={{
                    backgroundColor: palette.insetBg,
                    borderColor: palette.borderStrong,
                    color: palette.textPrimary,
                  }}
                >
                  LV {computed.target.level}
                </span>
              </div>

              <div
                className="shrink-0 px-5 py-2 rounded-2xl border text-center tabular-nums"
                style={{
                  backgroundColor: palette.insetBg,
                  borderColor: palette.borderStrong,
                }}
              >
                <div
                  style={{ color: palette.textMuted }}
                  className="text-[11px] font-extrabold uppercase tracking-[0.18em] leading-none"
                >
                  SCORE
                </div>
                <div className="mt-1 text-[28px] font-black leading-none">
                  <span style={{ color: palette.winText }}>{match.radiant_score}</span>
                  <span style={{ color: palette.textMuted }} className="mx-2">
                    –
                  </span>
                  <span style={{ color: palette.lossText }}>{match.dire_score}</span>
                </div>
              </div>
            </div>

            {/* 50 / 50 Split Showcase: Left = Player Profile Picture, Right = Crisp Hero Portrait */}
            <div className="grid grid-cols-2 gap-6">
              {/* LEFT HALF: PLAYER PROFILE */}
              <div
                className="rounded-[26px] border px-6 py-6 flex flex-col items-center justify-between gap-4"
                style={{
                  backgroundColor: palette.insetBg,
                  borderColor: palette.borderStrong,
                }}
              >
                <div className="w-full flex items-center justify-between gap-2">
                  <span
                    style={{ color: palette.textMuted }}
                    className="text-[13px] font-extrabold uppercase tracking-[0.2em]"
                  >
                    PLAYER
                  </span>
                  {computed.playerRankInfo.tier > 0 && (
                    <span
                      className="px-2.5 py-1 rounded-lg border text-[13px] font-extrabold leading-none"
                      style={{
                        borderColor: `${computed.playerRankInfo.accent}55`,
                        backgroundColor: `${computed.playerRankInfo.accent}1A`,
                        color: computed.playerRankInfo.accent,
                      }}
                    >
                      {computed.playerRankInfo.label}
                    </span>
                  )}
                </div>

                {/* Crisp 216x216 Framed Steam Avatar (zero blurry upscaling!) */}
                <div
                  className="w-[216px] h-[216px] rounded-[28px] overflow-hidden border-[3px] shadow-xl flex items-center justify-center shrink-0"
                  style={{
                    borderColor: palette.accentBorder,
                    backgroundColor: palette.elevatedBg,
                    boxShadow: `0 12px 32px -12px ${palette.accentGlow}`,
                  }}
                >
                  {playerAvatarUrl ? (
                    <StoryImg
                      rawUrl={playerAvatarUrl}
                      alt={computed.displayName}
                      fallbackText={computed.playerInitials || '?'}
                      fallbackBg={palette.elevatedBg}
                      fallbackColor={palette.textSecondary}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div
                      className="w-full h-full flex flex-col items-center justify-center gap-2"
                      style={{
                        backgroundImage: `radial-gradient(circle at 50% 35%, ${palette.accentSoft}, transparent 70%)`,
                      }}
                    >
                      {computed.playerInitials ? (
                        <span
                          style={{ color: palette.accentText }}
                          className="text-[68px] font-black tracking-tight leading-none"
                        >
                          {computed.playerInitials}
                        </span>
                      ) : (
                        <User
                          style={{ color: palette.textMuted }}
                          className="w-20 h-20"
                        />
                      )}
                    </div>
                  )}
                </div>

                <div className="w-full text-center min-w-0">
                  <div
                    style={{ color: palette.textPrimary }}
                    className="text-[30px] font-black tracking-tight truncate leading-tight"
                  >
                    {computed.displayName}
                  </div>
                </div>
              </div>

              {/* RIGHT HALF: HERO PORTRAIT */}
              <div
                className="rounded-[26px] border px-6 py-6 flex flex-col items-center justify-between gap-4"
                style={{
                  backgroundColor: palette.insetBg,
                  borderColor: palette.borderStrong,
                }}
              >
                <div className="w-full flex items-center justify-between gap-2">
                  <span
                    style={{ color: palette.textMuted }}
                    className="text-[13px] font-extrabold uppercase tracking-[0.2em]"
                  >
                    HERO
                  </span>
                  <span
                    style={{ color: outcomeText }}
                    className="text-[13px] font-extrabold uppercase tracking-[0.16em]"
                  >
                    {computed.isRadiant ? 'RADIANT' : 'DIRE'}
                  </span>
                </div>

                {/* Crisp 16:9 Framed Hero Portrait (~384x216 — matches Avatar height, razor sharp!) */}
                <div className="w-full h-[216px] flex items-center justify-center">
                  <div
                    className="w-full aspect-[16/9] max-h-[216px] rounded-[22px] overflow-hidden border-[3px] shadow-xl"
                    style={{
                      borderColor: outcomeBorder,
                      backgroundColor: palette.elevatedBg,
                    }}
                  >
                    <StoryImg
                      rawUrl={computed.hero.iconUrl}
                      alt={computed.hero.name}
                      fallbackText={computed.hero.shortName
                        .slice(0, 3)
                        .toUpperCase()}
                      fallbackBg={palette.elevatedBg}
                      fallbackColor={palette.textSecondary}
                      className="w-full h-full object-cover"
                    />
                  </div>
                </div>

                <div className="w-full text-center min-w-0">
                  <div
                    style={{ color: palette.textPrimary }}
                    className="text-[32px] font-black uppercase tracking-tight truncate leading-tight"
                  >
                    {computed.hero.name}
                  </div>
                </div>
              </div>
            </div>

            {/* Automatic Highlight Achievement Badges Strip */}
            {computed.highlightBadges.length > 0 && (
              <div className="flex items-center justify-center flex-wrap gap-3 pt-1">
                {computed.highlightBadges.map((badge) => {
                  const colors = getBadgeColors(badge.tone, palette.isLight);
                  return (
                    <span
                      key={badge.id}
                      className="inline-flex items-center gap-2 px-4 py-2 rounded-2xl border text-[18px] font-black uppercase tracking-[0.1em] leading-none"
                      style={{
                        backgroundColor: colors.bg,
                        borderColor: colors.border,
                        color: colors.text,
                      }}
                    >
                      <BadgeIcon icon={badge.icon} className="w-5 h-5 shrink-0" />
                      <span>{badge.label}</span>
                    </span>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Giant K / D / A Telemetry Hero Block */}
        <div
          className="mt-6 rounded-[28px] border px-10 py-7 flex items-center justify-between gap-6"
          style={{
            backgroundColor: palette.cardBg,
            borderColor: palette.border,
          }}
        >
          <div>
            <div
              style={{ color: palette.textMuted }}
              className="text-[16px] font-extrabold uppercase tracking-[0.2em]"
            >
              KILLS / DEATHS / ASSISTS
            </div>
            <div className="mt-2 text-[84px] font-black leading-none tabular-nums tracking-tight">
              <span style={{ color: palette.winText }}>{computed.target.kills}</span>
              <span style={{ color: palette.textMuted }} className="mx-3 opacity-55">
                /
              </span>
              <span style={{ color: palette.lossText }}>{computed.target.deaths}</span>
              <span style={{ color: palette.textMuted }} className="mx-3 opacity-55">
                /
              </span>
              <span style={{ color: palette.textPrimary }}>
                {computed.target.assists}
              </span>
            </div>
          </div>

          <div className="flex flex-col items-end gap-3 shrink-0 tabular-nums">
            <div
              className="px-5 py-2.5 rounded-2xl border text-[26px] font-black leading-none"
              style={{
                borderColor: outcomeBorder,
                backgroundColor: outcomeSoft,
                color: outcomeText,
              }}
            >
              {computed.kdaRatio.toFixed(2)}{' '}
              <span className="text-[17px] font-bold opacity-80">KDA</span>
            </div>
            <div
              className="px-4 py-2 rounded-xl border text-[19px] font-bold leading-none"
              style={{
                backgroundColor: palette.insetBg,
                borderColor: palette.border,
                color: palette.textSecondary,
              }}
            >
              KP {computed.killParticipation}%
            </div>
          </div>
        </div>

        {/* 2×2 Glass Bento Stats Grid */}
        <div className="mt-5 grid grid-cols-2 gap-5 tabular-nums">
          <div
            className="rounded-[24px] border px-7 py-6"
            style={{
              backgroundColor: palette.cardBg,
              borderColor: palette.border,
            }}
          >
            <div
              style={{ color: palette.textSecondary }}
              className="flex items-center gap-2.5 text-[16px] font-extrabold uppercase tracking-[0.16em]"
            >
              <Coins className="w-5 h-5 text-[#F5B759]" />
              <span>NET WORTH</span>
            </div>
            <div
              style={{ color: palette.goldText }}
              className="mt-2.5 text-[46px] font-black leading-none"
            >
              {formatShortNumber(computed.netWorth)}
            </div>
            <div
              style={{ color: palette.textSecondary }}
              className="mt-2 text-[19px] font-semibold"
            >
              {computed.target.gold_per_min ?? 0} GPM ·{' '}
              {computed.target.xp_per_min ?? 0} XPM
            </div>
          </div>

          <div
            className="rounded-[24px] border px-7 py-6"
            style={{
              backgroundColor: palette.cardBg,
              borderColor: palette.border,
            }}
          >
            <div
              style={{ color: palette.textSecondary }}
              className="flex items-center gap-2.5 text-[16px] font-extrabold uppercase tracking-[0.16em]"
            >
              <Flame className="w-5 h-5 text-[#F97316]" />
              <span>HERO DAMAGE</span>
            </div>
            <div
              style={{ color: palette.textPrimary }}
              className="mt-2.5 text-[46px] font-black leading-none"
            >
              {formatShortNumber(computed.heroDmg)}
            </div>
            <div
              style={{ color: palette.textSecondary }}
              className="mt-2 text-[19px] font-semibold"
            >
              {computed.dmgShare}% of team damage
            </div>
          </div>

          <div
            className="rounded-[24px] border px-7 py-6"
            style={{
              backgroundColor: palette.cardBg,
              borderColor: palette.border,
            }}
          >
            <div
              style={{ color: palette.textSecondary }}
              className="flex items-center gap-2.5 text-[16px] font-extrabold uppercase tracking-[0.16em]"
            >
              <Swords className="w-5 h-5 text-[#38BDF8]" />
              <span>LAST HITS / DENIES</span>
            </div>
            <div
              style={{ color: palette.textPrimary }}
              className="mt-2.5 text-[44px] font-black leading-none"
            >
              {computed.target.last_hits}{' '}
              <span style={{ color: palette.textMuted }}>/</span>{' '}
              <span style={{ color: palette.textSecondary }}>
                {computed.target.denies}
              </span>
            </div>
          </div>

          <div
            className="rounded-[24px] border px-7 py-6"
            style={{
              backgroundColor: palette.cardBg,
              borderColor: palette.border,
            }}
          >
            <div
              style={{ color: palette.textSecondary }}
              className="flex items-center gap-2.5 text-[16px] font-extrabold uppercase tracking-[0.16em]"
            >
              <Shield className="w-5 h-5 text-[#34D399]" />
              <span>TOWER DAMAGE</span>
            </div>
            <div
              style={{ color: palette.textPrimary }}
              className="mt-2.5 text-[44px] font-black leading-none"
            >
              {formatShortNumber(computed.towerDmg)}
            </div>
            {computed.healing >= 1000 && (
              <div
                style={{ color: palette.winText }}
                className="mt-1.5 text-[17px] font-semibold"
              >
                +{formatShortNumber(computed.healing)} Healing
              </div>
            )}
          </div>
        </div>

        {/* Final Item Build Card */}
        <div
          className="mt-5 rounded-[28px] border px-8 py-6 space-y-5"
          style={{
            backgroundColor: palette.cardBg,
            borderColor: palette.border,
          }}
        >
          <div className="flex items-center justify-between gap-4">
            <div
              style={{ color: palette.textSecondary }}
              className="flex items-center gap-2.5 text-[18px] font-extrabold uppercase tracking-[0.18em]"
            >
              <Award style={{ color: palette.accent }} className="w-5 h-5" />
              <span>FINAL BUILD</span>
            </div>

            <div className="flex items-center gap-2.5">
              <span
                className="px-3.5 py-1.5 rounded-xl border text-[15px] font-extrabold leading-none"
                style={
                  computed.hasScepter
                    ? {
                        backgroundColor: 'rgba(56, 189, 248, 0.18)',
                        borderColor: 'rgba(56, 189, 248, 0.65)',
                        color: palette.isLight ? '#0369A1' : '#7DD3FC',
                      }
                    : {
                        backgroundColor: palette.insetBg,
                        borderColor: palette.border,
                        color: palette.textMuted,
                      }
                }
              >
                SCEPTER
              </span>
              <span
                className="px-3.5 py-1.5 rounded-xl border text-[15px] font-extrabold leading-none"
                style={
                  computed.hasShard
                    ? {
                        backgroundColor: 'rgba(96, 165, 250, 0.18)',
                        borderColor: 'rgba(96, 165, 250, 0.65)',
                        color: palette.isLight ? '#1D4ED8' : '#93C5FD',
                      }
                    : {
                        backgroundColor: palette.insetBg,
                        borderColor: palette.border,
                        color: palette.textMuted,
                      }
                }
              >
                SHARD
              </span>
            </div>
          </div>

          {/* 6 Main Inventory Slots */}
          <div className="grid grid-cols-6 gap-3.5">
            {computed.mainItems.map((url, idx) => (
              <div
                key={`main-${idx}-${url ?? 'empty'}`}
                style={{
                  backgroundColor: palette.insetBg,
                  borderColor: palette.borderStrong,
                }}
                className="aspect-[88/64] rounded-2xl overflow-hidden border shadow-inner"
              >
                {url ? (
                  <StoryImg
                    rawUrl={url}
                    alt={`Item ${idx + 1}`}
                    fallbackBg={palette.insetBg}
                    fallbackColor={palette.textMuted}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div
                    style={{ backgroundColor: palette.insetBg }}
                    className="w-full h-full"
                  />
                )}
              </div>
            ))}
          </div>

          {/* Neutral Item + Backpack Strip */}
          <div className="flex items-center justify-between gap-6 pt-1">
            <div className="flex items-center gap-3">
              <span
                style={{ color: palette.textMuted }}
                className="text-[14px] font-bold uppercase tracking-[0.16em]"
              >
                BACKPACK
              </span>
              <div className="flex items-center gap-2.5">
                {computed.backpackItems.map((url, idx) => (
                  <div
                    key={`bp-${idx}-${url ?? 'empty'}`}
                    style={{
                      backgroundColor: palette.insetBg,
                      borderColor: palette.border,
                    }}
                    className="w-[78px] h-[56px] rounded-xl overflow-hidden border opacity-80"
                  >
                    {url ? (
                      <StoryImg
                        rawUrl={url}
                        alt={`Backpack ${idx + 1}`}
                        fallbackBg={palette.insetBg}
                        fallbackColor={palette.textMuted}
                        className="w-full h-full object-cover"
                      />
                    ) : null}
                  </div>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-3">
              <span
                style={{ color: palette.textMuted }}
                className="text-[14px] font-bold uppercase tracking-[0.16em]"
              >
                NEUTRAL
              </span>
              <div
                style={{
                  backgroundColor: palette.insetBg,
                  borderColor: palette.accentBorder,
                }}
                className="w-[68px] h-[68px] rounded-full overflow-hidden border-2 shadow-md"
              >
                {computed.neutralIcon ? (
                  <StoryImg
                    rawUrl={computed.neutralIcon}
                    alt="Neutral item"
                    fallbackBg={palette.insetBg}
                    fallbackColor={palette.textMuted}
                    className="w-full h-full object-cover"
                  />
                ) : null}
              </div>
            </div>
          </div>
        </div>

        {/* Bottom 5v5 Match Lineup Footer */}
        <div
          className="mt-auto pt-7 border-t flex items-center justify-between gap-4"
          style={{ borderColor: palette.divider }}
        >
          {/* Radiant 5 */}
          <div className="flex items-center gap-1.5">
            {computed.radiantLineup.map((item) => {
              const isMe = item.slot === computed.target.player_slot;
              return (
                <div
                  key={item.slot}
                  style={{
                    backgroundColor: palette.insetBg,
                    borderColor: isMe
                      ? palette.winColor
                      : `${palette.winColor}66`,
                  }}
                  className={`w-[74px] h-[46px] rounded-xl overflow-hidden border-2 ${
                    isMe ? 'scale-105 shadow-lg' : 'opacity-80'
                  }`}
                >
                  <StoryImg
                    rawUrl={item.hero.iconUrl}
                    alt={item.hero.name}
                    fallbackBg={palette.insetBg}
                    fallbackColor={palette.textMuted}
                    className="w-full h-full object-cover"
                  />
                </div>
              );
            })}
          </div>

          <span
            style={{ color: palette.textMuted }}
            className="text-[16px] font-black uppercase tracking-[0.18em]"
          >
            VS
          </span>

          {/* Dire 5 */}
          <div className="flex items-center gap-1.5">
            {computed.direLineup.map((item) => {
              const isMe = item.slot === computed.target.player_slot;
              return (
                <div
                  key={item.slot}
                  style={{
                    backgroundColor: palette.insetBg,
                    borderColor: isMe
                      ? palette.lossColor
                      : `${palette.lossColor}66`,
                  }}
                  className={`w-[74px] h-[46px] rounded-xl overflow-hidden border-2 ${
                    isMe ? 'scale-105 shadow-lg' : 'opacity-80'
                  }`}
                >
                  <StoryImg
                    rawUrl={item.hero.iconUrl}
                    alt={item.hero.name}
                    fallbackBg={palette.insetBg}
                    fallbackColor={palette.textMuted}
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
