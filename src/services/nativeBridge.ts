import { Capacitor, registerPlugin } from '@capacitor/core';
import type { ThemeId } from '../theme/ThemeContext';
import { isNativeApp } from './native';

interface SaveGalleryResult {
  saved: boolean;
  location?: string;
}

interface ShareImageResult {
  shared: boolean;
}

interface AppIconResult {
  icon: string;
  applied?: boolean;
}

interface StashNativePluginApi {
  saveImageToGallery(options: {
    base64: string;
    filename: string;
  }): Promise<SaveGalleryResult>;
  shareImage(options: {
    base64: string;
    filename: string;
    title: string;
    text: string;
  }): Promise<ShareImageResult>;
  setSystemBars(options: { color: string; isLight: boolean }): Promise<void>;
  setAppIcon(options: { icon: ThemeId }): Promise<AppIconResult>;
  getAppIcon(): Promise<AppIconResult>;
}

const StashNative = registerPlugin<StashNativePluginApi>('StashNative');

function isStashNativeAvailable(): boolean {
  return isNativeApp() && Capacitor.isPluginAvailable('StashNative');
}

export async function savePosterToGalleryNative(
  dataUrl: string,
  filename: string,
): Promise<SaveGalleryResult> {
  if (!isStashNativeAvailable()) {
    return { saved: false };
  }
  try {
    return await StashNative.saveImageToGallery({ base64: dataUrl, filename });
  } catch {
    return { saved: false };
  }
}

export async function sharePosterNative(
  dataUrl: string,
  filename: string,
  title: string,
  text: string,
): Promise<ShareImageResult> {
  if (!isStashNativeAvailable()) {
    return { shared: false };
  }
  try {
    return await StashNative.shareImage({
      base64: dataUrl,
      filename,
      title,
      text,
    });
  } catch {
    return { shared: false };
  }
}

export async function syncNativeSystemBars(
  color: string,
  isLight: boolean,
): Promise<void> {
  if (!isStashNativeAvailable()) return;
  try {
    await StashNative.setSystemBars({ color, isLight });
  } catch {
    // Ignore on older Android APKs without StashNative plugin
  }
}

export async function setNativeAppIcon(icon: ThemeId): Promise<boolean> {
  if (!isStashNativeAvailable()) return false;
  try {
    const res = await StashNative.setAppIcon({ icon });
    return Boolean(res?.applied);
  } catch {
    return false;
  }
}

export async function getNativeAppIcon(): Promise<string | null> {
  if (!isStashNativeAvailable()) return null;
  try {
    const res = await StashNative.getAppIcon();
    return res?.icon ?? null;
  } catch {
    return null;
  }
}
