import { memo } from 'react';
import { Download, RefreshCw, Sparkles, X } from 'lucide-react';
import type { AppUpdateState } from '../hooks/useAppUpdate';
import { useI18n } from '../i18n/I18nContext';
import { formatFileSizeMb } from '../services/appUpdater';

interface UpdateBannerProps {
  appUpdate: AppUpdateState;
}

export const UpdateBanner = memo(function UpdateBanner({
  appUpdate,
}: UpdateBannerProps) {
  const { t } = useI18n();

  if (!appUpdate.showUpdateBanner) return null;

  const isApk =
    appUpdate.status === 'update-available' && Boolean(appUpdate.latestRelease);
  const sizeLabel = isApk && appUpdate.latestRelease
    ? formatFileSizeMb(appUpdate.latestRelease.sizeBytes)
    : '';

  return (
    <div className="max-w-5xl mx-auto px-3 pt-2">
      <div className="rounded-xl bg-[var(--win-soft)] border border-[var(--win-border)] px-2.5 py-2 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <Sparkles className="w-3.5 h-3.5 text-[var(--win)] shrink-0" />
          <span className="text-[11.5px] font-bold text-[var(--text-primary)] truncate">
            {isApk && appUpdate.latestRelease
              ? t.updateBannerApkTitle(appUpdate.latestRelease.version, sizeLabel)
              : t.updateBannerWebTitle}
          </span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {isApk && appUpdate.latestRelease ? (
            <a
              href={appUpdate.latestRelease.downloadUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="h-7 px-2.5 rounded-lg bg-[var(--accent)] text-[11px] font-extrabold text-[var(--accent-on)] inline-flex items-center gap-1 active:scale-95 transition-transform"
            >
              <Download className="w-3 h-3" />
              <span>{t.downloadPngBtn}</span>
            </a>
          ) : (
            <button
              type="button"
              onClick={appUpdate.applyWebUpdate}
              className="h-7 px-2.5 rounded-lg bg-[var(--accent)] text-[11px] font-extrabold text-[var(--accent-on)] inline-flex items-center gap-1 active:scale-95 transition-transform"
            >
              <RefreshCw className="w-3 h-3" />
              <span>{t.refresh}</span>
            </button>
          )}

          <button
            type="button"
            onClick={appUpdate.dismissUpdateBanner}
            aria-label={t.updateBannerDismissAria}
            className="w-6.5 h-6.5 rounded-md text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-black/15 flex items-center justify-center"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
});
