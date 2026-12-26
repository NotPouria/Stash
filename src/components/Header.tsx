import { memo, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronDown,
  DownloadCloud,
  Languages,
  RefreshCw,
  Settings,
} from 'lucide-react';
import { useAssetPrecacheSnapshot } from '../hooks/useAssetPrecache';
import { LANGUAGE_OPTIONS, useI18n } from '../i18n/I18nContext';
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
  const { lang, isFa, t, setLang } = useI18n();
  const { appIcon } = useTheme();
  const [langMenuOpen, setLangMenuOpen] = useState(false);
  const langMenuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!langMenuOpen) return;
    const handlePointerDown = (e: PointerEvent) => {
      if (
        langMenuRef.current &&
        !langMenuRef.current.contains(e.target as Node)
      ) {
        setLangMenuOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLangMenuOpen(false);
    };
    document.addEventListener('pointerdown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [langMenuOpen]);

  const currentLangOption =
    LANGUAGE_OPTIONS.find((opt) => opt.id === lang) ?? LANGUAGE_OPTIONS[0];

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
          <div ref={langMenuRef} className="relative">
            <button
              type="button"
              onClick={() => setLangMenuOpen((prev) => !prev)}
              aria-label={t.switchLangAria}
              title={t.switchLangAria}
              aria-haspopup="menu"
              aria-expanded={langMenuOpen}
              className={`h-8 px-2 rounded-lg border text-[11px] font-bold flex items-center gap-1 transition-transform active:scale-95 ${
                langMenuOpen || lang !== 'en'
                  ? 'bg-[var(--accent-soft)] border-[var(--accent-border)] text-[var(--accent-text)]'
                  : 'bg-[var(--bg-card)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <Languages className="w-3.5 h-3.5 text-[var(--accent)] shrink-0" />
              <span>{currentLangOption.short}</span>
              <ChevronDown
                className={`w-3 h-3 opacity-75 transition-transform ${
                  langMenuOpen ? 'rotate-180' : ''
                }`}
              />
            </button>

            {langMenuOpen && (
              <div
                role="menu"
                aria-label={t.switchLangAria}
                className="absolute end-0 mt-1.5 w-36 rounded-xl bg-[var(--bg-card)] border border-[var(--border-strong)] shadow-xl p-1 z-50 space-y-0.5"
              >
                {LANGUAGE_OPTIONS.map((opt) => {
                  const active = lang === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      role="menuitemradio"
                      aria-checked={active}
                      onClick={() => {
                        setLang(opt.id);
                        setLangMenuOpen(false);
                      }}
                      className={`w-full px-2.5 py-2 rounded-lg text-xs font-bold flex items-center justify-between gap-2 transition-colors ${
                        active
                          ? 'bg-[var(--accent-soft)] text-[var(--accent-text)]'
                          : 'text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]'
                      }`}
                    >
                      <span className="flex items-center gap-2 min-w-0">
                        <span
                          dir="ltr"
                          className={`w-5 text-[10px] font-black text-center shrink-0 ${
                            active
                              ? 'text-[var(--accent)]'
                              : 'text-[var(--text-muted)]'
                          }`}
                        >
                          {opt.short}
                        </span>
                        <span className="truncate">{opt.nativeName}</span>
                      </span>
                      {active && (
                        <Check className="w-3.5 h-3.5 text-[var(--accent)] shrink-0 stroke-[2.5]" />
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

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
