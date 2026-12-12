import type { StandardLegalFormat } from "../types/practice";

const DB_NAME = "KokaneChamberDB";
const STORE_NAME = "custom_standard_formats";
const DB_VERSION = 1;

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof window === "undefined" || !window.indexedDB) {
      reject(new Error("IndexedDB not supported"));
      return;
    }

    const request = window.indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = (event: any) => {
      const db = event.target.result as IDBDatabase;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: "id" });
      }
    };

    request.onsuccess = (event: any) => {
      resolve(event.target.result);
    };

    request.onerror = (event: any) => {
      reject(event.target.error);
    };
  });
}

export async function idbSaveCustomFormat(format: StandardLegalFormat): Promise<void> {
  try {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readwrite");
      const store = tx.objectStore(STORE_NAME);
      const request = store.put(format);
      request.onsuccess = () => resolve();
      request.onerror = (e: any) => reject(e.target.error);
    });
  } catch (err) {
    console.warn("IndexedDB save failed, falling back to localStorage", err);
    try {
      const existingStr = localStorage.getItem("kokane_custom_standard_formats");
      const existing: StandardLegalFormat[] = existingStr ? JSON.parse(existingStr) : [];
      const updated = [format, ...existing.filter((f) => f.id !== format.id)];
      localStorage.setItem("kokane_custom_standard_formats", JSON.stringify(updated));
    } catch {
      // ignore
    }
  }
}

export async function idbGetAllCustomFormats(): Promise<StandardLegalFormat[]> {
  try {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readonly");
      const store = tx.objectStore(STORE_NAME);
      const request = store.getAll();
      request.onsuccess = () => resolve(request.result || []);
      request.onerror = (e: any) => reject(e.target.error);
    });
  } catch (err) {
    console.warn("IndexedDB getAll failed, falling back to localStorage", err);
    try {
      const existingStr = localStorage.getItem("kokane_custom_standard_formats");
      return existingStr ? JSON.parse(existingStr) : [];
    } catch {
      return [];
    }
  }
}

export async function idbDeleteCustomFormat(id: string): Promise<void> {
  try {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readwrite");
      const store = tx.objectStore(STORE_NAME);
      const request = store.delete(id);
      request.onsuccess = () => resolve();
      request.onerror = (e: any) => reject(e.target.error);
    });
  } catch (err) {
    console.warn("IndexedDB delete failed", err);
  }
}
