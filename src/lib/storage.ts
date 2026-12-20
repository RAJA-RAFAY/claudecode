/* =============================================================================
   Persistence
   `chrome.storage.local` inside the extension, `localStorage` on the open web
   (so the dev server behaves), and IndexedDB for anything large, which today means
   means uploaded wallpapers, which would blow the storage quota as base64.
   ========================================================================== */
import { api, has } from './browser';

export async function load<T>(key: string, fallback: T): Promise<T> {
  if (has.storage()) {
    try {
      const got = await api!.storage.local.get(key);
      return (got?.[key] as T) ?? fallback;
    } catch {
      return fallback;
    }
  }
  try {
    const raw = localStorage.getItem(`glassos:${key}`);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export async function save(key: string, value: unknown): Promise<void> {
  if (has.storage()) {
    try {
      await api!.storage.local.set({ [key]: value });
      return;
    } catch {
      /* fall through to localStorage */
    }
  }
  try {
    localStorage.setItem(`glassos:${key}`, JSON.stringify(value));
  } catch {
    /* quota exceeded, nothing useful to do, the UI keeps working in memory */
  }
}

export async function remove(key: string): Promise<void> {
  if (has.storage()) {
    try {
      await api!.storage.local.remove(key);
      return;
    } catch {
      /* ignore */
    }
  }
  try {
    localStorage.removeItem(`glassos:${key}`);
  } catch {
    /* ignore */
  }
}

/** Subscribes to changes made by other GlassOS surfaces (popup ↔ new tab). */
export function watch(key: string, cb: (value: unknown) => void): () => void {
  const onChanged = api?.storage?.onChanged;
  if (onChanged) {
    const listener = (
      changes: Record<string, chrome.storage.StorageChange>,
      area: string,
    ) => {
      if (area === 'local' && key in changes) cb(changes[key].newValue);
    };
    onChanged.addListener(listener);
    return () => onChanged.removeListener(listener);
  }
  const listener = (e: StorageEvent) => {
    if (e.key === `glassos:${key}` && e.newValue) cb(JSON.parse(e.newValue));
  };
  window.addEventListener('storage', listener);
  return () => window.removeEventListener('storage', listener);
}

/* ---- Blob store (uploaded wallpapers) ---------------------------------- */
const DB = 'glassos';
const STORE = 'blobs';

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => {
      if (!req.result.objectStoreNames.contains(STORE)) req.result.createObjectStore(STORE);
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function tx<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest): Promise<T> {
  const db = await openDb();
  return new Promise<T>((resolve, reject) => {
    const req = fn(db.transaction(STORE, mode).objectStore(STORE));
    req.onsuccess = () => resolve(req.result as T);
    req.onerror = () => reject(req.error);
  });
}

export const blobs = {
  put: (key: string, blob: Blob) => tx<void>('readwrite', (s) => s.put(blob, key)),
  get: (key: string) => tx<Blob | undefined>('readonly', (s) => s.get(key)),
  del: (key: string) => tx<void>('readwrite', (s) => s.delete(key)),
  keys: () => tx<string[]>('readonly', (s) => s.getAllKeys() as IDBRequest<string[]>),
};
