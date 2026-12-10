import { useState } from 'react';
import { Zap } from 'lucide-react';
import type { AbilityMeta, SkillLevelStep, SkillSlotKey } from '../types/builds';

interface SkillBuildStripProps {
  abilities: AbilityMeta[];
  skillOrder: SkillLevelStep[];
}

const SLOT_STYLES: Record<
  SkillSlotKey,
  { badge: string; cell: string; activeRing: string }
> = {
  Q: {
    badge: 'bg-[#38BDF8]/20 text-[#38BDF8] border-[#38BDF8]/40',
    cell: 'bg-[#38BDF8]/12 border-[#38BDF8]/30 text-[#7DD3FC]',
    activeRing: 'ring-[#38BDF8]',
  },
  W: {
    badge: 'bg-[#34D399]/20 text-[#34D399] border-[#34D399]/40',
    cell: 'bg-[#34D399]/12 border-[#34D399]/30 text-[#6EE7B7]',
    activeRing: 'ring-[#34D399]',
  },
  E: {
    badge: 'bg-[#FBBF24]/20 text-[#FBBF24] border-[#FBBF24]/40',
    cell: 'bg-[#FBBF24]/12 border-[#FBBF24]/30 text-[#FCD34D]',
    activeRing: 'ring-[#FBBF24]',
  },
  R: {
    badge: 'bg-[#F43F5E]/25 text-[#FDA4AF] border-[#E5B552]/70',
    cell: 'bg-[#F43F5E]/20 border-[#E5B552]/70 text-[#FFE4E6]',
    activeRing: 'ring-[#E5B552]',
  },
  T: {
    badge: 'bg-[#C084FC]/20 text-[#D8B4FE] border-[#C084FC]/45',
    cell: 'bg-[#C084FC]/18 border-[#C084FC]/45 text-[#E9D5FF]',
    activeRing: 'ring-[#C084FC]',
  },
  '+': {
    badge: 'bg-white/10 text-[#CBD5E1] border-white/20',
    cell: 'bg-[#181B22] border-white/15 text-[#CBD5E1]',
    activeRing: 'ring-white/40',
  },
};

function AbilityLegendItem({ ability }: { ability: AbilityMeta }) {
  const [imgFailed, setImgFailed] = useState(false);
  const style = SLOT_STYLES[ability.key];

  return (
    <div className="flex items-center gap-2 min-w-0 rounded-xl bg-[#0B0D11] border border-white/[0.06] px-2 py-1.5">
      <div className="relative w-7 h-7 rounded-md overflow-hidden bg-[#181B22] border border-white/10 shrink-0">
        {!imgFailed ? (
          <img
            src={ability.iconUrl}
            alt={ability.name}
            loading="lazy"
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-[10px] font-bold text-[#98A2B3]">
            {ability.key}
          </div>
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
    </div>
  );
}

export function SkillBuildStrip({ abilities, skillOrder }: SkillBuildStripProps) {
  const [selectedLevel, setSelectedLevel] = useState<number | null>(null);
  const selectedStep = skillOrder.find((s) => s.level === selectedLevel) ?? null;

  return (
    <section className="rounded-2xl bg-[#111318] border border-white/[0.08] p-3 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <Zap className="w-3.5 h-3.5 text-[#E5B552]" />
          <h2 className="text-xs font-bold uppercase tracking-wider text-[#D0D5DD]">
            Skill Build (Lv 1–18)
          </h2>
        </div>
        <span className="text-[10px] text-[#98A2B3]">
          T = Talent · + = Stats
        </span>
      </div>

      {abilities.length > 0 && (
        <div className="grid grid-cols-2 gap-1.5">
          {abilities.map((ab) => (
            <AbilityLegendItem key={ab.id} ability={ab} />
          ))}
        </div>
      )}

      <div className="grid grid-cols-6 gap-1.5">
        {skillOrder.slice(0, 18).map((step) => {
          const style = SLOT_STYLES[step.slot];
          const isActive = selectedLevel === step.level;

          return (
            <button
              key={step.level}
              type="button"
              onClick={() =>
                setSelectedLevel((prev) => (prev === step.level ? null : step.level))
              }
              title={`Level ${step.level}: ${step.abilityName} (${step.slot})`}
              className={`h-12 rounded-xl border flex flex-col items-center justify-center transition active:scale-95 ${
                style.cell
              } ${isActive ? `ring-2 ${style.activeRing}` : ''}`}
            >
              <span className="text-[9px] font-semibold opacity-70 tabular-nums leading-none">
                {step.level}
              </span>
              <span className="text-sm font-extrabold leading-tight mt-0.5">
                {step.slot}
              </span>
            </button>
          );
        })}
      </div>

      {selectedStep && (
        <div className="rounded-xl bg-[#0B0D11] border border-white/[0.08] px-3 py-2 flex items-center justify-between text-xs">
          <span className="text-[#98A2B3] tabular-nums">
            Level <strong className="text-[#F4F6FA]">{selectedStep.level}</strong>
          </span>
          <span className="font-semibold text-[#F4F6FA]">
            {selectedStep.abilityName}{' '}
            <span className="text-[#E5B552]">({selectedStep.slot})</span>
          </span>
        </div>
      )}
    </section>
  );
}
