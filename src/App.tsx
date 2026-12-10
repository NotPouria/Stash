import { useCallback, useDeferredValue, useEffect, useMemo, useState } from 'react';
import { Header } from './components/Header';
import { HeroDetail } from './components/HeroDetail';
import { HeroGrid } from './components/HeroGrid';
import {
  SearchAndFilterBar,
  type AttributeFilterValue,
} from './components/SearchAndFilterBar';
import { SettingsModal } from './components/SettingsModal';
import { useAssetPrecache } from './hooks/useAssetPrecache';
import { useBuilds } from './hooks/useBuilds';
import { useHeroNotes } from './hooks/useHeroNotes';
import { useOnlineStatus } from './hooks/useOnlineStatus';
import { useWakeLock } from './hooks/useWakeLock';
import type { HeroBuild } from './types/builds';
import { buildHeroSearchIndex, filterIndexedHeroes } from './utils/search';

function parseHeroSlugFromHash(): string | null {
  const match = window.location.hash.match(/^#hero\/([a-z0-9_]+)$/i);
  return match ? match[1].toLowerCase() : null;
}

export default function App() {
  const { data, loading, refreshing, error, fromCache, refresh } = useBuilds();
  const online = useOnlineStatus();
  const wakeLock = useWakeLock();
  const precache = useAssetPrecache(data, online);
  const { notes, noteCount, getNote, updateNote, exportBackup, importBackup } =
    useHeroNotes();

  const [query, setQuery] = useState('');
  const deferredQuery = useDeferredValue(query);
  const [attrFilter, setAttrFilter] = useState<AttributeFilterValue>('all_filter');
  const [selectedSlug, setSelectedSlug] = useState<string | null>(() =>
    parseHeroSlugFromHash(),
  );
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    const onHashChange = () => {
      setSelectedSlug(parseHeroSlugFromHash());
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

  const handleSelectHero = useCallback((hero: HeroBuild) => {
    setSelectedSlug(hero.shortName);
    window.location.hash = `hero/${hero.shortName}`;
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, []);

  const handleBack = useCallback(() => {
    setSelectedSlug(null);
    if (window.location.hash) {
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
    }
  }, []);

  const handleRefresh = useCallback(async () => {
    await refresh();
    setToast(online ? 'Builds synced' : 'Offline — showing cached builds');
  }, [online, refresh]);

  const handleResetFilters = useCallback(() => {
    setQuery('');
    setAttrFilter('all_filter');
  }, []);

  return (
    <div className="min-h-dvh bg-[#050608] text-[#F4F6FA] flex flex-col">
      <header className="sticky top-0 z-30">
        <Header
          selectedHero={selectedHero}
          onBack={handleBack}
          dataset={data}
          fromCache={fromCache}
          online={online}
          refreshing={refreshing}
          onRefresh={() => void handleRefresh()}
          wakeLock={wakeLock}
          precache={precache}
          onOpenSettings={() => setSettingsOpen(true)}
        />

        {!selectedHero && data && (
          <SearchAndFilterBar
            query={query}
            onQueryChange={setQuery}
            attrFilter={attrFilter}
            onAttrFilterChange={setAttrFilter}
            totalShown={filteredHeroes.length}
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
              Could not load hero builds
            </p>
            <p className="text-xs text-[#98A2B3]">{error}</p>
            <button
              type="button"
              onClick={() => void handleRefresh()}
              className="px-4 py-2 rounded-xl bg-[#E5B552]/20 border border-[#E5B552]/50 text-xs font-bold text-[#F6D588]"
            >
              Retry
            </button>
          </div>
        ) : selectedHero ? (
          <HeroDetail
            hero={selectedHero}
            note={getNote(selectedHero.id)}
            onChangeNote={(text) => updateNote(selectedHero.id, text)}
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
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-40 px-3.5 py-2 rounded-full bg-[#181B22] border border-[#E5B552]/40 text-xs font-semibold text-[#F4F6FA] shadow-lg pointer-events-none">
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
