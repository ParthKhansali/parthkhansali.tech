import type { CustomFontMeta, MediaAssetMeta } from "@/types/studio";

const DB_NAME = "study-studio-vault-v1";
const DB_VERSION = 1;
const STORE_MEDIA = "media_assets";
const STORE_FONTS = "custom_fonts";

interface StoredMediaRecord extends MediaAssetMeta {
  blob: Blob;
}

interface StoredFontRecord extends CustomFontMeta {
  buffer: ArrayBuffer;
}

function hasIndexedDb(): boolean {
  return typeof window !== "undefined" && typeof window.indexedDB !== "undefined";
}

function openVaultDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (!hasIndexedDb()) {
      reject(new Error("IndexedDB is unavailable in this environment."));
      return;
    }

    const request = window.indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_MEDIA)) {
        db.createObjectStore(STORE_MEDIA, { keyPath: "id" });
      }
      if (!db.objectStoreNames.contains(STORE_FONTS)) {
        db.createObjectStore(STORE_FONTS, { keyPath: "id" });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () =>
      reject(request.error ?? new Error("Failed to open local media vault."));
  });
}

function createAssetId(prefix: string): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function storageErrorMessage(err: DOMException | null, fallback: string): Error {
  if (err?.name === "QuotaExceededError") {
    return new Error(
      "Browser storage quota is full. Remove an older saved scene, companion, or audio file first."
    );
  }
  return err ?? new Error(fallback);
}

export async function saveMediaAsset(
  file: File,
  kind: MediaAssetMeta["kind"]
): Promise<MediaAssetMeta> {
  const db = await openVaultDb();
  const meta: MediaAssetMeta = {
    id: createAssetId(kind),
    kind,
    name: file.name,
    mimeType: file.type || "application/octet-stream",
    size: file.size,
    createdAt: Date.now(),
  };
  const record: StoredMediaRecord = { ...meta, blob: file };

  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_MEDIA, "readwrite");
    const store = tx.objectStore(STORE_MEDIA);
    store.put(record);
    tx.oncomplete = () => {
      db.close();
      resolve(meta);
    };
    tx.onerror = () => {
      const err = tx.error;
      db.close();
      reject(storageErrorMessage(err, "Could not save media to local browser vault."));
    };
    tx.onabort = () => {
      const err = tx.error;
      db.close();
      reject(storageErrorMessage(err, "Media save was aborted by the browser."));
    };
  });
}

export async function listMediaAssets(
  kind?: MediaAssetMeta["kind"]
): Promise<MediaAssetMeta[]> {
  if (!hasIndexedDb()) return [];
  const db = await openVaultDb();

  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_MEDIA, "readonly");
    const store = tx.objectStore(STORE_MEDIA);
    const req = store.getAll();

    req.onsuccess = () => {
      db.close();
      const rows = (req.result as StoredMediaRecord[])
        .filter((item) => (!kind ? true : item.kind === kind))
        .map(({ id, kind: itemKind, name, mimeType, size, createdAt }) => ({
          id,
          kind: itemKind,
          name,
          mimeType,
          size,
          createdAt,
        }))
        .sort((a, b) => b.createdAt - a.createdAt);
      resolve(rows);
    };

    req.onerror = () => {
      db.close();
      reject(req.error ?? new Error("Could not read local media vault."));
    };
  });
}

export async function getMediaAssetBlobUrl(
  id: string
): Promise<{ url: string; mimeType: string; name: string } | null> {
  if (!hasIndexedDb()) return null;
  const db = await openVaultDb();

  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_MEDIA, "readonly");
    const store = tx.objectStore(STORE_MEDIA);
    const req = store.get(id);

    req.onsuccess = () => {
      db.close();
      const record = req.result as StoredMediaRecord | undefined;
      if (!record) {
        resolve(null);
        return;
      }
      const url = URL.createObjectURL(record.blob);
      resolve({ url, mimeType: record.mimeType, name: record.name });
    };

    req.onerror = () => {
      db.close();
      reject(req.error ?? new Error("Could not load media asset."));
    };
  });
}

export async function deleteMediaAsset(id: string): Promise<void> {
  if (!hasIndexedDb()) return;
  const db = await openVaultDb();

  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_MEDIA, "readwrite");
    tx.objectStore(STORE_MEDIA).delete(id);
    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error ?? new Error("Could not delete media asset."));
    };
  });
}

const ACTIVE_CUSTOM_FONT_ID = "active-custom-amoretti";

export async function saveAndApplyCustomFont(file: File): Promise<CustomFontMeta> {
  const db = await openVaultDb();
  const buffer = await file.arrayBuffer();
  const ext = file.name.split(".").pop()?.toLowerCase() ?? "woff2";

  const meta: CustomFontMeta = {
    id: ACTIVE_CUSTOM_FONT_ID,
    name: file.name.replace(/\.[^/.]+$/, ""),
    fileName: file.name,
    formatHint: ext,
    size: file.size,
    createdAt: Date.now(),
  };

  await registerFontFaceBuffer(buffer);

  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_FONTS, "readwrite");
    const record: StoredFontRecord = { ...meta, buffer };
    tx.objectStore(STORE_FONTS).put(record);
    tx.oncomplete = () => {
      db.close();
      resolve(meta);
    };
    tx.onerror = () => {
      const err = tx.error;
      db.close();
      reject(storageErrorMessage(err, "Could not store custom font in browser vault."));
    };
    tx.onabort = () => {
      const err = tx.error;
      db.close();
      reject(storageErrorMessage(err, "Font save was aborted by the browser."));
    };
  });
}

export async function hydrateStoredCustomFont(): Promise<CustomFontMeta | null> {
  if (!hasIndexedDb()) return null;
  const db = await openVaultDb();

  const record = await new Promise<StoredFontRecord | null>((resolve, reject) => {
    const tx = db.transaction(STORE_FONTS, "readonly");
    const req = tx.objectStore(STORE_FONTS).get(ACTIVE_CUSTOM_FONT_ID);
    req.onsuccess = () => {
      db.close();
      resolve((req.result as StoredFontRecord | undefined) ?? null);
    };
    req.onerror = () => {
      db.close();
      reject(req.error ?? new Error("Failed to read stored custom font."));
    };
  });

  if (!record) return null;
  await registerFontFaceBuffer(record.buffer);
  return {
    id: record.id,
    name: record.name,
    fileName: record.fileName,
    formatHint: record.formatHint,
    size: record.size,
    createdAt: record.createdAt,
  };
}

export async function clearStoredCustomFont(): Promise<void> {
  if (!hasIndexedDb()) return;
  const db = await openVaultDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_FONTS, "readwrite");
    tx.objectStore(STORE_FONTS).delete(ACTIVE_CUSTOM_FONT_ID);
    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error ?? new Error("Failed to delete custom font."));
    };
  });
}

async function registerFontFaceBuffer(buffer: ArrayBuffer): Promise<void> {
  if (typeof window === "undefined" || typeof FontFace === "undefined") return;
  const fontFace = new FontFace("AmorettiUploaded", buffer, {
    weight: "100 900",
    style: "normal",
    display: "swap",
  });
  const loaded = await fontFace.load();
  // Remove previous uploaded face if re-uploading
  for (const face of document.fonts) {
    if (face.family === "AmorettiUploaded") {
      document.fonts.delete(face);
    }
  }
  document.fonts.add(loaded);
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
