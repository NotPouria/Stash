import { memo, useState } from 'react';
import { ChevronLeft, ChevronRight, StickyNote } from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';
import type { HeroBuild, PositionId, PrimaryAttribute } from '../types/builds';
import { formatPct } from '../utils/format';

const ATTR_BAR_COLOR: Record<PrimaryAttribute, string> = {
  str: '#EF4444',
  agi: '#22C55E',
  int: '#38BDF8',
  all: '#F59E0B',
};

const POSITIONS: PositionId[] = [1, 2, 3, 4, 5];

interface HeroCardProps {
  hero: HeroBuild;
  hasNote: boolean;
  onSelect: (hero: HeroBuild) => void;
}

/**
 * Editorial Esports Roster Row (default Heroes view):
 * Sharp proportional portrait, attribute edge bar, played roles, and live win-rate bar.
 */
export const HeroRosterRow = memo(function HeroRosterRow({
  hero,
  hasNote,
  onSelect,
}: HeroCardProps) {
  const { isFa, t } = useI18n();
  const [imgError, setImgError] = useState(false);
  const defaultBuild = hero.positions[hero.defaultPosition];
  const posMeta = t.positions[hero.defaultPosition];

  const secondaryRoles = POSITIONS.filter(
    (p) =>
      p !== hero.defaultPosition &&
      hero.positions[p]?.sufficientData &&
      (hero.positions[p]?.pickRate ?? 0) >= 12,
  ).slice(0, 2);

  const wr = defaultBuild?.winRate ?? 50;
  const wrFill = Math.min(100, Math.max(10, ((wr - 44) / 14) * 100));

  return (
    <button
      type="button"
      onClick={() => onSelect(hero)}
      className="hero-card-perf group w-full px-2.5 py-2 flex items-center gap-2.5 text-start hover:bg-[var(--bg-elevated)] active:bg-[var(--bg-elevated)] transition-colors focus:outline-none focus-visible:bg-[var(--bg-elevated)]"
    >
      {/* Primary Attribute Micro-Indicator Bar */}
      <span
        aria-hidden="true"
        className="w-[3px] h-7 rounded-full shrink-0 opacity-85"
        style={{ backgroundColor: ATTR_BAR_COLOR[hero.primaryAttr] }}
      />

      {/* Crisp Proportional Hero Portrait (48×30px — never stretched) */}
      <div className="relative w-12 h-[30px] rounded-md overflow-hidden bg-black/50 border border-[var(--border-subtle)] shrink-0">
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
          <div className="w-full h-full flex items-center justify-center text-[9px] font-bold text-[var(--text-secondary)]">
            {hero.shortName.slice(0, 3).toUpperCase()}
          </div>
        )}
      </div>

      {/* Hero Name & Viable Role Pills */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-1.5 min-w-0">
          <span
            dir="ltr"
            className="text-[13.5px] font-bold text-[var(--text-primary)] truncate leading-tight"
          >
            {hero.name}
          </span>
          {hasNote && (
            <StickyNote
              aria-label={t.hasPersonalNotes}
              className="w-3 h-3 text-[var(--gold)] shrink-0"
            />
          )}
        </div>
        <div className="mt-0.5 flex items-center gap-1 text-[10.5px] text-[var(--text-secondary)] leading-none">
          <span className="font-semibold text-[var(--text-secondary)]">
            <span dir="ltr" className="font-extrabold text-[var(--text-primary)] opacity-85">
              {posMeta.tag}
            </span>{' '}
            {posMeta.label}
          </span>
          {secondaryRoles.length > 0 && (
            <span dir="ltr" className="text-[9.5px] text-[var(--text-muted)] font-semibold">
              · {secondaryRoles.map((r) => t.positions[r].tag).join(' ')}
            </span>
          )}
        </div>
      </div>

      {/* Right Telemetry: Win Rate + Proportional Bar */}
      {defaultBuild ? (
        <div className="flex items-center gap-2 shrink-0 tabular-nums">
          <div className="text-end">
            <div
              dir="ltr"
              className={`text-[12.5px] font-extrabold leading-none ${
                wr >= 51
                  ? 'text-[var(--win)]'
                  : wr < 48.5
                    ? 'text-[var(--loss)]'
                    : 'text-[var(--text-primary)]'
              }`}
            >
              {formatPct(wr)}
            </div>
            <div className="mt-1 w-12 h-[3px] rounded-full bg-[var(--bg-inset)] overflow-hidden ms-auto">
              <div
                className="h-full rounded-full"
                style={{
                  width: `${wrFill}%`,
                  backgroundColor:
                    wr >= 51
                      ? 'var(--win)'
                      : wr < 48.5
                        ? 'var(--loss)'
                        : 'var(--accent)',
                }}
              />
            </div>
          </div>
          {isFa ? (
            <ChevronLeft className="w-3.5 h-3.5 text-[var(--text-muted)] opacity-60 group-hover:opacity-100 shrink-0" />
          ) : (
            <ChevronRight className="w-3.5 h-3.5 text-[var(--text-muted)] opacity-60 group-hover:opacity-100 shrink-0" />
          )}
        </div>
      ) : (
        <span className="text-[10px] text-[var(--text-muted)] shrink-0">
          {t.noStats}
        </span>
      )}
    </button>
  );
});

/**
 * Compact 4-Column Precision Tile (optional grid toggle — crisp, small, never bloated)
 */
export const HeroCard = memo(function HeroCard({
  hero,
  hasNote,
  onSelect,
}: HeroCardProps) {
  const { t } = useI18n();
  const [imgError, setImgError] = useState(false);
  const defaultBuild = hero.positions[hero.defaultPosition];
  const posMeta = t.positions[hero.defaultPosition];

  return (
    <button
      type="button"
      onClick={() => onSelect(hero)}
      className="hero-card-perf group text-start rounded-lg bg-[var(--bg-card)] border border-[var(--border-subtle)] hover:border-[var(--accent-border)] overflow-hidden active:scale-95 transition-transform flex flex-col focus:outline-none focus:ring-1 focus:ring-[var(--accent-border)]"
    >
      <div className="relative aspect-[16/10] w-full bg-black/60 overflow-hidden">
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
          <div className="w-full h-full flex items-center justify-center text-[10px] font-bold text-[var(--text-secondary)]">
            {hero.shortName.slice(0, 3).toUpperCase()}
          </div>
        )}
        <span
          aria-hidden="true"
          className="absolute inset-y-0 left-0 w-[2.5px]"
          style={{ backgroundColor: ATTR_BAR_COLOR[hero.primaryAttr] }}
        />
        <span
          dir="ltr"
          className="absolute bottom-0.5 right-0.5 px-1 py-0.5 rounded bg-black/80 text-[8.5px] font-extrabold text-white leading-none tabular-nums"
        >
          {posMeta.tag}
        </span>
        {hasNote && (
          <span
            title={t.hasPersonalNotes}
            className="absolute top-0.5 right-0.5 w-3.5 h-3.5 rounded bg-black/80 text-[var(--gold)] flex items-center justify-center"
          >
            <StickyNote className="w-2.5 h-2.5" />
          </span>
        )}
      </div>

      <div className="px-1.5 py-1 flex items-center justify-between gap-1">
        <span
          dir="ltr"
          className="text-[10.5px] font-bold text-[var(--text-primary)] truncate leading-tight"
        >
          {hero.name}
        </span>
        {defaultBuild && (
          <span
            dir="ltr"
            className={`text-[9.5px] font-extrabold tabular-nums shrink-0 ${
              defaultBuild.winRate >= 50 ? 'text-[var(--win)]' : 'text-[var(--loss)]'
            }`}
          >
            {Math.round(defaultBuild.winRate)}%
          </span>
        )}
      </div>
    </button>
  );
});
