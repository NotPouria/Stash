import { memo } from 'react';
import { LayoutGrid, LayoutList, Search, X } from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';
import type { PrimaryAttribute } from '../types/builds';
import { AttributeIcon } from './AttributeIcon';

export type AttributeFilterValue = PrimaryAttribute | 'all_filter';
export type HeroViewMode = 'list' | 'grid';

interface SearchAndFilterBarProps {
  query: string;
  onQueryChange: (value: string) => void;
  attrFilter: AttributeFilterValue;
  onAttrFilterChange: (value: AttributeFilterValue) => void;
  viewMode: HeroViewMode;
  onViewModeChange: (mode: HeroViewMode) => void;
  totalShown: number;
}

const FILTER_OPTIONS: Array<{
  value: AttributeFilterValue;
  attr?: PrimaryAttribute;
}> = [
  { value: 'all_filter' },
  { value: 'str', attr: 'str' },
  { value: 'agi', attr: 'agi' },
  { value: 'int', attr: 'int' },
  { value: 'all', attr: 'all' },
];

export const SearchAndFilterBar = memo(function SearchAndFilterBar({
  query,
  onQueryChange,
  attrFilter,
  onAttrFilterChange,
  viewMode,
  onViewModeChange,
  totalShown,
}: SearchAndFilterBarProps) {
  const { t } = useI18n();

  return (
    <div
      style={{ backgroundColor: 'var(--bg-nav)' }}
      className="backdrop-blur-md border-b border-[var(--border-subtle)]"
    >
      <div className="max-w-5xl mx-auto px-3 py-2 space-y-2">
        {/* Search Input + View Mode Toggle */}
        <div className="flex items-center gap-1.5">
          <div className="relative flex-1 min-w-0 flex items-center">
            <Search className="w-4 h-4 text-[var(--text-muted)] absolute start-3 pointer-events-none" />
            <input
              type="search"
              value={query}
              onChange={(e) => onQueryChange(e.target.value)}
              placeholder={t.searchPlaceholder}
              aria-label={t.searchAria}
              autoComplete="off"
              autoCorrect="off"
              autoCapitalize="none"
              spellCheck={false}
              className="w-full h-9.5 ps-9 pe-14 rounded-xl bg-[var(--bg-card)] border border-[var(--border-subtle)] text-[13px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent-border)] focus:ring-2 focus:ring-[var(--accent-soft)]"
            />
            {query.length > 0 ? (
              <button
                type="button"
                onClick={() => onQueryChange('')}
                aria-label={t.clearSearch}
                className="absolute end-1.5 w-7 h-7 rounded-lg flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            ) : (
              <span className="absolute end-2.5 text-[10.5px] font-bold text-[var(--text-muted)] tabular-nums pointer-events-none">
                {totalShown}
              </span>
            )}
          </div>

          <div
            role="group"
            aria-label="Layout view"
            className="h-9.5 p-0.5 rounded-xl bg-[var(--bg-inset)] border border-[var(--border-subtle)] flex items-center shrink-0"
          >
            <button
              type="button"
              onClick={() => onViewModeChange('list')}
              aria-label={t.viewListAria}
              aria-pressed={viewMode === 'list'}
              className={`w-8 h-full rounded-lg flex items-center justify-center transition-colors ${
                viewMode === 'list'
                  ? 'bg-[var(--bg-card)] text-[var(--accent)] shadow-xs border border-[var(--border-subtle)]'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              <LayoutList className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => onViewModeChange('grid')}
              aria-label={t.viewGridAria}
              aria-pressed={viewMode === 'grid'}
              className={`w-8 h-full rounded-lg flex items-center justify-center transition-colors ${
                viewMode === 'grid'
                  ? 'bg-[var(--bg-card)] text-[var(--accent)] shadow-xs border border-[var(--border-subtle)]'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Sleek Pill Attribute Filter Strip */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          {FILTER_OPTIONS.map((opt) => {
            const active = attrFilter === opt.value;
            const label = opt.attr ? t.attributes[opt.attr].short : t.filterAll;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => onAttrFilterChange(opt.value)}
                aria-pressed={active}
                className={`h-7 px-2.5 rounded-full text-[11px] font-bold tracking-wide flex items-center gap-1.5 border transition-all active:scale-95 shrink-0 ${
                  active
                    ? 'bg-[var(--accent)] border-[var(--accent)] text-[var(--accent-on)] shadow-xs'
                    : 'bg-[var(--bg-card)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {opt.attr && (
                  <AttributeIcon attr={opt.attr} className="w-3 h-3 shrink-0" />
                )}
                <span>{label}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
});
