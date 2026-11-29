import { uploadItem } from "./uploadSession";

const DB_NAME = "photobooth";
const STORE = "pending";

function openDb() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE, { keyPath: "id" });
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

// Run one operation inside a transaction
async function run(mode, operation) {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, mode);
    const request = operation(tx.objectStore(STORE));
    tx.oncomplete = () => {
      db.close();
      resolve(request?.result);
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error);
    };
    tx.onabort = () => {
      db.close();
      reject(tx.error);
    };
  });
}

export const enqueue = (item) => run("readwrite", (s) => s.put(item));
const remove = (id) => run("readwrite", (s) => s.delete(id));
export const listPending = () => run("readonly", (s) => s.getAll());
export const pendingCount = () => run("readonly", (s) => s.count());
export const isPending = async (id) => (await run("readonly", (s) => s.get(id))) !== undefined;

async function doFlush() {
  const items = ((await listPending()) ?? []).sort((a, b) => a.createdAt - b.createdAt);
  for (const item of items) {
    try {
      await uploadItem(item);
      await remove(item.id);
    } catch (err) {
      // Keep it in the queue and try again on the next round
      console.warn("Upload will retry:", item.id, err.message ?? err);
    }
  }
}

// Only one flush runs at a time. If someone asks while one is running,
// it runs once more afterwards so newly added items are included.
let running = null;
let again = false;

export function flushQueue() {
  if (running) {
    again = true;
    return running;
  }
  running = (async () => {
    do {
      again = false;
      await doFlush();
    } while (again);
  })().finally(() => {
    running = null;
  });
  return running;
}