import {
  Suspense,
  lazy,
  memo,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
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
  Monitor,
  Pencil,
  RefreshCw,
  Search,
  Share2,
  ShieldAlert,
  Smartphone,
  User,
  UserCheck,
  X,
} from 'lucide-react';
import type { MyDotaProfileState } from '../hooks/useMyDotaProfile';
import { useI18n } from '../i18n/I18nContext';
import { formatRelativeTimeLocalized } from '../i18n/translations';
import { isNativeApp } from '../services/native';
import {
  savePosterToGalleryNative,
  sharePosterNative,
} from '../services/nativeBridge';
import {
  didPlayerWin,
  exportRecentMatchesCsv,
  fetchMatchDetail,
  fetchPlayerProfileAndMatches,
  formatGameModeLabel,
  formatMatchDuration,
  formatRankTier,
  getDefaultConstants,
  getOpenDotaConstants,
  isRadiantSlot,
  listCachedMatches,
  parseUnifiedSearch,
  pickDefaultStorySlot,
  resolveHeroMeta,
  searchPlayersByName,
} from '../services/opendota';
import type { HeroBuild } from '../types/builds';
import type {
  CachedMatchEntry,
  MatchPosterStyle,
  OpenDotaConstants,
  OpenDotaMatchDetail,
  OpenDotaPlayerProfile,
  OpenDotaPlayerSearchResult,
  OpenDotaRecentMatch,
} from '../types/matches';
import { PullToRefresh } from './PullToRefresh';

const MatchDetailView = lazy(() =>
  import('./MatchDetailView').then((m) => ({ default: m.MatchDetailView })),
);
const MatchPoster = lazy(() =>
  import('./MatchPoster').then((m) => ({ default: m.MatchPoster })),
);
const MatchStoryPoster = lazy(() =>
  import('./MatchStoryPoster').then((m) => ({ default: m.MatchStoryPoster })),
);

interface MatchesViewProps {
  myProfile: MyDotaProfileState;
  datasetHeroes?: HeroBuild[] | null;
  initialMatchId?: number | null;
  initialPlayerId?: number | null;
  posterMode?: boolean;
  online: boolean;
  onActiveMatchChange?: (matchId: number | null) => void;
  onPosterModeChange?: (open: boolean) => void;
  onSelectHeroSlug?: (shortName: string) => void;
  onToast: (message: string) => void;
}

const BROADCAST_WIDTH = 1600;
const BROADCAST_HEIGHT = 900;
const STORY_WIDTH = 1080;
const STORY_HEIGHT = 1920;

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

export const MatchesView = memo(function MatchesView({
  myProfile,
  datasetHeroes,
  initialMatchId,
  initialPlayerId,
  posterMode = false,
  online,
  onActiveMatchChange,
  onPosterModeChange,
  onSelectHeroSlug,
  onToast,
}: MatchesViewProps) {
  const { lang, isFa, t } = useI18n();

  const [constants, setConstants] = useState<OpenDotaConstants>(() =>
    getDefaultConstants(),
  );
  const [cachedMatches, setCachedMatches] = useState<CachedMatchEntry[]>(() =>
    listCachedMatches(),
  );

  // First-time onboarding input (or Change My Account input)
  const [setupInput, setSetupInput] = useState('');
  const [setupOpen, setSetupOpen] = useState(false);
  const [setupResults, setSetupResults] = useState<
    OpenDotaPlayerSearchResult[] | null
  >(null);

  // Separate Lookup Search (Match ID or Other Players — never overwrites My Account!)
  const [lookupOpen, setLookupOpen] = useState(false);
  const [lookupInput, setLookupInput] = useState('');
  const [lookupResults, setLookupResults] = useState<
    OpenDotaPlayerSearchResult[] | null
  >(null);

  // Viewing another player temporarily (null = viewing MY account!)
  const [otherProfile, setOtherProfile] =
    useState<OpenDotaPlayerProfile | null>(null);
  const [otherMatches, setOtherMatches] = useState<OpenDotaRecentMatch[]>([]);
  const [otherFromCache, setOtherFromCache] = useState(false);

  // Active Match Poster state
  const [activeMatch, setActiveMatch] = useState<OpenDotaMatchDetail | null>(
    null,
  );
  const [activeMatchFromCache, setActiveMatchFromCache] = useState(false);
  const [posterStyle, setPosterStyle] = useState<MatchPosterStyle>('broadcast');
  const [storyPlayerSlot, setStoryPlayerSlot] = useState<number>(0);

  const [loadingState, setLoadingState] = useState<
    null | 'search' | 'player' | 'match'
  >(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [zoomed, setZoomed] = useState(false);
  const [exporting, setExporting] = useState<null | 'download' | 'share'>(null);

  const previewContainerRef = useRef<HTMLDivElement | null>(null);
  const posterRef = useRef<HTMLDivElement | null>(null);
  const [containerWidth, setContainerWidth] = useState(366);
  const matchReqSeqRef = useRef(0);
  const playerReqSeqRef = useRef(0);

  // Load OpenDota constants once
  useEffect(() => {
    let active = true;
    void getOpenDotaConstants().then((loaded) => {
      if (active) setConstants(loaded);
    });
    return () => {
      active = false;
    };
  }, []);

  // AUTO-REFRESH saved account every time the user opens Match History (unless looking up another player/match)
  const refreshMyProfileRef = useRef(myProfile.refreshMyProfile);
  refreshMyProfileRef.current = myProfile.refreshMyProfile;
  useEffect(() => {
    if (myProfile.myAccount && online && !initialPlayerId && !initialMatchId) {
      void refreshMyProfileRef.current();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Measure poster preview container inner width synchronously before paint
  useLayoutEffect(() => {
    const el = previewContainerRef.current;
    if (!el) return;
    const update = () => {
      const w = Math.floor(el.clientWidth);
      if (w > 0) setContainerWidth(w);
    };
    update();
    const rafId = window.requestAnimationFrame(update);
    window.addEventListener('resize', update);
    if (typeof ResizeObserver !== 'undefined') {
      const obs = new ResizeObserver((entries) => {
        const entryWidth = entries[0]?.contentRect?.width;
        if (entryWidth && entryWidth > 0) {
          setContainerWidth(Math.floor(entryWidth));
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
  }, [activeMatch, posterMode, zoomed, posterStyle]);

  const parsedLookup = useMemo(
    () => parseUnifiedSearch(lookupInput),
    [lookupInput],
  );

  const openMatchById = useCallback(
    async (
      matchId: number,
      hintAverageRank?: number | null,
      preservePosterMode = false,
    ) => {
      const reqId = ++matchReqSeqRef.current;
      playerReqSeqRef.current += 1;
      const preferredId =
        otherProfile?.account_id ?? myProfile.myAccount?.accountId ?? null;

      setLoadingState('match');
      setErrorMsg(null);
      try {
        const result = await fetchMatchDetail(matchId, hintAverageRank);
        if (reqId !== matchReqSeqRef.current) return;
        setActiveMatch(result.match);
        setActiveMatchFromCache(result.fromCache);
        setStoryPlayerSlot(pickDefaultStorySlot(result.match, preferredId));
        setCachedMatches(listCachedMatches());
        setZoomed(false);
        if (!preservePosterMode) {
          onPosterModeChange?.(false);
        }
        onActiveMatchChange?.(result.match.match_id);
        window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
      } catch (err) {
        if (reqId !== matchReqSeqRef.current) return;
        const msg =
          err instanceof Error && err.message === 'MATCH_NOT_FOUND'
            ? t.matchNotFound(matchId)
            : online
              ? t.openDotaRequestFailed
              : t.matchOfflineUnavailable;
        setErrorMsg(msg);
      } finally {
        if (reqId === matchReqSeqRef.current) {
          setLoadingState(null);
        }
      }
    },
    [
      myProfile.myAccount?.accountId,
      onActiveMatchChange,
      onPosterModeChange,
      online,
      otherProfile?.account_id,
      t,
    ],
  );

  const loadOtherPlayerById = useCallback(
    async (accountId: number) => {
      const reqId = ++playerReqSeqRef.current;
      matchReqSeqRef.current += 1;

      // If looking up our own account, simply return to My Matches & refresh!
      if (myProfile.myAccount?.accountId === accountId) {
        setOtherProfile(null);
        setOtherMatches([]);
        setLookupResults(null);
        setLookupOpen(false);
        setLoadingState(null);
        void myProfile.refreshMyProfile();
        return;
      }

      setLoadingState('player');
      setErrorMsg(null);
      setLookupResults(null);
      setActiveMatch(null);
      onActiveMatchChange?.(null);

      try {
        const bundle = await fetchPlayerProfileAndMatches(accountId);
        if (reqId !== playerReqSeqRef.current) return;
        setOtherProfile(bundle.profile);
        setOtherMatches(bundle.recentMatches);
        setOtherFromCache(Boolean(bundle.fromCache));
        setLookupOpen(false);
      } catch {
        if (reqId !== playerReqSeqRef.current) return;
        setErrorMsg(
          online ? t.openDotaRequestFailed : t.matchOfflineUnavailable,
        );
      } finally {
        if (reqId === playerReqSeqRef.current) {
          setLoadingState(null);
        }
      }
    },
    [myProfile, onActiveMatchChange, online, t],
  );

  // Sync deep link (#match/{id}) or direct Match ID opened from Home Search
  useEffect(() => {
    if (initialMatchId) {
      if (activeMatch?.match_id !== initialMatchId) {
        void openMatchById(initialMatchId);
      }
    } else {
      matchReqSeqRef.current += 1;
      setLoadingState((prev) => (prev === 'match' ? null : prev));
      if (activeMatch) {
        setActiveMatch(null);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialMatchId]);

  // Cancel any in-flight match/player requests on unmount
  useEffect(() => {
    return () => {
      matchReqSeqRef.current += 1;
      playerReqSeqRef.current += 1;
    };
  }, []);

  // Sync direct Player ID opened from Home Universal Search
  useEffect(() => {
    if (initialPlayerId && !initialMatchId) {
      void loadOtherPlayerById(initialPlayerId);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialPlayerId]);

  const handleSetupSubmit = async () => {
    const parsed = parseUnifiedSearch(setupInput);
    if (parsed.kind === 'empty') return;
    setErrorMsg(null);
    setSetupResults(null);

    if (parsed.kind === 'player' || parsed.kind === 'match') {
      setLoadingState('player');
      const ok = await myProfile.connectAccount(parsed.id);
      setLoadingState(null);
      if (ok) {
        setSetupInput('');
        setSetupOpen(false);
        setOtherProfile(null);
        onToast(t.pinnedIdToast);
      } else {
        setErrorMsg(
          online ? t.openDotaRequestFailed : t.matchOfflineUnavailable,
        );
      }
      return;
    }

    setLoadingState('search');
    try {
      const results = await searchPlayersByName(parsed.query);
      setSetupResults(results);
      if (results.length === 0) {
        setErrorMsg(t.noPlayersFound(parsed.query));
      }
    } catch {
      setErrorMsg(online ? t.openDotaRequestFailed : t.matchOfflineUnavailable);
    } finally {
      setLoadingState(null);
    }
  };

  const handleSelectSetupPlayer = async (accountId: number) => {
    setLoadingState('player');
    setErrorMsg(null);
    const ok = await myProfile.connectAccount(accountId);
    setLoadingState(null);
    if (ok) {
      setSetupResults(null);
      setSetupInput('');
      setSetupOpen(false);
      setOtherProfile(null);
      onToast(t.pinnedIdToast);
    } else {
      setErrorMsg(online ? t.openDotaRequestFailed : t.matchOfflineUnavailable);
    }
  };

  const handleSubmitLookup = async (forcedKind?: 'player' | 'match') => {
    const parsed = parseUnifiedSearch(lookupInput);
    if (parsed.kind === 'empty') return;
    setErrorMsg(null);

    if (
      forcedKind === 'match' &&
      (parsed.kind === 'match' || parsed.kind === 'player')
    ) {
      await openMatchById(parsed.id);
      return;
    }
    if (
      forcedKind === 'player' &&
      (parsed.kind === 'match' || parsed.kind === 'player')
    ) {
      await loadOtherPlayerById(parsed.id);
      return;
    }
    if (parsed.kind === 'match') {
      await openMatchById(parsed.id);
      return;
    }
    if (parsed.kind === 'player') {
      await loadOtherPlayerById(parsed.id);
      return;
    }

    setLoadingState('search');
    try {
      const results = await searchPlayersByName(parsed.query);
      setLookupResults(results);
      if (results.length === 0) {
        setErrorMsg(t.noPlayersFound(parsed.query));
      }
    } catch {
      setErrorMsg(online ? t.openDotaRequestFailed : t.matchOfflineUnavailable);
    } finally {
      setLoadingState(null);
    }
  };

  const displayedProfile = otherProfile ?? myProfile.profile;
  const displayedMatches = otherProfile ? otherMatches : myProfile.recentMatches;
  const displayedFromCache = otherProfile ? otherFromCache : myProfile.fromCache;
  const isViewingOther = Boolean(otherProfile);

  const handleExportCsv = async () => {
    if (!displayedProfile || displayedMatches.length === 0) return;
    try {
      const result = await exportRecentMatchesCsv(
        displayedMatches,
        displayedProfile.account_id,
        (heroId) => resolveHeroMeta(heroId, datasetHeroes, constants).name,
      );
      onToast(
        result === 'copied'
          ? t.csvCopiedToast
          : t.csvExportedToast(displayedMatches.length),
      );
    } catch {
      onToast(t.exportFailedToast);
    }
  };

  const renderPosterDataUrl = async (): Promise<string> => {
    const node = posterRef.current;
    if (!node) throw new Error('Poster not mounted');
    const [{ toPng }] = await Promise.all([
      import('html-to-image'),
      waitForPosterImages(node),
    ]);
    const isStory = posterStyle === 'story';
    const w = isStory ? STORY_WIDTH : BROADCAST_WIDTH;
    const h = isStory ? STORY_HEIGHT : BROADCAST_HEIGHT;
    const ratio = isStory ? 1.5 : 2;
    return toPng(node, {
      pixelRatio: ratio,
      width: w,
      height: h,
      canvasWidth: Math.round(w * ratio),
      canvasHeight: Math.round(h * ratio),
      backgroundColor: isStory ? '#080B11' : '#0B0E14',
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
      const suffix = posterStyle === 'story' ? '-story' : '';
      const filename = `match-${activeMatch.match_id}${suffix}.png`;

      if (isNativeApp()) {
        const res = await savePosterToGalleryNative(dataUrl, filename);
        if (res.saved) {
          onToast(t.posterSavedGalleryToast);
          return;
        }
      }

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
      const suffix = posterStyle === 'story' ? '-story' : '';
      const filename = `match-${activeMatch.match_id}${suffix}.png`;
      const title = `Dota 2 Match #${activeMatch.match_id}`;
      const summaryText = `Dota 2 Match #${activeMatch.match_id} — ${
        activeMatch.radiant_win ? 'Radiant' : 'Dire'
      } Victory (${activeMatch.radiant_score}–${activeMatch.dire_score}, ${formatMatchDuration(
        activeMatch.duration,
      )})`;

      if (isNativeApp()) {
        const res = await sharePosterNative(
          dataUrl,
          filename,
          title,
          summaryText,
        );
        if (res.shared) {
          onToast(t.posterSharedToast);
          return;
        }
      }

      const blob = dataUrlToBlob(dataUrl);
      const file = new File([blob], filename, { type: 'image/png' });

      if (
        typeof navigator.share === 'function' &&
        typeof navigator.canShare === 'function' &&
        navigator.canShare({ files: [file] })
      ) {
        await navigator.share({
          title,
          text: summaryText,
          files: [file],
        });
        onToast(t.posterSharedToast);
        return;
      }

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
      if (err instanceof DOMException && err.name === 'AbortError') {
        return;
      }
      console.error('Poster share failed:', err);
      onToast(t.exportFailedToast);
    } finally {
      setExporting(null);
    }
  };

  // ==================== INTERACTIVE POST-MATCH VIEW (DEFAULT ON MATCH TAP) ====================
  if (activeMatch && !posterMode) {
    return (
      <Suspense
        fallback={
          <div className="max-w-5xl mx-auto px-3 py-4 space-y-3 animate-pulse">
            <div className="h-28 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-subtle)]" />
            <div className="h-64 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-subtle)]" />
          </div>
        }
      >
        <MatchDetailView
          key={activeMatch.match_id}
          match={activeMatch}
          fromCache={activeMatchFromCache}
          datasetHeroes={datasetHeroes}
          constants={constants}
          highlightAccountId={
            displayedProfile?.account_id ??
            myProfile.myAccount?.accountId ??
            null
          }
          online={online}
          refreshing={loadingState === 'match'}
          onRefreshMatch={() =>
            void openMatchById(
              activeMatch.match_id,
              activeMatch.average_rank,
              false,
            )
          }
          onOpenPoster={(style, storySlot) => {
            setPosterStyle(style);
            if (typeof storySlot === 'number') {
              setStoryPlayerSlot(storySlot);
            }
            setZoomed(false);
            onPosterModeChange?.(true);
            window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
          }}
          onSelectHeroSlug={onSelectHeroSlug}
          onInspectPlayer={(accountId) => {
            onPosterModeChange?.(false);
            void loadOtherPlayerById(accountId);
          }}
          onToast={onToast}
        />
      </Suspense>
    );
  }

  // ==================== MATCH POSTER STUDIO (BROADCAST 16:9 + STORY 9:16 PNG) ====================
  if (activeMatch && posterMode) {
    const isStory = posterStyle === 'story';
    const canvasW = isStory ? STORY_WIDTH : BROADCAST_WIDTH;
    const canvasH = isStory ? STORY_HEIGHT : BROADCAST_HEIGHT;
    const fitScale = Math.min(1, Math.max(0.18, containerWidth / canvasW));
    const activeScale = zoomed ? Math.max(fitScale, isStory ? 0.65 : 1) : fitScale;
    const scaledWidth = Math.round(canvasW * activeScale);
    const scaledHeight = Math.round(canvasH * activeScale);

    const storyPlayers = activeMatch.players
      .slice()
      .sort((a, b) => a.player_slot - b.player_slot)
      .map((p) => ({
        slot: p.player_slot,
        isRadiant: isRadiantSlot(p.player_slot),
        name: (p.personaname || p.name || '').trim() || 'Private',
        hero: resolveHeroMeta(p.hero_id, datasetHeroes, constants),
      }));

    return (
      <div className="max-w-5xl mx-auto px-3 pt-2.5 pb-22 space-y-2.5">
        {/* Top Action Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="min-w-0 flex items-center gap-1.5">
            <span
              dir="ltr"
              className="text-xs font-extrabold text-[var(--text-primary)] tabular-nums truncate"
            >
              #{activeMatch.match_id}
            </span>
            {activeMatchFromCache && (
              <span className="px-1.5 py-0.5 rounded bg-[var(--bg-inset)] border border-[var(--border-subtle)] text-[9.5px] font-semibold text-[var(--text-secondary)]">
                {t.offline}
              </span>
            )}
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {!isStory && (
              <button
                type="button"
                onClick={() => setZoomed((prev) => !prev)}
                className="h-9 px-2.5 rounded-xl bg-[var(--bg-card)] border border-[var(--border-subtle)] text-xs font-bold text-[var(--text-primary)] hover:border-[var(--border-strong)] flex items-center gap-1.5 active:scale-95 transition-transform"
              >
                {zoomed ? (
                  <>
                    <Minimize2 className="w-3.5 h-3.5 text-[var(--info)]" />
                    <span>{t.fitPosterBtn}</span>
                  </>
                ) : (
                  <>
                    <Maximize2 className="w-3.5 h-3.5 text-[var(--info)]" />
                    <span>{t.zoomPosterBtn}</span>
                  </>
                )}
              </button>
            )}

            <button
              type="button"
              onClick={() => void handleDownloadPoster()}
              disabled={Boolean(exporting)}
              className="h-9 px-3 rounded-xl bg-[var(--win-soft)] border border-[var(--win-border)] text-xs font-extrabold text-[var(--win)] disabled:opacity-50 flex items-center gap-1.5 active:scale-95 transition-transform"
            >
              {exporting === 'download' ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Download className="w-3.5 h-3.5" />
              )}
              <span>
                {exporting === 'download' ? t.exportingPngBtn : t.downloadPngBtn}
              </span>
            </button>

            <button
              type="button"
              onClick={() => void handleSharePoster()}
              disabled={Boolean(exporting)}
              aria-label={t.sharePosterBtn}
              className="h-9 px-2.5 rounded-xl bg-[var(--bg-card)] border border-[var(--border-subtle)] text-xs font-bold text-[var(--text-primary)] hover:border-[var(--border-strong)] disabled:opacity-50 flex items-center gap-1.5 active:scale-95 transition-transform"
            >
              {exporting === 'share' ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Share2 className="w-3.5 h-3.5 text-[var(--accent)]" />
              )}
              <span className="hidden sm:inline">{t.sharePosterBtn}</span>
            </button>
          </div>
        </div>

        {/* Poster Style Switcher: Broadcast 16:9 vs Instagram Story 9:16 */}
        <div
          role="tablist"
          aria-label="Poster format"
          className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-[var(--bg-inset)] border border-[var(--border-subtle)]"
        >
          <button
            type="button"
            role="tab"
            aria-selected={posterStyle === 'broadcast'}
            onClick={() => {
              setPosterStyle('broadcast');
              setZoomed(false);
            }}
            className={`h-8.5 rounded-lg text-xs font-extrabold flex items-center justify-center gap-1.5 transition-all ${
              posterStyle === 'broadcast'
                ? 'bg-[var(--accent)] text-[var(--accent-on)] shadow-xs'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <Monitor className="w-3.5 h-3.5" />
            <span>{t.posterStyleBroadcast}</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={posterStyle === 'story'}
            onClick={() => {
              setPosterStyle('story');
              setZoomed(false);
            }}
            className={`h-8.5 rounded-lg text-xs font-extrabold flex items-center justify-center gap-1.5 transition-all ${
              posterStyle === 'story'
                ? 'bg-[var(--accent)] text-[var(--accent-on)] shadow-xs'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <Smartphone className="w-3.5 h-3.5" />
            <span>{t.posterStyleStory}</span>
          </button>
        </div>

        {/* Spotlight Player Selector (only in Story 9:16 mode) */}
        {isStory && (
          <div className="rounded-xl bg-[var(--bg-card)] border border-[var(--border-subtle)] px-2.5 py-2 space-y-1.5">
            <div className="flex items-center justify-between text-[10.5px] font-bold text-[var(--text-secondary)]">
              <span>{t.posterSelectPlayerLabel}</span>
              <span dir="ltr" className="text-[var(--text-primary)]">
                {storyPlayers.find((p) => p.slot === storyPlayerSlot)?.hero.name}
              </span>
            </div>
            <div
              dir="ltr"
              className="grid grid-cols-5 sm:grid-cols-10 gap-1"
            >
              {storyPlayers.map((p) => {
                const active = p.slot === storyPlayerSlot;
                return (
                  <button
                    key={p.slot}
                    type="button"
                    onClick={() => setStoryPlayerSlot(p.slot)}
                    title={`${p.hero.name} (${p.name})`}
                    className={`relative aspect-[16/10] rounded-md overflow-hidden border-2 transition-transform active:scale-95 ${
                      active
                        ? 'border-[var(--accent)] ring-1 ring-[var(--accent)] scale-[1.03]'
                        : p.isRadiant
                          ? 'border-[#22C55E]/40 opacity-75 hover:opacity-100'
                          : 'border-[#EF4444]/40 opacity-75 hover:opacity-100'
                    }`}
                  >
                    <img
                      src={p.hero.iconUrl}
                      alt={p.hero.name}
                      className="w-full h-full object-cover"
                    />
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Responsive Scaled Poster Stage */}
        <div className={isStory ? 'max-w-[390px] mx-auto w-full' : 'w-full'}>
          <div
            ref={previewContainerRef}
            className={`w-full rounded-2xl bg-[#080B11] border border-[var(--border-strong)] shadow-2xl ${
              zoomed ? 'overflow-x-auto' : 'overflow-hidden'
            }`}
          >
            <div
              style={{
                width: zoomed ? scaledWidth : containerWidth,
                height: scaledHeight,
                position: 'relative',
                overflow: 'hidden',
              }}
            >
              <div
                style={{
                  width: canvasW,
                  height: canvasH,
                  transform: `scale(${activeScale})`,
                  transformOrigin: 'top left',
                  position: 'absolute',
                  top: 0,
                  left: 0,
                }}
              >
                <Suspense
                  fallback={
                    <div
                      style={{ width: canvasW, height: canvasH }}
                      className="bg-[#0B0E14] flex items-center justify-center"
                    >
                      <Loader2 className="w-12 h-12 text-[var(--accent)] animate-spin" />
                    </div>
                  }
                >
                  {isStory ? (
                    <MatchStoryPoster
                      key={`${activeMatch.match_id}-story`}
                      ref={posterRef}
                      match={activeMatch}
                      spotlightPlayerSlot={storyPlayerSlot}
                      datasetHeroes={datasetHeroes}
                      constants={constants}
                    />
                  ) : (
                    <MatchPoster
                      key={`${activeMatch.match_id}-broadcast`}
                      ref={posterRef}
                      match={activeMatch}
                      datasetHeroes={datasetHeroes}
                      constants={constants}
                      highlightAccountId={
                        displayedProfile?.account_id ??
                        myProfile.myAccount?.accountId ??
                        null
                      }
                    />
                  )}
                </Suspense>
              </div>
            </div>
          </div>
        </div>

        {/* Preview Footer Hint */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-[11px] text-[var(--text-secondary)]">
          <span>
            {isStory
              ? t.posterStoryHint
              : zoomed
                ? t.posterZoomHint
                : t.posterFitHint}
          </span>
          <span dir="ltr" className="tabular-nums text-[var(--text-muted)]">
            {isStory ? '1620 × 2880 PNG (9:16 HD)' : '3200 × 1800 PNG (16:9 HD)'}
          </span>
        </div>
      </div>
    );
  }

  // ==================== MATCHES MAIN VIEW (MY ACCOUNT FIRST + LOOKUP SEARCH) ====================
  const needsOnboarding = !myProfile.myAccount && !otherProfile;

  const handlePullRefresh = useCallback(async () => {
    if (otherProfile) {
      await loadOtherPlayerById(otherProfile.account_id);
      return;
    }
    if (myProfile.myAccount) {
      await myProfile.refreshMyProfile();
    }
  }, [loadOtherPlayerById, myProfile, otherProfile]);

  return (
    <PullToRefresh onRefresh={handlePullRefresh}>
    <div className="max-w-5xl mx-auto px-3 pt-3 pb-22 space-y-3">
      {/* 1. First-Time Account Setup OR Change My Account Drawer */}
      {(needsOnboarding || setupOpen) && (
        <section className="rounded-2xl bg-[var(--bg-card)] border border-[var(--accent-border)] stash-card-shadow p-3.5 space-y-3">
          <div className="flex items-start justify-between gap-2">
            <div className="space-y-0.5">
              <h2 className="text-sm font-extrabold text-[var(--text-primary)] flex items-center gap-1.5">
                <UserCheck className="w-4 h-4 text-[var(--accent)]" />
                <span>{t.matchesSetupTitle}</span>
              </h2>
              <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                {t.matchesSetupDesc}
              </p>
            </div>
            {setupOpen && (
              <button
                type="button"
                onClick={() => {
                  setSetupOpen(false);
                  setSetupResults(null);
                }}
                className="w-7 h-7 rounded-lg bg-[var(--bg-inset)] text-[var(--text-secondary)] flex items-center justify-center shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void handleSetupSubmit();
            }}
            className="flex items-center gap-1.5"
          >
            <input
              type="text"
              value={setupInput}
              onChange={(e) => setSetupInput(e.target.value)}
              placeholder={t.matchesSetupPlaceholder}
              autoComplete="off"
              spellCheck={false}
              className="flex-1 min-w-0 h-10 px-3 rounded-xl bg-[var(--bg-inset)] border border-[var(--border-strong)] text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent-border)]"
            />
            <button
              type="submit"
              disabled={Boolean(loadingState) || !setupInput.trim()}
              className="h-10 px-3.5 rounded-xl bg-[var(--accent)] text-xs font-extrabold text-[var(--accent-on)] disabled:opacity-45 shrink-0 flex items-center gap-1.5 active:scale-95 transition-transform"
            >
              {loadingState ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <span>{t.matchesSetupBtn}</span>
              )}
            </button>
          </form>

          {setupResults && setupResults.length > 0 && (
            <div className="space-y-1.5 pt-1">
              {setupResults.slice(0, 6).map((p) => (
                <button
                  key={p.account_id}
                  type="button"
                  onClick={() => void handleSelectSetupPlayer(p.account_id)}
                  className="w-full rounded-xl bg-[var(--bg-inset)] border border-[var(--border-subtle)] hover:border-[var(--accent-border)] px-2.5 py-2 flex items-center gap-2.5 text-start"
                >
                  <div className="w-8 h-8 rounded-lg overflow-hidden bg-[var(--bg-elevated)] shrink-0 flex items-center justify-center">
                    {p.avatarfull ? (
                      <img
                        src={p.avatarfull}
                        alt={p.personaname}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <User className="w-4 h-4 text-[var(--text-muted)]" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-bold text-[var(--text-primary)] truncate">
                      {p.personaname}
                    </div>
                    <div dir="ltr" className="text-[10.5px] text-[var(--text-muted)] tabular-nums">
                      ID #{p.account_id}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          )}

          {/* Quick Action: Search Match ID or Another Player */}
          <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-[var(--border-subtle)]">
            <button
              type="button"
              onClick={() => setLookupOpen((v) => !v)}
              className="h-8 px-3 rounded-xl bg-[var(--bg-inset)] border border-[var(--border-subtle)] text-xs font-bold text-[var(--text-primary)] flex items-center gap-1.5 active:scale-95 transition-transform"
            >
              <Search className="w-3.5 h-3.5 text-[var(--accent)]" />
              <span>{t.matchesLookupTitle}</span>
            </button>
          </div>
        </section>
      )}

      {/* 2. Top Action Strip for Saved Account (or Viewing Other Player Banner) */}
      {displayedProfile && !setupOpen && (
        <section className="space-y-2">
          {isViewingOther && myProfile.myAccount && (
            <div className="rounded-xl bg-[var(--accent-soft)] border border-[var(--accent-border)] px-3 py-2 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => {
                  playerReqSeqRef.current += 1;
                  setOtherProfile(null);
                  setOtherMatches([]);
                }}
                className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[var(--accent-text)]"
              >
                {isFa ? (
                  <ArrowRight className="w-3.5 h-3.5" />
                ) : (
                  <ArrowLeft className="w-3.5 h-3.5" />
                )}
                <span>{t.matchesBackToMineBtn}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  void myProfile
                    .connectAccount(displayedProfile.account_id)
                    .then((ok) => {
                      if (ok) {
                        setOtherProfile(null);
                        onToast(t.pinnedIdToast);
                      }
                    });
                }}
                className="px-2.5 py-1 rounded-lg bg-[var(--bg-card)] border border-[var(--accent-border)] text-[10.5px] font-bold text-[var(--text-primary)]"
              >
                {t.matchesSetAsMineBtn}
              </button>
            </div>
          )}

          <div className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-subtle)] stash-card-shadow p-3 flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-11 h-11 rounded-xl overflow-hidden bg-[var(--bg-inset)] border border-[var(--border-subtle)] shrink-0 flex items-center justify-center">
                {displayedProfile.avatarfull ? (
                  <img
                    src={displayedProfile.avatarfull}
                    alt={displayedProfile.personaname}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <User className="w-5 h-5 text-[var(--text-muted)]" />
                )}
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <h2 className="text-sm font-extrabold text-[var(--text-primary)] truncate">
                    {displayedProfile.personaname}
                  </h2>
                  {displayedProfile.rank_tier && (
                    <span
                      dir="ltr"
                      className="px-1.5 py-0.5 rounded text-[10px] font-bold border shrink-0"
                      style={{
                        borderColor: `${formatRankTier(displayedProfile.rank_tier).accent}50`,
                        backgroundColor: `${formatRankTier(displayedProfile.rank_tier).accent}18`,
                        color: formatRankTier(displayedProfile.rank_tier).accent,
                      }}
                    >
                      {formatRankTier(displayedProfile.rank_tier).label}
                    </span>
                  )}
                </div>
                <div className="text-[11px] text-[var(--text-secondary)] tabular-nums flex items-center gap-1.5">
                  <span dir="ltr">#{displayedProfile.account_id}</span>
                  {!isViewingOther && myProfile.syncing && (
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold text-[var(--accent-text)]">
                      <Loader2 className="w-2.5 h-2.5 animate-spin" />
                      <span>{t.matchesAutoUpdating}</span>
                    </span>
                  )}
                  {displayedFromCache && !myProfile.syncing && (
                    <span className="px-1.5 py-0.5 rounded bg-[var(--bg-inset)] text-[9.5px]">
                      {t.offline}
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => setLookupOpen((v) => !v)}
                className={`h-8 px-2.5 rounded-xl border text-xs font-bold flex items-center gap-1.5 active:scale-95 transition-transform ${
                  lookupOpen
                    ? 'bg-[var(--accent)] border-[var(--accent)] text-[var(--accent-on)]'
                    : 'bg-[var(--bg-inset)] border-[var(--border-subtle)] text-[var(--text-primary)] hover:border-[var(--border-strong)]'
                }`}
              >
                <Search className="w-3.5 h-3.5" />
                <span>{t.matchesSearchToggleBtn}</span>
              </button>

              {!isViewingOther && (
                <>
                  <button
                    type="button"
                    onClick={() => void myProfile.refreshMyProfile()}
                    disabled={myProfile.syncing}
                    aria-label={t.refreshAria}
                    className="w-8 h-8 rounded-xl bg-[var(--bg-inset)] border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] flex items-center justify-center active:scale-95 transition-transform disabled:opacity-50"
                  >
                    <RefreshCw
                      className={`w-3.5 h-3.5 ${myProfile.syncing ? 'animate-spin text-[var(--accent)]' : ''}`}
                    />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSetupOpen(true);
                      setSetupResults(null);
                    }}
                    aria-label={t.homeSwitchAccount}
                    title={t.homeSwitchAccount}
                    className="w-8 h-8 rounded-xl bg-[var(--bg-inset)] border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] flex items-center justify-center active:scale-95 transition-transform"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                </>
              )}

              {displayedMatches.length > 0 && (
                <button
                  type="button"
                  onClick={() => void handleExportCsv()}
                  aria-label={t.exportCsvBtn}
                  title={t.exportCsvBtn}
                  className="w-8 h-8 rounded-xl bg-[var(--bg-inset)] border border-[var(--border-subtle)] text-[var(--win)] hover:border-[var(--border-strong)] flex items-center justify-center active:scale-95 transition-transform"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        </section>
      )}

      {/* 3. Separate Lookup Search Panel (Match ID or Another Player + Demo Match) */}
      {lookupOpen && (
        <section className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-strong)] stash-card-shadow p-3 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-[var(--text-secondary)]">
              {t.matchesLookupTitle}
            </span>
            <button
              type="button"
              onClick={() => setLookupOpen(false)}
              className="w-6 h-6 rounded-md text-[var(--text-secondary)] hover:text-[var(--text-primary)] flex items-center justify-center"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void handleSubmitLookup();
            }}
            className="flex items-center gap-1.5"
          >
            <div className="relative flex-1 min-w-0">
              <Search className="w-4 h-4 text-[var(--text-muted)] absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={lookupInput}
                onChange={(e) => setLookupInput(e.target.value)}
                placeholder={t.matchSearchPlaceholder}
                aria-label={t.matchSearchAria}
                autoFocus
                autoComplete="off"
                spellCheck={false}
                className="w-full h-9.5 ps-9 pe-8 rounded-xl bg-[var(--bg-inset)] border border-[var(--border-strong)] text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent-border)]"
              />
              {lookupInput && (
                <button
                  type="button"
                  onClick={() => {
                    setLookupInput('');
                    setErrorMsg(null);
                  }}
                  aria-label={t.clearSearch}
                  className="absolute end-1.5 top-1/2 -translate-y-1/2 w-6 h-6 flex items-center justify-center rounded-md text-[var(--text-secondary)]"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <button
              type="submit"
              disabled={Boolean(loadingState) || parsedLookup.kind === 'empty'}
              className="h-9.5 px-3 rounded-xl bg-[var(--accent)] text-xs font-extrabold text-[var(--accent-on)] disabled:opacity-45 shrink-0"
            >
              {t.matchSearchBtn}
            </button>
          </form>

          {(parsedLookup.kind === 'player' || parsedLookup.kind === 'match') && (
            <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-[var(--text-secondary)]">
              <span>
                {parsedLookup.kind === 'match'
                  ? t.detectedMatchId(parsedLookup.id)
                  : t.detectedFriendId(parsedLookup.id)}
              </span>
              <button
                type="button"
                onClick={() =>
                  void handleSubmitLookup(
                    parsedLookup.kind === 'match' ? 'player' : 'match',
                  )
                }
                className="px-2 py-0.5 rounded-md bg-[var(--bg-inset)] border border-[var(--border-subtle)] text-[10.5px] font-semibold text-[var(--text-primary)]"
              >
                {parsedLookup.kind === 'match'
                  ? t.tryAsFriendId
                  : t.tryAsMatchId}
              </button>
            </div>
          )}

        </section>
      )}

      {/* Error Banner */}
      {errorMsg && (
        <div className="rounded-xl bg-[var(--loss-soft)] border border-[var(--loss-border)] px-3 py-2.5 flex items-center gap-2 text-xs text-[var(--loss)]">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Loading Indicator */}
      {loadingState && (
        <div className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-subtle)] py-10 flex flex-col items-center justify-center gap-2.5 text-xs text-[var(--text-secondary)]">
          <Loader2 className="w-6 h-6 text-[var(--accent)] animate-spin" />
          <span>
            {loadingState === 'match'
              ? t.loadingMatchPoster
              : loadingState === 'player'
                ? t.loadingPlayerHistory
                : t.searchingPlayers}
          </span>
        </div>
      )}

      {/* Player Lookup Results */}
      {!loadingState && lookupResults && lookupResults.length > 0 && (
        <section className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-subtle)] stash-card-shadow p-3 space-y-2">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-bold uppercase tracking-wider text-[var(--text-primary)] flex items-center gap-1.5">
              <User className="w-3.5 h-3.5 text-[var(--accent)]" />
              <span>{t.playerResultsTitle(lookupResults.length)}</span>
            </h2>
            <button
              type="button"
              onClick={() => setLookupResults(null)}
              className="text-[11px] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            >
              {t.clearSearch}
            </button>
          </div>

          <div className="space-y-1.5">
            {lookupResults.map((p) => (
              <button
                key={p.account_id}
                type="button"
                onClick={() => void loadOtherPlayerById(p.account_id)}
                className="w-full rounded-xl bg-[var(--bg-inset)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] px-2.5 py-2 flex items-center gap-2.5 text-start active:scale-[0.99] transition-transform"
              >
                <div className="w-9 h-9 rounded-lg overflow-hidden bg-[var(--bg-elevated)] border border-[var(--border-subtle)] shrink-0 flex items-center justify-center">
                  {p.avatarfull ? (
                    <img
                      src={p.avatarfull}
                      alt={p.personaname}
                      loading="lazy"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <User className="w-4 h-4 text-[var(--text-muted)]" />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-xs font-bold text-[var(--text-primary)] truncate">
                    {p.personaname}
                  </div>
                  <div className="text-[10.5px] text-[var(--text-secondary)] tabular-nums">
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

      {/* Recent Matches List (or Private Profile Hint) */}
      {!loadingState && displayedProfile && (
        <section className="space-y-2">
          {displayedMatches.length === 0 && !myProfile.syncing ? (
            <div className="rounded-2xl bg-[var(--bg-card)] border border-[var(--warn-border)] p-4 space-y-2.5">
              <div className="flex items-center gap-2 text-[var(--warn)]">
                <ShieldAlert className="w-5 h-5 shrink-0" />
                <h3 className="text-sm font-bold">{t.noPublicMatchesTitle}</h3>
              </div>
              <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                {t.noPublicMatchesHint}
              </p>
              <div className="rounded-xl bg-[var(--bg-inset)] border border-[var(--border-subtle)] px-3 py-2 text-xs font-semibold text-[var(--accent-text)]">
                {t.exposePublicDataSteps}
              </div>
            </div>
          ) : displayedMatches.length > 0 ? (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between px-1 text-[11px] text-[var(--text-secondary)]">
                <span className="font-bold uppercase tracking-wider text-[var(--text-primary)] flex items-center gap-1.5">
                  <History className="w-3.5 h-3.5 text-[var(--accent)]" />
                  <span>{t.recentMatchesTitle(displayedMatches.length)}</span>
                </span>
                <span>{t.tapMatchForPoster}</span>
              </div>

              {displayedMatches.map((m) => {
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
                    className="match-row-perf w-full rounded-xl bg-[var(--bg-card)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] stash-card-shadow px-2.5 py-2 flex items-center gap-2.5 text-start active:scale-[0.99] transition-transform"
                  >
                    <div className="relative w-[54px] aspect-[16/10] rounded-lg overflow-hidden bg-black/50 border border-white/10 shrink-0">
                      {hero.iconUrl ? (
                        <img
                          src={hero.iconUrl}
                          alt={hero.name}
                          loading="lazy"
                          decoding="async"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-[9px] font-bold text-[var(--text-secondary)]">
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
                          className="text-xs font-bold text-[var(--text-primary)] truncate"
                        >
                          {hero.name}
                        </span>
                        <span
                          className={`px-1.5 py-0.5 rounded text-[9.5px] font-extrabold uppercase leading-none shrink-0 border ${
                            win
                              ? 'bg-[var(--win-soft)] text-[var(--win)] border-[var(--win-border)]'
                              : 'bg-[var(--loss-soft)] text-[var(--loss)] border-[var(--loss-border)]'
                          }`}
                        >
                          {win ? t.matchWinLabel : t.matchLossLabel}
                        </span>
                      </div>
                      <div className="mt-0.5 flex items-center gap-1.5 text-[10.5px] text-[var(--text-secondary)] truncate">
                        <span>{formatGameModeLabel(m.game_mode, m.lobby_type)}</span>
                        {rankInfo.tier > 0 && (
                          <>
                            <span className="opacity-30">•</span>
                            <span style={{ color: rankInfo.accent }}>
                              {rankInfo.label}
                            </span>
                          </>
                        )}
                      </div>
                    </div>

                    <div className="text-end shrink-0 tabular-nums">
                      <div
                        dir="ltr"
                        className="text-xs font-extrabold text-[var(--text-primary)]"
                      >
                        <span className="text-[var(--win)]">{m.kills}</span>
                        <span className="text-[var(--text-muted)] mx-0.5">/</span>
                        <span className="text-[var(--loss)]">{m.deaths}</span>
                        <span className="text-[var(--text-muted)] mx-0.5">/</span>
                        <span className="text-[var(--text-secondary)]">
                          {m.assists}
                        </span>
                      </div>
                      <div className="mt-0.5 text-[10px] text-[var(--text-secondary)] flex items-center justify-end gap-1.5">
                        <span dir="ltr" className="inline-flex items-center gap-0.5">
                          <Clock className="w-2.5 h-2.5" />
                          {formatMatchDuration(m.duration)}
                        </span>
                        {relTime && (
                          <>
                            <span className="opacity-30">·</span>
                            <span>{relTime}</span>
                          </>
                        )}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          ) : null}
        </section>
      )}

      {/* Cached Offline Matches Strip */}
      {!loadingState && cachedMatches.length > 0 && (
        <section className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-subtle)] stash-card-shadow p-3 space-y-2">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--text-primary)] flex items-center gap-1.5">
              <HardDrive className="w-3.5 h-3.5 text-[var(--info)]" />
              <span>{t.cachedMatchesTitle}</span>
            </h3>
            <span className="text-[10px] text-[var(--text-secondary)]">
              {t.availableOfflineLabel}
            </span>
          </div>

          <div
            className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5"
            dir="ltr"
          >
            {cachedMatches.map((entry) => (
              <button
                key={entry.matchId}
                type="button"
                onClick={() => void openMatchById(entry.matchId, entry.averageRank)}
                className="shrink-0 rounded-xl bg-[var(--bg-inset)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] px-2.5 py-2 text-left active:scale-95 transition-transform"
              >
                <div className="flex items-center gap-1.5 text-[11px] font-bold text-[var(--text-primary)] tabular-nums">
                  <span
                    className={`w-2 h-2 rounded-full ${
                      entry.radiantWin ? 'bg-[#22C55E]' : 'bg-[#EF4444]'
                    }`}
                  />
                  <span>#{entry.matchId}</span>
                </div>
                <div className="mt-1 flex items-center gap-2 text-[10px] text-[var(--text-secondary)] tabular-nums">
                  <span>
                    <strong className="text-[var(--win)]">
                      {entry.radiantScore}
                    </strong>
                    {' – '}
                    <strong className="text-[var(--loss)]">
                      {entry.direScore}
                    </strong>
                  </span>
                  <span>{formatMatchDuration(entry.duration)}</span>
                </div>
              </button>
            ))}
          </div>
        </section>
      )}
    </div>
    </PullToRefresh>
  );
});
