import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowDownToLine,
  Check,
  CheckCircle2,
  Database,
  Download,
  DownloadCloud,
  Languages,
  Palette,
  RefreshCw,
  Smartphone,
  Sparkles,
  Upload,
  X,
} from 'lucide-react';
import type { AppUpdateState } from '../hooks/useAppUpdate';
import type { AssetPrecacheState } from '../hooks/useAssetPrecache';
import type { ExportBackupResult } from '../hooks/useHeroNotes';
import { useI18n } from '../i18n/I18nContext';
import { formatExactTimestampLocalized } from '../i18n/translations';
import { formatFileSizeMb } from '../services/appUpdater';
import { isNativeApp } from '../services/native';
import { DEFAULT_THEME, THEMES, useTheme } from '../theme/ThemeContext';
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
  appUpdate: AppUpdateState;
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
  appUpdate,
}: SettingsModalProps) {
  const { lang, isFa, setLang, t } = useI18n();
  const { theme, setTheme } = useTheme();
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
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-xs p-3"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-md max-h-[90dvh] overflow-y-auto rounded-2xl bg-[var(--bg-card)] border border-[var(--border-strong)] shadow-2xl">
        <div className="px-4 py-3 border-b border-[var(--border-subtle)] flex items-center justify-between sticky top-0 bg-[var(--bg-card)] z-10">
          <h2 id="settings-modal-title" className="text-sm font-bold text-[var(--text-primary)]">
            {t.settingsTitle}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.closeSettings}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 space-y-3.5">
          {/* Appearance Theme Picker (5 Themes) */}
          <div className="rounded-xl bg-[var(--bg-inset)] border border-[var(--border-subtle)] p-3.5 space-y-2.5">
            <div className="flex items-center gap-1.5">
              <Palette className="w-3.5 h-3.5 text-[var(--accent)]" />
              <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--accent-text)]">
                {t.themeTitle}
              </h3>
            </div>

            <div className="space-y-1.5">
              {THEMES.map((item) => {
                const isActive = theme === item.id;
                const tagline = isFa ? item.taglineFa : item.taglineEn;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setTheme(item.id)}
                    aria-pressed={isActive}
                    className={`w-full px-3 py-2 rounded-xl border flex items-center justify-between gap-2.5 text-start transition-transform active:scale-[0.98] ${
                      isActive
                        ? 'bg-[var(--accent-soft)] border-[var(--accent-border)] ring-1 ring-[var(--accent-border)]'
                        : 'bg-[var(--bg-card)] border-[var(--border-subtle)] hover:border-[var(--border-strong)]'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div
                        className="flex items-center -space-x-1.5 shrink-0"
                        dir="ltr"
                        aria-hidden="true"
                      >
                        {item.swatches.map((hex, i) => (
                          <span
                            key={i}
                            className="w-5 h-5 rounded-full border border-black/25 shadow-xs"
                            style={{ backgroundColor: hex }}
                          />
                        ))}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span
                            dir="ltr"
                            className="text-xs font-bold text-[var(--text-primary)] truncate"
                          >
                            {item.name}
                          </span>
                          {item.id === DEFAULT_THEME && (
                            <span className="px-1.5 py-0.5 rounded bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[9.5px] font-semibold text-[var(--text-secondary)] shrink-0">
                              {t.themeDefaultBadge}
                            </span>
                          )}
                        </div>
                        <p className="text-[10.5px] text-[var(--text-secondary)] truncate leading-tight mt-0.5">
                          {tagline}
                        </p>
                      </div>
                    </div>

                    <span
                      className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 border ${
                        isActive
                          ? 'bg-[var(--accent)] border-[var(--accent)] text-[var(--accent-on)]'
                          : 'border-[var(--border-strong)] bg-transparent'
                      }`}
                    >
                      {isActive && <Check className="w-3 h-3 stroke-[3]" />}
                    </span>
                  </button>
                );
              })}
            </div>

            <p className="text-[11px] text-[var(--text-secondary)] leading-relaxed">
              {t.themeHint}
            </p>
          </div>

          {/* Language */}
          <div className="rounded-xl bg-[var(--bg-inset)] border border-[var(--border-subtle)] p-3.5 space-y-2.5">
            <div className="flex items-center gap-1.5">
              <Languages className="w-3.5 h-3.5 text-[var(--accent)]" />
              <h3 className="text-xs font-bold tracking-wider text-[var(--accent-text)]">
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
                    ? 'bg-[var(--accent-soft)] border-[var(--accent-border)] text-[var(--accent-text)]'
                    : 'bg-[var(--bg-card)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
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
                    ? 'bg-[var(--accent-soft)] border-[var(--accent-border)] text-[var(--accent-text)]'
                    : 'bg-[var(--bg-card)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {t.langPersian}
              </button>
            </div>
            <p className="text-[11px] text-[var(--text-secondary)] leading-relaxed">
              {t.languageHint}
            </p>
          </div>

          {/* Offline Icons Pack */}
          {precache.supported && (
            <div className="rounded-xl bg-[var(--bg-inset)] border border-[var(--border-subtle)] p-3.5 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <DownloadCloud className="w-3.5 h-3.5 text-[var(--accent)]" />
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--accent-text)]">
                    {t.offlineIconsTitle}
                  </h3>
                </div>
                <span
                  dir="ltr"
                  className="text-[11px] font-semibold tabular-nums text-[var(--text-primary)]"
                >
                  {precache.cached} / {precache.total}
                </span>
              </div>

              <div className="w-full h-2 rounded-full bg-[var(--bg-card)] border border-[var(--border-subtle)] overflow-hidden">
                <div
                  className="h-full transition-[width] duration-300"
                  style={{
                    width: `${precache.percent}%`,
                    backgroundColor:
                      precache.status === 'ready' ? 'var(--win)' : 'var(--accent)',
                  }}
                />
              </div>

              <p className="text-[11px] text-[var(--text-secondary)] leading-relaxed">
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
                  className="w-full h-9 rounded-xl bg-[var(--accent-soft)] border border-[var(--accent-border)] text-xs font-bold text-[var(--accent-text)] flex items-center justify-center gap-1.5 disabled:opacity-50 active:scale-95 transition-transform"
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
          <div className="rounded-xl bg-[var(--bg-inset)] border border-[var(--border-subtle)] p-3.5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--accent-text)]">
                {t.notesBackupTitle}
              </h3>
              <span className="text-xs text-[var(--text-secondary)] tabular-nums">
                {t.notesSavedCount(noteCount)}
              </span>
            </div>

            <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
              {t.notesBackupDesc}
            </p>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => void handleExport()}
                className="h-10 px-3 rounded-xl bg-[var(--accent-soft)] border border-[var(--accent-border)] text-xs font-bold text-[var(--accent-text)] flex items-center justify-center gap-1.5 active:scale-95 transition-transform"
              >
                <Download className="w-3.5 h-3.5" />
                {t.exportJsonBtn}
              </button>

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="h-10 px-3 rounded-xl bg-[var(--bg-card)] border border-[var(--border-strong)] text-xs font-bold text-[var(--text-primary)] flex items-center justify-center gap-1.5 active:scale-95 transition-transform"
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
                  className="text-[11px] font-medium text-[var(--accent-text)] hover:underline"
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
                      className="w-full rounded-xl bg-[var(--bg-card)] border border-[var(--border-strong)] p-2.5 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent-border)]"
                    />
                    <button
                      type="button"
                      onClick={handlePasteImport}
                      disabled={!pasteText.trim()}
                      className="w-full h-9 rounded-xl bg-[var(--accent-soft)] border border-[var(--accent-border)] text-xs font-bold text-[var(--accent-text)] disabled:opacity-40 active:scale-95 transition-transform"
                    >
                      {t.restorePastedBtn}
                    </button>
                  </div>
                )}
              </div>
            )}

            {feedback && (
              <div
                className={`rounded-lg px-2.5 py-2 text-xs flex items-center gap-1.5 border ${
                  feedback.type === 'success'
                    ? 'bg-[var(--win-soft)] text-[var(--win)] border-[var(--win-border)]'
                    : 'bg-[var(--loss-soft)] text-[var(--loss)] border-[var(--loss-border)]'
                }`}
              >
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                <span>{feedback.message}</span>
              </div>
            )}
          </div>

          {/* App Version & Check for Updates */}
          <div className="rounded-xl bg-[var(--bg-inset)] border border-[var(--border-subtle)] p-3.5 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <ArrowDownToLine className="w-3.5 h-3.5 text-[var(--accent)]" />
                <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--accent-text)]">
                  {t.appUpdatesTitle}
                </h3>
              </div>
              <span
                dir="ltr"
                className="px-2 py-0.5 rounded-md bg-[var(--bg-card)] border border-[var(--border-subtle)] text-[11px] font-bold text-[var(--text-primary)] tabular-nums"
              >
                {appUpdate.currentInfo.isNative
                  ? `v${appUpdate.currentInfo.version}`
                  : appUpdate.currentInfo.version}
              </span>
            </div>

            {appUpdate.status === 'update-available' && appUpdate.latestRelease && (
              <div className="rounded-xl bg-[var(--win-soft)] border border-[var(--win-border)] p-3 space-y-2">
                <div className="flex items-center gap-1.5 text-xs font-bold text-[var(--win)]">
                  <Sparkles className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    {t.appUpdateAvailableMsg(
                      appUpdate.latestRelease.version,
                      formatFileSizeMb(appUpdate.latestRelease.sizeBytes),
                    )}
                  </span>
                </div>
                <p className="text-[11px] text-[var(--text-secondary)] leading-relaxed">
                  {t.apkInPlaceNote}
                </p>
                <a
                  href={appUpdate.latestRelease.downloadUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full h-9.5 rounded-xl bg-[var(--accent)] text-xs font-extrabold text-[var(--accent-on)] flex items-center justify-center gap-1.5 active:scale-95 transition-transform"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>
                    {t.downloadUpdateApkBtn(appUpdate.latestRelease.version)}
                  </span>
                </a>
              </div>
            )}

            {appUpdate.status === 'web-update-ready' && (
              <div className="rounded-xl bg-[var(--win-soft)] border border-[var(--win-border)] p-3 space-y-2">
                <div className="flex items-center gap-1.5 text-xs font-bold text-[var(--win)]">
                  <Sparkles className="w-3.5 h-3.5 shrink-0" />
                  <span>{t.webUpdateReadyMsg}</span>
                </div>
                <button
                  type="button"
                  onClick={appUpdate.applyWebUpdate}
                  className="w-full h-9 rounded-xl bg-[var(--accent)] text-xs font-extrabold text-[var(--accent-on)] flex items-center justify-center gap-1.5 active:scale-95 transition-transform"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>{t.reloadToUpdateBtn}</span>
                </button>
              </div>
            )}

            {appUpdate.status === 'up-to-date' && (
              <div className="rounded-lg px-2.5 py-2 text-xs flex items-center gap-1.5 border bg-[var(--win-soft)] text-[var(--win)] border-[var(--win-border)]">
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                <span>
                  {t.appUpToDateMsg(
                    appUpdate.currentInfo.isNative
                      ? `v${appUpdate.currentInfo.version}`
                      : appUpdate.currentInfo.version,
                  )}
                </span>
              </div>
            )}

            {appUpdate.status === 'offline' && (
              <div className="rounded-lg px-2.5 py-2 text-xs flex items-center gap-1.5 border bg-[var(--warn-soft)] text-[var(--warn)] border-[var(--warn-border)]">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                <span>{t.updateOfflineMsg}</span>
              </div>
            )}

            {appUpdate.status === 'error' && (
              <div className="rounded-lg px-2.5 py-2 text-xs flex items-center gap-1.5 border bg-[var(--loss-soft)] text-[var(--loss)] border-[var(--loss-border)]">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                <span>{t.updateErrorMsg}</span>
              </div>
            )}

            <button
              type="button"
              onClick={() => void appUpdate.checkForUpdates()}
              disabled={appUpdate.status === 'checking'}
              className="w-full h-9 rounded-xl bg-[var(--bg-card)] border border-[var(--border-strong)] text-xs font-semibold text-[var(--accent-text)] flex items-center justify-center gap-1.5 disabled:opacity-50 active:scale-95 transition-transform"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${
                  appUpdate.status === 'checking' ? 'animate-spin' : ''
                }`}
              />
              <span>
                {appUpdate.status === 'checking'
                  ? t.checkingUpdatesBtn
                  : t.checkForUpdatesBtn}
              </span>
            </button>
          </div>

          {/* Offline & Build Dataset Info */}
          <div className="rounded-xl bg-[var(--bg-inset)] border border-[var(--border-subtle)] p-3.5 space-y-2.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <Database className="w-3.5 h-3.5 text-[var(--text-secondary)]" />
                <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--text-primary)]">
                  {t.datasetTitle}
                </h3>
              </div>
              <span
                className={`text-[11px] font-semibold ${
                  online ? 'text-[var(--win)]' : 'text-[var(--warn)]'
                }`}
              >
                {online ? t.online : t.offlineMode}
              </span>
            </div>

            {dataset && (
              <dl className="grid grid-cols-2 gap-y-1.5 text-xs">
                <dt className="text-[var(--text-secondary)]">{t.datasetPatch}</dt>
                <dd
                  dir="ltr"
                  className="text-end font-semibold text-[var(--text-primary)] tabular-nums"
                >
                  {dataset.patch}
                </dd>
                <dt className="text-[var(--text-secondary)]">{t.datasetSource}</dt>
                <dd className="text-end font-semibold text-[var(--text-primary)]">
                  {dataset.source === 'stratz' ? t.datasetSourceStratz : t.datasetSourceMock}
                </dd>
                <dt className="text-[var(--text-secondary)]">{t.datasetHeroes}</dt>
                <dd
                  className="text-end font-semibold text-[var(--text-primary)] tabular-nums"
                >
                  {dataset.heroes.length}
                </dd>
                <dt className="text-[var(--text-secondary)]">{t.datasetLastSync}</dt>
                <dd className="text-end font-semibold text-[var(--text-primary)] tabular-nums">
                  {formatExactTimestampLocalized(dataset.generatedAt, lang)}
                </dd>
              </dl>
            )}

            <button
              type="button"
              onClick={onRefreshBuilds}
              disabled={refreshing}
              className="w-full h-9 rounded-xl bg-[var(--bg-card)] border border-[var(--border-strong)] text-xs font-semibold text-[var(--accent-text)] flex items-center justify-center gap-1.5 disabled:opacity-50 active:scale-95 transition-transform"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
              {refreshing ? t.refreshingBuildsBtn : t.refreshBuildsNowBtn}
            </button>
          </div>

          {!native && (
            <div className="flex items-start gap-2 text-[11px] text-[var(--text-secondary)] px-1">
              <Smartphone className="w-3.5 h-3.5 text-[var(--accent)] shrink-0 mt-0.5" />
              <span>{t.installTip}</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
