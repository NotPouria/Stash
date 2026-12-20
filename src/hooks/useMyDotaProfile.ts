import { useCallback, useEffect, useState } from 'react';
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

export function useMyDotaProfile(): MyDotaProfileState {
  const [myAccount, setMyAccount] = useState<PinnedPlayer | null>(() =>
    loadPinnedPlayer(),
  );

  const initialCached = (() => {
    const pinned = loadPinnedPlayer();
    const bundle = getLastCachedPlayerBundle();
    if (pinned && bundle && bundle.profile.account_id === pinned.accountId) {
      return bundle;
    }
    return null;
  })();

  const [profile, setProfile] = useState<OpenDotaPlayerProfile | null>(
    () =>
      initialCached?.profile ??
      (myAccount
        ? {
            account_id: myAccount.accountId,
            personaname: myAccount.name,
            avatarfull: myAccount.avatarUrl,
            rank_tier: myAccount.rankTier,
          }
        : null),
  );
  const [recentMatches, setRecentMatches] = useState<OpenDotaRecentMatch[]>(
    () => initialCached?.recentMatches ?? [],
  );
  const [heroStats, setHeroStats] = useState<OpenDotaPlayerHeroStat[]>(() =>
    myAccount ? getCachedPlayerHeroStats(myAccount.accountId) : [],
  );
  const [fromCache, setFromCache] = useState<boolean>(() =>
    Boolean(initialCached),
  );
  const [syncing, setSyncing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadAccount = useCallback(
    async (accountId: number, persistAsMine: boolean): Promise<boolean> => {
      setSyncing(true);
      setError(null);
      try {
        const [bundle, heroes] = await Promise.all([
          fetchPlayerProfileAndMatches(accountId),
          fetchPlayerHeroStats(accountId),
        ]);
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
        setError(err instanceof Error ? err.message : 'Could not sync profile');
        return false;
      } finally {
        setSyncing(false);
      }
    },
    [],
  );

  const connectAccount = useCallback(
    (accountId: number) => loadAccount(accountId, true),
    [loadAccount],
  );

  const refreshMyProfile = useCallback(async () => {
    const active = loadPinnedPlayer() ?? myAccount;
    if (!active) return;
    await loadAccount(active.accountId, true);
  }, [loadAccount, myAccount]);

  const disconnectAccount = useCallback(() => {
    clearPinnedPlayer();
    setMyAccount(null);
    setProfile(null);
    setRecentMatches([]);
    setHeroStats([]);
    setFromCache(false);
    setError(null);
  }, []);

  // Silent background refresh once on app startup if account is already linked
  useEffect(() => {
    if (myAccount) {
      void loadAccount(myAccount.accountId, true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return {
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
  };
}
