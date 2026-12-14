import { memo, useState } from 'react';
import { StickyNote } from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';
import type { HeroBuild } from '../types/builds';
import { formatPct } from '../utils/format';
import { AttributeIcon } from './AttributeIcon';

interface HeroCardProps {
  hero: HeroBuild;
  hasNote: boolean;
  onSelect: (hero: HeroBuild) => void;
}

export const HeroCard = memo(function HeroCard({
  hero,
  hasNote,
  onSelect,
}: HeroCardProps) {
  const { t } = useI18n();
  const [imgError, setImgError] = useState(false);
  const defaultBuild = hero.positions[hero.defaultPosition];
  const posMeta = t.positions[hero.defaultPosition];
  const initials = hero.name
    .split(/[\s-]+/)
    .map((w) => w[0])
    .join('')
    .slice(0, 3)
    .toUpperCase();

  return (
    <button
      type="button"
      onClick={() => onSelect(hero)}
      className="hero-card-perf group text-start rounded-xl bg-[#111318] border border-white/[0.07] hover:border-[#E5B552]/50 overflow-hidden active:scale-[0.97] transition-transform flex flex-col focus:outline-none focus:ring-2 focus:ring-[#E5B552]/60"
    >
      <div className="relative aspect-[16/10] w-full bg-[#0A0C10] overflow-hidden">
        {!imgError ? (
          <img
            src={hero.iconUrl}
            alt={hero.name}
            loading="lazy"
            decoding="async"
            onError={() => setImgError(true)}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-[#181B22] to-[#080A0F] text-xs font-bold tracking-wider text-[#98A2B3]">
            {initials}
          </div>
        )}

        <div className="absolute inset-0 bg-gradient-to-t from-[#050608]/85 via-transparent to-black/25 pointer-events-none" />

        <div className="absolute top-1 left-1 p-0.5 rounded-full bg-[#050608]/85 border border-white/10">
          <AttributeIcon attr={hero.primaryAttr} className="w-3 h-3" />
        </div>

        <div className="absolute top-1 right-1 flex items-center gap-1">
          {hasNote && (
            <span
              title={t.hasPersonalNotes}
              className="w-4 h-4 rounded bg-[#050608]/85 border border-[#E5B552]/50 flex items-center justify-center text-[#E5B552]"
            >
              <StickyNote className="w-2.5 h-2.5" />
            </span>
          )}
          <span
            dir="ltr"
            className="px-1.5 py-0.5 rounded bg-[#050608]/85 border border-white/10 text-[10px] font-bold text-[#F4F6FA] tabular-nums"
          >
            {posMeta.tag}
          </span>
        </div>
      </div>

      <div className="px-2 py-1.5 flex-1 flex flex-col justify-between gap-0.5">
        <span
          dir="ltr"
          className="text-[12px] font-semibold text-[#F4F6FA] truncate leading-tight text-start"
        >
          {hero.name}
        </span>
        {defaultBuild ? (
          <div className="flex items-center justify-between gap-1 text-[10px] tabular-nums">
            <span className="text-[#98A2B3] truncate">{posMeta.label}</span>
            <span
              dir="ltr"
              className={`font-semibold shrink-0 ${
                defaultBuild.winRate >= 50 ? 'text-[#3FD67F]' : 'text-[#E05246]'
              }`}
            >
              {formatPct(defaultBuild.winRate)}
            </span>
          </div>
        ) : (
          <span className="text-[10px] text-[#6B7485]">{t.noStats}</span>
        )}
      </div>
    </button>
  );
});
