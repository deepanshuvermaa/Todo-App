import Dexie, { type Table } from "dexie";
import type { SyncElement } from "./shared/merge";

/**
 * A separate IndexedDB database for canvases.
 *
 * Do not add these tables to the app's existing Dexie database: that one
 * deletes itself on a schema version change ("IndexedDB schema changed,
 * clearing old data"), which would wipe users' local tasks and notes.
 */
export interface LocalDrawing {
  id: string;
  /** User id, or "guest". Lists only show the current owner's drawings. */
  ownerId: string;
  title: string;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
  elementCount: number;
  searchText: string;
  /** Server version this device last merged. 0 = never synced. */
  serverVersion: number;
  /** Latest server version seen in the index (may be ahead of serverVersion). */
  remoteVersion: number;
  /** Scene content changed here and is not on the server yet. */
  dirty: 0 | 1;
  /** Title or trash state changed here and is not on the server yet. */
  metaDirty: 0 | 1;
  /** Deleted for good while offline; delete on the server at next sync. */
  pendingPurge: 0 | 1;
  /** Bumped on every local save, so a push can tell if edits arrived meanwhile. */
  localRev: number;
  /** The scene content is stored locally (drawings from other devices load on open). */
  hasScene: 0 | 1;
  thumbnail: Blob | null;
  thumbDirty: 0 | 1;
  /** Server updatedAt when the thumbnail was last fetched. */
  thumbSyncedAt: string | null;
}

export interface LocalScene {
  id: string;
  elements: SyncElement[];
  appState: Record<string, unknown>;
}

export interface LocalFile {
  id: string;
  ownerId: string;
  mimeType: string;
  dataURL: string;
  created: number;
  lastRetrieved?: number;
  uploaded: 0 | 1;
}

export interface KV {
  key: string;
  value: unknown;
}

class CanvasDatabase extends Dexie {
  drawings!: Table<LocalDrawing, string>;
  scenes!: Table<LocalScene, string>;
  files!: Table<LocalFile, string>;
  kv!: Table<KV, string>;

  constructor() {
    super("life_canvas");
    this.version(1).stores({
      drawings: "id, ownerId, updatedAt, dirty, metaDirty, pendingPurge",
      scenes: "id",
      files: "id, ownerId, uploaded",
      kv: "key",
    });
  }
}

export const canvasDb = new CanvasDatabase();

export async function kvGet<T>(key: string): Promise<T | undefined> {
  return (await canvasDb.kv.get(key))?.value as T | undefined;
}

export async function kvSet(key: string, value: unknown): Promise<void> {
  await canvasDb.kv.put({ key, value });
}

/**
 * Wipes canvases from this device. Call it from the app's signOut() next to
 * `vt.clear()` (MERGE.md, step 7) so the next person on this browser does not
 * see them. Unsynced edits are lost, as with the rest of the workspace.
 */
export async function clearCanvasLocalData(): Promise<void> {
  await Promise.all([canvasDb.drawings.clear(), canvasDb.scenes.clear(), canvasDb.files.clear(), canvasDb.kv.clear()]);
}
