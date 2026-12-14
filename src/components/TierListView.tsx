import { memo, useMemo, useState } from 'react';
import { ArrowDownWideNarrow, Flame } from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';
import type { HeroBuild, PositionId, RankBracketKey } from '../types/builds';
import { formatPct } from '../utils/format';
import {
  RANK_BRACKET_ORDER,
  TIER_META,
  TIER_ORDER,
  type RoleTierList,
  type TierHeroEntry,
  type TierRank,
  type TierSortMode,
} from '../utils/tierList';
import { AttributeIcon } from './AttributeIcon';

const POSITIONS: PositionId[] = [1, 2, 3, 4, 5];

export type TierFilterValue = TierRank | 'ALL';

interface TierControlsBarProps {
  selectedBracket: RankBracketKey;
  onSelectBracket: (bracket: RankBracketKey) => void;
  multiRankAvailable: boolean;
  selectedRole: PositionId;
  onSelectRole: (pos: PositionId) => void;
  tierFilter: TierFilterValue;
  onTierFilterChange: (tier: TierFilterValue) => void;
  sortMode: TierSortMode;
  onCycleSort: () => void;
  tierCounts: Record<TierRank, number>;
}

export const TierControlsBar = memo(function TierControlsBar({
  selectedBracket,
  onSelectBracket,
  multiRankAvailable,
  selectedRole,
  onSelectRole,
  tierFilter,
  onTierFilterChange,
  sortMode,
  onCycleSort,
  tierCounts,
}: TierControlsBarProps) {
  const { t } = useI18n();
  const sortLabel = t.tierSortLabels[sortMode];

  return (
    <div className="bg-[#050608] border-b border-white/[0.06]">
      <div className="max-w-4xl mx-auto px-3 py-2 space-y-1.5">
        {multiRankAvailable && (
          <div
            role="tablist"
            aria-label={t.tierRankAria}
            dir="ltr"
            className="grid grid-cols-3 gap-1"
          >
            {RANK_BRACKET_ORDER.map((rk) => {
              const active = selectedBracket === rk;
              return (
                <button
                  key={rk}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => onSelectBracket(rk)}
                  className={`min-w-0 h-7 px-1.5 rounded-lg border text-[10.5px] font-bold truncate transition-transform active:scale-95 ${
                    active
                      ? 'bg-[#E5B552]/18 border-[#E5B552]/65 text-[#F6D588]'
                      : 'bg-[#111318] border-white/[0.07] text-[#98A2B3] hover:text-[#F4F6FA]'
                  }`}
                >
                  {t.bracketShortLabels[rk]}
                </button>
              );
            })}
          </div>
        )}

        <div
          role="tablist"
          aria-label={t.tierRolesAria}
          dir="ltr"
          className="grid grid-cols-5 gap-1.5"
        >
          {POSITIONS.map((pos) => {
            const meta = t.positions[pos];
            const active = selectedRole === pos;
            return (
              <button
                key={pos}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onSelectRole(pos)}
                className={`min-w-0 min-h-[44px] px-1 py-1 rounded-xl border flex flex-col items-center justify-center transition-transform active:scale-95 ${
                  active
                    ? 'bg-[#181B22] border-[#E5B552]/75 text-[#F4F6FA]'
                    : 'bg-[#111318] border-white/[0.08] text-[#98A2B3] hover:text-[#F4F6FA]'
                }`}
              >
                <span
                  className={`text-[11px] font-bold leading-none ${
                    active ? 'text-[#F6D588]' : ''
                  }`}
                >
                  {meta.shortLabel}
                </span>
                <span className="text-[10px] leading-tight mt-0.5 truncate max-w-full opacity-90">
                  {meta.label}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center justify-between gap-1.5">
          <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
            <button
              type="button"
              onClick={() => onTierFilterChange('ALL')}
              aria-pressed={tierFilter === 'ALL'}
              className={`h-7 px-2 rounded-lg text-[11px] font-bold border transition-transform active:scale-95 shrink-0 ${
                tierFilter === 'ALL'
                  ? 'bg-[#E5B552]/18 border-[#E5B552]/65 text-[#F6D588]'
                  : 'bg-[#111318] border-white/[0.07] text-[#98A2B3] hover:text-[#F4F6FA]'
              }`}
            >
              {t.tierAll}
            </button>
            {TIER_ORDER.map((tier) => {
              const count = tierCounts[tier] ?? 0;
              if (count === 0) return null;
              const active = tierFilter === tier;
              const meta = TIER_META[tier];
              return (
                <button
                  key={tier}
                  type="button"
                  onClick={() => onTierFilterChange(active ? 'ALL' : tier)}
                  aria-pressed={active}
                  className={`h-7 px-2 rounded-lg text-[11px] font-extrabold border transition-transform active:scale-95 shrink-0 ${
                    active
                      ? meta.pillActiveClass
                      : 'bg-[#111318] border-white/[0.07] text-[#98A2B3] hover:text-[#F4F6FA]'
                  }`}
                >
                  {tier}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={onCycleSort}
            aria-label={t.tierSortAria(sortLabel)}
            className="h-7 px-2.5 rounded-lg bg-[#111318] border border-white/[0.09] text-[11px] font-semibold text-[#D0D5DD] hover:text-[#F4F6FA] inline-flex items-center gap-1 shrink-0 active:scale-95 transition-transform"
          >
            <ArrowDownWideNarrow className="w-3.5 h-3.5 text-[#E5B552]" />
            <span>{sortLabel}</span>
          </button>
        </div>
      </div>
    </div>
  );
});

interface TierHeroCardProps {
  entry: TierHeroEntry;
  displayRank: number;
  showTierBadge: boolean;
  onSelectHero: (hero: HeroBuild, pos: PositionId) => void;
}

const TierHeroCard = memo(function TierHeroCard({
  entry,
  displayRank,
  showTierBadge,
  onSelectHero,
}: TierHeroCardProps) {
  const { t } = useI18n();
  const [imgFailed, setImgFailed] = useState(false);
  const tierMeta = TIER_META[entry.tier];
  const wrColor =
    entry.winRate >= 51.5
      ? 'text-[#3FD67F]'
      : entry.winRate < 48.5
        ? 'text-[#F06454]'
        : 'text-[#F4F6FA]';

  return (
    <button
      type="button"
      onClick={() => onSelectHero(entry.hero, entry.position)}
      className={`hero-card-perf group relative flex flex-col rounded-xl bg-[#111318] border ${tierMeta.borderAccentClass} hover:border-[#E5B552]/60 active:scale-[0.97] transition-transform overflow-hidden text-start focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E5B552]`}
    >
      <div className="relative w-full aspect-[16/10] bg-[#0A0C10] overflow-hidden">
        {!imgFailed ? (
          <img
            src={entry.hero.iconUrl}
            alt={entry.hero.name}
            loading="lazy"
            decoding="async"
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-[#181B22] text-xs font-bold text-[#98A2B3]">
            {entry.hero.shortName.slice(0, 3).toUpperCase()}
          </div>
        )}

        <div className="absolute inset-x-0 bottom-0 h-6 bg-gradient-to-t from-[#111318] to-transparent pointer-events-none" />

        <div className="absolute top-1 left-1 flex items-center gap-1" dir="ltr">
          <span className="px-1.5 py-0.5 rounded bg-black/75 border border-white/10 text-[9px] font-bold text-[#F4F6FA] tabular-nums leading-none">
            #{displayRank}
          </span>
          {showTierBadge && (
            <span
              className={`px-1.5 py-0.5 rounded text-[9px] font-black leading-none border ${tierMeta.badgeClass}`}
            >
              {entry.tier}
            </span>
          )}
        </div>

        <span className="absolute top-1 right-1 bg-black/75 rounded-full p-0.5 border border-white/10">
          <AttributeIcon attr={entry.hero.primaryAttr} className="w-3 h-3" />
        </span>
      </div>

      <div className="px-2 py-1.5 flex flex-col gap-0.5 min-w-0">
        <span
          dir="ltr"
          className="text-xs font-semibold text-[#F4F6FA] leading-tight truncate text-start"
        >
          {entry.hero.name}
        </span>
        <div className="flex items-center justify-between gap-1 text-[10px] tabular-nums leading-tight">
          <span dir="ltr" className={`font-bold ${wrColor}`}>
            {formatPct(entry.winRate)}
          </span>
          <span className="text-[#98A2B3] truncate">
            {formatPct(entry.rolePickRate)} {t.tierPickSuffix}
          </span>
        </div>
      </div>
    </button>
  );
});

interface TierListViewProps {
  roleTierList: RoleTierList;
  multiRankAvailable: boolean;
  tierFilter: TierFilterValue;
  sortMode: TierSortMode;
  patch: string;
  onSelectHero: (hero: HeroBuild, pos: PositionId) => void;
}

export const TierListView = memo(function TierListView({
  roleTierList,
  multiRankAvailable,
  tierFilter,
  sortMode,
  patch,
  onSelectHero,
}: TierListViewProps) {
  const { t } = useI18n();
  const roleMeta = t.positions[roleTierList.position];
  const bracketLabel = multiRankAvailable
    ? t.bracketShortLabels[roleTierList.bracket]
    : 'Legend–Immortal';

  const flatSortedEntries = useMemo(() => {
    const base =
      tierFilter === 'ALL'
        ? roleTierList.entries
        : roleTierList.byTier[tierFilter];

    if (sortMode === 'winRate') {
      return [...base].sort((a, b) => b.winRate - a.winRate || b.matchCount - a.matchCount);
    }
    if (sortMode === 'pickRate') {
      return [...base].sort((a, b) => b.rolePickRate - a.rolePickRate || b.winRate - a.winRate);
    }
    return base;
  }, [roleTierList, tierFilter, sortMode]);

  const visibleTiers = useMemo(() => {
    const tiers = tierFilter === 'ALL' ? TIER_ORDER : [tierFilter];
    return tiers.filter((tier) => roleTierList.byTier[tier].length > 0);
  }, [roleTierList, tierFilter]);

  if (roleTierList.entries.length === 0) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16 text-center space-y-2">
        <p className="text-sm font-semibold text-[#F4F6FA]">
          {t.tierNoData(roleMeta.shortLabel)}
        </p>
        <p className="text-xs text-[#98A2B3]">{t.tierNoDataHint}</p>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-3 py-3 space-y-4 pb-10">
      <div className="flex items-center justify-between gap-2 px-1 text-[11px] text-[#98A2B3]">
        <div className="flex items-center gap-1.5 min-w-0">
          <Flame className="w-3.5 h-3.5 text-[#E5B552] shrink-0" />
          <span className="font-semibold text-[#F4F6FA] shrink-0">
            {roleMeta.shortLabel} {roleMeta.label}
          </span>
          <span className="text-white/20">·</span>
          <span dir="ltr" className="truncate">
            {bracketLabel} · {patch} · {roleTierList.entries.length}
          </span>
        </div>
        <span className="text-[10px] text-[#6B7485] shrink-0">
          {t.tierTapHeroHint}
        </span>
      </div>

      {sortMode === 'meta' ? (
        <div className="space-y-4">
          {visibleTiers.map((tier) => {
            const entries = roleTierList.byTier[tier];
            const meta = TIER_META[tier];
            return (
              <section key={tier} aria-label={t.tierHeaderLabel(tier)} className="space-y-2">
                <div
                  className={`flex items-center justify-between px-2.5 py-1.5 rounded-xl border ${meta.headerBgClass}`}
                >
                  <div className="flex items-center gap-2">
                    <span
                      className={`w-6 h-6 rounded-lg border text-xs font-black flex items-center justify-center ${meta.badgeClass}`}
                    >
                      {meta.label}
                    </span>
                    <span className="text-xs font-bold text-[#F4F6FA]">
                      {t.tierHeaderLabel(tier)}
                    </span>
                    <span className="text-[11px] text-[#98A2B3]">
                      · {t.tierMetaSubtitles[tier]}
                    </span>
                  </div>
                  <span className="text-[11px] font-semibold text-[#98A2B3] tabular-nums">
                    {entries.length}
                  </span>
                </div>

                <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-2">
                  {entries.map((entry) => (
                    <TierHeroCard
                      key={entry.hero.id}
                      entry={entry}
                      displayRank={entry.rank}
                      showTierBadge={false}
                      onSelectHero={onSelectHero}
                    />
                  ))}
                </div>
              </section>
            );
          })}
        </div>
      ) : (
        <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-2">
          {flatSortedEntries.map((entry, idx) => (
            <TierHeroCard
              key={entry.hero.id}
              entry={entry}
              displayRank={idx + 1}
              showTierBadge={true}
              onSelectHero={onSelectHero}
            />
          ))}
        </div>
      )}
    </div>
  );
});
