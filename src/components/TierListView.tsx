import { memo, useMemo, useState } from 'react';
import { ArrowDownWideNarrow, LayoutGrid, LayoutList, Swords } from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';
import type { HeroBuild, PositionId, RankBracketKey } from '../types/builds';
import { formatCompactCount, formatPct } from '../utils/format';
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
export type TierViewMode = 'tiers' | 'list';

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
  viewMode: TierViewMode;
  onViewModeChange: (mode: TierViewMode) => void;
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
  viewMode,
  onViewModeChange,
  tierCounts,
}: TierControlsBarProps) {
  const { t } = useI18n();
  const sortLabel = t.tierSortLabels[sortMode];

  return (
    <div
      style={{ backgroundColor: 'var(--bg-nav)' }}
      className="backdrop-blur-md border-b border-[var(--border-subtle)]"
    >
      <div className="max-w-5xl mx-auto px-3 py-2 space-y-1.5">
        {/* Compact Role Segmented Bar */}
        <div
          role="tablist"
          aria-label={t.tierRolesAria}
          dir="ltr"
          className="grid grid-cols-5 gap-1 p-0.5 rounded-xl bg-[var(--bg-inset)] border border-[var(--border-subtle)]"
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
                className={`min-w-0 h-8 px-1 rounded-lg flex flex-col items-center justify-center transition-all active:scale-95 ${
                  active
                    ? 'bg-[var(--accent)] text-[var(--accent-on)] shadow-xs'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                <span className="text-[10.5px] font-black leading-none">
                  {meta.tag}
                </span>
                <span className="text-[9px] font-semibold leading-tight truncate max-w-full opacity-90">
                  {meta.label}
                </span>
              </button>
            );
          })}
        </div>

        {/* Rank Bracket Segmented Row (when available) */}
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
                  className={`min-w-0 h-6.5 px-1.5 rounded-lg border text-[10px] font-bold truncate transition-all active:scale-95 ${
                    active
                      ? 'bg-[var(--accent-soft)] border-[var(--accent-border)] text-[var(--accent-text)]'
                      : 'bg-[var(--bg-card)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {t.bracketShortLabels[rk]}
                </button>
              );
            })}
          </div>
        )}

        {/* Tier Filter Pills + Sort + View Mode Toggle (Tier Grid vs Categorized List) */}
        <div className="flex items-center justify-between gap-1.5">
          <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
            <button
              type="button"
              onClick={() => onTierFilterChange('ALL')}
              aria-pressed={tierFilter === 'ALL'}
              className={`h-7 px-2 rounded-full text-[10.5px] font-bold border transition-all active:scale-95 shrink-0 ${
                tierFilter === 'ALL'
                  ? 'bg-[var(--accent-soft)] border-[var(--accent-border)] text-[var(--accent-text)]'
                  : 'bg-[var(--bg-card)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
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
                  className={`h-7 px-2 rounded-full text-[10.5px] font-extrabold border transition-all active:scale-95 shrink-0 ${
                    active
                      ? meta.pillActiveClass
                      : 'bg-[var(--bg-card)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {tier}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={onCycleSort}
              aria-label={t.tierSortAria(sortLabel)}
              className="h-7 px-2 rounded-full bg-[var(--bg-card)] border border-[var(--border-subtle)] text-[10px] font-bold text-[var(--text-primary)] hover:border-[var(--border-strong)] inline-flex items-center gap-1 active:scale-95 transition-transform"
            >
              <ArrowDownWideNarrow className="w-3 h-3 text-[var(--accent)]" />
              <span>{sortLabel}</span>
            </button>

            <div
              role="group"
              aria-label="Tier list layout"
              className="h-7 p-0.5 rounded-lg bg-[var(--bg-inset)] border border-[var(--border-subtle)] flex items-center"
            >
              <button
                type="button"
                onClick={() => onViewModeChange('tiers')}
                aria-label={t.tierViewGridAria}
                aria-pressed={viewMode === 'tiers'}
                title={t.tierViewGridAria}
                className={`w-6.5 h-full rounded-md flex items-center justify-center transition-colors ${
                  viewMode === 'tiers'
                    ? 'bg-[var(--bg-card)] text-[var(--accent)] shadow-xs border border-[var(--border-subtle)]'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
              >
                <LayoutGrid className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onViewModeChange('list')}
                aria-label={t.tierViewListAria}
                aria-pressed={viewMode === 'list'}
                title={t.tierViewListAria}
                className={`w-6.5 h-full rounded-md flex items-center justify-center transition-colors ${
                  viewMode === 'list'
                    ? 'bg-[var(--bg-card)] text-[var(--accent)] shadow-xs border border-[var(--border-subtle)]'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
              >
                <LayoutList className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
});

/* ==================== COMPACT CLASSIC TIER TILE (DEFAULT MODE) ==================== */

const CompactTierTile = memo(function CompactTierTile({
  entry,
  displayRank,
  showTierBadge,
  onSelectHero,
}: {
  entry: TierHeroEntry;
  displayRank: number;
  showTierBadge: boolean;
  onSelectHero: (hero: HeroBuild, pos: PositionId) => void;
}) {
  const [imgFailed, setImgFailed] = useState(false);
  const tierMeta = TIER_META[entry.tier];
  const wrColor =
    entry.winRate >= 51.5
      ? 'text-[var(--win)]'
      : entry.winRate < 48.5
        ? 'text-[var(--loss)]'
        : 'text-[var(--text-primary)]';

  return (
    <button
      type="button"
      onClick={() => onSelectHero(entry.hero, entry.position)}
      className="hero-tile-perf group rounded-lg bg-[var(--bg-card)] border border-[var(--border-subtle)] hover:border-[var(--accent-border)] overflow-hidden text-start active:scale-95 transition-transform flex flex-col focus:outline-none focus-visible:ring-1 focus-visible:ring-[var(--accent-border)]"
    >
      <div className="relative aspect-[16/10] w-full bg-black/60 overflow-hidden">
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
          <div className="w-full h-full flex items-center justify-center text-[9px] font-bold text-white/60">
            {entry.hero.shortName.slice(0, 3).toUpperCase()}
          </div>
        )}

        <div
          className="absolute top-0.5 left-0.5 flex items-center gap-0.5"
          dir="ltr"
        >
          <span className="px-1 py-0.5 rounded bg-black/80 text-[8px] font-extrabold text-white tabular-nums leading-none">
            #{displayRank}
          </span>
          {showTierBadge && (
            <span
              className={`px-1 py-0.5 rounded text-[8px] font-black leading-none border ${tierMeta.badgeClass}`}
            >
              {entry.tier}
            </span>
          )}
        </div>
      </div>

      <div className="px-1.5 py-1 flex flex-col gap-0.5 min-w-0">
        <span
          dir="ltr"
          className="text-[10px] font-bold text-[var(--text-primary)] truncate leading-tight"
        >
          {entry.hero.name}
        </span>
        <div
          dir="ltr"
          className="flex items-center justify-between gap-0.5 text-[9px] tabular-nums leading-none"
        >
          <span className={`font-extrabold ${wrColor}`}>
            {formatPct(entry.winRate)}
          </span>
          <span className="text-[var(--text-muted)] font-semibold">
            {formatPct(entry.rolePickRate)}
          </span>
        </div>
      </div>
    </button>
  );
});

/* ==================== PRECISION LEADERBOARD ROW (LIST MODE) ==================== */

const LeaderboardRow = memo(function LeaderboardRow({
  entry,
  displayRank,
  onSelectHero,
}: {
  entry: TierHeroEntry;
  displayRank: number;
  onSelectHero: (hero: HeroBuild, pos: PositionId) => void;
}) {
  const { t } = useI18n();
  const [imgFailed, setImgFailed] = useState(false);
  const tierMeta = TIER_META[entry.tier];
  const wrFill = Math.min(100, Math.max(8, ((entry.winRate - 44) / 14) * 100));
  const wrColor =
    entry.winRate >= 51.5
      ? 'text-[var(--win)]'
      : entry.winRate < 48.5
        ? 'text-[var(--loss)]'
        : 'text-[var(--text-primary)]';

  return (
    <button
      type="button"
      onClick={() => onSelectHero(entry.hero, entry.position)}
      className="hero-row-perf w-full px-2.5 py-2 grid grid-cols-[24px_1fr_28px_68px_42px] items-center gap-2 text-start hover:bg-[var(--bg-elevated)] active:bg-[var(--bg-elevated)] transition-colors focus:outline-none focus-visible:bg-[var(--bg-elevated)]"
    >
      <span
        dir="ltr"
        className="text-[11.5px] font-extrabold text-[var(--text-muted)] tabular-nums text-center"
      >
        {displayRank}
      </span>

      <div className="flex items-center gap-2 min-w-0">
        <div className="relative w-11 h-[28px] rounded-md overflow-hidden bg-black/50 border border-[var(--border-subtle)] shrink-0">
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
            <div className="w-full h-full flex items-center justify-center text-[9px] font-bold text-[var(--text-secondary)]">
              {entry.hero.shortName.slice(0, 3).toUpperCase()}
            </div>
          )}
        </div>
        <div className="min-w-0 flex-1">
          <div
            dir="ltr"
            className="text-[13px] font-bold text-[var(--text-primary)] truncate leading-tight"
          >
            {entry.hero.name}
          </div>
          <div className="mt-0.5 flex items-center gap-1 text-[9.5px] text-[var(--text-muted)] tabular-nums leading-none">
            <AttributeIcon attr={entry.hero.primaryAttr} className="w-2.5 h-2.5 shrink-0" />
            <span dir="ltr">{formatCompactCount(entry.matchCount)}</span>
            <span className="truncate">{t.gamesShort}</span>
          </div>
        </div>
      </div>

      <div className="flex justify-center">
        <span
          className={`w-6 h-6 rounded-md border text-[11px] font-black flex items-center justify-center leading-none ${tierMeta.badgeClass}`}
        >
          {entry.tier}
        </span>
      </div>

      <div className="tabular-nums text-end">
        <div dir="ltr" className={`text-[12px] font-extrabold leading-none ${wrColor}`}>
          {formatPct(entry.winRate)}
        </div>
        <div className="mt-1 w-full h-[3px] rounded-full bg-[var(--bg-inset)] overflow-hidden">
          <div
            className="h-full rounded-full"
            style={{
              width: `${wrFill}%`,
              backgroundColor:
                entry.winRate >= 51.5
                  ? 'var(--win)'
                  : entry.winRate < 48.5
                    ? 'var(--loss)'
                    : 'var(--accent)',
            }}
          />
        </div>
      </div>

      <span
        dir="ltr"
        className="text-[11px] font-semibold text-[var(--text-secondary)] tabular-nums text-end"
      >
        {formatPct(entry.rolePickRate)}
      </span>
    </button>
  );
});

interface TierListViewProps {
  roleTierList: RoleTierList;
  multiRankAvailable: boolean;
  tierFilter: TierFilterValue;
  sortMode: TierSortMode;
  viewMode: TierViewMode;
  patch: string;
  onSelectHero: (hero: HeroBuild, pos: PositionId) => void;
  onOpenCounterPicker?: () => void;
}

export const TierListView = memo(function TierListView({
  roleTierList,
  multiRankAvailable,
  tierFilter,
  sortMode,
  viewMode,
  patch,
  onSelectHero,
  onOpenCounterPicker,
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
      return [...base].sort(
        (a, b) => b.winRate - a.winRate || b.matchCount - a.matchCount,
      );
    }
    if (sortMode === 'pickRate') {
      return [...base].sort(
        (a, b) => b.rolePickRate - a.rolePickRate || b.winRate - a.winRate,
      );
    }
    return base;
  }, [roleTierList, tierFilter, sortMode]);

  const visibleTiers = useMemo(() => {
    const tiers = tierFilter === 'ALL' ? TIER_ORDER : [tierFilter];
    return tiers
      .map((tier) => ({ tier, entries: roleTierList.byTier[tier] }))
      .filter((group) => group.entries.length > 0);
  }, [roleTierList, tierFilter]);

  if (roleTierList.entries.length === 0) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-16 text-center space-y-2">
        <p className="text-sm font-bold text-[var(--text-primary)]">
          {t.tierNoData(roleMeta.shortLabel)}
        </p>
        <p className="text-xs text-[var(--text-secondary)]">{t.tierNoDataHint}</p>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-3 pt-2.5 pb-22 space-y-3">
      {/* Meta Context Line */}
      <div className="flex items-center justify-between gap-2 px-0.5 text-[11px] text-[var(--text-secondary)]">
        <div className="flex items-center gap-1.5 min-w-0">
          <span className="font-extrabold text-[var(--text-primary)] shrink-0">
            {roleMeta.shortLabel} {roleMeta.label}
          </span>
          <span className="opacity-35">·</span>
          <span dir="ltr" className="truncate font-medium">
            {bracketLabel} · {patch}
          </span>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          {onOpenCounterPicker && (
            <button
              type="button"
              onClick={onOpenCounterPicker}
              className="h-6 px-2 rounded-full bg-[var(--accent-soft)] border border-[var(--accent-border)] text-[10px] font-bold text-[var(--accent-text)] inline-flex items-center gap-1 active:scale-95 transition-transform"
            >
              <Swords className="w-2.5 h-2.5 shrink-0" />
              <span>{t.counterPickerBtn}</span>
            </button>
          )}
          <span className="text-[10.5px] font-bold text-[var(--text-muted)] tabular-nums shrink-0">
            {t.heroCountPill(flatSortedEntries.length)}
          </span>
        </div>
      </div>

      {/* ==================== MODE A (DEFAULT): CLASSIC TIER LIST ==================== */}
      {viewMode === 'tiers' ? (
        sortMode === 'meta' ? (
          <div className="space-y-3">
            {visibleTiers.map(({ tier, entries }) => {
              const meta = TIER_META[tier];
              return (
                <section
                  key={tier}
                  aria-label={t.tierHeaderLabel(tier)}
                  className="rounded-xl bg-[var(--bg-card)] border border-[var(--border-subtle)] stash-card-shadow overflow-hidden"
                >
                  {/* Classic Tier Banner */}
                  <div
                    className={`px-2.5 py-1.5 border-b flex items-center justify-between gap-2 ${meta.headerBgClass}`}
                  >
                    <div className="flex items-center gap-2">
                      <span
                        className={`w-6 h-6 rounded-md border text-xs font-black flex items-center justify-center leading-none ${meta.badgeClass}`}
                      >
                        {meta.label}
                      </span>
                      <span className="text-xs font-extrabold text-[var(--text-primary)]">
                        {t.tierHeaderLabel(tier)}
                      </span>
                      <span className="text-[10.5px] font-medium text-[var(--text-secondary)]">
                        · {t.tierMetaSubtitles[tier]}
                      </span>
                    </div>
                    <span className="text-[10.5px] font-bold text-[var(--text-secondary)] tabular-nums">
                      {entries.length}
                    </span>
                  </div>

                  {/* Crisp Compact 4-Column Tier Tiles */}
                  <div className="p-2 grid grid-cols-4 sm:grid-cols-6 md:grid-cols-8 gap-1.5">
                    {entries.map((entry) => (
                      <CompactTierTile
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
          <div className="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-8 gap-1.5">
            {flatSortedEntries.map((entry, idx) => (
              <CompactTierTile
                key={entry.hero.id}
                entry={entry}
                displayRank={idx + 1}
                showTierBadge={true}
                onSelectHero={onSelectHero}
              />
            ))}
          </div>
        )
      ) : /* ==================== MODE B: CATEGORIZED LEADERBOARD LIST ==================== */
      sortMode === 'meta' ? (
        <div className="space-y-3">
          {visibleTiers.map(({ tier, entries }) => {
            const meta = TIER_META[tier];
            return (
              <section
                key={tier}
                aria-label={t.tierHeaderLabel(tier)}
                className="rounded-xl bg-[var(--bg-card)] border border-[var(--border-subtle)] stash-card-shadow overflow-hidden"
              >
                <div
                  className={`px-2.5 py-1.5 border-b flex items-center justify-between gap-2 ${meta.headerBgClass}`}
                >
                  <div className="flex items-center gap-2">
                    <span
                      className={`w-6 h-6 rounded-md border text-xs font-black flex items-center justify-center leading-none ${meta.badgeClass}`}
                    >
                      {meta.label}
                    </span>
                    <span className="text-xs font-extrabold text-[var(--text-primary)]">
                      {t.tierHeaderLabel(tier)}
                    </span>
                    <span className="text-[10.5px] font-medium text-[var(--text-secondary)]">
                      · {t.tierMetaSubtitles[tier]}
                    </span>
                  </div>
                  <span className="text-[10.5px] font-bold text-[var(--text-secondary)] tabular-nums">
                    {entries.length}
                  </span>
                </div>

                <div className="px-2.5 py-1.5 bg-[var(--bg-inset)] border-b border-[var(--border-subtle)] grid grid-cols-[24px_1fr_28px_68px_42px] items-center gap-2 text-[9px] font-black uppercase tracking-wider text-[var(--text-muted)]">
                  <span className="text-center">#</span>
                  <span>{t.colHero}</span>
                  <span className="text-center">{t.colTier}</span>
                  <span className="text-end">{t.colWinRate}</span>
                  <span className="text-end">{t.colPick}</span>
                </div>

                <div className="divide-y divide-[var(--border-subtle)]">
                  {entries.map((entry) => (
                    <LeaderboardRow
                      key={entry.hero.id}
                      entry={entry}
                      displayRank={entry.rank}
                      onSelectHero={onSelectHero}
                    />
                  ))}
                </div>
              </section>
            );
          })}
        </div>
      ) : (
        <section className="rounded-xl bg-[var(--bg-card)] border border-[var(--border-subtle)] stash-card-shadow overflow-hidden">
          <div className="px-2.5 py-2 bg-[var(--bg-inset)] border-b border-[var(--border-subtle)] grid grid-cols-[24px_1fr_28px_68px_42px] items-center gap-2 text-[9.5px] font-black uppercase tracking-wider text-[var(--text-muted)]">
            <span className="text-center">#</span>
            <span>{t.colHero}</span>
            <span className="text-center">{t.colTier}</span>
            <span className="text-end">{t.colWinRate}</span>
            <span className="text-end">{t.colPick}</span>
          </div>
          <div className="divide-y divide-[var(--border-subtle)]">
            {flatSortedEntries.map((entry, idx) => (
              <LeaderboardRow
                key={entry.hero.id}
                entry={entry}
                displayRank={idx + 1}
                onSelectHero={onSelectHero}
              />
            ))}
          </div>
        </section>
      )}
    </div>
  );
});
