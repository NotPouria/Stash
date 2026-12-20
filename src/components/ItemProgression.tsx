import { memo, useEffect, useMemo, useState } from 'react';
import { ShoppingBag, X } from 'lucide-react';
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

const PHASE_ACCENTS: Record<keyof ItemPhases, { rail: string; labelColor: string }> = {
  starting: { rail: '#94A3B8', labelColor: 'text-[var(--text-secondary)]' },
  early: { rail: '#38BDF8', labelColor: 'text-[#0284C7] dark:text-[#38BDF8]' },
  core: { rail: 'var(--accent)', labelColor: 'text-[var(--accent-text)]' },
  late: { rail: '#F59E0B', labelColor: 'text-[var(--gold)]' },
  situational: { rail: '#A855F7', labelColor: 'text-[#7E22CE] dark:text-[#C084FC]' },
};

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

function summarizeTimingRange(entries: ItemEntry[]): string | null {
  const mins = entries
    .map((e) => e.avgMinute)
    .filter((m): m is number => typeof m === 'number' && m > 0);
  if (mins.length === 0) return null;
  const lo = Math.min(...mins);
  const hi = Math.max(...mins);
  return lo === hi ? `~${lo}m` : `${lo}–${hi}m`;
}

const CompactItemTile = memo(function CompactItemTile({
  item,
  showTiming = false,
  isSelected,
  hasGuideNoteAria,
  onSelect,
}: ItemTileProps) {
  const [failed, setFailed] = useState(false);
  const hasTip = Boolean(item.tip);

  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={isSelected}
      title={item.name}
      className={`shrink-0 w-[46px] sm:w-[54px] rounded-md border p-0.5 flex flex-col items-center text-center gap-0.5 transition-transform active:scale-95 ${
        isSelected
          ? 'bg-[var(--accent-soft)] border-[var(--accent-border)] ring-1 ring-[var(--accent-border)]'
          : 'bg-[var(--bg-inset)] border-[var(--border-subtle)] hover:border-[var(--border-strong)]'
      }`}
    >
      <div className="relative w-[38px] sm:w-[44px] h-[27px] sm:h-[31px] rounded-[3px] overflow-hidden bg-black/50 border border-white/10 shrink-0">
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
          <div className="w-full h-full flex items-center justify-center text-[8px] font-bold text-[var(--text-secondary)]">
            {item.shortName.slice(0, 3).toUpperCase()}
          </div>
        )}

        {item.qty && item.qty > 1 && (
          <span className="absolute bottom-0 right-0 px-0.5 rounded-tl-[2px] bg-black/90 text-[7.5px] font-extrabold text-white tabular-nums leading-tight">
            ×{item.qty}
          </span>
        )}

        {showTiming && typeof item.avgMinute === 'number' && item.avgMinute > 0 && (
          <span className="absolute top-0 left-0 px-0.5 rounded-br-[2px] bg-black/82 text-[7.5px] font-bold text-white/95 tabular-nums leading-tight">
            {item.avgMinute}m
          </span>
        )}

        {hasTip && (
          <span
            aria-label={hasGuideNoteAria}
            className="absolute top-0.5 right-0.5 w-1.5 h-1.5 rounded-full bg-[var(--accent)] ring-1 ring-black/80"
          />
        )}
      </div>

      <span className="text-[8px] sm:text-[8.5px] font-semibold text-[var(--text-primary)] leading-tight truncate w-full px-0.5">
        {item.name}
      </span>

      <span className="text-[7.5px] sm:text-[8px] font-bold text-[var(--gold)] tabular-nums leading-none pb-0.5">
        {formatGold(item.cost * (item.qty ?? 1))}g
      </span>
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
      railLabel: string;
      fullTitle: string;
      railMeta: string;
      showTiming: boolean;
      entries: ItemEntry[];
    }>
  >(() => {
    const earlyEntries = preserveOrder
      ? items.early
      : sortPhaseChronological(items.early);
    const coreEntries = preserveOrder
      ? items.core
      : sortPhaseChronological(items.core);
    const lateEntries = preserveOrder
      ? items.late
      : sortPhaseChronological(items.late);
    const sitEntries = preserveOrder
      ? situationalItems
      : sortPhaseByRelevance(situationalItems);

    return [
      {
        key: 'starting',
        railLabel: t.phaseRailShort.starting,
        fullTitle: t.phaseStarting,
        railMeta: startingGold > 0 ? `${formatGold(startingGold)}g` : `${items.starting.length}`,
        showTiming: false,
        entries: items.starting,
      },
      {
        key: 'early',
        railLabel: t.phaseRailShort.early,
        fullTitle: t.phaseEarly,
        railMeta: summarizeTimingRange(earlyEntries) ?? `${earlyEntries.length}`,
        showTiming: true,
        entries: earlyEntries,
      },
      {
        key: 'core',
        railLabel: t.phaseRailShort.core,
        fullTitle: t.phaseCore,
        railMeta: summarizeTimingRange(coreEntries) ?? `${coreEntries.length}`,
        showTiming: true,
        entries: coreEntries,
      },
      {
        key: 'late',
        railLabel: t.phaseRailShort.late,
        fullTitle: t.phaseLate,
        railMeta: summarizeTimingRange(lateEntries) ?? `${lateEntries.length}`,
        showTiming: true,
        entries: lateEntries,
      },
      {
        key: 'situational',
        railLabel: t.phaseRailShort.situational,
        fullTitle: t.phaseSituational,
        railMeta: `${sitEntries.length}`,
        showTiming: true,
        entries: sitEntries,
      },
    ];
  }, [items, situationalItems, startingGold, preserveOrder, t]);

  const handleToggleItem = (
    phaseKey: keyof ItemPhases,
    itemKey: string,
    item: ItemEntry,
  ) => {
    setSelected((prev) =>
      prev && prev.phaseKey === phaseKey && prev.itemKey === itemKey
        ? null
        : { phaseKey, itemKey, item },
    );
  };

  return (
    <section className="space-y-1.5">
      <div className="flex items-center justify-between gap-2 px-0.5">
        <div className="flex items-center gap-1.5">
          <ShoppingBag className="w-3.5 h-3.5 text-[var(--accent)]" />
          <h2 className="text-[11px] font-extrabold uppercase tracking-wider text-[var(--text-secondary)]">
            {t.itemsTitle}
          </h2>
        </div>
        <span className="text-[10px] text-[var(--text-muted)]">
          {anyTips ? t.itemsHintWithTips : t.itemsHintStatsOnly}
        </span>
      </div>

      {/* Tactical One-Screen 5-Lane HUD (compact razor-sharp item icons) */}
      <div className="space-y-1">
        {phases.map((phase) => {
          if (phase.entries.length === 0) return null;
          const accent = PHASE_ACCENTS[phase.key];
          const activeInPhase =
            selected && selected.phaseKey === phase.key ? selected.item : null;
          const activeTipText = activeInPhase
            ? translateTip(activeInPhase.tip)
            : undefined;

          return (
            <div
              key={phase.key}
              className="rounded-lg bg-[var(--bg-card)] border border-[var(--border-subtle)] stash-card-shadow overflow-hidden"
            >
              <div className="flex items-stretch">
                {/* Color-coded Tactical Left Rail */}
                <div className="relative w-[48px] sm:w-[62px] shrink-0 bg-[var(--bg-inset)] border-e border-[var(--border-subtle)] px-1 py-1 flex flex-col items-center justify-center text-center gap-0.5">
                  <span
                    aria-hidden="true"
                    className="absolute inset-y-0 start-0 w-[3px]"
                    style={{ backgroundColor: accent.rail }}
                  />
                  <span
                    title={phase.fullTitle}
                    className={`text-[9px] sm:text-[9.5px] font-black uppercase tracking-wider leading-none ${accent.labelColor}`}
                  >
                    {phase.railLabel}
                  </span>
                  <span
                    dir="ltr"
                    className="text-[8px] font-semibold text-[var(--text-muted)] tabular-nums leading-none"
                  >
                    {phase.railMeta}
                  </span>
                </div>

                {/* Horizontal Compact Item Strip */}
                <div
                  dir="ltr"
                  className="flex-1 min-w-0 px-1.5 py-1 flex items-center gap-1 overflow-x-auto no-scrollbar"
                >
                  {phase.entries.map((entry, idx) => {
                    const itemKey = `${entry.id}-${idx}`;
                    const isSelected =
                      selected?.phaseKey === phase.key &&
                      selected?.itemKey === itemKey;
                    return (
                      <CompactItemTile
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
              </div>

              {/* Inline Tap-to-Inspect Drawer */}
              {activeInPhase && (
                <div className="border-t border-[var(--accent-border)] bg-[var(--bg-inset)] px-2.5 py-2 space-y-1.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <img
                        src={activeInPhase.iconUrl}
                        alt={activeInPhase.name}
                        className="w-10 h-7 rounded-[4px] object-cover border border-white/15 shrink-0"
                      />
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span
                            dir="ltr"
                            className="text-xs font-bold text-[var(--text-primary)]"
                          >
                            {activeInPhase.name}
                          </span>
                          <span
                            dir="ltr"
                            className="text-[10px] font-bold text-[var(--gold)] tabular-nums"
                          >
                            {formatGold(activeInPhase.cost * (activeInPhase.qty ?? 1))}g
                          </span>
                          <span className="text-[9.5px] font-semibold text-[var(--text-muted)]">
                            · {phase.fullTitle}
                          </span>
                        </div>
                        <div className="flex items-center gap-2 text-[10px] text-[var(--text-secondary)] tabular-nums flex-wrap mt-0.5">
                          {typeof activeInPhase.avgMinute === 'number' &&
                            activeInPhase.avgMinute > 0 && (
                              <span>{t.avgMinute(activeInPhase.avgMinute)}</span>
                            )}
                          {typeof activeInPhase.winRate === 'number' && (
                            <span
                              className={`font-bold ${
                                activeInPhase.winRate >= 50
                                  ? 'text-[var(--win)]'
                                  : 'text-[var(--loss)]'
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
                      className="p-1 rounded-md text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] shrink-0"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {activeTipText ? (
                    <div className="pt-1.5 border-t border-[var(--border-subtle)] space-y-1">
                      <p className="text-xs text-[var(--text-primary)] leading-relaxed">
                        {activeTipText}
                      </p>
                      {authorLabel && (
                        <span className="inline-block text-[10px] font-semibold text-[var(--accent-text)]">
                          {t.guideNoteBy(authorLabel)}
                        </span>
                      )}
                    </div>
                  ) : (
                    <p className="pt-1.5 border-t border-[var(--border-subtle)] text-[11px] text-[var(--text-secondary)]">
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
