import { memo } from 'react';
import { Check, GitFork } from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';
import type { TalentOption, TalentTier } from '../types/builds';
import { formatPct } from '../utils/format';

interface TalentTreeProps {
  talents: TalentTier[];
  sourceLabel?: string;
}

const TalentBranchCard = memo(function TalentBranchCard({
  option,
  align,
  wrShort,
}: {
  option: TalentOption;
  align: 'left' | 'right';
  wrShort: string;
}) {
  return (
    <div
      className={`rounded-lg border px-2.5 py-2 flex flex-col justify-between gap-1.5 ${
        align === 'left' ? 'text-right items-end' : 'text-left items-start'
      } ${
        option.recommended
          ? 'bg-[var(--accent-soft)] border-[var(--accent-border)] text-[var(--text-primary)]'
          : 'bg-[var(--bg-inset)] border-[var(--border-subtle)] text-[var(--text-secondary)] opacity-75'
      }`}
    >
      <div
        className={`flex items-start gap-1 ${
          align === 'left' ? 'flex-row-reverse' : 'flex-row'
        }`}
      >
        {option.recommended && (
          <Check className="w-3.5 h-3.5 text-[var(--accent)] shrink-0 mt-0.5" />
        )}
        <span className="text-[11px] font-semibold leading-snug">
          {option.name}
        </span>
      </div>

      <div className="flex items-center gap-1.5 text-[10px] tabular-nums">
        <span
          className={
            option.recommended
              ? 'text-[var(--text-secondary)]'
              : 'text-[var(--text-muted)]'
          }
        >
          {formatPct(option.pickRate)}
        </span>
        <span className="opacity-30">·</span>
        <span
          className={`font-bold ${
            option.winRate >= 50 ? 'text-[var(--win)]' : 'text-[var(--loss)]'
          }`}
        >
          {formatPct(option.winRate)} {wrShort}
        </span>
      </div>
    </div>
  );
});

export const TalentTree = memo(function TalentTree({
  talents,
  sourceLabel,
}: TalentTreeProps) {
  const { t } = useI18n();
  if (talents.length === 0) return null;

  const sorted = [...talents].sort((a, b) => b.level - a.level);

  return (
    <section className="rounded-lg bg-[var(--bg-card)] border border-[var(--border-subtle)] stash-card-shadow p-3">
      <div className="flex items-center justify-between gap-2 mb-2.5">
        <div className="flex items-center gap-1.5 min-w-0">
          <GitFork className="w-3.5 h-3.5 text-[var(--accent)] shrink-0" />
          <h2 className="text-[11px] font-extrabold uppercase tracking-wider text-[var(--text-secondary)]">
            {t.talentTreeTitle}
          </h2>
          {sourceLabel && (
            <span
              dir="ltr"
              className="px-1.5 py-0.5 rounded bg-[var(--bg-inset)] border border-[var(--border-subtle)] text-[9.5px] font-semibold text-[var(--text-secondary)] shrink-0"
            >
              {sourceLabel}
            </span>
          )}
        </div>
        <span className="text-[10px] text-[var(--text-muted)]">{t.leftVsRight}</span>
      </div>

      <div dir="ltr" className="space-y-2">
        {sorted.map((tier) => (
          <div
            key={tier.level}
            className="grid grid-cols-[1fr_34px_1fr] gap-1.5 items-stretch"
          >
            <TalentBranchCard option={tier.left} align="left" wrShort={t.wrShort} />

            <div className="flex items-center justify-center">
              <div className="w-8 h-8 rounded-full bg-[var(--bg-inset)] border border-[var(--accent-border)] text-[var(--accent-text)] text-xs font-black tabular-nums flex items-center justify-center">
                {tier.level}
              </div>
            </div>

            <TalentBranchCard option={tier.right} align="right" wrShort={t.wrShort} />
          </div>
        ))}
      </div>
    </section>
  );
});
