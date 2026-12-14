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
      className={`rounded-xl border px-2.5 py-2 flex flex-col justify-between gap-1.5 ${
        align === 'left' ? 'text-right items-end' : 'text-left items-start'
      } ${
        option.recommended
          ? 'bg-[#E5B552]/[0.10] border-[#E5B552]/55 text-[#F4F6FA]'
          : 'bg-[#0B0D11] border-white/[0.05] text-[#8E98AB] opacity-70'
      }`}
    >
      <div
        className={`flex items-start gap-1 ${
          align === 'left' ? 'flex-row-reverse' : 'flex-row'
        }`}
      >
        {option.recommended && (
          <Check className="w-3.5 h-3.5 text-[#E5B552] shrink-0 mt-0.5" />
        )}
        <span className="text-[11px] font-semibold leading-snug">
          {option.name}
        </span>
      </div>

      <div className="flex items-center gap-1.5 text-[10px] tabular-nums">
        <span className={option.recommended ? 'text-[#D0D5DD]' : 'text-[#6B7485]'}>
          {formatPct(option.pickRate)}
        </span>
        <span className="text-white/20">·</span>
        <span
          className={`font-bold ${
            option.winRate >= 50 ? 'text-[#3FD67F]' : 'text-[#E05246]'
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
    <section className="rounded-2xl bg-[#111318] border border-white/[0.08] p-3">
      <div className="flex items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-1.5 min-w-0">
          <GitFork className="w-3.5 h-3.5 text-[#E5B552] shrink-0" />
          <h2 className="text-xs font-bold uppercase tracking-wider text-[#D0D5DD]">
            {t.talentTreeTitle}
          </h2>
          {sourceLabel && (
            <span
              dir="ltr"
              className="px-1.5 py-0.5 rounded bg-white/[0.06] text-[9.5px] font-semibold text-[#CBD5E1] shrink-0"
            >
              {sourceLabel}
            </span>
          )}
        </div>
        <span className="text-[10px] text-[#98A2B3]">{t.leftVsRight}</span>
      </div>

      <div dir="ltr" className="space-y-2">
        {sorted.map((tier) => (
          <div
            key={tier.level}
            className="grid grid-cols-[1fr_36px_1fr] gap-1.5 items-stretch"
          >
            <TalentBranchCard option={tier.left} align="left" wrShort={t.wrShort} />

            <div className="flex items-center justify-center">
              <div className="w-8 h-8 rounded-full bg-[#080A0F] border border-[#E5B552]/50 text-[#F6D588] text-xs font-extrabold tabular-nums flex items-center justify-center">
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
