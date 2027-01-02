import { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Bell,
  BellRing,
  CalendarClock,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Globe,
  Languages,
  Layers,
  Loader2,
  Lock,
  MapPin,
  Search,
  ShieldCheck,
  Smartphone,
  Square,
  UserRound,
  Volume2,
  X,
} from 'lucide-react';
import { AppLanguage, CitySchedule, DstMode, TasbihPhrase } from '../types';
import { WidgetPreviewSection } from './WidgetPreviewSection';
import { LockScreenStripPreview } from './LockScreenStripPreview';
import { InteractiveNotificationPreview } from './InteractiveNotificationPreview';
import {
  ArabicFontId,
  FontCustomizationSection,
  FontSizeId,
} from './FontCustomizationSection';
import {
  CALCULATION_METHODS,
  findNearestCityId,
  isSystemDSTActive,
  LANGUAGE_OPTIONS,
  UI_STRINGS,
} from '../data/i18n';
import {
  fetchGlobalAdhanRepo,
  getCachedGlobalAdhanRepo,
  matchFeaturedVoicesWithRepo,
  PlayableAdhanInput,
  playMuezzinAudioStream,
  RepoAdhanItem,
  saveSelectedMuezzin,
  searchGlobalAdhans,
  stopMuezzinAudioStream,
} from '../data/muezzinAudioData';
import {
  AladhanOfflineCache,
  fetchAndCacheAladhanMonthlySchedule,
} from '../utils/aladhanOffline';
import {
  AndroidAdhanPermissionStatus,
  checkAndroidAdhanPermissions,
  requestAndroidAdhanPermissions,
} from '../utils/capacitorNotifications';
import { reverseGeocodeCoordinates } from '../utils/reverseGeocode';
import { checkForLiveUpdates } from '../utils/otaUpdateService';
import { AppUpdatesSection } from './AppUpdatesSection';

interface SettingsModalProps {
  open: boolean;
  onClose: () => void;
  language: AppLanguage;
  onChangeLanguage: (lang: AppLanguage) => void;
  currentCity: CitySchedule;
  onSelectCity: (cityId: string) => void;
  calcMethodId: string;
  onChangeCalcMethod: (methodId: string) => void;
  dstMode: DstMode;
  onChangeDstMode: (mode: DstMode) => void;
  showTranslationsByDefault: boolean;
  onToggleShowTranslations: () => void;
  muezzinId: string;
  onSelectMuezzin: (id: string, name?: string, audioUrl?: string) => void;
  onNotify: (msg: string) => void;
  phrases: TasbihPhrase[];
  selectedPhraseId: string;
  onSelectPhrase: (id: string) => void;
  tasbihCount: number;
  tasbihTarget: number;
  tasbihTotal: number;
  awradDoneCount: number;
  awradTotalCount: number;
  nextWirdText: string;
  onIncrementTasbih: () => void;
  onResetTasbih: () => void;
  lockScreenStripEnabled: boolean;
  onToggleLockScreenStrip: () => void;
  userName: string;
  onChangeUserName: (name: string) => void;
  onShortcutAwrad: () => void;
  onShortcutAdhkar: () => void;
  onShortcutQibla: () => void;
  arabicFontId: ArabicFontId;
  fontSizeId: FontSizeId;
  onChangeArabicFont: (id: ArabicFontId) => void;
  onChangeFontSize: (id: FontSizeId) => void;
  autoLockEnabled: boolean;
  onToggleAutoLock: () => void;
  autoLockDelayMin: 0 | 10;
  onChangeAutoLockDelay: (mins: 0 | 10) => void;
  onTestAutoLock: () => void;
  nextTriggerSummary: string;
  isNativePlatform: boolean;
  aladhanCache?: AladhanOfflineCache | null;
  onAladhanSynced?: (cache: AladhanOfflineCache) => void;
}

export function SettingsModal({
  open,
  onClose,
  language,
  onChangeLanguage,
  currentCity,
  onSelectCity,
  calcMethodId,
  onChangeCalcMethod,
  dstMode,
  onChangeDstMode,
  showTranslationsByDefault,
  onToggleShowTranslations,
  muezzinId,
  onSelectMuezzin,
  onNotify,
  phrases,
  selectedPhraseId,
  onSelectPhrase,
  tasbihCount,
  tasbihTarget,
  tasbihTotal,
  awradDoneCount,
  awradTotalCount,
  nextWirdText,
  onIncrementTasbih,
  onResetTasbih,
  lockScreenStripEnabled,
  onToggleLockScreenStrip,
  userName,
  onChangeUserName,
  onShortcutAwrad,
  onShortcutAdhkar,
  onShortcutQibla,
  arabicFontId,
  fontSizeId,
  onChangeArabicFont,
  onChangeFontSize,
  autoLockEnabled,
  onToggleAutoLock,
  autoLockDelayMin,
  onChangeAutoLockDelay,
  onTestAutoLock,
  nextTriggerSummary,
  isNativePlatform,
  aladhanCache,
  onAladhanSynced,
}: SettingsModalProps) {
  const [locating, setLocating] = useState(false);
  const [locationHint, setLocationHint] = useState<string>('');
  const [previewingId, setPreviewingId] = useState<string | null>(null);
  const [streamLoadingId, setStreamLoadingId] = useState<string | null>(null);
  const [previewError, setPreviewError] = useState<string | null>(null);
  const [repoItems, setRepoItems] = useState<RepoAdhanItem[]>(() =>
    getCachedGlobalAdhanRepo()
  );
  const [loadingRepo, setLoadingRepo] = useState(false);
  const [muezzinSearch, setMuezzinSearch] = useState('');
  const [customPreviewId, setCustomPreviewId] = useState<string | null>(null);
  const [widgetPreviewOpen, setWidgetPreviewOpen] = useState(true);
  const [otaChecking, setOtaChecking] = useState(false);
  const [permStatus, setPermStatus] =
    useState<AndroidAdhanPermissionStatus | null>(null);
  const [requestingPerms, setRequestingPerms] = useState(false);

  const featuredVoices = useMemo(
    () => matchFeaturedVoicesWithRepo(repoItems),
    [repoItems]
  );

  const isSearchingMuezzin = muezzinSearch.trim().length > 0;

  const filteredRepoItems = useMemo(
    () => (isSearchingMuezzin ? searchGlobalAdhans(repoItems, muezzinSearch) : []),
    [isSearchingMuezzin, repoItems, muezzinSearch]
  );

  useEffect(() => {
    if (!open) return;
    let active = true;
    void checkAndroidAdhanPermissions(muezzinId).then((status) => {
      if (active) setPermStatus(status);
    });
    return () => {
      active = false;
    };
  }, [open, muezzinId]);

  useEffect(() => {
    if (!open) return;
    let active = true;
    const cached = getCachedGlobalAdhanRepo();
    if (cached.length > 0 && repoItems.length === 0) {
      setRepoItems(cached);
    }
    if (cached.length === 0) {
      setLoadingRepo(true);
    }
    void fetchGlobalAdhanRepo(false)
      .then((items) => {
        if (active && items.length > 0) {
          setRepoItems(items);
        }
      })
      .finally(() => {
        if (active) setLoadingRepo(false);
      });
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  if (!open) return null;

  const handleGrantAdhanPermissions = async () => {
    setRequestingPerms(true);
    try {
      const status = await requestAndroidAdhanPermissions(muezzinId);
      setPermStatus(status);
      onNotify(
        status.displayGranted && status.exactAlarmGranted
          ? `تم تفعيل صلاحيات الأذان بصوت ${status.selectedMuezzinName}`
          : 'أكمل منح الصلاحيات المتبقية من إعدادات أندرويد لضمان عدم حظر الأذان'
      );
    } finally {
      setRequestingPerms(false);
    }
  };

  const t = UI_STRINGS[language];
  const systemDst = isSystemDSTActive();

  const handleClose = () => {
    stopMuezzinAudioStream();
    setPreviewingId(null);
    setStreamLoadingId(null);
    setPreviewError(null);
    onClose();
  };

  const handleDetectLocation = () => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setLocationHint(
        language === 'ar'
          ? 'تحديد الموقع غير مدعوم في هذا المتصفح.'
          : 'Geolocation is not supported in this browser.'
      );
      return;
    }

    setLocating(true);
    setLocationHint('');

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        const nearestId = findNearestCityId(lat, lng);
        onSelectCity(nearestId);
        const coordsText = `${lat.toFixed(2)}, ${lng.toFixed(2)}`;

        let reverseName = '';
        try {
          const rev = await reverseGeocodeCoordinates(lat, lng);
          if (rev?.cityName) {
            reverseName = rev.displayName;
          }
        } catch {
          // ignore
        }

        try {
          const cache = await fetchAndCacheAladhanMonthlySchedule({
            latitude: lat,
            longitude: lng,
            calcMethodId,
          });
          onAladhanSynced?.(cache);
          const finalCity = reverseName || cache.cityLabel;
          setLocationHint(
            `تم تحديث مواقيت الشهر من Aladhan لـ «${finalCity}» وحفظها أوفلاين (${coordsText})`
          );
          onNotify(`تم تحديد الموقع بدقة: ${finalCity}`);
        } catch {
          const finalCity = reverseName || 'الموقع الحالي';
          setLocationHint(
            language === 'ar'
              ? `تم ضبط المواقيت لـ «${finalCity}» (${coordsText}) — يعمل بدون إنترنت`
              : `Matched location (${coordsText})`
          );
          onNotify(`تم ضبط الموقع: ${finalCity}`);
        } finally {
          setLocating(false);
        }
      },
      () => {
        setLocating(false);
        setLocationHint(
          language === 'ar'
            ? 'تعذّر الوصول للموقع. يمكنك اختيار المدينة من بطاقة الصلاة.'
            : 'Location permission declined. You can pick a city on the Prayer Card.'
        );
      },
      { timeout: 10000, enableHighAccuracy: true }
    );
  };

  const handleSelectVoiceItem = (id: string, name: string, audioUrl: string) => {
    saveSelectedMuezzin({ id, name, audioUrl });
    onSelectMuezzin(id, name, audioUrl);
  };

  const handlePreviewAudio = (input: PlayableAdhanInput) => {
    setPreviewError(null);
    if (previewingId === input.id || streamLoadingId === input.id) {
      stopMuezzinAudioStream();
      setPreviewingId(null);
      setStreamLoadingId(null);
      return;
    }
    setPreviewingId(null);
    setStreamLoadingId(input.id);
    void playMuezzinAudioStream(input, {
      onPlaying: () => {
        setStreamLoadingId(null);
        setPreviewingId(input.id);
      },
      onEnded: () => {
        setStreamLoadingId(null);
        setPreviewingId(null);
      },
      onError: (errMsg) => {
        setStreamLoadingId(null);
        setPreviewingId(null);
        setPreviewError(errMsg);
        onNotify(errMsg);
      },
    });
  };

  const methodLabel = (m: (typeof CALCULATION_METHODS)[number]) => {
    if (language === 'en') return m.labelEn;
    if (language === 'fr') return m.labelFr;
    if (language === 'ur') return m.labelUr;
    return m.labelAr;
  };

  return (
    <div
      className="absolute inset-0 z-50 flex items-end justify-center bg-[#0a2920]/45 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label={t.settingsTitle}
      onClick={handleClose}
    >
      <div
        className="animate-sheet-up flex max-h-[88%] w-full flex-col rounded-t-[28px] bg-[#f8fbf9] px-5 pb-7 pt-3 shadow-[0_-12px_40px_-10px_rgba(13,79,60,0.3)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto mb-3 h-1.5 w-11 shrink-0 rounded-full bg-[#d4dfd9]" />

        {/* Header */}
        <div className="flex shrink-0 items-center justify-between pb-2">
          <h3 className="text-base font-bold text-[#0d4f3c]">
            {t.settingsTitle}
          </h3>
          <button
            type="button"
            onClick={handleClose}
            aria-label={t.closeLabel}
            className="flex h-9 w-9 items-center justify-center rounded-xl text-[#566b63] hover:bg-[#e8efec]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="mobile-scroll flex-1 space-y-4 overflow-y-auto pt-1">
          {/* 0. Personalized Name & Interactive Notification Preview */}
          <section className="rounded-2xl bg-white p-3.5 shadow-sm">
            <div className="flex items-center gap-2 text-xs font-bold text-[#0d4f3c]">
              <UserRound className="h-4 w-4 text-[#146c53]" aria-hidden="true" />
              <span>تخصيص الاسم ومعاينة الإشعار التفاعلي</span>
            </div>

            <div className="mt-2.5">
              <label
                htmlFor="sakina-username-input"
                className="mb-1 block text-[11px] font-semibold text-[#475e56]"
              >
                اسمك أو لقبك المفضل للإشعارات الدافئة
              </label>
              <input
                id="sakina-username-input"
                type="text"
                value={userName}
                onChange={(e) => onChangeUserName(e.target.value)}
                placeholder="مثال: أحمد، سارة، أم عبدالله..."
                maxLength={28}
                className="h-10 w-full rounded-xl border border-[#d6e2dc] bg-[#f9fcfa] px-3 text-xs font-medium text-[#172621] placeholder:text-[#8ea19a] focus:border-[#146c53] focus:outline-none"
              />
            </div>

            <div className="mt-3">
              <p className="mb-1.5 flex items-center gap-1.5 text-[11px] font-semibold text-[#566b63]">
                <Bell className="h-3.5 w-3.5 text-[#c49a3a]" aria-hidden="true" />
                <span>معاينة إشعار لوحة التحكم التفاعلي</span>
              </p>
              <InteractiveNotificationPreview
                userName={userName}
                city={currentCity}
                dstMode={dstMode}
                onGoAwrad={() => {
                  handleClose();
                  onShortcutAwrad();
                }}
                onGoAdhkar={() => {
                  handleClose();
                  onShortcutAdhkar();
                }}
                onGoQibla={() => {
                  handleClose();
                  onShortcutQibla();
                }}
              />
            </div>
          </section>

          {/* 0a. Arabic Font Family & Font Size Customization */}
          <FontCustomizationSection
            fontId={arabicFontId}
            sizeId={fontSizeId}
            onChangeFont={onChangeArabicFont}
            onChangeSize={onChangeFontSize}
          />

          {/* 0a-2. Capacitor Android Auto-Lock After Adhan */}
          <section className="rounded-2xl border border-[#d6e7df] bg-white p-3.5 shadow-sm">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-center gap-2 text-xs font-bold text-[#0d4f3c]">
                  <Lock
                    className="h-4 w-4 shrink-0 text-[#146c53]"
                    aria-hidden="true"
                  />
                  <span>القفل التلقائي بعد الأذان</span>
                </div>
                <p className="mt-0.5 text-[11px] leading-relaxed text-[#5e736b]">
                  إشعار عاجل يفتح أذكار ما بعد الصلاة والورد بملء الشاشة تلقائياً دون مغادرة حتى إتمام التسبيح.
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={autoLockEnabled}
                aria-label="تفعيل القفل التلقائي بعد الأذان"
                onClick={onToggleAutoLock}
                className={`relative mt-0.5 h-7 w-12 shrink-0 rounded-full transition-colors ${
                  autoLockEnabled ? 'bg-[#146c53]' : 'bg-[#d0dcd6]'
                }`}
              >
                <span
                  className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow-sm transition-transform ${
                    autoLockEnabled
                      ? language === 'en' || language === 'fr'
                        ? 'left-6'
                        : 'right-6'
                      : language === 'en' || language === 'fr'
                        ? 'left-1'
                        : 'right-1'
                  }`}
                />
              </button>
            </div>

            <div className="mt-3">
              <p className="mb-1.5 text-[11px] font-semibold text-[#475e56]">
                موعد الإطلاق التلقائي
              </p>
              <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-[#edf3f0] p-1">
                {(
                  [
                    { mins: 0, label: 'عند الأذان مباشرة' },
                    { mins: 10, label: 'بعد الأذان بـ 10 دقائق' },
                  ] as const
                ).map((opt) => {
                  const active = autoLockDelayMin === opt.mins;
                  return (
                    <button
                      key={opt.mins}
                      type="button"
                      disabled={!autoLockEnabled}
                      onClick={() => onChangeAutoLockDelay(opt.mins)}
                      className={`min-h-[38px] rounded-lg px-2 text-[11px] font-bold transition-colors disabled:opacity-50 ${
                        active
                          ? 'bg-[#146c53] text-white shadow-sm'
                          : 'text-[#475e56] hover:text-[#0d4f3c]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="mt-2.5 flex items-center justify-between gap-2 rounded-xl bg-[#f3f8f6] px-3 py-2 text-[11px]">
              <span className="flex items-center gap-1.5 font-semibold text-[#0d4f3c]">
                <BellRing
                  className="h-3.5 w-3.5 shrink-0 text-[#c49a3a]"
                  aria-hidden="true"
                />
                <span>{autoLockEnabled ? nextTriggerSummary : 'الجدولة التلقائية متوقفة حالياً'}</span>
              </span>
            </div>

            <div className="mt-2.5 flex items-center gap-1.5 rounded-xl bg-[#faf5e7] px-3 py-2 text-[10.5px] font-medium text-[#735613]">
              <ShieldCheck
                className="h-3.5 w-3.5 shrink-0 text-[#b58a29]"
                aria-hidden="true"
              />
              <span>
                {isNativePlatform
                  ? 'يعمل الآن بإشعارات أندرويد العاجلة وحظر زر الرجوع الأصلي.'
                  : 'جاهز للتحويل إلى أندرويد عبر Capacitor مع حظر زر الرجوع الأصلي.'}
              </span>
            </div>

            <button
              type="button"
              disabled={requestingPerms}
              onClick={() => void handleGrantAdhanPermissions()}
              className="mt-2.5 flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl bg-[#faf4e4] px-3 py-2 text-center text-[11.5px] font-bold leading-snug text-[#6b4f10] ring-1 ring-[#e2cfa0] transition-colors hover:bg-[#f2e6c5] active:scale-[0.99] disabled:opacity-70"
            >
              {requestingPerms ? (
                <Loader2 className="h-4 w-4 shrink-0 animate-spin" aria-hidden="true" />
              ) : (
                <Layers className="h-4 w-4 shrink-0 text-[#b58a29]" aria-hidden="true" />
              )}
              <span>منح صلاحيات الأذان في الخلفية والظهور فوق التطبيقات</span>
            </button>

            {permStatus && (
              <div className="mt-2 space-y-1.5 rounded-xl bg-[#f4f8f6] px-3 py-2.5 text-[10.5px] text-[#354c44] ring-1 ring-[#e0ebe6]">
                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5 font-semibold">
                    {permStatus.displayGranted ? (
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#146c53]" aria-hidden="true" />
                    ) : (
                      <AlertCircle className="h-3.5 w-3.5 shrink-0 text-[#b58a29]" aria-hidden="true" />
                    )}
                    <span>إشعارات الأذان ({permStatus.selectedMuezzinName})</span>
                  </span>
                  <span
                    className={`font-bold ${
                      permStatus.displayGranted ? 'text-[#146c53]' : 'text-[#9e6e11]'
                    }`}
                  >
                    {permStatus.displayGranted ? 'مفعّل' : 'مطلوب'}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5 font-semibold">
                    {permStatus.exactAlarmGranted ? (
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#146c53]" aria-hidden="true" />
                    ) : (
                      <AlertCircle className="h-3.5 w-3.5 shrink-0 text-[#b58a29]" aria-hidden="true" />
                    )}
                    <span>التنبيه الدقيق أثناء السكون (allowWhileIdle)</span>
                  </span>
                  <span
                    className={`font-bold ${
                      permStatus.exactAlarmGranted ? 'text-[#146c53]' : 'text-[#9e6e11]'
                    }`}
                  >
                    {permStatus.exactAlarmGranted ? 'مفعّل' : 'مطلوب'}
                  </span>
                </div>

                <p className="border-t border-[#e2ece7] pt-1.5 leading-relaxed text-[#526961]">
                  {permStatus.summary}
                </p>
                {permStatus.needsManualOverlaySetting && (
                  <p className="text-[10px] leading-relaxed text-[#6b4f10]">
                    في إعدادات أندرويد ← التطبيقات ← أُنْس: فعّل «الظهور فوق التطبيقات الأخرى» واضبط البطارية على «بدون قيود» حتى لا يوقف النظام الأذان.
                  </p>
                )}
              </div>
            )}

            <button
              type="button"
              onClick={() => {
                handleClose();
                onTestAutoLock();
              }}
              className="mt-2.5 flex h-10 w-full items-center justify-center gap-1.5 rounded-xl bg-[#0d4f3c] text-xs font-bold text-white transition-colors hover:bg-[#146c53]"
            >
              <BellRing className="h-3.5 w-3.5 text-[#f2dfaa]" aria-hidden="true" />
              <span>اختبار الإشعار العاجل ووضع الخلوة</span>
            </button>
          </section>

          {/* 0b. Lock Screen Notification Strip (شريط شاشة القفل) */}
          <section className="rounded-2xl bg-white p-3.5 shadow-sm">
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-center gap-2 text-xs font-bold text-[#0d4f3c]">
                  <CalendarClock
                    className="h-4 w-4 shrink-0 text-[#146c53]"
                    aria-hidden="true"
                  />
                  <span>
                    {language === 'en'
                      ? 'Lock Screen Strip'
                      : language === 'fr'
                        ? 'Bandeau écran verrouillé'
                        : language === 'ur'
                          ? 'لاک اسکرین پٹی'
                          : 'عرض المواقيت والتاريخ على شاشة القفل'}
                  </span>
                </div>
                <p className="mt-0.5 text-[11px] text-[#6a7f77]">
                  شريط واحد أنيق أسفل ساعة الهاتف للصلاة القادمة والتاريخين
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={lockScreenStripEnabled}
                aria-label="تفعيل عرض المواقيت والتاريخ على شاشة القفل"
                onClick={onToggleLockScreenStrip}
                className={`relative h-7 w-12 shrink-0 rounded-full transition-colors ${
                  lockScreenStripEnabled ? 'bg-[#146c53]' : 'bg-[#d0dcd6]'
                }`}
              >
                <span
                  className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow-sm transition-transform ${
                    lockScreenStripEnabled
                      ? language === 'en' || language === 'fr'
                        ? 'left-6'
                        : 'right-6'
                      : language === 'en' || language === 'fr'
                        ? 'left-1'
                        : 'right-1'
                  }`}
                />
              </button>
            </div>

            <div className="mt-3">
              <LockScreenStripPreview
                enabled={lockScreenStripEnabled}
                city={currentCity}
                dstMode={dstMode}
              />
            </div>
          </section>

          {/* 0b. External Widget Preview (شكل الويدجت الخارجي) */}
          <section className="rounded-2xl bg-white p-3.5 shadow-sm">
            <button
              type="button"
              onClick={() => setWidgetPreviewOpen((v) => !v)}
              aria-expanded={widgetPreviewOpen}
              className="flex w-full items-center justify-between gap-2 text-right"
            >
              <div className="flex items-center gap-2 text-xs font-bold text-[#0d4f3c]">
                <Smartphone
                  className="h-4 w-4 text-[#146c53]"
                  aria-hidden="true"
                />
                <span>
                  {language === 'en'
                    ? 'External Widget Preview'
                    : language === 'fr'
                      ? 'Aperçu du widget'
                      : language === 'ur'
                        ? 'بیرونی ویجیٹ کا پیش نظارہ'
                        : 'شكل الويدجت الخارجي'}
                </span>
              </div>
              <span className="flex items-center gap-1 rounded-lg bg-[#e9f3ef] px-2 py-1 text-[10.5px] font-semibold text-[#0d4f3c]">
                <span>{widgetPreviewOpen ? 'إخفاء' : 'معاينة'}</span>
                {widgetPreviewOpen ? (
                  <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                )}
              </span>
            </button>

            {widgetPreviewOpen && (
              <div className="mt-3 border-t border-[#eef3f0] pt-3">
                <WidgetPreviewSection
                  phrases={phrases}
                  selectedPhraseId={selectedPhraseId}
                  onSelectPhrase={onSelectPhrase}
                  count={tasbihCount}
                  target={tasbihTarget}
                  totalLifetime={tasbihTotal}
                  awradDoneCount={awradDoneCount}
                  awradTotalCount={awradTotalCount}
                  nextWirdText={nextWirdText}
                  onIncrement={onIncrementTasbih}
                  onReset={onResetTasbih}
                />
              </div>
            )}
          </section>

          {/* 0d. App Updates Section (تحديثات التطبيق) */}
          <AppUpdatesSection onNotify={onNotify} />

          {/* 1. Language Switcher */}
          <section className="rounded-2xl bg-white p-3.5 shadow-sm">
            <div className="flex items-center gap-2 text-xs font-bold text-[#0d4f3c]">
              <Globe className="h-4 w-4 text-[#146c53]" aria-hidden="true" />
              <span>{t.languageSection}</span>
            </div>

            <div className="mt-2.5 grid grid-cols-2 gap-2">
              {LANGUAGE_OPTIONS.map((opt) => {
                const active = opt.id === language;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onChangeLanguage(opt.id)}
                    className={`flex min-h-[44px] items-center justify-between rounded-xl px-3 text-xs transition-colors ${
                      active
                        ? 'bg-[#146c53] font-bold text-white'
                        : 'bg-[#f2f6f4] text-[#283c35] hover:bg-[#e4ece8]'
                    }`}
                  >
                    <span>{opt.nativeName}</span>
                    {active ? (
                      <Check className="h-3.5 w-3.5 text-[#f2dfaa]" aria-hidden="true" />
                    ) : (
                      <span className="text-[10px] opacity-70">{opt.subLabel}</span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Auto-show translations toggle */}
            <div className="mt-3 flex items-center justify-between gap-3 border-t border-[#eef3f0] pt-3">
              <div className="min-w-0">
                <p className="flex items-center gap-1.5 text-xs font-semibold text-[#172621]">
                  <Languages className="h-3.5 w-3.5 text-[#c49a3a]" aria-hidden="true" />
                  <span>{t.autoShowTranslations}</span>
                </p>
                <p className="mt-0.5 text-[11px] text-[#6a7f77]">
                  {t.autoShowTranslationsHint}
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={showTranslationsByDefault}
                onClick={onToggleShowTranslations}
                className={`relative h-7 w-12 shrink-0 rounded-full transition-colors ${
                  showTranslationsByDefault ? 'bg-[#146c53]' : 'bg-[#d0dcd6]'
                }`}
              >
                <span
                  className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow-sm transition-transform ${
                    showTranslationsByDefault
                      ? language === 'en' || language === 'fr'
                        ? 'left-6'
                        : 'right-6'
                      : language === 'en' || language === 'fr'
                        ? 'left-1'
                        : 'right-1'
                  }`}
                />
              </button>
            </div>
          </section>

          {/* 2. Adhan & Muezzin Voices */}
          <section className="rounded-2xl bg-white p-3.5 shadow-sm">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-bold text-[#0d4f3c]">
                <Volume2 className="h-4 w-4 text-[#146c53]" aria-hidden="true" />
                <span>
                  {language === 'en'
                    ? 'Adhan & Muezzin Voices'
                    : language === 'fr'
                      ? 'Voix de l’Adhan'
                      : language === 'ur'
                        ? 'اذان اور مؤذن کی آواز'
                        : 'إعدادات الأذان وأصوات المؤذنين'}
                </span>
              </div>
              {loadingRepo ? (
                <span className="inline-flex items-center gap-1 text-[10px] font-medium text-[#5e736b]">
                  <Loader2 className="h-3 w-3 animate-spin text-[#146c53]" aria-hidden="true" />
                  <span>جارٍ التحميل...</span>
                </span>
              ) : repoItems.length > 0 ? (
                <span className="text-[10px] font-bold text-[#146c53] tabular-nums">
                  {repoItems.length}+ تسجيل عالمي
                </span>
              ) : null}
            </div>
            {language === 'ar' && (
              <p className="mt-1 text-[10.5px] leading-relaxed text-[#5e736b]">
                اختر من أشهر 16 مؤذناً أو ابحث في المكتبة العالمية الكاملة (أكثر من 220 تسجيل أذان عالي الجودة).
              </p>
            )}

            {/* Instant Bilingual Global Adhan Search */}
            <div className="mt-2.5">
              <div className="relative flex items-center">
                <Search
                  className="pointer-events-none absolute right-3 h-3.5 w-3.5 text-[#6a7f77]"
                  aria-hidden="true"
                />
                <input
                  type="text"
                  value={muezzinSearch}
                  onChange={(e) => {
                    setMuezzinSearch(e.target.value);
                    setPreviewError(null);
                  }}
                  placeholder="ابحث عن أي مؤذن أو مسجد في العالم (أكثر من 220 مؤذن)..."
                  dir="auto"
                  className="h-10 w-full rounded-xl border border-[#d6e2dc] bg-[#f7faf8] pl-8 pr-9 text-xs text-[#172621] placeholder:text-[#7c9088] focus:border-[#146c53] focus:bg-white focus:outline-none"
                />
                {muezzinSearch && (
                  <button
                    type="button"
                    onClick={() => {
                      setMuezzinSearch('');
                      setPreviewError(null);
                    }}
                    aria-label="مسح البحث"
                    className="absolute left-2 flex h-6 w-6 items-center justify-center rounded-lg text-[#6a7f77] hover:bg-[#e7efeb] hover:text-[#0d4f3c]"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                )}
              </div>

              {/* Quick filter chips */}
              <div className="mt-2 flex flex-wrap gap-1.5">
                {['المنشاوي', 'السديس', 'المعيقلي', 'الحصري', 'الحرم المكي', 'فجر'].map(
                  (chip) => {
                    const active = muezzinSearch.trim() === chip;
                    return (
                      <button
                        key={chip}
                        type="button"
                        onClick={() => {
                          setMuezzinSearch(active ? '' : chip);
                          setPreviewError(null);
                        }}
                        className={`rounded-lg px-2.5 py-1 text-[10.5px] font-semibold transition-colors ${
                          active
                            ? 'bg-[#146c53] text-white'
                            : 'bg-[#eef5f2] text-[#0d4f3c] hover:bg-[#d8ebe3]'
                        }`}
                      >
                        {chip}
                      </button>
                    );
                  }
                )}
              </div>
            </div>

            {previewError && (
              <div
                role="alert"
                className="mt-2.5 flex items-center gap-2 rounded-xl bg-[#fdeceb] px-3 py-2 text-[11px] font-medium text-[#8d241b]"
              >
                <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{previewError}</span>
              </div>
            )}

            {/* Result List: Featured 16 when empty, or Full 224+ Search Results when typing */}
            {isSearchingMuezzin ? (
              <div className="mt-2.5">
                <div className="mb-1.5 flex items-center justify-between text-[10.5px] text-[#5e736b]">
                  <span>
                    نتائج البحث في المكتبة العالمية ({filteredRepoItems.length})
                  </span>
                  <button
                    type="button"
                    onClick={() => setMuezzinSearch('')}
                    className="font-semibold text-[#146c53] hover:underline"
                  >
                    عرض القائمة المميزة
                  </button>
                </div>

                {loadingRepo && repoItems.length === 0 ? (
                  <div className="flex items-center justify-center gap-2 py-6 text-xs text-[#5e736b]">
                    <Loader2 className="h-4 w-4 animate-spin text-[#146c53]" aria-hidden="true" />
                    <span>جارٍ جلب مكتبة المؤذنين العالمية...</span>
                  </div>
                ) : filteredRepoItems.length === 0 ? (
                  <div className="rounded-xl bg-[#f4f8f6] px-3 py-5 text-center text-[11.5px] text-[#5e736b]">
                    <p className="font-semibold text-[#172621]">
                      {repoItems.length === 0
                        ? 'تعذر تحميل المكتبة العالمية حالياً. تحقق من اتصال الإنترنت.'
                        : `لا توجد نتائج مطابقة لـ «${muezzinSearch.trim()}»`}
                    </p>
                    {repoItems.length === 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          setLoadingRepo(true);
                          void fetchGlobalAdhanRepo(true)
                            .then((items) => setRepoItems(items))
                            .finally(() => setLoadingRepo(false));
                        }}
                        className="mt-2 rounded-lg bg-[#146c53] px-3 py-1.5 text-[11px] font-bold text-white"
                      >
                        إعادة المحاولة
                      </button>
                    )}
                  </div>
                ) : (
                  <ul className="max-h-72 divide-y divide-[#f0f4f2] overflow-y-auto pl-1">
                    {filteredRepoItems.map((item) => {
                      const selected = item.id === muezzinId;
                      const playing = previewingId === item.id;
                      const loading = streamLoadingId === item.id;
                      return (
                        <li
                          key={item.id}
                          className="flex items-center justify-between gap-2 py-2.5 first:pt-1 last:pb-0"
                        >
                          <button
                            type="button"
                            onClick={() =>
                              handleSelectVoiceItem(item.id, item.name, item.audioUrl)
                            }
                            className="flex min-w-0 flex-1 items-center gap-2.5 text-right"
                          >
                            <span
                              className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-colors ${
                                selected
                                  ? 'border-[#146c53] bg-[#146c53] text-white'
                                  : 'border-[#c8d5cf]'
                              }`}
                            >
                              {selected && <Check className="h-3 w-3" aria-hidden="true" />}
                            </span>
                            <div className="min-w-0 text-start">
                              <p
                                dir="auto"
                                className={`truncate text-xs ${
                                  selected
                                    ? 'font-bold text-[#0d4f3c]'
                                    : 'font-semibold text-[#172621]'
                                }`}
                              >
                                {item.name}
                              </p>
                              <p className="truncate text-[10px] text-[#6a7f77]">
                                تسجيل MP3 مباشر · المكتبة العالمية
                              </p>
                            </div>
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              handlePreviewAudio({
                                id: item.id,
                                audioUrl: item.audioUrl,
                                allowArchiveFallback: false,
                              })
                            }
                            aria-label={
                              playing ? 'إيقاف المعاينة' : `تجربة صوت ${item.name}`
                            }
                            className={`flex min-h-[32px] shrink-0 items-center gap-1 rounded-lg px-2.5 text-[11px] font-semibold transition-colors ${
                              playing
                                ? 'bg-[#c49a3a] text-white'
                                : 'bg-[#e9f3ef] text-[#0d4f3c] hover:bg-[#d6ebe2]'
                            }`}
                          >
                            {loading ? (
                              <>
                                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                                <span>تحميل</span>
                              </>
                            ) : playing ? (
                              <>
                                <Square className="h-3 w-3 fill-current" aria-hidden="true" />
                                <span>إيقاف</span>
                              </>
                            ) : (
                              <>
                                <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>تجربة</span>
                              </>
                            )}
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            ) : (
              <ul className="mt-2.5 divide-y divide-[#f0f4f2]">
                {featuredVoices.map((voice) => {
                  const selected = voice.id === muezzinId;
                  const playing = previewingId === voice.id;
                  const loading = streamLoadingId === voice.id;
                  return (
                    <li
                      key={voice.id}
                      className="flex items-center justify-between gap-2 py-2.5 first:pt-1 last:pb-0"
                    >
                      <button
                        type="button"
                        onClick={() =>
                          handleSelectVoiceItem(
                            voice.id,
                            voice.name,
                            voice.audioUrl
                          )
                        }
                        className="flex min-w-0 flex-1 items-center gap-2.5 text-right"
                      >
                        <span
                          className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-colors ${
                            selected
                              ? 'border-[#146c53] bg-[#146c53] text-white'
                              : 'border-[#c8d5cf]'
                          }`}
                        >
                          {selected && <Check className="h-3 w-3" aria-hidden="true" />}
                        </span>
                        <div className="min-w-0 text-start">
                          <p
                            className={`truncate text-xs ${
                              selected
                                ? 'font-bold text-[#0d4f3c]'
                                : 'font-semibold text-[#172621]'
                            }`}
                          >
                            {voice.name}
                          </p>
                          <p className="truncate text-[10.5px] text-[#6a7f77]">
                            {voice.location} · {voice.toneNote}
                          </p>
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          handlePreviewAudio({
                            id: voice.id,
                            audioUrl: voice.audioUrl,
                            searchKeyword: voice.searchKeyword,
                            allowArchiveFallback: true,
                          })
                        }
                        aria-label={
                          playing ? 'إيقاف المعاينة' : `تجربة صوت ${voice.name}`
                        }
                        className={`flex min-h-[32px] shrink-0 items-center gap-1 rounded-lg px-2.5 text-[11px] font-semibold transition-colors ${
                          playing
                            ? 'bg-[#c49a3a] text-white'
                            : 'bg-[#e9f3ef] text-[#0d4f3c] hover:bg-[#d6ebe2]'
                        }`}
                      >
                        {loading ? (
                          <>
                            <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                            <span>تحميل</span>
                          </>
                        ) : playing ? (
                          <>
                            <Square className="h-3 w-3 fill-current" aria-hidden="true" />
                            <span>إيقاف</span>
                          </>
                        ) : (
                          <>
                            <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>تجربة</span>
                          </>
                        )}
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          {/* 3. Location & Calculation Method */}
          <section className="rounded-2xl bg-white p-3.5 shadow-sm">
            <div className="flex items-center gap-2 text-xs font-bold text-[#0d4f3c]">
              <MapPin className="h-4 w-4 text-[#146c53]" aria-hidden="true" />
              <span>{t.locationSection}</span>
            </div>

            <div className="mt-2.5 flex items-center justify-between gap-2 rounded-xl bg-[#f3f8f6] px-3 py-2.5 text-xs">
              <span className="text-[#566b63]">{t.currentCityLabel}</span>
              <span className="font-bold text-[#0d4f3c]">
                {currentCity.name} · {currentCity.country}
              </span>
            </div>

            <button
              type="button"
              onClick={handleDetectLocation}
              disabled={locating}
              className="mt-2.5 flex h-10 w-full items-center justify-center gap-1.5 rounded-xl bg-[#146c53] text-xs font-semibold text-white transition-colors hover:bg-[#0f5a44] disabled:opacity-60"
            >
              <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{locating ? t.detectingLabel : t.detectLocationBtn}</span>
            </button>

            {locationHint && (
              <p className="mt-2 text-[11px] font-medium text-[#146c53]">
                {locationHint}
              </p>
            )}
            {aladhanCache && !locationHint && (
              <p className="mt-2 rounded-xl bg-[#eef6f2] px-2.5 py-1.5 text-[10.5px] font-semibold text-[#0d4f3c]">
                محفوظ محلياً بدون نت: {aladhanCache.cityLabel} (شهر {aladhanCache.month}/{aladhanCache.year})
              </p>
            )}

            <div className="mt-3">
              <label
                htmlFor="calc-method-select"
                className="mb-1.5 block text-[11px] font-semibold text-[#475e56]"
              >
                {t.calcMethodLabel}
              </label>
              <select
                id="calc-method-select"
                value={calcMethodId}
                onChange={(e) => onChangeCalcMethod(e.target.value)}
                className="h-10 w-full rounded-xl border border-[#d6e2dc] bg-[#f9fcfa] px-3 text-xs font-medium text-[#172621] focus:border-[#146c53] focus:outline-none"
              >
                {CALCULATION_METHODS.map((m) => (
                  <option key={m.id} value={m.id}>
                    {methodLabel(m)}
                  </option>
                ))}
              </select>
            </div>
          </section>

          {/* 4. Daylight Saving Time (DST) */}
          <section className="rounded-2xl bg-white p-3.5 shadow-sm">
            <div className="flex items-center gap-2 text-xs font-bold text-[#0d4f3c]">
              <Clock className="h-4 w-4 text-[#146c53]" aria-hidden="true" />
              <span>{t.dstSection}</span>
            </div>

            <div className="mt-2.5 grid grid-cols-3 gap-1 rounded-xl bg-[#edf3f0] p-1">
              {(
                [
                  { id: 'auto', label: t.dstAuto },
                  { id: 'summer', label: t.dstSummer },
                  { id: 'winter', label: t.dstWinter },
                ] as { id: DstMode; label: string }[]
              ).map((opt) => {
                const active = dstMode === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onChangeDstMode(opt.id)}
                    className={`min-h-[38px] rounded-lg px-1.5 text-[10.5px] font-semibold leading-tight transition-colors ${
                      active
                        ? 'bg-white text-[#0d4f3c] shadow-sm'
                        : 'text-[#566b63] hover:text-[#172621]'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>

            <p className="mt-2 text-[11px] text-[#6a7f77]">
              {systemDst ? t.dstSystemDetectedOn : t.dstSystemDetectedOff}
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
