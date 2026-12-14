import { memo, useState } from 'react';
import { ShieldAlert, Swords } from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';
import type { HeroCounters, HeroMatchupEntry } from '../types/builds';
import { formatCompactCount, formatPct } from '../utils/format';

interface HeroCountersCardProps {
  heroName: string;
  counters: HeroCounters;
  onSelectHeroSlug?: (shortName: string) => void;
}

const MatchupRow = memo(function MatchupRow({
  entry,
  mode,
  gamesLabel,
  wrShort,
  onSelect,
}: {
  entry: HeroMatchupEntry;
  mode: 'worst' | 'best';
  gamesLabel: string;
  wrShort: string;
  onSelect?: (shortName: string) => void;
}) {
  const [failed, setFailed] = useState(false);
  const isWorst = mode === 'worst';
  const advSign = entry.advantage > 0 ? '+' : '';

  return (
    <button
      type="button"
      onClick={() => onSelect?.(entry.shortName)}
      className="w-full rounded-xl bg-[#0B0D11] border border-white/[0.06] hover:border-white/15 px-2.5 py-2 flex items-center gap-2.5 text-start transition-transform active:scale-[0.98]"
    >
      <div className="w-12 aspect-[16/10] rounded-lg overflow-hidden bg-[#181B22] border border-white/10 shrink-0">
        {!failed ? (
          <img
            src={entry.iconUrl}
            alt={entry.name}
            loading="lazy"
            decoding="async"
            onError={() => setFailed(true)}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-[9px] font-bold text-[#98A2B3]">
            {entry.shortName.slice(0, 3).toUpperCase()}
          </div>
        )}
      </div>

      <div className="flex-1 min-w-0">
        <div dir="ltr" className="text-xs font-bold text-[#F4F6FA] truncate text-start">
          {entry.name}
        </div>
        <div className="text-[10px] text-[#98A2B3] tabular-nums">
          {formatCompactCount(entry.matchCount)} {gamesLabel}
        </div>
      </div>

      <div className="text-end tabular-nums shrink-0">
        <div
          dir="ltr"
          className={`text-xs font-extrabold leading-tight ${
            isWorst ? 'text-[#F06454]' : 'text-[#3FD67F]'
          }`}
        >
          {advSign}
          {entry.advantage.toFixed(1)}%
        </div>
        <div className="text-[10px] text-[#98A2B3] leading-tight mt-0.5">
          {formatPct(entry.winRate)} {wrShort}
        </div>
      </div>
    </button>
  );
});

export const HeroCountersCard = memo(function HeroCountersCard({
  heroName,
  counters,
  onSelectHeroSlug,
}: HeroCountersCardProps) {
  const { t } = useI18n();
  const hasWorst = counters.worstAgainst.length > 0;
  const hasBest = counters.bestAgainst.length > 0;
  const [tab, setTab] = useState<'worst' | 'best'>(hasWorst ? 'worst' : 'best');

  if (!hasWorst && !hasBest) return null;

  const activeList = tab === 'worst' ? counters.worstAgainst : counters.bestAgainst;

  return (
    <section className="rounded-2xl bg-[#111318] border border-white/[0.08] p-3 space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <Swords className="w-3.5 h-3.5 text-[#E5B552]" />
          <h2 className="text-xs font-bold uppercase tracking-wider text-[#D0D5DD]">
            {t.countersTitle}
          </h2>
        </div>
        <span className="text-[10px] text-[#98A2B3]">{t.countersSubtitle}</span>
      </div>

      <div
        role="tablist"
        aria-label={t.matchupDirectionAria}
        className="grid grid-cols-2 gap-1.5"
      >
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'worst'}
          disabled={!hasWorst}
          onClick={() => setTab('worst')}
          className={`py-2 px-2.5 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 transition-transform active:scale-95 ${
            tab === 'worst'
              ? 'bg-[#F06454]/14 border-[#F06454]/60 text-[#FCA5A5]'
              : 'bg-[#0B0D11] border-white/[0.06] text-[#98A2B3] hover:text-[#F4F6FA]'
          }`}
        >
          <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
          <span>{t.counteredByTab}</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={tab === 'best'}
          disabled={!hasBest}
          onClick={() => setTab('best')}
          className={`py-2 px-2.5 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 transition-transform active:scale-95 ${
            tab === 'best'
              ? 'bg-[#3FD67F]/14 border-[#3FD67F]/60 text-[#86EFAC]'
              : 'bg-[#0B0D11] border-white/[0.06] text-[#98A2B3] hover:text-[#F4F6FA]'
          }`}
        >
          <Swords className="w-3.5 h-3.5 shrink-0" />
          <span>{t.strongAgainstTab}</span>
        </button>
      </div>

      <p className="text-[10.5px] text-[#98A2B3] px-0.5">
        {tab === 'worst'
          ? t.counteredByDesc(heroName)
          : t.strongAgainstDesc(heroName)}
      </p>

      <div className="space-y-1.5">
        {activeList.map((entry) => (
          <MatchupRow
            key={`${tab}-${entry.heroId}`}
            entry={entry}
            mode={tab}
            gamesLabel={t.gamesLabel}
            wrShort={t.wrShort}
            onSelect={onSelectHeroSlug}
          />
        ))}
      </div>
    </section>
  );
});
