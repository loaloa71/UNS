export interface CachedBiography {
  id: string;
  name: string;
  categoryLabel: string;
  title: string;
  era: string;
  upbringing: string[];
  keyMoments: string[];
  lessons: string[];
  sources: string;
  savedAtMs: number;
  isCustomSearch?: boolean;
}

const DB_NAME = 'uns_stories_encyclopedia_v1';
const DB_VERSION = 1;
const STORE_NAME = 'biographies';

function openStoriesDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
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
    req.onerror = () => reject(req.error ?? new Error('Failed to open stories DB'));
  });
}

export async function getCachedBiography(
  id: string
): Promise<CachedBiography | null> {
  try {
    const db = await openStoriesDb();
    return await new Promise((resolve) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(id);
      req.onsuccess = () => resolve((req.result as CachedBiography) ?? null);
      req.onerror = () => resolve(null);
    });
  } catch {
    return null;
  }
}

export async function saveCachedBiography(bio: CachedBiography): Promise<void> {
  try {
    const db = await openStoriesDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(bio);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error('Failed to save biography'));
    });
  } catch {
    // Ignore storage failures gracefully
  }
}

export async function getAllCachedBiographies(): Promise<CachedBiography[]> {
  try {
    const db = await openStoriesDb();
    return await new Promise((resolve) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).getAll();
      req.onsuccess = () =>
        resolve(Array.isArray(req.result) ? (req.result as CachedBiography[]) : []);
      req.onerror = () => resolve([]);
    });
  } catch {
    return [];
  }
}
