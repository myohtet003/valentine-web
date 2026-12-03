import type { User } from "@supabase/supabase-js";
import type { CoupleSnapshot } from "./context";

const projectUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
export const cacheScope = projectUrl ? new URL(projectUrl).hostname : "local";
export const authStorageKey = `sb-${cacheScope.split(".")[0]}-auth-token`;
const databaseName = "our-little-world-offline-v1";
const invalidations = new Map<string, number>();

export function readStoredUser(): User | null {
  if (!projectUrl) return null;
  try {
    const session = JSON.parse(localStorage.getItem(authStorageKey) ?? "null");
    return session?.user && typeof session.user.id === "string" ? session.user as User : null;
  } catch { return null; }
}

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(databaseName, 1);
    request.onupgradeneeded = () => request.result.createObjectStore("snapshots");
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
    request.onblocked = () => reject(new Error("Offline storage is unavailable."));
  });
}

export interface SavedSnapshot {
  snapshot: CoupleSnapshot;
  savedAt: string;
}

export async function loadOfflineSnapshot(userId: string): Promise<SavedSnapshot | null> {
  try {
    const database = await openDatabase();
    return await new Promise((resolve) => {
      const transaction = database.transaction("snapshots", "readonly");
      const request = transaction.objectStore("snapshots").get(`${cacheScope}:${userId}`);
      request.onsuccess = () => {
        const record = request.result as SavedSnapshot | undefined;
        const couple = record?.snapshot?.couple;
        resolve(couple && [couple.partner_a, couple.partner_b].includes(userId) && Array.isArray(record?.snapshot.messages) && Array.isArray(record?.snapshot.events) && record?.snapshot.score ? record : null);
      };
      request.onerror = () => resolve(null);
      transaction.oncomplete = () => database.close();
      transaction.onabort = () => { database.close(); resolve(null); };
    });
  } catch { return null; }
}

export async function saveOfflineSnapshot(userId: string, record: SavedSnapshot) {
  const key = `${cacheScope}:${userId}`;
  const generation = invalidations.get(key) ?? 0;
  const database = await openDatabase();
  if (generation !== (invalidations.get(key) ?? 0)) { database.close(); return; }
  await new Promise<void>((resolve, reject) => {
    const transaction = database.transaction("snapshots", "readwrite");
    transaction.objectStore("snapshots").put(record, key);
    transaction.oncomplete = () => { database.close(); resolve(); };
    transaction.onerror = () => { database.close(); reject(transaction.error); };
    transaction.onabort = () => { database.close(); reject(transaction.error); };
  });
}

export async function clearOfflineSnapshot(userId: string) {
  const key = `${cacheScope}:${userId}`;
  invalidations.set(key, (invalidations.get(key) ?? 0) + 1);
  try {
    localStorage.removeItem(draftKey(userId));
    const database = await openDatabase();
    await new Promise<void>((resolve) => {
      const transaction = database.transaction("snapshots", "readwrite");
      transaction.objectStore("snapshots").delete(key);
      transaction.oncomplete = () => { database.close(); resolve(); };
      transaction.onabort = transaction.onerror = () => { database.close(); resolve(); };
    });
  } catch { return; }
}

export function draftKey(userId: string) {
  return `love-draft:${cacheScope}:${userId}`;
}
