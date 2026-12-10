import { memo } from 'react';
import type { HeroBuild, HeroNotesMap } from '../types/builds';
import { HeroCard } from './HeroCard';

interface HeroGridProps {
  heroes: HeroBuild[];
  notes: HeroNotesMap;
  query: string;
  onResetFilters: () => void;
  onSelectHero: (hero: HeroBuild) => void;
}

export const HeroGrid = memo(function HeroGrid({
  heroes,
  notes,
  query,
  onResetFilters,
  onSelectHero,
}: HeroGridProps) {
  if (heroes.length === 0) {
    return (
      <div className="px-4 py-14 text-center">
        <p className="text-sm font-medium text-[#F4F6FA]">
          No heroes found{query.trim() ? ` for "${query.trim()}"` : ''}.
        </p>
        <p className="text-xs text-[#98A2B3] mt-1">
          Try a nickname like AM, QoP, Bara, Naix, or switch attribute filter.
        </p>
        <button
          type="button"
          onClick={onResetFilters}
          className="mt-4 px-4 py-2 rounded-xl bg-[#181B22] border border-white/10 text-xs font-semibold text-[#E5B552] active:scale-95 transition-transform"
        >
          Reset search & filter
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-3 py-3">
      <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-2">
        {heroes.map((hero) => (
          <HeroCard
            key={hero.id}
            hero={hero}
            hasNote={Boolean(notes[String(hero.id)]?.trim())}
            onSelect={onSelectHero}
          />
        ))}
      </div>
    </div>
  );
});
