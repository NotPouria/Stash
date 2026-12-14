import { memo, useEffect, useMemo, useState } from 'react';
import { GitFork, Info, X, Zap } from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';
import type {
  AbilityMeta,
  AbilityTipsMap,
  SkillLevelStep,
  SkillSlotKey,
} from '../types/builds';

interface SkillBuildStripProps {
  abilities: AbilityMeta[];
  skillOrder: SkillLevelStep[];
  sourceLabel?: string;
  abilityTips?: AbilityTipsMap;
  authorLabel?: string;
}

const SLOT_STYLES: Record<
  SkillSlotKey,
  { badge: string; cell: string; iconBorder: string; keyChip: string; activeRing: string }
> = {
  Q: {
    badge: 'bg-[#38BDF8]/20 text-[#38BDF8] border-[#38BDF8]/40',
    cell: 'bg-[#38BDF8]/12 border-[#38BDF8]/30 text-[#7DD3FC]',
    iconBorder: 'border-[#38BDF8]/65',
    keyChip: 'bg-[#050608]/90 text-[#38BDF8] border-[#38BDF8]/50',
    activeRing: 'ring-[#38BDF8]',
  },
  W: {
    badge: 'bg-[#34D399]/20 text-[#34D399] border-[#34D399]/40',
    cell: 'bg-[#34D399]/12 border-[#34D399]/30 text-[#6EE7B7]',
    iconBorder: 'border-[#34D399]/65',
    keyChip: 'bg-[#050608]/90 text-[#34D399] border-[#34D399]/50',
    activeRing: 'ring-[#34D399]',
  },
  E: {
    badge: 'bg-[#FBBF24]/20 text-[#FBBF24] border-[#FBBF24]/40',
    cell: 'bg-[#FBBF24]/12 border-[#FBBF24]/30 text-[#FCD34D]',
    iconBorder: 'border-[#FBBF24]/65',
    keyChip: 'bg-[#050608]/90 text-[#FBBF24] border-[#FBBF24]/50',
    activeRing: 'ring-[#FBBF24]',
  },
  R: {
    badge: 'bg-[#F43F5E]/25 text-[#FDA4AF] border-[#E5B552]/70',
    cell: 'bg-[#F43F5E]/20 border-[#E5B552]/70 text-[#FFE4E6]',
    iconBorder: 'border-[#E5B552]',
    keyChip: 'bg-[#050608]/92 text-[#F6D588] border-[#E5B552]/70',
    activeRing: 'ring-[#E5B552]',
  },
  T: {
    badge: 'bg-[#C084FC]/20 text-[#D8B4FE] border-[#C084FC]/45',
    cell: 'bg-[#C084FC]/18 border-[#C084FC]/45 text-[#E9D5FF]',
    iconBorder: 'border-[#C084FC]/50',
    keyChip: 'bg-[#050608]/90 text-[#D8B4FE] border-[#C084FC]/50',
    activeRing: 'ring-[#C084FC]',
  },
  '+': {
    badge: 'bg-white/10 text-[#CBD5E1] border-white/20',
    cell: 'bg-[#181B22] border-white/15 text-[#CBD5E1]',
    iconBorder: 'border-white/20',
    keyChip: 'bg-[#050608]/90 text-[#CBD5E1] border-white/20',
    activeRing: 'ring-white/40',
  },
};

const AbilityLegendItem = memo(function AbilityLegendItem({
  ability,
  hasTip,
  hasTipAria,
  isSelected,
  onSelect,
}: {
  ability: AbilityMeta;
  hasTip: boolean;
  hasTipAria: string;
  isSelected: boolean;
  onSelect: () => void;
}) {
  const [imgFailed, setImgFailed] = useState(false);
  const style = SLOT_STYLES[ability.key];

  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={isSelected}
      dir="ltr"
      className={`flex items-center gap-2 min-w-0 rounded-xl border px-2 py-1.5 text-left transition-transform active:scale-95 ${
        isSelected
          ? 'bg-[#E5B552]/[0.11] border-[#E5B552]/70 ring-1 ring-[#E5B552]/35'
          : 'bg-[#0B0D11] border-white/[0.06] hover:border-white/15'
      }`}
    >
      <div className="relative w-7 h-7 rounded-md overflow-hidden bg-[#181B22] border border-white/10 shrink-0">
        {!imgFailed ? (
          <img
            src={ability.iconUrl}
            alt={ability.name}
            loading="lazy"
            decoding="async"
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-[10px] font-bold text-[#98A2B3]">
            {ability.key}
          </div>
        )}
        {hasTip && (
          <span
            aria-label={hasTipAria}
            className="absolute top-0 right-0 w-3 h-3 rounded-bl-md bg-[#E5B552] text-[#050608] flex items-center justify-center"
          >
            <Info className="w-2 h-2 stroke-[2.8]" />
          </span>
        )}
      </div>
      <span
        className={`w-5 h-5 rounded text-[11px] font-extrabold border flex items-center justify-center shrink-0 ${style.badge}`}
      >
        {ability.key}
      </span>
      <span className="text-[11px] font-medium text-[#E6E9F0] truncate">
        {ability.name}
      </span>
    </button>
  );
});

const SkillLevelCell = memo(function SkillLevelCell({
  step,
  ability,
  isActive,
  onSelect,
}: {
  step: SkillLevelStep;
  ability?: AbilityMeta;
  isActive: boolean;
  onSelect: (level: number) => void;
}) {
  const [imgFailed, setImgFailed] = useState(false);
  const style = SLOT_STYLES[step.slot];
  const showAbilityIcon = Boolean(ability?.iconUrl) && !imgFailed;

  if (showAbilityIcon && ability) {
    return (
      <button
        type="button"
        onClick={() => onSelect(step.level)}
        title={`Level ${step.level}: ${step.abilityName} (${step.slot})`}
        className={`relative h-[52px] rounded-xl border overflow-hidden bg-[#0A0C10] transition-transform active:scale-95 ${
          style.iconBorder
        } ${isActive ? `ring-2 ${style.activeRing}` : ''}`}
      >
        <img
          src={ability.iconUrl}
          alt={step.abilityName}
          loading="lazy"
          decoding="async"
          onError={() => setImgFailed(true)}
          className="w-full h-full object-cover brightness-90"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-black/45 via-transparent to-black/65 pointer-events-none" />
        <span className="absolute top-0.5 left-1 px-1 rounded bg-[#050608]/85 text-[9px] font-bold text-[#F4F6FA] tabular-nums leading-tight">
          {step.level}
        </span>
        <span
          className={`absolute bottom-0.5 right-0.5 min-w-[18px] h-[18px] px-1 rounded border text-[10px] font-extrabold leading-none flex items-center justify-center ${style.keyChip}`}
        >
          {step.slot}
        </span>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={() => onSelect(step.level)}
      title={`Level ${step.level}: ${step.abilityName} (${step.slot})`}
      className={`h-[52px] rounded-xl border flex flex-col items-center justify-center transition-transform active:scale-95 ${
        style.cell
      } ${isActive ? `ring-2 ${style.activeRing}` : ''}`}
    >
      <span className="text-[9px] font-semibold opacity-75 tabular-nums leading-none">
        {step.level}
      </span>
      <span className="text-sm font-extrabold leading-tight mt-0.5 flex items-center gap-0.5">
        {step.slot === 'T' ? (
          <>
            <GitFork className="w-3 h-3" />
            <span>T</span>
          </>
        ) : (
          step.slot
        )}
      </span>
    </button>
  );
});

export const SkillBuildStrip = memo(function SkillBuildStrip({
  abilities,
  skillOrder,
  sourceLabel,
  abilityTips,
  authorLabel,
}: SkillBuildStripProps) {
  const { t, translateTip } = useI18n();
  const [selectedLevel, setSelectedLevel] = useState<number | null>(null);
  const [selectedAbilityKey, setSelectedAbilityKey] = useState<
    'Q' | 'W' | 'E' | 'R' | null
  >(null);

  useEffect(() => {
    setSelectedAbilityKey(null);
    setSelectedLevel(null);
  }, [abilities, abilityTips, skillOrder]);

  const abilityByKey = useMemo(() => {
    const map = new Map<SkillSlotKey, AbilityMeta>();
    for (const ab of abilities) {
      map.set(ab.key, ab);
    }
    return map;
  }, [abilities]);

  const anyAbilityTips = useMemo(
    () => Boolean(abilityTips && Object.values(abilityTips).some(Boolean)),
    [abilityTips],
  );

  const selectedAbility = selectedAbilityKey
    ? abilities.find((a) => a.key === selectedAbilityKey) ?? null
    : null;
  const selectedAbilityTip = selectedAbilityKey
    ? translateTip(abilityTips?.[selectedAbilityKey])
    : undefined;
  const selectedStep = skillOrder.find((s) => s.level === selectedLevel) ?? null;

  const formatStepAbilityName = (step: SkillLevelStep): string => {
    if (step.slot === 'T') return t.levelTalentName(step.level);
    if (step.slot === '+') return t.attributeBonusName;
    return step.abilityName;
  };

  const handleSelectLevel = (level: number) => {
    setSelectedLevel((prev) => (prev === level ? null : level));
  };

  const handleSelectAbility = (key: 'Q' | 'W' | 'E' | 'R') => {
    setSelectedAbilityKey((prev) => (prev === key ? null : key));
  };

  return (
    <section className="rounded-2xl bg-[#111318] border border-white/[0.08] p-3 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 min-w-0">
          <Zap className="w-3.5 h-3.5 text-[#E5B552] shrink-0" />
          <h2 className="text-xs font-bold uppercase tracking-wider text-[#D0D5DD] truncate">
            {t.skillBuildTitle}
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
        <span className="text-[10px] text-[#98A2B3] shrink-0">
          {anyAbilityTips ? t.tapSkillForTip : t.skillLegendHint}
        </span>
      </div>

      {abilities.length > 0 && (
        <div className="space-y-2">
          <div dir="ltr" className="grid grid-cols-2 gap-1.5">
            {abilities.map((ab) => (
              <AbilityLegendItem
                key={ab.id}
                ability={ab}
                hasTip={Boolean(abilityTips?.[ab.key])}
                hasTipAria={t.hasAbilityNote}
                isSelected={selectedAbilityKey === ab.key}
                onSelect={() => handleSelectAbility(ab.key)}
              />
            ))}
          </div>

          {selectedAbility && (
            <div className="rounded-xl bg-[#0B0D11] border border-[#E5B552]/40 p-2.5 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0" dir="ltr">
                  <img
                    src={selectedAbility.iconUrl}
                    alt={selectedAbility.name}
                    className="w-7 h-7 rounded-md object-cover border border-white/10 shrink-0"
                  />
                  <span
                    className={`w-5 h-5 rounded text-[11px] font-extrabold border flex items-center justify-center shrink-0 ${SLOT_STYLES[selectedAbility.key].badge}`}
                  >
                    {selectedAbility.key}
                  </span>
                  <span className="text-xs font-bold text-[#F4F6FA] truncate">
                    {selectedAbility.name}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedAbilityKey(null)}
                  aria-label={t.closeAbilityTip}
                  className="p-1 rounded-lg text-[#98A2B3] hover:text-[#F4F6FA] hover:bg-white/[0.06] shrink-0"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>

              {selectedAbilityTip ? (
                <div className="pt-1 border-t border-white/[0.06] space-y-1">
                  <p className="text-xs text-[#E6E9F0] leading-relaxed">
                    {selectedAbilityTip}
                  </p>
                  {authorLabel && (
                    <span className="inline-block text-[10px] font-semibold text-[#E5B552]/90">
                      {t.guideNoteBy(authorLabel)}
                    </span>
                  )}
                </div>
              ) : (
                <p className="pt-1 border-t border-white/[0.06] text-[11px] text-[#98A2B3]">
                  {t.noAbilityTipForBuild}
                </p>
              )}
            </div>
          )}
        </div>
      )}

      <div dir="ltr" className="grid grid-cols-6 gap-1.5">
        {skillOrder.slice(0, 18).map((step) => (
          <SkillLevelCell
            key={`${step.level}-${step.slot}`}
            step={step}
            ability={abilityByKey.get(step.slot)}
            isActive={selectedLevel === step.level}
            onSelect={handleSelectLevel}
          />
        ))}
      </div>

      {selectedStep && (
        <div className="rounded-xl bg-[#0B0D11] border border-white/[0.08] px-3 py-2 flex items-center justify-between text-xs">
          <span className="text-[#98A2B3] tabular-nums font-semibold">
            {t.levelLabel(selectedStep.level)}
          </span>
          <span className="font-semibold text-[#F4F6FA]">
            {formatStepAbilityName(selectedStep)}{' '}
            <span className="text-[#E5B552]">({selectedStep.slot})</span>
          </span>
        </div>
      )}
    </section>
  );
});
