import { memo, useDeferredValue, useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Plus,
  Search,
  Swords,
  X,
} from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';
import type { HeroBuild, PositionId, RankBracketKey } from '../types/builds';
import {
  computeCounterRecommendations,
  type CounterRoleFilter,
} from '../utils/counterPicker';
import { formatPct } from '../utils/format';
import { filterIndexedHeroes, type IndexedHero } from '../utils/search';
import { TIER_META, type RoleTierList } from '../utils/tierList';

const MAX_ENEMIES = 3;
const ROLE_OPTIONS: CounterRoleFilter[] = ['all', 1, 2, 3, 4, 5];

interface CounterPickerViewProps {
  heroes: HeroBuild[];
  heroIndex: IndexedHero[];
  enemyIds: number[];
  onEnemyIdsChange: (ids: number[]) => void;
  roleTierLists: Record<PositionId, RoleTierList> | null;
  tierBracket: RankBracketKey;
  onSelectHero: (hero: HeroBuild, pos?: PositionId) => void;
}

export const CounterPickerView = memo(function CounterPickerView({
  heroes,
  heroIndex,
  enemyIds,
  onEnemyIdsChange,
  roleTierLists,
  tierBracket,
  onSelectHero,
}: CounterPickerViewProps) {
  const { isFa, t } = useI18n();
  const [searchQuery, setSearchQuery] = useState('');
  const deferredQuery = useDeferredValue(searchQuery);
  const [roleFilter, setRoleFilter] = useState<CounterRoleFilter>('all');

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

  const selectedIdSet = useMemo(() => new Set(enemyIds), [enemyIds]);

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
      ),
    [heroes, enemyIds, roleFilter, roleTierLists],
  );

  const handleToggleEnemy = (heroId: number) => {
    if (selectedIdSet.has(heroId)) {
      onEnemyIdsChange(enemyIds.filter((id) => id !== heroId));
      return;
    }
    if (enemyIds.length >= MAX_ENEMIES) return;
    onEnemyIdsChange([...enemyIds, heroId]);
    setSearchQuery('');
  };

  return (
    <div className="max-w-5xl mx-auto px-3 pt-3 pb-22 space-y-3">
      {/* 1. Selected Enemy Slots (Up to 3) */}
      <section className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-subtle)] stash-card-shadow p-3 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 min-w-0">
            <Swords className="w-4 h-4 text-[var(--accent)] shrink-0" />
            <h2 className="text-xs font-extrabold uppercase tracking-wider text-[var(--text-primary)] truncate">
              {t.counterPickerSelectedLabel(selectedEnemies.length, MAX_ENEMIES)}
            </h2>
          </div>
          {selectedEnemies.length >= 2 && (
            <button
              type="button"
              onClick={() => onEnemyIdsChange([])}
              className="text-[11px] font-bold text-[var(--loss)] hover:underline shrink-0"
            >
              {t.counterPickerClearAll}
            </button>
          )}
        </div>

        <div className="grid grid-cols-3 gap-1.5" dir="ltr">
          {Array.from({ length: MAX_ENEMIES }).map((_, slotIdx) => {
            const enemy = selectedEnemies[slotIdx];
            if (!enemy) {
              return (
                <div
                  key={`empty-${slotIdx}`}
                  className="h-11 rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-inset)] flex items-center justify-center gap-1 text-[10px] font-semibold text-[var(--text-muted)]"
                >
                  <Plus className="w-3 h-3 opacity-65" />
                  <span>#{slotIdx + 1}</span>
                </div>
              );
            }
            return (
              <button
                key={enemy.id}
                type="button"
                onClick={() => handleToggleEnemy(enemy.id)}
                className="relative h-11 rounded-xl border border-[var(--loss-border)] bg-[var(--loss-soft)] px-1.5 flex items-center gap-1.5 text-left min-w-0 active:scale-95 transition-transform"
              >
                <div className="w-9 h-6 rounded overflow-hidden bg-black/50 border border-white/10 shrink-0">
                  <img
                    src={enemy.iconUrl}
                    alt={enemy.name}
                    className="w-full h-full object-cover"
                  />
                </div>
                <span className="text-[10.5px] font-bold text-[var(--text-primary)] truncate flex-1">
                  {enemy.name}
                </span>
                <X className="w-3 h-3 text-[var(--loss)] shrink-0" />
              </button>
            );
          })}
        </div>

        {/* Fast Fuzzy Hero Search */}
        <div className="relative flex items-center">
          <Search className="w-4 h-4 text-[var(--text-muted)] absolute start-3 pointer-events-none" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={
              selectedEnemies.length >= MAX_ENEMIES
                ? t.counterPickerPickUpTo3
                : t.counterPickerSearchPlaceholder
            }
            aria-label={t.counterPickerSearchPlaceholder}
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

        {/* Compact Enemy Quick-Pick Grid */}
        {pickerHeroes.length > 0 && (
          <div
            dir="ltr"
            className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-1.5"
          >
            {pickerHeroes.map((hero) => {
              const picked = selectedIdSet.has(hero.id);
              const disabled = !picked && selectedEnemies.length >= MAX_ENEMIES;
              return (
                <button
                  key={hero.id}
                  type="button"
                  disabled={disabled}
                  onClick={() => handleToggleEnemy(hero.id)}
                  className={`rounded-lg border px-1.5 py-1 flex items-center gap-1.5 text-left min-w-0 transition-all active:scale-95 ${
                    picked
                      ? 'bg-[var(--loss-soft)] border-[var(--loss-border)] ring-1 ring-[var(--loss-border)]'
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

      {/* 2. Role Filter Strip */}
      <div
        role="tablist"
        aria-label={t.tierRolesAria}
        dir="ltr"
        className="grid grid-cols-6 gap-1 p-1 rounded-xl bg-[var(--bg-inset)] border border-[var(--border-subtle)]"
      >
        {ROLE_OPTIONS.map((role) => {
          const active = roleFilter === role;
          const label = role === 'all' ? t.counterPickerAllRoles : t.positions[role].tag;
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

      {/* 3. Recommendations List */}
      {selectedEnemies.length === 0 ? (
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
        <div className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-subtle)] px-4 py-10 text-center space-y-2">
          <p className="text-xs font-bold text-[var(--text-secondary)]">
            {t.counterPickerNoResults}
          </p>
        </div>
      ) : (
        <section className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-subtle)] stash-card-shadow overflow-hidden">
          <div className="px-3 py-2 border-b border-[var(--border-subtle)] bg-[var(--bg-inset)] flex items-center justify-between gap-2 text-[11px]">
            <span className="font-extrabold text-[var(--text-primary)]">
              {t.counterPickerResultsCount(recommendations.length)}
            </span>
            <span dir="ltr" className="text-[10px] font-semibold text-[var(--text-muted)]">
              {t.bracketShortLabels[tierBracket]}
            </span>
          </div>

          <div className="divide-y divide-[var(--border-subtle)]">
            {recommendations.map((rec, idx) => {
              const roleMeta = t.positions[rec.role];
              const tierMeta = rec.tier ? TIER_META[rec.tier] : null;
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
                    </div>

                    <div
                      dir="ltr"
                      className="flex items-center gap-1 flex-wrap"
                    >
                      {rec.matchedEnemies.map((m) => (
                        <span
                          key={m.enemy.id}
                          className={`px-1.5 py-0.5 rounded text-[9px] font-bold tabular-nums leading-none border ${
                            m.advantage > 0
                              ? 'bg-[var(--win-soft)] text-[var(--win)] border-[var(--win-border)]'
                              : 'bg-[var(--loss-soft)] text-[var(--loss)] border-[var(--loss-border)]'
                          }`}
                        >
                          vs {m.enemy.name.split(' ')[0]} {m.advantage > 0 ? '+' : ''}
                          {m.advantage.toFixed(1)}%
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
