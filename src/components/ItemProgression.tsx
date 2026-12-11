import { memo, useMemo, useState } from 'react';
import { ShoppingBag } from 'lucide-react';
import type { ItemEntry, ItemPhases } from '../types/builds';
import { formatGold, formatPct } from '../utils/format';

interface ItemProgressionProps {
  items: ItemPhases;
}

interface ItemTileProps {
  item: ItemEntry;
  showTiming?: boolean;
}

function sortPhaseChronological(entries: ItemEntry[]): ItemEntry[] {
  return [...entries].sort((a, b) => {
    const minA = typeof a.avgMinute === 'number' && a.avgMinute > 0 ? a.avgMinute : 999;
    const minB = typeof b.avgMinute === 'number' && b.avgMinute > 0 ? b.avgMinute : 999;
    if (minA !== minB) return minA - minB;
    if (a.cost !== b.cost) return a.cost - b.cost;
    return (b.pickRate ?? 0) - (a.pickRate ?? 0);
  });
}

const ItemTile = memo(function ItemTile({ item, showTiming = false }: ItemTileProps) {
  const [failed, setFailed] = useState(false);
  const hasStats =
    showTiming &&
    (typeof item.winRate === 'number' || typeof item.pickRate === 'number');

  return (
    <div className="min-w-0 rounded-xl bg-[#0B0D11] border border-white/[0.06] p-2 flex flex-col items-center text-center gap-1">
      <div className="relative w-14 h-10 rounded-lg overflow-hidden bg-[#181B22] border border-white/10 shrink-0">
        {!failed ? (
          <img
            src={item.iconUrl}
            alt={item.name}
            loading="lazy"
            decoding="async"
            onError={() => setFailed(true)}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-[10px] font-bold text-[#98A2B3] px-1">
            {item.shortName.slice(0, 4).toUpperCase()}
          </div>
        )}

        {item.qty && item.qty > 1 && (
          <span className="absolute bottom-0.5 right-0.5 px-1 rounded bg-[#050608]/90 text-[10px] font-extrabold text-[#F4F6FA] tabular-nums leading-tight border border-white/15">
            ×{item.qty}
          </span>
        )}

        {showTiming && typeof item.avgMinute === 'number' && item.avgMinute > 0 && (
          <span className="absolute top-0.5 left-0.5 px-1 rounded bg-[#050608]/85 text-[9px] font-bold text-[#D0D5DD] tabular-nums leading-tight">
            {item.avgMinute}m
          </span>
        )}
      </div>

      <span className="text-[11px] font-semibold text-[#E6E9F0] leading-tight line-clamp-2 min-h-[26px] flex items-center">
        {item.name}
      </span>

      <span className="text-[10px] font-bold text-[#E5B552] tabular-nums leading-none">
        {formatGold(item.cost * (item.qty ?? 1))}g
      </span>

      {hasStats && (
        <div className="flex items-center justify-center gap-1 text-[9px] tabular-nums leading-none pt-0.5 max-w-full truncate">
          {typeof item.winRate === 'number' && (
            <span
              className={`font-bold ${
                item.winRate >= 51
                  ? 'text-[#3FD67F]'
                  : item.winRate < 48.5
                    ? 'text-[#F06454]'
                    : 'text-[#D0D5DD]'
              }`}
            >
              {formatPct(item.winRate)} W
            </span>
          )}
          {typeof item.winRate === 'number' && typeof item.pickRate === 'number' && (
            <span className="text-white/20">·</span>
          )}
          {typeof item.pickRate === 'number' && (
            <span className="text-[#98A2B3]">{formatPct(item.pickRate)} P</span>
          )}
        </div>
      )}
    </div>
  );
});

export const ItemProgression = memo(function ItemProgression({
  items,
}: ItemProgressionProps) {
  const startingGold = items.starting.reduce(
    (sum, item) => sum + item.cost * (item.qty ?? 1),
    0,
  );

  const phases = useMemo<
    Array<{
      key: keyof ItemPhases;
      title: string;
      subtitle: string;
      showTiming: boolean;
      entries: ItemEntry[];
    }>
  >(
    () => [
      {
        key: 'starting',
        title: 'Starting Items',
        subtitle: startingGold > 0 ? `${formatGold(startingGold)}g total` : 'Lane open',
        showTiming: false,
        entries: items.starting,
      },
      {
        key: 'early',
        title: 'Early Game',
        subtitle: 'Boots & laning · left → right',
        showTiming: true,
        entries: sortPhaseChronological(items.early),
      },
      {
        key: 'core',
        title: 'Mid Game / Core',
        subtitle: 'Ordered by timing · left → right',
        showTiming: true,
        entries: sortPhaseChronological(items.core),
      },
      {
        key: 'late',
        title: 'Late / Situational',
        subtitle: 'Luxury & counters',
        showTiming: true,
        entries: sortPhaseChronological(items.late),
      },
    ],
    [items, startingGold],
  );

  return (
    <section className="space-y-2.5">
      <div className="flex items-center gap-1.5 px-0.5">
        <ShoppingBag className="w-3.5 h-3.5 text-[#E5B552]" />
        <h2 className="text-xs font-bold uppercase tracking-wider text-[#D0D5DD]">
          Item Progression
        </h2>
      </div>

      <div className="space-y-2.5">
        {phases.map((phase) => {
          if (phase.entries.length === 0) return null;
          return (
            <div
              key={phase.key}
              className="rounded-2xl bg-[#111318] border border-white/[0.08] p-3"
            >
              <div className="flex items-center justify-between gap-2 mb-2.5">
                <h3 className="text-xs font-bold text-[#F4F6FA]">{phase.title}</h3>
                <span className="text-[11px] text-[#98A2B3] tabular-nums">
                  {phase.subtitle}
                </span>
              </div>

              <div
                dir="ltr"
                className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-2"
              >
                {phase.entries.map((entry, idx) => (
                  <ItemTile
                    key={`${phase.key}-${entry.id}-${idx}`}
                    item={entry}
                    showTiming={phase.showTiming}
                  />
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
});
