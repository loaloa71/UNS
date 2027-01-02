import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Bell, Lock, Moon, MoonStar, Settings, Sun } from 'lucide-react';
import {
  ADHKAR_LIST,
  CITY_SCHEDULES,
  getNextPrayerInfo,
  HADITH_LIST,
  INITIAL_AWRAD,
  PODCAST_EPISODES,
  QURAN_SURAHS,
  TASBIH_PHRASES,
} from './data/islamicData';
import {
  ALL_114_SURAHS,
  FULL_RECITERS,
  HAPPINESS_MESSAGES,
  MOTIVATIONAL_NOTIFICATIONS,
  RIWAYAT_LIST,
} from './data/extraData';
import {
  CITY_DEFAULT_METHOD,
  getDstHourShift,
  isSystemDSTActive,
  shiftTime24,
  UI_STRINGS,
} from './data/i18n';
import {
  FORGOTTEN_SUNNAHS,
  ForgottenSunnahItem,
  MUEZZIN_VOICES,
} from './data/sunnahAndReligion';
import {
  getSelectedMuezzin,
  MUEZZIN_VOICES as GLOBAL_MUEZZIN_VOICES,
} from './data/muezzinAudioData';
import { getCustomAdhanMeta, isCustomAdhanId } from './utils/adhanArchiveService';
import { SeerahEpisode, SeerahSeries } from './data/seerahData';
import { TajweedMediaLesson } from './data/tajweedData';
import {
  ActiveAudioTrack,
  AdhkarEntry,
  AppLanguage,
  AudioSurahItem,
  DstMode,
  MotivationalNotification,
  PodcastEpisode,
  ReciterItem,
  TabId,
  WirdItem,
} from './types';
import { PrayerCard } from './components/PrayerCard';
import { HappinessJarCard } from './components/HappinessJarCard';
import { ForgottenSunnahCard } from './components/ForgottenSunnahCard';
import { NotificationBanner } from './components/NotificationBanner';
import { SettingsModal } from './components/SettingsModal';
import { AwradSection } from './components/AwradSection';
import { WirdModal } from './components/WirdModal';
import { TasbihWidget } from './components/TasbihWidget';
import { BottomNav } from './components/BottomNav';
import { AdhkarTasbihView } from './components/AdhkarTasbihView';
import { QuranTafsirView } from './components/QuranTafsirView';
import { LibraryHadithView } from './components/LibraryHadithView';
import { AudioView } from './components/AudioView';
import { AudioMiniPlayer } from './components/AudioMiniPlayer';
import { FocusStage, PrayerFocusOverlay } from './components/PrayerFocusOverlay';
import { QuranReelsOverlay } from './components/QuranReelsOverlay';
import { QiblaCompassOverlay } from './components/QiblaCompassOverlay';
import {
  ARABIC_FONT_OPTIONS,
  ArabicFontId,
  FONT_SIZE_OPTIONS,
  FontSizeId,
} from './components/FontCustomizationSection';
import {
  calculateAccurateCitySchedule,
  getUpcomingPrayerTriggers,
} from './utils/prayerTimesEngine';
import {
  ensureUrgentNotificationChannel,
  fireUrgentPreviewNotification,
  isNativeAndroid,
  registerHardwareBackGuard,
  registerPrayerNotificationListeners,
  schedulePrayerLockNotifications,
} from './utils/capacitorNotifications';
import { configureNativeStatusBar } from './utils/statusBarSetup';
import {
  AladhanOfflineCache,
  buildCityScheduleFromAladhanCache,
  clearAladhanOfflineCache,
  loadAladhanOfflineCache,
} from './utils/aladhanOffline';
import { PrayerTrackerCard } from './components/PrayerTrackerCard';
import { NawafilRemindersCard } from './components/NawafilRemindersCard';
import {
  LaunchStudySessionPayload,
  loadStudyStats,
  recordStudySession,
  StudentsHubView,
  StudyStats,
} from './components/StudentsHubView';
import { StudyLockOverlay } from './components/StudyLockOverlay';

const STORAGE_KEYS = {
  cityId: 'sakina_city_id_v1',
  awrad: 'sakina_awrad_v1',
  tasbihCount: 'sakina_tasbih_count_v1',
  tasbihTarget: 'sakina_tasbih_target_v1',
  tasbihPhrase: 'sakina_tasbih_phrase_v1',
  tasbihTotal: 'sakina_tasbih_total_v1',
  soundEnabled: 'sakina_sound_v1',
  adhkarProgress: 'sakina_adhkar_progress_v1',
  bookmarkedSurahs: 'sakina_bookmarked_surahs_v1',
  bookmarkedVerses: 'sakina_bookmarked_verses_v1',
  savedHadiths: 'sakina_saved_hadiths_v1',
  language: 'sakina_lang_v1',
  calcMethod: 'sakina_calc_method_v1',
  dstMode: 'sakina_dst_mode_v1',
  showTranslations: 'sakina_show_trans_v1',
  muezzinId: 'sakina_muezzin_v1',
  seerahBookmark: 'sakina_seerah_bookmark_v1',
  seerahListened: 'sakina_seerah_listened_v1',
  favoriteReels: 'sakina_favorite_reels_v1',
  darkMode: 'sakina_dark_mode_v1',
  lockScreenStrip: 'sakina_lock_screen_strip_v1',
  userName: 'sakina_user_name_v1',
  arabicFont: 'sakina_arabic_font_v1',
  fontSize: 'sakina_font_size_v1',
  tajweedListened: 'sakina_tajweed_listened_v1',
  autoLockEnabled: 'sakina_auto_lock_enabled_v1',
  autoLockDelayMin: 'sakina_auto_lock_delay_v1',
};

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

interface ToastState {
  message: string;
  undoLabel?: string;
  onUndo?: () => void;
}

export default function App() {
  const [activeTab, setActiveTab] = useState<TabId>('home');
  const [cityId, setCityId] = useState<string>(() =>
    readJson<string>(STORAGE_KEYS.cityId, CITY_SCHEDULES[0].id)
  );
  const [awrad, setAwrad] = useState<WirdItem[]>(() =>
    readJson<WirdItem[]>(STORAGE_KEYS.awrad, INITIAL_AWRAD)
  );

  // Wird modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingWird, setEditingWird] = useState<WirdItem | null>(null);

  // Tasbih state
  const [selectedPhraseId, setSelectedPhraseId] = useState<string>(() =>
    readJson<string>(STORAGE_KEYS.tasbihPhrase, TASBIH_PHRASES[0].id)
  );
  const [tasbihCount, setTasbihCount] = useState<number>(() =>
    readJson<number>(STORAGE_KEYS.tasbihCount, 12)
  );
  const [tasbihTarget, setTasbihTarget] = useState<number>(() =>
    readJson<number>(STORAGE_KEYS.tasbihTarget, 33)
  );
  const [tasbihTotal, setTasbihTotal] = useState<number>(() =>
    readJson<number>(STORAGE_KEYS.tasbihTotal, 145)
  );
  const [soundEnabled, setSoundEnabled] = useState<boolean>(() =>
    readJson<boolean>(STORAGE_KEYS.soundEnabled, true)
  );

  // Adhkar progress & bookmarks
  const [adhkarProgress, setAdhkarProgress] = useState<Record<string, number>>(
    () => readJson<Record<string, number>>(STORAGE_KEYS.adhkarProgress, {})
  );
  const [bookmarkedSurahs, setBookmarkedSurahs] = useState<string[]>(() =>
    readJson<string[]>(STORAGE_KEYS.bookmarkedSurahs, ['fatihah'])
  );
  const [bookmarkedVerses, setBookmarkedVerses] = useState<string[]>(() =>
    readJson<string[]>(STORAGE_KEYS.bookmarkedVerses, ['fatihah:1'])
  );
  const [savedHadiths, setSavedHadiths] = useState<string[]>(() =>
    readJson<string[]>(STORAGE_KEYS.savedHadiths, ['h1'])
  );
  const [seerahBookmarkChapterId, setSeerahBookmarkChapterId] = useState<
    string | null
  >(() => readJson<string | null>(STORAGE_KEYS.seerahBookmark, null));
  const [listenedSeerahEpisodeIds, setListenedSeerahEpisodeIds] = useState<
    string[]
  >(() => readJson<string[]>(STORAGE_KEYS.seerahListened, []));
  const [listenedTajweedIds, setListenedTajweedIds] = useState<string[]>(() =>
    readJson<string[]>(STORAGE_KEYS.tajweedListened, [])
  );

  const [toast, setToast] = useState<ToastState | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);

  // Audio player state
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [activeTrack, setActiveTrack] = useState<ActiveAudioTrack | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [audioCurrentTime, setAudioCurrentTime] = useState(0);
  const [audioDuration, setAudioDuration] = useState(0);
  const [isPreviewMode, setIsPreviewMode] = useState(false);

  // Happiness Jar, Forgotten Sunnah & Motivational Notification
  const [messageIndex, setMessageIndex] = useState(0);
  const [sunnahIndex, setSunnahIndex] = useState(0);
  const [notifIndex, setNotifIndex] = useState(0);
  const [activeNotification, setActiveNotification] =
    useState<MotivationalNotification | null>(null);
  const notifTimerRef = useRef<number | null>(null);

  // Global Settings (Language, Calculation Method, DST, Translations, Muezzin)
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [language, setLanguage] = useState<AppLanguage>(() =>
    readJson<AppLanguage>(STORAGE_KEYS.language, 'ar')
  );
  const [calcMethodId, setCalcMethodId] = useState<string>(() =>
    readJson<string>(STORAGE_KEYS.calcMethod, 'egypt')
  );
  const [dstMode, setDstMode] = useState<DstMode>(() =>
    readJson<DstMode>(STORAGE_KEYS.dstMode, 'auto')
  );
  const [showTranslationsByDefault, setShowTranslationsByDefault] =
    useState<boolean>(() =>
      readJson<boolean>(STORAGE_KEYS.showTranslations, false)
    );
  const [muezzinId, setMuezzinId] = useState<string>(() =>
    readJson<string>(STORAGE_KEYS.muezzinId, MUEZZIN_VOICES[0].id)
  );
  const [prayerFocusOpen, setPrayerFocusOpen] = useState(false);
  const [prayerFocusStage, setPrayerFocusStage] = useState<FocusStage>('adhan');
  const [prayerFocusStrict, setPrayerFocusStrict] = useState(false);
  const [reelsOpen, setReelsOpen] = useState(false);
  const [favoriteReelIds, setFavoriteReelIds] = useState<string[]>(() =>
    readJson<string[]>(STORAGE_KEYS.favoriteReels, [])
  );
  const [darkMode, setDarkMode] = useState<boolean>(() =>
    readJson<boolean>(STORAGE_KEYS.darkMode, false)
  );
  const [lockScreenStripEnabled, setLockScreenStripEnabled] = useState<boolean>(
    () => readJson<boolean>(STORAGE_KEYS.lockScreenStrip, true)
  );
  const [userName, setUserName] = useState<string>(() =>
    readJson<string>(STORAGE_KEYS.userName, '')
  );
  const [arabicFontId, setArabicFontId] = useState<ArabicFontId>(() =>
    readJson<ArabicFontId>(STORAGE_KEYS.arabicFont, 'naskh')
  );
  const [fontSizeId, setFontSizeId] = useState<FontSizeId>(() =>
    readJson<FontSizeId>(STORAGE_KEYS.fontSize, 'medium')
  );
  const [autoLockEnabled, setAutoLockEnabled] = useState<boolean>(() =>
    readJson<boolean>(STORAGE_KEYS.autoLockEnabled, true)
  );
  const [autoLockDelayMin, setAutoLockDelayMin] = useState<0 | 10>(() => {
    const saved = readJson<number>(STORAGE_KEYS.autoLockDelayMin, 10);
    return saved === 0 ? 0 : 10;
  });
  const [qiblaOpen, setQiblaOpen] = useState(false);
  const [autoLockedPrayerName, setAutoLockedPrayerName] = useState<string | null>(
    null
  );
  const [autoLockedPrayerTime, setAutoLockedPrayerTime] = useState<string | null>(
    null
  );
  const [aladhanCache, setAladhanCache] = useState<AladhanOfflineCache | null>(
    () => loadAladhanOfflineCache()
  );
  const [dailyWirdPages, setDailyWirdPages] = useState<number>(() => {
    const saved = readJson<number>('uns_daily_wird_pages_v1', 4);
    return Number.isFinite(saved) && saved >= 1 ? saved : 4;
  });
  const [studyStats, setStudyStats] = useState<StudyStats>(() => loadStudyStats());
  const [studySession, setStudySession] =
    useState<LaunchStudySessionPayload | null>(null);
  const [studyChatMuted, setStudyChatMuted] = useState<boolean>(() =>
    readJson<boolean>('uns_study_chat_muted_v1', false)
  );
  const firedTriggerKeysRef = useRef<Set<string>>(new Set());

  const handleNextHappinessMessage = () => {
    setMessageIndex((prev) => (prev + 1) % HAPPINESS_MESSAGES.length);
  };

  const handleAddSunnahToHabits = (sunnah: ForgottenSunnahItem) => {
    const exists = awrad.some((w) => w.title === sunnah.wirdTitle);
    if (exists) return;
    const newWird: WirdItem = {
      id: `sunnah-${sunnah.id}`,
      title: sunnah.wirdTitle,
      subtitle: sunnah.wirdSubtitle,
      completed: 0,
      target: sunnah.target,
      unit: sunnah.unit,
      targetStep: 1,
      completeStep: 1,
    };
    setAwrad((prev) => [newWird, ...prev]);
    showToast({ message: `أُضيفت «${sunnah.title}» إلى أورادك اليومية` });
  };

  const handleSelectCityAndMethod = (nextCityId: string) => {
    clearAladhanOfflineCache();
    setAladhanCache(null);
    setCityId(nextCityId);
    const defaultMethod = CITY_DEFAULT_METHOD[nextCityId];
    if (defaultMethod) {
      setCalcMethodId(defaultMethod);
    }
  };

  const handleTriggerNotification = () => {
    const base =
      MOTIVATIONAL_NOTIFICATIONS[
        notifIndex % MOTIVATIONAL_NOTIFICATIONS.length
      ];
    const cleanName = userName.trim();
    const isEvening = new Date().getHours() >= 15 || new Date().getHours() < 4;
    const personalized: MotivationalNotification = cleanName
      ? {
          ...base,
          title: `يا ${cleanName}، ${isEvening ? 'مساؤك' : 'صباحك'} بركة بذكر الله`,
          body: `${base.body}`,
        }
      : base;
    setNotifIndex((i) => i + 1);
    setActiveNotification(personalized);
    if (notifTimerRef.current) {
      window.clearTimeout(notifTimerRef.current);
    }
    notifTimerRef.current = window.setTimeout(() => {
      setActiveNotification(null);
    }, 5500);
  };

  const handleNotificationAction = (tab?: TabId, notifId?: string) => {
    if (notifTimerRef.current) {
      window.clearTimeout(notifTimerRef.current);
    }
    setActiveNotification(null);
    if (notifId === 'notif-3') {
      handleNextHappinessMessage();
    }
    if (tab) {
      handleChangeTab(tab);
    }
  };

  const showToast = (nextToast: ToastState) => {
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    setToast(nextToast);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 3200);
  };

  // Persist state in localStorage
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.cityId, JSON.stringify(cityId));
      window.localStorage.setItem(STORAGE_KEYS.awrad, JSON.stringify(awrad));
      window.localStorage.setItem(
        STORAGE_KEYS.tasbihCount,
        JSON.stringify(tasbihCount)
      );
      window.localStorage.setItem(
        STORAGE_KEYS.tasbihTarget,
        JSON.stringify(tasbihTarget)
      );
      window.localStorage.setItem(
        STORAGE_KEYS.tasbihPhrase,
        JSON.stringify(selectedPhraseId)
      );
      window.localStorage.setItem(
        STORAGE_KEYS.tasbihTotal,
        JSON.stringify(tasbihTotal)
      );
      window.localStorage.setItem(
        STORAGE_KEYS.soundEnabled,
        JSON.stringify(soundEnabled)
      );
      window.localStorage.setItem(
        STORAGE_KEYS.adhkarProgress,
        JSON.stringify(adhkarProgress)
      );
      window.localStorage.setItem(
        STORAGE_KEYS.bookmarkedSurahs,
        JSON.stringify(bookmarkedSurahs)
      );
      window.localStorage.setItem(
        STORAGE_KEYS.bookmarkedVerses,
        JSON.stringify(bookmarkedVerses)
      );
      window.localStorage.setItem(
        STORAGE_KEYS.savedHadiths,
        JSON.stringify(savedHadiths)
      );
      window.localStorage.setItem(STORAGE_KEYS.language, JSON.stringify(language));
      window.localStorage.setItem(
        STORAGE_KEYS.calcMethod,
        JSON.stringify(calcMethodId)
      );
      window.localStorage.setItem(STORAGE_KEYS.dstMode, JSON.stringify(dstMode));
      window.localStorage.setItem(
        STORAGE_KEYS.showTranslations,
        JSON.stringify(showTranslationsByDefault)
      );
      window.localStorage.setItem(
        STORAGE_KEYS.muezzinId,
        JSON.stringify(muezzinId)
      );
      window.localStorage.setItem(
        STORAGE_KEYS.seerahBookmark,
        JSON.stringify(seerahBookmarkChapterId)
      );
      window.localStorage.setItem(
        STORAGE_KEYS.seerahListened,
        JSON.stringify(listenedSeerahEpisodeIds)
      );
      window.localStorage.setItem(
        STORAGE_KEYS.favoriteReels,
        JSON.stringify(favoriteReelIds)
      );
      window.localStorage.setItem(
        STORAGE_KEYS.darkMode,
        JSON.stringify(darkMode)
      );
      window.localStorage.setItem(
        STORAGE_KEYS.lockScreenStrip,
        JSON.stringify(lockScreenStripEnabled)
      );
      window.localStorage.setItem(
        STORAGE_KEYS.userName,
        JSON.stringify(userName)
      );
      window.localStorage.setItem(
        STORAGE_KEYS.arabicFont,
        JSON.stringify(arabicFontId)
      );
      window.localStorage.setItem(
        STORAGE_KEYS.fontSize,
        JSON.stringify(fontSizeId)
      );
      window.localStorage.setItem(
        STORAGE_KEYS.tajweedListened,
        JSON.stringify(listenedTajweedIds)
      );
      window.localStorage.setItem(
        STORAGE_KEYS.autoLockEnabled,
        JSON.stringify(autoLockEnabled)
      );
      window.localStorage.setItem(
        STORAGE_KEYS.autoLockDelayMin,
        JSON.stringify(autoLockDelayMin)
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [
    cityId,
    awrad,
    tasbihCount,
    tasbihTarget,
    selectedPhraseId,
    tasbihTotal,
    soundEnabled,
    adhkarProgress,
    bookmarkedSurahs,
    bookmarkedVerses,
    savedHadiths,
    language,
    calcMethodId,
    dstMode,
    showTranslationsByDefault,
    muezzinId,
    seerahBookmarkChapterId,
    listenedSeerahEpisodeIds,
    favoriteReelIds,
    darkMode,
    lockScreenStripEnabled,
    userName,
    arabicFontId,
    fontSizeId,
    listenedTajweedIds,
    autoLockEnabled,
    autoLockDelayMin,
  ]);

  useEffect(() => {
    document.documentElement.setAttribute(
      'data-theme',
      darkMode ? 'dark' : 'light'
    );
    void configureNativeStatusBar(darkMode);
  }, [darkMode]);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        'uns_daily_wird_pages_v1',
        JSON.stringify(dailyWirdPages)
      );
      window.localStorage.setItem(
        'uns_study_chat_muted_v1',
        JSON.stringify(studyChatMuted)
      );
    } catch {
      // Ignore quota errors
    }
  }, [dailyWirdPages, studyChatMuted]);

  useEffect(() => {
    const fontOpt =
      ARABIC_FONT_OPTIONS.find((f) => f.id === arabicFontId) ??
      ARABIC_FONT_OPTIONS[0];
    const sizeOpt =
      FONT_SIZE_OPTIONS.find((s) => s.id === fontSizeId) ??
      FONT_SIZE_OPTIONS[1];
    document.documentElement.style.setProperty(
      '--sakina-arabic-font',
      fontOpt.fontFamily
    );
    document.documentElement.style.setProperty(
      '--sakina-font-scale',
      String(sizeOpt.scale)
    );
  }, [arabicFontId, fontSizeId]);

  const t = UI_STRINGS[language];

  const rawCity =
    CITY_SCHEDULES.find((c) => c.id === cityId) ?? CITY_SCHEDULES[0];

  // Calculate astronomically accurate prayer times using `adhan`,
  // then normalize out device system DST so consumers using getDstHourShift(dstMode)
  // never double-shift in 'auto' mode while preserving manual summer/winter overrides.
  const currentCity = useMemo(() => {
    const now = new Date();
    const cachedSchedule = aladhanCache
      ? buildCityScheduleFromAladhanCache(aladhanCache, rawCity, now)
      : null;
    const computed =
      cachedSchedule ?? calculateAccurateCitySchedule(rawCity, calcMethodId, now);
    const sysShift = isSystemDSTActive(now) ? 1 : 0;
    if (sysShift === 0) return computed;
    return {
      ...computed,
      prayers: computed.prayers.map((p) => ({
        ...p,
        time24: shiftTime24(p.time24, -sysShift),
      })),
    };
  }, [rawCity, calcMethodId, aladhanCache]);

  const upcomingTrigger = useMemo(() => {
    const list = getUpcomingPrayerTriggers(
      cityId,
      calcMethodId,
      autoLockDelayMin,
      new Date()
    );
    return list[0] ?? null;
  }, [cityId, calcMethodId, autoLockDelayMin]);

  const nextTriggerSummary = useMemo(() => {
    if (!upcomingTrigger) return 'تمت جدولة مواقيت الغد تلقائياً';
    const timeText = upcomingTrigger.triggerDate.toLocaleTimeString('ar-EG', {
      hour: '2-digit',
      minute: '2-digit',
    });
    return `الموعد القادم: ${upcomingTrigger.prayerName} (${timeText})`;
  }, [upcomingTrigger]);

  const openStrictRetreatLock = useCallback(
    (
      prayerLabel?: string,
      startStage: FocusStage = 'lock',
      prayerTimeLabel?: string
    ) => {
      if (audioRef.current) {
        audioRef.current.pause();
      }
      setIsPlaying(false);
      setSettingsOpen(false);
      setReelsOpen(false);
      setQiblaOpen(false);
      setAutoLockedPrayerName(prayerLabel ?? null);
      setAutoLockedPrayerTime(prayerTimeLabel ?? null);
      setPrayerFocusStage(startStage);
      setPrayerFocusStrict(true);
      setPrayerFocusOpen(true);
    },
    []
  );

  const handleTestAutoLock = useCallback(() => {
    void ensureUrgentNotificationChannel(muezzinId);
    const label = upcomingTrigger?.prayerName ?? 'صلاة المغرب';
    const timeLabel = upcomingTrigger
      ? upcomingTrigger.adhanDate.toLocaleTimeString('ar-EG', {
          hour: '2-digit',
          minute: '2-digit',
        })
      : undefined;
    fireUrgentPreviewNotification(label, userName);
    openStrictRetreatLock(label, 'adhan', timeLabel);
    showToast({
      message: 'تم إرسال الإشعار وفتح شاشة الأذان ثم الأذكار تلقائياً',
    });
  }, [upcomingTrigger, userName, muezzinId, openStrictRetreatLock]);

  // Schedule native Capacitor local notifications whenever prayer/lock/muezzin settings change
  useEffect(() => {
    void schedulePrayerLockNotifications({
      enabled: autoLockEnabled,
      cityId,
      calcMethodId,
      delayMinutes: autoLockDelayMin,
      muezzinId,
      userName,
    });
  }, [autoLockEnabled, cityId, calcMethodId, autoLockDelayMin, muezzinId, userName]);

  // Listen for native urgent prayer notifications & auto-open Adhan (at prayer time) or Retreat Lock (+10m)
  useEffect(() => {
    return registerPrayerNotificationListeners(
      (prayerName, delayMinutes, prayerTime) => {
        openStrictRetreatLock(
          prayerName,
          delayMinutes === 0 ? 'adhan' : 'lock',
          prayerTime
        );
      }
    );
  }, [openStrictRetreatLock]);

  // Block Android hardware Back button while strict Retreat/Lock or strict Study Lock screen is active
  useEffect(() => {
    const isPrayerLocked = prayerFocusOpen && prayerFocusStrict;
    const isStudyLocked = Boolean(studySession && studySession.strictLock !== false);
    return registerHardwareBackGuard(isPrayerLocked || isStudyLocked, () => {
      showToast({
        message: isStudyLocked
          ? 'وضع القفل الصارم مفعّل — للظروف الطارئة استخدم زر «خروج طارئ»'
          : 'لا يمكن الرجوع قبل إنهاء التسبيح والورد والضغط على «أتممت وردي»',
      });
    });
  }, [prayerFocusOpen, prayerFocusStrict, studySession]);

  // Web foreground interval check: checks every second if currentTime >= prayerTime (within 5-min window), ensuring each prayer triggers once per day via localStorage
  useEffect(() => {
    if (!autoLockEnabled) return;
    const checkTriggers = () => {
      const now = new Date();
      const dateStr = now.toISOString().slice(0, 10);
      const events = getUpcomingPrayerTriggers(
        cityId,
        calcMethodId,
        autoLockDelayMin,
        new Date(now.getTime() - 300_000)
      );

      for (const ev of events) {
        const triggerTime = ev.triggerDate.getTime();
        const nowTime = now.getTime();
        const diffMs = nowTime - triggerTime;

        // Check if currentTime >= prayerTime within a 5-minute window (0 to 300,000 ms)
        if (diffMs >= 0 && diffMs <= 300_000) {
          const storageKey = `lastTriggeredPrayer_${dateStr}_${ev.prayerKey}_${ev.delayMinutes}`;
          const alreadyTriggered = window.localStorage.getItem(storageKey);

          if (!alreadyTriggered) {
            window.localStorage.setItem(storageKey, 'true');
            fireUrgentPreviewNotification(ev.prayerName, userName);
            openStrictRetreatLock(
              ev.prayerName,
              autoLockDelayMin === 0 ? 'adhan' : 'lock',
              ev.adhanDate.toLocaleTimeString('ar-EG', {
                hour: '2-digit',
                minute: '2-digit',
              })
            );
            break;
          }
        }
      }
    };

    const timer = window.setInterval(checkTriggers, 1000);
    return () => window.clearInterval(timer);
  }, [autoLockEnabled, cityId, calcMethodId, autoLockDelayMin, userName, openStrictRetreatLock]);

  const handleChangeTab = (tab: TabId) => {
    setActiveTab(tab);
    scrollContainerRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Awrad handlers
  const handleIncrementCompleted = (id: string) => {
    setAwrad((prev) =>
      prev.map((w) => {
        if (w.id !== id) return w;
        const nextVal = w.completed + w.completeStep;
        if (w.completed < w.target && nextVal >= w.target) {
          showToast({ message: `تقبّل الله! أتممت «${w.title}»` });
        }
        return { ...w, completed: nextVal };
      })
    );
  };

  const handleIncreaseTarget = (id: string) => {
    setAwrad((prev) =>
      prev.map((w) => {
        if (w.id !== id) return w;
        const updatedTarget = w.target + w.targetStep;
        return { ...w, target: updatedTarget };
      })
    );
  };

  const handleSaveWird = (data: Omit<WirdItem, 'id'>, existingId?: string) => {
    if (existingId) {
      setAwrad((prev) =>
        prev.map((w) => (w.id === existingId ? { ...data, id: existingId } : w))
      );
      showToast({ message: 'تم تحديث الورد بنجاح' });
    } else {
      const newWird: WirdItem = {
        ...data,
        id: `wird-${Date.now()}`,
      };
      setAwrad((prev) => [newWird, ...prev]);
      showToast({ message: `أُضيف «${data.title}» إلى أورادك` });
    }
  };

  const handleDeleteWird = (id: string) => {
    const removed = awrad.find((w) => w.id === id);
    if (!removed) return;
    setAwrad((prev) => prev.filter((w) => w.id !== id));
    showToast({
      message: `تم حذف «${removed.title}»`,
      undoLabel: 'تراجع',
      onUndo: () => {
        setAwrad((prev) => [removed, ...prev]);
        setToast(null);
      },
    });
  };

  // Tasbih handlers
  const handleSelectPhrase = (id: string) => {
    const phrase = TASBIH_PHRASES.find((p) => p.id === id);
    setSelectedPhraseId(id);
    if (phrase) {
      setTasbihTarget(phrase.defaultTarget);
    }
  };

  const handleIncrementTasbih = () => {
    setTasbihCount((c) => c + 1);
    setTasbihTotal((t) => t + 1);
  };

  const handleResetTasbih = () => {
    const prevCount = tasbihCount;
    if (prevCount === 0) return;
    setTasbihCount(0);
    showToast({
      message: 'تم تصفير عدّاد السبحة',
      undoLabel: 'تراجع',
      onUndo: () => {
        setTasbihCount(prevCount);
        setToast(null);
      },
    });
  };

  // Adhkar handlers
  const handleTapAdhkar = (entry: AdhkarEntry) => {
    setAdhkarProgress((prev) => {
      const current = prev[entry.id] ?? 0;
      if (current >= entry.target) return prev;
      return { ...prev, [entry.id]: current + 1 };
    });
  };

  const handleResetAdhkarCategory = (cat: AdhkarEntry['category']) => {
    setAdhkarProgress((prev) => {
      const next = { ...prev };
      ADHKAR_LIST.filter((a) => a.category === cat).forEach((a) => {
        delete next[a.id];
      });
      return next;
    });
    showToast({ message: 'تمت إعادة ضبط أذكار القسم' });
  };

  const handleToggleSurahBookmark = (surahId: string) => {
    setBookmarkedSurahs((prev) =>
      prev.includes(surahId)
        ? prev.filter((id) => id !== surahId)
        : [...prev, surahId]
    );
  };

  const handleToggleSaveHadith = (hadithId: string) => {
    setSavedHadiths((prev) =>
      prev.includes(hadithId)
        ? prev.filter((id) => id !== hadithId)
        : [...prev, hadithId]
    );
  };

  const handleSaveSeerahBookmark = (chapterId: string) => {
    setSeerahBookmarkChapterId(chapterId);
    showToast({ message: 'تم حفظ مكان القراءة في السيرة النبوية' });
  };

  const handleToggleSeerahListened = (episodeId: string) => {
    setListenedSeerahEpisodeIds((prev) =>
      prev.includes(episodeId)
        ? prev.filter((id) => id !== episodeId)
        : [...prev, episodeId]
    );
  };

  const handleToggleTajweedListened = (lessonId: string) => {
    setListenedTajweedIds((prev) =>
      prev.includes(lessonId)
        ? prev.filter((id) => id !== lessonId)
        : [...prev, lessonId]
    );
  };

  // Timer fallback for podcasts or when external Quran MP3 cannot stream
  useEffect(() => {
    if (!activeTrack || !isPlaying || !isPreviewMode) return;
    const interval = window.setInterval(() => {
      setAudioCurrentTime((prev) => {
        if (prev + 1 >= audioDuration) {
          setIsPlaying(false);
          return audioDuration;
        }
        return prev + 1;
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [activeTrack, isPlaying, isPreviewMode, audioDuration]);

  const startTrack = (track: ActiveAudioTrack) => {
    if (activeTrack?.id === track.id) {
      handleToggleAudioPlay();
      return;
    }

    const audio = audioRef.current;
    setActiveTrack(track);
    setAudioCurrentTime(0);
    setAudioDuration(track.durationSec);

    if (track.audioUrl && audio) {
      setIsPreviewMode(false);
      audio.src = track.audioUrl;
      audio.currentTime = 0;
      const playPromise = audio.play();
      setIsPlaying(true);
      if (playPromise !== undefined) {
        playPromise.catch(() => {
          // Graceful fallback so player controls remain fully interactive
          setIsPreviewMode(true);
          setIsPlaying(true);
        });
      }
    } else {
      if (audio) {
        audio.pause();
        audio.removeAttribute('src');
        audio.load();
      }
      setIsPreviewMode(true);
      setIsPlaying(true);
    }
  };

  const handlePlayQuran = (reciter: ReciterItem, surah: AudioSurahItem) => {
    const padded = String(surah.number).padStart(3, '0');
    const url = reciter.serverUrl
      ? `${reciter.serverUrl.replace(/\/+$/, '')}/${padded}.mp3`
      : reciter.audioSlug
        ? `https://download.quranicaudio.com/quran/${reciter.audioSlug}/${padded}.mp3`
        : undefined;

    startTrack({
      id: `quran-${reciter.id}-${surah.number}`,
      kind: 'quran',
      title: surah.name,
      subtitle: reciter.name,
      durationSec: surah.durationSec,
      audioUrl: url,
    });
  };

  const handlePlayPodcast = (episode: PodcastEpisode) => {
    startTrack({
      id: episode.id,
      kind: 'podcast',
      title: episode.title,
      subtitle: episode.show,
      durationSec: episode.durationSec,
      thumbnail: episode.thumbnail,
    });
  };

  const handlePlaySeerahEpisode = (
    series: SeerahSeries,
    episode: SeerahEpisode
  ) => {
    startTrack({
      id: episode.id,
      kind: 'podcast',
      title: episode.title,
      subtitle: `${series.title} · ${series.speaker}`,
      durationSec: episode.durationSec,
    });
  };

  const handlePlayTajweedLesson = (lesson: TajweedMediaLesson) => {
    startTrack({
      id: lesson.id,
      kind: 'podcast',
      title: lesson.title,
      subtitle: `${lesson.scholar} · ${lesson.series}`,
      durationSec: lesson.durationSec,
    });
  };

  const handleToggleAudioPlay = () => {
    if (!activeTrack) return;
    const audio = audioRef.current;

    if (isPlaying) {
      if (!isPreviewMode && audio) audio.pause();
      setIsPlaying(false);
    } else {
      if (audioCurrentTime >= audioDuration) {
        setAudioCurrentTime(0);
        if (!isPreviewMode && audio) audio.currentTime = 0;
      }
      if (!isPreviewMode && audio) {
        audio.play().catch(() => {
          setIsPreviewMode(true);
        });
      }
      setIsPlaying(true);
    }
  };

  const handleSeekBy = (deltaSeconds: number) => {
    if (!activeTrack) return;
    const nextTime = Math.min(
      audioDuration,
      Math.max(0, audioCurrentTime + deltaSeconds)
    );
    setAudioCurrentTime(nextTime);
    if (!isPreviewMode && audioRef.current) {
      audioRef.current.currentTime = nextTime;
    }
  };

  const handleScrub = (nextTime: number) => {
    if (!activeTrack) return;
    const clamped = Math.min(audioDuration, Math.max(0, nextTime));
    setAudioCurrentTime(clamped);
    if (!isPreviewMode && audioRef.current) {
      audioRef.current.currentTime = clamped;
    }
  };

  const handleClosePlayer = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.removeAttribute('src');
      audioRef.current.load();
    }
    setActiveTrack(null);
    setIsPlaying(false);
    setAudioCurrentTime(0);
  };

  const currentSunnah = FORGOTTEN_SUNNAHS[sunnahIndex % FORGOTTEN_SUNNAHS.length];
  const isSunnahAdded = awrad.some((w) => w.title === currentSunnah.wirdTitle);

  const hourShift = getDstHourShift(dstMode, new Date());
  const adjustedCityForOverlay = {
    ...currentCity,
    prayers: currentCity.prayers.map((p) => ({
      ...p,
      time24: shiftTime24(p.time24, hourShift),
    })),
  };
  const upcomingPrayerInfo = getNextPrayerInfo(
    adjustedCityForOverlay,
    new Date()
  );
  const awradDoneCount = awrad.filter((w) => w.completed >= w.target).length;
  const nextPendingWird = awrad.find((w) => w.completed < w.target);
  const nextWirdText = nextPendingWird
    ? nextPendingWird.title
    : 'أتممت أورادك اليوم';

  return (
    <div
      dir={t.dir}
      lang={language}
      data-theme={darkMode ? 'dark' : 'light'}
      className="studio-backdrop flex min-h-dvh w-full items-center justify-center sm:px-6 sm:py-8"
    >
      {/* Mobile App Frame: full screen on phones, clean sleek 412px phone preview on desktop */}
      <div
        className={`app-shell relative flex h-dvh w-full flex-col overflow-hidden bg-[#f5f8f6] sm:h-[852px] sm:max-h-[92dvh] sm:w-[412px] sm:rounded-[40px] ${
          darkMode
            ? 'sm:shadow-[0_28px_70px_-24px_rgba(0,0,0,0.75),0_0_0_1px_rgba(255,255,255,0.08),0_0_0_9px_#0c141a]'
            : 'sm:shadow-[0_28px_70px_-24px_rgba(13,79,60,0.34),0_0_0_1px_rgba(255,255,255,0.85),0_0_0_9px_#1e332c]'
        }`}
      >
        {/* Subtle top app header with Android safe-area-top inset */}
        <header className="safe-area-top flex shrink-0 items-center justify-between gap-1.5 px-3.5 pb-2">
          <div className="flex min-w-0 shrink-0 items-center">
            <span className="whitespace-nowrap font-quran text-[17px] font-bold leading-none text-[#0d4f3c]">
              {t.appName}
            </span>
          </div>

          <div className="flex shrink-0 items-center gap-1">
            {activeTab === 'home' && (
              <button
                type="button"
                onClick={() => {
                  setPrayerFocusStage('adhan');
                  setPrayerFocusStrict(false);
                  setPrayerFocusOpen(true);
                }}
                className="flex h-8.5 shrink-0 items-center gap-1 rounded-xl bg-[#faf4e4] px-2 text-[10px] font-bold text-[#7d5d14] shadow-sm ring-1 ring-[#e6d5a3] transition-colors hover:bg-[#f3e7c4] active:scale-95 whitespace-nowrap"
              >
                <MoonStar className="h-3 w-3 shrink-0" aria-hidden="true" />
                <span>محاكاة وقت الأذان</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setDarkMode((prev) => !prev)}
              aria-label={
                darkMode ? 'التبديل إلى الوضع النهاري' : 'التبديل إلى الوضع الليلي'
              }
              title={darkMode ? 'الوضع النهاري' : 'الوضع الليلي'}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-[#146c53] shadow-sm ring-1 ring-[#e2ebe7] transition-colors hover:bg-[#eef6f2] active:scale-95"
            >
              {darkMode ? (
                <Sun className="h-4.5 w-4.5 text-[#ebd088]" aria-hidden="true" />
              ) : (
                <Moon className="h-4.5 w-4.5" aria-hidden="true" />
              )}
            </button>
            <button
              type="button"
              onClick={handleTriggerNotification}
              aria-label={t.notifAria}
              title={t.notifAria}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-[#146c53] shadow-sm ring-1 ring-[#e2ebe7] transition-colors hover:bg-[#eef6f2] active:scale-95"
            >
              <Bell className="h-4.5 w-4.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              aria-label={t.settingsAria}
              title={t.settingsTitle}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-[#146c53] shadow-sm ring-1 ring-[#e2ebe7] transition-colors hover:bg-[#eef6f2] active:scale-95"
            >
              <Settings className="h-4.5 w-4.5" aria-hidden="true" />
            </button>
          </div>
        </header>

        {/* Simulated Motivational Notification Banner */}
        <NotificationBanner
          notification={activeNotification}
          onDismiss={() => {
            if (notifTimerRef.current) {
              window.clearTimeout(notifTimerRef.current);
            }
            setActiveNotification(null);
          }}
          onAction={handleNotificationAction}
        />

        {/* Scrollable Screen Body */}
        <main
          ref={scrollContainerRef}
          className="mobile-scroll flex-1 overflow-y-auto px-4 pb-6 pt-1"
        >
          {activeTab === 'home' && (
            <div className="space-y-5">
              <PrayerCard
                city={currentCity}
                cities={CITY_SCHEDULES}
                onSelectCity={handleSelectCityAndMethod}
                language={language}
                dstMode={dstMode}
                calcMethodId={calcMethodId}
                onOpenQibla={() => setQiblaOpen(true)}
                onAladhanSynced={(cache) => setAladhanCache(cache)}
                onNotify={(msg) => showToast({ message: msg })}
              />

              {/* Direct Retreat / Post-Prayer Lock Mode Trigger */}
              <button
                type="button"
                onClick={() => openStrictRetreatLock()}
                className="flex w-full items-center justify-between gap-3 rounded-3xl bg-gradient-to-bl from-[#0d4f3c] to-[#166e55] px-4 py-3.5 text-right text-white shadow-[0_10px_24px_-12px_rgba(13,79,60,0.45)] transition-transform active:scale-[0.99]"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#e4c678]/20 text-[#f3dc9a] ring-1 ring-[#e4c678]/35">
                    <Lock className="h-4.5 w-4.5" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-white">
                      تفعيل وضع الخلوة/القفل بعد الصلاة
                    </p>
                    <p className="mt-0.5 text-[10.5px] text-white/80">
                      أذكار ما بعد الصلاة والورد اليومي بملء الشاشة دون مغادرة
                    </p>
                  </div>
                </div>
                <span className="shrink-0 rounded-xl bg-[#e4c678] px-2.5 py-1 text-[10.5px] font-bold text-[#0b382b] whitespace-nowrap">
                  ابدأ الآن
                </span>
              </button>

              <PrayerTrackerCard
                onNotify={(msg) => showToast({ message: msg })}
              />

              <NawafilRemindersCard
                onNotify={(msg) => showToast({ message: msg })}
              />

              <HappinessJarCard
                message={HAPPINESS_MESSAGES[messageIndex]}
                onNextMessage={handleNextHappinessMessage}
                onNotify={(msg) => showToast({ message: msg })}
              />

              <ForgottenSunnahCard
                sunnah={currentSunnah}
                alreadyAdded={isSunnahAdded}
                onNextSunnah={() =>
                  setSunnahIndex((i) => (i + 1) % FORGOTTEN_SUNNAHS.length)
                }
                onAddToHabits={handleAddSunnahToHabits}
              />

              <AwradSection
                awrad={awrad}
                onIncrementCompleted={handleIncrementCompleted}
                onIncreaseTarget={handleIncreaseTarget}
                onEdit={(wird) => {
                  setEditingWird(wird);
                  setModalOpen(true);
                }}
                onOpenAdd={() => {
                  setEditingWird(null);
                  setModalOpen(true);
                }}
              />

              <TasbihWidget
                phrases={TASBIH_PHRASES}
                selectedPhraseId={selectedPhraseId}
                onSelectPhrase={handleSelectPhrase}
                count={tasbihCount}
                target={tasbihTarget}
                totalLifetime={tasbihTotal}
                soundEnabled={soundEnabled}
                onToggleSound={() => setSoundEnabled((s) => !s)}
                onIncrement={handleIncrementTasbih}
                onReset={handleResetTasbih}
                onSelectTarget={setTasbihTarget}
                compact
              />
            </div>
          )}

          {activeTab === 'adhkar' && (
            <AdhkarTasbihView
              phrases={TASBIH_PHRASES}
              selectedPhraseId={selectedPhraseId}
              onSelectPhrase={handleSelectPhrase}
              count={tasbihCount}
              target={tasbihTarget}
              totalLifetime={tasbihTotal}
              soundEnabled={soundEnabled}
              onToggleSound={() => setSoundEnabled((s) => !s)}
              onIncrement={handleIncrementTasbih}
              onReset={handleResetTasbih}
              onSelectTarget={setTasbihTarget}
              adhkar={ADHKAR_LIST}
              adhkarProgress={adhkarProgress}
              onTapAdhkar={handleTapAdhkar}
              onResetAdhkarCategory={handleResetAdhkarCategory}
              language={language}
              showTranslationsByDefault={showTranslationsByDefault}
            />
          )}

          {activeTab === 'quran' && (
            <QuranTafsirView
              surahs={QURAN_SURAHS}
              bookmarkedSurahIds={bookmarkedSurahs}
              bookmarkedVerses={bookmarkedVerses}
              onToggleBookmark={handleToggleSurahBookmark}
              onToggleVerseBookmark={(surahId, verseNumber) => {
                const key = `${surahId}:${verseNumber}`;
                setBookmarkedVerses((prev) =>
                  prev.includes(key)
                    ? prev.filter((item) => item !== key)
                    : [...prev, key]
                );
              }}
              onNotify={(msg) => showToast({ message: msg })}
              showTranslationsByDefault={showTranslationsByDefault}
              arabicFontId={arabicFontId}
              onChangeArabicFont={setArabicFontId}
              dailyWirdPages={dailyWirdPages}
              onChangeDailyWirdPages={(nextPages) => {
                setDailyWirdPages(nextPages);
                setAwrad((prev) =>
                  prev.map((w) =>
                    w.id === 'quran' || w.title.includes('قرآن') || w.unit === 'صفحة'
                      ? { ...w, target: nextPages }
                      : w
                  )
                );
              }}
            />
          )}

          {activeTab === 'audio' && (
            <AudioView
              reciters={FULL_RECITERS}
              riwayat={RIWAYAT_LIST}
              surahs={ALL_114_SURAHS}
              podcasts={PODCAST_EPISODES}
              activeTrack={activeTrack}
              isPlaying={isPlaying}
              onPlayQuran={handlePlayQuran}
              onPlayPodcast={handlePlayPodcast}
              onPlayExternalAudio={(track) => startTrack(track)}
              onNotify={(msg) => showToast({ message: msg })}
              onOpenReels={() => {
                if (audioRef.current) {
                  audioRef.current.pause();
                }
                setIsPlaying(false);
                setReelsOpen(true);
              }}
            />
          )}

          {activeTab === 'library' && (
            <LibraryHadithView
              hadiths={HADITH_LIST}
              savedHadithIds={savedHadiths}
              onToggleSaveHadith={handleToggleSaveHadith}
              showTranslationsByDefault={showTranslationsByDefault}
              activeTrack={activeTrack}
              isPlaying={isPlaying}
              seerahBookmarkChapterId={seerahBookmarkChapterId}
              onSaveSeerahBookmark={handleSaveSeerahBookmark}
              listenedSeerahEpisodeIds={listenedSeerahEpisodeIds}
              onToggleSeerahListened={handleToggleSeerahListened}
              onPlaySeerahEpisode={handlePlaySeerahEpisode}
              listenedTajweedIds={listenedTajweedIds}
              onToggleTajweedListened={handleToggleTajweedListened}
              onPlayTajweedLesson={handlePlayTajweedLesson}
              onNotify={(msg) => showToast({ message: msg })}
            />
          )}

          {activeTab === 'students' && (
            <StudentsHubView
              stats={studyStats}
              userName={userName}
              chatMuted={studyChatMuted}
              onToggleChatMute={() => {
                setStudyChatMuted((prev) => {
                  const next = !prev;
                  showToast({
                    message: next
                      ? 'تم كتم إشعارات الشات أثناء التركيز'
                      : 'تم تفعيل إشعارات الشات مجدداً',
                  });
                  return next;
                });
              }}
              onStartLockedSession={(payload) => {
                if (audioRef.current) {
                  audioRef.current.pause();
                }
                setIsPlaying(false);
                setStudySession(payload);
              }}
              onNotify={(msg) => showToast({ message: msg })}
            />
          )}
        </main>

        {/* Bottom Toast Notification */}
        {toast && (
          <div
            role="status"
            aria-live="polite"
            className={`animate-sheet-up pointer-events-auto absolute left-4 right-4 z-40 flex items-center justify-between gap-3 rounded-2xl bg-[#133329]/95 px-4 py-3 text-xs font-medium text-white shadow-[0_12px_28px_-10px_rgba(13,51,41,0.5)] backdrop-blur-sm ${
              activeTrack ? 'bottom-[198px]' : 'bottom-[84px]'
            }`}
          >
            <span className="truncate">{toast.message}</span>
            {toast.undoLabel && toast.onUndo && (
              <button
                type="button"
                onClick={toast.onUndo}
                className="shrink-0 rounded-lg bg-white/15 px-2.5 py-1 text-xs font-semibold text-[#f3dc9a] hover:bg-white/25"
              >
                {toast.undoLabel}
              </button>
            )}
          </div>
        )}

        {/* Hidden HTML5 Audio Element for real Quran recitations */}
        <audio
          ref={audioRef}
          preload="metadata"
          onLoadedMetadata={(e) => {
            const d = e.currentTarget.duration;
            if (Number.isFinite(d) && d > 0) {
              setAudioDuration(Math.floor(d));
            }
          }}
          onTimeUpdate={(e) => {
            if (!isPreviewMode) {
              setAudioCurrentTime(e.currentTarget.currentTime);
            }
          }}
          onEnded={() => {
            setIsPlaying(false);
          }}
          onError={() => {
            if (activeTrack) {
              setIsPreviewMode(true);
            }
          }}
        />

        {/* Docked Bottom Audio Mini Player (hidden during strict lock modes) */}
        {activeTrack && !(prayerFocusOpen && prayerFocusStrict) && !studySession && (
          <AudioMiniPlayer
            track={activeTrack}
            isPlaying={isPlaying}
            currentTime={audioCurrentTime}
            duration={audioDuration}
            isPreviewMode={isPreviewMode}
            onTogglePlay={handleToggleAudioPlay}
            onSeekBy={handleSeekBy}
            onScrub={handleScrub}
            onClose={handleClosePlayer}
          />
        )}

        {/* Fixed 6-Tab Bottom Navigation Bar (hidden during strict lock modes) */}
        {!(prayerFocusOpen && prayerFocusStrict) && !studySession && (
          <BottomNav
            activeTab={activeTab}
            onChangeTab={handleChangeTab}
            language={language}
          />
        )}

        {/* Add / Edit Wird Bottom Sheet */}
        <WirdModal
          open={modalOpen}
          editingWird={editingWird}
          onClose={() => {
            setModalOpen(false);
            setEditingWird(null);
          }}
          onSave={handleSaveWird}
          onDelete={handleDeleteWird}
        />

        {/* Settings Bottom Sheet (Language, Adhan Voices, GPS, Calculation Method, DST) */}
        <SettingsModal
          open={settingsOpen}
          onClose={() => setSettingsOpen(false)}
          language={language}
          onChangeLanguage={setLanguage}
          currentCity={currentCity}
          onSelectCity={handleSelectCityAndMethod}
          calcMethodId={calcMethodId}
          onChangeCalcMethod={setCalcMethodId}
          dstMode={dstMode}
          onChangeDstMode={setDstMode}
          showTranslationsByDefault={showTranslationsByDefault}
          onToggleShowTranslations={() =>
            setShowTranslationsByDefault((v) => !v)
          }
          muezzinId={muezzinId}
          onSelectMuezzin={(id, selectedName) => {
            setMuezzinId(id);
            if (selectedName) {
              showToast({ message: `تم اختيار صوت ${selectedName}` });
              return;
            }
            if (isCustomAdhanId(id)) {
              const meta = getCustomAdhanMeta(id);
              showToast({
                message: `تم اختيار صوت ${meta?.title || 'الأذان المحمّل'}`,
              });
              return;
            }
            const saved = getSelectedMuezzin();
            if (saved && saved.id === id) {
              showToast({ message: `تم اختيار صوت ${saved.name}` });
              return;
            }
            const found =
              GLOBAL_MUEZZIN_VOICES.find((v) => v.id === id) ||
              MUEZZIN_VOICES.find((v) => v.id === id);
            if (found) {
              showToast({ message: `تم اختيار صوت ${found.name}` });
            }
          }}
          onNotify={(msg) => showToast({ message: msg })}
          phrases={TASBIH_PHRASES}
          selectedPhraseId={selectedPhraseId}
          onSelectPhrase={handleSelectPhrase}
          tasbihCount={tasbihCount}
          tasbihTarget={tasbihTarget}
          tasbihTotal={tasbihTotal}
          awradDoneCount={awradDoneCount}
          awradTotalCount={awrad.length}
          nextWirdText={nextWirdText}
          onIncrementTasbih={handleIncrementTasbih}
          onResetTasbih={handleResetTasbih}
          lockScreenStripEnabled={lockScreenStripEnabled}
          onToggleLockScreenStrip={() => {
            setLockScreenStripEnabled((prev) => {
              const next = !prev;
              showToast({
                message: next
                  ? 'تم تفعيل شريط شاشة القفل'
                  : 'تم إيقاف شريط شاشة القفل',
              });
              return next;
            });
          }}
          userName={userName}
          onChangeUserName={setUserName}
          onShortcutAwrad={() => {
            handleChangeTab('home');
          }}
          onShortcutAdhkar={() => {
            handleChangeTab('adhkar');
          }}
          onShortcutQibla={() => {
            setQiblaOpen(true);
          }}
          arabicFontId={arabicFontId}
          fontSizeId={fontSizeId}
          onChangeArabicFont={setArabicFontId}
          onChangeFontSize={setFontSizeId}
          autoLockEnabled={autoLockEnabled}
          onToggleAutoLock={() => {
            setAutoLockEnabled((prev) => {
              const next = !prev;
              if (next) {
                void ensureUrgentNotificationChannel(muezzinId);
              }
              showToast({
                message: next
                  ? 'تم تفعيل القفل التلقائي بعد الأذان'
                  : 'تم إيقاف القفل التلقائي بعد الأذان',
              });
              return next;
            });
          }}
          autoLockDelayMin={autoLockDelayMin}
          onChangeAutoLockDelay={(mins) => {
            setAutoLockDelayMin(mins);
            showToast({
              message:
                mins === 0
                  ? 'سيتم التفعيل عند وقت الأذان مباشرة'
                  : 'سيتم التفعيل بعد الأذان بـ 10 دقائق',
            });
          }}
          onTestAutoLock={handleTestAutoLock}
          nextTriggerSummary={nextTriggerSummary}
          isNativePlatform={isNativeAndroid()}
          aladhanCache={aladhanCache}
          onAladhanSynced={(cache) => setAladhanCache(cache)}
        />

        {/* Full-screen Prayer Time & Mandatory Retreat / Focus Lock Overlay */}
        <PrayerFocusOverlay
          open={prayerFocusOpen}
          prayerName={autoLockedPrayerName ?? upcomingPrayerInfo.nextPrayerLabel}
          prayerTimeLabel={
            autoLockedPrayerTime ?? upcomingPrayerInfo.nextTimeFormatted
          }
          muezzinId={muezzinId}
          initialStage={prayerFocusStage}
          strictRetreat={prayerFocusStrict}
          dailyWirdPages={dailyWirdPages}
          onChangeDailyWirdPages={(nextPages) => {
            setDailyWirdPages(nextPages);
            setAwrad((prev) =>
              prev.map((w) =>
                w.id === 'quran' || w.title.includes('قرآن') || w.unit === 'صفحة'
                  ? { ...w, target: nextPages }
                  : w
              )
            );
          }}
          onClose={() => {
            setPrayerFocusOpen(false);
            setPrayerFocusStrict(false);
            setAutoLockedPrayerName(null);
            setAutoLockedPrayerTime(null);
          }}
          onComplete={() => {
            setPrayerFocusOpen(false);
            setPrayerFocusStrict(false);
            setAutoLockedPrayerName(null);
            setAutoLockedPrayerTime(null);
            showToast({ message: 'تقبّل الله طاعتك! أتممت أذكارك ووردك اليومي' });
          }}
        />

        {/* Full-screen Vertical Quran Reels Overlay */}
        <QuranReelsOverlay
          open={reelsOpen}
          favoriteIds={favoriteReelIds}
          onToggleFavorite={(reelId) => {
            setFavoriteReelIds((prev) =>
              prev.includes(reelId)
                ? prev.filter((id) => id !== reelId)
                : [...prev, reelId]
            );
          }}
          onClose={() => setReelsOpen(false)}
          onNotify={(msg) => showToast({ message: msg })}
        />

        {/* Full-screen Interactive Qibla Compass Overlay */}
        <QiblaCompassOverlay
          open={qiblaOpen}
          city={currentCity}
          onClose={() => setQiblaOpen(false)}
          onNotify={(msg) => showToast({ message: msg })}
        />

        {/* Full-screen Locked Study / Flip Clock Overlay (Solo or Group Room) */}
        <StudyLockOverlay
          open={Boolean(studySession)}
          mode={studySession?.mode ?? 'pomodoro'}
          initialSeconds={studySession?.durationSeconds ?? 1500}
          themeId={studySession?.themeId ?? 'emerald'}
          fontId={studySession?.fontId ?? 'modern'}
          sessionTitle={studySession?.sessionTitle ?? ''}
          strictLock={studySession?.strictLock ?? true}
          room={studySession?.room ?? null}
          profile={studySession?.profile ?? null}
          isCloudConnected={studySession?.isCloudConnected ?? false}
          chatMuted={studyChatMuted}
          onToggleChatMute={() => {
            setStudyChatMuted((prev) => {
              const next = !prev;
              showToast({
                message: next
                  ? 'تم كتم إشعارات الشات أثناء التركيز'
                  : 'تم تفعيل إشعارات الشات مجدداً',
              });
              return next;
            });
          }}
          onComplete={(studiedSeconds) => {
            const updated = recordStudySession(studiedSeconds);
            setStudyStats(updated);
            setStudySession(null);
            showToast({
              message: `أحسنت! تم حفظ جلسة المذاكرة (${Math.max(
                1,
                Math.round(studiedSeconds / 60)
              )} دقيقة)`,
            });
          }}
          onNotify={(msg) => showToast({ message: msg })}
        />
      </div>
    </div>
  );
}
