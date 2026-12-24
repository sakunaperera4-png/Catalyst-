// Unified IndexedDB Vault for Catalyst OS:
// 1. Class Videos Link Store Point
// 2. Documents Store Point (uploaded files + saved links)
// 3. Photos Gallery & Camera Captures

export interface StoredClassVideo {
  id: string;
  title: string;
  url: string;
  youtubeId?: string;
  subject: string;
  notes?: string;
  thumbnail?: string;
  createdAt: number;
  addedAt?: number;
}

export type ClassVideoItem = StoredClassVideo;

export interface StoredDocumentItem {
  id: string;
  name: string;
  kind: 'file' | 'link';
  mimeType: string;
  sizeLabel: string;
  folder: string;
  url?: string;
  blob?: Blob;
  createdAt: number;
}

export interface StoredPhotoItem {
  id: string;
  title: string;
  source: 'camera' | 'upload';
  mimeType: string;
  width: number;
  height: number;
  favorite: boolean;
  blob: Blob;
  createdAt: number;
}

export interface HydratedPhotoItem extends Omit<StoredPhotoItem, 'blob'> {
  objectUrl: string;
  blob: Blob;
}

export interface HydratedDocumentItem extends Omit<StoredDocumentItem, 'blob'> {
  objectUrl?: string;
  blob?: Blob;
}

const VAULT_DB_NAME = 'catalyst_vault_v1';
const VAULT_DB_VERSION = 1;
const STORE_CLASS_VIDEOS = 'class_videos';
const STORE_DOCUMENTS = 'documents';
const STORE_PHOTOS = 'photos';

function openVaultDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined' || !window.indexedDB) {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = window.indexedDB.open(VAULT_DB_NAME, VAULT_DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_CLASS_VIDEOS)) {
        db.createObjectStore(STORE_CLASS_VIDEOS, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_DOCUMENTS)) {
        db.createObjectStore(STORE_DOCUMENTS, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_PHOTOS)) {
        db.createObjectStore(STORE_PHOTOS, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('Failed to open Catalyst vault'));
  });
}

// ---------- CLASS VIDEOS STORE POINT ----------

const CLASS_VIDEOS_LS_FALLBACK = 'catalyst_class_videos_v1';

export async function listClassVideos(): Promise<StoredClassVideo[]> {
  try {
    const db = await openVaultDb();
    const rows = await new Promise<StoredClassVideo[]>((resolve, reject) => {
      const tx = db.transaction(STORE_CLASS_VIDEOS, 'readonly');
      const req = tx.objectStore(STORE_CLASS_VIDEOS).getAll();
      req.onsuccess = () => resolve((req.result as StoredClassVideo[]) || []);
      req.onerror = () => reject(req.error);
    });
    return rows.sort((a, b) => b.createdAt - a.createdAt);
  } catch {
    try {
      const raw = window.localStorage.getItem(CLASS_VIDEOS_LS_FALLBACK);
      const parsed = raw ? (JSON.parse(raw) as StoredClassVideo[]) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }
}

export async function saveClassVideo(item: StoredClassVideo): Promise<StoredClassVideo[]> {
  try {
    const db = await openVaultDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_CLASS_VIDEOS, 'readwrite');
      tx.objectStore(STORE_CLASS_VIDEOS).put(item);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    return await listClassVideos();
  } catch {
    try {
      const current = await listClassVideos();
      const next = [item, ...current.filter((x) => x.id !== item.id)];
      window.localStorage.setItem(CLASS_VIDEOS_LS_FALLBACK, JSON.stringify(next));
      return next;
    } catch {
      return [item];
    }
  }
}

export async function deleteClassVideo(id: string): Promise<StoredClassVideo[]> {
  try {
    const db = await openVaultDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_CLASS_VIDEOS, 'readwrite');
      tx.objectStore(STORE_CLASS_VIDEOS).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    return await listClassVideos();
  } catch {
    try {
      const current = await listClassVideos();
      const next = current.filter((x) => x.id !== id);
      window.localStorage.setItem(CLASS_VIDEOS_LS_FALLBACK, JSON.stringify(next));
      return next;
    } catch {
      return [];
    }
  }
}

// ---------- DOCUMENTS STORE POINT ----------

export async function listStoredDocuments(): Promise<HydratedDocumentItem[]> {
  try {
    const db = await openVaultDb();
    const rows = await new Promise<StoredDocumentItem[]>((resolve, reject) => {
      const tx = db.transaction(STORE_DOCUMENTS, 'readonly');
      const req = tx.objectStore(STORE_DOCUMENTS).getAll();
      req.onsuccess = () => resolve((req.result as StoredDocumentItem[]) || []);
      req.onerror = () => reject(req.error);
    });
    return rows
      .sort((a, b) => b.createdAt - a.createdAt)
      .map((r) => ({
        id: r.id,
        name: r.name,
        kind: r.kind,
        mimeType: r.mimeType,
        sizeLabel: r.sizeLabel,
        folder: r.folder,
        url: r.url,
        createdAt: r.createdAt,
        blob: r.blob,
        objectUrl: r.blob ? URL.createObjectURL(r.blob) : undefined,
      }));
  } catch {
    return [];
  }
}

export async function saveStoredDocument(item: StoredDocumentItem): Promise<HydratedDocumentItem> {
  try {
    const db = await openVaultDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_DOCUMENTS, 'readwrite');
      tx.objectStore(STORE_DOCUMENTS).put(item);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // fallback in-memory hydrated item
  }
  return {
    id: item.id,
    name: item.name,
    kind: item.kind,
    mimeType: item.mimeType,
    sizeLabel: item.sizeLabel,
    folder: item.folder,
    url: item.url,
    createdAt: item.createdAt,
    blob: item.blob,
    objectUrl: item.blob ? URL.createObjectURL(item.blob) : undefined,
  };
}

export async function deleteStoredDocument(id: string): Promise<void> {
  try {
    const db = await openVaultDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_DOCUMENTS, 'readwrite');
      tx.objectStore(STORE_DOCUMENTS).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // ignore
  }
}

// ---------- PHOTOS STORE ----------

export async function listStoredPhotos(): Promise<HydratedPhotoItem[]> {
  try {
    const db = await openVaultDb();
    const rows = await new Promise<StoredPhotoItem[]>((resolve, reject) => {
      const tx = db.transaction(STORE_PHOTOS, 'readonly');
      const req = tx.objectStore(STORE_PHOTOS).getAll();
      req.onsuccess = () => resolve((req.result as StoredPhotoItem[]) || []);
      req.onerror = () => reject(req.error);
    });
    return rows
      .sort((a, b) => b.createdAt - a.createdAt)
      .map((r) => ({
        id: r.id,
        title: r.title,
        source: r.source,
        mimeType: r.mimeType,
        width: r.width,
        height: r.height,
        favorite: r.favorite,
        createdAt: r.createdAt,
        blob: r.blob,
        objectUrl: URL.createObjectURL(r.blob),
      }));
  } catch {
    return [];
  }
}

export async function saveStoredPhoto(item: StoredPhotoItem): Promise<HydratedPhotoItem> {
  try {
    const db = await openVaultDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_PHOTOS, 'readwrite');
      tx.objectStore(STORE_PHOTOS).put(item);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // fallback in-memory hydrated item
  }
  return {
    id: item.id,
    title: item.title,
    source: item.source,
    mimeType: item.mimeType,
    width: item.width,
    height: item.height,
    favorite: item.favorite,
    createdAt: item.createdAt,
    blob: item.blob,
    objectUrl: URL.createObjectURL(item.blob),
  };
}

export async function updateStoredPhoto(
  id: string,
  patch: Partial<Pick<StoredPhotoItem, 'title' | 'favorite'>>
): Promise<void> {
  try {
    const db = await openVaultDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_PHOTOS, 'readwrite');
      const store = tx.objectStore(STORE_PHOTOS);
      const getReq = store.get(id);
      getReq.onsuccess = () => {
        const existing = getReq.result as StoredPhotoItem | undefined;
        if (existing) {
          store.put({ ...existing, ...patch });
        }
      };
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // ignore
  }
}

export async function deleteStoredPhoto(id: string): Promise<void> {
  try {
    const db = await openVaultDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_PHOTOS, 'readwrite');
      tx.objectStore(STORE_PHOTOS).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // ignore
  }
}
