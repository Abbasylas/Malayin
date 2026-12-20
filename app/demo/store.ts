"use client";
/**
 * BrowserDemoRepository: the mock workspace lives in this browser only.
 *  - IndexedDB "workspace" holds the versioned state, "blobs" holds uploaded demo images.
 *  - In-memory cache feeds React synchronously; writes are persisted asynchronously.
 *  - Commands are validated by the stateless /api/demo/command handler (or locally on file:).
 *  - BroadcastChannel + revision checks coordinate tabs of the same origin.
 * It never touches the publisher's systems. A future database adapter can implement the same
 * load / commit(expectedRevision) / reset contract.
 */
import { useEffect, useState, useSyncExternalStore } from "react";
import { apply, seed, type Demo, type Command } from "./domain";

const DB = "malayin-demo";
const LEGACY_KEY = "malayin-mvp-v1";
const initial = seed();
let cached: Demo = initial;
let loaded = false;
let loading: Promise<void> | null = null;
const listeners = new Set<() => void>();
let channel: BroadcastChannel | null = null;

function publish() {
  for (const f of listeners) f();
}

function open(): Promise<IDBDatabase | null> {
  return new Promise((resolve) => {
    try {
      if (typeof indexedDB === "undefined") return resolve(null);
      const req = indexedDB.open(DB, 1);
      req.onupgradeneeded = () => {
        req.result.createObjectStore("workspace");
        req.result.createObjectStore("blobs");
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
      req.onblocked = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

function request<T>(db: IDBDatabase, store: string, mode: IDBTransactionMode, run: (s: IDBObjectStore) => IDBRequest<T>): Promise<T | undefined> {
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(store, mode);
      const r = run(tx.objectStore(store));
      r.onsuccess = () => resolve(r.result);
      r.onerror = () => resolve(undefined);
      tx.onabort = () => resolve(undefined);
    } catch {
      resolve(undefined);
    }
  });
}

let dbPromise: Promise<IDBDatabase | null> | null = null;
const db = () => (dbPromise ??= open());

async function persist(state: Demo) {
  const d = await db();
  if (d) await request(d, "workspace", "readwrite", (s) => s.put(state, "state"));
}

async function readState(): Promise<Demo | undefined> {
  const d = await db();
  const stored = d ? await request<Demo>(d, "workspace", "readonly", (s) => s.get("state")) : undefined;
  if (stored && typeof stored.version === "number" && stored.products && Array.isArray(stored.orders)) return stored;
  // One-time migration of the first prototype's localStorage workspace.
  try {
    const old = localStorage.getItem(LEGACY_KEY);
    if (old) {
      const parsed = JSON.parse(old) as Demo;
      if (parsed && Array.isArray(parsed.orders)) {
        await persist(parsed);
        localStorage.removeItem(LEGACY_KEY);
        return parsed;
      }
    }
  } catch {}
  return undefined;
}

/** Rehydrate after mount. Server render and first paint always use the seed. */
export function loadDemo(): Promise<void> {
  if (typeof window === "undefined") return Promise.resolve();
  return (loading ??= (async () => {
    const stored = await readState();
    if (stored) cached = stored;
    loaded = true;
    try {
      channel = new BroadcastChannel(DB);
      channel.onmessage = async () => {
        const next = await readState();
        if (next && next.version !== cached.version) {
          cached = next;
          publish();
        }
      };
    } catch {}
    publish();
  })());
}

function subscribe(f: () => void) {
  listeners.add(f);
  void loadDemo();
  return () => {
    listeners.delete(f);
  };
}

export function useDemo(): Demo {
  return useSyncExternalStore(subscribe, () => cached, () => initial);
}

/** True once the saved workspace has replaced the seed. */
export function useDemoReady(): boolean {
  return useSyncExternalStore(subscribe, () => loaded, () => false);
}

export class StorageError extends Error {}
export class StaleError extends Error {}

/**
 * Atomic compare-and-write: one readwrite transaction reads the stored revision, compares it with the
 * revision the command was computed from, and writes the result. IndexedDB serialises readwrite
 * transactions across tabs, so two tabs can never both win. Resolves only on transaction completion.
 */
async function commit(expected: number, next: Demo): Promise<void> {
  const d = await db();
  if (!d) throw new StorageError("Browser storage is unavailable, so nothing was saved.");
  await new Promise<void>((resolve, reject) => {
    let stale = false;
    try {
      const tx = d.transaction("workspace", "readwrite");
      const store = tx.objectStore("workspace");
      const get = store.get("state");
      get.onsuccess = () => {
        const current = get.result as Demo | undefined;
        const have = current && typeof current.version === "number" ? current.version : expected;
        if (have !== expected) {
          stale = true;
          tx.abort();
          return;
        }
        store.put(next, "state");
      };
      tx.oncomplete = () => resolve();
      tx.onabort = () =>
        reject(
          stale
            ? new StaleError("Demo changed in another tab.")
            : new StorageError(tx.error?.name === "QuotaExceededError" ? "Browser storage is full, so nothing was saved." : "Browser storage refused the save."),
        );
      tx.onerror = () => {};
    } catch {
      reject(new StorageError("Browser storage refused the save."));
    }
  });
}

let queue: Promise<unknown> = Promise.resolve();

/** Commands run one at a time per tab (so double clicks cannot interleave) and retry on cross-tab conflicts. */
export function command(c: Command, admin = false): Promise<Demo> {
  const run = queue.then(() => attempt(c, admin));
  queue = run.catch(() => {});
  return run;
}

async function attempt(c: Command, admin: boolean): Promise<Demo> {
  await loadDemo();
  for (let tries = 0; tries < 4; tries++) {
    const latest = await readState();
    if (latest && latest.version > cached.version) {
      cached = latest;
      publish();
    }
    const state = cached;
    let next: Demo;
    if (location.protocol === "file:") {
      next = apply(state, c, admin);
    } else {
      const res = await fetch("/api/demo/command", {
        method: "POST",
        headers: { "content-type": "application/json" },
        // The cookie proves the administrator; the flag says this action is an administrator action,
        // so a signed-in administrator who browses as a customer in the same browser is still a customer.
        body: JSON.stringify({ state, command: c, admin }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw Error(data.error || "Action failed");
      next = data.state;
    }
    try {
      await commit(state.version, next);
    } catch (e) {
      if (e instanceof StaleError) {
        const fresh = await readState();
        if (fresh) cached = fresh;
        publish();
        continue; // recompute against the other tab's result; stock errors surface from the server rules
      }
      throw e;
    }
    cached = next;
    publish();
    try {
      channel?.postMessage(next.version);
    } catch {}
    return next;
  }
  throw new StaleError("Demo changed in another tab. Please retry.");
}

/* ---------- Demo images (IndexedDB blobs) ---------- */
const MAX_BYTES = 6 * 1024 * 1024;
const TYPES = ["image/png", "image/jpeg", "image/webp"];

/** Validate, downscale and store an uploaded image. Returns an "idb:<id>" reference. */
export async function saveImage(file: File, maxEdge = 2000): Promise<string> {
  if (!TYPES.includes(file.type)) throw Error("Use a PNG, JPEG or WebP image.");
  if (file.size > MAX_BYTES) throw Error("Image is larger than 6 MB.");
  const bitmap = await createImageBitmap(file).catch(() => null);
  if (!bitmap || bitmap.width < 64 || bitmap.height < 64) throw Error("Image could not be read or is too small.");
  const scale = Math.min(1, maxEdge / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  const blob: Blob | null = await new Promise((r) => canvas.toBlob(r, "image/webp", 0.86));
  if (!blob) throw Error("Image could not be compressed.");
  const id = "idb:" + crypto.randomUUID().replace(/-/g, "").slice(0, 24);
  const d = await db();
  if (!d) throw Error("This browser cannot store images.");
  await request(d, "blobs", "readwrite", (s) => s.put(blob, id));
  return id;
}

const urls = new Map<string, string>();
async function blobUrl(id: string): Promise<string | undefined> {
  const known = urls.get(id);
  if (known) return known;
  const d = await db();
  const blob = d ? await request<Blob>(d, "blobs", "readonly", (s) => s.get(id)) : undefined;
  if (!blob) return undefined;
  const url = URL.createObjectURL(blob);
  urls.set(id, url);
  return url;
}

/** Resolve a stored media reference to a usable URL. Static paths pass through immediately. */
export function useMediaUrl(ref: string | undefined): string | undefined {
  const [resolved, setResolved] = useState<{ ref: string; url?: string }>();
  useEffect(() => {
    if (!ref?.startsWith("idb:")) return;
    let live = true;
    void blobUrl(ref).then((url) => live && setResolved({ ref, url }));
    return () => {
      live = false;
    };
  }, [ref]);
  if (!ref) return undefined;
  if (!ref.startsWith("idb:")) return ref;
  return resolved?.ref === ref ? resolved.url : undefined;
}
