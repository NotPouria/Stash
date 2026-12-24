import { Capacitor } from '@capacitor/core';

export const NATIVE_DATA_CACHE = 'stash-native-data-v1';

const DEFAULT_REMOTE_DATA_BASE = 'https://notpouria.github.io/Stash/data';

export function isNativeApp(): boolean {
  return Capacitor.isNativePlatform();
}

export function getApkBuildStamp(): string {
  const version = (import.meta.env.VITE_APP_VERSION as string | undefined)?.trim() || '';
  const code = (import.meta.env.VITE_APP_VERSION_CODE as string | undefined)?.trim() || '';
  return version || code ? `${version}:${code}` : '';
}

export function getRemoteDataUrl(filename: string, bustCache = false): string {
  const base =
    (import.meta.env.VITE_REMOTE_DATA_BASE as string | undefined)?.replace(/\/+$/, '') ||
    DEFAULT_REMOTE_DATA_BASE;
  const suffix = bustCache ? `?t=${Date.now()}` : '';
  return `${base}/${filename}${suffix}`;
}

export async function fetchJsonWithTimeout<T>(
  url: string,
  options?: { timeoutMs?: number; forceNetwork?: boolean },
): Promise<T> {
  const { data } = await fetchJsonTextWithTimeout<T>(url, options);
  return data;
}

export async function fetchJsonTextWithTimeout<T>(
  url: string,
  options?: { timeoutMs?: number; forceNetwork?: boolean },
): Promise<{ data: T; rawText: string }> {
  const timeoutMs = options?.timeoutMs ?? 8000;
  const controller = new AbortController();
  const timerId = window.setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(url, {
      cache: options?.forceNetwork ? 'reload' : 'no-cache',
      signal: controller.signal,
    });
    if (!response.ok) {
      throw new Error(`HTTP ${response.status} fetching ${url}`);
    }
    const rawText = await response.text();
    const data = JSON.parse(rawText) as T;
    return { data, rawText };
  } finally {
    window.clearTimeout(timerId);
  }
}

function nativeCacheRequestKey(key: string): string {
  return `https://stash.local/cache/${key}`;
}

export interface NativeCachedEntryMeta {
  generatedAt: string | null;
  source: string | null;
  apkBuild: string | null;
}

export async function readNativeCachedEntry(key: string): Promise<{
  response: Response;
  meta: NativeCachedEntryMeta;
} | null> {
  if (typeof window === 'undefined' || !('caches' in window)) {
    return null;
  }
  try {
    const cache = await window.caches.open(NATIVE_DATA_CACHE);
    const match = await cache.match(nativeCacheRequestKey(key));
    if (!match) return null;
    return {
      response: match,
      meta: {
        generatedAt: match.headers.get('X-Stash-Generated-At'),
        source: match.headers.get('X-Stash-Source'),
        apkBuild: match.headers.get('X-Stash-Apk-Build'),
      },
    };
  } catch {
    return null;
  }
}

export async function readNativeCachedJson<T>(key: string): Promise<T | null> {
  const entry = await readNativeCachedEntry(key);
  if (!entry) return null;
  try {
    return (await entry.response.json()) as T;
  } catch {
    return null;
  }
}

export async function writeNativeCachedText(
  key: string,
  rawText: string,
  extraHeaders?: Record<string, string>,
): Promise<void> {
  if (typeof window === 'undefined' || !('caches' in window)) {
    return;
  }
  try {
    const cache = await window.caches.open(NATIVE_DATA_CACHE);
    const headers: Record<string, string> = {
      'Content-Type': 'application/json; charset=utf-8',
      ...extraHeaders,
    };
    const response = new Response(rawText, { headers });
    await cache.put(nativeCacheRequestKey(key), response);
  } catch {
    // Ignore cache write errors if device storage is critically low
  }
}

export async function writeNativeCachedJson(
  key: string,
  data: unknown,
  extraHeaders?: Record<string, string>,
): Promise<void> {
  await writeNativeCachedText(key, JSON.stringify(data), extraHeaders);
}
