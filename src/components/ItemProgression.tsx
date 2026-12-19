import { memo, useEffect, useMemo, useState } from 'react';
import { Info, ShoppingBag, X } from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';
import type { ItemEntry, ItemPhases } from '../types/builds';
import { formatGold, formatPct } from '../utils/format';

interface ItemProgressionProps {
  items: ItemPhases;
  preserveOrder?: boolean;
  authorLabel?: string;
}

interface ItemTileProps {
  item: ItemEntry;
  showTiming?: boolean;
  isSelected: boolean;
  hasGuideNoteAria: string;
  onSelect: () => void;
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

function sortPhaseByRelevance(entries: ItemEntry[]): ItemEntry[] {
  return [...entries].sort((a, b) => {
    const pickDiff = (b.pickRate ?? 0) - (a.pickRate ?? 0);
    if (pickDiff !== 0) return pickDiff;
    const minA = typeof a.avgMinute === 'number' && a.avgMinute > 0 ? a.avgMinute : 999;
    const minB = typeof b.avgMinute === 'number' && b.avgMinute > 0 ? b.avgMinute : 999;
    if (minA !== minB) return minA - minB;
    return a.cost - b.cost;
  });
}

const ItemTile = memo(function ItemTile({
  item,
  showTiming = false,
  isSelected,
  hasGuideNoteAria,
  onSelect,
}: ItemTileProps) {
  const [failed, setFailed] = useState(false);
  const hasStats =
    showTiming &&
    (typeof item.winRate === 'number' || typeof item.pickRate === 'number');
  const hasTip = Boolean(item.tip);

  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={isSelected}
      className={`min-w-0 rounded-xl border p-2 flex flex-col items-center text-center gap-1 transition-transform active:scale-95 ${
        isSelected
          ? 'bg-[#E5B552]/[0.11] border-[#E5B552]/75 ring-1 ring-[#E5B552]/40'
          : 'bg-[#0B0D11] border-white/[0.06] hover:border-white/15'
      }`}
    >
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

        {hasTip && (
          <span
            aria-label={hasGuideNoteAria}
            className="absolute top-0.5 right-0.5 w-3.5 h-3.5 rounded-full bg-[#E5B552] text-[#050608] flex items-center justify-center shadow"
          >
            <Info className="w-2.5 h-2.5 stroke-[2.75]" />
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
        <div className="flex items-center justify-center gap-0.5 text-[8.5px] tabular-nums leading-none pt-0.5 max-w-full truncate">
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
    </button>
  );
});

export const ItemProgression = memo(function ItemProgression({
  items,
  preserveOrder = false,
  authorLabel,
}: ItemProgressionProps) {
  const { t, translateTip } = useI18n();
  const [selected, setSelected] = useState<{
    phaseKey: keyof ItemPhases;
    itemKey: string;
    item: ItemEntry;
  } | null>(null);

  useEffect(() => {
    setSelected(null);
  }, [items]);

  const startingGold = items.starting.reduce(
    (sum, item) => sum + item.cost * (item.qty ?? 1),
    0,
  );

  const situationalItems = items.situational ?? [];

  const anyTips = useMemo(
    () =>
      [
        ...items.starting,
        ...items.early,
        ...items.core,
        ...items.late,
        ...situationalItems,
      ].some((i) => Boolean(i.tip)),
    [items, situationalItems],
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
        title: t.phaseStarting,
        subtitle:
          startingGold > 0
            ? t.startingTotalGold(formatGold(startingGold))
            : t.laneOpen,
        showTiming: false,
        entries: items.starting,
      },
      {
        key: 'early',
        title: t.phaseEarly,
        subtitle: preserveOrder ? t.guideOrderLtr : t.bootsOrderLtr,
        showTiming: true,
        entries: preserveOrder ? items.early : sortPhaseChronological(items.early),
      },
      {
        key: 'core',
        title: t.phaseCore,
        subtitle: preserveOrder ? t.guideOrderLtr : t.timingOrderLtr,
        showTiming: true,
        entries: preserveOrder ? items.core : sortPhaseChronological(items.core),
      },
      {
        key: 'late',
        title: t.phaseLate,
        subtitle: t.lateUpgrades,
        showTiming: true,
        entries: preserveOrder ? items.late : sortPhaseChronological(items.late),
      },
      {
        key: 'situational',
        title: t.phaseSituational,
        subtitle: t.situationalCounters,
        showTiming: true,
        entries: preserveOrder
          ? situationalItems
          : sortPhaseByRelevance(situationalItems),
      },
    ],
    [items, situationalItems, startingGold, preserveOrder, t],
  );

  const handleToggleItem = (phaseKey: keyof ItemPhases, itemKey: string, item: ItemEntry) => {
    setSelected((prev) =>
      prev && prev.phaseKey === phaseKey && prev.itemKey === itemKey
        ? null
        : { phaseKey, itemKey, item },
    );
  };

  return (
    <section className="space-y-2.5">
      <div className="flex items-center justify-between gap-2 px-0.5">
        <div className="flex items-center gap-1.5">
          <ShoppingBag className="w-3.5 h-3.5 text-[#E5B552]" />
          <h2 className="text-xs font-bold uppercase tracking-wider text-[#D0D5DD]">
            {t.itemsTitle}
          </h2>
        </div>
        <span className="text-[10px] text-[#98A2B3]">
          {anyTips ? t.itemsHintWithTips : t.itemsHintStatsOnly}
        </span>
      </div>

      <div className="space-y-2.5">
        {phases.map((phase) => {
          if (phase.entries.length === 0) return null;
          const activeInPhase =
            selected && selected.phaseKey === phase.key ? selected.item : null;
          const activeTipText = activeInPhase
            ? translateTip(activeInPhase.tip)
            : undefined;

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
                {phase.entries.map((entry, idx) => {
                  const itemKey = `${entry.id}-${idx}`;
                  const isSelected =
                    selected?.phaseKey === phase.key && selected?.itemKey === itemKey;
                  return (
                    <ItemTile
                      key={`${phase.key}-${itemKey}`}
                      item={entry}
                      showTiming={phase.showTiming}
                      isSelected={isSelected}
                      hasGuideNoteAria={t.hasGuideNote}
                      onSelect={() => handleToggleItem(phase.key, itemKey, entry)}
                    />
                  );
                })}
              </div>

              {activeInPhase && (
                <div className="mt-2.5 rounded-xl bg-[#0B0D11] border border-[#E5B552]/40 p-2.5 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <img
                        src={activeInPhase.iconUrl}
                        alt={activeInPhase.name}
                        className="w-10 h-7 rounded-md object-cover border border-white/10 shrink-0"
                      />
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span dir="ltr" className="text-xs font-bold text-[#F4F6FA]">
                            {activeInPhase.name}
                          </span>
                          <span dir="ltr" className="text-[10px] font-bold text-[#E5B552] tabular-nums">
                            {formatGold(activeInPhase.cost * (activeInPhase.qty ?? 1))}g
                          </span>
                        </div>
                        <div className="flex items-center gap-2 text-[10px] text-[#98A2B3] tabular-nums flex-wrap mt-0.5">
                          {typeof activeInPhase.avgMinute === 'number' &&
                            activeInPhase.avgMinute > 0 && (
                              <span>{t.avgMinute(activeInPhase.avgMinute)}</span>
                            )}
                          {typeof activeInPhase.winRate === 'number' && (
                            <span
                              className={`font-bold ${
                                activeInPhase.winRate >= 50
                                  ? 'text-[#3FD67F]'
                                  : 'text-[#F06454]'
                              }`}
                            >
                              {formatPct(activeInPhase.winRate)} {t.wrShort}
                            </span>
                          )}
                          {typeof activeInPhase.pickRate === 'number' && (
                            <span>
                              {formatPct(activeInPhase.pickRate)} {t.pickShort}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => setSelected(null)}
                      aria-label={t.closeItemNote}
                      className="p-1 rounded-lg text-[#98A2B3] hover:text-[#F4F6FA] hover:bg-white/[0.06] shrink-0"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {activeTipText ? (
                    <div className="pt-1 border-t border-white/[0.06] space-y-1">
                      <p className="text-xs text-[#E6E9F0] leading-relaxed">
                        {activeTipText}
                      </p>
                      {authorLabel && (
                        <span className="inline-block text-[10px] font-semibold text-[#E5B552]/90">
                          {t.guideNoteBy(authorLabel)}
                        </span>
                      )}
                    </div>
                  ) : (
                    <p className="pt-1 border-t border-white/[0.06] text-[11px] text-[#98A2B3]">
                      {typeof activeInPhase.pickRate === 'number' &&
                      typeof activeInPhase.winRate === 'number'
                        ? t.liveItemRoleStats(
                            formatPct(activeInPhase.pickRate),
                            formatPct(activeInPhase.winRate),
                          )
                        : t.noExtraItemNote}
                    </p>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
});
