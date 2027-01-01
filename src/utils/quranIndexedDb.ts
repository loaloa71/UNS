export interface OfflineVerseRecord {
  numberInSurah: number;
  text: string;
  tafsir: string;
  page?: number;
  juz?: number;
}

export interface OfflineSurahRecord {
  number: number; // 1..114
  name: string;
  englishName: string;
  revelationType: 'Meccan' | 'Medinan' | string;
  numberOfAyahs: number;
  verses: OfflineVerseRecord[];
  cachedAt: string;
}

export interface QuranSearchHit {
  surahNumber: number;
  surahName: string;
  ayahNumber: number;
  text: string;
  tafsir: string;
  page?: number;
}

const DB_NAME = 'uns_quran_offline_db';
const DB_VERSION = 1;
const STORE_SURAHS = 'surahs';

let dbPromise: Promise<IDBDatabase> | null = null;

function openQuranDb(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    const req = window.indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_SURAHS)) {
        db.createObjectStore(STORE_SURAHS, { keyPath: 'number' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('IndexedDB open failed'));
  });
  return dbPromise;
}

/** Strips Arabic diacritics and normalizes Alef/Ya/Ta-Marbuta for fast offline search. */
export function normalizeArabicForSearch(input: string): string {
  return input
    .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED]/g, '') // remove tashkeel & quranic marks
    .replace(/ـ/g, '') // tatweel
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

export async function saveSurahToIndexedDb(
  surah: OfflineSurahRecord
): Promise<void> {
  const db = await openQuranDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_SURAHS, 'readwrite');
    tx.objectStore(STORE_SURAHS).put(surah);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function getSurahFromIndexedDb(
  surahNumber: number
): Promise<OfflineSurahRecord | null> {
  try {
    const db = await openQuranDb();
    return await new Promise<OfflineSurahRecord | null>((resolve, reject) => {
      const tx = db.transaction(STORE_SURAHS, 'readonly');
      const req = tx.objectStore(STORE_SURAHS).get(surahNumber);
      req.onsuccess = () => resolve((req.result as OfflineSurahRecord) ?? null);
      req.onerror = () => reject(req.error);
    });
  } catch {
    return null;
  }
}

export async function getAllCachedSurahs(): Promise<OfflineSurahRecord[]> {
  try {
    const db = await openQuranDb();
    return await new Promise<OfflineSurahRecord[]>((resolve, reject) => {
      const tx = db.transaction(STORE_SURAHS, 'readonly');
      const req = tx.objectStore(STORE_SURAHS).getAll();
      req.onsuccess = () => {
        const list = (req.result as OfflineSurahRecord[]) ?? [];
        list.sort((a, b) => a.number - b.number);
        resolve(list);
      };
      req.onerror = () => reject(req.error);
    });
  } catch {
    return [];
  }
}

export async function getCachedSurahCount(): Promise<number> {
  try {
    const db = await openQuranDb();
    return await new Promise<number>((resolve) => {
      const tx = db.transaction(STORE_SURAHS, 'readonly');
      const req = tx.objectStore(STORE_SURAHS).count();
      req.onsuccess = () => resolve(req.result || 0);
      req.onerror = () => resolve(0);
    });
  } catch {
    return 0;
  }
}

interface AlQuranCloudSurahPayload {
  number: number;
  name: string;
  englishName: string;
  revelationType: string;
  ayahs: Array<{
    numberInSurah: number;
    text: string;
    page?: number;
    juz?: number;
  }>;
}

/**
 * Fetches a single Surah (text + Tafsir Al-Muyassar) from api.alquran.cloud
 * and caches it permanently inside IndexedDB.
 */
export async function fetchAndCacheSingleSurah(
  surahNumber: number
): Promise<OfflineSurahRecord> {
  const cached = await getSurahFromIndexedDb(surahNumber);
  if (cached && cached.verses.length > 0) return cached;

  const url = `https://api.alquran.cloud/v1/surah/${surahNumber}/editions/quran-uthmani,ar.muyassar`;
  const res = await fetch(url, { signal: AbortSignal.timeout(15_000) });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status}`);
  }
  const json = (await res.json()) as {
    data: [AlQuranCloudSurahPayload, AlQuranCloudSurahPayload];
  };
  const [textSurah, tafsirSurah] = json.data;
  const record: OfflineSurahRecord = {
    number: textSurah.number,
    name: textSurah.name,
    englishName: textSurah.englishName,
    revelationType: textSurah.revelationType,
    numberOfAyahs: textSurah.ayahs.length,
    verses: textSurah.ayahs.map((ayah, idx) => ({
      numberInSurah: ayah.numberInSurah,
      text: ayah.text,
      tafsir: tafsirSurah?.ayahs[idx]?.text ?? 'التفسير غير متوفر حالياً.',
      page: ayah.page,
      juz: ayah.juz,
    })),
    cachedAt: new Date().toISOString(),
  };

  await saveSurahToIndexedDb(record);
  return record;
}

/**
 * Downloads the ENTIRE Quran (all 114 Surahs + Tafsir Al-Muyassar) in 2 bulk calls
 * and stores every Surah in IndexedDB so reading and search work 100% offline.
 */
export async function downloadEntireQuranOffline(
  onProgress?: (percent: number, label: string) => void
): Promise<number> {
  onProgress?.(10, 'جارٍ جلب نص المصحف الشريف كاملاً (114 سورة)...');
  const textRes = await fetch(
    'https://api.alquran.cloud/v1/quran/quran-uthmani',
    { signal: AbortSignal.timeout(30_000) }
  );
  if (!textRes.ok) throw new Error('Failed to download Quran text');
  const textJson = (await textRes.json()) as {
    data: { surahs: AlQuranCloudSurahPayload[] };
  };

  onProgress?.(50, 'جارٍ جلب التفسير الميسر كاملاً...');
  const tafsirRes = await fetch(
    'https://api.alquran.cloud/v1/quran/ar.muyassar',
    { signal: AbortSignal.timeout(30_000) }
  );
  if (!tafsirRes.ok) throw new Error('Failed to download Tafsir Al-Muyassar');
  const tafsirJson = (await tafsirRes.json()) as {
    data: { surahs: AlQuranCloudSurahPayload[] };
  };

  const textSurahs = textJson.data.surahs;
  const tafsirMap = new Map<number, AlQuranCloudSurahPayload>();
  for (const s of tafsirJson.data.surahs) {
    tafsirMap.set(s.number, s);
  }

  onProgress?.(78, 'جارٍ حفظ السور في التخزين المحلي (IndexedDB)...');
  const db = await openQuranDb();
  const nowIso = new Date().toISOString();

  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_SURAHS, 'readwrite');
    const store = tx.objectStore(STORE_SURAHS);
    for (const s of textSurahs) {
      const ts = tafsirMap.get(s.number);
      const record: OfflineSurahRecord = {
        number: s.number,
        name: s.name,
        englishName: s.englishName,
        revelationType: s.revelationType,
        numberOfAyahs: s.ayahs.length,
        verses: s.ayahs.map((ayah, idx) => ({
          numberInSurah: ayah.numberInSurah,
          text: ayah.text,
          tafsir: ts?.ayahs[idx]?.text ?? '',
          page: ayah.page,
          juz: ayah.juz,
        })),
        cachedAt: nowIso,
      };
      store.put(record);
    }
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });

  onProgress?.(100, 'تم حفظ المصحف كاملاً (114 سورة) للعمل بدون إنترنت');
  return textSurahs.length;
}

/**
 * Full-text normalized Arabic search across all Surahs currently stored in IndexedDB.
 */
export async function searchOfflineQuran(
  rawQuery: string,
  maxResults = 40
): Promise<QuranSearchHit[]> {
  const normalizedQuery = normalizeArabicForSearch(rawQuery);
  if (normalizedQuery.length < 2) return [];

  const surahs = await getAllCachedSurahs();
  const hits: QuranSearchHit[] = [];

  for (const s of surahs) {
    for (const v of s.verses) {
      const normText = normalizeArabicForSearch(v.text);
      if (normText.includes(normalizedQuery)) {
        hits.push({
          surahNumber: s.number,
          surahName: s.name,
          ayahNumber: v.numberInSurah,
          text: v.text,
          tafsir: v.tafsir,
          page: v.page,
        });
        if (hits.length >= maxResults) return hits;
      }
    }
  }

  return hits;
}

export interface MushafPageAyah {
  surahNumber: number;
  surahName: string;
  numberInSurah: number;
  text: string;
  juz?: number;
}

export interface MushafPageData {
  page: number;
  juz?: number;
  ayahs: MushafPageAyah[];
  source: 'offline_db' | 'cache' | 'online';
}

const PAGE_CACHE_PREFIX = 'uns_mushaf_page_v1_';

/**
 * Loads a Mushaf page (1..604) completely offline from IndexedDB when available,
 * then checks per-page localStorage cache, and finally fetches & caches it from api.alquran.cloud.
 */
export async function getOrFetchMushafPage(
  pageNumber: number
): Promise<MushafPageData> {
  const safePage = Math.min(604, Math.max(1, Math.floor(pageNumber)));

  // 1) Try full IndexedDB offline Quran first
  try {
    const surahs = await getAllCachedSurahs();
    if (surahs.length > 0) {
      const matched: MushafPageAyah[] = [];
      for (const s of surahs) {
        for (const v of s.verses) {
          if (v.page === safePage) {
            matched.push({
              surahNumber: s.number,
              surahName: s.name,
              numberInSurah: v.numberInSurah,
              text: v.text,
              juz: v.juz,
            });
          }
        }
      }
      if (matched.length > 0) {
        return {
          page: safePage,
          juz: matched[0].juz,
          ayahs: matched,
          source: 'offline_db',
        };
      }
    }
  } catch {
    // Fall through to per-page cache
  }

  // 2) Try per-page localStorage cache
  try {
    const raw = window.localStorage.getItem(`${PAGE_CACHE_PREFIX}${safePage}`);
    if (raw) {
      const parsed = JSON.parse(raw) as MushafPageData;
      if (parsed && Array.isArray(parsed.ayahs) && parsed.ayahs.length > 0) {
        return { ...parsed, source: 'cache' };
      }
    }
  } catch {
    // Fall through to network
  }

  // 3) Fetch exact Uthmani Mushaf page and cache it locally for future offline use
  const res = await fetch(
    `https://api.alquran.cloud/v1/page/${safePage}/quran-uthmani`,
    { signal: AbortSignal.timeout(12_000) }
  );
  if (!res.ok) {
    throw new Error(`تعذر تحميل الصفحة ${safePage}`);
  }
  const json = (await res.json()) as {
    data?: {
      number: number;
      ayahs: Array<{
        numberInSurah: number;
        text: string;
        juz?: number;
        surah?: { number: number; name: string };
      }>;
    };
  };

  const rawAyahs = json.data?.ayahs ?? [];
  const ayahs: MushafPageAyah[] = rawAyahs.map((a) => ({
    surahNumber: a.surah?.number ?? 1,
    surahName: a.surah?.name ?? '',
    numberInSurah: a.numberInSurah,
    text: a.text,
    juz: a.juz,
  }));

  const result: MushafPageData = {
    page: safePage,
    juz: ayahs[0]?.juz,
    ayahs,
    source: 'online',
  };

  try {
    window.localStorage.setItem(
      `${PAGE_CACHE_PREFIX}${safePage}`,
      JSON.stringify(result)
    );
  } catch {
    // Keep going even if storage quota is full
  }

  return result;
}

