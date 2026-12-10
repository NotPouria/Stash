import { useCallback, useEffect, useRef, useState } from 'react';

export interface WakeLockState {
  supported: boolean;
  active: boolean;
  error: string | null;
  toggle: () => Promise<void>;
}

export function useWakeLock(): WakeLockState {
  const supported =
    typeof navigator !== 'undefined' &&
    'wakeLock' in navigator &&
    typeof navigator.wakeLock?.request === 'function';

  const [active, setActive] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const sentinelRef = useRef<WakeLockSentinel | null>(null);
  const wantActiveRef = useRef(false);

  const requestLock = useCallback(async () => {
    if (!supported) return;
    try {
      setError(null);
      const sentinel = await navigator.wakeLock.request('screen');
      sentinelRef.current = sentinel;
      setActive(true);
      sentinel.addEventListener('release', () => {
        if (sentinelRef.current === sentinel) {
          sentinelRef.current = null;
        }
        if (!wantActiveRef.current) {
          setActive(false);
        } else if (document.visibilityState === 'hidden') {
          setActive(false);
        }
      });
    } catch (err) {
      wantActiveRef.current = false;
      setActive(false);
      setError(err instanceof Error ? err.message : 'Wake lock unavailable');
    }
  }, [supported]);

  const releaseLock = useCallback(async () => {
    wantActiveRef.current = false;
    const sentinel = sentinelRef.current;
    sentinelRef.current = null;
    setActive(false);
    if (sentinel && !sentinel.released) {
      try {
        await sentinel.release();
      } catch {
        // Ignore already-released sentinel errors
      }
    }
  }, []);

  const toggle = useCallback(async () => {
    if (!supported) return;
    if (wantActiveRef.current || active) {
      await releaseLock();
    } else {
      wantActiveRef.current = true;
      await requestLock();
    }
  }, [active, releaseLock, requestLock, supported]);

  useEffect(() => {
    if (!supported) return;
    const handleVisibility = () => {
      if (document.visibilityState === 'visible' && wantActiveRef.current && !sentinelRef.current) {
        void requestLock();
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibility);
      wantActiveRef.current = false;
      const sentinel = sentinelRef.current;
      sentinelRef.current = null;
      if (sentinel && !sentinel.released) {
        void sentinel.release().catch(() => {});
      }
    };
  }, [requestLock, supported]);

  return { supported, active, error, toggle };
}
