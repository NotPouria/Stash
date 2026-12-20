import { App as CapacitorApp } from '@capacitor/app';
import { isNativeApp } from './native';

const GITHUB_LATEST_RELEASE_API =
  'https://api.github.com/repos/NotPouria/Stash/releases/latest';
const DEFAULT_APK_DOWNLOAD_URL =
  'https://github.com/NotPouria/Stash/releases/latest/download/Stash.apk';
const DEFAULT_RELEASE_PAGE_URL =
  'https://github.com/NotPouria/Stash/releases/latest';

export interface AppVersionInfo {
  version: string;
  versionCode: number;
  isNative: boolean;
}

export interface RemoteReleaseInfo {
  version: string;
  versionCode: number;
  downloadUrl: string;
  releaseUrl: string;
  sizeBytes: number;
  publishedAt: string;
}

export type AppUpdateStatus =
  | 'idle'
  | 'checking'
  | 'up-to-date'
  | 'update-available'
  | 'web-update-ready'
  | 'offline'
  | 'error';

function parseSemverParts(version: string): number[] {
  const clean = version.replace(/^v/i, '').trim();
  const match = clean.match(/^(\d+)(?:\.(\d+))?(?:\.(\d+))?/);
  if (!match) return [0, 0, 0];
  return [
    Number.parseInt(match[1] ?? '0', 10) || 0,
    Number.parseInt(match[2] ?? '0', 10) || 0,
    Number.parseInt(match[3] ?? '0', 10) || 0,
  ];
}

export function compareVersions(a: string, b: string): number {
  const pa = parseSemverParts(a);
  const pb = parseSemverParts(b);
  for (let i = 0; i < 3; i += 1) {
    if (pa[i] !== pb[i]) return pa[i] - pb[i];
  }
  return 0;
}

export function isRemoteReleaseNewer(
  current: AppVersionInfo,
  remote: RemoteReleaseInfo,
): boolean {
  const semverDiff = compareVersions(remote.version, current.version);
  if (semverDiff !== 0) return semverDiff > 0;
  if (remote.versionCode > 0 && current.versionCode > 0) {
    return remote.versionCode > current.versionCode;
  }
  return false;
}

export function getBuildTimeVersionInfo(): AppVersionInfo {
  const native = isNativeApp();
  const envVersion = (
    import.meta.env.VITE_APP_VERSION as string | undefined
  )?.trim();
  const envCodeRaw = (
    import.meta.env.VITE_APP_VERSION_CODE as string | undefined
  )?.trim();
  const envCode = Number.parseInt(envCodeRaw ?? '0', 10) || 0;

  return {
    version: envVersion || (native ? '1.0.0' : 'Web'),
    versionCode: envCode,
    isNative: native,
  };
}

export async function getCurrentAppVersion(): Promise<AppVersionInfo> {
  const fallback = getBuildTimeVersionInfo();
  if (!fallback.isNative) return fallback;

  try {
    const info = await CapacitorApp.getInfo();
    const version = (info.version || fallback.version).replace(/^v/i, '').trim();
    const buildCode = Number.parseInt(String(info.build || ''), 10);
    return {
      version: version || fallback.version,
      versionCode:
        Number.isFinite(buildCode) && buildCode > 0
          ? buildCode
          : fallback.versionCode,
      isNative: true,
    };
  } catch {
    return fallback;
  }
}

interface GitHubReleaseAsset {
  name?: string;
  size?: number;
  updated_at?: string;
  browser_download_url?: string;
}

interface GitHubReleaseResponse {
  name?: string;
  tag_name?: string;
  body?: string;
  html_url?: string;
  published_at?: string;
  assets?: GitHubReleaseAsset[];
}

export async function fetchLatestApkRelease(): Promise<RemoteReleaseInfo> {
  const controller = new AbortController();
  const timerId = window.setTimeout(() => controller.abort(), 9000);

  try {
    const res = await fetch(GITHUB_LATEST_RELEASE_API, {
      cache: 'no-store',
      headers: {
        Accept: 'application/vnd.github+json',
      },
      signal: controller.signal,
    });
    if (!res.ok) {
      throw new Error(`GitHub Releases check failed (HTTP ${res.status})`);
    }
    const raw = (await res.json()) as GitHubReleaseResponse;
    const title = raw.name ?? '';
    const body = raw.body ?? '';

    const versionMatch =
      title.match(/v?(\d+\.\d+\.\d+)/i) ??
      body.match(/Version:\**\s*`?v?(\d+\.\d+\.\d+)`?/i) ??
      (raw.tag_name ?? '').match(/v?(\d+\.\d+\.\d+)/i);
    const version = versionMatch?.[1] ?? '1.0.0';

    const codeMatch = body.match(/\(code\s+`?(\d+)`?\)/i);
    const parsedParts = parseSemverParts(version);
    const versionCode = codeMatch?.[1]
      ? Number.parseInt(codeMatch[1], 10) || 0
      : parsedParts[2] || 0;

    const apkAsset = Array.isArray(raw.assets)
      ? raw.assets.find((a) => (a.name ?? '').toLowerCase().endsWith('.apk'))
      : undefined;

    return {
      version,
      versionCode,
      downloadUrl: apkAsset?.browser_download_url || DEFAULT_APK_DOWNLOAD_URL,
      releaseUrl: raw.html_url || DEFAULT_RELEASE_PAGE_URL,
      sizeBytes: typeof apkAsset?.size === 'number' ? apkAsset.size : 0,
      publishedAt: apkAsset?.updated_at || raw.published_at || '',
    };
  } finally {
    window.clearTimeout(timerId);
  }
}

export function formatFileSizeMb(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '';
  const mb = bytes / (1024 * 1024);
  return `${mb.toFixed(1)} MB`;
}

/**
 * Forces the browser PWA Service Worker to check for a newer app shell.
 * Detects both waiting workers and autoUpdate/skipWaiting controller changes.
 */
export async function checkWebPwaUpdate(): Promise<'update-ready' | 'up-to-date'> {
  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) {
    return 'up-to-date';
  }

  try {
    const reg = await navigator.serviceWorker.getRegistration();
    if (!reg) return 'up-to-date';
    if (reg.waiting) return 'update-ready';

    return await new Promise<'update-ready' | 'up-to-date'>((resolve) => {
      let settled = false;
      const done = (result: 'update-ready' | 'up-to-date') => {
        if (settled) return;
        settled = true;
        navigator.serviceWorker.removeEventListener('controllerchange', onController);
        reg.removeEventListener('updatefound', onUpdateFound);
        resolve(result);
      };

      const onController = () => done('update-ready');

      const trackInstalling = (worker: ServiceWorker | null) => {
        if (!worker) return;
        worker.addEventListener('statechange', () => {
          if (worker.state === 'installed' && navigator.serviceWorker.controller) {
            done('update-ready');
          } else if (worker.state === 'redundant') {
            done('up-to-date');
          }
        });
      };

      const onUpdateFound = () => {
        trackInstalling(reg.installing);
      };

      navigator.serviceWorker.addEventListener('controllerchange', onController);
      reg.addEventListener('updatefound', onUpdateFound);

      void reg
        .update()
        .then(() => {
          if (reg.waiting) {
            done('update-ready');
            return;
          }
          if (reg.installing) {
            trackInstalling(reg.installing);
            window.setTimeout(() => {
              done(reg.waiting ? 'update-ready' : 'up-to-date');
            }, 4000);
            return;
          }
          // Brief grace period for updatefound / controllerchange propagation
          window.setTimeout(() => {
            done(reg.waiting ? 'update-ready' : 'up-to-date');
          }, 900);
        })
        .catch(() => done('up-to-date'));
    });
  } catch {
    return 'up-to-date';
  }
}
