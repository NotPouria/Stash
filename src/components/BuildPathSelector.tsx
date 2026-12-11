import { memo } from 'react';
import { GitBranch } from 'lucide-react';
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
  if (paths.length <= 1) return null;

  const activePath = paths.find((p) => p.id === selectedPathId) ?? paths[0];
  const isThreeCol = paths.length >= 3;
  const colsClass = paths.length === 2 ? 'grid-cols-2' : 'grid-cols-3';

  return (
    <section className="rounded-2xl bg-[#111318] border border-white/[0.08] p-3 space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <GitBranch className="w-3.5 h-3.5 text-[#E5B552]" />
          <h2 className="text-xs font-bold uppercase tracking-wider text-[#D0D5DD]">
            Build Paths
          </h2>
        </div>
        <span className="text-[10px] text-[#98A2B3] tabular-nums">
          {paths.length} options
        </span>
      </div>

      <div
        role="tablist"
        aria-label="Build paths"
        className={`grid ${colsClass} gap-1.5`}
      >
        {paths.map((path) => {
          const isSelected = path.id === activePath.id;
          const matches = resolvePathMatches(path, roleMatchCount);
          return (
            <button
              key={path.id}
              type="button"
              role="tab"
              aria-selected={isSelected}
              onClick={() => onSelectPath(path.id)}
              className={`min-w-0 min-h-[60px] px-2 py-1.5 rounded-xl border text-left flex flex-col justify-between gap-1 transition-transform active:scale-95 ${
                isSelected
                  ? 'bg-[#E5B552]/14 border-[#E5B552]/70 text-[#F4F6FA]'
                  : 'bg-[#0B0D11] border-white/[0.06] text-[#98A2B3] hover:text-[#F4F6FA] hover:border-white/15'
              }`}
            >
              <span
                className={`text-[11px] font-bold leading-tight line-clamp-1 ${
                  isSelected ? 'text-[#F6D588]' : 'text-[#E6E9F0]'
                }`}
              >
                {path.name}
              </span>

              <div className="flex items-center justify-between gap-1 text-[10px] tabular-nums leading-none">
                {typeof path.winRate === 'number' ? (
                  <span
                    className={`font-bold shrink-0 ${
                      path.winRate >= 50 ? 'text-[#3FD67F]' : 'text-[#E05246]'
                    }`}
                  >
                    {formatPct(path.winRate)}
                    {!isThreeCol && ' WR'}
                  </span>
                ) : (
                  <span className="text-[9px] uppercase text-[#98A2B3]">
                    {path.tag}
                  </span>
                )}
                {matches !== null ? (
                  <span className="text-[9.5px] font-semibold text-[#98A2B3] truncate">
                    {formatCompactCount(matches)} games
                  </span>
                ) : (
                  <span className="px-1 py-0.5 rounded bg-white/[0.06] text-[8.5px] font-semibold uppercase tracking-wide truncate">
                    {path.tag}
                  </span>
                )}
              </div>
            </button>
          );
        })}
      </div>

      {activePath.summary && (
        <p className="text-[11px] text-[#98A2B3] leading-snug px-0.5">
          {activePath.summary}
        </p>
      )}
    </section>
  );
});
