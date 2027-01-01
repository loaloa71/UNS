import {
  CalculationMethod,
  CalculationParameters,
  Coordinates,
  Madhab,
  PrayerTimes,
} from 'adhan';
import { CITY_COORDS } from '../data/i18n';
import { CitySchedule, PrayerTimeItem } from '../types';

export interface ScheduledPrayerEvent {
  id: number;
  prayerKey: PrayerTimeItem['key'];
  prayerName: string;
  adhanDate: Date;
  triggerDate: Date;
  delayMinutes: 0 | 10;
}

const PRAYER_LABELS_AR: Record<PrayerTimeItem['key'], string> = {
  fajr: 'صلاة الفجر',
  dhuhr: 'صلاة الظهر',
  asr: 'صلاة العصر',
  maghrib: 'صلاة المغرب',
  isha: 'صلاة العشاء',
};

function getAdhanParameters(calcMethodId: string): CalculationParameters {
  let params: CalculationParameters;
  switch (calcMethodId) {
    case 'umm_al_qura':
      params = CalculationMethod.UmmAlQura();
      break;
    case 'mwl':
      params = CalculationMethod.MuslimWorldLeague();
      break;
    case 'dubai':
      params = CalculationMethod.Dubai();
      break;
    case 'isna':
      params = CalculationMethod.NorthAmerica();
      break;
    case 'jordan':
      params = CalculationMethod.MoonsightingCommittee();
      params.fajrAngle = 18;
      params.ishaAngle = 18;
      break;
    case 'egypt':
    default:
      params = CalculationMethod.Egyptian();
      break;
  }
  params.madhab = Madhab.Shafi;
  return params;
}

function formatHHMM(date: Date): string {
  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

export function resolveCoordinates(
  cityId: string,
  customCoords?: { lat: number; lng: number } | null
): { lat: number; lng: number } {
  if (customCoords) return customCoords;
  return CITY_COORDS[cityId] ?? CITY_COORDS.riyadh;
}

/**
 * Calculates astronomically accurate prayer times for a given city/coordinates
 * and calculation method using the `adhan` library.
 */
export function calculateAccurateCitySchedule(
  baseCity: CitySchedule,
  calcMethodId: string,
  date: Date = new Date(),
  customCoords?: { lat: number; lng: number } | null
): CitySchedule {
  const coords = resolveCoordinates(baseCity.id, customCoords);
  const adhanCoords = new Coordinates(coords.lat, coords.lng);
  const params = getAdhanParameters(calcMethodId);
  const times = new PrayerTimes(adhanCoords, date, params);

  return {
    ...baseCity,
    prayers: [
      { key: 'fajr', label: 'الفجر', time24: formatHHMM(times.fajr) },
      { key: 'dhuhr', label: 'الظهر', time24: formatHHMM(times.dhuhr) },
      { key: 'asr', label: 'العصر', time24: formatHHMM(times.asr) },
      { key: 'maghrib', label: 'المغرب', time24: formatHHMM(times.maghrib) },
      { key: 'isha', label: 'العشاء', time24: formatHHMM(times.isha) },
    ],
  };
}

/**
 * Generates upcoming prayer trigger events for today and tomorrow,
 * shifted by `delayMinutes` (0 = at Adhan time, 10 = 10 minutes after Adhan).
 */
export function getUpcomingPrayerTriggers(
  cityId: string,
  calcMethodId: string,
  delayMinutes: 0 | 10,
  now: Date = new Date(),
  customCoords?: { lat: number; lng: number } | null
): ScheduledPrayerEvent[] {
  const coords = resolveCoordinates(cityId, customCoords);
  const adhanCoords = new Coordinates(coords.lat, coords.lng);
  const params = getAdhanParameters(calcMethodId);

  const events: ScheduledPrayerEvent[] = [];
  const prayerKeys: PrayerTimeItem['key'][] = [
    'fajr',
    'dhuhr',
    'asr',
    'maghrib',
    'isha',
  ];

  // Schedule today and tomorrow so alarms never miss midnight crossover
  for (let dayOffset = 0; dayOffset <= 1; dayOffset++) {
    const targetDay = new Date(now);
    targetDay.setDate(now.getDate() + dayOffset);
    const times = new PrayerTimes(adhanCoords, targetDay, params);

    const dayMap: Record<PrayerTimeItem['key'], Date> = {
      fajr: times.fajr,
      dhuhr: times.dhuhr,
      asr: times.asr,
      maghrib: times.maghrib,
      isha: times.isha,
    };

    prayerKeys.forEach((key, idx) => {
      const adhanDate = dayMap[key];
      const triggerDate = new Date(adhanDate.getTime() + delayMinutes * 60_000);
      if (triggerDate.getTime() > now.getTime()) {
        events.push({
          id: 1000 + dayOffset * 10 + idx + 1,
          prayerKey: key,
          prayerName: PRAYER_LABELS_AR[key],
          adhanDate,
          triggerDate,
          delayMinutes,
        });
      }
    });
  }

  return events.sort((a, b) => a.triggerDate.getTime() - b.triggerDate.getTime());
}
