import { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  Database,
  Download,
  DownloadCloud,
  Languages,
  RefreshCw,
  Smartphone,
  Upload,
  X,
} from 'lucide-react';
import type { AssetPrecacheState } from '../hooks/useAssetPrecache';
import type { ExportBackupResult } from '../hooks/useHeroNotes';
import { useI18n } from '../i18n/I18nContext';
import { formatExactTimestampLocalized } from '../i18n/translations';
import { isNativeApp } from '../services/native';
import type { BuildsDataset } from '../types/builds';

interface SettingsModalProps {
  open: boolean;
  onClose: () => void;
  noteCount: number;
  onExportNotes: () => Promise<ExportBackupResult>;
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
  const { lang, setLang, t } = useI18n();
  const native = isNativeApp();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [showPasteBox, setShowPasteBox] = useState(false);
  const [pasteText, setPasteText] = useState('');
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  useEffect(() => {
    if (!open) {
      setFeedback(null);
      setShowPasteBox(false);
      setPasteText('');
      return;
    }
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  if (!open) return null;

  const handleExport = async () => {
    try {
      const result = await onExportNotes();
      setFeedback({
        type: 'success',
        message:
          result.method === 'clipboard'
            ? t.copiedNotesFeedback(result.count)
            : t.exportedNotesFeedback(result.count),
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : t.importFailedFallback,
      });
    }
  };

  const handlePasteImport = () => {
    try {
      const result = onImportNotes(pasteText);
      setPasteText('');
      setShowPasteBox(false);
      setFeedback({
        type: 'success',
        message: t.importedNotesFeedback(result.importedCount, result.totalCount),
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : t.importFailedFallback,
      });
    }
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
        message: t.importedNotesFeedback(result.importedCount, result.totalCount),
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : t.importFailedFallback,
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
            {t.settingsTitle}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.closeSettings}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-[#98A2B3] hover:text-[#F4F6FA] hover:bg-white/[0.06]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 space-y-3.5">
          {/* Language */}
          <div className="rounded-xl bg-[#0B0D11] border border-white/[0.07] p-3.5 space-y-2.5">
            <div className="flex items-center gap-1.5">
              <Languages className="w-3.5 h-3.5 text-[#E5B552]" />
              <h3 className="text-xs font-bold tracking-wider text-[#E5B552]">
                {t.languageTitle}
              </h3>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setLang('en')}
                aria-pressed={lang === 'en'}
                className={`h-9 rounded-xl border text-xs font-bold transition-transform active:scale-95 ${
                  lang === 'en'
                    ? 'bg-[#E5B552]/18 border-[#E5B552]/65 text-[#F6D588]'
                    : 'bg-[#181B22] border-white/10 text-[#98A2B3] hover:text-[#F4F6FA]'
                }`}
              >
                {t.langEnglish}
              </button>
              <button
                type="button"
                onClick={() => setLang('fa')}
                aria-pressed={lang === 'fa'}
                className={`h-9 rounded-xl border text-xs font-bold transition-transform active:scale-95 ${
                  lang === 'fa'
                    ? 'bg-[#E5B552]/18 border-[#E5B552]/65 text-[#F6D588]'
                    : 'bg-[#181B22] border-white/10 text-[#98A2B3] hover:text-[#F4F6FA]'
                }`}
              >
                {t.langPersian}
              </button>
            </div>
            <p className="text-[11px] text-[#98A2B3] leading-relaxed">
              {t.languageHint}
            </p>
          </div>

          {/* Offline Icons Pack */}
          {precache.supported && (
            <div className="rounded-xl bg-[#0B0D11] border border-white/[0.07] p-3.5 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <DownloadCloud className="w-3.5 h-3.5 text-[#E5B552]" />
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[#E5B552]">
                    {t.offlineIconsTitle}
                  </h3>
                </div>
                <span dir="ltr" className="text-[11px] font-semibold tabular-nums text-[#F4F6FA]">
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
                  ? t.offlineIconsReady
                  : precache.status === 'downloading'
                    ? t.offlineIconsDownloading(precache.percent)
                    : t.offlineIconsIdle}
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
                    ? t.offlineIconsCachingBtn(precache.percent)
                    : online
                      ? t.offlineIconsDownloadBtn
                      : t.offlineIconsConnectBtn}
                </button>
              )}
            </div>
          )}

          {/* Personal Notes Backup */}
          <div className="rounded-xl bg-[#0B0D11] border border-white/[0.07] p-3.5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#E5B552]">
                {t.notesBackupTitle}
              </h3>
              <span className="text-xs text-[#98A2B3] tabular-nums">
                {t.notesSavedCount(noteCount)}
              </span>
            </div>

            <p className="text-xs text-[#98A2B3] leading-relaxed">
              {t.notesBackupDesc}
            </p>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => void handleExport()}
                className="h-10 px-3 rounded-xl bg-[#E5B552]/18 border border-[#E5B552]/50 text-xs font-bold text-[#F6D588] flex items-center justify-center gap-1.5 active:scale-95 transition-transform"
              >
                <Download className="w-3.5 h-3.5" />
                {t.exportJsonBtn}
              </button>

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="h-10 px-3 rounded-xl bg-[#181B22] border border-white/10 text-xs font-bold text-[#F4F6FA] flex items-center justify-center gap-1.5 active:scale-95 transition-transform"
              >
                <Upload className="w-3.5 h-3.5" />
                {t.importJsonBtn}
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="application/json,.json,text/plain"
                onChange={(e) => void handleFileChange(e)}
                className="hidden"
              />
            </div>

            {native && (
              <div className="space-y-2">
                <button
                  type="button"
                  onClick={() => setShowPasteBox((v) => !v)}
                  className="text-[11px] font-medium text-[#E5B552] hover:underline"
                >
                  {t.pasteJsonToggle}
                </button>
                {showPasteBox && (
                  <div className="space-y-2">
                    <textarea
                      value={pasteText}
                      onChange={(e) => setPasteText(e.target.value)}
                      rows={3}
                      dir="ltr"
                      placeholder={t.pasteJsonPlaceholder}
                      className="w-full rounded-xl bg-[#111318] border border-white/10 p-2.5 text-xs text-[#F4F6FA] placeholder:text-[#667085] focus:outline-none focus:border-[#E5B552]/50"
                    />
                    <button
                      type="button"
                      onClick={handlePasteImport}
                      disabled={!pasteText.trim()}
                      className="w-full h-9 rounded-xl bg-[#181B22] border border-[#E5B552]/40 text-xs font-bold text-[#F6D588] disabled:opacity-40 active:scale-95 transition-transform"
                    >
                      {t.restorePastedBtn}
                    </button>
                  </div>
                )}
              </div>
            )}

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

          {/* Offline & Build Dataset Info */}
          <div className="rounded-xl bg-[#0B0D11] border border-white/[0.07] p-3.5 space-y-2.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <Database className="w-3.5 h-3.5 text-[#98A2B3]" />
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#D0D5DD]">
                  {t.datasetTitle}
                </h3>
              </div>
              <span
                className={`text-[11px] font-semibold ${
                  online ? 'text-[#3FD67F]' : 'text-[#F59E0B]'
                }`}
              >
                {online ? t.online : t.offlineMode}
              </span>
            </div>

            {dataset && (
              <dl className="grid grid-cols-2 gap-y-1.5 text-xs">
                <dt className="text-[#98A2B3]">{t.datasetPatch}</dt>
                <dd dir="ltr" className="text-end font-semibold text-[#F4F6FA] tabular-nums">
                  {dataset.patch}
                </dd>
                <dt className="text-[#98A2B3]">{t.datasetSource}</dt>
                <dd className="text-end font-semibold text-[#F4F6FA]">
                  {dataset.source === 'stratz' ? t.datasetSourceStratz : t.datasetSourceMock}
                </dd>
                <dt className="text-[#98A2B3]">{t.datasetHeroes}</dt>
                <dd className="text-end font-semibold text-[#F4F6FA] tabular-nums">
                  {dataset.heroes.length}
                </dd>
                <dt className="text-[#98A2B3]">{t.datasetLastSync}</dt>
                <dd className="text-end font-semibold text-[#F4F6FA] tabular-nums">
                  {formatExactTimestampLocalized(dataset.generatedAt, lang)}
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
              {refreshing ? t.refreshingBuildsBtn : t.refreshBuildsNowBtn}
            </button>
          </div>

          {!native && (
            <div className="flex items-start gap-2 text-[11px] text-[#98A2B3] px-1">
              <Smartphone className="w-3.5 h-3.5 text-[#E5B552] shrink-0 mt-0.5" />
              <span>{t.installTip}</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
