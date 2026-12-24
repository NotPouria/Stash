import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  clearPinnedPlayer,
  fetchPlayerHeroStats,
  fetchPlayerProfileAndMatches,
  getCachedPlayerHeroStats,
  getLastCachedPlayerBundle,
  loadPinnedPlayer,
  savePinnedPlayer,
} from '../services/opendota';
import type {
  OpenDotaPlayerHeroStat,
  OpenDotaPlayerProfile,
  OpenDotaRecentMatch,
  PinnedPlayer,
} from '../types/matches';

export interface MyDotaProfileState {
  myAccount: PinnedPlayer | null;
  profile: OpenDotaPlayerProfile | null;
  recentMatches: OpenDotaRecentMatch[];
  heroStats: OpenDotaPlayerHeroStat[];
  fromCache: boolean;
  syncing: boolean;
  error: string | null;
  connectAccount: (accountId: number) => Promise<boolean>;
  refreshMyProfile: () => Promise<void>;
  disconnectAccount: () => void;
}

interface InitialProfileSnapshot {
  myAccount: PinnedPlayer | null;
  profile: OpenDotaPlayerProfile | null;
  recentMatches: OpenDotaRecentMatch[];
  heroStats: OpenDotaPlayerHeroStat[];
  fromCache: boolean;
}

function readInitialProfileSnapshot(): InitialProfileSnapshot {
  const pinned = loadPinnedPlayer();
  if (!pinned) {
    return {
      myAccount: null,
      profile: null,
      recentMatches: [],
      heroStats: [],
      fromCache: false,
    };
  }

  const bundle = getLastCachedPlayerBundle();
  const matchedBundle =
    bundle && bundle.profile.account_id === pinned.accountId ? bundle : null;

  return {
    myAccount: pinned,
    profile: matchedBundle?.profile ?? {
      account_id: pinned.accountId,
      personaname: pinned.name,
      avatarfull: pinned.avatarUrl,
      rank_tier: pinned.rankTier,
    },
    recentMatches: matchedBundle?.recentMatches ?? [],
    heroStats: getCachedPlayerHeroStats(pinned.accountId),
    fromCache: Boolean(matchedBundle),
  };
}

export function useMyDotaProfile(): MyDotaProfileState {
  // Lazy initializer ensures localStorage + JSON.parse run strictly once on mount
  const [initial] = useState<InitialProfileSnapshot>(readInitialProfileSnapshot);

  const [myAccount, setMyAccount] = useState<PinnedPlayer | null>(initial.myAccount);
  const [profile, setProfile] = useState<OpenDotaPlayerProfile | null>(initial.profile);
  const [recentMatches, setRecentMatches] = useState<OpenDotaRecentMatch[]>(
    initial.recentMatches,
  );
  const [heroStats, setHeroStats] = useState<OpenDotaPlayerHeroStat[]>(
    initial.heroStats,
  );
  const [fromCache, setFromCache] = useState<boolean>(initial.fromCache);
  const [syncing, setSyncing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const myAccountRef = useRef<PinnedPlayer | null>(myAccount);
  myAccountRef.current = myAccount;

  // Monotonic sequence prevents stale/disconnected requests from re-linking the account
  const requestSeqRef = useRef(0);

  const loadAccount = useCallback(
    async (accountId: number, persistAsMine: boolean): Promise<boolean> => {
      const reqId = ++requestSeqRef.current;
      setSyncing(true);
      setError(null);
      try {
        const [bundle, heroes] = await Promise.all([
          fetchPlayerProfileAndMatches(accountId),
          fetchPlayerHeroStats(accountId),
        ]);
        if (reqId !== requestSeqRef.current) return false;

        setProfile(bundle.profile);
        setRecentMatches(bundle.recentMatches);
        setHeroStats(heroes);
        setFromCache(Boolean(bundle.fromCache));

        if (persistAsMine) {
          const nextPin: PinnedPlayer = {
            accountId: bundle.profile.account_id,
            name: bundle.profile.personaname,
            avatarUrl: bundle.profile.avatarfull,
            rankTier: bundle.profile.rank_tier,
            pinnedAt: new Date().toISOString(),
          };
          savePinnedPlayer(nextPin);
          setMyAccount(nextPin);
        }
        return true;
      } catch (err) {
        if (reqId !== requestSeqRef.current) return false;
        setError(err instanceof Error ? err.message : 'Could not sync profile');
        return false;
      } finally {
        if (reqId === requestSeqRef.current) {
          setSyncing(false);
        }
      }
    },
    [],
  );

  const connectAccount = useCallback(
    (accountId: number) => loadAccount(accountId, true),
    [loadAccount],
  );

  const refreshMyProfile = useCallback(async () => {
    const active = loadPinnedPlayer() ?? myAccountRef.current;
    if (!active) return;
    await loadAccount(active.accountId, true);
  }, [loadAccount]);

  const disconnectAccount = useCallback(() => {
    requestSeqRef.current += 1;
    clearPinnedPlayer();
    setMyAccount(null);
    setProfile(null);
    setRecentMatches([]);
    setHeroStats([]);
    setFromCache(false);
    setSyncing(false);
    setError(null);
  }, []);

  // Silent background refresh once on app startup if account is already linked
  useEffect(() => {
    if (initial.myAccount) {
      void loadAccount(initial.myAccount.accountId, true);
    }
    return () => {
      requestSeqRef.current += 1;
    };
  }, [initial.myAccount, loadAccount]);

  return useMemo<MyDotaProfileState>(
    () => ({
      myAccount,
      profile,
      recentMatches,
      heroStats,
      fromCache,
      syncing,
      error,
      connectAccount,
      refreshMyProfile,
      disconnectAccount,
    }),
    [
      myAccount,
      profile,
      recentMatches,
      heroStats,
      fromCache,
      syncing,
      error,
      connectAccount,
      refreshMyProfile,
      disconnectAccount,
    ],
  );
}
