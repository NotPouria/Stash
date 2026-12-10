import {
  ArrowLeft,
  CheckCircle2,
  DownloadCloud,
  LayoutGrid,
  RefreshCw,
  Settings,
  Sun,
  Trophy,
  Wifi,
  WifiOff,
} from 'lucide-react';
import type { AssetPrecacheState } from '../hooks/useAssetPrecache';
import type { WakeLockState } from '../hooks/useWakeLock';
import type { BuildsDataset, HeroBuild } from '../types/builds';
import { ATTRIBUTE_META, formatRelativeTime } from '../utils/format';
import { AttributeIcon } from './AttributeIcon';

export type HomeTab = 'heroes' | 'tiers';

interface HeaderProps {
  selectedHero: HeroBuild | null;
  onBack: () => void;
  homeTab: HomeTab;
  onChangeHomeTab: (tab: HomeTab) => void;
  dataset: BuildsDataset | null;
  fromCache: boolean;
  online: boolean;
  refreshing: boolean;
  onRefresh: () => void;
  wakeLock: WakeLockState;
  precache: AssetPrecacheState;
  onOpenSettings: () => void;
}

export function Header({
  selectedHero,
  onBack,
  homeTab,
  onChangeHomeTab,
  dataset,
  fromCache,
  online,
  refreshing,
  onRefresh,
  wakeLock,
  precache,
  onOpenSettings,
}: HeaderProps) {
  const syncLabel = dataset
    ? dataset.source === 'mock'
      ? 'Sample'
      : formatRelativeTime(dataset.generatedAt)
    : 'Syncing...';

  return (
    <div className="bg-[#050608] border-b border-white/[0.08]">
      <div className="max-w-4xl mx-auto px-3 py-2 flex items-center justify-between gap-2">
        {selectedHero ? (
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={onBack}
              aria-label="Back to hero list"
              className="w-10 h-10 -ml-1 flex items-center justify-center rounded-xl bg-[#111318] border border-white/[0.08] text-[#F4F6FA] active:scale-95 transition-transform shrink-0"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div className="flex flex-col min-w-0">
              <div className="flex items-center gap-1.5 min-w-0">
                <h1 className="text-base font-bold tracking-tight text-[#F4F6FA] truncate">
                  {selectedHero.name}
                </h1>
                <AttributeIcon attr={selectedHero.primaryAttr} className="w-4 h-4 shrink-0" />
              </div>
              <span className="text-[11px] text-[#98A2B3] leading-tight">
                {ATTRIBUTE_META[selectedHero.primaryAttr].label}
                {dataset ? ` · Patch ${dataset.patch}` : ''}
              </span>
            </div>
          </div>
        ) : (
          <div className="flex items-center gap-2 min-w-0">
            <img
              src="./icons/icon.svg"
              alt="Stash logo"
              className="w-7 h-7 rounded-lg shrink-0"
            />
            <div className="flex items-center gap-1.5">
              <span className="text-base font-extrabold tracking-wider text-[#F4F6FA]">
                STASH
              </span>
              <span className="text-[10px] font-semibold uppercase tracking-widest px-1.5 py-0.5 rounded bg-[#E5B552]/15 text-[#E5B552] border border-[#E5B552]/25">
                Dota 2
              </span>
            </div>
          </div>
        )}

        <div className="flex items-center gap-1.5 shrink-0">
          {wakeLock.supported && (
            <button
              type="button"
              onClick={() => void wakeLock.toggle()}
              aria-pressed={wakeLock.active}
              title={wakeLock.active ? 'Screen Wake Lock active' : 'Keep Screen Awake'}
              className={`h-9 px-2.5 rounded-xl border text-xs font-semibold flex items-center gap-1.5 transition-transform active:scale-95 ${
                wakeLock.active
                  ? 'bg-[#E5B552]/20 border-[#E5B552]/60 text-[#F6D588]'
                  : 'bg-[#111318] border-white/[0.08] text-[#98A2B3] hover:text-[#F4F6FA]'
              }`}
            >
              <Sun className="w-3.5 h-3.5" />
              <span className="hidden xs:inline sm:inline">Awake</span>
            </button>
          )}

          <button
            type="button"
            onClick={onOpenSettings}
            aria-label="Settings and backup"
            className="w-9 h-9 rounded-xl bg-[#111318] border border-white/[0.08] text-[#98A2B3] hover:text-[#F4F6FA] flex items-center justify-center active:scale-95 transition-transform"
          >
            <Settings className="w-4 h-4" />
          </button>
        </div>
      </div>

      {!selectedHero && (
        <div className="max-w-4xl mx-auto px-3 pb-2 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#111318] border border-white/[0.07] text-[11px] text-[#98A2B3] min-w-0">
              <span className="inline-flex items-center gap-1 font-medium shrink-0">
                {online ? (
                  <>
                    <Wifi className="w-3 h-3 text-[#3FD67F]" />
                    <span className="text-[#3FD67F]">Online</span>
                  </>
                ) : (
                  <>
                    <WifiOff className="w-3 h-3 text-[#F59E0B]" />
                    <span className="text-[#F59E0B]">Offline</span>
                  </>
                )}
              </span>
              <span className="text-white/20">•</span>
              <span className="font-semibold text-[#F4F6FA] tabular-nums shrink-0">
                {dataset ? dataset.patch : '...'}
              </span>
              <span className="text-white/20">•</span>
              {precache.status === 'downloading' ? (
                <span className="inline-flex items-center gap-1 text-[#E5B552] font-medium tabular-nums truncate">
                  <DownloadCloud className="w-3 h-3 shrink-0 animate-pulse" />
                  <span>Icons {precache.percent}%</span>
                </span>
              ) : precache.status === 'ready' && precache.total > 0 ? (
                <span className="inline-flex items-center gap-1 text-[#3FD67F]/90 font-medium truncate">
                  <CheckCircle2 className="w-3 h-3 shrink-0" />
                  <span className="truncate">
                    {fromCache ? `${syncLabel} (Cached)` : 'Offline Ready'}
                  </span>
                </span>
              ) : (
                <span className="truncate tabular-nums">
                  {fromCache ? `${syncLabel} (Cached)` : syncLabel}
                </span>
              )}
            </div>

            <button
              type="button"
              onClick={onRefresh}
              disabled={refreshing}
              aria-label="Refresh build data"
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#111318] border border-white/[0.08] text-[11px] font-semibold text-[#E5B552] hover:bg-[#181B22] disabled:opacity-50 active:scale-95 transition-transform shrink-0"
            >
              <RefreshCw className={`w-3 h-3 ${refreshing ? 'animate-spin' : ''}`} />
              <span>{refreshing ? 'Syncing' : 'Refresh'}</span>
            </button>
          </div>

          <div
            role="tablist"
            aria-label="Main view"
            className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-[#0D0F14] border border-white/[0.07]"
          >
            <button
              type="button"
              role="tab"
              aria-selected={homeTab === 'heroes'}
              onClick={() => onChangeHomeTab('heroes')}
              className={`h-8 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-transform active:scale-[0.98] ${
                homeTab === 'heroes'
                  ? 'bg-[#181B22] text-[#F4F6FA] border border-white/[0.12] shadow-sm'
                  : 'text-[#98A2B3] hover:text-[#F4F6FA] border border-transparent'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              <span>Heroes</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={homeTab === 'tiers'}
              onClick={() => onChangeHomeTab('tiers')}
              className={`h-8 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-transform active:scale-[0.98] ${
                homeTab === 'tiers'
                  ? 'bg-[#E5B552]/18 text-[#F6D588] border border-[#E5B552]/50 shadow-sm'
                  : 'text-[#98A2B3] hover:text-[#F4F6FA] border border-transparent'
              }`}
            >
              <Trophy className="w-3.5 h-3.5" />
              <span>Tier List</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
