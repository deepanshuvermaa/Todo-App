/**
 * Local-first sync, following the LIFE pattern (IndexedDB first, Cloudflare second):
 *
 *   edit → IndexedDB (instant, works offline) → debounced push to /api/canvas
 *   pull: GET /api/canvas?since=… lists drawings changed elsewhere; scenes load when opened
 *
 * Saves are merged element by element on the server, so two devices (or a
 * device and a live collaborator) never overwrite each other. Drawings never
 * enter the /api/sync workspace blob: one image-heavy drawing would bloat the
 * blob every device downloads every 15 seconds.
 */
import { ApiError, canvasApi } from "./api";
import { cloudSession, currentOwnerId } from "./config";
import { canvasDb, kvGet, kvSet, type LocalDrawing, type LocalFile, type LocalScene } from "./db";
import { mergeElements, type SyncElement } from "./shared/merge";
import {
  LOCAL_APP_STATE_KEYS,
  SHARED_APP_STATE_KEYS,
  extractFileIds,
  extractSearchText,
  liveElements,
  pickKeys,
  type DrawingMetaDTO,
} from "./shared/sceneInfo";

const PUSH_DELAY_MS = 3000;
const POLL_INTERVAL_MS = 30_000;
const OPEN_TIMEOUT_MS = 5000;

// ── Sync status (for the UI) ───────────────────────────────────────────────
export type SyncStatus = "local" | "idle" | "syncing" | "offline" | "error";
let status: SyncStatus = cloudSession() ? "idle" : "local";
const statusListeners = new Set<() => void>();

function setStatus(next: SyncStatus): void {
  if (next === status) return;
  status = next;
  statusListeners.forEach((l) => l());
}
export const getSyncStatus = (): SyncStatus => status;
export function subscribeSyncStatus(listener: () => void): () => void {
  statusListeners.add(listener);
  return () => statusListeners.delete(listener);
}

// ── Events for an open editor ──────────────────────────────────────────────
export interface RemoteSceneDetail {
  id: string;
  elements: SyncElement[];
  appState: Record<string, unknown>;
}
export const canvasEvents = new EventTarget();
const emit = (type: "remote-scene" | "remote-changed" | "purged", detail: unknown) =>
  canvasEvents.dispatchEvent(new CustomEvent(type, { detail }));

// ── Helpers ────────────────────────────────────────────────────────────────
const nowIso = () => new Date().toISOString();

export async function blobToDataURL(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

export function dataURLToBlob(dataURL: string): Blob {
  const comma = dataURL.indexOf(",");
  const header = dataURL.slice(5, comma);
  const mime = header.split(";")[0] || "application/octet-stream";
  const data = dataURL.slice(comma + 1);
  if (header.includes(";base64")) {
    const bin = atob(data);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new Blob([bytes], { type: mime });
  }
  return new Blob([decodeURIComponent(data)], { type: mime });
}

function blankDrawing(id: string, ownerId: string, title: string): LocalDrawing {
  const now = nowIso();
  return {
    id,
    ownerId,
    title,
    createdAt: now,
    updatedAt: now,
    deletedAt: null,
    elementCount: 0,
    searchText: "",
    serverVersion: 0,
    remoteVersion: 0,
    dirty: 1,
    metaDirty: 0,
    pendingPurge: 0,
    localRev: 0,
    hasScene: 1,
    thumbnail: null,
    thumbDirty: 0,
    thumbSyncedAt: null,
  };
}

function fromRemote(meta: DrawingMetaDTO, ownerId: string): LocalDrawing {
  return {
    ...blankDrawing(meta.id, ownerId, meta.title),
    createdAt: meta.createdAt,
    updatedAt: meta.updatedAt,
    deletedAt: meta.deletedAt,
    elementCount: meta.elementCount,
    searchText: meta.searchText,
    remoteVersion: meta.version,
    dirty: 0,
    hasScene: 0,
  };
}

export interface FileLike {
  id: string;
  mimeType: string;
  dataURL: string;
  created: number;
}

async function storeNewFiles(files: Record<string, FileLike> | FileLike[], ownerId: string, uploaded: 0 | 1): Promise<void> {
  const list = Array.isArray(files) ? files : Object.values(files);
  if (!list.length) return;
  const existing = await canvasDb.files.bulkGet(list.map((f) => f.id));
  const fresh: LocalFile[] = list
    .filter((f, i) => !existing[i] && typeof f.dataURL === "string")
    .map((f) => ({ id: f.id, ownerId, mimeType: f.mimeType, dataURL: f.dataURL, created: f.created ?? Date.now(), uploaded }));
  if (fresh.length) await canvasDb.files.bulkPut(fresh);
}

// ── Local operations (used by the UI) ──────────────────────────────────────
export async function createDrawing(init?: {
  title?: string;
  elements?: readonly SyncElement[];
  appState?: Record<string, unknown>;
  files?: Record<string, FileLike> | FileLike[];
}): Promise<string> {
  const id = crypto.randomUUID();
  const ownerId = currentOwnerId();
  const elements = [...(init?.elements ?? [])];
  const drawing: LocalDrawing = {
    ...blankDrawing(id, ownerId, init?.title?.trim() || "Untitled"),
    elementCount: liveElements(elements).length,
    searchText: extractSearchText(elements),
  };
  await canvasDb.transaction("rw", canvasDb.drawings, canvasDb.scenes, canvasDb.files, async () => {
    await canvasDb.drawings.add(drawing);
    await canvasDb.scenes.put({ id, elements, appState: pickKeys(init?.appState, LOCAL_APP_STATE_KEYS) });
    if (init?.files) await storeNewFiles(init.files, ownerId, 0);
  });
  schedulePush(id, 0);
  return id;
}

export async function saveSceneLocal(
  id: string,
  elements: readonly SyncElement[],
  appState: Record<string, unknown>,
  files: Record<string, FileLike>,
): Promise<void> {
  const drawing = await canvasDb.drawings.get(id);
  if (!drawing) return;
  await canvasDb.transaction("rw", canvasDb.drawings, canvasDb.scenes, canvasDb.files, async () => {
    await canvasDb.scenes.put({ id, elements: [...elements], appState: pickKeys(appState, LOCAL_APP_STATE_KEYS) });
    await storeNewFiles(files, drawing.ownerId, 0);
    await canvasDb.drawings.update(id, {
      updatedAt: nowIso(),
      dirty: 1,
      hasScene: 1,
      localRev: drawing.localRev + 1,
      elementCount: liveElements(elements).length,
      searchText: extractSearchText(elements),
    });
  });
  schedulePush(id);
}

export async function saveThumbnailLocal(id: string, blob: Blob): Promise<void> {
  await canvasDb.drawings.update(id, { thumbnail: blob, thumbDirty: 1 });
  schedulePush(id);
}

async function updateMeta(id: string, changes: Partial<LocalDrawing>): Promise<void> {
  await canvasDb.drawings.update(id, { ...changes, metaDirty: 1, updatedAt: nowIso() });
  schedulePush(id, 0);
}

export const renameDrawing = (id: string, title: string) => updateMeta(id, { title: title.trim() || "Untitled" });
export const trashDrawing = (id: string) => updateMeta(id, { deletedAt: nowIso() });
export const restoreDrawing = (id: string) => updateMeta(id, { deletedAt: null });

export async function purgeDrawing(id: string): Promise<void> {
  const drawing = await canvasDb.drawings.get(id);
  if (!drawing) return;
  if (drawing.serverVersion === 0 && drawing.remoteVersion === 0) {
    await removeLocal(id);
    return;
  }
  await canvasDb.drawings.update(id, { pendingPurge: 1 });
  schedulePush(id, 0);
}

async function removeLocal(id: string): Promise<void> {
  await canvasDb.transaction("rw", canvasDb.drawings, canvasDb.scenes, async () => {
    await canvasDb.drawings.delete(id);
    await canvasDb.scenes.delete(id);
  });
}

export async function duplicateDrawing(id: string): Promise<string | null> {
  const loaded = await loadDrawing(id);
  if (!loaded) return null;
  return createDrawing({
    title: `${loaded.drawing.title} (copy)`,
    elements: loaded.scene.elements,
    appState: loaded.scene.appState,
    files: loaded.files,
  });
}

// ── Opening a drawing ──────────────────────────────────────────────────────
function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return new Promise((resolve, reject) => {
    const t = setTimeout(() => reject(new ApiError(0, "Timed out")), ms);
    promise.then(
      (v) => (clearTimeout(t), resolve(v)),
      (e) => (clearTimeout(t), reject(e)),
    );
  });
}

/** Pulls the server copy of one drawing and merges it into the local one. */
export async function refreshFromServer(id: string): Promise<LocalScene | null> {
  const session = cloudSession();
  if (!session) return null;
  const { drawing: meta, scene } = await canvasApi.get(id);
  return canvasDb.transaction("rw", canvasDb.drawings, canvasDb.scenes, async () => {
    const local = await canvasDb.drawings.get(id);
    const localScene = await canvasDb.scenes.get(id);
    const elements = localScene ? mergeElements(localScene.elements, scene.elements).elements : scene.elements;
    const appState = { ...(localScene?.appState ?? {}), ...scene.appState };
    const next: LocalScene = { id, elements, appState };
    await canvasDb.scenes.put(next);
    const base = local ?? fromRemote(meta, session.id);
    await canvasDb.drawings.put({
      ...base,
      title: base.metaDirty ? base.title : meta.title,
      deletedAt: base.metaDirty ? base.deletedAt : meta.deletedAt,
      serverVersion: meta.version,
      remoteVersion: Math.max(base.remoteVersion, meta.version),
      hasScene: 1,
      elementCount: liveElements(elements).length,
      searchText: extractSearchText(elements),
    });
    return next;
  });
}

export interface LoadedDrawing {
  drawing: LocalDrawing;
  scene: LocalScene;
  files: LocalFile[];
}

export async function loadDrawing(id: string): Promise<LoadedDrawing | null> {
  if (cloudSession() && navigator.onLine) {
    try {
      await withTimeout(refreshFromServer(id), OPEN_TIMEOUT_MS);
    } catch (err) {
      // 404: local-only (never synced) or someone else's id. Anything else: work offline.
      if (!(err instanceof ApiError)) console.warn("[canvas] refresh failed", err);
    }
  }
  const drawing = await canvasDb.drawings.get(id);
  if (!drawing || drawing.pendingPurge) return null;
  const scene = (await canvasDb.scenes.get(id)) ?? { id, elements: [], appState: {} };
  const ids = extractFileIds(scene.elements);
  const files = (await canvasDb.files.bulkGet(ids)).filter((f): f is LocalFile => !!f);
  return { drawing, scene, files };
}

/** Downloads images this device does not have yet. */
export async function fetchMissingFiles(
  fileIds: readonly string[],
  fetcher: (fileId: string) => Promise<Blob> = canvasApi.getFile,
  ownerId = currentOwnerId(),
): Promise<LocalFile[]> {
  const existing = await canvasDb.files.bulkGet([...fileIds]);
  const missing = fileIds.filter((_, i) => !existing[i]);
  const got: LocalFile[] = [];
  await Promise.all(
    missing.map(async (fileId) => {
      try {
        const blob = await fetcher(fileId);
        const file: LocalFile = {
          id: fileId,
          ownerId,
          mimeType: blob.type || "image/png",
          dataURL: await blobToDataURL(blob),
          created: Date.now(),
          uploaded: 1,
        };
        await canvasDb.files.put(file);
        got.push(file);
      } catch {
        /* not uploaded yet, or offline: try again later */
      }
    }),
  );
  return got;
}

/**
 * Saves images the editor holds that are not stored yet, then uploads every
 * image the scene uses. Used during live sessions so collaborators can load a
 * pasted image right away instead of after the next autosave.
 */
export async function storeAndUploadFiles(elements: readonly SyncElement[], files: Record<string, FileLike>): Promise<string[]> {
  if (!cloudSession()) return [];
  await storeNewFiles(files, currentOwnerId(), 0);
  return uploadPendingFiles(elements);
}

/** Uploads the images a scene uses that the server does not have yet. */
export async function uploadPendingFiles(
  elements: readonly SyncElement[],
  upload: (fileId: string, blob: Blob) => Promise<unknown> = canvasApi.putFile,
): Promise<string[]> {
  const ids = extractFileIds(elements);
  const rows = await canvasDb.files.bulkGet(ids);
  const uploaded: string[] = [];
  for (const row of rows) {
    if (!row || row.uploaded) continue;
    await upload(row.id, dataURLToBlob(row.dataURL));
    await canvasDb.files.update(row.id, { uploaded: 1 });
    uploaded.push(row.id);
  }
  return uploaded;
}

// ── Push ───────────────────────────────────────────────────────────────────
const pushTimers = new Map<string, ReturnType<typeof setTimeout>>();
const pushChains = new Map<string, Promise<void>>();

export function schedulePush(id: string, delay = PUSH_DELAY_MS): void {
  if (!cloudSession()) return;
  clearTimeout(pushTimers.get(id));
  pushTimers.set(
    id,
    setTimeout(() => {
      pushTimers.delete(id);
      void pushDrawing(id).catch(() => {});
    }, delay),
  );
}

/** Pushes one drawing now. Calls for the same drawing run one after another. */
export function pushDrawing(id: string): Promise<void> {
  const previous = pushChains.get(id) ?? Promise.resolve();
  const next = previous.catch(() => {}).then(() => pushNow(id));
  pushChains.set(id, next);
  void next.finally(() => {
    if (pushChains.get(id) === next) pushChains.delete(id);
  }).catch(() => {});
  return next;
}

async function pushNow(id: string): Promise<void> {
  const session = cloudSession();
  if (!session || !navigator.onLine) return;
  const drawing = await canvasDb.drawings.get(id);
  if (!drawing || drawing.ownerId !== session.id) return;

  setStatus("syncing");
  try {
    if (drawing.pendingPurge) {
      try {
        await canvasApi.purge(id);
      } catch (err) {
        if (!(err instanceof ApiError && err.status === 404)) throw err;
      }
      await removeLocal(id);
      setStatus("idle");
      return;
    }

    if (drawing.hasScene && (drawing.dirty || drawing.serverVersion === 0)) {
      const scene = await canvasDb.scenes.get(id);
      if (scene) {
        await uploadPendingFiles(scene.elements);
        const rev = drawing.localRev;
        const res = await canvasApi.save(id, {
          title: drawing.title,
          elements: scene.elements,
          appState: pickKeys(scene.appState, SHARED_APP_STATE_KEYS),
        });
        if (res.elements) {
          const current = (await canvasDb.scenes.get(id)) ?? scene;
          const merged = mergeElements(current.elements, res.elements).elements;
          const appState = { ...current.appState, ...(res.appState ?? {}) };
          await canvasDb.scenes.put({ id, elements: merged, appState });
          emit("remote-scene", { id, elements: merged, appState } satisfies RemoteSceneDetail);
        }
        const latest = await canvasDb.drawings.get(id);
        await canvasDb.drawings.update(id, {
          serverVersion: res.drawing.version,
          remoteVersion: Math.max(latest?.remoteVersion ?? 0, res.drawing.version),
          dirty: latest && latest.localRev !== rev ? 1 : 0,
        });
      }
    }

    const afterScene = await canvasDb.drawings.get(id);
    if (afterScene?.metaDirty) {
      await canvasApi.patch(id, { title: afterScene.title, deleted: !!afterScene.deletedAt });
      const latest = await canvasDb.drawings.get(id);
      if (latest && latest.title === afterScene.title && latest.deletedAt === afterScene.deletedAt) {
        await canvasDb.drawings.update(id, { metaDirty: 0 });
      }
    }

    const afterMeta = await canvasDb.drawings.get(id);
    if (afterMeta?.thumbDirty && afterMeta.thumbnail && afterMeta.serverVersion > 0) {
      const thumb = afterMeta.thumbnail;
      const res = await canvasApi.putThumbnail(id, thumb);
      const body = (await res.json()) as { drawing: DrawingMetaDTO };
      const latest = await canvasDb.drawings.get(id);
      if (latest?.thumbnail === thumb) {
        await canvasDb.drawings.update(id, { thumbDirty: 0, thumbSyncedAt: body.drawing.updatedAt });
      }
    }
    setStatus("idle");
  } catch (err) {
    if (err instanceof ApiError && err.status === 410) {
      // Deleted for good on another device.
      await removeLocal(id);
      emit("purged", { id });
      setStatus("idle");
      return;
    }
    setStatus(err instanceof ApiError && err.status === 0 ? "offline" : "error");
    throw err;
  }
}

// ── Pull ───────────────────────────────────────────────────────────────────
const thumbQueue = new Set<string>();

/** `serverUpdatedAt` is recorded so the next pull only refetches newer thumbnails. */
async function fetchThumbnails(items: { id: string; serverUpdatedAt: string }[]): Promise<void> {
  const todo = items.filter((t) => !thumbQueue.has(t.id));
  todo.forEach((t) => thumbQueue.add(t.id));
  try {
    for (let i = 0; i < todo.length; i += 3) {
      await Promise.all(
        todo.slice(i, i + 3).map(async ({ id, serverUpdatedAt }) => {
          try {
            const blob = await canvasApi.getThumbnail(id);
            const row = await canvasDb.drawings.get(id);
            if (row && !row.thumbDirty) await canvasDb.drawings.update(id, { thumbnail: blob, thumbSyncedAt: serverUpdatedAt });
          } catch {
            /* retry on next pull */
          }
        }),
      );
    }
  } finally {
    todo.forEach((t) => thumbQueue.delete(t.id));
  }
}

export async function pullIndex(): Promise<void> {
  const session = cloudSession();
  if (!session || !navigator.onLine) return;
  const sinceKey = `lastPull:${session.id}`;
  const since = (await kvGet<string>(sinceKey)) ?? null;
  const { drawings, serverTime } = await canvasApi.list(since);
  const thumbs: { id: string; serverUpdatedAt: string }[] = [];

  for (const remote of drawings) {
    const local = await canvasDb.drawings.get(remote.id);
    if (remote.purged) {
      if (local) {
        await removeLocal(remote.id);
        emit("purged", { id: remote.id });
      }
      continue;
    }
    if (!local) {
      await canvasDb.drawings.add(fromRemote(remote, session.id));
      if (remote.hasThumbnail) thumbs.push({ id: remote.id, serverUpdatedAt: remote.updatedAt });
      continue;
    }
    if (local.ownerId !== session.id) continue;
    const changes: Partial<LocalDrawing> = { remoteVersion: Math.max(local.remoteVersion, remote.version) };
    if (!local.metaDirty) {
      changes.title = remote.title;
      changes.deletedAt = remote.deletedAt;
    }
    if (!local.dirty) {
      changes.elementCount = remote.elementCount;
      changes.searchText = remote.searchText;
      if (remote.updatedAt > local.updatedAt) changes.updatedAt = remote.updatedAt;
    }
    await canvasDb.drawings.update(remote.id, changes);
    if (remote.version > local.serverVersion && local.hasScene) emit("remote-changed", { id: remote.id });
    if (remote.hasThumbnail && !local.thumbDirty && (!local.thumbSyncedAt || remote.updatedAt > local.thumbSyncedAt)) {
      thumbs.push({ id: remote.id, serverUpdatedAt: remote.updatedAt });
    }
  }
  await kvSet(sinceKey, serverTime);
  if (thumbs.length) void fetchThumbnails(thumbs);
}

// ── Whole-device sync loop ─────────────────────────────────────────────────
let syncing: Promise<void> | null = null;

export function syncAll(): Promise<void> {
  if (syncing) return syncing;
  syncing = (async () => {
    const session = cloudSession();
    if (!session) return setStatus("local");
    if (!navigator.onLine) return setStatus("offline");
    try {
      const pending = await canvasDb.drawings
        .where("ownerId")
        .equals(session.id)
        .filter((d) => !!(d.dirty || d.metaDirty || d.pendingPurge || d.thumbDirty || (d.serverVersion === 0 && d.hasScene)))
        .toArray();
      for (const d of pending) await pushDrawing(d.id).catch(() => {});
      await pullIndex();
      setStatus("idle");
    } catch (err) {
      setStatus(err instanceof ApiError && err.status === 0 ? "offline" : "error");
    }
  })().finally(() => {
    syncing = null;
  });
  return syncing;
}

/** Pushes every scheduled save right away (tab hidden, page closing). */
export function flushPendingPushes(): void {
  for (const [id, timer] of pushTimers) {
    clearTimeout(timer);
    pushTimers.delete(id);
    void pushDrawing(id).catch(() => {});
  }
}

let syncUsers = 0;
let stopSync: (() => void) | null = null;

/**
 * Keeps canvases in sync while at least one caller needs it (the list page,
 * the editor, or the app shell if you want background sync). Returns a stop
 * function; calls are reference-counted.
 */
export function startCanvasSync(): () => void {
  syncUsers++;
  if (syncUsers === 1) {
    void syncAll();
    const interval = setInterval(() => {
      if (document.visibilityState === "visible") void syncAll();
    }, POLL_INTERVAL_MS);
    const onOnline = () => void syncAll();
    const onOffline = () => setStatus("offline");
    const onHide = () => {
      if (document.visibilityState === "hidden") flushPendingPushes();
      else void syncAll();
    };
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    window.addEventListener("pagehide", flushPendingPushes);
    document.addEventListener("visibilitychange", onHide);
    stopSync = () => {
      clearInterval(interval);
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
      window.removeEventListener("pagehide", flushPendingPushes);
      document.removeEventListener("visibilitychange", onHide);
    };
  }
  let stopped = false;
  return () => {
    if (stopped) return;
    stopped = true;
    syncUsers--;
    if (syncUsers === 0) {
      flushPendingPushes();
      stopSync?.();
      stopSync = null;
    }
  };
}

// ── Guest → account ────────────────────────────────────────────────────────
export async function countGuestDrawings(): Promise<number> {
  return canvasDb.drawings.where("ownerId").equals("guest").filter((d) => !d.pendingPurge).count();
}

/** Moves canvases made in guest mode into the signed-in account. */
export async function adoptGuestDrawings(): Promise<number> {
  const session = cloudSession();
  if (!session) return 0;
  const guestDrawings = await canvasDb.drawings.where("ownerId").equals("guest").toArray();
  await canvasDb.transaction("rw", canvasDb.drawings, canvasDb.files, async () => {
    for (const d of guestDrawings) {
      await canvasDb.drawings.update(d.id, { ownerId: session.id, dirty: 1, metaDirty: d.deletedAt ? 1 : 0, thumbDirty: d.thumbnail ? 1 : 0 });
    }
    await canvasDb.files.where("ownerId").equals("guest").modify({ ownerId: session.id, uploaded: 0 });
  });
  void syncAll();
  return guestDrawings.length;
}
