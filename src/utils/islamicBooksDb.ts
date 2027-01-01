import { resolveApiUrl } from './apiBase';

export interface DownloadedBookRecord {
  id: string;
  title: string;
  author: string;
  categoryLabel: string;
  year?: string;
  source: 'archive' | 'openlibrary' | 'curated';
  pdfUrl?: string;
  readerUrl?: string;
  coverUrl?: string;
  sizeBytes: number;
  savedAtMs: number;
  blob?: Blob;
}

const DB_NAME = 'uns_islamic_books_v1';
const DB_VERSION = 1;
const STORE_NAME = 'books';

function openBooksDb(): Promise<IDBDatabase> {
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
    req.onerror = () => reject(req.error ?? new Error('Failed to open books DB'));
  });
}

export async function getAllDownloadedBooks(): Promise<DownloadedBookRecord[]> {
  try {
    const db = await openBooksDb();
    return await new Promise((resolve) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).getAll();
      req.onsuccess = () => {
        const items = Array.isArray(req.result)
          ? (req.result as DownloadedBookRecord[])
          : [];
        items.sort((a, b) => b.savedAtMs - a.savedAtMs);
        resolve(items);
      };
      req.onerror = () => resolve([]);
    });
  } catch {
    return [];
  }
}

export async function getDownloadedBook(
  id: string
): Promise<DownloadedBookRecord | null> {
  try {
    const db = await openBooksDb();
    return await new Promise((resolve) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(id);
      req.onsuccess = () => resolve((req.result as DownloadedBookRecord) ?? null);
      req.onerror = () => resolve(null);
    });
  } catch {
    return null;
  }
}

export async function saveDownloadedBook(
  record: DownloadedBookRecord
): Promise<void> {
  const db = await openBooksDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).put(record);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('Failed to save book'));
  });
}

export async function deleteDownloadedBook(id: string): Promise<void> {
  try {
    const db = await openBooksDb();
    await new Promise<void>((resolve) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
  } catch {
    // Ignore errors
  }
}

export function formatBookSizeArabic(bytes: number): string {
  if (!bytes || bytes <= 0) return 'محفوظ للقراءة';
  if (bytes < 1024 * 1024) {
    return `${Math.max(1, Math.round(bytes / 1024))} ك.ب`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(1)} م.ب`;
}

export async function downloadBookPdfAndStore(
  book: Omit<DownloadedBookRecord, 'sizeBytes' | 'savedAtMs' | 'blob'>
): Promise<{ record: DownloadedBookRecord; storedBlob: boolean }> {
  let blob: Blob | undefined;
  let sizeBytes = 0;

  if (book.pdfUrl) {
    // 1) Try server CORS-free allowlisted proxy first
    try {
      const proxyRes = await fetch(
        resolveApiUrl(`/api/library/book-pdf?url=${encodeURIComponent(book.pdfUrl)}`),
        { signal: AbortSignal.timeout(45_000) }
      );
      if (proxyRes.ok) {
        const fetched = await proxyRes.blob();
        if (fetched.size > 1000) {
          blob = fetched.type.includes('pdf')
            ? fetched
            : new Blob([fetched], { type: 'application/pdf' });
          sizeBytes = blob.size;
        }
      }
    } catch {
      // Fallback to direct fetch below
    }

    // 2) Fallback: direct fetch (works when host sends CORS headers)
    if (!blob) {
      try {
        const directRes = await fetch(book.pdfUrl, {
          signal: AbortSignal.timeout(30_000),
        });
        if (directRes.ok) {
          const fetched = await directRes.blob();
          if (fetched.size > 1000) {
            blob = fetched.type.includes('pdf')
              ? fetched
              : new Blob([fetched], { type: 'application/pdf' });
            sizeBytes = blob.size;
          }
        }
      } catch {
        // Store reference metadata even if remote blocked binary download
      }
    }
  }

  const record: DownloadedBookRecord = {
    ...book,
    sizeBytes,
    savedAtMs: Date.now(),
    blob,
  };
  await saveDownloadedBook(record);
  return { record, storedBlob: Boolean(blob) };
}
