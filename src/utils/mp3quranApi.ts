import { ReciterItem, RiwayaOption } from '../types';

const MP3QURAN_RECITERS_URL =
  'https://www.mp3quran.net/api/v3/reciters?language=ar';
const CACHE_KEY = 'sakina_mp3quran_reciters_cache_v1';
const CACHE_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours

interface Mp3QuranMoshaf {
  id: number;
  name: string;
  server: string;
  surah_total: number;
  moshaf_type: number;
  surah_list: string;
}

interface Mp3QuranReciterRaw {
  id: number;
  name: string;
  letter: string;
  moshaf: Mp3QuranMoshaf[];
}

interface Mp3QuranResponse {
  reciters?: Mp3QuranReciterRaw[];
}

/**
 * Normalizes Arabic text for flexible instant search
 * (strips diacritics, unifies alef forms, taa marbuta, and alef maqsura).
 */
export function normalizeArabic(input: string): string {
  return input
    .toLowerCase()
    .replace(/[\u064B-\u065F\u0670]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/\s+/g, ' ')
    .trim();
}

function classifyRiwaya(moshafName: string): {
  riwayaId: string;
  riwayaLabel: string;
  recitationType: 'murattal' | 'mujawwad';
} {
  const n = normalizeArabic(moshafName);
  const isMujawwad = n.includes('مجود') || n.includes('تجويد');
  const recitationType: 'murattal' | 'mujawwad' = isMujawwad
    ? 'mujawwad'
    : 'murattal';

  if (n.includes('ورش')) return { riwayaId: 'warsh', riwayaLabel: 'ورش عن نافع', recitationType };
  if (n.includes('قالون')) return { riwayaId: 'qalun', riwayaLabel: 'قالون عن نافع', recitationType };
  if (n.includes('الدوري عن ابي عمرو') || n.includes('الدوري'))
    return { riwayaId: 'duri_abu_amr', riwayaLabel: 'الدوري عن أبي عمرو', recitationType };
  if (n.includes('السوسي')) return { riwayaId: 'susi', riwayaLabel: 'السوسي عن أبي عمرو', recitationType };
  if (n.includes('شعبه')) return { riwayaId: 'shubah', riwayaLabel: 'شعبة عن عاصم', recitationType };
  if (n.includes('البزي')) return { riwayaId: 'bazzi', riwayaLabel: 'البزي عن ابن كثير', recitationType };
  if (n.includes('قنبل')) return { riwayaId: 'qunbul', riwayaLabel: 'قنبل عن ابن كثير', recitationType };
  if (n.includes('هشام')) return { riwayaId: 'hisham', riwayaLabel: 'هشام عن ابن عامر', recitationType };
  if (n.includes('ذكوان')) return { riwayaId: 'ibn_dhakwan', riwayaLabel: 'ابن ذكوان عن ابن عامر', recitationType };
  if (n.includes('خلف عن حمزه')) return { riwayaId: 'khalaf_hamza', riwayaLabel: 'خلف عن حمزة', recitationType };
  if (n.includes('خلاد')) return { riwayaId: 'khallad', riwayaLabel: 'خلاد عن حمزة', recitationType };
  if (n.includes('الكسائي') || n.includes('الحارث'))
    return { riwayaId: 'abu_harith', riwayaLabel: 'الكسائي', recitationType };
  if (n.includes('ابي جعفر') || n.includes('وردان') || n.includes('جماز'))
    return { riwayaId: 'ibn_wardan', riwayaLabel: 'أبو جعفر', recitationType };
  if (n.includes('يعقوب') || n.includes('رويس') || n.includes('روح'))
    return { riwayaId: 'ruways', riwayaLabel: 'يعقوب الحضرمي', recitationType };
  if (n.includes('خلف العاشر') || n.includes('اسحاق') || n.includes('ادريس'))
    return { riwayaId: 'ishaq_khalaf', riwayaLabel: 'خلف العاشر', recitationType };

  return {
    riwayaId: 'hafs',
    riwayaLabel: 'حفص عن عاصم',
    recitationType,
  };
}

function parseApiReciters(data: Mp3QuranResponse): ReciterItem[] {
  const rawList = data.reciters ?? [];
  const results: ReciterItem[] = [];

  for (const r of rawList) {
    const moshafs = Array.isArray(r.moshaf) ? r.moshaf : [];
    for (const m of moshafs) {
      if (!m.server || !m.surah_list) continue;
      const { riwayaId, riwayaLabel, recitationType } = classifyRiwaya(m.name || '');
      const cleanName = r.name.trim();
      const initials = (r.letter || cleanName.charAt(0) || 'ق').trim();
      const availableSurahNumbers = m.surah_list
        .split(',')
        .map((s) => Number(s.trim()))
        .filter((num) => Number.isFinite(num) && num >= 1 && num <= 114);

      if (availableSurahNumbers.length === 0) continue;

      const serverUrl = m.server.replace(/^http:\/\//i, 'https://');

      results.push({
        id: `mp3q-${r.id}-${m.id}`,
        name: cleanName,
        style: m.name || (recitationType === 'mujawwad' ? 'المصحف المجود' : 'المصحف المرتل'),
        origin: `${availableSurahNumbers.length} سورة · MP3Quran`,
        initials,
        audioSlug: '',
        riwayaId,
        riwayaLabel,
        recitationType,
        serverUrl,
        availableSurahNumbers,
        surahsTotal: availableSurahNumbers.length,
        isFromApi: true,
      });
    }
  }

  return results;
}

/**
 * Merges pinned curated reciters (including Sheikh Salman bin Obeid Al-Mutairi)
 * with live MP3Quran API reciters while deduplicating identical name+riwaya+style entries.
 */
export function mergeReciters(
  pinned: ReciterItem[],
  apiList: ReciterItem[]
): ReciterItem[] {
  const seen = new Set<string>();
  const merged: ReciterItem[] = [];

  // Put pinned list first (so Salman bin Obeid Al-Mutairi & major Imams appear immediately)
  for (const rec of pinned) {
    const key = `${normalizeArabic(rec.name)}|${rec.riwayaId}|${rec.recitationType}`;
    if (!seen.has(key)) {
      seen.add(key);
      merged.push(rec);
    }
  }

  for (const rec of apiList) {
    const key = `${normalizeArabic(rec.name)}|${rec.riwayaId}|${rec.recitationType}`;
    if (seen.has(key)) {
      // Upgrade pinned item with real MP3Quran server URL if it didn't have one
      const existing = merged.find(
        (m) =>
          `${normalizeArabic(m.name)}|${m.riwayaId}|${m.recitationType}` === key
      );
      if (existing && !existing.serverUrl && rec.serverUrl) {
        existing.serverUrl = rec.serverUrl;
        existing.availableSurahNumbers = rec.availableSurahNumbers;
        existing.surahsTotal = rec.surahsTotal;
      }
      continue;
    }
    seen.add(key);
    merged.push(rec);
  }

  return merged;
}

export async function fetchMp3QuranReciters(
  forceRefresh = false
): Promise<{ reciters: ReciterItem[]; fromCache: boolean }> {
  // Check localStorage cache first
  if (!forceRefresh) {
    try {
      const cachedRaw = window.localStorage.getItem(CACHE_KEY);
      if (cachedRaw) {
        const cached = JSON.parse(cachedRaw) as {
          timestamp: number;
          reciters: ReciterItem[];
        };
        if (
          Array.isArray(cached.reciters) &&
          cached.reciters.length > 20 &&
          Date.now() - cached.timestamp < CACHE_TTL_MS
        ) {
          return { reciters: cached.reciters, fromCache: true };
        }
      }
    } catch {
      // Ignore cache read error
    }
  }

  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), 9000);

  try {
    const response = await fetch(MP3QURAN_RECITERS_URL, {
      signal: controller.signal,
    });
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    const data = (await response.json()) as Mp3QuranResponse;
    const parsed = parseApiReciters(data);
    if (parsed.length === 0) {
      throw new Error('Empty reciters response');
    }

    try {
      window.localStorage.setItem(
        CACHE_KEY,
        JSON.stringify({ timestamp: Date.now(), reciters: parsed })
      );
    } catch {
      // Storage may be full for very large catalogs; safely ignore
    }

    return { reciters: parsed, fromCache: false };
  } finally {
    window.clearTimeout(timeout);
  }
}

export function buildDynamicRiwayat(
  baseRiwayat: RiwayaOption[],
  reciters: ReciterItem[]
): RiwayaOption[] {
  const counts = new Map<string, number>();
  for (const r of reciters) {
    counts.set(r.riwayaId, (counts.get(r.riwayaId) ?? 0) + 1);
  }

  const allItem = baseRiwayat.find((r) => r.id === 'all');
  const others = baseRiwayat
    .filter((r) => r.id !== 'all')
    .sort((a, b) => (counts.get(b.id) ?? 0) - (counts.get(a.id) ?? 0));

  return allItem ? [allItem, ...others] : others;
}
