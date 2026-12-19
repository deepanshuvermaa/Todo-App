// GET /api/canvas/library  → { libraryItems }
// PUT /api/canvas/library  { libraryItems }  (the user's Excalidraw shape library)
import {
  type CanvasEnv,
  HttpError,
  LIMITS,
  handle,
  json,
  libraryKey,
  readJson,
  requireUser,
} from "../../../server/canvas";

export const onRequestGet: PagesFunction<CanvasEnv> = ({ request, env }) =>
  handle(async () => {
    const user = await requireUser(request, env);
    const obj = await env.CANVAS_BUCKET.get(libraryKey(user.id));
    if (!obj) return json({ libraryItems: [], updatedAt: null });
    const data = (await obj.json()) as { libraryItems?: unknown[] };
    return json({ libraryItems: data.libraryItems ?? [], updatedAt: obj.uploaded.toISOString() });
  });

export const onRequestPut: PagesFunction<CanvasEnv> = ({ request, env }) =>
  handle(async () => {
    const user = await requireUser(request, env);
    const body = await readJson<{ libraryItems?: unknown }>(request, LIMITS.maxLibraryBytes);
    if (!Array.isArray(body.libraryItems)) throw new HttpError(400, "libraryItems must be an array");
    const obj = await env.CANVAS_BUCKET.put(libraryKey(user.id), JSON.stringify({ libraryItems: body.libraryItems }), {
      httpMetadata: { contentType: "application/json" },
    });
    return json({ ok: true, updatedAt: obj?.uploaded.toISOString() ?? null });
  });
