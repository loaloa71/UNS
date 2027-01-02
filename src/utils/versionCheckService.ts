import { Capacitor } from '@capacitor/core';
import { CapacitorUpdater } from '@capgo/capacitor-updater';

export const CURRENT_APP_VERSION = '1.0.3';
export const CURRENT_BUILD_NUMBER = 103;
export const VERSION_RELEASE_DATE = '2027-02-02';

export interface VersionMetadata {
  version: string;
  buildNumber: number;
  releaseDate: string;
  minAppVersion?: string;
  changelog: string[];
  downloadUrl?: string;
}

const GITHUB_PAGES_VERSION_URL = 'https://loaloa71.github.io/UNS/version.json';

export async function fetchRemoteVersionInfo(): Promise<VersionMetadata | null> {
  try {
    const res = await fetch(`${GITHUB_PAGES_VERSION_URL}?_t=${Date.now()}`, {
      signal: AbortSignal.timeout(8_000),
      headers: { Accept: 'application/json', 'Cache-Control': 'no-cache' },
    });
    if (!res.ok) return null;
    const data = (await res.json()) as VersionMetadata;
    if (data && typeof data.version === 'string' && Array.isArray(data.changelog)) {
      return data;
    }
    return null;
  } catch {
    return null;
  }
}

export function compareVersions(local: string, remote: string): boolean {
  const parseNum = (v: string) => {
    const clean = v.replace(/^v/i, '').trim();
    const parts = clean.split('.').map((p) => parseInt(p, 10) || 0);
    return parts[0] * 10000 + (parts[1] ?? 0) * 100 + (parts[2] ?? 0);
  };
  return parseNum(remote) > parseNum(local);
}

/**
 * Automatically clears all Service Worker caches, unregisters old Service Workers,
 * and reloads the page with a cache-busting query string while strictly preserving localStorage & IndexedDB.
 */
export async function applyWebFrontendUpdate(): Promise<void> {
  try {
    if (typeof window !== 'undefined') {
      // 1. Clear all CacheStorage entries
      if ('caches' in window) {
        const keys = await caches.keys();
        await Promise.all(keys.map((name) => caches.delete(name)));
      }

      // 2. Unregister all active Service Workers
      if ('serviceWorker' in navigator) {
        const registrations = await navigator.serviceWorker.getRegistrations();
        await Promise.all(registrations.map((reg) => reg.unregister()));
      }

      // 3. Reload with cache-busting query string, keeping localStorage & IndexedDB untouched
      const targetUrl = new URL(window.location.href);
      targetUrl.searchParams.set('v_update', String(Date.now()));
      window.location.replace(targetUrl.toString());
    }
  } catch {
    window.location.reload();
  }
}

export async function checkAndApplyUpdates(
  onNotify: (msg: string) => void,
  onUpdateAvailable?: (meta: VersionMetadata) => void
): Promise<void> {
  onNotify('جارٍ التحقق من وجود تحديثات جديدة من GitHub Pages...');
  const remote = await fetchRemoteVersionInfo();

  if (!remote) {
    onNotify('أنت تستخدم أحدث إصدار متاح، أو تعذر الاتصال بـ GitHub Pages حالياً.');
    return;
  }

  const hasNewer = compareVersions(CURRENT_APP_VERSION, remote.version);
  if (!hasNewer) {
    onNotify(`تطبيقك محدّث لأحدث نسخة (${CURRENT_APP_VERSION}) بالفعل.`);
    return;
  }

  if (onUpdateAvailable) {
    onUpdateAvailable(remote);
  }

  // If running on native Capacitor Android/iOS APK, attempt OTA bundle update
  if (Capacitor.isNativePlatform()) {
    try {
      onNotify(`تم العثور على الإصدار ${remote.version}! جارٍ تنزيل التحديث...`);
      const update = await CapacitorUpdater.getLatest();
      if (update && update.url) {
        const downloaded = await CapacitorUpdater.download({
          version: remote.version,
          url: update.url,
        });
        await CapacitorUpdater.set({ id: downloaded.id });
        onNotify('تم تطبيق التحديث الشامل بنجاح!');
        return;
      }
    } catch {
      // Fallback below
    }
  }

  onNotify(`يتوفر تحديث جديد (${remote.version})! جاري تفريغ الكاش وتحديث الواجهة...`);
  await applyWebFrontendUpdate();
}
