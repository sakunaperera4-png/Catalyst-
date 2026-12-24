// Persistent IndexedDB store for local 4K light images and live video wallpapers

export type SavedWallpaperCategory = 'light-4k' | 'live-video' | 'custom';

export interface SavedLocalWallpaperRecord {
  id: string;
  name: string;
  mimeType: string;
  kind: 'image' | 'video';
  category: SavedWallpaperCategory;
  sizeBytes: number;
  createdAt: number;
  blob: Blob;
}

export interface SavedLocalWallpaperItem {
  id: string;
  name: string;
  mimeType: string;
  kind: 'image' | 'video';
  category: SavedWallpaperCategory;
  sizeBytes: number;
  createdAt: number;
  objectUrl: string;
}

const DB_NAME = 'semii_wallpapers_db_v1';
const STORE_NAME = 'wallpapers';
const ACTIVE_ID_KEY = 'semii_active_local_wallpaper_id_v1';

function openWallpaperDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined' || !window.indexedDB) {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = window.indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('Failed to open wallpaper DB'));
  });
}

export async function saveLocalWallpaperFile(
  file: File,
  categoryHint?: SavedWallpaperCategory
): Promise<SavedLocalWallpaperItem> {
  const isVideo = file.type.startsWith('video/');
  const category: SavedWallpaperCategory =
    categoryHint || (isVideo ? 'live-video' : 'light-4k');
  const id = `wall-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

  const record: SavedLocalWallpaperRecord = {
    id,
    name: file.name,
    mimeType: file.type || (isVideo ? 'video/mp4' : 'image/jpeg'),
    kind: isVideo ? 'video' : 'image',
    category,
    sizeBytes: file.size,
    createdAt: Date.now(),
    blob: file,
  };

  try {
    const db = await openWallpaperDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(record);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    window.localStorage.setItem(ACTIVE_ID_KEY, id);
  } catch {
    // Fallback gracefully to in-memory objectUrl if IndexedDB is blocked
  }

  return {
    id: record.id,
    name: record.name,
    mimeType: record.mimeType,
    kind: record.kind,
    category: record.category,
    sizeBytes: record.sizeBytes,
    createdAt: record.createdAt,
    objectUrl: URL.createObjectURL(file),
  };
}

export async function listSavedLocalWallpapers(): Promise<SavedLocalWallpaperItem[]> {
  try {
    const db = await openWallpaperDb();
    const rows = await new Promise<SavedLocalWallpaperRecord[]>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).getAll();
      req.onsuccess = () => resolve((req.result as SavedLocalWallpaperRecord[]) || []);
      req.onerror = () => reject(req.error);
    });

    return rows
      .sort((a, b) => b.createdAt - a.createdAt)
      .map((r) => ({
        id: r.id,
        name: r.name,
        mimeType: r.mimeType,
        kind: r.kind,
        category: r.category,
        sizeBytes: r.sizeBytes,
        createdAt: r.createdAt,
        objectUrl: URL.createObjectURL(r.blob),
      }));
  } catch {
    return [];
  }
}

export async function deleteSavedLocalWallpaper(id: string): Promise<void> {
  try {
    const db = await openWallpaperDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    if (window.localStorage.getItem(ACTIVE_ID_KEY) === id) {
      window.localStorage.removeItem(ACTIVE_ID_KEY);
    }
  } catch {
    // ignore
  }
}

export function getActiveLocalWallpaperId(): string | null {
  try {
    return window.localStorage.getItem(ACTIVE_ID_KEY);
  } catch {
    return null;
  }
}

export function setActiveLocalWallpaperId(id: string | null): void {
  try {
    if (id) window.localStorage.setItem(ACTIVE_ID_KEY, id);
    else window.localStorage.removeItem(ACTIVE_ID_KEY);
  } catch {
    // ignore
  }
}
