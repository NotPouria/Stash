import { memo, useState } from 'react';
import { Sparkles } from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';
import type { NeutralItemEntry, NeutralTierGroup } from '../types/builds';
import { formatPct } from '../utils/format';

interface NeutralItemsCardProps {
  neutralItems: NeutralTierGroup[];
}

const TIER_STYLES: Record<
  1 | 2 | 3 | 4 | 5,
  { badge: string; label: string; timing: string }
> = {
  1: {
    badge: 'bg-[var(--bg-inset)] text-[var(--text-secondary)] border-[var(--border-strong)]',
    label: 'T1',
    timing: '0m',
  },
  2: {
    badge: 'bg-[var(--tier-a-bg)] text-[var(--tier-a-text)] border-[var(--tier-a-border)]',
    label: 'T2',
    timing: '15m',
  },
  3: {
    badge: 'bg-[var(--tier-b-bg)] text-[var(--tier-b-text)] border-[var(--tier-b-border)]',
    label: 'T3',
    timing: '30m',
  },
  4: {
    badge: 'bg-[var(--tier-c-bg)] text-[var(--tier-c-text)] border-[var(--tier-c-border)]',
    label: 'T4',
    timing: '50m',
  },
  5: {
    badge: 'bg-[var(--tier-s-bg)] text-[var(--tier-s-text)] border-[var(--tier-s-border)]',
    label: 'T5',
    timing: '60m',
  },
};

const NeutralItemPill = memo(function NeutralItemPill({
  item,
}: {
  item: NeutralItemEntry;
}) {
  const [failed, setFailed] = useState(false);

  return (
    <div className="min-w-0 rounded-lg bg-[var(--bg-inset)] border border-[var(--border-subtle)] px-1 py-1.5 flex flex-col items-center text-center gap-1">
      <div className="w-11 h-8 rounded-[4px] overflow-hidden bg-black/50 border border-white/10 shrink-0">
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
          <div className="w-full h-full flex items-center justify-center text-[9px] font-bold text-[var(--text-secondary)]">
            {item.shortName.slice(0, 4).toUpperCase()}
          </div>
        )}
      </div>

      <span className="text-[10.5px] font-semibold text-[var(--text-primary)] leading-tight line-clamp-1 w-full">
        {item.name}
      </span>

      <div className="flex items-center justify-center gap-0.5 text-[8.5px] tabular-nums leading-none max-w-full truncate">
        <span
          className={`font-bold ${
            item.winRate >= 51
              ? 'text-[var(--win)]'
              : item.winRate < 48.5
                ? 'text-[var(--loss)]'
                : 'text-[var(--text-primary)]'
          }`}
        >
          {formatPct(item.winRate)} W
        </span>
        <span className="opacity-30">·</span>
        <span className="text-[var(--text-secondary)]">{formatPct(item.pickRate)} P</span>
      </div>
    </div>
  );
});

export const NeutralItemsCard = memo(function NeutralItemsCard({
  neutralItems,
}: NeutralItemsCardProps) {
  const { t } = useI18n();
  if (!neutralItems || neutralItems.length === 0) return null;

  return (
    <section className="rounded-lg bg-[var(--bg-card)] border border-[var(--border-subtle)] stash-card-shadow p-3 space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <Sparkles className="w-3.5 h-3.5 text-[var(--accent)]" />
          <h2 className="text-[11px] font-extrabold uppercase tracking-wider text-[var(--text-secondary)]">
            {t.neutralItemsTitle}
          </h2>
        </div>
        <span className="text-[10px] text-[var(--text-muted)]">
          {t.neutralItemsSubtitle}
        </span>
      </div>

      <div className="space-y-2" dir="ltr">
        {neutralItems.map((group) => {
          const st = TIER_STYLES[group.tier];
          return (
            <div key={group.tier} className="flex items-stretch gap-2">
              <div
                className={`w-10 shrink-0 rounded-lg border flex flex-col items-center justify-center tabular-nums ${st.badge}`}
              >
                <span className="text-[11px] font-extrabold leading-none">
                  {st.label}
                </span>
                <span className="text-[9px] opacity-80 mt-0.5 leading-none">
                  {group.timing ?? st.timing}
                </span>
              </div>

              <div className="flex-1 min-w-0 grid grid-cols-3 gap-1.5">
                {group.items.slice(0, 3).map((item) => (
                  <NeutralItemPill key={`${group.tier}-${item.id}`} item={item} />
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
});
