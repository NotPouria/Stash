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
            className={`min-w-0 min-h-[54px] px-1 py-1.5 rounded-xl border flex flex-col items-center justify-center transition-transform active:scale-95 ${
              isSelected
                ? 'bg-[#181B22] border-[#E5B552]/75 text-[#F4F6FA]'
                : sufficient
                  ? 'bg-[#111318] border-white/[0.08] text-[#D0D5DD] hover:border-white/20'
                  : 'bg-[#0B0D11] border-white/[0.04] text-[#6B7485] opacity-45 hover:opacity-70'
            }`}
          >
            <span
              className={`text-[11px] font-bold leading-none ${
                isSelected ? 'text-[#F6D588]' : ''
              }`}
            >
              {meta.shortLabel}
            </span>
            <span className="text-[10px] leading-tight mt-0.5 truncate max-w-full opacity-85">
              {meta.label}
            </span>
            <span className="text-[9px] tabular-nums leading-none mt-0.5 text-[#98A2B3]">
              {build && sufficient ? `${Math.round(build.pickRate)}%` : t.posLowData}
            </span>
          </button>
        );
      })}
    </div>
  );
});
