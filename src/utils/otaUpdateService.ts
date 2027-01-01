import { Capacitor } from '@capacitor/core';
import { CapacitorUpdater } from '@capgo/capacitor-updater';

export async function checkForLiveUpdates(onNotify?: (msg: string) => void): Promise<boolean> {
  if (!Capacitor.isNativePlatform()) {
    onNotify?.('التحديث الفوري OTA يعمل على تطبيقات الأندرويد/iOS المثبتة (APK).');
    return false;
  }

  try {
    const update = await CapacitorUpdater.getLatest();
    if (update && update.url) {
      const versionStr = update.version ?? 'latest';
      onNotify?.(`جارٍ تنزيل التحديث رقم ${versionStr} في الخلفية...`);
      const downloaded = await CapacitorUpdater.download({
        version: versionStr,
        url: update.url,
      });
      onNotify?.('تم تنزيل التحديث بنجاح! سيتم تطبيق التغييرات فوراً.');
      await CapacitorUpdater.set({ id: downloaded.id });
      return true;
    } else {
      onNotify?.('تطبيقك محدّث لأحدث نسخة بالفعل.');
      return false;
    }
  } catch (err) {
    onNotify?.(
      err instanceof Error
        ? `تعذر التحقق من التحديثات: ${err.message}`
        : 'أنت تستخدم أحدث إصدار متاح حالياً.'
    );
    return false;
  }
}
