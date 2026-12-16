import { Capacitor } from '@capacitor/core';

export const NATIVE_DATA_CACHE = 'stash-native-data-v1';

const DEFAULT_REMOTE_DATA_BASE = 'https://notpouria.github.io/Stash/data';

export function isNativeApp(): boolean {
  return Capacitor.isNativePlatform();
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
    return (await response.json()) as T;
  } finally {
    window.clearTimeout(timerId);
  }
}

function nativeCacheRequestKey(key: string): string {
  return `https://stash.local/cache/${key}`;
}

export async function readNativeCachedJson<T>(key: string): Promise<T | null> {
  if (typeof window === 'undefined' || !('caches' in window)) {
    return null;
  }
  try {
    const cache = await window.caches.open(NATIVE_DATA_CACHE);
    const match = await cache.match(nativeCacheRequestKey(key));
    if (!match) return null;
    return (await match.json()) as T;
  } catch {
    return null;
  }
}

export async function writeNativeCachedJson(key: string, data: unknown): Promise<void> {
  if (typeof window === 'undefined' || !('caches' in window)) {
    return;
  }
  try {
    const cache = await window.caches.open(NATIVE_DATA_CACHE);
    const body = JSON.stringify(data);
    const response = new Response(body, {
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
      },
    });
    await cache.put(nativeCacheRequestKey(key), response);
  } catch {
    // Ignore cache write errors if device storage is critically low
  }
}
