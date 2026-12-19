import type { LibraryPersistenceAdapter } from "@excalidraw/excalidraw/data/library";
import type { LibraryItems } from "@excalidraw/excalidraw/types";
import { canvasApi } from "./api";
import { cloudSession, currentOwnerId } from "./config";
import { kvGet, kvSet } from "./db";

/**
 * The user's Excalidraw shape library ("Browse libraries", saved shapes).
 * Stored locally first, synced to /api/canvas/library when signed in.
 * Cross-device rule: the server copy wins on load unless this device has
 * unsynced library changes, in which case they are pushed.
 */
interface StoredLibrary {
  libraryItems: LibraryItems;
  dirty: boolean;
}

const key = () => `library:${currentOwnerId()}`;
let pushTimer: ReturnType<typeof setTimeout> | undefined;

async function pushLibrary(): Promise<void> {
  if (!cloudSession() || !navigator.onLine) return;
  const stored = await kvGet<StoredLibrary>(key());
  if (!stored?.dirty) return;
  await canvasApi.putLibrary(stored.libraryItems as unknown[]);
  // Only mark clean if nothing changed while the upload was in flight.
  const latest = await kvGet<StoredLibrary>(key());
  if (latest && JSON.stringify(latest.libraryItems) === JSON.stringify(stored.libraryItems)) {
    await kvSet(key(), { ...latest, dirty: false });
  }
}

export const canvasLibraryAdapter: LibraryPersistenceAdapter = {
  async load({ source }) {
    const stored = await kvGet<StoredLibrary>(key());
    if (source === "load" && cloudSession() && navigator.onLine && !stored?.dirty) {
      try {
        const remote = await canvasApi.getLibrary();
        const libraryItems = remote.libraryItems as LibraryItems;
        await kvSet(key(), { libraryItems, dirty: false } satisfies StoredLibrary);
        return { libraryItems };
      } catch {
        /* offline: fall back to the local copy */
      }
    }
    if (stored?.dirty) void pushLibrary().catch(() => {});
    return stored ? { libraryItems: stored.libraryItems } : null;
  },
  async save({ libraryItems }) {
    await kvSet(key(), { libraryItems, dirty: true } satisfies StoredLibrary);
    clearTimeout(pushTimer);
    pushTimer = setTimeout(() => void pushLibrary().catch(() => {}), 1500);
  },
};
