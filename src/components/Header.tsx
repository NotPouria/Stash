import { memo } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  DownloadCloud,
  Languages,
  RefreshCw,
  Settings,
} from 'lucide-react';
import { useAssetPrecacheSnapshot } from '../hooks/useAssetPrecache';
import { useI18n } from '../i18n/I18nContext';
import { useTheme } from '../theme/ThemeContext';
import type { BuildsDataset, HeroBuild } from '../types/builds';
import { AttributeIcon } from './AttributeIcon';

export type HomeTab = 'home' | 'heroes' | 'tiers';

interface HeaderProps {
  selectedHero: HeroBuild | null;
  onBack: () => void;
  subViewTitle?: string | null;
  subViewSubtitle?: string | null;
  onSubViewBack?: () => void;
  dataset: BuildsDataset | null;
  online: boolean;
  refreshing: boolean;
  onRefresh: () => void;
  onOpenSettings: () => void;
  hasUpdateBadge?: boolean;
}

const HeaderPrecacheIndicator = memo(function HeaderPrecacheIndicator({
  refreshing,
}: {
  refreshing: boolean;
}) {
  const precache = useAssetPrecacheSnapshot();

  if (precache.status === 'downloading') {
    return (
      <span className="inline-flex items-center gap-0.5 text-[var(--accent-text)] tabular-nums truncate">
        <DownloadCloud className="w-2.5 h-2.5 animate-pulse shrink-0" />
        <span>{precache.percent}%</span>
      </span>
    );
  }

  return (
    <RefreshCw
      className={`w-2.5 h-2.5 text-[var(--accent)] shrink-0 ${
        refreshing ? 'animate-spin' : ''
      }`}
    />
  );
});

export const Header = memo(function Header({
  selectedHero,
  onBack,
  subViewTitle,
  subViewSubtitle,
  onSubViewBack,
  dataset,
  online,
  refreshing,
  onRefresh,
  onOpenSettings,
  hasUpdateBadge = false,
}: HeaderProps) {
  const { isFa, t, toggleLang } = useI18n();
  const { appIcon } = useTheme();

  return (
    <div
      style={{ backgroundColor: 'var(--bg-nav)' }}
      className="backdrop-blur-md border-b border-[var(--border-subtle)]"
    >
      <div className="max-w-5xl mx-auto px-3 h-[52px] flex items-center justify-between gap-2">
        {selectedHero ? (
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={onBack}
              aria-label={t.backToHeroes}
              className="w-8 h-8 -ms-0.5 flex items-center justify-center rounded-lg bg-[var(--bg-card)] border border-[var(--border-subtle)] text-[var(--text-primary)] active:scale-95 transition-transform shrink-0"
            >
              {isFa ? (
                <ArrowRight className="w-4 h-4" />
              ) : (
                <ArrowLeft className="w-4 h-4" />
              )}
            </button>
            <div className="flex flex-col min-w-0">
              <div className="flex items-center gap-1.5 min-w-0">
                <h1
                  dir="ltr"
                  className="text-[15px] font-extrabold tracking-tight text-[var(--text-primary)] truncate"
                >
                  {selectedHero.name}
                </h1>
                <AttributeIcon attr={selectedHero.primaryAttr} className="w-3.5 h-3.5 shrink-0" />
              </div>
              <span className="text-[10.5px] text-[var(--text-secondary)] leading-tight truncate">
                {t.attributes[selectedHero.primaryAttr].label}
                {dataset ? ` · ${t.patchPrefix} ${dataset.patch}` : ''}
              </span>
            </div>
          </div>
        ) : subViewTitle ? (
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={onSubViewBack ?? onBack}
              aria-label={t.backToHome}
              className="w-8 h-8 -ms-0.5 flex items-center justify-center rounded-lg bg-[var(--bg-card)] border border-[var(--border-subtle)] text-[var(--text-primary)] active:scale-95 transition-transform shrink-0"
            >
              {isFa ? (
                <ArrowRight className="w-4 h-4" />
              ) : (
                <ArrowLeft className="w-4 h-4" />
              )}
            </button>
            <div className="flex flex-col min-w-0">
              <h1 className="text-[15px] font-extrabold tracking-tight text-[var(--text-primary)] truncate">
                {subViewTitle}
              </h1>
              {subViewSubtitle && (
                <span className="text-[10.5px] text-[var(--text-secondary)] leading-tight truncate">
                  {subViewSubtitle}
                </span>
              )}
            </div>
          </div>
        ) : (
          <div className="flex items-center gap-2 min-w-0">
            <img
              src={`./icons/icon-${appIcon}.svg`}
              alt="Stash logo"
              className="w-7 h-7 rounded-lg ring-1 ring-[var(--border-strong)] shrink-0"
            />
            <span
              dir="ltr"
              className="text-[16px] font-black tracking-[0.08em] text-[var(--text-primary)] shrink-0"
            >
              STASH
            </span>

            <button
              type="button"
              onClick={onRefresh}
              disabled={refreshing}
              aria-label={t.refreshAria}
              title={t.refreshAria}
              className="inline-flex items-center gap-1.5 h-6 px-2 rounded-full bg-[var(--bg-card)] border border-[var(--border-subtle)] hover:border-[var(--accent-border)] text-[10.5px] font-bold text-[var(--text-secondary)] active:scale-95 transition-transform min-w-0"
            >
              <span
                className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                  online ? 'bg-[var(--win)]' : 'bg-[var(--warn)]'
                }`}
              />
              <span dir="ltr" className="text-[var(--text-primary)] tabular-nums shrink-0">
                {dataset ? dataset.patch : '...'}
              </span>
              <HeaderPrecacheIndicator refreshing={refreshing} />
            </button>
          </div>
        )}

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={toggleLang}
            aria-label={t.switchLangAria}
            title={t.switchLangAria}
            className={`h-8 px-2 rounded-lg border text-[11px] font-bold flex items-center gap-1 transition-transform active:scale-95 ${
              isFa
                ? 'bg-[var(--accent-soft)] border-[var(--accent-border)] text-[var(--accent-text)]'
                : 'bg-[var(--bg-card)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <Languages className="w-3.5 h-3.5 text-[var(--accent)]" />
            <span>{t.langToggleChip}</span>
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            aria-label={t.settingsAria}
            className="relative w-8 h-8 rounded-lg bg-[var(--bg-card)] border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] flex items-center justify-center active:scale-95 transition-transform"
          >
            <Settings className="w-4 h-4" />
            {hasUpdateBadge && (
              <span
                aria-hidden="true"
                className="absolute top-1 end-1 w-2 h-2 rounded-full bg-[var(--win)] ring-2 ring-[var(--bg-card)]"
              />
            )}
          </button>
        </div>
      </div>
    </div>
  );
});
