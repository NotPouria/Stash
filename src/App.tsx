import {
  Suspense,
  lazy,
  useCallback,
  useDeferredValue,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { App as CapacitorApp } from '@capacitor/app';
import { Home, LayoutGrid, Trophy } from 'lucide-react';
import { Header, type HomeTab } from './components/Header';
import { HomeView } from './components/HomeView';
import type {
  AttributeFilterValue,
  HeroViewMode,
} from './components/SearchAndFilterBar';
import type {
  TierFilterValue,
  TierViewMode,
} from './components/TierListView';
import { useAppUpdate } from './hooks/useAppUpdate';
import { useAssetPrecacheRunner } from './hooks/useAssetPrecache';
import { useBuilds } from './hooks/useBuilds';
import { useMyDotaProfile } from './hooks/useMyDotaProfile';
import { useOnlineStatus } from './hooks/useOnlineStatus';
import { useI18n } from './i18n/I18nContext';
import { isNativeApp } from './services/native';
import type { HeroBuild, PositionId, RankBracketKey } from './types/builds';
import { buildHeroSearchIndex, filterIndexedHeroes } from './utils/search';
import {
  computeAllRoleTierLists,
  hasMultiRankData,
  type TierSortMode,
} from './utils/tierList';

const HeroDetail = lazy(() =>
  import('./components/HeroDetail').then((m) => ({ default: m.HeroDetail })),
);
const HeroGrid = lazy(() =>
  import('./components/HeroGrid').then((m) => ({ default: m.HeroGrid })),
);
const SearchAndFilterBar = lazy(() =>
  import('./components/SearchAndFilterBar').then((m) => ({
    default: m.SearchAndFilterBar,
  })),
);
const MatchesView = lazy(() =>
  import('./components/MatchesView').then((m) => ({ default: m.MatchesView })),
);
const SettingsModal = lazy(() =>
  import('./components/SettingsModal').then((m) => ({
    default: m.SettingsModal,
  })),
);
const TierControlsBar = lazy(() =>
  import('./components/TierListView').then((m) => ({
    default: m.TierControlsBar,
  })),
);
const TierListView = lazy(() =>
  import('./components/TierListView').then((m) => ({
    default: m.TierListView,
  })),
);

const TIER_BRACKET_STORAGE_KEY = 'stash_tier_bracket_v1';
const HERO_VIEW_STORAGE_KEY = 'stash_hero_view_v1';
const TIER_VIEW_STORAGE_KEY = 'stash_tier_view_v1';

function readStoredHeroView(): HeroViewMode {
  try {
    const raw = window.localStorage.getItem(HERO_VIEW_STORAGE_KEY);
    if (raw === 'list' || raw === 'grid') return raw;
  } catch {
    // Ignore storage read errors
  }
  return 'list';
}

function readStoredTierView(): TierViewMode {
  try {
    const raw = window.localStorage.getItem(TIER_VIEW_STORAGE_KEY);
    if (raw === 'tiers' || raw === 'list') return raw;
  } catch {
    // Ignore storage read errors
  }
  return 'tiers';
}

function readStoredBracket(): RankBracketKey {
  try {
    const raw = window.localStorage.getItem(TIER_BRACKET_STORAGE_KEY);
    if (raw === 'low' || raw === 'mid' || raw === 'high') return raw;
  } catch {
    // Ignore storage read errors
  }
  return 'low';
}

interface HashRoute {
  heroSlug: string | null;
  heroPos: PositionId | null;
  tab: HomeTab;
  tierRole: PositionId | null;
  matchesOpen: boolean;
  matchId: number | null;
}

function parsePosition(raw?: string): PositionId | null {
  const num = Number(raw);
  return num >= 1 && num <= 5 ? (num as PositionId) : null;
}

function parseHashRoute(): HashRoute {
  const hash = window.location.hash;
  const heroMatch = hash.match(/^#hero\/([a-z0-9_]+)(?:\/([1-5]))?$/i);
  if (heroMatch) {
    return {
      heroSlug: heroMatch[1].toLowerCase(),
      heroPos: parsePosition(heroMatch[2]),
      tab: 'home',
      tierRole: null,
      matchesOpen: false,
      matchId: null,
    };
  }
  const matchDetail = hash.match(/^#match\/(\d{5,14})$/i);
  if (matchDetail) {
    return {
      heroSlug: null,
      heroPos: null,
      tab: 'home',
      tierRole: null,
      matchesOpen: true,
      matchId: Number(matchDetail[1]),
    };
  }
  if (/^#matches$/i.test(hash)) {
    return {
      heroSlug: null,
      heroPos: null,
      tab: 'home',
      tierRole: null,
      matchesOpen: true,
      matchId: null,
    };
  }
  const tierMatch = hash.match(/^#tiers(?:\/([1-5]))?$/i);
  if (tierMatch) {
    return {
      heroSlug: null,
      heroPos: null,
      tab: 'tiers',
      tierRole: parsePosition(tierMatch[1]),
      matchesOpen: false,
      matchId: null,
    };
  }
  if (/^#heroes$/i.test(hash)) {
    return {
      heroSlug: null,
      heroPos: null,
      tab: 'heroes',
      tierRole: null,
      matchesOpen: false,
      matchId: null,
    };
  }
  return {
    heroSlug: null,
    heroPos: null,
    tab: 'home',
    tierRole: null,
    matchesOpen: false,
    matchId: null,
  };
}

const SORT_CYCLE: TierSortMode[] = ['meta', 'winRate', 'pickRate'];

export default function App() {
  const { t, refreshTipsFa } = useI18n();
  const { data, loading, refreshing, error, refresh } = useBuilds();
  const online = useOnlineStatus();
  const appUpdate = useAppUpdate(online);
  useAssetPrecacheRunner(data, online);
  const myProfile = useMyDotaProfile();

  const initialRoute = useMemo(() => parseHashRoute(), []);

  const [homeTab, setHomeTab] = useState<HomeTab>(initialRoute.tab);
  const [tierBracket, setTierBracket] = useState<RankBracketKey>(() =>
    readStoredBracket(),
  );
  const [tierRole, setTierRole] = useState<PositionId>(
    initialRoute.tierRole ?? 1,
  );
  const [tierFilter, setTierFilter] = useState<TierFilterValue>('ALL');
  const [tierSort, setTierSort] = useState<TierSortMode>('meta');
  const [tierViewMode, setTierViewMode] = useState<TierViewMode>(
    readStoredTierView,
  );

  const [query, setQuery] = useState('');
  const deferredQuery = useDeferredValue(query);
  const [attrFilter, setAttrFilter] = useState<AttributeFilterValue>('all_filter');
  const [heroViewMode, setHeroViewMode] = useState<HeroViewMode>(readStoredHeroView);
  const [selectedSlug, setSelectedSlug] = useState<string | null>(
    initialRoute.heroSlug,
  );
  const [selectedPosOverride, setSelectedPosOverride] =
    useState<PositionId | null>(initialRoute.heroPos);
  const [matchesOpen, setMatchesOpen] = useState<boolean>(
    initialRoute.matchesOpen,
  );
  const [selectedMatchId, setSelectedMatchId] = useState<number | null>(
    initialRoute.matchId,
  );
  const [matchPosterOpen, setMatchPosterOpen] = useState<boolean>(false);
  const [inspectPlayerId, setInspectPlayerId] = useState<number | null>(null);
  const [directMatchEntry, setDirectMatchEntry] = useState<boolean>(
    Boolean(initialRoute.matchId),
  );
  const returnMatchRef = useRef<{
    matchId: number | null;
    inspectPlayerId: number | null;
    directMatchEntry: boolean;
  } | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    const onHashChange = () => {
      const next = parseHashRoute();
      setSelectedSlug(next.heroSlug);
      setSelectedPosOverride(next.heroPos);
      setMatchesOpen(next.matchesOpen);
      setSelectedMatchId(next.matchId);
      setMatchPosterOpen(false);
      if (!next.matchesOpen) {
        setInspectPlayerId(null);
        setDirectMatchEntry(false);
      }
      if (!next.heroSlug && !next.matchesOpen) {
        setHomeTab(next.tab);
        if (next.tierRole) {
          setTierRole(next.tierRole);
        }
      }
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const id = window.setTimeout(() => setToast(null), 2600);
    return () => window.clearTimeout(id);
  }, [toast]);

  const heroIndex = useMemo(
    () => (data ? buildHeroSearchIndex(data.heroes) : []),
    [data],
  );

  const multiRankAvailable = useMemo(
    () => (data ? hasMultiRankData(data.heroes) : false),
    [data],
  );

  const roleTierLists = useMemo(
    () => (data ? computeAllRoleTierLists(data.heroes, tierBracket) : null),
    [data, tierBracket],
  );

  const activeTierList = roleTierLists ? roleTierLists[tierRole] : null;

  const tierCounts = useMemo(
    () => ({
      S: activeTierList?.byTier.S.length ?? 0,
      A: activeTierList?.byTier.A.length ?? 0,
      B: activeTierList?.byTier.B.length ?? 0,
      C: activeTierList?.byTier.C.length ?? 0,
      D: activeTierList?.byTier.D.length ?? 0,
    }),
    [activeTierList],
  );

  const selectedHero = useMemo<HeroBuild | null>(() => {
    if (!selectedSlug || !data) return null;
    return (
      data.heroes.find((h) => h.shortName.toLowerCase() === selectedSlug) ?? null
    );
  }, [data, selectedSlug]);

  const filteredHeroes = useMemo(
    () => filterIndexedHeroes(heroIndex, deferredQuery, attrFilter),
    [heroIndex, deferredQuery, attrFilter],
  );

  const handleSelectHero = useCallback((hero: HeroBuild, pos?: PositionId) => {
    returnMatchRef.current = null;
    setSelectedSlug(hero.shortName);
    setSelectedPosOverride(pos ?? null);
    window.location.hash = pos
      ? `hero/${hero.shortName}/${pos}`
      : `hero/${hero.shortName}`;
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, []);

  const handleSelectHeroSlug = useCallback((shortName: string) => {
    const slug = shortName.toLowerCase();
    setSelectedSlug(slug);
    setSelectedPosOverride(null);
    window.location.hash = `hero/${slug}`;
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, []);

  const handleSelectHeroFromMatch = useCallback(
    (shortName: string) => {
      returnMatchRef.current = {
        matchId: selectedMatchId,
        inspectPlayerId,
        directMatchEntry,
      };
      handleSelectHeroSlug(shortName);
    },
    [selectedMatchId, inspectPlayerId, directMatchEntry, handleSelectHeroSlug],
  );

  const writeTabHash = useCallback(
    (tab: HomeTab, pos?: PositionId) => {
      const base = `${window.location.pathname}${window.location.search}`;
      if (tab === 'tiers') {
        window.history.replaceState(null, '', `${base}#tiers/${pos ?? tierRole}`);
      } else if (tab === 'heroes') {
        window.history.replaceState(null, '', `${base}#heroes`);
      } else {
        window.history.replaceState(null, '', base);
      }
    },
    [tierRole],
  );

  const handleBack = useCallback(() => {
    setSelectedSlug(null);
    setSelectedPosOverride(null);
    const savedReturn = returnMatchRef.current;
    if (savedReturn) {
      returnMatchRef.current = null;
      setMatchesOpen(true);
      setSelectedMatchId(savedReturn.matchId);
      setInspectPlayerId(savedReturn.inspectPlayerId);
      setDirectMatchEntry(savedReturn.directMatchEntry);
      setMatchPosterOpen(false);
      const base = `${window.location.pathname}${window.location.search}`;
      const target = savedReturn.matchId
        ? `#match/${savedReturn.matchId}`
        : '#matches';
      window.history.replaceState(null, '', `${base}${target}`);
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
      return;
    }
    writeTabHash(homeTab);
  }, [homeTab, writeTabHash]);

  const handleChangeHomeTab = useCallback(
    (tab: HomeTab) => {
      setHomeTab(tab);
      setMatchesOpen(false);
      setSelectedMatchId(null);
      setMatchPosterOpen(false);
      setInspectPlayerId(null);
      setDirectMatchEntry(false);
      writeTabHash(tab);
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    },
    [writeTabHash],
  );

  const handleOpenMyMatches = useCallback(() => {
    setMatchesOpen(true);
    setSelectedMatchId(null);
    setMatchPosterOpen(false);
    setInspectPlayerId(null);
    setDirectMatchEntry(false);
    window.history.replaceState(
      null,
      '',
      `${window.location.pathname}${window.location.search}#matches`,
    );
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, []);

  const handleOpenDirectMatch = useCallback((matchId: number) => {
    setMatchesOpen(true);
    setInspectPlayerId(null);
    setSelectedMatchId(matchId);
    setMatchPosterOpen(false);
    setDirectMatchEntry(true);
    window.history.replaceState(
      null,
      '',
      `${window.location.pathname}${window.location.search}#match/${matchId}`,
    );
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, []);

  const handleOpenDirectPlayer = useCallback((accountId: number) => {
    setMatchesOpen(true);
    setSelectedMatchId(null);
    setMatchPosterOpen(false);
    setInspectPlayerId(accountId);
    setDirectMatchEntry(false);
    window.history.replaceState(
      null,
      '',
      `${window.location.pathname}${window.location.search}#matches`,
    );
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, []);

  const handleCloseMatchesBack = useCallback(() => {
    if (selectedMatchId && matchPosterOpen) {
      setMatchPosterOpen(false);
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
      return;
    }
    if (selectedMatchId && !directMatchEntry) {
      setSelectedMatchId(null);
      setMatchPosterOpen(false);
      window.history.replaceState(
        null,
        '',
        `${window.location.pathname}${window.location.search}#matches`,
      );
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
      return;
    }
    setMatchesOpen(false);
    setSelectedMatchId(null);
    setMatchPosterOpen(false);
    setInspectPlayerId(null);
    setDirectMatchEntry(false);
    writeTabHash('home');
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [selectedMatchId, matchPosterOpen, directMatchEntry, writeTabHash]);

  const handleActiveMatchChange = useCallback((matchId: number | null) => {
    setSelectedMatchId(matchId);
    if (matchId === null) {
      setMatchPosterOpen(false);
      setDirectMatchEntry(false);
    }
    const targetHash = matchId ? `#match/${matchId}` : '#matches';
    window.history.replaceState(
      null,
      '',
      `${window.location.pathname}${window.location.search}${targetHash}`,
    );
  }, []);

  const handleSelectTierBracket = useCallback((bracket: RankBracketKey) => {
    setTierBracket(bracket);
    setTierFilter('ALL');
    try {
      window.localStorage.setItem(TIER_BRACKET_STORAGE_KEY, bracket);
    } catch {
      // Ignore storage write errors
    }
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, []);

  const handleSelectTierRole = useCallback((pos: PositionId) => {
    setTierRole(pos);
    setTierFilter('ALL');
    window.history.replaceState(
      null,
      '',
      `${window.location.pathname}${window.location.search}#tiers/${pos}`,
    );
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, []);

  const handleCycleTierSort = useCallback(() => {
    setTierSort((prev) => {
      const nextIdx = (SORT_CYCLE.indexOf(prev) + 1) % SORT_CYCLE.length;
      return SORT_CYCLE[nextIdx];
    });
  }, []);

  const handleChangeTierViewMode = useCallback((mode: TierViewMode) => {
    setTierViewMode(mode);
    try {
      window.localStorage.setItem(TIER_VIEW_STORAGE_KEY, mode);
    } catch {
      // Ignore storage write errors
    }
  }, []);

  const handleRefresh = useCallback(async () => {
    await Promise.all([refresh(), refreshTipsFa(true)]);
    setToast(online ? t.toastSynced : t.toastOfflineCache);
  }, [online, refresh, refreshTipsFa, t.toastOfflineCache, t.toastSynced]);

  const handleTriggerRefresh = useCallback(() => {
    void handleRefresh();
  }, [handleRefresh]);

  const handleOpenSettings = useCallback(() => {
    setSettingsOpen(true);
  }, []);

  const handleCloseSettings = useCallback(() => {
    setSettingsOpen(false);
  }, []);

  const handleResetFilters = useCallback(() => {
    setQuery('');
    setAttrFilter('all_filter');
  }, []);

  const handleChangeHeroViewMode = useCallback((mode: HeroViewMode) => {
    setHeroViewMode(mode);
    try {
      window.localStorage.setItem(HERO_VIEW_STORAGE_KEY, mode);
    } catch {
      // Ignore storage write errors
    }
  }, []);

  const backNavStateRef = useRef({
    settingsOpen,
    selectedSlug,
    matchesOpen,
    homeTab,
    query,
    handleBack,
    handleChangeHomeTab,
    handleCloseMatchesBack,
  });

  useEffect(() => {
    backNavStateRef.current = {
      settingsOpen,
      selectedSlug,
      matchesOpen,
      homeTab,
      query,
      handleBack,
      handleChangeHomeTab,
      handleCloseMatchesBack,
    };
  }, [
    settingsOpen,
    selectedSlug,
    matchesOpen,
    homeTab,
    query,
    handleBack,
    handleChangeHomeTab,
    handleCloseMatchesBack,
  ]);

  // Native Android hardware/gesture Back button navigation
  useEffect(() => {
    if (!isNativeApp()) return;
    let active = true;
    let removeListener: (() => Promise<void>) | null = null;

    void CapacitorApp.addListener('backButton', () => {
      const state = backNavStateRef.current;
      if (state.settingsOpen) {
        setSettingsOpen(false);
        return;
      }
      if (state.selectedSlug) {
        state.handleBack();
        return;
      }
      if (state.matchesOpen) {
        state.handleCloseMatchesBack();
        return;
      }
      if (state.homeTab === 'heroes' && state.query.trim().length > 0) {
        setQuery('');
        return;
      }
      if (state.homeTab !== 'home') {
        state.handleChangeHomeTab('home');
        return;
      }
      void CapacitorApp.exitApp();
    }).then((handle) => {
      if (!active) {
        void handle.remove();
      } else {
        removeListener = () => handle.remove();
      }
    });

    return () => {
      active = false;
      if (removeListener) {
        void removeListener();
      }
    };
  }, []);

  return (
    <div className="min-h-dvh stash-ambient-bg text-[var(--text-primary)] flex flex-col">
      <header className="sticky top-0 z-30 pt-[var(--safe-area-inset-top,env(safe-area-inset-top,0px))]">
        <Header
          selectedHero={selectedHero}
          onBack={handleBack}
          subViewTitle={
            !selectedHero && matchesOpen
              ? selectedMatchId
                ? matchPosterOpen
                  ? t.postMatchPosterStudioTitle
                  : `#${selectedMatchId}`
                : t.matchHistoryTitle
              : null
          }
          subViewSubtitle={
            !selectedHero && matchesOpen
              ? selectedMatchId
                ? matchPosterOpen
                  ? `#${selectedMatchId}`
                  : t.matchHistoryTitle
                : inspectPlayerId
                  ? `#${inspectPlayerId}`
                  : myProfile.profile?.personaname ?? null
              : null
          }
          onSubViewBack={handleCloseMatchesBack}
          dataset={data}
          online={online}
          refreshing={refreshing}
          onRefresh={handleTriggerRefresh}
          onOpenSettings={handleOpenSettings}
          hasUpdateBadge={appUpdate.hasUpdateBadge}
        />

        {!selectedHero && !matchesOpen && data && homeTab === 'heroes' && (
          <Suspense fallback={null}>
            <SearchAndFilterBar
              query={query}
              onQueryChange={setQuery}
              attrFilter={attrFilter}
              onAttrFilterChange={setAttrFilter}
              viewMode={heroViewMode}
              onViewModeChange={handleChangeHeroViewMode}
              totalShown={filteredHeroes.length}
            />
          </Suspense>
        )}

        {!selectedHero && !matchesOpen && data && homeTab === 'tiers' && (
          <Suspense fallback={null}>
            <TierControlsBar
              selectedBracket={tierBracket}
              onSelectBracket={handleSelectTierBracket}
              multiRankAvailable={multiRankAvailable}
              selectedRole={tierRole}
              onSelectRole={handleSelectTierRole}
              tierFilter={tierFilter}
              onTierFilterChange={setTierFilter}
              sortMode={tierSort}
              onCycleSort={handleCycleTierSort}
              viewMode={tierViewMode}
              onViewModeChange={handleChangeTierViewMode}
              tierCounts={tierCounts}
            />
          </Suspense>
        )}
      </header>

      <main className="flex-1">
        {loading && !data ? (
          <div className="max-w-5xl mx-auto px-3 py-6">
            <div className="space-y-3 animate-pulse">
              <div className="h-24 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-subtle)]" />
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5">
                {Array.from({ length: 6 }).map((_, idx) => (
                  <div
                    key={idx}
                    className="h-20 rounded-xl bg-[var(--bg-card)] border border-[var(--border-subtle)]"
                  />
                ))}
              </div>
            </div>
          </div>
        ) : error && !data ? (
          <div className="max-w-md mx-auto px-4 py-16 text-center space-y-3">
            <p className="text-sm font-semibold text-[var(--loss)]">
              {t.couldNotLoadBuilds}
            </p>
            <p className="text-xs text-[var(--text-secondary)]">{error}</p>
            <button
              type="button"
              onClick={handleTriggerRefresh}
              className="px-4 py-2 rounded-xl bg-[var(--accent-soft)] border border-[var(--accent-border)] text-xs font-bold text-[var(--accent-text)]"
            >
              {t.retry}
            </button>
          </div>
        ) : selectedHero ? (
          <Suspense
            fallback={
              <div className="max-w-4xl mx-auto px-3 py-4 space-y-2.5 animate-pulse">
                <div className="h-24 rounded-lg bg-[var(--bg-card)] border border-[var(--border-subtle)]" />
                <div className="h-56 rounded-lg bg-[var(--bg-card)] border border-[var(--border-subtle)]" />
              </div>
            }
          >
            <HeroDetail
              key={selectedHero.id}
              hero={selectedHero}
              initialPosition={selectedPosOverride}
              roleTierLists={roleTierLists}
              tierBracket={tierBracket}
              onSelectHeroSlug={handleSelectHeroSlug}
            />
          </Suspense>
        ) : matchesOpen ? (
          <Suspense
            fallback={
              <div className="max-w-5xl mx-auto px-3 py-4 space-y-2.5 animate-pulse">
                <div className="h-20 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-subtle)]" />
                <div className="h-44 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-subtle)]" />
              </div>
            }
          >
            <MatchesView
              myProfile={myProfile}
              datasetHeroes={data?.heroes}
              initialMatchId={selectedMatchId}
              initialPlayerId={inspectPlayerId}
              posterMode={matchPosterOpen}
              online={online}
              onActiveMatchChange={handleActiveMatchChange}
              onPosterModeChange={setMatchPosterOpen}
              onSelectHeroSlug={handleSelectHeroFromMatch}
              onToast={setToast}
            />
          </Suspense>
        ) : homeTab === 'tiers' && activeTierList && data ? (
          <Suspense
            fallback={
              <div className="max-w-5xl mx-auto px-3 py-4 space-y-2.5 animate-pulse">
                <div className="h-40 rounded-xl bg-[var(--bg-card)] border border-[var(--border-subtle)]" />
                <div className="h-40 rounded-xl bg-[var(--bg-card)] border border-[var(--border-subtle)]" />
              </div>
            }
          >
            <TierListView
              roleTierList={activeTierList}
              multiRankAvailable={multiRankAvailable}
              tierFilter={tierFilter}
              sortMode={tierSort}
              viewMode={tierViewMode}
              patch={data.patch}
              onSelectHero={handleSelectHero}
            />
          </Suspense>
        ) : homeTab === 'heroes' ? (
          <Suspense
            fallback={
              <div className="max-w-5xl mx-auto px-3 py-4 space-y-2 animate-pulse">
                <div className="h-64 rounded-xl bg-[var(--bg-card)] border border-[var(--border-subtle)]" />
              </div>
            }
          >
            <HeroGrid
              heroes={filteredHeroes}
              query={deferredQuery}
              viewMode={heroViewMode}
              onResetFilters={handleResetFilters}
              onSelectHero={handleSelectHero}
            />
          </Suspense>
        ) : (
          <HomeView
            heroes={data?.heroes ?? []}
            heroIndex={heroIndex}
            myProfile={myProfile}
            roleTierLists={roleTierLists}
            online={online}
            onSelectHero={handleSelectHero}
            onOpenMatches={handleOpenMyMatches}
            onOpenMatchId={handleOpenDirectMatch}
            onOpenPlayerId={handleOpenDirectPlayer}
            onToast={setToast}
          />
        )}
      </main>

      {/* Clean 3-Tab Primary Bottom Navigation Dock (Home | Heroes | Tier List) */}
      {!selectedHero && !matchesOpen && (
        <nav
          aria-label="Primary navigation"
          style={{ backgroundColor: 'var(--bg-nav)' }}
          className="fixed bottom-0 inset-x-0 z-30 backdrop-blur-md border-t border-[var(--border-strong)] pb-[var(--safe-area-inset-bottom,env(safe-area-inset-bottom,0px))]"
        >
          <div
            role="tablist"
            aria-label="Main view"
            className="max-w-4xl mx-auto px-2 py-1.5 grid grid-cols-3 gap-1.5"
          >
            {(
              [
                { id: 'home' as const, label: t.tabHome, icon: Home },
                { id: 'heroes' as const, label: t.tabHeroes, icon: LayoutGrid },
                { id: 'tiers' as const, label: t.tabTierList, icon: Trophy },
              ]
            ).map((item) => {
              const Icon = item.icon;
              const isActive = homeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => handleChangeHomeTab(item.id)}
                  className={`min-h-[44px] px-1 py-1 rounded-lg border flex flex-col items-center justify-center gap-1 transition-transform active:scale-95 ${
                    isActive
                      ? 'bg-[var(--accent-soft)] border-[var(--accent-border)] text-[var(--accent-text)] shadow-xs'
                      : 'bg-transparent border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="text-[10px] font-bold leading-none whitespace-nowrap">
                    {item.label}
                  </span>
                </button>
              );
            })}
          </div>
        </nav>
      )}

      {toast && (
        <div className="fixed bottom-20 left-1/2 -translate-x-1/2 z-40 px-3.5 py-2 rounded-full bg-[var(--bg-card)] border border-[var(--accent-border)] text-xs font-semibold text-[var(--text-primary)] shadow-lg pointer-events-none whitespace-nowrap">
          {toast}
        </div>
      )}

      {settingsOpen && (
        <Suspense fallback={null}>
          <SettingsModal
            open={settingsOpen}
            onClose={handleCloseSettings}
            dataset={data}
            online={online}
            refreshing={refreshing}
            onRefreshBuilds={handleTriggerRefresh}
            appUpdate={appUpdate}
          />
        </Suspense>
      )}
    </div>
  );
}
