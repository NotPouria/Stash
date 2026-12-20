import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { toPng } from 'html-to-image';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Clock,
  Download,
  FileSpreadsheet,
  HardDrive,
  History,
  Loader2,
  Maximize2,
  Minimize2,
  Pin,
  PinOff,
  Search,
  Share2,
  ShieldAlert,
  Sparkles,
  User,
  X,
} from 'lucide-react';
import { DEMO_MATCH } from '../data/demoMatch';
import { useI18n } from '../i18n/I18nContext';
import { formatRelativeTimeLocalized } from '../i18n/translations';
import {
  clearPinnedPlayer,
  didPlayerWin,
  exportRecentMatchesCsv,
  fetchMatchDetail,
  fetchPlayerProfileAndMatches,
  formatGameModeLabel,
  formatMatchDuration,
  formatRankTier,
  getDefaultConstants,
  getLastCachedPlayerBundle,
  getOpenDotaConstants,
  listCachedMatches,
  loadPinnedPlayer,
  parseUnifiedSearch,
  resolveHeroMeta,
  savePinnedPlayer,
  searchPlayersByName,
} from '../services/opendota';
import type { HeroBuild } from '../types/builds';
import type {
  CachedMatchEntry,
  OpenDotaConstants,
  OpenDotaMatchDetail,
  OpenDotaPlayerProfile,
  OpenDotaPlayerSearchResult,
  OpenDotaRecentMatch,
  PinnedPlayer,
} from '../types/matches';
import { MatchPoster } from './MatchPoster';

interface MatchesViewProps {
  datasetHeroes?: HeroBuild[] | null;
  initialMatchId?: number | null;
  online: boolean;
  onActiveMatchChange?: (matchId: number | null) => void;
  onToast: (message: string) => void;
}

const POSTER_WIDTH = 1600;
const POSTER_HEIGHT = 900;

async function waitForPosterImages(root: HTMLElement): Promise<void> {
  const imgs = Array.from(root.querySelectorAll('img'));
  await Promise.all(
    imgs.map(
      (img) =>
        new Promise<void>((resolve) => {
          if (img.complete) {
            if (img.naturalWidth > 0 && typeof img.decode === 'function') {
              img.decode().catch(() => undefined).finally(resolve);
            } else {
              resolve();
            }
            return;
          }
          let done = false;
          const finish = () => {
            if (done) return;
            done = true;
            img.removeEventListener('load', onLoad);
            img.removeEventListener('error', onError);
            resolve();
          };
          const onLoad = () => {
            if (typeof img.decode === 'function') {
              img.decode().catch(() => undefined).finally(finish);
            } else {
              finish();
            }
          };
          const onError = () => finish();
          img.addEventListener('load', onLoad);
          img.addEventListener('error', onError);
          window.setTimeout(finish, 4500);
        }),
    ),
  );
}

function dataUrlToBlob(dataUrl: string): Blob {
  const [header, base64] = dataUrl.split(',');
  const mimeMatch = header.match(/data:([^;]+);/);
  const mime = mimeMatch?.[1] ?? 'image/png';
  const binary = window.atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Blob([bytes], { type: mime });
}

export function MatchesView({
  datasetHeroes,
  initialMatchId,
  online,
  onActiveMatchChange,
  onToast,
}: MatchesViewProps) {
  const { lang, isFa, t } = useI18n();

  const [constants, setConstants] = useState<OpenDotaConstants>(() =>
    getDefaultConstants(),
  );
  const [searchInput, setSearchInput] = useState('');
  const [pinnedPlayer, setPinnedPlayer] = useState<PinnedPlayer | null>(() =>
    loadPinnedPlayer(),
  );
  const [cachedMatches, setCachedMatches] = useState<CachedMatchEntry[]>(() =>
    listCachedMatches(),
  );

  const [searchResults, setSearchResults] = useState<
    OpenDotaPlayerSearchResult[] | null
  >(null);
  const [loadedProfile, setLoadedProfile] =
    useState<OpenDotaPlayerProfile | null>(null);
  const [recentMatches, setRecentMatches] = useState<OpenDotaRecentMatch[]>([]);
  const [recentFromCache, setRecentFromCache] = useState(false);

  const [activeMatch, setActiveMatch] = useState<OpenDotaMatchDetail | null>(
    null,
  );
  const [activeMatchFromCache, setActiveMatchFromCache] = useState(false);

  const [loadingState, setLoadingState] = useState<
    null | 'search' | 'player' | 'match'
  >(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [zoomed, setZoomed] = useState(false);
  const [exporting, setExporting] = useState<null | 'download' | 'share'>(null);

  const previewContainerRef = useRef<HTMLDivElement | null>(null);
  const posterRef = useRef<HTMLDivElement | null>(null);
  const [containerWidth, setContainerWidth] = useState(366);
  const autoLoadedRef = useRef(false);

  // Load OpenDota item_ids / patches / heroes constants once
  useEffect(() => {
    let active = true;
    void getOpenDotaConstants().then((loaded) => {
      if (active) setConstants(loaded);
    });
    return () => {
      active = false;
    };
  }, []);

  // Measure poster preview container width synchronously before paint for crisp 16:9 scaling
  useLayoutEffect(() => {
    const el = previewContainerRef.current;
    if (!el) return;
    const update = () => {
      const w = el.clientWidth;
      if (w > 0) setContainerWidth(w);
    };
    update();
    const rafId = window.requestAnimationFrame(update);
    window.addEventListener('resize', update);
    if (typeof ResizeObserver !== 'undefined') {
      const obs = new ResizeObserver((entries) => {
        const entryWidth = entries[0]?.contentRect?.width;
        if (entryWidth && entryWidth > 0) {
          setContainerWidth(Math.round(entryWidth));
        } else {
          update();
        }
      });
      obs.observe(el);
      return () => {
        window.cancelAnimationFrame(rafId);
        window.removeEventListener('resize', update);
        obs.disconnect();
      };
    }
    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', update);
    };
  }, [activeMatch, zoomed]);

  const parsedInput = useMemo(
    () => parseUnifiedSearch(searchInput),
    [searchInput],
  );

  const openMatchById = useCallback(
    async (matchId: number, hintAverageRank?: number | null) => {
      if (matchId === DEMO_MATCH.match_id) {
        setActiveMatch(DEMO_MATCH);
        setActiveMatchFromCache(false);
        setZoomed(false);
        setErrorMsg(null);
        onActiveMatchChange?.(DEMO_MATCH.match_id);
        window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
        return;
      }

      setLoadingState('match');
      setErrorMsg(null);
      try {
        const result = await fetchMatchDetail(matchId, hintAverageRank);
        setActiveMatch(result.match);
        setActiveMatchFromCache(result.fromCache);
        setCachedMatches(listCachedMatches());
        setZoomed(false);
        onActiveMatchChange?.(result.match.match_id);
        window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
      } catch (err) {
        const msg =
          err instanceof Error && err.message === 'MATCH_NOT_FOUND'
            ? t.matchNotFound(matchId)
            : online
              ? t.openDotaRequestFailed
              : t.matchOfflineUnavailable;
        setErrorMsg(msg);
      } finally {
        setLoadingState(null);
      }
    },
    [onActiveMatchChange, online, t],
  );

  const loadPlayerById = useCallback(
    async (accountId: number) => {
      setLoadingState('player');
      setErrorMsg(null);
      setSearchResults(null);
      setActiveMatch(null);
      onActiveMatchChange?.(null);

      try {
        const bundle = await fetchPlayerProfileAndMatches(accountId);
        setLoadedProfile(bundle.profile);
        setRecentMatches(bundle.recentMatches);
        setRecentFromCache(Boolean(bundle.fromCache));
        if (pinnedPlayer && pinnedPlayer.accountId === bundle.profile.account_id) {
          const refreshedPin: PinnedPlayer = {
            accountId: bundle.profile.account_id,
            name: bundle.profile.personaname,
            avatarUrl: bundle.profile.avatarfull,
            rankTier: bundle.profile.rank_tier,
            pinnedAt: pinnedPlayer.pinnedAt,
          };
          savePinnedPlayer(refreshedPin);
          setPinnedPlayer(refreshedPin);
        }
      } catch {
        setErrorMsg(
          online ? t.openDotaRequestFailed : t.matchOfflineUnavailable,
        );
      } finally {
        setLoadingState(null);
      }
    },
    [onActiveMatchChange, online, pinnedPlayer, t],
  );

  // Sync external deep link (#match/{id}) or close when hash clears
  useEffect(() => {
    if (initialMatchId) {
      if (activeMatch?.match_id !== initialMatchId) {
        void openMatchById(initialMatchId);
      }
    } else if (activeMatch && !initialMatchId) {
      // Allow browser Back / Android Back to close the match poster
      setActiveMatch(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialMatchId]);

  // Auto-load pinned player (or last cached recent matches) on first entry
  useEffect(() => {
    if (autoLoadedRef.current || initialMatchId) return;
    autoLoadedRef.current = true;
    const pinned = loadPinnedPlayer();
    if (pinned) {
      void loadPlayerById(pinned.accountId);
      return;
    }
    const lastCached = getLastCachedPlayerBundle();
    if (lastCached) {
      setLoadedProfile(lastCached.profile);
      setRecentMatches(lastCached.recentMatches);
      setRecentFromCache(true);
    }
  }, [initialMatchId, loadPlayerById]);

  const handleSubmitSearch = async (
    forcedKind?: 'player' | 'match',
  ) => {
    const parsed = parseUnifiedSearch(searchInput);
    if (parsed.kind === 'empty') return;

    setErrorMsg(null);

    if (forcedKind === 'match' && (parsed.kind === 'match' || parsed.kind === 'player')) {
      await openMatchById(parsed.id);
      return;
    }
    if (forcedKind === 'player' && (parsed.kind === 'match' || parsed.kind === 'player')) {
      await loadPlayerById(parsed.id);
      return;
    }

    if (parsed.kind === 'match') {
      await openMatchById(parsed.id);
      return;
    }

    if (parsed.kind === 'player') {
      await loadPlayerById(parsed.id);
      return;
    }

    setLoadingState('search');
    setActiveMatch(null);
    onActiveMatchChange?.(null);
    try {
      const results = await searchPlayersByName(parsed.query);
      setSearchResults(results);
      if (results.length === 0) {
        setErrorMsg(t.noPlayersFound(parsed.query));
      }
    } catch {
      setErrorMsg(online ? t.openDotaRequestFailed : t.matchOfflineUnavailable);
    } finally {
      setLoadingState(null);
    }
  };

  const handleLoadDemoMatch = () => {
    setErrorMsg(null);
    setActiveMatch(DEMO_MATCH);
    setActiveMatchFromCache(false);
    setZoomed(false);
    onActiveMatchChange?.(DEMO_MATCH.match_id);
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  };

  const handleCloseMatch = () => {
    setActiveMatch(null);
    setZoomed(false);
    onActiveMatchChange?.(null);
  };

  const handleTogglePin = () => {
    if (!loadedProfile) return;
    if (pinnedPlayer?.accountId === loadedProfile.account_id) {
      clearPinnedPlayer();
      setPinnedPlayer(null);
      onToast(t.unpinnedIdToast);
    } else {
      const next: PinnedPlayer = {
        accountId: loadedProfile.account_id,
        name: loadedProfile.personaname,
        avatarUrl: loadedProfile.avatarfull,
        rankTier: loadedProfile.rank_tier,
        pinnedAt: new Date().toISOString(),
      };
      savePinnedPlayer(next);
      setPinnedPlayer(next);
      onToast(t.pinnedIdToast);
    }
  };

  const handleExportCsv = async () => {
    if (!loadedProfile || recentMatches.length === 0) return;
    try {
      const result = await exportRecentMatchesCsv(
        recentMatches,
        loadedProfile.account_id,
        (heroId) => resolveHeroMeta(heroId, datasetHeroes, constants).name,
      );
      onToast(
        result === 'copied' ? t.csvCopiedToast : t.csvExportedToast(recentMatches.length),
      );
    } catch {
      onToast(t.exportFailedToast);
    }
  };

  const renderPosterDataUrl = async (): Promise<string> => {
    const node = posterRef.current;
    if (!node) throw new Error('Poster not mounted');
    await waitForPosterImages(node);
    return toPng(node, {
      pixelRatio: 2,
      width: POSTER_WIDTH,
      height: POSTER_HEIGHT,
      canvasWidth: POSTER_WIDTH * 2,
      canvasHeight: POSTER_HEIGHT * 2,
      backgroundColor: '#0B0E14',
      cacheBust: false,
      style: {
        transform: 'none',
        transformOrigin: 'top left',
        margin: '0',
      },
    });
  };

  const handleDownloadPoster = async () => {
    if (!activeMatch || exporting) return;
    setExporting('download');
    try {
      const dataUrl = await renderPosterDataUrl();
      const filename = `match-${activeMatch.match_id}.png`;
      const link = document.createElement('a');
      link.download = filename;
      link.href = dataUrl;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      onToast(t.posterDownloadedToast(filename));
    } catch (err) {
      console.error('PNG export failed:', err);
      onToast(t.exportFailedToast);
    } finally {
      setExporting(null);
    }
  };

  const handleSharePoster = async () => {
    if (!activeMatch || exporting) return;
    setExporting('share');
    try {
      const dataUrl = await renderPosterDataUrl();
      const filename = `match-${activeMatch.match_id}.png`;
      const blob = dataUrlToBlob(dataUrl);
      const file = new File([blob], filename, { type: 'image/png' });
      const summaryText = `Dota 2 Match #${activeMatch.match_id} — ${
        activeMatch.radiant_win ? 'Radiant' : 'Dire'
      } Victory (${activeMatch.radiant_score}–${activeMatch.dire_score}, ${formatMatchDuration(
        activeMatch.duration,
      )})`;

      if (
        typeof navigator.share === 'function' &&
        typeof navigator.canShare === 'function' &&
        navigator.canShare({ files: [file] })
      ) {
        await navigator.share({
          title: `Dota 2 Match #${activeMatch.match_id}`,
          text: summaryText,
          files: [file],
        });
        onToast(t.posterSharedToast);
        return;
      }

      // Graceful fallback: download PNG + copy match summary text
      const link = document.createElement('a');
      link.download = filename;
      link.href = dataUrl;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(summaryText).catch(() => undefined);
      }
      onToast(t.posterDownloadedToast(filename));
    } catch (err) {
      // User cancelling native share sheet is not an error
      if (err instanceof DOMException && err.name === 'AbortError') {
        return;
      }
      console.error('Poster share failed:', err);
      onToast(t.exportFailedToast);
    } finally {
      setExporting(null);
    }
  };

  // ==================== MATCH POSTER VIEW ====================
  if (activeMatch) {
    const fitScale = Math.min(1, Math.max(0.18, containerWidth / POSTER_WIDTH));
    const activeScale = zoomed ? Math.max(fitScale, 1) : fitScale;
    const scaledWidth = Math.round(POSTER_WIDTH * activeScale);
    const scaledHeight = Math.round(POSTER_HEIGHT * activeScale);

    return (
      <div className="max-w-6xl mx-auto px-3 pt-2.5 pb-12 space-y-3">
        {/* Top Action Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={handleCloseMatch}
              className="h-9 px-2.5 rounded-xl bg-[#111318] border border-white/[0.08] text-xs font-bold text-[#F4F6FA] hover:border-white/20 flex items-center gap-1.5 active:scale-95 transition-transform shrink-0"
            >
              {isFa ? (
                <ArrowRight className="w-4 h-4" />
              ) : (
                <ArrowLeft className="w-4 h-4" />
              )}
              <span>{t.backToMatches}</span>
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span dir="ltr" className="text-xs font-extrabold text-[#F4F6FA] tabular-nums truncate">
                  #{activeMatch.match_id}
                </span>
                {activeMatch.isDemo && (
                  <span className="px-1.5 py-0.5 rounded bg-[#38BDF8]/15 border border-[#38BDF8]/35 text-[9.5px] font-bold text-[#7DD3FC]">
                    DEMO
                  </span>
                )}
                {activeMatchFromCache && (
                  <span className="px-1.5 py-0.5 rounded bg-white/[0.06] border border-white/10 text-[9.5px] font-semibold text-[#98A2B3]">
                    {t.offline}
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Poster Action Controls: Zoom, Download PNG, Share */}
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setZoomed((prev) => !prev)}
              className="h-9 px-2.5 rounded-xl bg-[#111318] border border-white/[0.08] text-xs font-bold text-[#D0D5DD] hover:text-[#F4F6FA] flex items-center gap-1.5 active:scale-95 transition-transform"
            >
              {zoomed ? (
                <>
                  <Minimize2 className="w-3.5 h-3.5 text-[#38BDF8]" />
                  <span>{t.fitPosterBtn}</span>
                </>
              ) : (
                <>
                  <Maximize2 className="w-3.5 h-3.5 text-[#38BDF8]" />
                  <span>{t.zoomPosterBtn}</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => void handleDownloadPoster()}
              disabled={Boolean(exporting)}
              className="h-9 px-3 rounded-xl bg-[#22C55E]/18 border border-[#22C55E]/55 text-xs font-extrabold text-[#4ADE80] hover:bg-[#22C55E]/25 disabled:opacity-50 flex items-center gap-1.5 active:scale-95 transition-transform"
            >
              {exporting === 'download' ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Download className="w-3.5 h-3.5" />
              )}
              <span>{exporting === 'download' ? t.exportingPngBtn : t.downloadPngBtn}</span>
            </button>

            <button
              type="button"
              onClick={() => void handleSharePoster()}
              disabled={Boolean(exporting)}
              aria-label={t.sharePosterBtn}
              className="h-9 px-2.5 rounded-xl bg-[#111318] border border-white/[0.1] text-xs font-bold text-[#F4F6FA] hover:border-white/25 disabled:opacity-50 flex items-center gap-1.5 active:scale-95 transition-transform"
            >
              {exporting === 'share' ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Share2 className="w-3.5 h-3.5 text-[#E5B552]" />
              )}
              <span className="hidden sm:inline">{t.sharePosterBtn}</span>
            </button>
          </div>
        </div>

        {/* Responsive Scaled 16:9 Esports Poster Stage */}
        <div
          ref={previewContainerRef}
          className={`w-full rounded-2xl bg-[#0B0E14] border border-white/[0.1] shadow-2xl ${
            zoomed ? 'overflow-x-auto' : 'overflow-hidden'
          }`}
        >
          <div
            style={{
              width: zoomed ? scaledWidth : '100%',
              height: scaledHeight,
              position: 'relative',
            }}
          >
            <div
              style={{
                width: POSTER_WIDTH,
                height: POSTER_HEIGHT,
                transform: `scale(${activeScale})`,
                transformOrigin: 'top left',
                position: 'absolute',
                top: 0,
                left: 0,
              }}
            >
              <MatchPoster
                ref={posterRef}
                match={activeMatch}
                datasetHeroes={datasetHeroes}
                constants={constants}
                highlightAccountId={
                  loadedProfile?.account_id ?? pinnedPlayer?.accountId ?? null
                }
              />
            </div>
          </div>
        </div>

        {/* Helpful Preview Footer Hint */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-[11px] text-[#98A2B3]">
          <span>{zoomed ? t.posterZoomHint : t.posterFitHint}</span>
          <span dir="ltr" className="tabular-nums text-[#64748B]">
            3200 × 1800 PNG (2× HD)
          </span>
        </div>
      </div>
    );
  }

  // ==================== MATCHES SEARCH & HISTORY VIEW ====================
  const isCurrentPinned =
    Boolean(loadedProfile) &&
    pinnedPlayer?.accountId === loadedProfile?.account_id;

  return (
    <div className="max-w-4xl mx-auto px-3 pt-2.5 pb-12 space-y-3">
      {/* Unified Search Card */}
      <section className="rounded-2xl bg-[#111318] border border-white/[0.08] p-3 space-y-2.5">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void handleSubmitSearch();
          }}
          className="flex items-center gap-1.5"
        >
          <div className="relative flex-1 min-w-0">
            <Search className="w-4 h-4 text-[#6B7485] absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder={t.matchSearchPlaceholder}
              aria-label={t.matchSearchAria}
              autoComplete="off"
              spellCheck={false}
              className="w-full h-10 ps-9 pe-8 rounded-xl bg-[#080A0F] border border-white/[0.09] text-sm text-[#F4F6FA] placeholder-[#6B7485] focus:outline-none focus:border-[#E5B552]/70 focus:ring-1 focus:ring-[#E5B552]/35"
            />
            {searchInput && (
              <button
                type="button"
                onClick={() => {
                  setSearchInput('');
                  setErrorMsg(null);
                }}
                aria-label={t.clearSearch}
                className="absolute end-1.5 top-1/2 -translate-y-1/2 w-7 h-7 flex items-center justify-center rounded-lg text-[#98A2B3] hover:text-[#F4F6FA]"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <button
            type="submit"
            disabled={Boolean(loadingState) || parsedInput.kind === 'empty'}
            className="h-10 px-3.5 rounded-xl bg-[#E5B552]/18 border border-[#E5B552]/55 text-xs font-extrabold text-[#F6D588] disabled:opacity-45 flex items-center gap-1.5 active:scale-95 transition-transform shrink-0"
          >
            {loadingState ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <span>{t.matchSearchBtn}</span>
            )}
          </button>
        </form>

        {/* Smart numeric disambiguation hint */}
        {(parsedInput.kind === 'player' || parsedInput.kind === 'match') && (
          <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-[#98A2B3]">
            <span>
              {parsedInput.kind === 'match'
                ? t.detectedMatchId(parsedInput.id)
                : t.detectedFriendId(parsedInput.id)}
            </span>
            <button
              type="button"
              onClick={() =>
                void handleSubmitSearch(
                  parsedInput.kind === 'match' ? 'player' : 'match',
                )
              }
              className="px-2 py-0.5 rounded-md bg-white/[0.06] border border-white/10 text-[10.5px] font-semibold text-[#D0D5DD] hover:text-[#F4F6FA]"
            >
              {parsedInput.kind === 'match'
                ? t.tryAsFriendId
                : t.tryAsMatchId}
            </button>
          </div>
        )}

        {/* Quick Actions Row: Demo Match + Pinned Player */}
        <div className="flex flex-wrap items-center gap-2 pt-0.5">
          <button
            type="button"
            onClick={handleLoadDemoMatch}
            className="h-8 px-3 rounded-xl bg-[#38BDF8]/12 border border-[#38BDF8]/40 text-xs font-bold text-[#7DD3FC] hover:bg-[#38BDF8]/20 flex items-center gap-1.5 active:scale-95 transition-transform"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>{t.loadDemoMatchBtn}</span>
          </button>

          {pinnedPlayer && (
            <div className="inline-flex items-center gap-1 rounded-xl bg-[#E5B552]/12 border border-[#E5B552]/40 ps-2.5 pe-1 h-8">
              <button
                type="button"
                onClick={() => void loadPlayerById(pinnedPlayer.accountId)}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-[#F6D588] active:opacity-80"
              >
                <Pin className="w-3 h-3 shrink-0" />
                <span className="truncate max-w-[130px]">{pinnedPlayer.name}</span>
                <span dir="ltr" className="text-[10px] opacity-75 tabular-nums">
                  #{pinnedPlayer.accountId}
                </span>
              </button>
              <button
                type="button"
                onClick={() => {
                  clearPinnedPlayer();
                  setPinnedPlayer(null);
                  onToast(t.unpinnedIdToast);
                }}
                aria-label={t.unpinMyIdBtn}
                className="w-6 h-6 rounded-lg flex items-center justify-center text-[#F6D588]/70 hover:text-[#F6D588]"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
          )}
        </div>
      </section>

      {/* Error Banner */}
      {errorMsg && (
        <div className="rounded-xl bg-[#EF4444]/12 border border-[#EF4444]/35 px-3 py-2.5 flex items-center gap-2 text-xs text-[#FCA5A5]">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Loading Indicator */}
      {loadingState && (
        <div className="rounded-2xl bg-[#111318] border border-white/[0.08] py-10 flex flex-col items-center justify-center gap-2.5 text-xs text-[#98A2B3]">
          <Loader2 className="w-6 h-6 text-[#E5B552] animate-spin" />
          <span>
            {loadingState === 'match'
              ? t.loadingMatchPoster
              : loadingState === 'player'
                ? t.loadingPlayerHistory
                : t.searchingPlayers}
          </span>
        </div>
      )}

      {/* Player Search Results (Name Lookup) */}
      {!loadingState && searchResults && searchResults.length > 0 && (
        <section className="rounded-2xl bg-[#111318] border border-white/[0.08] p-3 space-y-2">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-bold uppercase tracking-wider text-[#D0D5DD] flex items-center gap-1.5">
              <User className="w-3.5 h-3.5 text-[#E5B552]" />
              <span>{t.playerResultsTitle(searchResults.length)}</span>
            </h2>
            <button
              type="button"
              onClick={() => setSearchResults(null)}
              className="text-[11px] text-[#98A2B3] hover:text-[#F4F6FA]"
            >
              {t.clearSearch}
            </button>
          </div>

          <div className="space-y-1.5">
            {searchResults.map((p) => (
              <button
                key={p.account_id}
                type="button"
                onClick={() => void loadPlayerById(p.account_id)}
                className="w-full rounded-xl bg-[#0B0D11] border border-white/[0.06] hover:border-white/20 px-2.5 py-2 flex items-center gap-2.5 text-start active:scale-[0.99] transition-transform"
              >
                <div className="w-9 h-9 rounded-lg overflow-hidden bg-[#181B22] border border-white/10 shrink-0 flex items-center justify-center">
                  {p.avatarfull ? (
                    <img
                      src={p.avatarfull}
                      alt={p.personaname}
                      loading="lazy"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <User className="w-4 h-4 text-[#6B7485]" />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-xs font-bold text-[#F4F6FA] truncate">
                    {p.personaname}
                  </div>
                  <div className="text-[10.5px] text-[#98A2B3] tabular-nums">
                    <span dir="ltr">ID #{p.account_id}</span>
                    {p.last_match_time && (
                      <>
                        {' · '}
                        {formatRelativeTimeLocalized(p.last_match_time, lang)}
                      </>
                    )}
                  </div>
                </div>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Loaded Player Profile + Recent Matches */}
      {!loadingState && loadedProfile && (
        <section className="space-y-2.5">
          {/* Profile Card */}
          <div className="rounded-2xl bg-[#111318] border border-white/[0.08] p-3 flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-11 h-11 rounded-xl overflow-hidden bg-[#0A0C10] border border-white/10 shrink-0 flex items-center justify-center">
                {loadedProfile.avatarfull ? (
                  <img
                    src={loadedProfile.avatarfull}
                    alt={loadedProfile.personaname}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <User className="w-5 h-5 text-[#6B7485]" />
                )}
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <h2 className="text-sm font-extrabold text-[#F4F6FA] truncate">
                    {loadedProfile.personaname}
                  </h2>
                  {loadedProfile.rank_tier && (
                    <span
                      dir="ltr"
                      className="px-1.5 py-0.5 rounded text-[10px] font-bold border shrink-0"
                      style={{
                        borderColor: `${formatRankTier(loadedProfile.rank_tier).accent}50`,
                        backgroundColor: `${formatRankTier(loadedProfile.rank_tier).accent}18`,
                        color: formatRankTier(loadedProfile.rank_tier).accent,
                      }}
                    >
                      {formatRankTier(loadedProfile.rank_tier).label}
                    </span>
                  )}
                </div>
                <div className="text-[11px] text-[#98A2B3] tabular-nums flex items-center gap-1.5">
                  <span dir="ltr">Friend ID #{loadedProfile.account_id}</span>
                  {recentFromCache && (
                    <span className="px-1.5 py-0.5 rounded bg-white/[0.06] text-[9.5px]">
                      {t.offline}
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={handleTogglePin}
                className={`h-8 px-2.5 rounded-xl border text-xs font-bold flex items-center gap-1.5 active:scale-95 transition-transform ${
                  isCurrentPinned
                    ? 'bg-[#E5B552]/18 border-[#E5B552]/55 text-[#F6D588]'
                    : 'bg-[#0B0D11] border-white/[0.09] text-[#D0D5DD] hover:border-white/20'
                }`}
              >
                {isCurrentPinned ? (
                  <>
                    <PinOff className="w-3.5 h-3.5" />
                    <span>{t.unpinMyIdBtn}</span>
                  </>
                ) : (
                  <>
                    <Pin className="w-3.5 h-3.5 text-[#E5B552]" />
                    <span>{t.pinMyIdBtn}</span>
                  </>
                )}
              </button>

              {recentMatches.length > 0 && (
                <button
                  type="button"
                  onClick={() => void handleExportCsv()}
                  className="h-8 px-2.5 rounded-xl bg-[#0B0D11] border border-white/[0.09] text-xs font-bold text-[#D0D5DD] hover:border-white/20 flex items-center gap-1.5 active:scale-95 transition-transform"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5 text-[#3FD67F]" />
                  <span>{t.exportCsvBtn}</span>
                </button>
              )}
            </div>
          </div>

          {/* Recent Matches List OR Private Profile Hint */}
          {recentMatches.length === 0 ? (
            <div className="rounded-2xl bg-[#111318] border border-[#F59E0B]/30 p-4 space-y-2.5">
              <div className="flex items-center gap-2 text-[#FCD34D]">
                <ShieldAlert className="w-5 h-5 shrink-0" />
                <h3 className="text-sm font-bold">{t.noPublicMatchesTitle}</h3>
              </div>
              <p className="text-xs text-[#CBD5E1] leading-relaxed">
                {t.noPublicMatchesHint}
              </p>
              <div className="rounded-xl bg-[#080A0F] border border-white/[0.07] px-3 py-2 text-xs font-semibold text-[#F6D588]">
                {t.exposePublicDataSteps}
              </div>
            </div>
          ) : (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between px-1 text-[11px] text-[#98A2B3]">
                <span className="font-bold uppercase tracking-wider text-[#D0D5DD] flex items-center gap-1.5">
                  <History className="w-3.5 h-3.5 text-[#E5B552]" />
                  <span>{t.recentMatchesTitle(recentMatches.length)}</span>
                </span>
                <span>{t.tapMatchForPoster}</span>
              </div>

              {recentMatches.map((m) => {
                const win = didPlayerWin(m.player_slot, m.radiant_win);
                const hero = resolveHeroMeta(m.hero_id, datasetHeroes, constants);
                const rankInfo = formatRankTier(m.average_rank);
                const relTime = m.start_time
                  ? formatRelativeTimeLocalized(
                      new Date(m.start_time * 1000).toISOString(),
                      lang,
                    )
                  : '';

                return (
                  <button
                    key={m.match_id}
                    type="button"
                    onClick={() => void openMatchById(m.match_id, m.average_rank)}
                    className="w-full rounded-xl bg-[#111318] border border-white/[0.08] hover:border-white/20 px-2.5 py-2 flex items-center gap-2.5 text-start active:scale-[0.99] transition-transform"
                  >
                    <div className="relative w-[54px] aspect-[16/10] rounded-lg overflow-hidden bg-[#0A0C10] border border-white/10 shrink-0">
                      {hero.iconUrl ? (
                        <img
                          src={hero.iconUrl}
                          alt={hero.name}
                          loading="lazy"
                          decoding="async"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-[9px] font-bold text-[#98A2B3]">
                          #{m.hero_id}
                        </div>
                      )}
                      <div
                        className={`absolute inset-y-0 start-0 w-[3px] ${
                          win ? 'bg-[#22C55E]' : 'bg-[#EF4444]'
                        }`}
                      />
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span
                          dir="ltr"
                          className="text-xs font-bold text-[#F4F6FA] truncate"
                        >
                          {hero.name}
                        </span>
                        <span
                          className={`px-1.5 py-0.5 rounded text-[9.5px] font-extrabold uppercase leading-none shrink-0 ${
                            win
                              ? 'bg-[#22C55E]/15 text-[#4ADE80] border border-[#22C55E]/35'
                              : 'bg-[#EF4444]/15 text-[#F87171] border border-[#EF4444]/35'
                          }`}
                        >
                          {win ? t.matchWinLabel : t.matchLossLabel}
                        </span>
                      </div>
                      <div className="mt-0.5 flex items-center gap-1.5 text-[10.5px] text-[#98A2B3] truncate">
                        <span>{formatGameModeLabel(m.game_mode, m.lobby_type)}</span>
                        {rankInfo.tier > 0 && (
                          <>
                            <span className="text-white/20">•</span>
                            <span style={{ color: rankInfo.accent }}>
                              {rankInfo.label}
                            </span>
                          </>
                        )}
                      </div>
                    </div>

                    <div className="text-end shrink-0 tabular-nums">
                      <div dir="ltr" className="text-xs font-extrabold text-[#F4F6FA]">
                        <span className="text-[#4ADE80]">{m.kills}</span>
                        <span className="text-[#6B7485] mx-0.5">/</span>
                        <span className="text-[#F87171]">{m.deaths}</span>
                        <span className="text-[#6B7485] mx-0.5">/</span>
                        <span className="text-[#CBD5E1]">{m.assists}</span>
                      </div>
                      <div className="mt-0.5 text-[10px] text-[#98A2B3] flex items-center justify-end gap-1.5">
                        <span dir="ltr" className="inline-flex items-center gap-0.5">
                          <Clock className="w-2.5 h-2.5" />
                          {formatMatchDuration(m.duration)}
                        </span>
                        {relTime && (
                          <>
                            <span className="text-white/20">·</span>
                            <span>{relTime}</span>
                          </>
                        )}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* Cached Offline Matches Strip */}
      {!loadingState && cachedMatches.length > 0 && (
        <section className="rounded-2xl bg-[#111318] border border-white/[0.08] p-3 space-y-2">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#D0D5DD] flex items-center gap-1.5">
              <HardDrive className="w-3.5 h-3.5 text-[#38BDF8]" />
              <span>{t.cachedMatchesTitle}</span>
            </h3>
            <span className="text-[10px] text-[#98A2B3]">{t.availableOfflineLabel}</span>
          </div>

          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5" dir="ltr">
            {cachedMatches.map((entry) => (
              <button
                key={entry.matchId}
                type="button"
                onClick={() => void openMatchById(entry.matchId, entry.averageRank)}
                className="shrink-0 rounded-xl bg-[#0B0D11] border border-white/[0.07] hover:border-white/20 px-2.5 py-2 text-left active:scale-95 transition-transform"
              >
                <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#F4F6FA] tabular-nums">
                  <span
                    className={`w-2 h-2 rounded-full ${
                      entry.radiantWin ? 'bg-[#22C55E]' : 'bg-[#EF4444]'
                    }`}
                  />
                  <span>#{entry.matchId}</span>
                </div>
                <div className="mt-1 flex items-center gap-2 text-[10px] text-[#98A2B3] tabular-nums">
                  <span>
                    <strong className="text-[#4ADE80]">{entry.radiantScore}</strong>
                    {' – '}
                    <strong className="text-[#F87171]">{entry.direScore}</strong>
                  </span>
                  <span>{formatMatchDuration(entry.duration)}</span>
                </div>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Clean Welcome / Onboarding Card when nothing loaded yet */}
      {!loadingState && !loadedProfile && !searchResults && (
        <section className="rounded-2xl bg-[#111318] border border-white/[0.08] px-4 py-6 text-center space-y-2.5">
          <div className="w-11 h-11 rounded-2xl bg-[#E5B552]/12 border border-[#E5B552]/30 text-[#E5B552] mx-auto flex items-center justify-center">
            <History className="w-5 h-5" />
          </div>
          <h2 className="text-sm font-extrabold text-[#F4F6FA]">
            {t.matchesEmptyTitle}
          </h2>
          <p className="text-xs text-[#98A2B3] max-w-md mx-auto leading-relaxed">
            {t.matchesEmptyDesc}
          </p>
        </section>
      )}
    </div>
  );
}
