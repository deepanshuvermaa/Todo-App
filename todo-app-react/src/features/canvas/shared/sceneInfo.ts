import type { SyncElement } from "./merge";

/** Limits shared by client and server so both reject the same things. */
export const LIMITS = {
  maxElements: 50_000,
  maxSceneBytes: 25 * 1024 * 1024,
  maxFileBytes: 10 * 1024 * 1024,
  maxThumbnailBytes: 512 * 1024,
  maxLibraryBytes: 10 * 1024 * 1024,
  maxTitleLength: 200,
  maxSearchTextLength: 4000,
} as const;

/** Scene-level settings stored with the drawing (shared by every device). */
export const SHARED_APP_STATE_KEYS = [
  "viewBackgroundColor",
  "gridSize",
  "gridStep",
  "gridModeEnabled",
  "objectsSnapModeEnabled",
] as const;

/** Extra per-device settings kept only in the local database. */
export const LOCAL_APP_STATE_KEYS = [
  ...SHARED_APP_STATE_KEYS,
  "scrollX",
  "scrollY",
  "zoom",
  "currentItemStrokeColor",
  "currentItemBackgroundColor",
  "currentItemFillStyle",
  "currentItemStrokeWidth",
  "currentItemStrokeStyle",
  "currentItemRoughness",
  "currentItemOpacity",
  "currentItemFontFamily",
  "currentItemFontSize",
  "currentItemTextAlign",
  "currentItemStartArrowhead",
  "currentItemEndArrowhead",
  "currentItemRoundness",
  "currentItemArrowType",
] as const;

export function pickKeys(
  source: Record<string, unknown> | null | undefined,
  keys: readonly string[],
): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  if (!source) return out;
  for (const key of keys) {
    if (source[key] !== undefined) out[key] = source[key];
  }
  return out;
}

export function liveElements<T extends SyncElement>(elements: readonly T[]): T[] {
  return elements.filter((el) => !el.isDeleted);
}

/** Text inside the drawing, for search (Ctrl+K and the list page). */
export function extractSearchText(elements: readonly SyncElement[]): string {
  const parts: string[] = [];
  let length = 0;
  for (const el of elements) {
    if (el.isDeleted || el.type !== "text" || typeof el.text !== "string") continue;
    const text = el.text.replace(/\s+/g, " ").trim();
    if (!text) continue;
    parts.push(text);
    length += text.length + 1;
    if (length >= LIMITS.maxSearchTextLength) break;
  }
  return parts.join(" ").slice(0, LIMITS.maxSearchTextLength);
}

/** Ids of the image files the live elements reference. */
export function extractFileIds(elements: readonly SyncElement[]): string[] {
  const ids = new Set<string>();
  for (const el of elements) {
    if (!el.isDeleted && el.type === "image" && typeof el.fileId === "string") {
      ids.add(el.fileId);
    }
  }
  return [...ids];
}

/** Excalidraw file ids are SHA-1 hex or nanoid-like strings. */
export const FILE_ID_PATTERN = /^[A-Za-z0-9_-]{8,128}$/;
/** Drawing ids are generated with crypto.randomUUID() on the client. */
export const DRAWING_ID_PATTERN = /^[A-Za-z0-9_-]{8,64}$/;
/** Share ids are 22-character base64url strings. */
export const SHARE_ID_PATTERN = /^[A-Za-z0-9_-]{16,64}$/;

/** Image types Excalidraw can embed. */
export const ALLOWED_FILE_MIME_TYPES = new Set([
  "image/png",
  "image/jpeg",
  "image/gif",
  "image/webp",
  "image/avif",
  "image/bmp",
  "image/x-icon",
  "image/vnd.microsoft.icon",
  "image/svg+xml",
  "image/jfif",
]);

export interface DrawingMetaDTO {
  id: string;
  title: string;
  version: number;
  elementCount: number;
  searchText: string;
  hasThumbnail: boolean;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
  purged: boolean;
}

export interface StoredScene {
  elements: SyncElement[];
  appState: Record<string, unknown>;
}

export type ShareRole = "view" | "edit";

export interface ShareDTO {
  id: string;
  drawingId: string;
  role: ShareRole;
  createdAt: string;
}
