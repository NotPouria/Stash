import { memo, useCallback, useDeferredValue, useMemo, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Clock,
  Flame,
  History,
  Loader2,
  Pencil,
  RefreshCw,
  Search,
  Swords,
  Unlink,
  User,
  UserPlus,
  X,
} from 'lucide-react';
import type { MyDotaProfileState } from '../hooks/useMyDotaProfile';
import { useI18n } from '../i18n/I18nContext';
import { formatRelativeTimeLocalized } from '../i18n/translations';
import {
  didPlayerWin,
  formatMatchDuration,
  formatRankTier,
  parseUnifiedSearch,
  resolveHeroMeta,
  searchPlayersByName,
} from '../services/opendota';
import type { HeroBuild, PositionId, PrimaryAttribute } from '../types/builds';
import type {
  OpenDotaPlayerHeroStat,
  OpenDotaPlayerSearchResult,
} from '../types/matches';
import { formatPct } from '../utils/format';
import { filterIndexedHeroes, type IndexedHero } from '../utils/search';
import {
  findHeroRoleTier,
  TIER_META,
  type RoleTierList,
} from '../utils/tierList';
import { PullToRefresh } from './PullToRefresh';

const ATTR_BAR_COLOR: Record<PrimaryAttribute, string> = {
  str: '#EF4444',
  agi: '#22C55E',
  int: '#38BDF8',
  all: '#F59E0B',
};

interface HomeViewProps {
  heroes: HeroBuild[];
  heroIndex: IndexedHero[];
  myProfile: MyDotaProfileState;
  roleTierLists: Record<PositionId, RoleTierList> | null;
  online: boolean;
  onSelectHero: (hero: HeroBuild, pos?: PositionId) => void;
  onOpenMatches: () => void;
  onOpenMatchId: (matchId: number) => void;
  onOpenPlayerId: (accountId: number) => void;
  onOpenCounterPicker: () => void;
  onPullRefresh: () => Promise<void>;
  onToast: (message: string) => void;
}

const MostPlayedHeroCard = memo(function MostPlayedHeroCard({
  hero,
  stat,
  rankIndex,
  roleTierLists,
  onSelect,
}: {
  hero: HeroBuild;
  stat: OpenDotaPlayerHeroStat;
  rankIndex: number;
  roleTierLists: Record<PositionId, RoleTierList> | null;
  onSelect: (hero: HeroBuild, pos?: PositionId) => void;
}) {
  const { t } = useI18n();
  const [imgErr, setImgErr] = useState(false);
  const pos = hero.defaultPosition;
  const build = hero.positions[pos];
  const posMeta = t.positions[pos];
  const roleTier = findHeroRoleTier(roleTierLists, hero.id, pos);
  const tierMeta = roleTier ? TIER_META[roleTier.tier] : null;

  const personalWr = stat.games > 0 ? (stat.win / stat.games) * 100 : 50;
  const wrFill = Math.min(100, Math.max(10, ((personalWr - 35) / 40) * 100));

  return (
    <button
      type="button"
      onClick={() => onSelect(hero, pos)}
      className="group relative rounded-xl bg-[var(--bg-card)] border border-[var(--border-subtle)] hover:border-[var(--accent-border)] stash-card-shadow overflow-hidden p-2.5 text-start flex flex-col gap-2 active:scale-[0.98] transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-border)]"
    >
      {/* Top attribute color rim */}
      <span
        aria-hidden="true"
        className="absolute inset-x-0 top-0 h-[2px]"
        style={{ backgroundColor: ATTR_BAR_COLOR[hero.primaryAttr] }}
      />

      {/* Row 1: Portrait + Name + Role + Tier Crest */}
      <div className="flex items-center gap-2 min-w-0">
        <div className="relative w-12 h-[30px] rounded-md overflow-hidden bg-black/60 border border-[var(--border-subtle)] shrink-0">
          {!imgErr ? (
            <img
              src={hero.iconUrl}
              alt={hero.name}
              loading="lazy"
              decoding="async"
              onError={() => setImgErr(true)}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-[9px] font-bold text-[var(--text-secondary)]">
              {hero.shortName.slice(0, 3).toUpperCase()}
            </div>
          )}
          <span
            dir="ltr"
            className="absolute top-0 left-0 px-1 rounded-br-[3px] bg-black/82 text-[8px] font-black text-white/95 tabular-nums leading-tight"
          >
            #{rankIndex + 1}
          </span>
        </div>

        <div className="min-w-0 flex-1">
          <div
            dir="ltr"
            className="text-[12.5px] font-extrabold text-[var(--text-primary)] truncate leading-tight"
          >
            {hero.name}
          </div>
          <div className="mt-0.5 flex items-center gap-1 text-[10px] text-[var(--text-secondary)] leading-none">
            <span dir="ltr" className="font-bold text-[var(--text-primary)] opacity-85">
              {posMeta.tag}
            </span>
            <span className="truncate">{posMeta.label}</span>
            {tierMeta && roleTier && (
              <span
                className={`ms-auto px-1 py-0.5 rounded border text-[8.5px] font-black leading-none shrink-0 ${tierMeta.badgeClass}`}
              >
                {roleTier.tier}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Row 2: Personal Hero Stats (Main Focus) + Mini WR Bar */}
      <div className="pt-1.5 border-t border-[var(--border-subtle)] space-y-1.5">
        <div className="flex items-baseline justify-between gap-1 text-[11px] tabular-nums leading-none">
          <span className="text-[var(--text-secondary)] font-semibold">
            <strong dir="ltr" className="text-[var(--text-primary)] font-extrabold">
              {stat.games}
            </strong>{' '}
            <span className="text-[9.5px]">{t.gamesShort}</span>
          </span>
          <span
            dir="ltr"
            className={`font-black ${
              personalWr >= 50 ? 'text-[var(--win)]' : 'text-[var(--loss)]'
            }`}
          >
            {formatPct(personalWr)}
          </span>
        </div>

        <div className="w-full h-[3px] rounded-full bg-[var(--bg-inset)] overflow-hidden">
          <div
            className="h-full rounded-full"
            style={{
              width: `${wrFill}%`,
              backgroundColor:
                personalWr >= 52
                  ? 'var(--win)'
                  : personalWr < 48
                    ? 'var(--loss)'
                    : 'var(--accent)',
            }}
          />
        </div>

        {build && (
          <div className="flex items-center justify-between text-[9.5px] text-[var(--text-muted)] tabular-nums leading-none">
            <span>{t.patchPrefix}</span>
            <span dir="ltr" className="font-bold text-[var(--text-secondary)]">
              {formatPct(build.winRate)} {t.wrShort}
            </span>
          </div>
        )}
      </div>
    </button>
  );
});

const QuickHeroSearchRow = memo(function QuickHeroSearchRow({
  hero,
  onSelect,
}: {
  hero: HeroBuild;
  onSelect: (hero: HeroBuild) => void;
}) {
  const { isFa, t } = useI18n();
  const [imgErr, setImgErr] = useState(false);
  const posMeta = t.positions[hero.defaultPosition];
  const defaultBuild = hero.positions[hero.defaultPosition];

  return (
    <button
      type="button"
      onClick={() => onSelect(hero)}
      className="w-full px-2.5 py-2 flex items-center gap-2.5 text-start hover:bg-[var(--bg-elevated)] active:bg-[var(--bg-elevated)] transition-colors"
    >
      <span
        aria-hidden="true"
        className="w-[3px] h-7 rounded-full shrink-0"
        style={{ backgroundColor: ATTR_BAR_COLOR[hero.primaryAttr] }}
      />
      <div className="w-12 h-[30px] rounded-md overflow-hidden bg-black/50 border border-[var(--border-subtle)] shrink-0">
        {!imgErr ? (
          <img
            src={hero.iconUrl}
            alt={hero.name}
            loading="lazy"
            decoding="async"
            onError={() => setImgErr(true)}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-[9px] font-bold text-[var(--text-secondary)]">
            {hero.shortName.slice(0, 3).toUpperCase()}
          </div>
        )}
      </div>
      <div className="flex-1 min-w-0">
        <div
          dir="ltr"
          className="text-[13px] font-bold text-[var(--text-primary)] truncate leading-tight"
        >
          {hero.name}
        </div>
        <div className="text-[10.5px] text-[var(--text-secondary)] leading-tight mt-0.5">
          <span dir="ltr" className="font-bold text-[var(--text-primary)] opacity-85">
            {posMeta.tag}
          </span>{' '}
          {posMeta.label}
        </div>
      </div>
      {defaultBuild && (
        <span
          dir="ltr"
          className={`text-xs font-extrabold tabular-nums shrink-0 ${
            defaultBuild.winRate >= 50 ? 'text-[var(--win)]' : 'text-[var(--loss)]'
          }`}
        >
          {formatPct(defaultBuild.winRate)}
        </span>
      )}
      {isFa ? (
        <ChevronLeft className="w-3.5 h-3.5 text-[var(--text-muted)] shrink-0" />
      ) : (
        <ChevronRight className="w-3.5 h-3.5 text-[var(--text-muted)] shrink-0" />
      )}
    </button>
  );
});

export const HomeView = memo(function HomeView({
  heroes,
  heroIndex,
  myProfile,
  roleTierLists,
  online,
  onSelectHero,
  onOpenMatches,
  onOpenMatchId,
  onOpenPlayerId,
  onOpenCounterPicker,
  onPullRefresh,
  onToast,
}: HomeViewProps) {
  const { lang, isFa, t } = useI18n();

  // Universal Search Bar state (Hero + Friend ID + Match ID + Player Name)
  const [universalQuery, setUniversalQuery] = useState('');
  const deferredUniversalQuery = useDeferredValue(universalQuery);
  const [playerSearching, setPlayerSearching] = useState(false);
  const [playerSearchError, setPlayerSearchError] = useState<string | null>(null);
  const [playerSearchResults, setPlayerSearchResults] = useState<
    OpenDotaPlayerSearchResult[] | null
  >(null);
  const playerSearchSeqRef = useRef(0);

  // Account connect / edit state
  const [showConnectForm, setShowConnectForm] = useState(false);
  const [connectInput, setConnectInput] = useState('');
  const [connectLoading, setConnectLoading] = useState(false);
  const [connectError, setConnectError] = useState<string | null>(null);
  const [connectCandidates, setConnectCandidates] = useState<
    OpenDotaPlayerSearchResult[] | null
  >(null);

  const parsedUniversal = useMemo(
    () => parseUnifiedSearch(universalQuery),
    [universalQuery],
  );

  const matchedHeroes = useMemo(() => {
    if (parsedUniversal.kind !== 'name') return [];
    const q = deferredUniversalQuery.trim();
    if (!q) return [];
    return filterIndexedHeroes(heroIndex, q, 'all_filter').slice(0, 6);
  }, [heroIndex, deferredUniversalQuery, parsedUniversal.kind]);

  const handleClearUniversal = useCallback(() => {
    playerSearchSeqRef.current += 1;
    setUniversalQuery('');
    setPlayerSearching(false);
    setPlayerSearchResults(null);
    setPlayerSearchError(null);
  }, []);

  const handleSelectQuickHero = useCallback(
    (selected: HeroBuild) => {
      handleClearUniversal();
      onSelectHero(selected);
    },
    [handleClearUniversal, onSelectHero],
  );

  const handleRunPlayerNameSearch = async (queryText: string) => {
    const trimmed = queryText.trim();
    if (!trimmed) return;
    const reqId = ++playerSearchSeqRef.current;
    setPlayerSearching(true);
    setPlayerSearchError(null);
    setPlayerSearchResults(null);
    try {
      const results = await searchPlayersByName(trimmed);
      if (reqId !== playerSearchSeqRef.current) return;
      if (results.length === 0) {
        setPlayerSearchError(t.noPlayersFound(trimmed));
      } else {
        setPlayerSearchResults(results);
      }
    } catch {
      if (reqId !== playerSearchSeqRef.current) return;
      setPlayerSearchError(
        online ? t.openDotaRequestFailed : t.matchOfflineUnavailable,
      );
    } finally {
      if (reqId === playerSearchSeqRef.current) {
        setPlayerSearching(false);
      }
    }
  };

  const handleUniversalSubmit = () => {
    if (parsedUniversal.kind === 'empty') return;
    if (parsedUniversal.kind === 'match') {
      const id = parsedUniversal.id;
      handleClearUniversal();
      onOpenMatchId(id);
      return;
    }
    if (parsedUniversal.kind === 'player') {
      const id = parsedUniversal.id;
      handleClearUniversal();
      onOpenPlayerId(id);
      return;
    }
    // Text query: if a hero matches directly, jump straight into the #1 hero; otherwise search players
    if (matchedHeroes.length > 0) {
      const hero = matchedHeroes[0];
      handleClearUniversal();
      onSelectHero(hero);
      return;
    }
    void handleRunPlayerNameSearch(parsedUniversal.query);
  };

  const heroById = useMemo(() => {
    const map = new Map<number, HeroBuild>();
    for (const h of heroes) map.set(h.id, h);
    return map;
  }, [heroes]);

  // Top 16 Most Played Heroes from the user's connected Dota 2 profile
  const mostPlayedHeroes = useMemo(() => {
    if (!myProfile.myAccount || myProfile.heroStats.length === 0) return [];
    const results: Array<{ hero: HeroBuild; stat: OpenDotaPlayerHeroStat }> = [];
    for (const stat of myProfile.heroStats) {
      const hero = heroById.get(stat.hero_id);
      if (hero) {
        results.push({ hero, stat });
      }
      if (results.length >= 16) break;
    }
    return results;
  }, [myProfile.myAccount, myProfile.heroStats, heroById]);

  const recentSummary = useMemo(() => {
    const sample = myProfile.recentMatches.slice(0, 20);
    if (sample.length === 0) return null;
    let wins = 0;
    const outcomes: boolean[] = [];
    for (const m of sample) {
      const won = didPlayerWin(m.player_slot, m.radiant_win);
      if (won) wins += 1;
      outcomes.push(won);
    }
    const losses = sample.length - wins;
    const winRate = (wins / sample.length) * 100;
    return { wins, losses, winRate, outcomes: outcomes.slice(0, 10) };
  }, [myProfile.recentMatches]);

  const handleConnectSubmit = async () => {
    const parsed = parseUnifiedSearch(connectInput);
    if (parsed.kind === 'empty') return;
    setConnectError(null);
    setConnectCandidates(null);

    if (parsed.kind === 'player' || parsed.kind === 'match') {
      setConnectLoading(true);
      const ok = await myProfile.connectAccount(parsed.id);
      setConnectLoading(false);
      if (ok) {
        setConnectInput('');
        setShowConnectForm(false);
        onToast(t.pinnedIdToast);
      } else {
        setConnectError(
          online ? t.openDotaRequestFailed : t.matchOfflineUnavailable,
        );
      }
      return;
    }

    setConnectLoading(true);
    try {
      const results = await searchPlayersByName(parsed.query);
      if (results.length === 0) {
        setConnectError(t.noPlayersFound(parsed.query));
      } else {
        setConnectCandidates(results);
      }
    } catch {
      setConnectError(
        online ? t.openDotaRequestFailed : t.matchOfflineUnavailable,
      );
    } finally {
      setConnectLoading(false);
    }
  };

  const handlePickCandidate = async (accountId: number) => {
    setConnectLoading(true);
    setConnectError(null);
    const ok = await myProfile.connectAccount(accountId);
    setConnectLoading(false);
    if (ok) {
      setConnectCandidates(null);
      setConnectInput('');
      setShowConnectForm(false);
      onToast(t.pinnedIdToast);
    } else {
      setConnectError(
        online ? t.openDotaRequestFailed : t.matchOfflineUnavailable,
      );
    }
  };

  const profile = myProfile.profile;
  const rankInfo = profile?.rank_tier ? formatRankTier(profile.rank_tier) : null;
  const isSearching = universalQuery.trim().length > 0;
  const latestMatch = myProfile.recentMatches[0] ?? null;
  const latestMatchHero = latestMatch
    ? heroById.get(latestMatch.hero_id) ?? resolveHeroMeta(latestMatch.hero_id, heroes)
    : null;
  const latestMatchWin = latestMatch
    ? didPlayerWin(latestMatch.player_slot, latestMatch.radiant_win)
    : false;
  const latestMatchRel = latestMatch?.start_time
    ? formatRelativeTimeLocalized(
        new Date(latestMatch.start_time * 1000).toISOString(),
        lang,
      )
    : '';

  return (
    <PullToRefresh onRefresh={onPullRefresh}>
    <div className="max-w-5xl mx-auto px-3 pt-3 pb-22 space-y-3.5">
      {/* ==================== 0. SMART UNIVERSAL SEARCH BAR ==================== */}
      <section className="space-y-2">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleUniversalSubmit();
          }}
          className="relative flex items-center"
        >
          <Search className="w-4 h-4 text-[var(--accent)] absolute start-3.5 pointer-events-none" />
          <input
            type="search"
            value={universalQuery}
            onChange={(e) => {
              playerSearchSeqRef.current += 1;
              setUniversalQuery(e.target.value);
              setPlayerSearching(false);
              setPlayerSearchResults(null);
              setPlayerSearchError(null);
            }}
            placeholder={t.homeSearchPlaceholder}
            aria-label={t.homeSearchAria}
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="none"
            spellCheck={false}
            className="w-full h-11 ps-10 pe-10 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-strong)] stash-card-shadow text-[13px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent-border)] focus:ring-2 focus:ring-[var(--accent-soft)]"
          />
          {universalQuery.length > 0 && (
            <button
              type="button"
              onClick={handleClearUniversal}
              aria-label={t.clearSearch}
              className="absolute end-2 w-7 h-7 rounded-lg flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </form>

        {/* Instant Universal Results Panel */}
        {isSearching && (
          <div className="rounded-2xl bg-[var(--bg-card)] border border-[var(--accent-border)] stash-card-shadow overflow-hidden">
            {/* Case A: Detected Match ID */}
            {parsedUniversal.kind === 'match' && (
              <div className="p-2.5 space-y-2">
                <button
                  type="button"
                  onClick={() => {
                    const id = parsedUniversal.id;
                    handleClearUniversal();
                    onOpenMatchId(id);
                  }}
                  className="w-full rounded-xl bg-[var(--accent-soft)] border border-[var(--accent-border)] px-3 py-2.5 flex items-center justify-between gap-2 text-start active:scale-[0.99] transition-transform"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <History className="w-4 h-4 text-[var(--accent)] shrink-0" />
                    <span className="text-xs font-extrabold text-[var(--text-primary)] truncate">
                      {t.homeSearchOpenMatch(parsedUniversal.id)}
                    </span>
                  </div>
                  {isFa ? (
                    <ChevronLeft className="w-4 h-4 text-[var(--accent)] shrink-0" />
                  ) : (
                    <ChevronRight className="w-4 h-4 text-[var(--accent)] shrink-0" />
                  )}
                </button>
                <div className="flex items-center justify-between px-1 text-[11px] text-[var(--text-secondary)]">
                  <span>{t.detectedMatchId(parsedUniversal.id)}</span>
                  <button
                    type="button"
                    onClick={() => {
                      const id = parsedUniversal.id;
                      handleClearUniversal();
                      onOpenPlayerId(id);
                    }}
                    className="px-2 py-0.5 rounded-md bg-[var(--bg-inset)] border border-[var(--border-subtle)] text-[10.5px] font-semibold text-[var(--text-primary)]"
                  >
                    {t.tryAsFriendId}
                  </button>
                </div>
              </div>
            )}

            {/* Case B: Detected Friend ID / Steam64 */}
            {parsedUniversal.kind === 'player' && (
              <div className="p-2.5 space-y-2">
                <button
                  type="button"
                  onClick={() => {
                    const id = parsedUniversal.id;
                    handleClearUniversal();
                    onOpenPlayerId(id);
                  }}
                  className="w-full rounded-xl bg-[var(--accent-soft)] border border-[var(--accent-border)] px-3 py-2.5 flex items-center justify-between gap-2 text-start active:scale-[0.99] transition-transform"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <User className="w-4 h-4 text-[var(--accent)] shrink-0" />
                    <span className="text-xs font-extrabold text-[var(--text-primary)] truncate">
                      {t.homeSearchOpenPlayer(parsedUniversal.id)}
                    </span>
                  </div>
                  {isFa ? (
                    <ChevronLeft className="w-4 h-4 text-[var(--accent)] shrink-0" />
                  ) : (
                    <ChevronRight className="w-4 h-4 text-[var(--accent)] shrink-0" />
                  )}
                </button>
                <div className="flex items-center justify-between px-1 text-[11px] text-[var(--text-secondary)]">
                  <span>{t.detectedFriendId(parsedUniversal.id)}</span>
                  <button
                    type="button"
                    onClick={() => {
                      const id = parsedUniversal.id;
                      handleClearUniversal();
                      onOpenMatchId(id);
                    }}
                    className="px-2 py-0.5 rounded-md bg-[var(--bg-inset)] border border-[var(--border-subtle)] text-[10.5px] font-semibold text-[var(--text-primary)]"
                  >
                    {t.tryAsMatchId}
                  </button>
                </div>
              </div>
            )}

            {/* Case C: Text -> Instant Heroes + 1-Tap OpenDota Player Search */}
            {parsedUniversal.kind === 'name' && (
              <div className="divide-y divide-[var(--border-subtle)]">
                {matchedHeroes.length > 0 && (
                  <div>
                    <div className="px-3 py-1.5 bg-[var(--bg-inset)] text-[10px] font-black uppercase tracking-wider text-[var(--text-muted)]">
                      {t.homeSearchHeroesSection}
                    </div>
                    <div className="divide-y divide-[var(--border-subtle)]">
                      {matchedHeroes.map((hero) => (
                        <QuickHeroSearchRow
                          key={hero.id}
                          hero={hero}
                          onSelect={handleSelectQuickHero}
                        />
                      ))}
                    </div>
                  </div>
                )}

                {/* 1-Tap Player Name Lookup on OpenDota */}
                <div className="p-2.5 space-y-2 bg-[var(--bg-inset)]/50">
                  <button
                    type="button"
                    disabled={playerSearching}
                    onClick={() => void handleRunPlayerNameSearch(parsedUniversal.query)}
                    className="w-full rounded-xl bg-[var(--bg-inset)] border border-[var(--border-strong)] hover:border-[var(--accent-border)] px-3 py-2 flex items-center justify-between gap-2 text-start text-xs font-bold text-[var(--text-primary)] active:scale-[0.99] transition-transform disabled:opacity-60"
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      {playerSearching ? (
                        <Loader2 className="w-3.5 h-3.5 text-[var(--accent)] animate-spin shrink-0" />
                      ) : (
                        <User className="w-3.5 h-3.5 text-[var(--accent)] shrink-0" />
                      )}
                      <span className="truncate">
                        {t.homeSearchFindPlayer(parsedUniversal.query)}
                      </span>
                    </span>
                    {isFa ? (
                      <ChevronLeft className="w-3.5 h-3.5 text-[var(--text-muted)] shrink-0" />
                    ) : (
                      <ChevronRight className="w-3.5 h-3.5 text-[var(--text-muted)] shrink-0" />
                    )}
                  </button>

                  {playerSearchError && (
                    <p className="text-xs font-medium text-[var(--loss)] px-1">
                      {playerSearchError}
                    </p>
                  )}

                  {playerSearchResults && playerSearchResults.length > 0 && (
                    <div className="space-y-1.5 max-h-60 overflow-y-auto pt-0.5">
                      {playerSearchResults.slice(0, 8).map((p) => (
                        <button
                          key={p.account_id}
                          type="button"
                          onClick={() => {
                            handleClearUniversal();
                            onOpenPlayerId(p.account_id);
                          }}
                          className="w-full rounded-xl bg-[var(--bg-card)] border border-[var(--border-subtle)] hover:border-[var(--accent-border)] px-2.5 py-2 flex items-center gap-2.5 text-start active:scale-[0.99] transition-transform"
                        >
                          <div className="w-8 h-8 rounded-lg overflow-hidden bg-[var(--bg-elevated)] shrink-0 flex items-center justify-center">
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
                          <div className="min-w-0 flex-1">
                            <div className="text-xs font-bold text-[var(--text-primary)] truncate">
                              {p.personaname}
                            </div>
                            <div className="text-[10.5px] text-[var(--text-muted)] tabular-nums">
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
                  )}
                </div>
              </div>
            )}
          </div>
        )}
      </section>

      {/* ==================== 0.5 OFFLINE COUNTER-PICKER LAUNCHER ==================== */}
      {!isSearching && heroes.length > 0 && (
        <button
          type="button"
          onClick={onOpenCounterPicker}
          className="w-full rounded-xl bg-[var(--bg-card)] border border-[var(--border-subtle)] hover:border-[var(--accent-border)] stash-card-shadow px-3 py-2 flex items-center justify-between gap-2.5 text-start active:scale-[0.99] transition-all"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-8 h-8 rounded-lg bg-[var(--accent-soft)] border border-[var(--accent-border)] text-[var(--accent)] flex items-center justify-center shrink-0">
              <Swords className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <div className="text-xs font-extrabold text-[var(--text-primary)] leading-tight truncate">
                {t.counterPickerTitle}
              </div>
              <div className="text-[10.5px] text-[var(--text-secondary)] leading-tight truncate mt-0.5">
                {t.counterPickerShortDesc}
              </div>
            </div>
          </div>
          {isFa ? (
            <ChevronLeft className="w-4 h-4 text-[var(--text-muted)] shrink-0" />
          ) : (
            <ChevronRight className="w-4 h-4 text-[var(--text-muted)] shrink-0" />
          )}
        </button>
      )}

      {/* ==================== 1. COMPACT PERSONAL PROFILE CARD ==================== */}
      {profile && !showConnectForm ? (
        <section className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-subtle)] stash-card-shadow p-3 space-y-2.5">
          <div className="flex items-center justify-between gap-2.5">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-12 h-12 rounded-xl overflow-hidden bg-[var(--bg-inset)] border border-[var(--accent-border)] shrink-0 flex items-center justify-center">
                {profile.avatarfull ? (
                  <img
                    src={profile.avatarfull}
                    alt={profile.personaname}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <User className="w-5 h-5 text-[var(--text-muted)]" />
                )}
              </div>

              <div className="min-w-0">
                <div className="flex items-center gap-1.5 min-w-0">
                  <h2 className="text-[15px] font-black text-[var(--text-primary)] truncate leading-tight">
                    {profile.personaname}
                  </h2>
                  {rankInfo && rankInfo.tier > 0 && (
                    <span
                      dir="ltr"
                      className="px-1.5 py-0.5 rounded-md text-[10px] font-extrabold border shrink-0 leading-none"
                      style={{
                        borderColor: `${rankInfo.accent}55`,
                        backgroundColor: `${rankInfo.accent}18`,
                        color: rankInfo.accent,
                      }}
                    >
                      {rankInfo.label}
                    </span>
                  )}
                </div>

                <div className="mt-1 flex items-center gap-2 text-[11px] text-[var(--text-secondary)] tabular-nums">
                  {recentSummary ? (
                    <>
                      <span
                        dir="ltr"
                        className={`font-black ${
                          recentSummary.winRate >= 50
                            ? 'text-[var(--win)]'
                            : 'text-[var(--loss)]'
                        }`}
                      >
                        {formatPct(recentSummary.winRate)} {t.wrShort}
                      </span>
                      <span className="opacity-35">·</span>
                      <span>
                        {t.homeRecentRecord(
                          recentSummary.wins,
                          recentSummary.losses,
                        )}
                      </span>
                    </>
                  ) : (
                    <span dir="ltr">#{profile.account_id}</span>
                  )}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => void myProfile.refreshMyProfile()}
                disabled={myProfile.syncing}
                aria-label={t.refreshAria}
                className="w-8 h-8 rounded-lg bg-[var(--bg-inset)] border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] flex items-center justify-center active:scale-95 transition-transform disabled:opacity-50"
              >
                <RefreshCw
                  className={`w-3.5 h-3.5 ${myProfile.syncing ? 'animate-spin text-[var(--accent)]' : ''}`}
                />
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowConnectForm(true);
                  setConnectError(null);
                  setConnectCandidates(null);
                }}
                aria-label={t.homeSwitchAccount}
                title={t.homeSwitchAccount}
                className="w-8 h-8 rounded-lg bg-[var(--bg-inset)] border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] flex items-center justify-center active:scale-95 transition-transform"
              >
                <Pencil className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Compact 1-Tap Latest Match Strip */}
          {latestMatch && latestMatchHero && (
            <button
              type="button"
              onClick={() => onOpenMatchId(latestMatch.match_id)}
              className="w-full rounded-xl bg-[var(--bg-inset)] border border-[var(--border-subtle)] hover:border-[var(--accent-border)] px-2.5 py-2 flex items-center gap-2.5 text-start active:scale-[0.99] transition-all"
            >
              <div className="relative w-11 h-7 rounded-md overflow-hidden bg-black/50 border border-white/10 shrink-0">
                {latestMatchHero.iconUrl ? (
                  <img
                    src={latestMatchHero.iconUrl}
                    alt={latestMatchHero.name}
                    loading="lazy"
                    decoding="async"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-[8px] font-bold text-[var(--text-secondary)]">
                    #{latestMatch.hero_id}
                  </div>
                )}
                <span
                  aria-hidden="true"
                  className={`absolute inset-y-0 start-0 w-[3px] ${
                    latestMatchWin ? 'bg-[#22C55E]' : 'bg-[#EF4444]'
                  }`}
                />
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5 min-w-0">
                  <span className="text-[9.5px] font-bold uppercase tracking-wider text-[var(--text-muted)] shrink-0">
                    {t.homeLatestMatchLabel}
                  </span>
                  <span
                    className={`px-1.5 py-0.5 rounded text-[9px] font-extrabold leading-none border shrink-0 ${
                      latestMatchWin
                        ? 'bg-[var(--win-soft)] text-[var(--win)] border-[var(--win-border)]'
                        : 'bg-[var(--loss-soft)] text-[var(--loss)] border-[var(--loss-border)]'
                    }`}
                  >
                    {latestMatchWin ? t.matchWinLabel : t.matchLossLabel}
                  </span>
                </div>
                <div
                  dir="ltr"
                  className="mt-0.5 text-xs font-extrabold text-[var(--text-primary)] truncate leading-tight"
                >
                  {latestMatchHero.name}
                </div>
              </div>

              <div className="text-end shrink-0 tabular-nums">
                <div
                  dir="ltr"
                  className="text-xs font-extrabold text-[var(--text-primary)] leading-tight"
                >
                  <span className="text-[var(--win)]">{latestMatch.kills}</span>
                  <span className="text-[var(--text-muted)] mx-0.5">/</span>
                  <span className="text-[var(--loss)]">{latestMatch.deaths}</span>
                  <span className="text-[var(--text-muted)] mx-0.5">/</span>
                  <span className="text-[var(--text-secondary)]">
                    {latestMatch.assists}
                  </span>
                </div>
                <div className="mt-0.5 text-[9.5px] text-[var(--text-muted)] flex items-center justify-end gap-1 leading-none">
                  <span dir="ltr" className="inline-flex items-center gap-0.5">
                    <Clock className="w-2.5 h-2.5" />
                    {formatMatchDuration(latestMatch.duration)}
                  </span>
                  {latestMatchRel && (
                    <>
                      <span className="opacity-35">·</span>
                      <span>{latestMatchRel}</span>
                    </>
                  )}
                </div>
              </div>

              {isFa ? (
                <ChevronLeft className="w-3.5 h-3.5 text-[var(--text-muted)] shrink-0" />
              ) : (
                <ChevronRight className="w-3.5 h-3.5 text-[var(--text-muted)] shrink-0" />
              )}
            </button>
          )}

          {/* Bottom Strip: Recent W/L Dots + Prominent 1-Tap Match History Button */}
          <div className="pt-2 border-t border-[var(--border-subtle)] flex items-center justify-between gap-2">
            {recentSummary ? (
              <div className="flex items-center gap-1.5 min-w-0">
                <span className="text-[10px] font-bold text-[var(--text-muted)] shrink-0">
                  {t.homeLast20Wr}
                </span>
                <div className="flex items-center gap-1" dir="ltr">
                  {recentSummary.outcomes.map((won, i) => (
                    <span
                      key={i}
                      className={`w-2 h-2 rounded-full ${
                        won ? 'bg-[#22C55E]' : 'bg-[#EF4444]'
                      }`}
                    />
                  ))}
                </div>
              </div>
            ) : (
              <span className="text-[10.5px] text-[var(--text-muted)]">
                {t.tapMatchForPoster}
              </span>
            )}

            <button
              type="button"
              onClick={onOpenMatches}
              className="h-7.5 px-2.5 rounded-lg bg-[var(--accent-soft)] border border-[var(--accent-border)] text-[11px] font-extrabold text-[var(--accent-text)] inline-flex items-center gap-1 shrink-0 active:scale-95 transition-transform"
            >
              <History className="w-3.5 h-3.5 text-[var(--accent)]" />
              <span>{t.homeMatchHistoryBtn}</span>
              {isFa ? (
                <ChevronLeft className="w-3.5 h-3.5" />
              ) : (
                <ChevronRight className="w-3.5 h-3.5" />
              )}
            </button>
          </div>
        </section>
      ) : (
        <section className="rounded-2xl bg-[var(--bg-card)] border border-[var(--accent-border)] stash-card-shadow p-4 space-y-3">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-start gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-[var(--accent-soft)] border border-[var(--accent-border)] text-[var(--accent)] flex items-center justify-center shrink-0">
                <UserPlus className="w-4.5 h-4.5" />
              </div>
              <div className="min-w-0">
                <h2 className="text-sm font-extrabold text-[var(--text-primary)]">
                  {t.homeConnectTitle}
                </h2>
                <p className="text-xs text-[var(--text-secondary)] leading-relaxed mt-0.5">
                  {t.homeConnectDesc}
                </p>
              </div>
            </div>

            {profile && (
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    myProfile.disconnectAccount();
                    setShowConnectForm(false);
                    onToast(t.unpinnedIdToast);
                  }}
                  aria-label={t.homeDisconnectAccount}
                  title={t.homeDisconnectAccount}
                  className="w-7 h-7 rounded-lg bg-[var(--loss-soft)] border border-[var(--loss-border)] text-[var(--loss)] flex items-center justify-center"
                >
                  <Unlink className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setShowConnectForm(false)}
                  className="w-7 h-7 rounded-lg bg-[var(--bg-inset)] text-[var(--text-secondary)] flex items-center justify-center"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void handleConnectSubmit();
            }}
            className="flex items-center gap-1.5"
          >
            <input
              type="text"
              value={connectInput}
              onChange={(e) => setConnectInput(e.target.value)}
              placeholder={t.homeConnectPlaceholder}
              autoComplete="off"
              spellCheck={false}
              className="flex-1 min-w-0 h-10 px-3 rounded-xl bg-[var(--bg-inset)] border border-[var(--border-strong)] text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent-border)]"
            />
            <button
              type="submit"
              disabled={connectLoading || !connectInput.trim()}
              className="h-10 px-4 rounded-xl bg-[var(--accent)] text-xs font-extrabold text-[var(--accent-on)] disabled:opacity-45 flex items-center gap-1.5 shrink-0 active:scale-95 transition-transform"
            >
              {connectLoading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <span>{t.homeConnectBtn}</span>
              )}
            </button>
          </form>

          {connectError && (
            <p className="text-xs font-medium text-[var(--loss)]">
              {connectError}
            </p>
          )}

          {connectCandidates && connectCandidates.length > 0 && (
            <div className="space-y-1.5 max-h-56 overflow-y-auto pt-1">
              {connectCandidates.slice(0, 6).map((p) => (
                <button
                  key={p.account_id}
                  type="button"
                  onClick={() => void handlePickCandidate(p.account_id)}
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
        </section>
      )}

      {/* ==================== 2. MAIN FOCUS: YOUR MOST PLAYED HEROES ==================== */}
      {profile && (
        <section aria-label={t.homeMostPlayedTitle} className="space-y-2.5">
          <div className="flex items-center justify-between gap-2 px-0.5">
            <div className="flex items-center gap-1.5">
              <Flame className="w-4 h-4 text-[var(--accent)]" />
              <h2 className="text-[13px] font-black uppercase tracking-wider text-[var(--text-primary)]">
                {t.homeMostPlayedTitle}
              </h2>
              {mostPlayedHeroes.length > 0 && (
                <span className="px-1.5 py-0.5 rounded-md bg-[var(--bg-inset)] border border-[var(--border-subtle)] text-[10px] font-bold text-[var(--text-secondary)] tabular-nums">
                  {mostPlayedHeroes.length}
                </span>
              )}
            </div>
            <span className="text-[10.5px] text-[var(--text-muted)]">
              {t.tierTapHeroHint}
            </span>
          </div>

          {mostPlayedHeroes.length > 0 ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
              {mostPlayedHeroes.map(({ hero, stat }, idx) => (
                <MostPlayedHeroCard
                  key={hero.id}
                  hero={hero}
                  stat={stat}
                  rankIndex={idx}
                  roleTierLists={roleTierLists}
                  onSelect={onSelectHero}
                />
              ))}
            </div>
          ) : myProfile.syncing ? (
            <div className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-subtle)] py-10 flex flex-col items-center justify-center gap-2 text-xs text-[var(--text-secondary)]">
              <Loader2 className="w-5 h-5 text-[var(--accent)] animate-spin" />
              <span>{t.loadingPlayerHistory}</span>
            </div>
          ) : (
            <div className="rounded-2xl bg-[var(--bg-card)] border border-[var(--warn-border)] p-4 space-y-2">
              <h3 className="text-sm font-bold text-[var(--warn)]">
                {t.noPublicMatchesTitle}
              </h3>
              <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                {t.noPublicMatchesHint}
              </p>
              <div className="rounded-xl bg-[var(--bg-inset)] border border-[var(--border-subtle)] px-3 py-2 text-xs font-semibold text-[var(--accent-text)]">
                {t.exposePublicDataSteps}
              </div>
            </div>
          )}
        </section>
      )}
    </div>
    </PullToRefresh>
  );
});
