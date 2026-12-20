import { useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { App as CapacitorApp } from '@capacitor/app';
import { Header, type HomeTab } from './components/Header';
import { HeroDetail } from './components/HeroDetail';
import { HeroGrid } from './components/HeroGrid';
import { MatchesView } from './components/MatchesView';
import {
  SearchAndFilterBar,
  type AttributeFilterValue,
} from './components/SearchAndFilterBar';
import { SettingsModal } from './components/SettingsModal';
import {
  TierControlsBar,
  TierListView,
  type TierFilterValue,
} from './components/TierListView';
import { useAssetPrecache } from './hooks/useAssetPrecache';
import { useBuilds } from './hooks/useBuilds';
import { useHeroNotes } from './hooks/useHeroNotes';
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

const TIER_BRACKET_STORAGE_KEY = 'stash_tier_bracket_v1';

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
      tab: 'heroes',
      tierRole: null,
      matchId: null,
    };
  }
  const matchDetail = hash.match(/^#match\/(\d{5,14})$/i);
  if (matchDetail) {
    return {
      heroSlug: null,
      heroPos: null,
      tab: 'matches',
      tierRole: null,
      matchId: Number(matchDetail[1]),
    };
  }
  if (/^#matches$/i.test(hash)) {
    return {
      heroSlug: null,
      heroPos: null,
      tab: 'matches',
      tierRole: null,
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
      matchId: null,
    };
  }
  return {
    heroSlug: null,
    heroPos: null,
    tab: 'heroes',
    tierRole: null,
    matchId: null,
  };
}

const SORT_CYCLE: TierSortMode[] = ['meta', 'winRate', 'pickRate'];

export default function App() {
  const { t, refreshTipsFa } = useI18n();
  const { data, loading, refreshing, error, fromCache, refresh } = useBuilds();
  const online = useOnlineStatus();
  const precache = useAssetPrecache(data, online);
  const { notes, noteCount, getNote, updateNote, exportBackup, importBackup } =
    useHeroNotes();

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

  const [query, setQuery] = useState('');
  const deferredQuery = useDeferredValue(query);
  const [attrFilter, setAttrFilter] = useState<AttributeFilterValue>('all_filter');
  const [selectedSlug, setSelectedSlug] = useState<string | null>(
    initialRoute.heroSlug,
  );
  const [selectedPosOverride, setSelectedPosOverride] =
    useState<PositionId | null>(initialRoute.heroPos);
  const [selectedMatchId, setSelectedMatchId] = useState<number | null>(
    initialRoute.matchId,
  );
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    const onHashChange = () => {
      const next = parseHashRoute();
      setSelectedSlug(next.heroSlug);
      setSelectedPosOverride(next.heroPos);
      setSelectedMatchId(next.matchId);
      if (!next.heroSlug) {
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

  const handleBack = useCallback(() => {
    setSelectedSlug(null);
    setSelectedPosOverride(null);
    if (homeTab === 'tiers') {
      window.history.replaceState(
        null,
        '',
        `${window.location.pathname}${window.location.search}#tiers/${tierRole}`,
      );
    } else if (homeTab === 'matches') {
      window.history.replaceState(
        null,
        '',
        `${window.location.pathname}${window.location.search}#matches`,
      );
    } else if (window.location.hash) {
      window.history.replaceState(
        null,
        '',
        window.location.pathname + window.location.search,
      );
    }
  }, [homeTab, tierRole]);

  const handleChangeHomeTab = useCallback(
    (tab: HomeTab) => {
      setHomeTab(tab);
      setSelectedMatchId(null);
      if (tab === 'tiers') {
        window.history.replaceState(
          null,
          '',
          `${window.location.pathname}${window.location.search}#tiers/${tierRole}`,
        );
      } else if (tab === 'matches') {
        window.history.replaceState(
          null,
          '',
          `${window.location.pathname}${window.location.search}#matches`,
        );
      } else {
        window.history.replaceState(
          null,
          '',
          window.location.pathname + window.location.search,
        );
      }
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    },
    [tierRole],
  );

  const handleActiveMatchChange = useCallback((matchId: number | null) => {
    setSelectedMatchId(matchId);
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

  const handleRefresh = useCallback(async () => {
    await Promise.all([refresh(), refreshTipsFa(true)]);
    setToast(online ? t.toastSynced : t.toastOfflineCache);
  }, [online, refresh, refreshTipsFa, t.toastOfflineCache, t.toastSynced]);

  const handleResetFilters = useCallback(() => {
    setQuery('');
    setAttrFilter('all_filter');
  }, []);

  const backNavStateRef = useRef({
    settingsOpen,
    selectedSlug,
    selectedMatchId,
    homeTab,
    query,
    handleBack,
    handleChangeHomeTab,
    handleActiveMatchChange,
  });

  useEffect(() => {
    backNavStateRef.current = {
      settingsOpen,
      selectedSlug,
      selectedMatchId,
      homeTab,
      query,
      handleBack,
      handleChangeHomeTab,
      handleActiveMatchChange,
    };
  }, [
    settingsOpen,
    selectedSlug,
    selectedMatchId,
    homeTab,
    query,
    handleBack,
    handleChangeHomeTab,
    handleActiveMatchChange,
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
      if (state.selectedMatchId) {
        state.handleActiveMatchChange(null);
        return;
      }
      if (state.homeTab === 'tiers' || state.homeTab === 'matches') {
        state.handleChangeHomeTab('heroes');
        return;
      }
      if (state.query.trim().length > 0) {
        setQuery('');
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
    <div className="min-h-dvh bg-[#050608] text-[#F4F6FA] flex flex-col">
      <header className="sticky top-0 z-30 bg-[#050608] pt-[var(--safe-area-inset-top,env(safe-area-inset-top,0px))]">
        <Header
          selectedHero={selectedHero}
          onBack={handleBack}
          homeTab={homeTab}
          onChangeHomeTab={handleChangeHomeTab}
          dataset={data}
          fromCache={fromCache}
          online={online}
          refreshing={refreshing}
          onRefresh={() => void handleRefresh()}
          precache={precache}
          onOpenSettings={() => setSettingsOpen(true)}
        />

        {!selectedHero && data && homeTab === 'heroes' && (
          <SearchAndFilterBar
            query={query}
            onQueryChange={setQuery}
            attrFilter={attrFilter}
            onAttrFilterChange={setAttrFilter}
            totalShown={filteredHeroes.length}
          />
        )}

        {!selectedHero && data && homeTab === 'tiers' && (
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
            tierCounts={tierCounts}
          />
        )}
      </header>

      <main className="flex-1">
        {loading && !data ? (
          <div className="max-w-4xl mx-auto px-3 py-6">
            <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-2">
              {Array.from({ length: 12 }).map((_, idx) => (
                <div
                  key={idx}
                  className="rounded-xl bg-[#111318] border border-white/[0.06] overflow-hidden animate-pulse"
                >
                  <div className="aspect-[16/10] bg-[#181B22]" />
                  <div className="p-2 space-y-1.5">
                    <div className="h-3 bg-[#181B22] rounded w-3/4" />
                    <div className="h-2.5 bg-[#181B22] rounded w-1/2" />
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : error && !data ? (
          <div className="max-w-md mx-auto px-4 py-16 text-center space-y-3">
            <p className="text-sm font-semibold text-[#F06454]">
              {t.couldNotLoadBuilds}
            </p>
            <p className="text-xs text-[#98A2B3]">{error}</p>
            <button
              type="button"
              onClick={() => void handleRefresh()}
              className="px-4 py-2 rounded-xl bg-[#E5B552]/20 border border-[#E5B552]/50 text-xs font-bold text-[#F6D588]"
            >
              {t.retry}
            </button>
          </div>
        ) : selectedHero ? (
          <HeroDetail
            hero={selectedHero}
            initialPosition={selectedPosOverride}
            roleTierLists={roleTierLists}
            tierBracket={tierBracket}
            note={getNote(selectedHero.id)}
            onChangeNote={(text) => updateNote(selectedHero.id, text)}
            onSelectHeroSlug={handleSelectHeroSlug}
          />
        ) : homeTab === 'matches' ? (
          <MatchesView
            datasetHeroes={data?.heroes}
            initialMatchId={selectedMatchId}
            online={online}
            onActiveMatchChange={handleActiveMatchChange}
            onToast={setToast}
          />
        ) : homeTab === 'tiers' && activeTierList && data ? (
          <TierListView
            roleTierList={activeTierList}
            multiRankAvailable={multiRankAvailable}
            tierFilter={tierFilter}
            sortMode={tierSort}
            patch={data.patch}
            onSelectHero={handleSelectHero}
          />
        ) : (
          <HeroGrid
            heroes={filteredHeroes}
            notes={notes}
            query={deferredQuery}
            onResetFilters={handleResetFilters}
            onSelectHero={handleSelectHero}
          />
        )}
      </main>

      {toast && (
        <div
          className={`fixed ${
            selectedHero ? 'bottom-20' : 'bottom-4'
          } left-1/2 -translate-x-1/2 z-40 px-3.5 py-2 rounded-full bg-[#181B22] border border-[#E5B552]/40 text-xs font-semibold text-[#F4F6FA] shadow-lg pointer-events-none whitespace-nowrap`}
        >
          {toast}
        </div>
      )}

      <SettingsModal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        noteCount={noteCount}
        onExportNotes={exportBackup}
        onImportNotes={importBackup}
        dataset={data}
        online={online}
        refreshing={refreshing}
        onRefreshBuilds={() => void handleRefresh()}
        precache={precache}
      />
    </div>
  );
}
