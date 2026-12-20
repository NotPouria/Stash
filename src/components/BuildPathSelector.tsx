import { memo, useState } from 'react';
import { BarChart3, BookOpen } from 'lucide-react';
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
  const [summaryExpanded, setSummaryExpanded] = useState(false);
  if (paths.length <= 1) return null;

  const activePath = paths.find((p) => p.id === selectedPathId) ?? paths[0];
  const isTwoCol = paths.length === 2;

  return (
    <section className="space-y-1">
      <div
        role="tablist"
        aria-label={t.buildPathsAria}
        dir="ltr"
        className={`flex items-stretch gap-1.5 ${
          isTwoCol ? '' : 'overflow-x-auto no-scrollbar pb-0.5'
        }`}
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
              onClick={() => {
                onSelectPath(path.id);
                setSummaryExpanded(false);
              }}
              className={`${
                isTwoCol ? 'flex-1 min-w-0' : 'shrink-0 min-w-[114px] max-w-[152px] sm:flex-1 sm:max-w-none'
              } px-2.5 py-1.5 rounded-xl border text-left flex flex-col justify-center gap-0.5 transition-transform active:scale-95 ${
                isSelected
                  ? 'bg-[#E5B552]/14 border-[#E5B552]/70 text-[#F4F6FA]'
                  : 'bg-[#111318] border-white/[0.08] text-[#98A2B3] hover:text-[#F4F6FA] hover:border-white/15'
              }`}
            >
              <div className="flex items-center gap-1 min-w-0">
                {isGuide ? (
                  <BookOpen
                    className={`w-2.5 h-2.5 shrink-0 ${
                      path.source === 'torte' ? 'text-[#3FD67F]' : 'text-[#E5B552]'
                    }`}
                  />
                ) : (
                  <BarChart3 className="w-2.5 h-2.5 shrink-0 text-[#38BDF8]" />
                )}
                <span
                  className={`text-[11px] font-bold leading-tight truncate ${
                    isSelected ? 'text-[#F6D588]' : 'text-[#E6E9F0]'
                  }`}
                >
                  {path.name}
                </span>
              </div>

              <div className="flex items-center gap-1.5 text-[9.5px] tabular-nums leading-none">
                {typeof path.winRate === 'number' ? (
                  <span
                    className={`font-bold shrink-0 ${
                      path.winRate >= 50 ? 'text-[#3FD67F]' : 'text-[#E05246]'
                    }`}
                  >
                    {formatPct(path.winRate)}
                  </span>
                ) : (
                  <span className="text-[9px] uppercase text-[#98A2B3]">
                    {tagLabel}
                  </span>
                )}
                <span className="text-white/20">·</span>
                {matches !== null ? (
                  <span className="font-semibold text-[#98A2B3] truncate">
                    {formatCompactCount(matches)}
                  </span>
                ) : (
                  <span className="text-[9px] font-semibold uppercase text-[#98A2B3] truncate">
                    {tagLabel}
                  </span>
                )}
              </div>
            </button>
          );
        })}
      </div>

      {activePath.summary && (
        <button
          type="button"
          onClick={() => setSummaryExpanded((prev) => !prev)}
          className={`w-full text-start px-1 text-[10.5px] text-[#98A2B3] leading-snug ${
            summaryExpanded ? '' : 'line-clamp-1'
          }`}
        >
          {translateSummary(activePath.summary)}
        </button>
      )}
    </section>
  );
});
