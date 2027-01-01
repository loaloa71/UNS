import { Capacitor } from '@capacitor/core';
import { CapacitorUpdater } from '@capgo/capacitor-updater';

export const CURRENT_APP_VERSION = '1.0.0';
export const CURRENT_BUILD_NUMBER = 100;
export const VERSION_RELEASE_DATE = '2027-01-01';

export interface VersionMetadata {
  version: string;
  buildNumber: number;
  releaseDate: string;
  minAppVersion?: string;
  changelog: string[];
  downloadUrl?: string;
}

const GITHUB_RAW_VERSION_URL = 'https://raw.githubusercontent.com/loaloa71/UNS/main/version.json';

export async function fetchRemoteVersionInfo(): Promise<VersionMetadata | null> {
  try {
    const res = await fetch(`${GITHUB_RAW_VERSION_URL}?_t=${Date.now()}`, {
      signal: AbortSignal.timeout(8_000),
      headers: { Accept: 'application/json' },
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

export async function checkAndApplyUpdates(
  onNotify: (msg: string) => void,
  onUpdateAvailable?: (meta: VersionMetadata) => void
): Promise<void> {
  onNotify('جارٍ التحقق من وجود تحديثات جديدة من GitHub...');
  const remote = await fetchRemoteVersionInfo();

  if (!remote) {
    onNotify('أنت تستخدم أحدث إصدار متاح، أو تعذر الاتصال بـ GitHub حالياً.');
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

  // If running on native Capacitor Android/iOS APK, attempt OTA bundle update via CapacitorUpdater
  if (Capacitor.isNativePlatform()) {
    try {
      onNotify(`تم العثور على الإصدار ${remote.version}! جارٍ تنزيل التحديث في الخلفية...`);
      const update = await CapacitorUpdater.getLatest();
      if (update && update.url) {
        const downloaded = await CapacitorUpdater.download({
          version: remote.version,
          url: update.url,
        });
        await CapacitorUpdater.set({ id: downloaded.id });
        onNotify('تم تطبيق التحديث الشامل بنجاح! يتم إعادة تشغيل التطبيق...');
        return;
      }
    } catch {
      // Fallback to web reload / notification below
    }
  }

  onNotify(`يتوفر تحديث جديد (${remote.version})! تم الاحتفاظ بكافة بياناتك المحلية بأمان.`);
}
