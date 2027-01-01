import { CitySchedule } from '../types';

export interface AladhanOfflineCache {
  latitude: number;
  longitude: number;
  cityLabel: string;
  countryLabel: string;
  methodId: string;
  aladhanMethodCode: number;
  year: number;
  month: number; // 1..12
  fetchedAt: string;
  /** Keyed by day of month "1".."31" */
  days: Record<
    string,
    {
      fajr: string;
      dhuhr: string;
      asr: string;
      maghrib: string;
      isha: string;
    }
  >;
}

const STORAGE_KEY = 'uns_aladhan_offline_cache_v1';

/** Maps app calculation method IDs to Aladhan API numeric method codes. */
export function getAladhanMethodCode(calcMethodId: string): number {
  switch (calcMethodId) {
    case 'umm_al_qura':
      return 4; // Umm al-Qura University, Makkah
    case 'mwl':
      return 3; // Muslim World League
    case 'dubai':
      return 16; // Dubai
    case 'isna':
      return 2; // ISNA
    case 'jordan':
      return 23; // Ministry of Awqaf, Jordan
    case 'egypt':
    default:
      return 5; // Egyptian General Authority of Survey
  }
}

function cleanTime24(raw: string): string {
  const match = raw.match(/(\d{1,2}):(\d{2})/);
  if (!match) return '05:00';
  return `${match[1].padStart(2, '0')}:${match[2]}`;
}

export function loadAladhanOfflineCache(): AladhanOfflineCache | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as AladhanOfflineCache;
    if (!parsed || !parsed.days || typeof parsed.latitude !== 'number') {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function saveAladhanOfflineCache(cache: AladhanOfflineCache): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(cache));
  } catch {
    // Ignore storage quota errors
  }
}

export function clearAladhanOfflineCache(): void {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}

/**
 * Fetches an entire month of prayer times from https://api.aladhan.com
 * for the given GPS coordinates and caches it locally for offline use.
 */
export async function fetchAndCacheAladhanMonthlySchedule(options: {
  latitude: number;
  longitude: number;
  calcMethodId: string;
  cityLabel?: string;
  countryLabel?: string;
  date?: Date;
}): Promise<AladhanOfflineCache> {
  const now = options.date ?? new Date();
  const year = now.getFullYear();
  const month = now.getMonth() + 1;
  const methodCode = getAladhanMethodCode(options.calcMethodId);

  const url = `https://api.aladhan.com/v1/calendar/${year}/${month}?latitude=${encodeURIComponent(
    options.latitude.toFixed(4)
  )}&longitude=${encodeURIComponent(
    options.longitude.toFixed(4)
  )}&method=${methodCode}`;

  const res = await fetch(url, { signal: AbortSignal.timeout(10_000) });
  if (!res.ok) {
    throw new Error(`Aladhan API failed with status ${res.status}`);
  }
  const payload = (await res.json()) as {
    code: number;
    data: Array<{
      timings: {
        Fajr: string;
        Dhuhr: string;
        Asr: string;
        Maghrib: string;
        Isha: string;
      };
      date: {
        gregorian: { day: string };
      };
    }>;
  };

  if (!payload || !Array.isArray(payload.data) || payload.data.length === 0) {
    throw new Error('Aladhan returned empty monthly schedule');
  }

  const days: AladhanOfflineCache['days'] = {};
  for (const entry of payload.data) {
    const dayKey = String(Number(entry.date.gregorian.day));
    days[dayKey] = {
      fajr: cleanTime24(entry.timings.Fajr),
      dhuhr: cleanTime24(entry.timings.Dhuhr),
      asr: cleanTime24(entry.timings.Asr),
      maghrib: cleanTime24(entry.timings.Maghrib),
      isha: cleanTime24(entry.timings.Isha),
    };
  }

  // Optional best-effort reverse geocode for a friendly Arabic city name
  let resolvedCity = options.cityLabel ?? 'موقعك الحالي (GPS)';
  let resolvedCountry = options.countryLabel ?? 'تحديث تلقائي';
  if (!options.cityLabel) {
    try {
      const geoRes = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=jsonv2&accept-language=ar&lat=${options.latitude}&lon=${options.longitude}`,
        { signal: AbortSignal.timeout(5_000) }
      );
      if (geoRes.ok) {
        const geo = (await geoRes.json()) as {
          address?: {
            city?: string;
            town?: string;
            village?: string;
            state?: string;
            country?: string;
          };
        };
        const name =
          geo.address?.city ??
          geo.address?.town ??
          geo.address?.village ??
          geo.address?.state;
        if (name) resolvedCity = name;
        if (geo.address?.country) resolvedCountry = geo.address.country;
      }
    } catch {
      // Keep clean fallback label if geocoder is unavailable offline
    }
  }

  const cache: AladhanOfflineCache = {
    latitude: options.latitude,
    longitude: options.longitude,
    cityLabel: resolvedCity,
    countryLabel: resolvedCountry,
    methodId: options.calcMethodId,
    aladhanMethodCode: methodCode,
    year,
    month,
    fetchedAt: now.toISOString(),
    days,
  };

  saveAladhanOfflineCache(cache);
  return cache;
}

/**
 * Returns today's prayer schedule from the cached Aladhan monthly dataset
 * so the app and alerts continue working completely offline.
 */
export function buildCityScheduleFromAladhanCache(
  cache: AladhanOfflineCache,
  baseCity: CitySchedule,
  date: Date = new Date()
): CitySchedule | null {
  if (cache.year !== date.getFullYear() || cache.month !== date.getMonth() + 1) {
    return null;
  }
  const dayKey = String(date.getDate());
  const dayTimings = cache.days[dayKey];
  if (!dayTimings) return null;

  return {
    ...baseCity,
    id: baseCity.id,
    name: cache.cityLabel || baseCity.name,
    country: cache.countryLabel || baseCity.country,
    prayers: [
      { key: 'fajr', label: 'الفجر', time24: dayTimings.fajr },
      { key: 'dhuhr', label: 'الظهر', time24: dayTimings.dhuhr },
      { key: 'asr', label: 'العصر', time24: dayTimings.asr },
      { key: 'maghrib', label: 'المغرب', time24: dayTimings.maghrib },
      { key: 'isha', label: 'العشاء', time24: dayTimings.isha },
    ],
  };
}

export interface CitySearchResult {
  id: string;
  name: string;
  country: string;
  displayName: string;
  latitude: number;
  longitude: number;
}

/**
 * Obtains current GPS coordinates via @capacitor/geolocation on native Android/iOS,
 * falling back smoothly to the browser Geolocation API on web preview.
 */
export async function getDeviceCoordinatesWithCapacitor(): Promise<{
  latitude: number;
  longitude: number;
}> {
  try {
    const { Geolocation } = await import('@capacitor/geolocation');
    const perm = await Geolocation.requestPermissions().catch(() => null);
    if (perm && perm.location === 'denied') {
      throw new Error('تم رفض صلاحية الوصول للموقع (GPS)');
    }
    const pos = await Geolocation.getCurrentPosition({
      enableHighAccuracy: true,
      timeout: 12_000,
      maximumAge: 60_000,
    });
    return {
      latitude: pos.coords.latitude,
      longitude: pos.coords.longitude,
    };
  } catch {
    if (!navigator.geolocation) {
      throw new Error('المتصفح أو الجهاز لا يدعم تحديد الموقع تلقائياً');
    }
    return await new Promise<{ latitude: number; longitude: number }>(
      (resolve, reject) => {
        navigator.geolocation.getCurrentPosition(
          (pos) =>
            resolve({
              latitude: pos.coords.latitude,
              longitude: pos.coords.longitude,
            }),
          () => reject(new Error('تعذر تحديد موقعك، تأكد من تفعيل GPS ومنح الإذن')),
          { enableHighAccuracy: true, timeout: 12_000, maximumAge: 60_000 }
        );
      }
    );
  }
}

/**
 * Searches any city or governorate (Arabic or English) via OpenStreetMap Nominatim
 * and returns coordinates suitable for fetching and caching Aladhan schedules offline.
 */
export async function searchCitiesAndGovernorates(
  query: string
): Promise<CitySearchResult[]> {
  const clean = query.trim();
  if (clean.length < 2) return [];

  const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&accept-language=ar&addressdetails=1&limit=6&q=${encodeURIComponent(
    clean
  )}`;
  const res = await fetch(url, { signal: AbortSignal.timeout(8_000) });
  if (!res.ok) return [];

  const items = (await res.json()) as Array<{
    place_id: number;
    lat: string;
    lon: string;
    name?: string;
    display_name: string;
    address?: {
      city?: string;
      town?: string;
      village?: string;
      state?: string;
      county?: string;
      country?: string;
    };
  }>;

  return items.map((it) => {
    const cityName =
      it.address?.city ??
      it.address?.town ??
      it.address?.village ??
      it.address?.state ??
      it.address?.county ??
      it.name ??
      it.display_name.split(',')[0];
    const country = it.address?.country ?? '';
    return {
      id: `nom-${it.place_id}`,
      name: cityName.trim(),
      country: country.trim(),
      displayName: country ? `${cityName.trim()}، ${country.trim()}` : cityName.trim(),
      latitude: Number(it.lat),
      longitude: Number(it.lon),
    };
  });
}

