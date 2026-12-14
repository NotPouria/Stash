import { memo } from 'react';
import { BarChart3, BookOpen, GitBranch } from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';
import type { BuildPath } from '../types/builds';
import { formatCompactCount, formatPct } from '../utils/format';

interface BuildPathSelectorProps {
  paths: BuildPath[];
  roleMatchCount: number;
  selectedPathId: string;
  onSelectPath: (pathId: string) => void;
}

function resolvePathMatches(path: BuildPath, roleMatchCount: number): number | null {
  if (typeof path.matchCount === 'number' && path.matchCount > 0) {
    return path.matchCount;
  }
  if (typeof path.pickRate === 'number' && path.pickRate > 0 && roleMatchCount > 0) {
    return Math.max(1, Math.round((roleMatchCount * path.pickRate) / 100));
  }
  return null;
}

export const BuildPathSelector = memo(function BuildPathSelector({
  paths,
  roleMatchCount,
  selectedPathId,
  onSelectPath,
}: BuildPathSelectorProps) {
  const { t, translateSummary } = useI18n();
  if (paths.length <= 1) return null;

  const activePath = paths.find((p) => p.id === selectedPathId) ?? paths[0];
  // 2 or 4 tabs -> 2 columns (2x2 for 4 tabs keeps names & stats roomy on 390px mobile); 3 tabs -> 3 columns
  const isThreeCol = paths.length === 3;
  const colsClass = isThreeCol ? 'grid-cols-3' : 'grid-cols-2';

  return (
    <section className="rounded-2xl bg-[#111318] border border-white/[0.08] p-3 space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <GitBranch className="w-3.5 h-3.5 text-[#E5B552]" />
          <h2 className="text-xs font-bold uppercase tracking-wider text-[#D0D5DD]">
            {t.buildPathsTitle}
          </h2>
        </div>
        <span className="text-[10px] text-[#98A2B3] tabular-nums">
          {t.buildPathsSubtitle(paths.length)}
        </span>
      </div>

      <div
        role="tablist"
        aria-label={t.buildPathsAria}
        dir="ltr"
        className={`grid ${colsClass} gap-1.5`}
      >
        {paths.map((path) => {
          const isSelected = path.id === activePath.id;
          const matches = resolvePathMatches(path, roleMatchCount);
          const isGuide = path.source === 'torte' || path.source === 'immortal';
          const tagLabel = t.buildTags[path.tag] ?? path.tag;
          return (
            <button
              key={path.id}
              type="button"
              role="tab"
              aria-selected={isSelected}
              onClick={() => onSelectPath(path.id)}
              className={`min-w-0 min-h-[62px] ${isThreeCol ? 'px-1.5' : 'px-2'} py-1.5 rounded-xl border text-left flex flex-col justify-between gap-1 transition-transform active:scale-95 ${
                isSelected
                  ? 'bg-[#E5B552]/14 border-[#E5B552]/70 text-[#F4F6FA]'
                  : 'bg-[#0B0D11] border-white/[0.06] text-[#98A2B3] hover:text-[#F4F6FA] hover:border-white/15'
              }`}
            >
              <div className="flex items-center justify-between gap-0.5 min-w-0">
                <span
                  className={`${
                    isThreeCol ? 'text-[10.5px] tracking-[-0.02em]' : 'text-[11px]'
                  } font-bold leading-tight truncate ${
                    isSelected ? 'text-[#F6D588]' : 'text-[#E6E9F0]'
                  }`}
                >
                  {path.name}
                </span>
                {isGuide ? (
                  <BookOpen
                    className={`${isThreeCol ? 'w-2.5 h-2.5' : 'w-3 h-3'} shrink-0 ${
                      path.source === 'torte' ? 'text-[#3FD67F]' : 'text-[#E5B552]'
                    }`}
                  />
                ) : (
                  <BarChart3
                    className={`${isThreeCol ? 'w-2.5 h-2.5' : 'w-3 h-3'} shrink-0 text-[#38BDF8]`}
                  />
                )}
              </div>

              <div className="flex items-center justify-between gap-1 text-[10px] tabular-nums leading-none">
                {typeof path.winRate === 'number' ? (
                  <span
                    className={`font-bold shrink-0 ${
                      path.winRate >= 50 ? 'text-[#3FD67F]' : 'text-[#E05246]'
                    }`}
                  >
                    {formatPct(path.winRate)}
                    {!isThreeCol && ` ${t.wrShort}`}
                  </span>
                ) : (
                  <span className="text-[9px] uppercase text-[#98A2B3]">
                    {tagLabel}
                  </span>
                )}
                {matches !== null ? (
                  <span className="text-[9.5px] font-semibold text-[#98A2B3] truncate">
                    {formatCompactCount(matches)}
                    {!isThreeCol && ` ${t.gamesShort}`}
                  </span>
                ) : (
                  <span className="px-1 py-0.5 rounded bg-white/[0.06] text-[8.5px] font-semibold uppercase tracking-wide truncate">
                    {tagLabel}
                  </span>
                )}
              </div>
            </button>
          );
        })}
      </div>

      {activePath.summary && (
        <p className="text-[11px] text-[#98A2B3] leading-snug px-0.5">
          {translateSummary(activePath.summary)}
        </p>
      )}
    </section>
  );
});
