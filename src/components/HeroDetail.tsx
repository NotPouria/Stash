import { useEffect, useMemo, useState } from 'react';
import { AlertCircle } from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';
import type { BuildPath, HeroBuild, PositionId, RankBracketKey } from '../types/builds';
import { formatPct } from '../utils/format';
import {
  findHeroRoleTier,
  TIER_META,
  type RoleTierList,
} from '../utils/tierList';
import { BuildPathSelector } from './BuildPathSelector';
import { HeroCountersCard } from './HeroCountersCard';
import { HeroNotesCard } from './HeroNotesCard';
import { ItemProgression } from './ItemProgression';
import { NeutralItemsCard } from './NeutralItemsCard';
import { PositionTabs } from './PositionTabs';
import { SkillBuildStrip } from './SkillBuildStrip';
import { TalentTree } from './TalentTree';

interface HeroDetailProps {
  hero: HeroBuild;
  initialPosition?: PositionId | null;
  roleTierLists?: Record<PositionId, RoleTierList> | null;
  tierBracket?: RankBracketKey;
  note: string;
  onChangeNote: (text: string) => void;
  onSelectHeroSlug?: (shortName: string) => void;
}

export function HeroDetail({
  hero,
  initialPosition,
  roleTierLists,
  tierBracket = 'mid',
  note,
  onChangeNote,
  onSelectHeroSlug,
}: HeroDetailProps) {
  const { t } = useI18n();

  const resolveStartPosition = (): PositionId =>
    initialPosition && hero.positions[initialPosition]
      ? initialPosition
      : hero.defaultPosition;

  const [selectedPosition, setSelectedPosition] = useState<PositionId>(
    resolveStartPosition,
  );
  const [selectedPathId, setSelectedPathId] = useState<string>('');
  const [portraitFailed, setPortraitFailed] = useState(false);

  useEffect(() => {
    setSelectedPosition(
      initialPosition && hero.positions[initialPosition]
        ? initialPosition
        : hero.defaultPosition,
    );
    setSelectedPathId('');
    setPortraitFailed(false);
  }, [hero.id, hero.defaultPosition, initialPosition, hero.positions]);

  const activeBuild = hero.positions[selectedPosition];
  const posMeta = t.positions[selectedPosition];
  const defaultMeta = t.positions[hero.defaultPosition];
  const roleTier = useMemo(
    () => findHeroRoleTier(roleTierLists ?? null, hero.id, selectedPosition),
    [roleTierLists, hero.id, selectedPosition],
  );

  const availablePaths = useMemo<BuildPath[]>(() => {
    if (!activeBuild) return [];
    if (Array.isArray(activeBuild.buildPaths) && activeBuild.buildPaths.length > 0) {
      return activeBuild.buildPaths;
    }
    return [
      {
        id: 'standard',
        name: 'Meta Build',
        tag: 'Popular',
        summary: '',
        winRate: activeBuild.winRate,
        items: activeBuild.items,
        skillOrder: activeBuild.skillOrder,
        talents: activeBuild.talents,
      },
    ];
  }, [activeBuild]);

  useEffect(() => {
    if (availablePaths.length > 0 && !availablePaths.some((p) => p.id === selectedPathId)) {
      setSelectedPathId(availablePaths[0].id);
    }
  }, [availablePaths, selectedPathId]);

  const activePath =
    availablePaths.find((p) => p.id === selectedPathId) ?? availablePaths[0] ?? null;

  const displayedItems = activePath?.items ?? activeBuild?.items;
  const displayedSkills = activePath?.skillOrder ?? activeBuild?.skillOrder ?? [];
  const displayedTalents = activePath?.talents ?? activeBuild?.talents ?? [];
  const skillSourceLabel = activePath?.skillOrder
    ? activePath.source === 'torte'
      ? 'Torte de Lini'
      : activePath.source === 'immortal'
        ? activePath.name
        : 'STRATZ'
    : 'STRATZ';
  const talentSourceLabel = activePath?.talents
    ? activePath.source === 'torte'
      ? 'Torte de Lini'
      : activePath.source === 'immortal'
        ? activePath.name
        : 'STRATZ'
    : 'STRATZ';

  return (
    <div className="max-w-4xl mx-auto px-3 py-3 space-y-3 pb-10">
      <PositionTabs
        hero={hero}
        selectedPosition={selectedPosition}
        onSelectPosition={(pos) => {
          setSelectedPosition(pos);
          setSelectedPathId('');
        }}
      />

      <div className="rounded-2xl bg-[#111318] border border-white/[0.08] p-3 flex items-center gap-3">
        <div className="w-20 aspect-[16/10] rounded-xl overflow-hidden bg-[#0A0C10] border border-white/10 shrink-0">
          {!portraitFailed ? (
            <img
              src={hero.iconUrl}
              alt={hero.name}
              decoding="async"
              onError={() => setPortraitFailed(true)}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-xs font-bold text-[#98A2B3]">
              {hero.shortName.slice(0, 3).toUpperCase()}
            </div>
          )}
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 min-w-0">
              <span className="text-xs font-bold uppercase tracking-wider text-[#E5B552] truncate">
                {posMeta.shortLabel} · {posMeta.label}
              </span>
              {roleTier && (
                <span
                  dir="ltr"
                  title={t.tierBadgeTitle(
                    roleTier.tier,
                    roleTier.rank,
                    t.bracketFullLabels[tierBracket],
                  )}
                  className={`px-1.5 py-0.5 rounded text-[10px] font-black leading-none border shrink-0 ${TIER_META[roleTier.tier].badgeClass}`}
                >
                  {roleTier.tier} · #{roleTier.rank}
                </span>
              )}
            </div>
            {activeBuild && (
              <span className="text-[11px] text-[#98A2B3] tabular-nums shrink-0">
                {activeBuild.matchCount.toLocaleString('en-US')} {t.gamesLabel}
              </span>
            )}
          </div>

          {activeBuild ? (
            <div className="mt-1.5 flex items-baseline gap-4 tabular-nums">
              <div className="flex items-baseline gap-1">
                <span
                  dir="ltr"
                  className={`text-xl font-extrabold leading-none ${
                    activeBuild.winRate >= 50 ? 'text-[#3FD67F]' : 'text-[#E05246]'
                  }`}
                >
                  {formatPct(activeBuild.winRate)}
                </span>
                <span className="text-[11px] text-[#98A2B3]">{t.winRateLabel}</span>
              </div>
              <div className="flex items-baseline gap-1">
                <span dir="ltr" className="text-base font-bold text-[#F4F6FA] leading-none">
                  {formatPct(activeBuild.pickRate)}
                </span>
                <span className="text-[11px] text-[#98A2B3]">{t.roleShareLabel}</span>
              </div>
            </div>
          ) : (
            <p className="text-xs text-[#98A2B3] mt-1">
              {t.notCommonlyPlayed(posMeta.shortLabel, posMeta.label)}
            </p>
          )}
        </div>
      </div>

      {activeBuild && displayedItems ? (
        <>
          {!activeBuild.sufficientData && (
            <div className="rounded-xl bg-[#F59E0B]/10 border border-[#F59E0B]/30 px-3 py-2 flex items-center gap-2 text-xs text-[#FCD34D]">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{t.lowVolumeWarning(posMeta.shortLabel)}</span>
            </div>
          )}

          <BuildPathSelector
            paths={availablePaths}
            roleMatchCount={activeBuild.matchCount}
            selectedPathId={activePath?.id ?? ''}
            onSelectPath={setSelectedPathId}
          />

          <ItemProgression
            items={displayedItems}
            preserveOrder={Boolean(activePath?.preserveOrder)}
            authorLabel={
              activePath?.source === 'torte'
                ? 'Torte de Lini'
                : activePath?.source === 'immortal'
                  ? 'ImmortalFaith'
                  : undefined
            }
          />
          {activeBuild.neutralItems && activeBuild.neutralItems.length > 0 && (
            <NeutralItemsCard neutralItems={activeBuild.neutralItems} />
          )}
          <SkillBuildStrip
            abilities={hero.abilities}
            skillOrder={displayedSkills}
            sourceLabel={skillSourceLabel}
            abilityTips={activePath?.abilityTips}
            authorLabel={
              activePath?.source === 'torte'
                ? 'Torte de Lini'
                : activePath?.source === 'immortal'
                  ? 'ImmortalFaith'
                  : undefined
            }
          />
          <TalentTree talents={displayedTalents} sourceLabel={talentSourceLabel} />
        </>
      ) : (
        <div className="rounded-2xl bg-[#111318] border border-white/[0.08] px-4 py-8 text-center space-y-3">
          <AlertCircle className="w-6 h-6 text-[#6B7485] mx-auto" />
          <div className="space-y-1">
            <p className="text-sm font-semibold text-[#F4F6FA]">
              {t.insufficientDataTitle(posMeta.shortLabel, posMeta.label)}
            </p>
            <p className="text-xs text-[#98A2B3]">
              {t.primarilyPlayedAs(hero.name, defaultMeta.shortLabel, defaultMeta.label)}
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setSelectedPosition(hero.defaultPosition);
              setSelectedPathId('');
            }}
            className="px-4 py-2 rounded-xl bg-[#E5B552]/18 border border-[#E5B552]/50 text-xs font-bold text-[#F6D588] active:scale-95 transition-transform"
          >
            {t.switchToRole(defaultMeta.shortLabel, defaultMeta.label)}
          </button>
        </div>
      )}

      {hero.counters && (
        <HeroCountersCard
          heroName={hero.name}
          counters={hero.counters}
          onSelectHeroSlug={onSelectHeroSlug}
        />
      )}

      <HeroNotesCard
        heroName={hero.name}
        note={note}
        onChangeNote={onChangeNote}
      />
    </div>
  );
}
