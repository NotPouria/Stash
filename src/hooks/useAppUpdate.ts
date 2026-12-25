import { useCallback, useEffect, useRef, useState } from 'react';
import {
  checkWebPwaUpdate,
  fetchLatestApkRelease,
  getBuildTimeVersionInfo,
  getCurrentAppVersion,
  isRemoteReleaseNewer,
  type AppUpdateStatus,
  type AppVersionInfo,
  type RemoteReleaseInfo,
} from '../services/appUpdater';

const LAST_SILENT_CHECK_KEY = 'stash_last_update_check_v1';
const DISMISSED_UPDATE_KEY = 'stash_dismissed_update_v1';
const SILENT_CHECK_INTERVAL_MS = 1000 * 60 * 60 * 6; // 6 hours

function readDismissedVersion(): string {
  try {
    return window.localStorage.getItem(DISMISSED_UPDATE_KEY) ?? '';
  } catch {
    return '';
  }
}

export interface AppUpdateState {
  currentInfo: AppVersionInfo;
  status: AppUpdateStatus;
  latestRelease: RemoteReleaseInfo | null;
  lastCheckedAt: string | null;
  hasUpdateBadge: boolean;
  showUpdateBanner: boolean;
  dismissUpdateBanner: () => void;
  checkForUpdates: () => Promise<AppUpdateStatus>;
  applyWebUpdate: () => void;
}

export function useAppUpdate(online: boolean): AppUpdateState {
  const [currentInfo, setCurrentInfo] = useState<AppVersionInfo>(
    getBuildTimeVersionInfo,
  );
  const [status, setStatus] = useState<AppUpdateStatus>('idle');
  const [latestRelease, setLatestRelease] = useState<RemoteReleaseInfo | null>(
    null,
  );
  const [lastCheckedAt, setLastCheckedAt] = useState<string | null>(null);
  const [dismissedVersion, setDismissedVersion] = useState<string>(
    readDismissedVersion,
  );
  const [dismissedWebSession, setDismissedWebSession] = useState(false);
  const checkingRef = useRef(false);
  const webSilentCheckedRef = useRef(false);

  useEffect(() => {
    let active = true;
    void getCurrentAppVersion().then((info) => {
      if (active) setCurrentInfo(info);
    });
    return () => {
      active = false;
    };
  }, []);

  const runCheck = useCallback(
    async (silent: boolean): Promise<AppUpdateStatus> => {
      if (checkingRef.current) return status;

      if (!online) {
        if (!silent) setStatus('offline');
        return 'offline';
      }

      checkingRef.current = true;
      if (!silent) setStatus('checking');

      try {
        const current = await getCurrentAppVersion();
        setCurrentInfo(current);

        if (current.isNative) {
          const remote = await fetchLatestApkRelease();
          setLatestRelease(remote);
          setLastCheckedAt(new Date().toISOString());
          try {
            window.localStorage.setItem(LAST_SILENT_CHECK_KEY, String(Date.now()));
          } catch {
            // Ignore storage write errors
          }
          const nextStatus: AppUpdateStatus = isRemoteReleaseNewer(
            current,
            remote,
          )
            ? 'update-available'
            : 'up-to-date';
          setStatus(nextStatus);
          return nextStatus;
        }

        // Web PWA: check Service Worker for a newer web shell, plus fetch latest release info silently
        const [swResult, releaseResult] = await Promise.all([
          checkWebPwaUpdate(),
          fetchLatestApkRelease().catch(() => null),
        ]);
        if (releaseResult) {
          setLatestRelease(releaseResult);
        }
        setLastCheckedAt(new Date().toISOString());
        const nextStatus: AppUpdateStatus =
          swResult === 'update-ready' ? 'web-update-ready' : 'up-to-date';
        setStatus(nextStatus);
        return nextStatus;
      } catch {
        if (!silent) setStatus('error');
        return 'error';
      } finally {
        checkingRef.current = false;
      }
    },
    [online, status],
  );

  // Silent startup check on native Android (at most once every 6 hours)
  useEffect(() => {
    if (!currentInfo.isNative || !online) return;
    let shouldCheck = true;
    try {
      const raw = window.localStorage.getItem(LAST_SILENT_CHECK_KEY);
      const lastTs = raw ? Number(raw) : 0;
      if (Number.isFinite(lastTs) && Date.now() - lastTs < SILENT_CHECK_INTERVAL_MS) {
        shouldCheck = false;
      }
    } catch {
      // Proceed with check
    }
    if (!shouldCheck) return;

    const timer = window.setTimeout(() => {
      void runCheck(true);
    }, 3500);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentInfo.isNative, online]);

  // Silent startup check on Web PWA (once per session, after 4 seconds)
  useEffect(() => {
    if (currentInfo.isNative || !online || webSilentCheckedRef.current) return;
    webSilentCheckedRef.current = true;

    const timer = window.setTimeout(() => {
      void checkWebPwaUpdate().then((res) => {
        if (res === 'update-ready') {
          setStatus('web-update-ready');
        }
      });
    }, 4000);
    return () => window.clearTimeout(timer);
  }, [currentInfo.isNative, online]);

  const dismissUpdateBanner = useCallback(() => {
    if (status === 'update-available' && latestRelease?.version) {
      setDismissedVersion(latestRelease.version);
      try {
        window.localStorage.setItem(DISMISSED_UPDATE_KEY, latestRelease.version);
      } catch {
        // Ignore storage write errors
      }
    } else if (status === 'web-update-ready') {
      setDismissedWebSession(true);
    }
  }, [latestRelease?.version, status]);

  const checkForUpdates = useCallback(() => runCheck(false), [runCheck]);

  const applyWebUpdate = useCallback(() => {
    window.location.reload();
  }, []);

  const showUpdateBanner =
    (status === 'update-available' &&
      Boolean(latestRelease) &&
      dismissedVersion !== latestRelease?.version) ||
    (status === 'web-update-ready' && !dismissedWebSession);

  return {
    currentInfo,
    status,
    latestRelease,
    lastCheckedAt,
    hasUpdateBadge:
      status === 'update-available' || status === 'web-update-ready',
    showUpdateBanner,
    dismissUpdateBanner,
    checkForUpdates,
    applyWebUpdate,
  };
}
