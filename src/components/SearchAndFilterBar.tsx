import { memo } from 'react';
import { Search, X } from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';
import type { PrimaryAttribute } from '../types/builds';
import { AttributeIcon } from './AttributeIcon';

export type AttributeFilterValue = PrimaryAttribute | 'all_filter';

interface SearchAndFilterBarProps {
  query: string;
  onQueryChange: (value: string) => void;
  attrFilter: AttributeFilterValue;
  onAttrFilterChange: (value: AttributeFilterValue) => void;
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
  totalShown,
}: SearchAndFilterBarProps) {
  const { t } = useI18n();

  return (
    <div className="bg-[#050608] border-b border-white/[0.06]">
      <div className="max-w-4xl mx-auto px-3 py-2.5 space-y-2">
        <div className="relative flex items-center">
          <Search className="w-4 h-4 text-[#6B7485] absolute start-3 pointer-events-none" />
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
            className="w-full h-11 ps-9 pe-10 rounded-xl bg-[#111318] border border-white/[0.09] text-sm text-[#F4F6FA] placeholder-[#6B7485] focus:outline-none focus:border-[#E5B552]/70 focus:ring-1 focus:ring-[#E5B552]/40"
          />
          {query.length > 0 && (
            <button
              type="button"
              onClick={() => onQueryChange('')}
              aria-label={t.clearSearch}
              className="absolute end-1.5 w-8 h-8 rounded-lg flex items-center justify-center text-[#98A2B3] hover:text-[#F4F6FA] hover:bg-white/[0.06]"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-2">
          <div className="grid grid-cols-5 gap-1.5 flex-1">
            {FILTER_OPTIONS.map((opt) => {
              const active = attrFilter === opt.value;
              const label = opt.attr
                ? t.attributes[opt.attr].short
                : t.filterAll;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => onAttrFilterChange(opt.value)}
                  aria-pressed={active}
                  className={`h-8 px-1.5 rounded-lg text-[11px] font-bold tracking-wide flex items-center justify-center gap-1 border transition-transform active:scale-95 ${
                    active
                      ? 'bg-[#E5B552]/18 border-[#E5B552]/65 text-[#F6D588]'
                      : 'bg-[#111318] border-white/[0.07] text-[#98A2B3] hover:text-[#F4F6FA]'
                  }`}
                >
                  {opt.attr && <AttributeIcon attr={opt.attr} className="w-3 h-3 shrink-0" />}
                  <span>{label}</span>
                </button>
              );
            })}
          </div>
          <span className="text-[11px] text-[#6B7485] tabular-nums shrink-0 min-w-[30px] text-end">
            {totalShown}
          </span>
        </div>
      </div>
    </div>
  );
});
