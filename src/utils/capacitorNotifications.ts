import { Capacitor } from '@capacitor/core';
import { App as CapApp } from '@capacitor/app';
import {
  LocalNotifications,
  ScheduleOptions,
} from '@capacitor/local-notifications';
import { getUpcomingPrayerTriggers } from './prayerTimesEngine';
import { MUEZZIN_VOICES } from '../data/sunnahAndReligion';
import {
  DEFAULT_FALLBACK_ADHAN_FILE,
  getCustomAdhanMeta,
  isCustomAdhanId,
} from './adhanArchiveService';

export const PRAYER_LOCK_CHANNEL_ID = 'uns-prayer-lock';

function resolveMuezzinSound(muezzinId?: string): {
  channelId: string;
  soundFile: string;
  voiceName: string;
} {
  if (isCustomAdhanId(muezzinId)) {
    const meta = getCustomAdhanMeta(muezzinId);
    return {
      // Custom Archive.org MP3 plays inside the full-screen Adhan view;
      // background Android alarms use the guaranteed built-in adhan.mp3 fallback.
      channelId: `${PRAYER_LOCK_CHANNEL_ID}-default-fallback`,
      soundFile: DEFAULT_FALLBACK_ADHAN_FILE,
      voiceName: meta?.title || 'صوت أذان مخصّص',
    };
  }
  const voice =
    MUEZZIN_VOICES.find((v) => v.id === muezzinId) ?? MUEZZIN_VOICES[0];
  return {
    // Per-muezzin Android channel ID ensures switching voice updates the notification sound immediately.
    channelId: `${PRAYER_LOCK_CHANNEL_ID}-${voice.id}`,
    soundFile: voice.rawSoundFile || DEFAULT_FALLBACK_ADHAN_FILE,
    voiceName: voice.name,
  };
}

export function isNativeAndroid(): boolean {
  return Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android';
}

export async function ensureUrgentNotificationChannel(
  muezzinId?: string
): Promise<boolean> {
  if (!Capacitor.isNativePlatform()) {
    if (typeof Notification !== 'undefined' && Notification.permission === 'default') {
      try {
        const res = await Notification.requestPermission();
        return res === 'granted';
      } catch {
        return false;
      }
    }
    return typeof Notification !== 'undefined' && Notification.permission === 'granted';
  }

  try {
    const perms = await LocalNotifications.requestPermissions();
    if (perms.display !== 'granted') return false;

    if (Capacitor.getPlatform() === 'android') {
      const { channelId, soundFile, voiceName } = resolveMuezzinSound(muezzinId);
      await LocalNotifications.createChannel({
        id: channelId,
        name: `أذان وقفل الخلوة (${voiceName})`,
        description:
          'إشعارات عاجلة بصوت المؤذن المختار عند حلول وقت الأذان أو بعده بـ 10 دقائق',
        importance: 5, // MAX urgent heads-up notification
        visibility: 1, // Public on lock screen
        vibration: true,
        // Android loads local audio from res/raw when offline
        sound: soundFile,
        lights: true,
        lightColor: '#0D4F3C',
      });
    }
    return true;
  } catch {
    return false;
  }
}

export interface AndroidAdhanPermissionStatus {
  isNative: boolean;
  displayGranted: boolean;
  exactAlarmGranted: boolean;
  selectedMuezzinName: string;
  selectedSoundFile: string;
  channelId: string;
  needsManualOverlaySetting: boolean;
  summary: string;
}

export async function checkAndroidAdhanPermissions(
  muezzinId?: string
): Promise<AndroidAdhanPermissionStatus> {
  const { channelId, soundFile, voiceName } = resolveMuezzinSound(muezzinId);
  const isNative = Capacitor.isNativePlatform();

  if (!isNative) {
    const webGranted =
      typeof Notification !== 'undefined' && Notification.permission === 'granted';
    return {
      isNative: false,
      displayGranted: webGranted,
      exactAlarmGranted: webGranted,
      selectedMuezzinName: voiceName,
      selectedSoundFile: soundFile,
      channelId,
      needsManualOverlaySetting: true,
      summary: webGranted
        ? 'إشعارات المتصفح مفعّلة. عند تشغيل التطبيق على أندرويد سيتم تفعيل صوت المؤذن والتنبيه الدقيق في وضع السكون.'
        : 'اضغط لمنح إذن إشعارات الأذان ومعرفة خطوات تفعيل الظهور فوق التطبيقات على أندرويد.',
    };
  }

  try {
    const perms = await LocalNotifications.checkPermissions();
    const displayGranted = perms.display === 'granted';
    let exactAlarmGranted = true;

    if (Capacitor.getPlatform() === 'android') {
      try {
        const exact = await LocalNotifications.checkExactNotificationSetting();
        exactAlarmGranted = exact.exact_alarm === 'granted';
      } catch {
        exactAlarmGranted = true;
      }
    }

    const ready = displayGranted && exactAlarmGranted;
    return {
      isNative: true,
      displayGranted,
      exactAlarmGranted,
      selectedMuezzinName: voiceName,
      selectedSoundFile: soundFile,
      channelId,
      needsManualOverlaySetting: Capacitor.getPlatform() === 'android',
      summary: ready
        ? `تم تفعيل إشعارات الأذان والتنبيه الدقيق في الخلفية بصوت ${voiceName}.`
        : 'يُرجى منح الصلاحيات المتبقية لضمان صدوح الأذان في وقته أثناء السكون.',
    };
  } catch {
    return {
      isNative: true,
      displayGranted: false,
      exactAlarmGranted: false,
      selectedMuezzinName: voiceName,
      selectedSoundFile: soundFile,
      channelId,
      needsManualOverlaySetting: Capacitor.getPlatform() === 'android',
      summary: 'تعذّر التحقق من صلاحيات الأذان حالياً. يُرجى المحاولة مجدداً.',
    };
  }
}

/**
 * Requests notification + exact alarm permissions and ensures the selected
 * muezzin's MAX-importance Android channel is created so Adhan rings accurately
 * even when the app is closed or the device is in Doze/idle mode.
 */
export async function requestAndroidAdhanPermissions(
  muezzinId?: string
): Promise<AndroidAdhanPermissionStatus> {
  const { channelId, soundFile, voiceName } = resolveMuezzinSound(muezzinId);
  const isNative = Capacitor.isNativePlatform();

  if (!isNative) {
    let granted = false;
    if (typeof Notification !== 'undefined') {
      if (Notification.permission === 'granted') {
        granted = true;
      } else if (Notification.permission === 'default') {
        try {
          const res = await Notification.requestPermission();
          granted = res === 'granted';
        } catch {
          granted = false;
        }
      }
    }

    return {
      isNative: false,
      displayGranted: granted,
      exactAlarmGranted: granted,
      selectedMuezzinName: voiceName,
      selectedSoundFile: soundFile,
      channelId,
      needsManualOverlaySetting: true,
      summary: granted
        ? `تم تفعيل إشعارات المعاينة بنجاح وربطها بصوت ${voiceName}. على أندرويد تأكد من تفعيل «الظهور فوق التطبيقات الأخرى» و«بدون قيود للبطارية».`
        : 'لم يُمنح إذن الإشعارات بعد. يمكنك تفعيله من إعدادات المتصفح أو الهاتف لضمان وصول تنبيهات الأذان.',
    };
  }

  let displayGranted = false;
  let exactAlarmGranted = true;

  try {
    displayGranted = await ensureUrgentNotificationChannel(muezzinId);

    if (Capacitor.getPlatform() === 'android') {
      try {
        const currentExact = await LocalNotifications.checkExactNotificationSetting();
        exactAlarmGranted = currentExact.exact_alarm === 'granted';
        if (!exactAlarmGranted) {
          const updatedExact =
            await LocalNotifications.changeExactNotificationSetting();
          exactAlarmGranted = updatedExact.exact_alarm === 'granted';
        }
      } catch {
        exactAlarmGranted = true;
      }
    }
  } catch {
    // Keep defaults below
  }

  const summary =
    displayGranted && exactAlarmGranted
      ? `ممتاز! إشعارات الأذان والتنبيه الدقيق مفعّلة بصوت ${voiceName}. يُرجى أيضاً السماح بـ «الظهور فوق التطبيقات الأخرى» من إعدادات النظام.`
      : !displayGranted
        ? 'يُرجى السماح بإشعارات التطبيق من إعدادات أندرويد ليعمل الأذان في الخلفية.'
        : 'فعّل خيار «التنبيهات والتذكيرات الدقيقة» لضمان صدوح الأذان في وقته أثناء وضع السكون.';

  return {
    isNative: true,
    displayGranted,
    exactAlarmGranted,
    selectedMuezzinName: voiceName,
    selectedSoundFile: soundFile,
    channelId,
    needsManualOverlaySetting: Capacitor.getPlatform() === 'android',
    summary,
  };
}

/**
 * Schedules urgent native Android local notifications for all upcoming prayers
 * using astronomically accurate `adhan` times (either at Adhan or +10 minutes)
 * linked to the user's selected muezzin voice with allowWhileIdle: true.
 */
export async function schedulePrayerLockNotifications(options: {
  enabled: boolean;
  cityId: string;
  calcMethodId: string;
  delayMinutes: 0 | 10;
  muezzinId?: string;
  userName?: string;
  customCoords?: { lat: number; lng: number } | null;
}): Promise<{ scheduledCount: number; isNative: boolean }> {
  const isNative = Capacitor.isNativePlatform();

  if (!isNative) {
    // Web uses accurate foreground interval checking inside App.tsx
    const events = options.enabled
      ? getUpcomingPrayerTriggers(
          options.cityId,
          options.calcMethodId,
          options.delayMinutes,
          new Date(),
          options.customCoords
        )
      : [];
    return { scheduledCount: events.length, isNative: false };
  }

  try {
    // Cancel previously scheduled prayer lock alarms before re-scheduling
    const pending = await LocalNotifications.getPending();
    const lockIds = pending.notifications
      .filter((n) => n.id >= 1000 && n.id < 1050)
      .map((n) => ({ id: n.id }));

    if (lockIds.length > 0) {
      await LocalNotifications.cancel({ notifications: lockIds });
    }

    if (!options.enabled) {
      return { scheduledCount: 0, isNative: true };
    }

    const granted = await ensureUrgentNotificationChannel(options.muezzinId);
    if (!granted) {
      return { scheduledCount: 0, isNative: true };
    }

    const { channelId, soundFile } = resolveMuezzinSound(options.muezzinId);

    const events = getUpcomingPrayerTriggers(
      options.cityId,
      options.calcMethodId,
      options.delayMinutes,
      new Date(),
      options.customCoords
    );

    const greetingPrefix = options.userName?.trim()
      ? `يا ${options.userName.trim()}، `
      : '';

    const schedulePayload: ScheduleOptions = {
      notifications: events.slice(0, 10).map((ev) => ({
        id: ev.id,
        title:
          ev.delayMinutes === 0
            ? `حان وقت ${ev.prayerName} — وضع الخلوة`
            : `حان وقت أذكار ${ev.prayerName}`,
        body:
          ev.delayMinutes === 0
            ? `${greetingPrefix}أقبل على صلاتك الآن ثم أتمم أذكار ما بعد الصلاة ووردك اليومي.`
            : `${greetingPrefix}مضت 10 دقائق على الأذان — افتح شاشة الأذكار والتسبيح لإتمام وردك.`,
        schedule: {
          at: ev.triggerDate,
          allowWhileIdle: true,
        },
        channelId,
        sound: soundFile,
        autoCancel: true,
        extra: {
          action: 'open_retreat_lock',
          prayerName: ev.prayerName,
          prayerTime: ev.adhanDate.toLocaleTimeString('ar-EG', {
            hour: '2-digit',
            minute: '2-digit',
          }),
          delayMinutes: ev.delayMinutes,
          muezzinId: options.muezzinId ?? MUEZZIN_VOICES[0].id,
        },
      })),
    };

    if (schedulePayload.notifications.length > 0) {
      await LocalNotifications.schedule(schedulePayload);
    }

    return {
      scheduledCount: schedulePayload.notifications.length,
      isNative: true,
    };
  } catch {
    return { scheduledCount: 0, isNative: true };
  }
}

/**
 * Registers listeners so receiving/tapping an urgent prayer notification
 * automatically opens the full-screen Adhan or strict Retreat/Lock screen.
 */
export function registerPrayerNotificationListeners(
  onTriggerLock: (
    prayerName: string,
    delayMinutes: 0 | 10,
    prayerTime?: string
  ) => void
): () => void {
  if (!Capacitor.isNativePlatform()) {
    return () => {};
  }

  let cleanupFns: (() => void)[] = [];

  LocalNotifications.addListener('localNotificationReceived', (notification) => {
    const extra = notification.extra as
      | {
          action?: string;
          prayerName?: string;
          prayerTime?: string;
          delayMinutes?: number;
        }
      | undefined;
    if (extra?.action === 'open_retreat_lock') {
      const delay: 0 | 10 = extra.delayMinutes === 0 ? 0 : 10;
      onTriggerLock(extra.prayerName || 'الصلاة', delay, extra.prayerTime);
    }
  })
    .then((handle) => {
      cleanupFns.push(() => {
        void handle.remove();
      });
    })
    .catch(() => {});

  LocalNotifications.addListener(
    'localNotificationActionPerformed',
    (action) => {
      const extra = action.notification.extra as
        | {
            action?: string;
            prayerName?: string;
            prayerTime?: string;
            delayMinutes?: number;
          }
        | undefined;
      if (extra?.action === 'open_retreat_lock') {
        const delay: 0 | 10 = extra.delayMinutes === 0 ? 0 : 10;
        onTriggerLock(extra.prayerName || 'الصلاة', delay, extra.prayerTime);
      }
    }
  )
    .then((handle) => {
      cleanupFns.push(() => {
        void handle.remove();
      });
    })
    .catch(() => {});

  return () => {
    cleanupFns.forEach((fn) => fn());
    cleanupFns = [];
  };
}

/**
 * Blocks the Android hardware Back button while strict Retreat/Lock screen is active
 * so the user cannot leave until finishing Tasbih & Wird and pressing "أتممت وردي".
 */
export function registerHardwareBackGuard(
  isStrictLocked: boolean,
  onBlockedAttempt?: () => void
): () => void {
  if (!Capacitor.isNativePlatform()) {
    return () => {};
  }

  let removeHandle: (() => void) | null = null;

  CapApp.addListener('backButton', ({ canGoBack }) => {
    if (isStrictLocked) {
      onBlockedAttempt?.();
      return;
    }
    if (!canGoBack) {
      void CapApp.exitApp();
    } else {
      window.history.back();
    }
  })
    .then((handle) => {
      removeHandle = () => {
        void handle.remove();
      };
    })
    .catch(() => {});

  return () => {
    removeHandle?.();
  };
}

/**
 * Fires an immediate urgent browser notification (if permitted) and triggers callback
 * so users can test the auto-lock experience right away on web preview or Android.
 */
export function fireUrgentPreviewNotification(
  prayerName: string,
  userName?: string
): void {
  const prefix = userName?.trim() ? `يا ${userName.trim()}، ` : '';
  const title = `إشعار عاجل — ${prayerName}`;
  const body = `${prefix}تم تفعيل وضع الخلوة وأذكار ما بعد الصلاة بملء الشاشة.`;

  if (
    typeof Notification !== 'undefined' &&
    Notification.permission === 'granted'
  ) {
    try {
      new Notification(title, { body });
    } catch {
      // Ignore browser notification sandbox errors
    }
  }
}
