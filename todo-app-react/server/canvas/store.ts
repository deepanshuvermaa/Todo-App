import { mergeElements, isSyncElement, type SyncElement } from "../../src/features/canvas/shared/merge";
import {
  LIMITS,
  SHARED_APP_STATE_KEYS,
  extractFileIds,
  extractSearchText,
  liveElements,
  pickKeys,
  type DrawingMetaDTO,
  type ShareDTO,
  type ShareRole,
  type StoredScene,
} from "../../src/features/canvas/shared/sceneInfo";
import { canvasDb, type CanvasEnv } from "./env";
import { HttpError, nowIso, randomId } from "./http";

// ── R2 keys ────────────────────────────────────────────────────────────────
const prefix = (userId: string) => `canvas/${encodeURIComponent(userId)}`;
export const sceneKey = (userId: string, drawingId: string) => `${prefix(userId)}/scenes/${drawingId}.json`;
export const thumbKey = (userId: string, drawingId: string) => `${prefix(userId)}/thumbs/${drawingId}`;
export const fileKey = (userId: string, fileId: string) => `${prefix(userId)}/files/${fileId}`;
export const libraryKey = (userId: string) => `${prefix(userId)}/library.json`;

// ── D1 rows ────────────────────────────────────────────────────────────────
interface DrawingRow {
  id: string;
  user_id: string;
  title: string;
  version: number;
  element_count: number;
  search_text: string;
  file_ids: string;
  has_thumbnail: number;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
  purged: number;
}

interface ShareRow {
  id: string;
  drawing_id: string;
  user_id: string;
  role: ShareRole;
  created_at: string;
  revoked_at: string | null;
}

export function toMeta(row: DrawingRow): DrawingMetaDTO {
  return {
    id: row.id,
    title: row.title,
    version: row.version,
    elementCount: row.element_count,
    searchText: row.search_text,
    hasThumbnail: row.has_thumbnail === 1,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    deletedAt: row.deleted_at,
    purged: row.purged === 1,
  };
}

export function toShare(row: ShareRow): ShareDTO {
  return { id: row.id, drawingId: row.drawing_id, role: row.role, createdAt: row.created_at };
}

export function cleanTitle(title: unknown, fallback = "Untitled"): string {
  if (typeof title !== "string") return fallback;
  const t = title.replace(/[\u0000-\u001f]/g, " ").trim().slice(0, LIMITS.maxTitleLength);
  return t || fallback;
}

export async function listDrawings(env: CanvasEnv, userId: string, since: string | null): Promise<DrawingMetaDTO[]> {
  const db = canvasDb(env);
  const stmt = since
    ? db
        .prepare("SELECT * FROM canvas_drawings WHERE user_id = ?1 AND updated_at > ?2 ORDER BY updated_at DESC LIMIT 1000")
        .bind(userId, since)
    : db
        .prepare("SELECT * FROM canvas_drawings WHERE user_id = ?1 AND purged = 0 ORDER BY updated_at DESC LIMIT 1000")
        .bind(userId);
  const { results } = await stmt.all<DrawingRow>();
  return results.map(toMeta);
}

export async function getDrawingRow(env: CanvasEnv, drawingId: string): Promise<DrawingRow | null> {
  return canvasDb(env).prepare("SELECT * FROM canvas_drawings WHERE id = ?1").bind(drawingId).first<DrawingRow>();
}

/** The drawing, if this user owns it. Other users' drawings look like 404s. */
export async function requireOwned(env: CanvasEnv, userId: string, drawingId: string): Promise<DrawingRow> {
  const row = await getDrawingRow(env, drawingId);
  if (!row || row.user_id !== userId || row.purged === 1) throw new HttpError(404, "Drawing not found");
  return row;
}

/** Creates the row if it does not exist; fails if another user owns the id. */
async function ensureRow(env: CanvasEnv, userId: string, drawingId: string, title: string): Promise<DrawingRow> {
  const now = nowIso();
  await canvasDb(env)
    .prepare(
      `INSERT INTO canvas_drawings (id, user_id, title, version, created_at, updated_at)
       VALUES (?1, ?2, ?3, 0, ?4, ?4) ON CONFLICT(id) DO NOTHING`,
    )
    .bind(drawingId, userId, title, now)
    .run();
  const row = await getDrawingRow(env, drawingId);
  if (!row || row.user_id !== userId) throw new HttpError(404, "Drawing not found");
  if (row.purged === 1) throw new HttpError(410, "Drawing was deleted");
  return row;
}

// ── Scenes ─────────────────────────────────────────────────────────────────
export async function readScene(env: CanvasEnv, ownerId: string, drawingId: string): Promise<StoredScene> {
  const obj = await env.CANVAS_BUCKET.get(sceneKey(ownerId, drawingId));
  if (!obj) return { elements: [], appState: {} };
  const data = (await obj.json()) as Partial<StoredScene>;
  return {
    elements: Array.isArray(data.elements) ? data.elements.filter(isSyncElement) : [],
    appState: data.appState && typeof data.appState === "object" ? data.appState : {},
  };
}

export interface IncomingScene {
  elements: unknown;
  appState?: unknown;
  title?: unknown;
}

export function validateIncoming(body: IncomingScene): { elements: SyncElement[]; appState: Record<string, unknown> | null } {
  if (!Array.isArray(body.elements)) throw new HttpError(400, "elements must be an array");
  if (body.elements.length > LIMITS.maxElements) throw new HttpError(413, "Too many elements");
  const elements = body.elements.filter(isSyncElement);
  if (elements.length !== body.elements.length) throw new HttpError(400, "Malformed element in scene");
  const appState =
    body.appState && typeof body.appState === "object"
      ? pickKeys(body.appState as Record<string, unknown>, SHARED_APP_STATE_KEYS)
      : null;
  return { elements, appState };
}

/**
 * Merges `incoming` into the stored scene with optimistic concurrency on the
 * R2 object's etag, so two writers (two devices, or a device and a
 * collaborator) can never overwrite each other's elements.
 */
async function mergeIntoR2(
  env: CanvasEnv,
  ownerId: string,
  drawingId: string,
  incoming: SyncElement[],
  appState: Record<string, unknown> | null,
): Promise<{ scene: StoredScene; changed: boolean; incomingStale: boolean }> {
  const key = sceneKey(ownerId, drawingId);
  for (let attempt = 0; attempt < 6; attempt++) {
    const obj = await env.CANVAS_BUCKET.get(key);
    const current: StoredScene = obj ? ((await obj.json()) as StoredScene) : { elements: [], appState: {} };
    const merged = mergeElements(Array.isArray(current.elements) ? current.elements : [], incoming);
    const nextAppState = appState ? { ...(current.appState ?? {}), ...appState } : current.appState ?? {};
    const appStateChanged = JSON.stringify(nextAppState) !== JSON.stringify(current.appState ?? {});
    const scene: StoredScene = { elements: merged.elements, appState: nextAppState };

    if (obj && !merged.changed && !appStateChanged) {
      return { scene, changed: false, incomingStale: merged.incomingStale };
    }
    const body = JSON.stringify(scene);
    if (body.length > LIMITS.maxSceneBytes) throw new HttpError(413, "Drawing is too large");
    const written = await env.CANVAS_BUCKET.put(key, body, {
      httpMetadata: { contentType: "application/json" },
      onlyIf: obj ? { etagMatches: obj.etag } : new Headers({ "If-None-Match": "*" }),
    });
    if (written) return { scene, changed: true, incomingStale: merged.incomingStale };
    // Someone else wrote in between: re-read and merge again.
    await new Promise((r) => setTimeout(r, 25 * (attempt + 1)));
  }
  throw new HttpError(409, "Drawing is busy, retry");
}

export interface SaveResult {
  drawing: DrawingMetaDTO;
  /** Present when the server held edits the caller did not have. */
  elements?: SyncElement[];
  appState?: Record<string, unknown>;
}

export async function saveScene(
  env: CanvasEnv,
  ownerId: string,
  drawingId: string,
  body: IncomingScene,
  opts: { allowCreate: boolean; allowTitle: boolean },
): Promise<SaveResult> {
  const { elements, appState } = validateIncoming(body);
  const title = opts.allowTitle && body.title !== undefined ? cleanTitle(body.title) : null;

  const row = opts.allowCreate
    ? await ensureRow(env, ownerId, drawingId, title ?? "Untitled")
    : await requireOwned(env, ownerId, drawingId);
  if (row.deleted_at && !opts.allowCreate) throw new HttpError(410, "Drawing is in the trash");

  const { scene, changed, incomingStale } = await mergeIntoR2(env, ownerId, drawingId, elements, appState);
  const titleChanged = title !== null && title !== row.title;

  let updated = row;
  if (changed || titleChanged || row.version === 0) {
    const live = liveElements(scene.elements);
    updated =
      (await canvasDb(env)
        .prepare(
          `UPDATE canvas_drawings
             SET version = version + 1,
                 title = COALESCE(?3, title),
                 element_count = ?4,
                 search_text = ?5,
                 file_ids = ?6,
                 updated_at = ?7
           WHERE id = ?1 AND user_id = ?2
           RETURNING *`,
        )
        .bind(
          drawingId,
          ownerId,
          title,
          live.length,
          extractSearchText(scene.elements),
          JSON.stringify(extractFileIds(scene.elements)),
          nowIso(),
        )
        .first<DrawingRow>()) ?? row;
  }

  return {
    drawing: toMeta(updated),
    ...(incomingStale ? { elements: scene.elements, appState: scene.appState } : {}),
  };
}

export async function patchDrawing(
  env: CanvasEnv,
  userId: string,
  drawingId: string,
  patch: { title?: unknown; deleted?: unknown },
): Promise<DrawingMetaDTO> {
  const row = await requireOwned(env, userId, drawingId);
  const title = patch.title !== undefined ? cleanTitle(patch.title, row.title) : null;
  let deletedAt: string | null = row.deleted_at;
  if (patch.deleted === true) deletedAt = row.deleted_at ?? nowIso();
  if (patch.deleted === false) deletedAt = null;

  const updated = await canvasDb(env)
    .prepare(
      `UPDATE canvas_drawings SET title = COALESCE(?3, title), deleted_at = ?4, updated_at = ?5
       WHERE id = ?1 AND user_id = ?2 RETURNING *`,
    )
    .bind(drawingId, userId, title, deletedAt, nowIso())
    .first<DrawingRow>();
  if (!updated) throw new HttpError(404, "Drawing not found");
  return toMeta(updated);
}

/** Deletes the drawing's data for good. The row stays as a tombstone so other devices learn about it. */
export async function purgeDrawing(env: CanvasEnv, userId: string, drawingId: string): Promise<void> {
  await requireOwned(env, userId, drawingId);
  await env.CANVAS_BUCKET.delete([sceneKey(userId, drawingId), thumbKey(userId, drawingId)]);
  const now = nowIso();
  await canvasDb(env).batch([
    canvasDb(env)
      .prepare(
        `UPDATE canvas_drawings SET purged = 1, deleted_at = COALESCE(deleted_at, ?3), title = '',
           search_text = '', file_ids = '[]', element_count = 0, has_thumbnail = 0, updated_at = ?3
         WHERE id = ?1 AND user_id = ?2`,
      )
      .bind(drawingId, userId, now),
    canvasDb(env)
      .prepare("UPDATE canvas_shares SET revoked_at = ?2 WHERE drawing_id = ?1 AND revoked_at IS NULL")
      .bind(drawingId, now),
  ]);
}

// ── Thumbnails ─────────────────────────────────────────────────────────────
export async function putThumbnail(
  env: CanvasEnv,
  userId: string,
  drawingId: string,
  body: ArrayBuffer,
  contentType: string,
): Promise<DrawingMetaDTO> {
  await requireOwned(env, userId, drawingId);
  await env.CANVAS_BUCKET.put(thumbKey(userId, drawingId), body, { httpMetadata: { contentType } });
  const updated = await canvasDb(env)
    .prepare("UPDATE canvas_drawings SET has_thumbnail = 1, updated_at = ?3 WHERE id = ?1 AND user_id = ?2 RETURNING *")
    .bind(drawingId, userId, nowIso())
    .first<DrawingRow>();
  if (!updated) throw new HttpError(404, "Drawing not found");
  return toMeta(updated);
}

// ── Files (content-addressed images) ──────────────────────────────────────
export async function putFile(
  env: CanvasEnv,
  ownerId: string,
  fileId: string,
  body: ArrayBuffer,
  mimeType: string,
): Promise<{ created: boolean }> {
  const key = fileKey(ownerId, fileId);
  const existing = await env.CANVAS_BUCKET.head(key);
  if (existing) return { created: false };
  await env.CANVAS_BUCKET.put(key, body, { httpMetadata: { contentType: mimeType } });
  await canvasDb(env)
    .prepare(
      `INSERT INTO canvas_files (user_id, file_id, mime_type, size, created_at) VALUES (?1, ?2, ?3, ?4, ?5)
       ON CONFLICT(user_id, file_id) DO NOTHING`,
    )
    .bind(ownerId, fileId, mimeType, body.byteLength, nowIso())
    .run();
  return { created: true };
}

// ── Shares ─────────────────────────────────────────────────────────────────
export async function listShares(env: CanvasEnv, userId: string, drawingId: string): Promise<ShareDTO[]> {
  await requireOwned(env, userId, drawingId);
  const { results } = await canvasDb(env)
    .prepare("SELECT * FROM canvas_shares WHERE drawing_id = ?1 AND user_id = ?2 AND revoked_at IS NULL ORDER BY created_at DESC")
    .bind(drawingId, userId)
    .all<ShareRow>();
  return results.map(toShare);
}

export async function createShare(env: CanvasEnv, userId: string, drawingId: string, role: ShareRole): Promise<ShareDTO> {
  const row = await requireOwned(env, userId, drawingId);
  if (row.deleted_at) throw new HttpError(410, "Drawing is in the trash");
  const share: ShareRow = {
    id: randomId(),
    drawing_id: drawingId,
    user_id: userId,
    role,
    created_at: nowIso(),
    revoked_at: null,
  };
  await canvasDb(env)
    .prepare("INSERT INTO canvas_shares (id, drawing_id, user_id, role, created_at) VALUES (?1, ?2, ?3, ?4, ?5)")
    .bind(share.id, share.drawing_id, share.user_id, share.role, share.created_at)
    .run();
  return toShare(share);
}

export async function revokeShare(env: CanvasEnv, userId: string, drawingId: string, shareId: string): Promise<void> {
  await canvasDb(env)
    .prepare("UPDATE canvas_shares SET revoked_at = ?4 WHERE id = ?1 AND drawing_id = ?2 AND user_id = ?3 AND revoked_at IS NULL")
    .bind(shareId, drawingId, userId, nowIso())
    .run();
}

export interface ResolvedShare {
  share: ShareDTO;
  ownerId: string;
  drawing: DrawingRow;
}

/** A live share whose drawing still exists and is not in the trash. */
export async function resolveShare(env: CanvasEnv, shareId: string): Promise<ResolvedShare> {
  const share = await canvasDb(env)
    .prepare("SELECT * FROM canvas_shares WHERE id = ?1 AND revoked_at IS NULL")
    .bind(shareId)
    .first<ShareRow>();
  if (!share) throw new HttpError(404, "This link is no longer active");
  const drawing = await getDrawingRow(env, share.drawing_id);
  if (!drawing || drawing.purged === 1 || drawing.deleted_at || drawing.user_id !== share.user_id) {
    throw new HttpError(404, "This link is no longer active");
  }
  return { share: toShare(share), ownerId: share.user_id, drawing };
}

export function drawingReferencesFile(drawing: DrawingRow, fileId: string): boolean {
  try {
    const ids = JSON.parse(drawing.file_ids) as unknown;
    return Array.isArray(ids) && ids.includes(fileId);
  } catch {
    return false;
  }
}

// ── AI usage (per user per day) ────────────────────────────────────────────
export async function consumeAiQuota(env: CanvasEnv, userId: string): Promise<{ limit: number; remaining: number }> {
  const limit = Math.max(1, Number(env.CANVAS_AI_DAILY_LIMIT ?? "50") || 50);
  const day = new Date().toISOString().slice(0, 10);
  const row = await canvasDb(env)
    .prepare(
      `INSERT INTO canvas_ai_usage (user_id, day, count) VALUES (?1, ?2, 1)
       ON CONFLICT(user_id, day) DO UPDATE SET count = count + 1
       RETURNING count`,
    )
    .bind(userId, day)
    .first<{ count: number }>();
  const used = row?.count ?? limit + 1;
  if (used > limit) throw new HttpError(429, `Daily AI limit reached (${limit}). Try again tomorrow.`);
  return { limit, remaining: limit - used };
}
