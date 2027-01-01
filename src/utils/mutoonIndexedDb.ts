import { MatnItem } from '../data/mutoonData';

const DB_NAME = 'uns_mutoon_encyclopedia_v1';
const DB_VERSION = 1;
const STORE_NAME = 'mutoon';

export interface CachedMatnRecord {
  id: string;
  item: MatnItem;
  savedAtMs: number;
  isCustomSearch?: boolean;
}

function openMutoonDb(): Promise<IDBDatabase> {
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
    req.onerror = () => reject(req.error ?? new Error('DB open failed'));
  });
}

export async function getAllCachedMutoon(): Promise<CachedMatnRecord[]> {
  try {
    const db = await openMutoonDb();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.getAll();
      req.onsuccess = () =>
        resolve((req.result as CachedMatnRecord[] | undefined) ?? []);
      req.onerror = () => reject(req.error);
    });
  } catch {
    return [];
  }
}

export async function saveCachedMatn(record: CachedMatnRecord): Promise<void> {
  try {
    const db = await openMutoonDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.put(record);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  } catch {
    // Ignore storage failures silently
  }
}
