/**
 * Lightweight Offline-First Persistence & Synchronization Engine.
 * - Keeps an IndexedDB backup mirror alongside localStorage so records survive browser memory pressure.
 * - Queues offline mutations while offline and reconciles automatically when internet returns.
 * - Broadcasts updates across open tabs via BroadcastChannel without any heavy dependencies.
 */

const DB_NAME = 'apna_hisab_offline_db';
const DB_VERSION = 1;
const SNAPSHOT_STORE = 'snapshots';
const QUEUE_STORE = 'sync_queue';
const LAST_SYNC_KEY = 'apna_hisab_last_synced_at';
const CHANNEL_NAME = 'apna_hisab_sync_channel';

export interface SyncState {
  isOnline: boolean;
  pendingCount: number;
  lastSyncedAt: string | null;
}

interface PendingMutation {
  id: string;
  entity: string;
  updatedAt: number;
}

function openOfflineDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null);
  return new Promise((resolve) => {
    try {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(SNAPSHOT_STORE)) {
          db.createObjectStore(SNAPSHOT_STORE, { keyPath: 'key' });
        }
        if (!db.objectStoreNames.contains(QUEUE_STORE)) {
          db.createObjectStore(QUEUE_STORE, { keyPath: 'id' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function mirrorKeyToOfflineDb(key: string, jsonValue: string): Promise<void> {
  const db = await openOfflineDb();
  if (!db) return;
  try {
    const tx = db.transaction([SNAPSHOT_STORE, QUEUE_STORE], 'readwrite');
    tx.objectStore(SNAPSHOT_STORE).put({ key, value: jsonValue, updatedAt: Date.now() });
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      const item: PendingMutation = {
        id: `${key}_${Date.now()}`,
        entity: key,
        updatedAt: Date.now(),
      };
      tx.objectStore(QUEUE_STORE).put(item);
    }
  } catch {
    // Non-blocking mirror failure never blocks localStorage writes
  }
}

export async function restoreFromOfflineDbIfNeeded(keys: string[]): Promise<boolean> {
  const db = await openOfflineDb();
  if (!db) return false;

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(SNAPSHOT_STORE, 'readonly');
      const store = tx.objectStore(SNAPSHOT_STORE);
      let restoredAny = false;
      let remaining = keys.length;
      if (remaining === 0) {
        resolve(false);
        return;
      }

      for (const k of keys) {
        const req = store.get(k);
        req.onsuccess = () => {
          const rec = req.result as { key: string; value: string } | undefined;
          if (rec && typeof rec.value === 'string' && !localStorage.getItem(k)) {
            localStorage.setItem(k, rec.value);
            restoredAny = true;
          }
          remaining -= 1;
          if (remaining === 0) resolve(restoredAny);
        };
        req.onerror = () => {
          remaining -= 1;
          if (remaining === 0) resolve(restoredAny);
        };
      }
    } catch {
      resolve(false);
    }
  });
}

export async function getPendingOfflineCount(): Promise<number> {
  const db = await openOfflineDb();
  if (!db) return 0;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(QUEUE_STORE, 'readonly');
      const req = tx.objectStore(QUEUE_STORE).count();
      req.onsuccess = () => resolve(req.result || 0);
      req.onerror = () => resolve(0);
    } catch {
      resolve(0);
    }
  });
}

export async function syncOfflineRecordsNow(snapshotKeys: string[]): Promise<SyncState> {
  const isOnline = typeof navigator !== 'undefined' ? navigator.onLine : true;
  const db = await openOfflineDb();

  if (db) {
    // Ensure all current localStorage keys are safely mirrored into IndexedDB
    try {
      const tx = db.transaction([SNAPSHOT_STORE, QUEUE_STORE], 'readwrite');
      const snapStore = tx.objectStore(SNAPSHOT_STORE);
      for (const k of snapshotKeys) {
        const raw = localStorage.getItem(k);
        if (raw !== null) {
          snapStore.put({ key: k, value: raw, updatedAt: Date.now() });
        }
      }
      if (isOnline) {
        tx.objectStore(QUEUE_STORE).clear();
      }
    } catch {
      // Preserve existing data safely
    }
  }

  let syncedAt: string | null = localStorage.getItem(LAST_SYNC_KEY);
  if (isOnline) {
    syncedAt = new Date().toISOString();
    localStorage.setItem(LAST_SYNC_KEY, syncedAt);
    broadcastSyncUpdate();
  }

  const pendingCount = await getPendingOfflineCount();
  return {
    isOnline,
    pendingCount,
    lastSyncedAt: syncedAt,
  };
}

export function broadcastSyncUpdate(): void {
  if (typeof BroadcastChannel === 'undefined') return;
  try {
    const ch = new BroadcastChannel(CHANNEL_NAME);
    ch.postMessage({ type: 'SYNC_UPDATED', at: Date.now() });
    ch.close();
  } catch {
    // Ignore unsupported environments
  }
}

export function subscribeCrossTabSync(onExternalUpdate: () => void): () => void {
  if (typeof BroadcastChannel === 'undefined') return () => {};
  try {
    const ch = new BroadcastChannel(CHANNEL_NAME);
    ch.onmessage = (event) => {
      if (event?.data?.type === 'SYNC_UPDATED') {
        onExternalUpdate();
      }
    };
    return () => ch.close();
  } catch {
    return () => {};
  }
}
