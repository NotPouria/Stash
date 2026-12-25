import { useCallback, useRef, useState, type ReactNode } from 'react';
import { RefreshCw } from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';

interface PullToRefreshProps {
  onRefresh: () => Promise<unknown>;
  disabled?: boolean;
  children: ReactNode;
}

const TRIGGER_PX = 52;
const MAX_PULL_PX = 68;

export function PullToRefresh({
  onRefresh,
  disabled = false,
  children,
}: PullToRefreshProps) {
  const { t } = useI18n();
  const [pullDist, setPullDist] = useState(0);
  const [refreshing, setRefreshing] = useState(false);

  const startRef = useRef<{ x: number; y: number } | null>(null);
  const activePullRef = useRef(false);
  const distRef = useRef(0);
  const refreshingRef = useRef(false);

  const handleTouchStart = useCallback(
    (e: React.TouchEvent<HTMLDivElement>) => {
      if (disabled || refreshingRef.current || e.touches.length !== 1) return;
      if (window.scrollY > 1) {
        startRef.current = null;
        return;
      }
      startRef.current = {
        x: e.touches[0].clientX,
        y: e.touches[0].clientY,
      };
      activePullRef.current = false;
    },
    [disabled],
  );

  const handleTouchMove = useCallback(
    (e: React.TouchEvent<HTMLDivElement>) => {
      if (!startRef.current || refreshingRef.current || e.touches.length !== 1) {
        return;
      }
      if (window.scrollY > 1) {
        startRef.current = null;
        if (activePullRef.current) {
          activePullRef.current = false;
          distRef.current = 0;
          setPullDist(0);
        }
        return;
      }

      const dx = e.touches[0].clientX - startRef.current.x;
      const dy = e.touches[0].clientY - startRef.current.y;

      if (!activePullRef.current) {
        if (dy > 8 && dy > Math.abs(dx) * 1.3) {
          activePullRef.current = true;
        } else if (Math.abs(dx) > 12 || dy < -8) {
          startRef.current = null;
          return;
        } else {
          return;
        }
      }

      const damped = Math.min(MAX_PULL_PX, Math.max(0, dy * 0.48));
      distRef.current = damped;
      setPullDist(damped);
    },
    [],
  );

  const handleTouchEnd = useCallback(() => {
    const shouldTrigger = activePullRef.current && distRef.current >= TRIGGER_PX;
    startRef.current = null;
    activePullRef.current = false;

    if (shouldTrigger && !refreshingRef.current) {
      refreshingRef.current = true;
      setRefreshing(true);
      setPullDist(44);
      Promise.resolve(onRefresh())
        .catch(() => undefined)
        .finally(() => {
          refreshingRef.current = false;
          setRefreshing(false);
          distRef.current = 0;
          setPullDist(0);
        });
    } else {
      distRef.current = 0;
      setPullDist(0);
    }
  }, [onRefresh]);

  const showIndicator = pullDist > 6 || refreshing;
  const ready = pullDist >= TRIGGER_PX;

  return (
    <div
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      onTouchCancel={handleTouchEnd}
      className="relative"
    >
      <div
        aria-hidden={!showIndicator}
        style={{
          height: showIndicator ? `${Math.max(refreshing ? 44 : 0, pullDist)}px` : '0px',
          opacity: showIndicator ? 1 : 0,
        }}
        className="overflow-hidden flex items-center justify-center transition-[height,opacity] duration-150"
      >
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[var(--bg-card)] border border-[var(--border-strong)] text-[11px] font-bold text-[var(--text-secondary)] shadow-xs">
          <RefreshCw
            className={`w-3.5 h-3.5 text-[var(--accent)] ${
              refreshing ? 'animate-spin' : ready ? 'rotate-180 transition-transform' : 'transition-transform'
            }`}
          />
          <span>
            {refreshing
              ? t.syncing
              : ready
                ? t.releaseToRefreshHint
                : t.pullToRefreshHint}
          </span>
        </div>
      </div>
      {children}
    </div>
  );
}
