import { memo, useDeferredValue, useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Plus,
  Search,
  Swords,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';
import type { HeroBuild, PositionId, RankBracketKey } from '../types/builds';
import type { OpenDotaPlayerHeroStat } from '../types/matches';
import {
  computeCounterRecommendations,
  type CounterRoleFilter,
} from '../utils/counterPicker';
import { formatPct } from '../utils/format';
import { filterIndexedHeroes, type IndexedHero } from '../utils/search';
import { TIER_META, type RoleTierList } from '../utils/tierList';

const MAX_ENEMIES = 5;
const MAX_ALLIES = 4;
const ROLE_OPTIONS: CounterRoleFilter[] = ['all', 1, 2, 3, 4, 5];

type DraftSide = 'enemies' | 'allies';

interface CounterPickerViewProps {
  heroes: HeroBuild[];
  heroIndex: IndexedHero[];
  enemyIds: number[];
  onEnemyIdsChange: (ids: number[]) => void;
  allyIds: number[];
  onAllyIdsChange: (ids: number[]) => void;
  myHeroStatsById: Map<number, OpenDotaPlayerHeroStat>;
  roleTierLists: Record<PositionId, RoleTierList> | null;
  tierBracket: RankBracketKey;
  onSelectHero: (hero: HeroBuild, pos?: PositionId) => void;
}

export const CounterPickerView = memo(function CounterPickerView({
  heroes,
  heroIndex,
  enemyIds,
  onEnemyIdsChange,
  allyIds,
  onAllyIdsChange,
  myHeroStatsById,
  roleTierLists,
  tierBracket,
  onSelectHero,
}: CounterPickerViewProps) {
  const { isFa, t } = useI18n();
  const [activeSide, setActiveSide] = useState<DraftSide>('enemies');
  const [searchQuery, setSearchQuery] = useState('');
  const deferredQuery = useDeferredValue(searchQuery);
  const [roleFilter, setRoleFilter] = useState<CounterRoleFilter>('all');
  const [onlyMyPool, setOnlyMyPool] = useState(false);

  const hasMyPool = myHeroStatsById.size > 0;
  const effectiveOnlyMyPool = onlyMyPool && hasMyPool;

  const heroById = useMemo(() => {
    const map = new Map<number, HeroBuild>();
    for (const h of heroes) map.set(h.id, h);
    return map;
  }, [heroes]);

  const selectedEnemies = useMemo(
    () =>
      enemyIds
        .map((id) => heroById.get(id))
        .filter((h): h is HeroBuild => Boolean(h)),
    [enemyIds, heroById],
  );

  const selectedAllies = useMemo(
    () =>
      allyIds
        .map((id) => heroById.get(id))
        .filter((h): h is HeroBuild => Boolean(h)),
    [allyIds, heroById],
  );

  const enemyIdSet = useMemo(() => new Set(enemyIds), [enemyIds]);
  const allyIdSet = useMemo(() => new Set(allyIds), [allyIds]);

  const pickerHeroes = useMemo(() => {
    const trimmed = deferredQuery.trim();
    if (trimmed.length > 0) {
      return filterIndexedHeroes(heroIndex, trimmed, 'all_filter').slice(0, 12);
    }
    return [...heroes]
      .sort(
        (a, b) =>
          (b.positions[b.defaultPosition]?.matchCount ?? 0) -
          (a.positions[a.defaultPosition]?.matchCount ?? 0),
      )
      .slice(0, 12);
  }, [deferredQuery, heroIndex, heroes]);

  const recommendations = useMemo(
    () =>
      computeCounterRecommendations(
        heroes,
        enemyIds,
        roleFilter,
        roleTierLists,
        {
          allyIds,
          myHeroStatsById,
          onlyMyPool: effectiveOnlyMyPool,
        },
      ),
    [
      heroes,
      enemyIds,
      allyIds,
      roleFilter,
      roleTierLists,
      myHeroStatsById,
      effectiveOnlyMyPool,
    ],
  );

  const handleToggleHero = (heroId: number) => {
    if (activeSide === 'enemies') {
      if (enemyIdSet.has(heroId)) {
        onEnemyIdsChange(enemyIds.filter((id) => id !== heroId));
        return;
      }
      if (allyIdSet.has(heroId)) return;
      if (enemyIds.length >= MAX_ENEMIES) return;
      onEnemyIdsChange([...enemyIds, heroId]);
      setSearchQuery('');
    } else {
      if (allyIdSet.has(heroId)) {
        onAllyIdsChange(allyIds.filter((id) => id !== heroId));
        return;
      }
      if (enemyIdSet.has(heroId)) return;
      if (allyIds.length >= MAX_ALLIES) return;
      onAllyIdsChange([...allyIds, heroId]);
      setSearchQuery('');
    }
  };

  const handleRemoveEnemy = (heroId: number) => {
    onEnemyIdsChange(enemyIds.filter((id) => id !== heroId));
  };

  const handleRemoveAlly = (heroId: number) => {
    onAllyIdsChange(allyIds.filter((id) => id !== heroId));
  };

  const totalPicked = selectedEnemies.length + selectedAllies.length;
  const activeMax = activeSide === 'enemies' ? MAX_ENEMIES : MAX_ALLIES;
  const activeSelected = activeSide === 'enemies' ? selectedEnemies : selectedAllies;
  const otherSelected = activeSide === 'enemies' ? selectedAllies : selectedEnemies;
  const isAtCapacity = activeSelected.length >= activeMax;

  return (
    <div className="max-w-5xl mx-auto px-3 pt-3 pb-22 space-y-3">
      {/* 1. Interactive Draft Builder Card (Up to 5 Enemies + 4 Allies) */}
      <section className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-subtle)] stash-card-shadow p-3 space-y-2.5">
        {/* Draft Side Switcher (Enemies vs Allies) + Clear All */}
        <div className="flex items-center justify-between gap-2">
          <div
            role="tablist"
            aria-label={t.counterPickerTitle}
            className="flex-1 grid grid-cols-2 gap-1 p-0.5 rounded-xl bg-[var(--bg-inset)] border border-[var(--border-subtle)]"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeSide === 'enemies'}
              onClick={() => setActiveSide('enemies')}
              className={`h-8 px-2 rounded-lg text-[11px] font-extrabold flex items-center justify-center gap-1.5 transition-all active:scale-95 ${
                activeSide === 'enemies'
                  ? 'bg-[var(--loss-soft)] border border-[var(--loss-border)] text-[var(--loss)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <Swords className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">
                {t.counterPickerEnemiesTab(selectedEnemies.length, MAX_ENEMIES)}
              </span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeSide === 'allies'}
              onClick={() => setActiveSide('allies')}
              className={`h-8 px-2 rounded-lg text-[11px] font-extrabold flex items-center justify-center gap-1.5 transition-all active:scale-95 ${
                activeSide === 'allies'
                  ? 'bg-[var(--info-soft)] border border-[var(--info-border)] text-[var(--info-text)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <Users className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">
                {t.counterPickerAlliesTab(selectedAllies.length, MAX_ALLIES)}
              </span>
            </button>
          </div>

          {totalPicked > 0 && (
            <button
              type="button"
              onClick={() => {
                onEnemyIdsChange([]);
                onAllyIdsChange([]);
              }}
              className="px-2 py-1 text-[11px] font-bold text-[var(--loss)] hover:underline shrink-0"
            >
              {t.counterPickerClearAll}
            </button>
          )}
        </div>

        {/* Active Side Hero Slots (5 compact enemy slots or 4 ally slots) */}
        <div
          className={`grid gap-1.5 ${
            activeSide === 'enemies' ? 'grid-cols-5' : 'grid-cols-4'
          }`}
          dir="ltr"
        >
          {Array.from({ length: activeMax }).map((_, slotIdx) => {
            const pickedHero = activeSelected[slotIdx];
            if (!pickedHero) {
              return (
                <div
                  key={`empty-${activeSide}-${slotIdx}`}
                  className="h-12 rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-inset)] flex flex-col items-center justify-center gap-0.5 text-[9.5px] font-semibold text-[var(--text-muted)]"
                >
                  <Plus className="w-3 h-3 opacity-65" />
                  <span>#{slotIdx + 1}</span>
                </div>
              );
            }
            const isEnemySlot = activeSide === 'enemies';
            return (
              <button
                key={pickedHero.id}
                type="button"
                onClick={() =>
                  isEnemySlot
                    ? handleRemoveEnemy(pickedHero.id)
                    : handleRemoveAlly(pickedHero.id)
                }
                title={pickedHero.name}
                className={`relative h-12 rounded-xl border overflow-hidden group active:scale-95 transition-transform ${
                  isEnemySlot
                    ? 'border-[var(--loss-border)] bg-[var(--loss-soft)]'
                    : 'border-[var(--info-border)] bg-[var(--info-soft)]'
                }`}
              >
                <img
                  src={pickedHero.iconUrl}
                  alt={pickedHero.name}
                  className="w-full h-full object-cover"
                />
                <span
                  aria-hidden="true"
                  className="absolute inset-x-0 bottom-0 h-5 bg-gradient-to-t from-black/90 via-black/55 to-transparent"
                />
                <span className="absolute inset-x-1 bottom-0.5 text-[8.5px] font-extrabold text-white truncate text-center leading-none">
                  {pickedHero.name}
                </span>
                <span
                  className={`absolute top-0.5 right-0.5 w-4 h-4 rounded-full flex items-center justify-center bg-black/80 ${
                    isEnemySlot ? 'text-[var(--loss)]' : 'text-[var(--info)]'
                  }`}
                >
                  <X className="w-2.5 h-2.5 stroke-[3]" />
                </span>
              </button>
            );
          })}
        </div>

        {/* Compact Summary Strip for the Other Side (so full draft is always visible) */}
        {otherSelected.length > 0 && (
          <div className="flex items-center gap-1.5 flex-wrap pt-0.5">
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-[var(--text-muted)] shrink-0">
              {activeSide === 'enemies'
                ? t.counterPickerAllySummaryLabel
                : t.counterPickerEnemySummaryLabel}
              :
            </span>
            {otherSelected.map((hero) => {
              const removingEnemy = activeSide === 'allies';
              return (
                <button
                  key={hero.id}
                  type="button"
                  onClick={() =>
                    removingEnemy
                      ? handleRemoveEnemy(hero.id)
                      : handleRemoveAlly(hero.id)
                  }
                  className={`inline-flex items-center gap-1 ps-1 pe-1.5 py-0.5 rounded-lg border text-[10px] font-bold active:scale-95 transition-transform ${
                    removingEnemy
                      ? 'bg-[var(--loss-soft)] border-[var(--loss-border)] text-[var(--loss)]'
                      : 'bg-[var(--info-soft)] border-[var(--info-border)] text-[var(--info-text)]'
                  }`}
                >
                  <img
                    src={hero.iconUrl}
                    alt={hero.name}
                    className="w-5 h-3.5 rounded-[3px] object-cover shrink-0"
                  />
                  <span dir="ltr" className="max-w-[78px] truncate">
                    {hero.name}
                  </span>
                  <X className="w-2.5 h-2.5 shrink-0" />
                </button>
              );
            })}
          </div>
        )}

        {/* Fast Fuzzy Hero Search */}
        <div className="relative flex items-center">
          <Search className="w-4 h-4 text-[var(--text-muted)] absolute start-3 pointer-events-none" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={
              isAtCapacity
                ? t.counterPickerMaxSelected(activeMax)
                : activeSide === 'enemies'
                  ? t.counterPickerSearchPlaceholder
                  : t.counterPickerAllySearchPlaceholder
            }
            aria-label={
              activeSide === 'enemies'
                ? t.counterPickerSearchPlaceholder
                : t.counterPickerAllySearchPlaceholder
            }
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="none"
            spellCheck={false}
            className="w-full h-9.5 ps-9 pe-9 rounded-xl bg-[var(--bg-inset)] border border-[var(--border-strong)] text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent-border)]"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label={t.clearSearch}
              className="absolute end-1.5 w-7 h-7 rounded-lg flex items-center justify-center text-[var(--text-secondary)]"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Compact Quick-Pick Hero Grid */}
        {pickerHeroes.length > 0 && (
          <div
            dir="ltr"
            className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-1.5"
          >
            {pickerHeroes.map((hero) => {
              const isEnemy = enemyIdSet.has(hero.id);
              const isAlly = allyIdSet.has(hero.id);
              const pickedOnCurrent =
                activeSide === 'enemies' ? isEnemy : isAlly;
              const pickedOnOther =
                activeSide === 'enemies' ? isAlly : isEnemy;
              const disabled =
                pickedOnOther || (!pickedOnCurrent && isAtCapacity);

              return (
                <button
                  key={hero.id}
                  type="button"
                  disabled={disabled}
                  onClick={() => handleToggleHero(hero.id)}
                  className={`rounded-lg border px-1.5 py-1 flex items-center gap-1.5 text-left min-w-0 transition-all active:scale-95 ${
                    isEnemy
                      ? 'bg-[var(--loss-soft)] border-[var(--loss-border)] ring-1 ring-[var(--loss-border)]'
                      : isAlly
                        ? 'bg-[var(--info-soft)] border-[var(--info-border)] ring-1 ring-[var(--info-border)]'
                        : disabled
                          ? 'bg-[var(--bg-inset)] border-[var(--border-subtle)] opacity-40'
                          : 'bg-[var(--bg-inset)] border-[var(--border-subtle)] hover:border-[var(--accent-border)]'
                  }`}
                >
                  <img
                    src={hero.iconUrl}
                    alt={hero.name}
                    loading="lazy"
                    decoding="async"
                    className="w-7 h-[18px] rounded-[3px] object-cover shrink-0 bg-black/50"
                  />
                  <span className="text-[10px] font-bold text-[var(--text-primary)] truncate">
                    {hero.name}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* 2. Role Filter Strip + Optional "My Heroes" Pool Toggle */}
      <div className="space-y-2">
        <div
          role="tablist"
          aria-label={t.tierRolesAria}
          dir="ltr"
          className="grid grid-cols-6 gap-1 p-1 rounded-xl bg-[var(--bg-inset)] border border-[var(--border-subtle)]"
        >
          {ROLE_OPTIONS.map((role) => {
            const active = roleFilter === role;
            const label =
              role === 'all' ? t.counterPickerAllRoles : t.positions[role].tag;
            return (
              <button
                key={String(role)}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setRoleFilter(role)}
                className={`h-8 rounded-lg text-[11px] font-extrabold transition-all active:scale-95 ${
                  active
                    ? 'bg-[var(--accent)] text-[var(--accent-on)] shadow-xs'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>

        {hasMyPool && (
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              role="switch"
              aria-checked={effectiveOnlyMyPool}
              onClick={() => setOnlyMyPool((prev) => !prev)}
              className={`h-8 px-3 rounded-xl border text-[11px] font-extrabold inline-flex items-center gap-1.5 transition-all active:scale-95 ${
                effectiveOnlyMyPool
                  ? 'bg-[var(--accent-soft)] border-[var(--accent-border)] text-[var(--accent-text)]'
                  : 'bg-[var(--bg-card)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <UserCheck className="w-3.5 h-3.5 shrink-0" />
              <span>{t.counterPickerMyPoolToggle}</span>
            </button>

            <span dir="ltr" className="text-[10.5px] font-semibold text-[var(--text-muted)]">
              {t.bracketShortLabels[tierBracket]}
            </span>
          </div>
        )}
      </div>

      {/* 3. Recommendations List */}
      {totalPicked === 0 ? (
        <div className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-subtle)] px-4 py-10 text-center space-y-2">
          <Swords className="w-7 h-7 text-[var(--accent)] mx-auto opacity-85" />
          <p className="text-sm font-extrabold text-[var(--text-primary)]">
            {t.counterPickerEmptyTitle}
          </p>
          <p className="text-xs text-[var(--text-secondary)] leading-relaxed max-w-sm mx-auto">
            {t.counterPickerEmptyDesc}
          </p>
        </div>
      ) : recommendations.length === 0 ? (
        <div className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-subtle)] px-4 py-9 text-center space-y-2.5">
          <p className="text-xs font-bold text-[var(--text-secondary)] leading-relaxed">
            {effectiveOnlyMyPool
              ? t.counterPickerMyPoolNoResults
              : t.counterPickerNoResults}
          </p>
          {effectiveOnlyMyPool && (
            <button
              type="button"
              onClick={() => setOnlyMyPool(false)}
              className="px-3 py-1.5 rounded-lg bg-[var(--accent-soft)] border border-[var(--accent-border)] text-xs font-bold text-[var(--accent-text)] active:scale-95 transition-transform"
            >
              {t.filterAll}
            </button>
          )}
        </div>
      ) : (
        <section className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-subtle)] stash-card-shadow overflow-hidden">
          <div className="px-3 py-2 border-b border-[var(--border-subtle)] bg-[var(--bg-inset)] flex items-center justify-between gap-2 text-[11px]">
            <span className="font-extrabold text-[var(--text-primary)]">
              {t.counterPickerResultsCount(recommendations.length)}
            </span>
            {!hasMyPool && (
              <span dir="ltr" className="text-[10px] font-semibold text-[var(--text-muted)]">
                {t.bracketShortLabels[tierBracket]}
              </span>
            )}
          </div>

          <div className="divide-y divide-[var(--border-subtle)]">
            {recommendations.map((rec, idx) => {
              const roleMeta = t.positions[rec.role];
              const tierMeta = rec.tier ? TIER_META[rec.tier] : null;
              const pStat = rec.personalStat;
              const personalWr =
                pStat && pStat.games > 0
                  ? (pStat.win / pStat.games) * 100
                  : null;

              return (
                <button
                  key={`${rec.hero.id}-${rec.role}`}
                  type="button"
                  onClick={() => onSelectHero(rec.hero, rec.role)}
                  className="hero-row-perf w-full px-2.5 py-2.5 flex items-center gap-2.5 text-start hover:bg-[var(--bg-elevated)] active:bg-[var(--bg-elevated)] transition-colors"
                >
                  <span
                    dir="ltr"
                    className="w-5 text-[11px] font-extrabold text-[var(--text-muted)] tabular-nums text-center shrink-0"
                  >
                    {idx + 1}
                  </span>

                  <div className="w-12 h-[30px] rounded-md overflow-hidden bg-black/50 border border-[var(--border-subtle)] shrink-0">
                    <img
                      src={rec.hero.iconUrl}
                      alt={rec.hero.name}
                      loading="lazy"
                      decoding="async"
                      className="w-full h-full object-cover"
                    />
                  </div>

                  <div className="flex-1 min-w-0 space-y-1">
                    <div className="flex items-center gap-1.5 min-w-0 flex-wrap">
                      <span
                        dir="ltr"
                        className="text-[13px] font-bold text-[var(--text-primary)] truncate leading-tight"
                      >
                        {rec.hero.name}
                      </span>
                      <span
                        dir="ltr"
                        className="px-1.5 py-0.5 rounded bg-[var(--bg-inset)] border border-[var(--border-subtle)] text-[9px] font-extrabold text-[var(--text-secondary)] leading-none shrink-0"
                      >
                        {roleMeta.tag}
                      </span>
                      {tierMeta && rec.tier && (
                        <span
                          dir="ltr"
                          className={`px-1 py-0.5 rounded border text-[9px] font-black leading-none shrink-0 ${tierMeta.badgeClass}`}
                        >
                          {rec.tier}
                        </span>
                      )}
                      {pStat && personalWr !== null && (
                        <span
                          dir="ltr"
                          className={`px-1.5 py-0.5 rounded border text-[9px] font-extrabold tabular-nums leading-none shrink-0 ${
                            personalWr >= 50
                              ? 'bg-[var(--win-soft)] border-[var(--win-border)] text-[var(--win)]'
                              : 'bg-[var(--bg-inset)] border-[var(--border-subtle)] text-[var(--text-secondary)]'
                          }`}
                        >
                          {t.homeMyStatsBadge(pStat.games, formatPct(personalWr))}
                        </span>
                      )}
                    </div>

                    <div
                      dir="ltr"
                      className="flex items-center gap-1 flex-wrap"
                    >
                      {rec.matchedEnemies.map((m) => (
                        <span
                          key={`e-${m.enemy.id}`}
                          className={`px-1.5 py-0.5 rounded text-[9px] font-bold tabular-nums leading-none border ${
                            m.advantage > 0
                              ? 'bg-[var(--win-soft)] text-[var(--win)] border-[var(--win-border)]'
                              : 'bg-[var(--loss-soft)] text-[var(--loss)] border-[var(--loss-border)]'
                          }`}
                        >
                          {t.counterPickerVsPrefix} {m.enemy.name.split(' ')[0]}{' '}
                          {m.advantage > 0 ? '+' : ''}
                          {m.advantage.toFixed(1)}%
                        </span>
                      ))}
                      {rec.matchedAllies.map((a) => (
                        <span
                          key={`a-${a.ally.id}`}
                          className="px-1.5 py-0.5 rounded text-[9px] font-bold tabular-nums leading-none border bg-[var(--info-soft)] text-[var(--info-text)] border-[var(--info-border)]"
                        >
                          {t.counterPickerWithPrefix} {a.ally.name.split(' ')[0]} +
                          {a.synergy.toFixed(1)}%
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="text-end shrink-0 tabular-nums">
                    <div
                      dir="ltr"
                      className="text-xs font-black text-[var(--win)] leading-none"
                    >
                      +{rec.netScore.toFixed(1)}
                    </div>
                    <div
                      dir="ltr"
                      className="mt-1 text-[9.5px] font-semibold text-[var(--text-muted)] leading-none"
                    >
                      {formatPct(rec.roleWinRate)} {t.wrShort}
                    </div>
                  </div>

                  {isFa ? (
                    <ChevronLeft className="w-3.5 h-3.5 text-[var(--text-muted)] shrink-0" />
                  ) : (
                    <ChevronRight className="w-3.5 h-3.5 text-[var(--text-muted)] shrink-0" />
                  )}
                </button>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
});
