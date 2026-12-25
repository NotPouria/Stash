import { memo, useState } from 'react';
import { ShieldAlert, Swords, Users } from 'lucide-react';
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
  mode: 'worst' | 'best' | 'with';
  gamesLabel: string;
  wrShort: string;
  onSelect?: (shortName: string) => void;
}) {
  const [failed, setFailed] = useState(false);
  const advSign = entry.advantage > 0 ? '+' : '';
  const advColor =
    mode === 'worst'
      ? 'text-[var(--loss)]'
      : mode === 'with'
        ? 'text-[var(--info)]'
        : 'text-[var(--win)]';

  return (
    <button
      type="button"
      onClick={() => onSelect?.(entry.shortName)}
      className="w-full rounded-lg bg-[var(--bg-inset)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] px-2.5 py-2 flex items-center gap-2.5 text-start transition-transform active:scale-[0.98]"
    >
      <div className="w-12 aspect-[16/10] rounded-md overflow-hidden bg-black/50 border border-white/10 shrink-0">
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
          <div className="w-full h-full flex items-center justify-center text-[9px] font-bold text-[var(--text-secondary)]">
            {entry.shortName.slice(0, 3).toUpperCase()}
          </div>
        )}
      </div>

      <div className="flex-1 min-w-0">
        <div
          dir="ltr"
          className="text-xs font-bold text-[var(--text-primary)] truncate text-start"
        >
          {entry.name}
        </div>
        <div className="text-[10px] text-[var(--text-secondary)] tabular-nums">
          {formatCompactCount(entry.matchCount)} {gamesLabel}
        </div>
      </div>

      <div className="text-end tabular-nums shrink-0">
        <div
          dir="ltr"
          className={`text-xs font-extrabold leading-tight ${advColor}`}
        >
          {advSign}
          {entry.advantage.toFixed(1)}%
        </div>
        <div className="text-[10px] text-[var(--text-secondary)] leading-tight mt-0.5">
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
  const hasWith = Boolean(counters.bestWith && counters.bestWith.length > 0);
  const [tab, setTab] = useState<'worst' | 'best' | 'with'>(
    hasWorst ? 'worst' : hasBest ? 'best' : 'with',
  );

  if (!hasWorst && !hasBest && !hasWith) return null;

  const effectiveTab: 'worst' | 'best' | 'with' =
    tab === 'worst' && !hasWorst
      ? hasBest
        ? 'best'
        : 'with'
      : tab === 'best' && !hasBest
        ? hasWorst
          ? 'worst'
          : 'with'
        : tab === 'with' && !hasWith
          ? hasWorst
            ? 'worst'
            : 'best'
          : tab;

  const activeList =
    effectiveTab === 'worst'
      ? counters.worstAgainst
      : effectiveTab === 'best'
        ? counters.bestAgainst
        : (counters.bestWith ?? []);

  return (
    <section className="rounded-lg bg-[var(--bg-card)] border border-[var(--border-subtle)] stash-card-shadow p-3 space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <Swords className="w-3.5 h-3.5 text-[var(--accent)]" />
          <h2 className="text-[11px] font-extrabold uppercase tracking-wider text-[var(--text-secondary)]">
            {t.countersTitle}
          </h2>
        </div>
        <span className="text-[10px] text-[var(--text-muted)]">
          {t.countersSubtitle}
        </span>
      </div>

      <div
        role="tablist"
        aria-label={t.matchupDirectionAria}
        className={`grid gap-1.5 ${hasWith ? 'grid-cols-3' : 'grid-cols-2'}`}
      >
        <button
          type="button"
          role="tab"
          aria-selected={effectiveTab === 'worst'}
          disabled={!hasWorst}
          onClick={() => setTab('worst')}
          className={`py-2 px-2 rounded-lg border text-[11px] font-bold flex items-center justify-center gap-1 transition-transform active:scale-95 ${
            effectiveTab === 'worst'
              ? 'bg-[var(--loss-soft)] border-[var(--loss-border)] text-[var(--loss)]'
              : 'bg-[var(--bg-inset)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
          }`}
        >
          <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
          <span className="truncate">{t.counteredByTab}</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={effectiveTab === 'best'}
          disabled={!hasBest}
          onClick={() => setTab('best')}
          className={`py-2 px-2 rounded-lg border text-[11px] font-bold flex items-center justify-center gap-1 transition-transform active:scale-95 ${
            effectiveTab === 'best'
              ? 'bg-[var(--win-soft)] border-[var(--win-border)] text-[var(--win)]'
              : 'bg-[var(--bg-inset)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
          }`}
        >
          <Swords className="w-3.5 h-3.5 shrink-0" />
          <span className="truncate">{t.strongAgainstTab}</span>
        </button>

        {hasWith && (
          <button
            type="button"
            role="tab"
            aria-selected={effectiveTab === 'with'}
            onClick={() => setTab('with')}
            className={`py-2 px-2 rounded-lg border text-[11px] font-bold flex items-center justify-center gap-1 transition-transform active:scale-95 ${
              effectiveTab === 'with'
                ? 'bg-[var(--info)]/15 border-[var(--info)]/55 text-[var(--info)]'
                : 'bg-[var(--bg-inset)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <Users className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">{t.bestWithTab}</span>
          </button>
        )}
      </div>

      <p className="text-[10.5px] text-[var(--text-secondary)] px-0.5">
        {effectiveTab === 'worst'
          ? t.counteredByDesc(heroName)
          : effectiveTab === 'best'
            ? t.strongAgainstDesc(heroName)
            : t.bestWithDesc(heroName)}
      </p>

      <div className="space-y-1.5">
        {activeList.slice(0, 8).map((entry) => (
          <MatchupRow
            key={`${effectiveTab}-${entry.heroId}`}
            entry={entry}
            mode={effectiveTab}
            gamesLabel={t.gamesLabel}
            wrShort={t.wrShort}
            onSelect={onSelectHeroSlug}
          />
        ))}
      </div>
    </section>
  );
});
