import { memo } from 'react';
import { useI18n } from '../i18n/I18nContext';
import type { HeroBuild, PositionId } from '../types/builds';

interface PositionTabsProps {
  hero: HeroBuild;
  selectedPosition: PositionId;
  onSelectPosition: (pos: PositionId) => void;
}

const POSITIONS: PositionId[] = [1, 2, 3, 4, 5];

export const PositionTabs = memo(function PositionTabs({
  hero,
  selectedPosition,
  onSelectPosition,
}: PositionTabsProps) {
  const { t } = useI18n();

  return (
    <div
      role="tablist"
      aria-label={t.positionsAria}
      dir="ltr"
      className="grid grid-cols-5 gap-1.5"
    >
      {POSITIONS.map((pos) => {
        const build = hero.positions[pos];
        const meta = t.positions[pos];
        const isSelected = selectedPosition === pos;
        const sufficient = Boolean(build?.sufficientData);

        return (
          <button
            key={pos}
            type="button"
            role="tab"
            aria-selected={isSelected}
            onClick={() => onSelectPosition(pos)}
            className={`min-w-0 min-h-[38px] px-1 py-1 rounded-xl border flex flex-col items-center justify-center gap-0.5 transition-transform active:scale-95 ${
              isSelected
                ? 'bg-[#181B22] border-[#E5B552]/75 text-[#F4F6FA]'
                : sufficient
                  ? 'bg-[#111318] border-white/[0.08] text-[#D0D5DD] hover:border-white/20'
                  : 'bg-[#0B0D11] border-white/[0.04] text-[#6B7485] opacity-45 hover:opacity-70'
            }`}
          >
            <div className="flex items-baseline justify-center gap-1 leading-none">
              <span
                className={`text-[10.5px] font-extrabold ${
                  isSelected ? 'text-[#F6D588]' : ''
                }`}
              >
                {meta.tag}
              </span>
              <span className="text-[9px] tabular-nums text-[#98A2B3]">
                {build && sufficient ? `${Math.round(build.pickRate)}%` : '–'}
              </span>
            </div>
            <span className="text-[9.5px] leading-none truncate max-w-full opacity-85">
              {meta.label}
            </span>
          </button>
        );
      })}
    </div>
  );
});
