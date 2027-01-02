export const DEFAULT_FALLBACK_ADHAN_FILE = 'adhan.mp3';
export const CUSTOM_ADHAN_PREFIX = 'custom-adhan-';
const CUSTOM_ADHAN_META_KEY = 'uns_custom_adhan_meta_v1';

const DB_NAME = 'uns_custom_adhan_v1';
const DB_VERSION = 1;
const STORE_NAME = 'adhans';

export interface ArchiveAdhanResult {
  id: string;
  identifier: string;
  title: string;
  creator: string;
  fileName: string;
  mp3Url: string;
  sizeBytes?: number;
  durationSec?: number;
}

export interface CustomAdhanMeta {
  id: string;
  identifier: string;
  title: string;
  creator: string;
  sizeBytes: number;
  savedAtMs: number;
}

export interface DownloadedAdhanRecord extends CustomAdhanMeta {
  mp3Url: string;
  blob: Blob;
}

export function isCustomAdhanId(id?: string | null): boolean {
  return Boolean(id && id.startsWith(CUSTOM_ADHAN_PREFIX));
}

export function formatAdhanSize(bytes: number): string {
  if (!bytes || bytes <= 0) return '';
  if (bytes < 1024 * 1024) {
    return `${Math.max(1, Math.round(bytes / 1024))} ك.ب`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(1)} م.ب`;
}

export function formatAdhanLength(sec?: number): string {
  if (!sec || !Number.isFinite(sec) || sec <= 0) return '';
  const total = Math.round(sec);
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

// ── Sync metadata registry ───────────────────────────────────────
function readMetaMap(): Record<string, CustomAdhanMeta> {
  try {
    const raw = window.localStorage.getItem(CUSTOM_ADHAN_META_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, CustomAdhanMeta>;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function writeMetaMap(map: Record<string, CustomAdhanMeta>): void {
  try {
    window.localStorage.setItem(CUSTOM_ADHAN_META_KEY, JSON.stringify(map));
  } catch {
    // ignore
  }
}

export function getCustomAdhanMeta(id?: string | null): CustomAdhanMeta | null {
  if (!id || !isCustomAdhanId(id)) return null;
  return readMetaMap()[id] ?? null;
}

function upsertCustomAdhanMeta(meta: CustomAdhanMeta): void {
  const map = readMetaMap();
  map[meta.id] = meta;
  writeMetaMap(map);
}

function removeCustomAdhanMeta(id: string): void {
  const map = readMetaMap();
  if (id in map) {
    delete map[id];
    writeMetaMap(map);
  }
}

// ── IndexedDB offline MP3 Blob storage ───────────────────────────
function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('التخزين المحلي غير متاح في هذا المتصفح.'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('تعذر فتح قاعدة بيانات الأذان.'));
  });
}

export async function getAllDownloadedAdhans(): Promise<DownloadedAdhanRecord[]> {
  try {
    const db = await openDb();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.getAll();
      req.onsuccess = () => {
        const rows = (req.result as DownloadedAdhanRecord[]) ?? [];
        rows.sort((a, b) => b.savedAtMs - a.savedAtMs);
        resolve(rows);
      };
      req.onerror = () => reject(req.error);
    });
  } catch {
    return [];
  }
}

export async function getDownloadedAdhan(
  id: string
): Promise<DownloadedAdhanRecord | null> {
  try {
    const db = await openDb();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(id);
      req.onsuccess = () =>
        resolve((req.result as DownloadedAdhanRecord | undefined) ?? null);
      req.onerror = () => reject(req.error);
    });
  } catch {
    return null;
  }
}

export async function saveDownloadedAdhan(
  record: DownloadedAdhanRecord
): Promise<void> {
  const db = await openDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).put(record);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('تعذر حفظ ملف الأذان محلياً.'));
  });
  upsertCustomAdhanMeta({
    id: record.id,
    identifier: record.identifier,
    title: record.title,
    creator: record.creator,
    sizeBytes: record.sizeBytes,
    savedAtMs: record.savedAtMs,
  });
}

export async function deleteDownloadedAdhan(id: string): Promise<void> {
  removeCustomAdhanMeta(id);
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // ignore
  }
}

export async function downloadAdhanAudio(
  item: ArchiveAdhanResult
): Promise<DownloadedAdhanRecord> {
  const res = await fetch(item.mp3Url, {
    headers: { Accept: 'audio/mpeg, audio/*;q=0.9' },
    signal: AbortSignal.timeout(45_000),
  });
  if (!res.ok) {
    throw new Error(`تعذر تحميل الملف الصوتي (${res.status}).`);
  }
  const rawBlob = await res.blob();
  if (rawBlob.size < 4000) {
    throw new Error('الملف الصوتي غير مكتمل أو غير صالح.');
  }
  const blob = rawBlob.type.startsWith('audio/')
    ? rawBlob
    : new Blob([rawBlob], { type: 'audio/mpeg' });

  const record: DownloadedAdhanRecord = {
    id: item.id,
    identifier: item.identifier,
    title: item.title,
    creator: item.creator,
    mp3Url: item.mp3Url,
    sizeBytes: blob.size,
    savedAtMs: Date.now(),
    blob,
  };
  await saveDownloadedAdhan(record);
  return record;
}

// ── Internet Archive Adhan MP3 Search (Strict Advanced Search URL format) ──
interface ArchiveDoc {
  identifier?: string;
  title?: string | string[];
  creator?: string | string[];
}

interface ArchiveFileEntry {
  name?: string;
  format?: string;
  size?: string | number;
  length?: string | number;
}

function asText(val?: string | string[]): string {
  if (!val) return '';
  return Array.isArray(val) ? val.filter(Boolean).join(' · ') : String(val);
}

function parseArchiveLength(val?: string | number): number | undefined {
  if (typeof val === 'number' && Number.isFinite(val)) return val;
  if (typeof val === 'string') {
    if (val.includes(':')) {
      const parts = val.split(':').map((p) => Number(p));
      if (parts.every((n) => Number.isFinite(n))) {
        return parts.reduce((acc, n) => acc * 60 + n, 0);
      }
    }
    const num = Number(val);
    if (Number.isFinite(num)) return num;
  }
  return undefined;
}

function sanitizeQuery(raw: string): string {
  return raw.replace(/[()"'\\:]/g, ' ').replace(/\s+/g, ' ').trim();
}

async function resolveBestMp3ForIdentifier(
  identifier: string
): Promise<{ fileName: string; mp3Url: string; sizeBytes?: number; durationSec?: number } | null> {
  try {
    const res = await fetch(
      `https://archive.org/metadata/${encodeURIComponent(identifier)}`,
      { signal: AbortSignal.timeout(8_000) }
    );
    if (!res.ok) return null;
    const data = (await res.json()) as { files?: ArchiveFileEntry[] };
    const files = Array.isArray(data.files) ? data.files : [];

    const mp3s = files.filter((f) => {
      const name = (f.name ?? '').toLowerCase();
      if (!name.endsWith('.mp3')) return false;
      const size = Number(f.size ?? 0);
      if (size > 0 && (size < 20_000 || size > 25 * 1024 * 1024)) return false;
      return true;
    });

    if (mp3s.length === 0) return null;

    const score = (f: ArchiveFileEntry) => {
      const name = (f.name ?? '').toLowerCase();
      let s = 0;
      if (/(adhan|athan|azan|اذان|أذان|آذان)/.test(name)) s += 10;
      if (/(makkah|mecca|madina|haram|aqsa|fajr|مك|المدينة|الأقصى|الفجر)/.test(name)) s += 3;
      if (f.format === 'VBR MP3') s += 4;
      const len = parseArchiveLength(f.length);
      if (len && len >= 20 && len <= 450) s += 5;
      return s;
    };

    mp3s.sort((a, b) => score(b) - score(a));
    const best = mp3s[0];
    if (!best.name) return null;

    const encodedPath = best.name
      .split('/')
      .map((seg) => encodeURIComponent(seg))
      .join('/');

    return {
      fileName: best.name,
      mp3Url: `https://archive.org/download/${encodeURIComponent(identifier)}/${encodedPath}`,
      sizeBytes: Number(best.size) || undefined,
      durationSec: parseArchiveLength(best.length),
    };
  } catch {
    return null;
  }
}

export async function searchArchiveAdhan(
  rawQuery: string
): Promise<ArchiveAdhanResult[]> {
  const clean = sanitizeQuery(rawQuery);
  if (clean.length < 2) return [];

  // Strictly formatted advanced search URL per user request:
  // https://archive.org/advancedsearch.php?q=title:(adhan OR اذان OR أذان) AND (${query}) AND mediatype:(audio)&fl[]=identifier,title&rows=10&output=json
  const qStr = `title:(adhan OR اذان OR أذان) AND (${clean}) AND mediatype:(audio)`;
  const params = new URLSearchParams({
    q: qStr,
    rows: '10',
    output: 'json',
  });
  params.append('fl[]', 'identifier');
  params.append('fl[]', 'title');
  params.append('fl[]', 'creator');
  params.append('sort[]', 'downloads desc');

  let docs: ArchiveDoc[] = [];
  try {
    const res = await fetch(
      `https://archive.org/advancedsearch.php?${params.toString()}`,
      { signal: AbortSignal.timeout(10_000) }
    );
    if (res.ok) {
      const json = (await res.json()) as { response?: { docs?: ArchiveDoc[] } };
      docs = Array.isArray(json.response?.docs) ? json.response.docs : [];
    }
  } catch {
    // fallback below
  }

  // If strict query returned nothing, try broader query
  if (docs.length === 0) {
    try {
      const broaderParams = new URLSearchParams({
        q: `(${clean}) AND mediatype:(audio)`,
        rows: '8',
        output: 'json',
      });
      broaderParams.append('fl[]', 'identifier');
      broaderParams.append('fl[]', 'title');
      broaderParams.append('fl[]', 'creator');
      const res2 = await fetch(
        `https://archive.org/advancedsearch.php?${broaderParams.toString()}`,
        { signal: AbortSignal.timeout(8_000) }
      );
      if (res2.ok) {
        const json2 = (await res2.json()) as { response?: { docs?: ArchiveDoc[] } };
        docs = Array.isArray(json2.response?.docs) ? json2.response.docs : [];
      }
    } catch {
      // ignore
    }
  }

  if (docs.length === 0) return [];

  const settled = await Promise.allSettled(
    docs.slice(0, 8).map(async (doc): Promise<ArchiveAdhanResult | null> => {
      if (!doc.identifier) return null;
      // Fetch direct MP3 from https://archive.org/metadata/${identifier}
      const mp3 = await resolveBestMp3ForIdentifier(doc.identifier);
      if (!mp3) return null;
      const title = asText(doc.title) || doc.identifier;
      const creator = asText(doc.creator) || 'Internet Archive';
      return {
        id: `${CUSTOM_ADHAN_PREFIX}${doc.identifier}`,
        identifier: doc.identifier,
        title: title.slice(0, 120),
        creator: creator.slice(0, 80),
        fileName: mp3.fileName,
        mp3Url: mp3.mp3Url,
        sizeBytes: mp3.sizeBytes,
        durationSec: mp3.durationSec,
      };
    })
  );

  const results: ArchiveAdhanResult[] = [];
  for (const entry of settled) {
    if (entry.status === 'fulfilled' && entry.value) {
      results.push(entry.value);
    }
  }
  return results;
}

// ── Shared Audio Player for Previews & Offline Blobs ─────────────
let activeAudioEl: HTMLAudioElement | null = null;
let activeBlobUrl: string | null = null;

export function stopCustomAdhanAudio(): void {
  if (activeAudioEl) {
    try {
      activeAudioEl.onended = null;
      activeAudioEl.onerror = null;
      activeAudioEl.pause();
      activeAudioEl.removeAttribute('src');
      activeAudioEl.load();
    } catch {
      // ignore
    }
    activeAudioEl = null;
  }
  if (activeBlobUrl) {
    try {
      URL.revokeObjectURL(activeBlobUrl);
    } catch {
      // ignore
    }
    activeBlobUrl = null;
  }
}

export function playCustomAdhanAudio(
  source: { blob?: Blob; url?: string },
  callbacks: { onPlaying?: () => void; onEnded?: () => void; onError?: (msg: string) => void }
): void {
  stopCustomAdhanAudio();

  let src = source.url ?? '';
  if (source.blob) {
    activeBlobUrl = URL.createObjectURL(source.blob);
    src = activeBlobUrl;
  }
  if (!src) {
    callbacks.onError?.('رابط الملف الصوتي غير صالح.');
    return;
  }

  // Fresh Audio element without crossOrigin for smooth Android WebView playback
  const audio = new Audio(src);
  audio.preload = 'auto';
  activeAudioEl = audio;

  audio.onplaying = () => {
    callbacks.onPlaying?.();
  };

  audio.onended = () => {
    stopCustomAdhanAudio();
    callbacks.onEnded?.();
  };

  audio.onerror = () => {
    stopCustomAdhanAudio();
    callbacks.onError?.('تعذر تشغيل التسجيل الصوتي. تحقق من الاتصال بالإنترنت.');
  };

  try {
    audio.load();
    const playPromise = audio.play();
    if (playPromise !== undefined) {
      playPromise.catch(() => {
        stopCustomAdhanAudio();
        callbacks.onError?.('تعذر تشغيل الصوت. قد يكون المتصفح حظر التشغيل التلقائي.');
      });
    }
  } catch {
    stopCustomAdhanAudio();
    callbacks.onError?.('تعذر بدء تشغيل الملف الصوتي.');
  }
}
