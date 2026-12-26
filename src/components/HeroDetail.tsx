import { memo, useMemo, useState } from 'react';
import {
  AlertCircle,
  BarChart3,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  ShoppingBag,
  Sparkles,
  Swords,
  Zap,
} from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';
import type {
  AbilityMeta,
  BuildPath,
  HeroBuild,
  PositionId,
  RankBracketKey,
  SkillLevelStep,
} from '../types/builds';
import { formatCompactCount, formatPct } from '../utils/format';
import type { OpenDotaPlayerHeroStat } from '../types/matches';
import {
  findHeroRoleTier,
  TIER_META,
  type RoleTierList,
} from '../utils/tierList';
import { HeroCountersCard } from './HeroCountersCard';
import { ItemProgression } from './ItemProgression';
import { NeutralItemsCard } from './NeutralItemsCard';
import { SkillBuildStrip } from './SkillBuildStrip';
import { TalentTree } from './TalentTree';

type HeroSectionTab = 'items' | 'skills' | 'neutrals' | 'matchups';

const POSITIONS: PositionId[] = [1, 2, 3, 4, 5];

const MAX_ORDER_BADGE_COLORS: Record<'Q' | 'W' | 'E' | 'R', string> = {
  Q: 'border-[#0284C7]/55 bg-[#0284C7]/12 text-[#0369A1] dark:text-[#38BDF8]',
  W: 'border-[#059669]/55 bg-[#059669]/12 text-[#047857] dark:text-[#34D399]',
  E: 'border-[#D97706]/55 bg-[#D97706]/12 text-[#B45309] dark:text-[#FBBF24]',
  R: 'border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-text)]',
};

function computeSkillMaxOrder(
  skillOrder: SkillLevelStep[],
  abilities: AbilityMeta[],
): Array<{ key: 'Q' | 'W' | 'E' | 'R'; ability?: AbilityMeta }> {
  const basics: Array<'Q' | 'W' | 'E'> = ['Q', 'W', 'E'];
  const counts: Record<'Q' | 'W' | 'E', number> = { Q: 0, W: 0, E: 0 };
  const maxAt: Record<'Q' | 'W' | 'E', number> = { Q: 99, W: 99, E: 99 };
  const firstAt: Record<'Q' | 'W' | 'E', number> = { Q: 99, W: 99, E: 99 };
  let hasUlt = false;

  for (const step of skillOrder) {
    if (step.slot === 'R') {
      hasUlt = true;
    } else if (step.slot === 'Q' || step.slot === 'W' || step.slot === 'E') {
      counts[step.slot] += 1;
      if (firstAt[step.slot] === 99) firstAt[step.slot] = step.level;
      if (counts[step.slot] === 4 && maxAt[step.slot] === 99) {
        maxAt[step.slot] = step.level;
      }
    }
  }

  const orderedBasics = basics
    .filter((k) => counts[k] > 0)
    .sort((a, b) => {
      if (maxAt[a] !== maxAt[b]) return maxAt[a] - maxAt[b];
      if (counts[b] !== counts[a]) return counts[b] - counts[a];
      return firstAt[a] - firstAt[b];
    });

  const abilityByKey = new Map(abilities.map((a) => [a.key, a]));
  const result: Array<{ key: 'Q' | 'W' | 'E' | 'R'; ability?: AbilityMeta }> =
    orderedBasics.map((key) => ({ key, ability: abilityByKey.get(key) }));

  if (hasUlt || abilityByKey.has('R')) {
    result.push({ key: 'R', ability: abilityByKey.get('R') });
  }
  return result;
}

function resolvePathMatches(path: BuildPath, roleMatchCount: number): number | null {
  if (typeof path.matchCount === 'number' && path.matchCount > 0) {
    return path.matchCount;
  }
  if (typeof path.pickRate === 'number' && path.pickRate > 0 && roleMatchCount > 0) {
    return Math.max(1, Math.round((roleMatchCount * path.pickRate) / 100));
  }
  return null;
}

interface HeroDetailProps {
  hero: HeroBuild;
  initialPosition?: PositionId | null;
  roleTierLists?: Record<PositionId, RoleTierList> | null;
  tierBracket?: RankBracketKey;
  personalHeroStat?: OpenDotaPlayerHeroStat | null;
  onSelectHeroSlug?: (shortName: string) => void;
  onViewMyHeroMatches?: (heroId: number) => void;
}

export const HeroDetail = memo(function HeroDetail({
  hero,
  initialPosition,
  roleTierLists,
  tierBracket = 'mid',
  personalHeroStat = null,
  onSelectHeroSlug,
  onViewMyHeroMatches,
}: HeroDetailProps) {
  const { isFa, t, translateSummary } = useI18n();

  const [selectedPosition, setSelectedPosition] = useState<PositionId>(() =>
    initialPosition && hero.positions[initialPosition]
      ? initialPosition
      : hero.defaultPosition,
  );
  const [selectedPathId, setSelectedPathId] = useState<string>('');
  const [activeSection, setActiveSection] = useState<HeroSectionTab>('items');
  const [portraitFailed, setPortraitFailed] = useState(false);
  const [summaryExpanded, setSummaryExpanded] = useState(false);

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

  const activePath =
    availablePaths.find((p) => p.id === selectedPathId) ?? availablePaths[0] ?? null;

  const displayedItems = activePath?.items ?? activeBuild?.items;
  const displayedSkills = activePath?.skillOrder ?? activeBuild?.skillOrder ?? [];
  const displayedTalents = activePath?.talents ?? activeBuild?.talents ?? [];
  const maxOrder = useMemo(
    () => computeSkillMaxOrder(displayedSkills, hero.abilities),
    [displayedSkills, hero.abilities],
  );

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
    <div className="rounded-lg bg-[var(--bg-card)] border border-[var(--border-subtle)] px-4 py-8 text-center space-y-3">
      <AlertCircle className="w-6 h-6 text-[var(--text-muted)] mx-auto" />
      <div className="space-y-1">
        <p className="text-sm font-semibold text-[var(--text-primary)]">
          {t.insufficientDataTitle(posMeta.shortLabel, posMeta.label)}
        </p>
        <p className="text-xs text-[var(--text-secondary)]">
          {t.primarilyPlayedAs(hero.name, defaultMeta.shortLabel, defaultMeta.label)}
        </p>
      </div>
      <button
        type="button"
        onClick={() => {
          setSelectedPosition(hero.defaultPosition);
          setSelectedPathId('');
        }}
        className="px-4 py-2 rounded-lg bg-[var(--accent-soft)] border border-[var(--accent-border)] text-xs font-bold text-[var(--accent-text)] active:scale-95 transition-transform"
      >
        {t.switchToRole(defaultMeta.shortLabel, defaultMeta.label)}
      </button>
    </div>
  );

  const navTabs: {
    id: HeroSectionTab;
    label: string;
    icon: typeof ShoppingBag;
  }[] = [
    { id: 'items', label: t.heroTabItems, icon: ShoppingBag },
    { id: 'skills', label: t.heroTabSkills, icon: Zap },
    { id: 'neutrals', label: t.heroTabNeutrals, icon: Sparkles },
    { id: 'matchups', label: t.heroTabMatchups, icon: Swords },
  ];

  const showBuildPaths =
    Boolean(activeBuild && displayedItems) &&
    availablePaths.length > 1 &&
    (activeSection === 'items' || activeSection === 'skills');

  return (
    <>
      <div className="max-w-4xl mx-auto px-3 pt-2 space-y-2 pb-22">
        {/* Style 04: Combined Tactical HUD Telemetry Strip */}
        <section className="rounded-lg bg-[var(--bg-card)] border border-[var(--border-subtle)] stash-card-shadow overflow-hidden">
          {/* Row 1: Hero Portrait + Tier + Win Rate + Role Share + Games */}
          <div className="px-2.5 py-1.5 flex items-center gap-2.5">
            <div className="w-11 aspect-[16/10] rounded-md overflow-hidden bg-black/50 border border-[var(--border-strong)] shrink-0">
              {!portraitFailed ? (
                <img
                  src={hero.iconUrl}
                  alt={hero.name}
                  decoding="async"
                  onError={() => setPortraitFailed(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-[9px] font-bold text-[var(--text-secondary)]">
                  {hero.shortName.slice(0, 3).toUpperCase()}
                </div>
              )}
            </div>

            {activeBuild ? (
              <div className="flex-1 min-w-0 flex items-center justify-between gap-2 tabular-nums">
                <div className="flex items-center gap-2 min-w-0 flex-wrap">
                  <span
                    dir="ltr"
                    className="px-1.5 py-0.5 rounded bg-[var(--accent-soft)] border border-[var(--accent-border)] text-[10px] font-black text-[var(--accent-text)] leading-none shrink-0"
                  >
                    {posMeta.tag} · {posMeta.label}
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
                      {roleTier.tier} #{roleTier.rank}
                    </span>
                  )}
                  <div className="flex items-baseline gap-1 shrink-0">
                    <span
                      dir="ltr"
                      className={`text-sm font-black leading-none ${
                        activeBuild.winRate >= 50
                          ? 'text-[var(--win)]'
                          : 'text-[var(--loss)]'
                      }`}
                    >
                      {formatPct(activeBuild.winRate)}
                    </span>
                    <span className="text-[9.5px] font-semibold text-[var(--text-muted)]">
                      {t.wrShort}
                    </span>
                  </div>
                </div>

                <div className="text-end shrink-0 leading-tight space-y-0.5">
                  <div
                    dir="ltr"
                    className="text-[10.5px] font-bold text-[var(--text-primary)]"
                  >
                    {formatCompactCount(activeBuild.matchCount)}{' '}
                    <span className="font-normal text-[var(--text-muted)]">
                      {t.gamesShort}
                    </span>
                  </div>
                  {personalHeroStat && personalHeroStat.games > 0 && (() => {
                    const pWr = (personalHeroStat.win / personalHeroStat.games) * 100;
                    const badgeClasses = `inline-flex items-center gap-0.5 text-[9.5px] font-extrabold tabular-nums ${
                      pWr >= 50 ? 'text-[var(--win)]' : 'text-[var(--loss)]'
                    }`;
                    if (onViewMyHeroMatches) {
                      return (
                        <button
                          type="button"
                          onClick={() => onViewMyHeroMatches(hero.id)}
                          title={t.heroPersonalStatsHint}
                          className={`${badgeClasses} px-1.5 py-0.5 -me-1 rounded-md bg-[var(--bg-inset)] border border-[var(--border-subtle)] hover:border-[var(--accent-border)] active:scale-95 transition-all`}
                        >
                          <span>
                            {t.heroPersonalStats(
                              personalHeroStat.games,
                              formatPct(pWr),
                            )}
                          </span>
                          {isFa ? (
                            <ChevronLeft className="w-2.5 h-2.5 opacity-80 shrink-0" />
                          ) : (
                            <ChevronRight className="w-2.5 h-2.5 opacity-80 shrink-0" />
                          )}
                        </button>
                      );
                    }
                    return (
                      <div className={badgeClasses}>
                        {t.heroPersonalStats(personalHeroStat.games, formatPct(pWr))}
                      </div>
                    );
                  })()}
                </div>
              </div>
            ) : (
              <p className="text-[11px] text-[var(--text-secondary)] truncate">
                {t.notCommonlyPlayed(posMeta.shortLabel, posMeta.label)}
              </p>
            )}
          </div>

          {/* Row 2: Compact Inline P1–P5 Role Switcher */}
          <div
            role="tablist"
            aria-label={t.positionsAria}
            dir="ltr"
            className="border-t border-[var(--border-subtle)] bg-[var(--bg-inset)] px-1.5 py-1 grid grid-cols-5 gap-1"
          >
            {POSITIONS.map((pos) => {
              const build = hero.positions[pos];
              const meta = t.positions[pos];
              const isSelected = selectedPosition === pos;
              const sufficient = Boolean(build?.sufficientData);
              return (
                <button
                  key={pos}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => {
                    setSelectedPosition(pos);
                    setSelectedPathId('');
                    setSummaryExpanded(false);
                  }}
                  className={`h-7 px-1 rounded-md border flex items-center justify-center gap-1 text-[10.5px] font-extrabold tabular-nums transition-transform active:scale-95 ${
                    isSelected
                      ? 'bg-[var(--accent-soft)] border-[var(--accent-border)] text-[var(--accent-text)]'
                      : sufficient
                        ? 'bg-[var(--bg-card)] border-[var(--border-subtle)] text-[var(--text-primary)] hover:border-[var(--border-strong)]'
                        : 'bg-transparent border-transparent text-[var(--text-muted)] opacity-45 hover:opacity-75'
                  }`}
                >
                  <span>{meta.tag}</span>
                  <span className="text-[9px] font-semibold opacity-75">
                    {build && sufficient ? `${Math.round(build.pickRate)}%` : '–'}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Row 3: Integrated Compact Build Path Pills */}
          {showBuildPaths && activeBuild && (
            <div className="border-t border-[var(--border-subtle)] px-1.5 py-1.5 space-y-1">
              <div
                role="tablist"
                aria-label={t.buildPathsAria}
                dir="ltr"
                className="flex items-center gap-1 overflow-x-auto no-scrollbar"
              >
                {availablePaths.map((path) => {
                  const isSelected = path.id === activePath?.id;
                  const isGuide = path.source === 'torte' || path.source === 'immortal';
                  const matches = resolvePathMatches(path, activeBuild.matchCount);
                  return (
                    <button
                      key={path.id}
                      type="button"
                      role="tab"
                      aria-selected={isSelected}
                      onClick={() => {
                        setSelectedPathId(path.id);
                        setSummaryExpanded(false);
                      }}
                      className={`shrink-0 h-7 px-2 rounded-md border flex items-center gap-1.5 text-[10.5px] font-bold transition-transform active:scale-95 ${
                        isSelected
                          ? 'bg-[var(--accent)] border-[var(--accent)] text-[var(--accent-on)] shadow-xs'
                          : 'bg-[var(--bg-inset)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      {isGuide ? (
                        <BookOpen className="w-3 h-3 shrink-0 opacity-90" />
                      ) : (
                        <BarChart3 className="w-3 h-3 shrink-0 opacity-90" />
                      )}
                      <span className="whitespace-nowrap">{path.name}</span>
                      {typeof path.winRate === 'number' && (
                        <span
                          className={`text-[9.5px] font-extrabold tabular-nums ${
                            isSelected
                              ? 'opacity-95'
                              : path.winRate >= 50
                                ? 'text-[var(--win)]'
                                : 'text-[var(--loss)]'
                          }`}
                        >
                          {formatPct(path.winRate)}
                        </span>
                      )}
                      {matches !== null && (
                        <span
                          className={`text-[9px] font-semibold tabular-nums whitespace-nowrap ${
                            isSelected ? 'opacity-80' : 'text-[var(--text-muted)]'
                          }`}
                        >
                          {typeof path.winRate === 'number' ? '· ' : ''}
                          {formatCompactCount(matches)} {t.gamesShort}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              {activePath?.summary && (
                <button
                  type="button"
                  onClick={() => setSummaryExpanded((prev) => !prev)}
                  className={`w-full text-start px-1 text-[10.5px] text-[var(--text-secondary)] leading-snug ${
                    summaryExpanded ? '' : 'line-clamp-1'
                  }`}
                >
                  {translateSummary(activePath.summary)}
                </button>
              )}
            </div>
          )}
        </section>

        {activeBuild && !activeBuild.sufficientData && activeSection !== 'matchups' && (
          <div className="rounded-lg bg-[var(--warn-soft)] border border-[var(--warn-border)] px-2.5 py-1.5 flex items-center gap-2 text-[11px] text-[var(--warn)]">
            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
            <span>{t.lowVolumeWarning(posMeta.shortLabel)}</span>
          </div>
        )}

        {/* ITEMS TAB: Tactical 5-Lane HUD + Quick Skill Max Order Peek */}
        {activeSection === 'items' &&
          (activeBuild && displayedItems ? (
            <div className="space-y-2">
              <ItemProgression
                items={displayedItems}
                preserveOrder={Boolean(activePath?.preserveOrder)}
                authorLabel={authorLabel}
              />

              {maxOrder.length > 0 && (
                <button
                  type="button"
                  onClick={() => handleSelectSection('skills')}
                  className="w-full rounded-lg bg-[var(--bg-card)] border border-[var(--border-subtle)] hover:border-[var(--accent-border)] stash-card-shadow px-2.5 py-2 flex items-center justify-between gap-2 active:scale-[0.99] transition-transform"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <div className="flex flex-col items-start shrink-0 leading-none">
                      <span className="inline-flex items-center gap-1 text-[9.5px] font-black uppercase tracking-wider text-[var(--text-secondary)]">
                        <Zap className="w-3 h-3 text-[var(--accent)]" />
                        <span>{t.maxOrderLabel}</span>
                      </span>
                      <span className="inline-flex items-center gap-0.5 text-[9.5px] font-bold text-[var(--accent-text)] mt-1">
                        <span>{t.fullSkillTreeBtn}</span>
                        {isFa ? (
                          <ChevronLeft className="w-3 h-3" />
                        ) : (
                          <ChevronRight className="w-3 h-3" />
                        )}
                      </span>
                    </div>

                    <div
                      className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5"
                      dir="ltr"
                    >
                      {maxOrder.map((entry, idx) => (
                        <span
                          key={entry.key}
                          className="inline-flex items-center gap-1.5 shrink-0"
                        >
                          {idx > 0 && (
                            <span className="text-[11px] font-black text-[var(--text-muted)]">
                              →
                            </span>
                          )}
                          <span
                            className={`relative w-9 h-9 sm:w-10 sm:h-10 rounded-md overflow-hidden border-[1.5px] bg-black/60 shrink-0 flex items-center justify-center ${MAX_ORDER_BADGE_COLORS[entry.key]}`}
                          >
                            {entry.ability?.iconUrl ? (
                              <img
                                src={entry.ability.iconUrl}
                                alt={entry.ability.name}
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <span className="text-xs font-black">{entry.key}</span>
                            )}
                            <span className="absolute bottom-0 right-0 px-1 rounded-tl-[3px] bg-black/88 text-[9px] font-black text-white leading-tight">
                              {entry.key}
                            </span>
                          </span>
                        </span>
                      ))}
                    </div>
                  </div>
                </button>
              )}
            </div>
          ) : (
            insufficientDataCard
          ))}

        {/* SKILLS TAB */}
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

        {/* NEUTRALS TAB */}
        {activeSection === 'neutrals' &&
          (activeBuild ? (
            activeBuild.neutralItems && activeBuild.neutralItems.length > 0 ? (
              <NeutralItemsCard neutralItems={activeBuild.neutralItems} />
            ) : (
              <div className="rounded-lg bg-[var(--bg-card)] border border-[var(--border-subtle)] px-4 py-8 text-center">
                <p className="text-xs text-[var(--text-secondary)]">
                  {t.noNeutralsForRole}
                </p>
              </div>
            )
          ) : (
            insufficientDataCard
          ))}

        {/* MATCHUPS TAB */}
        {activeSection === 'matchups' &&
          (hero.counters ? (
            <HeroCountersCard
              heroName={hero.name}
              counters={hero.counters}
              onSelectHeroSlug={onSelectHeroSlug}
            />
          ) : (
            <div className="rounded-lg bg-[var(--bg-card)] border border-[var(--border-subtle)] px-4 py-6 text-center">
              <p className="text-xs text-[var(--text-secondary)]">
                {t.noCountersForHero}
              </p>
            </div>
          ))}
      </div>

      {/* Fixed One-Handed Bottom Tactical Tab Bar */}
      <nav
        aria-label={t.heroSectionsAria}
        style={{ backgroundColor: 'var(--bg-nav)' }}
        className="fixed bottom-0 inset-x-0 z-30 backdrop-blur-md border-t border-[var(--border-strong)] pb-[var(--safe-area-inset-bottom,env(safe-area-inset-bottom,0px))]"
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
                className={`min-h-[44px] px-1 py-1 rounded-lg border flex flex-col items-center justify-center gap-1 transition-transform active:scale-95 ${
                  isActive
                    ? 'bg-[var(--accent-soft)] border-[var(--accent-border)] text-[var(--accent-text)] shadow-xs'
                    : 'bg-transparent border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                <Icon className="w-4 h-4" />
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
});
