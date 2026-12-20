import { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ShoppingBag,
  Sparkles,
  Swords,
  Zap,
} from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';
import type { BuildPath, HeroBuild, PositionId, RankBracketKey } from '../types/builds';
import { formatCompactCount, formatPct } from '../utils/format';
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

type HeroSectionTab = 'items' | 'skills' | 'neutrals' | 'matchups';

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
  const [activeSection, setActiveSection] = useState<HeroSectionTab>('items');
  const [portraitFailed, setPortraitFailed] = useState(false);

  useEffect(() => {
    setSelectedPosition(
      initialPosition && hero.positions[initialPosition]
        ? initialPosition
        : hero.defaultPosition,
    );
    setSelectedPathId('');
    setActiveSection('items');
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
  const hasNote = note.trim().length > 0;
  const authorLabel =
    activePath?.source === 'torte'
      ? 'Torte de Lini'
      : activePath?.source === 'immortal'
        ? 'ImmortalFaith'
        : undefined;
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

  const handleSelectSection = (tab: HeroSectionTab) => {
    if (tab === activeSection) return;
    setActiveSection(tab);
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  };

  const insufficientDataCard = (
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
  );

  const navTabs: {
    id: HeroSectionTab;
    label: string;
    icon: typeof ShoppingBag;
    badge?: boolean;
  }[] = [
    { id: 'items', label: t.heroTabItems, icon: ShoppingBag },
    { id: 'skills', label: t.heroTabSkills, icon: Zap },
    { id: 'neutrals', label: t.heroTabNeutrals, icon: Sparkles },
    { id: 'matchups', label: t.heroTabMatchups, icon: Swords, badge: hasNote },
  ];

  return (
    <>
      <div className="max-w-4xl mx-auto px-3 pt-2 space-y-2 pb-24">
        <PositionTabs
          hero={hero}
          selectedPosition={selectedPosition}
          onSelectPosition={(pos) => {
            setSelectedPosition(pos);
            setSelectedPathId('');
          }}
        />

        <div className="rounded-xl bg-[#111318] border border-white/[0.08] px-2.5 py-1.5 flex items-center gap-2.5">
          <div className="w-11 aspect-[16/10] rounded-lg overflow-hidden bg-[#0A0C10] border border-white/10 shrink-0">
            {!portraitFailed ? (
              <img
                src={hero.iconUrl}
                alt={hero.name}
                decoding="async"
                onError={() => setPortraitFailed(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-[9px] font-bold text-[#98A2B3]">
                {hero.shortName.slice(0, 3).toUpperCase()}
              </div>
            )}
          </div>

          {activeBuild ? (
            <div className="flex-1 min-w-0 flex items-center justify-between gap-2 tabular-nums">
              <div className="flex items-center gap-2 min-w-0 flex-wrap">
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
                <div className="flex items-baseline gap-1 shrink-0">
                  <span
                    dir="ltr"
                    className={`text-sm font-extrabold leading-none ${
                      activeBuild.winRate >= 50 ? 'text-[#3FD67F]' : 'text-[#E05246]'
                    }`}
                  >
                    {formatPct(activeBuild.winRate)}
                  </span>
                  <span className="text-[10px] text-[#98A2B3]">{t.wrShort}</span>
                </div>
                <div className="flex items-baseline gap-1 shrink-0">
                  <span dir="ltr" className="text-xs font-bold text-[#F4F6FA] leading-none">
                    {formatPct(activeBuild.pickRate)}
                  </span>
                  <span className="text-[10px] text-[#98A2B3]">{t.roleShareShort}</span>
                </div>
              </div>
              <span className="text-[10px] text-[#98A2B3] shrink-0">
                <span dir="ltr">{formatCompactCount(activeBuild.matchCount)}</span>{' '}
                {t.gamesShort}
              </span>
            </div>
          ) : (
            <p className="text-[11px] text-[#98A2B3] truncate">
              {t.notCommonlyPlayed(posMeta.shortLabel, posMeta.label)}
            </p>
          )}
        </div>

        {activeBuild && !activeBuild.sufficientData && activeSection !== 'matchups' && (
          <div className="rounded-xl bg-[#F59E0B]/10 border border-[#F59E0B]/30 px-2.5 py-1.5 flex items-center gap-2 text-[11px] text-[#FCD34D]">
            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
            <span>{t.lowVolumeWarning(posMeta.shortLabel)}</span>
          </div>
        )}

        {activeBuild &&
          displayedItems &&
          (activeSection === 'items' || activeSection === 'skills') && (
            <BuildPathSelector
              paths={availablePaths}
              roleMatchCount={activeBuild.matchCount}
              selectedPathId={activePath?.id ?? ''}
              onSelectPath={setSelectedPathId}
            />
          )}

        {activeSection === 'items' &&
          (activeBuild && displayedItems ? (
            <ItemProgression
              items={displayedItems}
              preserveOrder={Boolean(activePath?.preserveOrder)}
              authorLabel={authorLabel}
            />
          ) : (
            insufficientDataCard
          ))}

        {activeSection === 'skills' &&
          (activeBuild && displayedItems ? (
            <div className="space-y-2.5">
              <SkillBuildStrip
                abilities={hero.abilities}
                skillOrder={displayedSkills}
                sourceLabel={skillSourceLabel}
                abilityTips={activePath?.abilityTips}
                authorLabel={authorLabel}
              />
              <TalentTree talents={displayedTalents} sourceLabel={talentSourceLabel} />
            </div>
          ) : (
            insufficientDataCard
          ))}

        {activeSection === 'neutrals' &&
          (activeBuild ? (
            activeBuild.neutralItems && activeBuild.neutralItems.length > 0 ? (
              <NeutralItemsCard neutralItems={activeBuild.neutralItems} />
            ) : (
              <div className="rounded-2xl bg-[#111318] border border-white/[0.08] px-4 py-8 text-center">
                <p className="text-xs text-[#98A2B3]">{t.noNeutralsForRole}</p>
              </div>
            )
          ) : (
            insufficientDataCard
          ))}

        {activeSection === 'matchups' && (
          <div className="space-y-2.5">
            {hero.counters ? (
              <HeroCountersCard
                heroName={hero.name}
                counters={hero.counters}
                onSelectHeroSlug={onSelectHeroSlug}
              />
            ) : (
              <div className="rounded-2xl bg-[#111318] border border-white/[0.08] px-4 py-6 text-center">
                <p className="text-xs text-[#98A2B3]">{t.noCountersForHero}</p>
              </div>
            )}

            <HeroNotesCard
              heroName={hero.name}
              note={note}
              onChangeNote={onChangeNote}
            />
          </div>
        )}
      </div>

      <nav
        aria-label={t.heroSectionsAria}
        className="fixed bottom-0 inset-x-0 z-30 bg-[#090B0F]/95 backdrop-blur-md border-t border-white/[0.1] pb-[var(--safe-area-inset-bottom,env(safe-area-inset-bottom,0px))]"
      >
        <div
          role="tablist"
          aria-label={t.heroSectionsAria}
          className="max-w-4xl mx-auto px-2 py-1.5 grid grid-cols-4 gap-1"
        >
          {navTabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeSection === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => handleSelectSection(tab.id)}
                className={`min-h-[46px] px-1 py-1 rounded-xl border flex flex-col items-center justify-center gap-1 transition-transform active:scale-95 ${
                  isActive
                    ? 'bg-[#E5B552]/16 border-[#E5B552]/50 text-[#F6D588] shadow-sm'
                    : 'bg-transparent border-transparent text-[#98A2B3] hover:text-[#F4F6FA] active:bg-white/[0.04]'
                }`}
              >
                <span className="relative inline-flex items-center justify-center">
                  <Icon className="w-4 h-4" />
                  {tab.badge && (
                    <span
                      aria-hidden="true"
                      className="absolute -top-0.5 -end-1.5 w-1.5 h-1.5 rounded-full bg-[#E5B552]"
                    />
                  )}
                </span>
                <span className="text-[10.5px] font-bold leading-none whitespace-nowrap">
                  {tab.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
}
