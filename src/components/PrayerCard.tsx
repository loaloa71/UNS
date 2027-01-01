import { useEffect, useMemo, useState } from 'react';
import {
  ChevronDown,
  ChevronLeft,
  Compass,
  Loader2,
  LocateFixed,
  MapPin,
  Search,
} from 'lucide-react';
import { AppLanguage, CitySchedule, DstMode } from '../types';
import {
  formatTime12Arabic,
  getGregorianDateLabel,
  getHijriDateLabel,
  getNextPrayerInfo,
} from '../data/islamicData';
import {
  getCalcMethodLabel,
  getDstHourShift,
  shiftTime24,
  UI_STRINGS,
} from '../data/i18n';
import {
  AladhanOfflineCache,
  CitySearchResult,
  fetchAndCacheAladhanMonthlySchedule,
  getDeviceCoordinatesWithCapacitor,
  searchCitiesAndGovernorates,
} from '../utils/aladhanOffline';

interface PrayerCardProps {
  city: CitySchedule;
  cities: CitySchedule[];
  onSelectCity: (cityId: string) => void;
  language: AppLanguage;
  dstMode: DstMode;
  calcMethodId: string;
  onOpenQibla?: () => void;
  onAladhanSynced?: (cache: AladhanOfflineCache) => void;
  onNotify?: (msg: string) => void;
}

const PRAYER_BG_URL = '/src/assets/images/prayer_emerald_bg_1798642497341.jpg';

export function PrayerCard({
  city,
  cities,
  onSelectCity,
  language,
  dstMode,
  calcMethodId,
  onOpenQibla,
  onAladhanSynced,
  onNotify,
}: PrayerCardProps) {
  const [now, setNow] = useState<Date>(() => new Date());
  const [cityMenuOpen, setCityMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [remoteResults, setRemoteResults] = useState<CitySearchResult[]>([]);
  const [searchingRemote, setSearchingRemote] = useState(false);
  const [gpsLoading, setGpsLoading] = useState(false);
  const [selectingPlaceId, setSelectingPlaceId] = useState<string | null>(null);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  // Debounced search for any city/governorate worldwide
  useEffect(() => {
    if (!cityMenuOpen) return;
    const q = searchQuery.trim();
    if (q.length < 2) {
      setRemoteResults([]);
      setSearchingRemote(false);
      return;
    }

    let cancelled = false;
    setSearchingRemote(true);
    const timer = window.setTimeout(() => {
      void searchCitiesAndGovernorates(q)
        .then((res) => {
          if (!cancelled) setRemoteResults(res);
        })
        .catch(() => {
          if (!cancelled) setRemoteResults([]);
        })
        .finally(() => {
          if (!cancelled) setSearchingRemote(false);
        });
    }, 380);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [searchQuery, cityMenuOpen]);

  const filteredLocalCities = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return cities;
    return cities.filter(
      (c) =>
        c.name.toLowerCase().includes(q) || c.country.toLowerCase().includes(q)
    );
  }, [cities, searchQuery]);

  const handleDetectGps = async () => {
    setGpsLoading(true);
    try {
      const { latitude, longitude } = await getDeviceCoordinatesWithCapacitor();
      const cache = await fetchAndCacheAladhanMonthlySchedule({
        latitude,
        longitude,
        calcMethodId,
      });
      onAladhanSynced?.(cache);
      onNotify?.(
        `تم تحديث وحفظ مواقيت «${cache.cityLabel}» للعمل بدون إنترنت`
      );
      setCityMenuOpen(false);
      setSearchQuery('');
    } catch (err) {
      onNotify?.(
        err instanceof Error
          ? err.message
          : 'تعذر تحديد الموقع وحفظ المواقيت حالياً'
      );
    } finally {
      setGpsLoading(false);
    }
  };

  const handleSelectRemoteCity = async (place: CitySearchResult) => {
    setSelectingPlaceId(place.id);
    try {
      const cache = await fetchAndCacheAladhanMonthlySchedule({
        latitude: place.latitude,
        longitude: place.longitude,
        calcMethodId,
        cityLabel: place.name,
        countryLabel: place.country,
      });
      onAladhanSynced?.(cache);
      onNotify?.(
        `تم حفظ جدول مواقيت «${place.name}» محلياً للعمل بدون إنترنت`
      );
      setCityMenuOpen(false);
      setSearchQuery('');
      setRemoteResults([]);
    } catch {
      onNotify?.('تعذر جلب مواقيت هذه المدينة الآن، تأكد من الاتصال بالإنترنت');
    } finally {
      setSelectingPlaceId(null);
    }
  };

  const t = UI_STRINGS[language];
  const hourShift = getDstHourShift(dstMode, now);

  // Build shifted schedule based on DST mode
  const adjustedCity: CitySchedule = {
    ...city,
    prayers: city.prayers.map((p) => ({
      ...p,
      time24: shiftTime24(p.time24, hourShift),
    })),
  };

  const info = getNextPrayerInfo(adjustedCity, now);
  const nextPrayerKey = info.nextPrayerKey as keyof typeof t.prayers;
  const localizedNextLabel =
    language === 'ar'
      ? info.nextPrayerLabel
      : t.prayers[nextPrayerKey] ?? info.nextPrayerLabel;

  const hijri = getHijriDateLabel(now);
  const gregorian = getGregorianDateLabel(now);
  const methodLabel = getCalcMethodLabel(calcMethodId, language);

  return (
    <section
      aria-label={t.nextPrayer}
      className="relative overflow-visible rounded-3xl bg-[#0d4f3c] text-white shadow-[0_12px_32px_-12px_rgba(13,79,60,0.38)]"
    >
      {/* Clipped Background Layer */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-3xl">
        <img
          src={PRAYER_BG_URL}
          alt=""
          aria-hidden="true"
          referrerPolicy="no-referrer"
          className="absolute inset-0 h-full w-full object-cover opacity-50 mix-blend-luminosity"
          onError={(e) => {
            e.currentTarget.style.display = 'none';
          }}
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-bl from-[#0b4232]/92 via-[#0f5a44]/88 to-[#136c53]/84"
        />
        <svg
          aria-hidden="true"
          viewBox="0 0 180 180"
          className="absolute -top-12 -left-12 h-44 w-44 text-[#e4c678]/20"
          fill="none"
        >
          <circle cx="90" cy="90" r="76" stroke="currentColor" strokeWidth="1" />
          <circle
            cx="90"
            cy="90"
            r="56"
            stroke="currentColor"
            strokeWidth="0.75"
            strokeDasharray="4 4"
          />
        </svg>
      </div>

      <div className="relative z-10 p-5">
        {/* Top Row: Dates + City selector */}
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 text-xs text-white/80">
            <div className="font-medium text-[#f2dfaa]">{hijri}</div>
            <div className="mt-0.5 text-white/75">{gregorian}</div>
            <div className="mt-1 truncate text-[10.5px] text-white/65">
              {methodLabel} · {hourShift === 1 ? t.dstActiveNote : t.dstWinterNote}
            </div>
          </div>

          <div className="relative shrink-0">
            <button
              type="button"
              onClick={() => setCityMenuOpen((open) => !open)}
              className="flex min-h-[38px] items-center gap-1.5 rounded-xl bg-white/12 px-3 py-1.5 text-xs font-medium text-white backdrop-blur-sm transition-colors hover:bg-white/20 active:scale-[0.98]"
              aria-expanded={cityMenuOpen}
              aria-haspopup="listbox"
            >
              <MapPin
                className="h-3.5 w-3.5 text-[#e4c678]"
                aria-hidden="true"
              />
              <span className="max-w-[110px] truncate whitespace-nowrap">{city.name}</span>
              <ChevronDown
                className={`h-3.5 w-3.5 text-white/80 transition-transform duration-200 ${
                  cityMenuOpen ? 'rotate-180' : ''
                }`}
                aria-hidden="true"
              />
            </button>

            {cityMenuOpen && (
              <>
                <div
                  className="fixed inset-0 z-20"
                  onClick={() => setCityMenuOpen(false)}
                  aria-hidden="true"
                />
                <div
                  role="listbox"
                  aria-label={t.currentCityLabel}
                  className={`absolute top-11 z-30 w-64 overflow-hidden rounded-2xl bg-white p-2 text-[#172621] shadow-[0_18px_38px_-10px_rgba(13,79,60,0.34)] ring-1 ring-[#e2ebe7] ${
                    t.dir === 'ltr' ? 'right-0' : 'left-0'
                  }`}
                >
                  {/* Auto GPS Detection Button */}
                  <button
                    type="button"
                    disabled={gpsLoading}
                    onClick={() => void handleDetectGps()}
                    className="mb-2 flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#0d4f3c] px-3 py-2.5 text-xs font-bold text-white shadow-sm transition-colors hover:bg-[#146c53] disabled:opacity-65"
                  >
                    {gpsLoading ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                    ) : (
                      <LocateFixed className="h-3.5 w-3.5 text-[#f3dc9a]" aria-hidden="true" />
                    )}
                    <span>
                      {gpsLoading ? 'جاري تحديد موقعك...' : 'تحديد موقعي تلقائياً (GPS)'}
                    </span>
                  </button>

                  {/* Search any City / Governorate */}
                  <div className="relative mb-1.5">
                    <Search
                      className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#6a7f77]"
                      aria-hidden="true"
                    />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="ابحث عن أي مدينة أو محافظة..."
                      className="w-full rounded-xl border border-[#e2ebe7] bg-[#f5f8f6] py-2 pr-8 pl-2.5 text-xs text-[#172621] placeholder:text-[#788c84] outline-none focus:border-[#146c53]"
                    />
                  </div>

                  <div className="mobile-scroll max-h-56 space-y-0.5 overflow-y-auto pt-0.5">
                    {/* Local Built-in Cities */}
                    {filteredLocalCities.map((item) => {
                      const active = item.id === city.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => {
                            onSelectCity(item.id);
                            setCityMenuOpen(false);
                            setSearchQuery('');
                          }}
                          className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-start text-xs transition-colors ${
                            active
                              ? 'bg-[#e9f3ef] font-bold text-[#0d4f3c]'
                              : 'font-medium hover:bg-[#f3f8f6]'
                          }`}
                        >
                          <span>{item.name}</span>
                          <span className="text-[10px] text-[#788c84]">
                            {active ? 'نشطة' : item.country}
                          </span>
                        </button>
                      );
                    })}

                    {/* Remote Searched Cities / Governorates */}
                    {searchingRemote && (
                      <div className="flex items-center justify-center gap-1.5 py-2 text-[11px] text-[#566b63]">
                        <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
                        <span>جاري البحث عن المدن...</span>
                      </div>
                    )}

                    {remoteResults.length > 0 && (
                      <div className="mt-1 border-t border-[#eef3f0] pt-1">
                        <p className="px-2 pb-1 text-[10px] font-bold text-[#6a7f77]">
                          نتائج البحث (يُحفظ محلياً بدون نت)
                        </p>
                        {remoteResults.map((place) => {
                          const busy = selectingPlaceId === place.id;
                          return (
                            <button
                              key={place.id}
                              type="button"
                              disabled={Boolean(selectingPlaceId)}
                              onClick={() => void handleSelectRemoteCity(place)}
                              className="flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-start text-xs transition-colors hover:bg-[#eef6f2] disabled:opacity-60"
                            >
                              <div className="min-w-0">
                                <p className="truncate font-semibold text-[#172621]">
                                  {place.name}
                                </p>
                                {place.country && (
                                  <p className="truncate text-[10px] text-[#6a7f77]">
                                    {place.country}
                                  </p>
                                )}
                              </div>
                              {busy ? (
                                <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin text-[#146c53]" />
                              ) : (
                                <MapPin className="h-3.5 w-3.5 shrink-0 text-[#c49a3a]" />
                              )}
                            </button>
                          );
                        })}
                      </div>
                    )}

                    {!searchingRemote &&
                      searchQuery.trim().length >= 2 &&
                      filteredLocalCities.length === 0 &&
                      remoteResults.length === 0 && (
                        <p className="py-3 text-center text-[11px] text-[#6a7f77]">
                          لم يتم العثور على مدينة مطابقة
                        </p>
                      )}
                  </div>
                </div>
              </>
            )}
          </div>
        </div>

        {/* Center focal block: Next Prayer & Live Countdown */}
        <div className="mt-4 flex items-end justify-between gap-4">
          <div>
            <p className="text-xs text-white/75">{t.nextPrayer}</p>
            <h2 className="mt-1 font-quran text-3xl font-bold leading-tight text-white">
              {localizedNextLabel}
            </h2>
            <p className="mt-1 text-xs text-[#f2dfaa] tabular-nums">
              {t.prayerTimeAt} {info.nextTimeFormatted}
            </p>
          </div>

          <div className={t.dir === 'ltr' ? 'text-right' : 'text-left'}>
            <p className="text-xs text-white/75">{t.remaining}</p>
            <p
              dir="ltr"
              className="mt-1 text-2xl font-bold tracking-wider text-white tabular-nums sm:text-[26px]"
              aria-live="off"
            >
              {info.remainingText}
            </p>
          </div>
        </div>

        {/* Five Daily Prayers Strip */}
        <div className="mt-5 border-t border-white/15 pt-4">
          <div className="grid grid-cols-5 gap-1.5 text-center">
            {adjustedCity.prayers.map((prayer) => {
              const isNext = prayer.key === info.nextPrayerKey;
              const formatted = formatTime12Arabic(prayer.time24);
              const isMorning = formatted.endsWith('ص');
              return (
                <div
                  key={prayer.key}
                  className={`flex flex-col items-center rounded-xl py-2 transition-colors ${
                    isNext
                      ? 'bg-[#e4c678]/20 text-[#fff6dc] ring-1 ring-[#e4c678]/45'
                      : 'text-white/80'
                  }`}
                >
                  <span
                    className={`text-xs ${
                      isNext
                        ? 'font-semibold text-[#f5e3b0]'
                        : 'font-normal text-white/80'
                    }`}
                  >
                    {t.prayers[prayer.key]}
                  </span>
                  <span
                    className={`mt-1 text-[11px] tabular-nums ${
                      isNext ? 'font-semibold text-white' : 'text-white/70'
                    }`}
                  >
                    {formatted.replace(' ص', '').replace(' م', '')}
                  </span>
                  <span className="text-[10px] text-white/55">
                    {language === 'en' || language === 'fr'
                      ? isMorning
                        ? 'AM'
                        : 'PM'
                      : isMorning
                        ? 'ص'
                        : 'م'}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Qibla Compass Shortcut */}
        {onOpenQibla && (
          <button
            type="button"
            onClick={onOpenQibla}
            className="mt-3.5 flex h-10 w-full items-center justify-between rounded-xl bg-white/10 px-3 text-xs font-semibold text-[#f5e7bf] backdrop-blur-sm transition-colors hover:bg-white/18 active:scale-[0.99]"
          >
            <span className="flex items-center gap-1.5">
              <Compass className="h-4 w-4 text-[#f3dc9a]" aria-hidden="true" />
              <span>القبلة · تحديد اتجاه الكعبة المشرفة</span>
            </span>
            <ChevronLeft className="h-4 w-4 opacity-80" aria-hidden="true" />
          </button>
        )}
      </div>
    </section>
  );
}
