export interface OfflineAudioRecord {
  id: string;
  kind: 'quran' | 'podcast';
  title: string;
  subtitle: string;
  audioUrl: string;
  blob?: Blob;
  sizeBytes: number;
  durationSec: number;
  savedAt: string;
}

const DB_NAME = 'uns_audio_downloads_db';
const DB_VERSION = 1;
const STORE_NAME = 'downloads';

let dbPromise: Promise<IDBDatabase> | null = null;

function openAudioDb(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    const req = window.indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  return dbPromise;
}

export async function getAllDownloadedAudio(): Promise<OfflineAudioRecord[]> {
  try {
    const db = await openAudioDb();
    return await new Promise<OfflineAudioRecord[]>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).getAll();
      req.onsuccess = () => resolve((req.result as OfflineAudioRecord[]) ?? []);
      req.onerror = () => reject(req.error);
    });
  } catch {
    return [];
  }
}

export async function getDownloadedAudioById(
  id: string
): Promise<OfflineAudioRecord | null> {
  try {
    const db = await openAudioDb();
    return await new Promise<OfflineAudioRecord | null>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(id);
      req.onsuccess = () => resolve((req.result as OfflineAudioRecord) ?? null);
      req.onerror = () => reject(req.error);
    });
  } catch {
    return null;
  }
}

export async function deleteDownloadedAudio(id: string): Promise<void> {
  const db = await openAudioDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

/**
 * Downloads an audio file (Quran Surah or Podcast episode) and stores its Blob
 * inside IndexedDB so it plays back offline. If CORS blocks the raw blob,
 * saves metadata cleanly as a bookmarked offline-queue item.
 */
export async function downloadAndStoreAudio(item: {
  id: string;
  kind: 'quran' | 'podcast';
  title: string;
  subtitle: string;
  audioUrl: string;
  durationSec: number;
}): Promise<{ record: OfflineAudioRecord; storedBlob: boolean }> {
  let blob: Blob | undefined;
  let sizeBytes = 0;

  try {
    const res = await fetch(item.audioUrl, { signal: AbortSignal.timeout(45_000) });
    if (res.ok) {
      blob = await res.blob();
      sizeBytes = blob.size;
    }
  } catch {
    // Graceful fallback if external audio host restricts CORS fetch
  }

  const record: OfflineAudioRecord = {
    ...item,
    blob,
    sizeBytes,
    savedAt: new Date().toISOString(),
  };

  const db = await openAudioDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).put(record);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });

  return { record, storedBlob: Boolean(blob) };
}

export function formatBytesArabic(bytes: number): string {
  if (bytes <= 0) return 'محفوظ للقائمة';
  const mb = bytes / (1024 * 1024);
  if (mb >= 1) return `${mb.toFixed(1)} م.ب`;
  return `${Math.max(1, Math.round(bytes / 1024))} ك.ب`;
}
