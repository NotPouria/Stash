import { memo } from 'react';
import { useI18n } from '../i18n/I18nContext';
import type { HeroBuild, HeroNotesMap, PositionId } from '../types/builds';
import type { HeroViewMode } from './SearchAndFilterBar';
import { HeroCard, HeroRosterRow } from './HeroCard';

interface HeroGridProps {
  heroes: HeroBuild[];
  notes: HeroNotesMap;
  query: string;
  viewMode: HeroViewMode;
  onResetFilters: () => void;
  onSelectHero: (hero: HeroBuild, pos?: PositionId) => void;
}

export const HeroGrid = memo(function HeroGrid({
  heroes,
  notes,
  query,
  viewMode,
  onResetFilters,
  onSelectHero,
}: HeroGridProps) {
  const { t } = useI18n();

  if (heroes.length === 0) {
    return (
      <div className="px-4 py-16 text-center">
        <p className="text-sm font-bold text-[var(--text-primary)]">
          {t.noHeroesFound(query.trim())}
        </p>
        <p className="text-xs text-[var(--text-secondary)] mt-1">{t.noHeroesHint}</p>
        <button
          type="button"
          onClick={onResetFilters}
          className="mt-4 px-4 py-2 rounded-xl bg-[var(--accent-soft)] border border-[var(--accent-border)] text-xs font-bold text-[var(--accent-text)] active:scale-95 transition-transform"
        >
          {t.resetSearchFilter}
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-3 pt-3 pb-22">
      {viewMode === 'list' ? (
        <div className="rounded-xl bg-[var(--bg-card)] border border-[var(--border-subtle)] stash-card-shadow overflow-hidden divide-y divide-[var(--border-subtle)]">
          {heroes.map((hero) => (
            <HeroRosterRow
              key={hero.id}
              hero={hero}
              hasNote={Boolean(notes[String(hero.id)]?.trim())}
              onSelect={onSelectHero}
            />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-8 gap-1.5">
          {heroes.map((hero) => (
            <HeroCard
              key={hero.id}
              hero={hero}
              hasNote={Boolean(notes[String(hero.id)]?.trim())}
              onSelect={onSelectHero}
            />
          ))}
        </div>
      )}
    </div>
  );
});
