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
    badge: 'bg-[#94A3B8]/14 text-[#CBD5E1] border-[#94A3B8]/35',
    label: 'T1',
    timing: '0m',
  },
  2: {
    badge: 'bg-[#34D399]/14 text-[#6EE7B7] border-[#34D399]/35',
    label: 'T2',
    timing: '15m',
  },
  3: {
    badge: 'bg-[#38BDF8]/14 text-[#7DD3FC] border-[#38BDF8]/35',
    label: 'T3',
    timing: '30m',
  },
  4: {
    badge: 'bg-[#C084FC]/16 text-[#D8B4FE] border-[#C084FC]/40',
    label: 'T4',
    timing: '50m',
  },
  5: {
    badge: 'bg-[#E5B552]/18 text-[#F6D588] border-[#E5B552]/50',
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
    <div className="min-w-0 rounded-xl bg-[#0B0D11] border border-white/[0.06] px-1 py-1.5 flex flex-col items-center text-center gap-1">
      <div className="w-11 h-8 rounded-md overflow-hidden bg-[#181B22] border border-white/10 shrink-0">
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
          <div className="w-full h-full flex items-center justify-center text-[9px] font-bold text-[#98A2B3]">
            {item.shortName.slice(0, 4).toUpperCase()}
          </div>
        )}
      </div>

      <span className="text-[10.5px] font-semibold text-[#E6E9F0] leading-tight line-clamp-1 w-full">
        {item.name}
      </span>

      <div className="flex items-center justify-center gap-0.5 text-[8.5px] tabular-nums leading-none max-w-full truncate">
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
        <span className="text-white/20">·</span>
        <span className="text-[#98A2B3]">{formatPct(item.pickRate)} P</span>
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
    <section className="rounded-2xl bg-[#111318] border border-white/[0.08] p-3 space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <Sparkles className="w-3.5 h-3.5 text-[#E5B552]" />
          <h2 className="text-xs font-bold uppercase tracking-wider text-[#D0D5DD]">
            {t.neutralItemsTitle}
          </h2>
        </div>
        <span className="text-[10px] text-[#98A2B3]">{t.neutralItemsSubtitle}</span>
      </div>

      <div className="space-y-2" dir="ltr">
        {neutralItems.map((group) => {
          const st = TIER_STYLES[group.tier];
          return (
            <div key={group.tier} className="flex items-stretch gap-2">
              <div
                className={`w-10 shrink-0 rounded-xl border flex flex-col items-center justify-center tabular-nums ${st.badge}`}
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
