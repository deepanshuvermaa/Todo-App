// PUT /api/canvas/:id/thumbnail  (body: image/webp | image/png | image/jpeg)
// GET /api/canvas/:id/thumbnail
import {
  type CanvasEnv,
  DRAWING_ID_PATTERN,
  HttpError,
  LIMITS,
  fileResponseHeaders,
  handle,
  json,
  param,
  putThumbnail,
  readBytes,
  requireOwned,
  requireUser,
  thumbKey,
} from "../../../../server/canvas";

type Fn = PagesFunction<CanvasEnv, "id">;
const THUMB_TYPES = new Set(["image/webp", "image/png", "image/jpeg"]);

export const onRequestPut: Fn = ({ request, env, params }) =>
  handle(async () => {
    const user = await requireUser(request, env);
    const id = param(params.id, DRAWING_ID_PATTERN, "drawing id");
    const type = (request.headers.get("Content-Type") ?? "").split(";")[0].trim();
    if (!THUMB_TYPES.has(type)) throw new HttpError(415, "Thumbnail must be WebP, PNG or JPEG");
    const body = await readBytes(request, LIMITS.maxThumbnailBytes);
    return json({ drawing: await putThumbnail(env, user.id, id, body, type) });
  });

export const onRequestGet: Fn = ({ request, env, params }) =>
  handle(async () => {
    const user = await requireUser(request, env);
    const id = param(params.id, DRAWING_ID_PATTERN, "drawing id");
    await requireOwned(env, user.id, id);
    const obj = await env.CANVAS_BUCKET.get(thumbKey(user.id, id));
    if (!obj) throw new HttpError(404, "No thumbnail");
    const headers = fileResponseHeaders(obj.httpMetadata?.contentType ?? "image/webp", obj.size);
    headers.set("Cache-Control", "no-store");
    return new Response(obj.body, { headers });
  });
