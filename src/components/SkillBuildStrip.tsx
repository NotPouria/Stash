import { memo, useEffect, useMemo, useState } from 'react';
import { GitFork, Info, Plus, X, Zap } from 'lucide-react';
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

const LEVELS = Array.from({ length: 18 }, (_, i) => i + 1);

const SLOT_THEME: Record<
  SkillSlotKey,
  {
    pip: string;
    pipSelected: string;
    badge: string;
    border: string;
  }
> = {
  Q: {
    pip: 'bg-[#0284C7] text-white border-[#38BDF8]/60',
    pipSelected: 'ring-2 ring-[#38BDF8] ring-offset-1 ring-offset-[var(--bg-card)]',
    badge: 'bg-[#0284C7]/15 text-[#0369A1] dark:text-[#38BDF8] border-[#0284C7]/45',
    border: 'border-[#38BDF8]/65',
  },
  W: {
    pip: 'bg-[#059669] text-white border-[#34D399]/60',
    pipSelected: 'ring-2 ring-[#34D399] ring-offset-1 ring-offset-[var(--bg-card)]',
    badge: 'bg-[#059669]/15 text-[#047857] dark:text-[#34D399] border-[#059669]/45',
    border: 'border-[#34D399]/65',
  },
  E: {
    pip: 'bg-[#D97706] text-white border-[#FBBF24]/60',
    pipSelected: 'ring-2 ring-[#FBBF24] ring-offset-1 ring-offset-[var(--bg-card)]',
    badge: 'bg-[#D97706]/15 text-[#B45309] dark:text-[#FBBF24] border-[#D97706]/45',
    border: 'border-[#FBBF24]/65',
  },
  R: {
    pip: 'bg-[var(--accent)] text-[var(--accent-on)] border-[var(--accent-border)]',
    pipSelected: 'ring-2 ring-[var(--accent)] ring-offset-1 ring-offset-[var(--bg-card)]',
    badge: 'bg-[var(--accent-soft)] text-[var(--accent-text)] border-[var(--accent-border)]',
    border: 'border-[var(--accent)]',
  },
  T: {
    pip: 'bg-[#9333EA] text-white border-[#C084FC]/60',
    pipSelected: 'ring-2 ring-[#C084FC] ring-offset-1 ring-offset-[var(--bg-card)]',
    badge: 'bg-[#9333EA]/15 text-[#7E22CE] dark:text-[#D8B4FE] border-[#9333EA]/45',
    border: 'border-[#C084FC]/65',
  },
  '+': {
    pip: 'bg-[var(--text-secondary)] text-[var(--bg-card)] border-[var(--border-strong)]',
    pipSelected: 'ring-2 ring-[var(--text-primary)]',
    badge: 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] border-[var(--border-strong)]',
    border: 'border-[var(--border-strong)]',
  },
};

const AbilityCardButton = memo(function AbilityCardButton({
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
  const style = SLOT_THEME[ability.key];

  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={isSelected}
      dir="ltr"
      className={`flex items-center gap-2 min-w-0 rounded-lg border p-1.5 text-left transition-transform active:scale-95 ${
        isSelected
          ? 'bg-[var(--accent-soft)] border-[var(--accent-border)] ring-1 ring-[var(--accent-border)]'
          : 'bg-[var(--bg-inset)] border-[var(--border-subtle)] hover:border-[var(--border-strong)]'
      }`}
    >
      <div
        className={`relative w-10 h-10 rounded-md overflow-hidden bg-black/60 border-[1.5px] shrink-0 ${style.border}`}
      >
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
          <div className="w-full h-full flex items-center justify-center text-xs font-black text-white">
            {ability.key}
          </div>
        )}
        <span className="absolute bottom-0 right-0 px-1 rounded-tl-[3px] bg-black/88 text-[9px] font-black text-white leading-tight">
          {ability.key}
        </span>
        {hasTip && (
          <span
            aria-label={hasTipAria}
            className="absolute top-0 left-0 w-3.5 h-3.5 rounded-br-md bg-[var(--accent)] text-[var(--accent-on)] flex items-center justify-center"
          >
            <Info className="w-2.5 h-2.5 stroke-[2.8]" />
          </span>
        )}
      </div>

      <div className="min-w-0 flex-1">
        <span className="block text-[11px] font-bold text-[var(--text-primary)] leading-tight line-clamp-2">
          {ability.name}
        </span>
      </div>
    </button>
  );
});

const MatrixRowIcon = memo(function MatrixRowIcon({
  slot,
  ability,
  hasTip,
  isSelected,
  onClick,
}: {
  slot: SkillSlotKey;
  ability?: AbilityMeta;
  hasTip: boolean;
  isSelected: boolean;
  onClick?: () => void;
}) {
  const [imgFailed, setImgFailed] = useState(false);
  const style = SLOT_THEME[slot];

  if (ability && !imgFailed) {
    return (
      <button
        type="button"
        onClick={onClick}
        title={ability.name}
        className={`relative w-8 h-8 rounded-md overflow-hidden border-[1.5px] bg-black/60 shrink-0 transition-transform active:scale-95 ${
          isSelected ? 'ring-2 ring-[var(--accent)] border-[var(--accent)]' : style.border
        }`}
      >
        <img
          src={ability.iconUrl}
          alt={ability.name}
          loading="lazy"
          decoding="async"
          onError={() => setImgFailed(true)}
          className="w-full h-full object-cover"
        />
        <span className="absolute bottom-0 right-0 px-0.5 rounded-tl-[2px] bg-black/88 text-[8px] font-black text-white leading-tight">
          {slot}
        </span>
        {hasTip && (
          <span className="absolute top-0.5 left-0.5 w-1.5 h-1.5 rounded-full bg-[var(--accent)] ring-1 ring-black/80" />
        )}
      </button>
    );
  }

  return (
    <div
      className={`w-8 h-8 rounded-md border flex items-center justify-center shrink-0 text-[11px] font-black ${style.badge}`}
    >
      {slot === 'T' ? (
        <GitFork className="w-3.5 h-3.5" />
      ) : slot === '+' ? (
        <Plus className="w-3.5 h-3.5" />
      ) : (
        slot
      )}
    </div>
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

  const stepByLevel = useMemo(() => {
    const map = new Map<number, SkillLevelStep>();
    for (const step of skillOrder.slice(0, 18)) {
      map.set(step.level, step);
    }
    return map;
  }, [skillOrder]);

  const matrixRows = useMemo<SkillSlotKey[]>(() => {
    const base: SkillSlotKey[] = ['Q', 'W', 'E', 'R'];
    const present = new Set(skillOrder.slice(0, 18).map((s) => s.slot));
    const rows: SkillSlotKey[] = base.filter(
      (k) => present.has(k) || abilityByKey.has(k),
    );
    if (present.has('T')) rows.push('T');
    if (present.has('+')) rows.push('+');
    return rows;
  }, [skillOrder, abilityByKey]);

  const selectedAbility = selectedAbilityKey
    ? abilities.find((a) => a.key === selectedAbilityKey) ?? null
    : null;
  const selectedAbilityTip = selectedAbilityKey
    ? translateTip(abilityTips?.[selectedAbilityKey])
    : undefined;
  const selectedStep = selectedLevel ? stepByLevel.get(selectedLevel) ?? null : null;

  const formatStepAbilityName = (step: SkillLevelStep): string => {
    if (step.slot === 'T') return t.levelTalentName(step.level);
    if (step.slot === '+') return t.attributeBonusName;
    return step.abilityName;
  };

  const handleSelectAbility = (key: 'Q' | 'W' | 'E' | 'R') => {
    setSelectedAbilityKey((prev) => (prev === key ? null : key));
  };

  return (
    <section className="rounded-lg bg-[var(--bg-card)] border border-[var(--border-subtle)] stash-card-shadow p-3 space-y-3">
      {/* Header */}
      <div className="space-y-0.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 min-w-0">
            <Zap className="w-3.5 h-3.5 text-[var(--accent)] shrink-0" />
            <h2 className="text-[11px] font-extrabold uppercase tracking-wider text-[var(--text-secondary)] whitespace-nowrap">
              {t.skillBuildTitle}
            </h2>
          </div>
          {sourceLabel && (
            <span
              dir="ltr"
              className="px-1.5 py-0.5 rounded bg-[var(--bg-inset)] border border-[var(--border-subtle)] text-[9.5px] font-semibold text-[var(--text-secondary)] shrink-0"
            >
              {sourceLabel}
            </span>
          )}
        </div>
        <p className="text-[10px] text-[var(--text-muted)]">{t.matrixHint}</p>
      </div>

      {/* Large Interactive Ability Cards */}
      {abilities.length > 0 && (
        <div className="space-y-2">
          <div dir="ltr" className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
            {abilities.map((ab) => (
              <AbilityCardButton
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
            <div className="rounded-lg bg-[var(--bg-inset)] border border-[var(--accent-border)] p-2.5 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0" dir="ltr">
                  <img
                    src={selectedAbility.iconUrl}
                    alt={selectedAbility.name}
                    className="w-8 h-8 rounded-md object-cover border border-white/15 shrink-0"
                  />
                  <span
                    className={`w-5 h-5 rounded text-[11px] font-extrabold border flex items-center justify-center shrink-0 ${SLOT_THEME[selectedAbility.key].badge}`}
                  >
                    {selectedAbility.key}
                  </span>
                  <span className="text-xs font-bold text-[var(--text-primary)] truncate">
                    {selectedAbility.name}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedAbilityKey(null)}
                  aria-label={t.closeAbilityTip}
                  className="p-1 rounded-md text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] shrink-0"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>

              {selectedAbilityTip ? (
                <div className="pt-1.5 border-t border-[var(--border-subtle)] space-y-1">
                  <p className="text-xs text-[var(--text-primary)] leading-relaxed">
                    {selectedAbilityTip}
                  </p>
                  {authorLabel && (
                    <span className="inline-block text-[10px] font-semibold text-[var(--accent-text)]">
                      {t.guideNoteBy(authorLabel)}
                    </span>
                  )}
                </div>
              ) : (
                <p className="pt-1.5 border-t border-[var(--border-subtle)] text-[11px] text-[var(--text-secondary)]">
                  {t.noAbilityTipForBuild}
                </p>
              )}
            </div>
          )}
        </div>
      )}

      {/* Classic Dota 2 Horizontal Skill Matrix (Rows = Q/W/E/R/T × Columns = Lv 1..18) */}
      <div
        dir="ltr"
        className="rounded-lg bg-[var(--bg-inset)] border border-[var(--border-subtle)] overflow-x-auto no-scrollbar"
      >
        <div className="inline-flex flex-col min-w-full p-1.5 gap-1">
          {/* Level Column Header Row */}
          <div className="flex items-center gap-1">
            <div className="sticky left-0 z-10 w-9 shrink-0 bg-[var(--bg-inset)] text-[9px] font-black uppercase tracking-wider text-[var(--text-muted)] text-center">
              LV
            </div>
            <div className="flex items-center gap-[3px]">
              {LEVELS.map((lvl) => {
                const isUltMilestone = lvl === 6 || lvl === 12 || lvl === 18;
                const isTalentMilestone = lvl === 10 || lvl === 15;
                const isSelected = selectedLevel === lvl;
                return (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() =>
                      setSelectedLevel((prev) => (prev === lvl ? null : lvl))
                    }
                    className={`w-[24px] h-5 rounded text-[9.5px] font-extrabold tabular-nums flex items-center justify-center shrink-0 transition-colors ${
                      isSelected
                        ? 'bg-[var(--accent)] text-[var(--accent-on)]'
                        : isUltMilestone
                          ? 'text-[var(--accent-text)] bg-[var(--accent-soft)]'
                          : isTalentMilestone
                            ? 'text-[#7E22CE] dark:text-[#D8B4FE] bg-[#9333EA]/12'
                            : 'text-[var(--text-muted)]'
                    }`}
                  >
                    {lvl}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Ability Matrix Rows */}
          {matrixRows.map((slot) => {
            const ability = abilityByKey.get(slot);
            const style = SLOT_THEME[slot];
            const isAbilityKey =
              slot === 'Q' || slot === 'W' || slot === 'E' || slot === 'R';
            return (
              <div key={slot} className="flex items-center gap-1">
                <div className="sticky left-0 z-10 w-9 shrink-0 bg-[var(--bg-inset)] flex items-center justify-center pe-1">
                  <MatrixRowIcon
                    slot={slot}
                    ability={ability}
                    hasTip={Boolean(isAbilityKey && abilityTips?.[slot])}
                    isSelected={selectedAbilityKey === slot}
                    onClick={
                      isAbilityKey ? () => handleSelectAbility(slot) : undefined
                    }
                  />
                </div>

                <div className="flex items-center gap-[3px]">
                  {LEVELS.map((lvl) => {
                    const step = stepByLevel.get(lvl);
                    const isPicked = step?.slot === slot;
                    const isColSelected = selectedLevel === lvl;

                    if (isPicked) {
                      return (
                        <button
                          key={lvl}
                          type="button"
                          onClick={() =>
                            setSelectedLevel((prev) => (prev === lvl ? null : lvl))
                          }
                          title={`Level ${lvl}: ${step.abilityName} (${slot})`}
                          className={`w-[24px] h-[30px] rounded-[5px] border text-[10.5px] font-black tabular-nums flex items-center justify-center shrink-0 transition-transform active:scale-90 shadow-xs ${
                            style.pip
                          } ${isColSelected ? style.pipSelected : ''}`}
                        >
                          {lvl}
                        </button>
                      );
                    }

                    return (
                      <div
                        key={lvl}
                        className={`w-[24px] h-[30px] rounded-[5px] flex items-center justify-center shrink-0 ${
                          isColSelected
                            ? 'bg-[var(--accent-soft)]'
                            : 'bg-[var(--bg-card)]/65'
                        }`}
                      >
                        <span className="w-1 h-1 rounded-full bg-[var(--border-strong)] opacity-60" />
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Selected Level Inspection Bar */}
      {selectedStep && (
        <div className="rounded-lg bg-[var(--bg-inset)] border border-[var(--accent-border)] px-3 py-2 flex items-center justify-between text-xs">
          <span className="text-[var(--text-secondary)] tabular-nums font-bold">
            {t.levelLabel(selectedStep.level)}
          </span>
          <span className="font-bold text-[var(--text-primary)]">
            {formatStepAbilityName(selectedStep)}{' '}
            <span className="text-[var(--accent-text)]">({selectedStep.slot})</span>
          </span>
        </div>
      )}
    </section>
  );
});
