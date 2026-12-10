import { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  Database,
  Download,
  DownloadCloud,
  RefreshCw,
  Smartphone,
  Upload,
  X,
} from 'lucide-react';
import type { AssetPrecacheState } from '../hooks/useAssetPrecache';
import type { BuildsDataset } from '../types/builds';
import { formatExactTimestamp } from '../utils/format';

interface SettingsModalProps {
  open: boolean;
  onClose: () => void;
  noteCount: number;
  onExportNotes: () => number;
  onImportNotes: (rawJson: string) => { importedCount: number; totalCount: number };
  dataset: BuildsDataset | null;
  online: boolean;
  refreshing: boolean;
  onRefreshBuilds: () => void;
  precache: AssetPrecacheState;
}

export function SettingsModal({
  open,
  onClose,
  noteCount,
  onExportNotes,
  onImportNotes,
  dataset,
  online,
  refreshing,
  onRefreshBuilds,
  precache,
}: SettingsModalProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  useEffect(() => {
    if (!open) {
      setFeedback(null);
      return;
    }
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  if (!open) return null;

  const handleExport = () => {
    const count = onExportNotes();
    setFeedback({
      type: 'success',
      message: `Exported ${count} hero ${count === 1 ? 'note' : 'notes'} as JSON.`,
    });
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    try {
      const text = await file.text();
      const result = onImportNotes(text);
      setFeedback({
        type: 'success',
        message: `Imported ${result.importedCount} hero ${
          result.importedCount === 1 ? 'note' : 'notes'
        } (${result.totalCount} total saved).`,
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : 'Failed to import notes.',
      });
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-modal-title"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/80 p-3"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-md max-h-[90dvh] overflow-y-auto rounded-2xl bg-[#111318] border border-white/10 shadow-2xl">
        <div className="px-4 py-3 border-b border-white/[0.08] flex items-center justify-between sticky top-0 bg-[#111318] z-10">
          <h2 id="settings-modal-title" className="text-sm font-bold text-[#F4F6FA]">
            Stash Settings & Backup
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="w-8 h-8 rounded-lg flex items-center justify-center text-[#98A2B3] hover:text-[#F4F6FA] hover:bg-white/[0.06]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 space-y-3.5">
          {precache.supported && (
            <div className="rounded-xl bg-[#0B0D11] border border-white/[0.07] p-3.5 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <DownloadCloud className="w-3.5 h-3.5 text-[#E5B552]" />
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[#E5B552]">
                    Offline Icons Pack
                  </h3>
                </div>
                <span className="text-[11px] font-semibold tabular-nums text-[#F4F6FA]">
                  {precache.cached} / {precache.total}
                </span>
              </div>

              <div className="w-full h-2 rounded-full bg-[#181B22] overflow-hidden">
                <div
                  className={`h-full transition-[width] duration-300 ${
                    precache.status === 'ready' ? 'bg-[#3FD67F]' : 'bg-[#E5B552]'
                  }`}
                  style={{ width: `${precache.percent}%` }}
                />
              </div>

              <p className="text-[11px] text-[#98A2B3] leading-relaxed">
                {precache.status === 'ready'
                  ? 'All hero, item, and ability icons are saved on this device for instant offline viewing.'
                  : precache.status === 'downloading'
                    ? `Downloading hero, item & ability icons in the background (${precache.percent}%)...`
                    : 'Downloads all hero, item, and ability icons once so every page works offline.'}
              </p>

              {precache.status !== 'ready' && (
                <button
                  type="button"
                  onClick={precache.startPrecache}
                  disabled={precache.status === 'downloading' || !online}
                  className="w-full h-9 rounded-xl bg-[#E5B552]/18 border border-[#E5B552]/50 text-xs font-bold text-[#F6D588] flex items-center justify-center gap-1.5 disabled:opacity-50 active:scale-95 transition-transform"
                >
                  <DownloadCloud className="w-3.5 h-3.5" />
                  {precache.status === 'downloading'
                    ? `Caching Icons (${precache.percent}%)...`
                    : online
                      ? 'Download All Icons Now'
                      : 'Connect to Internet to Download'}
                </button>
              )}
            </div>
          )}

          <div className="rounded-xl bg-[#0B0D11] border border-white/[0.07] p-3.5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#E5B552]">
                Personal Notes Backup
              </h3>
              <span className="text-xs text-[#98A2B3] tabular-nums">
                {noteCount} saved
              </span>
            </div>

            <p className="text-xs text-[#98A2B3] leading-relaxed">
              Your matchup notes are stored locally on this phone. Export a JSON
              backup anytime so you never lose them if browser data is cleared.
            </p>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={handleExport}
                className="h-10 px-3 rounded-xl bg-[#E5B552]/18 border border-[#E5B552]/50 text-xs font-bold text-[#F6D588] flex items-center justify-center gap-1.5 active:scale-95 transition-transform"
              >
                <Download className="w-3.5 h-3.5" />
                Export JSON
              </button>

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="h-10 px-3 rounded-xl bg-[#181B22] border border-white/10 text-xs font-bold text-[#F4F6FA] flex items-center justify-center gap-1.5 active:scale-95 transition-transform"
              >
                <Upload className="w-3.5 h-3.5" />
                Import JSON
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="application/json,.json"
                onChange={(e) => void handleFileChange(e)}
                className="hidden"
              />
            </div>

            {feedback && (
              <div
                className={`rounded-lg px-2.5 py-2 text-xs flex items-center gap-1.5 ${
                  feedback.type === 'success'
                    ? 'bg-[#3FD67F]/12 text-[#3FD67F] border border-[#3FD67F]/30'
                    : 'bg-[#E05246]/12 text-[#F06454] border border-[#E05246]/30'
                }`}
              >
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                <span>{feedback.message}</span>
              </div>
            )}
          </div>

          <div className="rounded-xl bg-[#0B0D11] border border-white/[0.07] p-3.5 space-y-2.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <Database className="w-3.5 h-3.5 text-[#98A2B3]" />
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#D0D5DD]">
                  Build Dataset
                </h3>
              </div>
              <span
                className={`text-[11px] font-semibold ${
                  online ? 'text-[#3FD67F]' : 'text-[#F59E0B]'
                }`}
              >
                {online ? 'Online' : 'Offline Mode'}
              </span>
            </div>

            {dataset && (
              <dl className="grid grid-cols-2 gap-y-1.5 text-xs">
                <dt className="text-[#98A2B3]">Patch</dt>
                <dd className="text-right font-semibold text-[#F4F6FA] tabular-nums">
                  {dataset.patch}
                </dd>
                <dt className="text-[#98A2B3]">Source</dt>
                <dd className="text-right font-semibold text-[#F4F6FA]">
                  {dataset.source === 'stratz' ? 'STRATZ Daily' : 'Sample Data'}
                </dd>
                <dt className="text-[#98A2B3]">Heroes</dt>
                <dd className="text-right font-semibold text-[#F4F6FA] tabular-nums">
                  {dataset.heroes.length}
                </dd>
                <dt className="text-[#98A2B3]">Last Sync</dt>
                <dd className="text-right font-semibold text-[#F4F6FA] tabular-nums">
                  {formatExactTimestamp(dataset.generatedAt)}
                </dd>
              </dl>
            )}

            <button
              type="button"
              onClick={onRefreshBuilds}
              disabled={refreshing}
              className="w-full h-9 rounded-xl bg-[#181B22] border border-white/10 text-xs font-semibold text-[#E5B552] flex items-center justify-center gap-1.5 disabled:opacity-50 active:scale-95 transition-transform"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
              {refreshing ? 'Refreshing builds...' : 'Refresh Builds Now'}
            </button>
          </div>

          <div className="flex items-start gap-2 text-[11px] text-[#98A2B3] px-1">
            <Smartphone className="w-3.5 h-3.5 text-[#E5B552] shrink-0 mt-0.5" />
            <span>
              Install Stash from your Android browser menu for instant offline
              access and full-screen AMOLED viewing beside your keyboard.
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
