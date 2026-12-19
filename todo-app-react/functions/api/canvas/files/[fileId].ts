// PUT /api/canvas/files/:fileId  (body: the image; Content-Type: its MIME type)
// GET /api/canvas/files/:fileId
// Files are content-addressed per user (Excalidraw's fileId is a hash), so the
// same image used in several drawings is stored once.
import {
  ALLOWED_FILE_MIME_TYPES,
  type CanvasEnv,
  FILE_ID_PATTERN,
  HttpError,
  LIMITS,
  fileKey,
  fileResponseHeaders,
  handle,
  json,
  param,
  putFile,
  readBytes,
  requireUser,
} from "../../../../server/canvas";

type Fn = PagesFunction<CanvasEnv, "fileId">;

export const onRequestPut: Fn = ({ request, env, params }) =>
  handle(async () => {
    const user = await requireUser(request, env);
    const fileId = param(params.fileId, FILE_ID_PATTERN, "file id");
    const type = (request.headers.get("Content-Type") ?? "").split(";")[0].trim().toLowerCase();
    if (!ALLOWED_FILE_MIME_TYPES.has(type)) throw new HttpError(415, "Unsupported image type");
    const body = await readBytes(request, LIMITS.maxFileBytes);
    const { created } = await putFile(env, user.id, fileId, body, type);
    return json({ ok: true, created }, created ? 201 : 200);
  });

export const onRequestGet: Fn = ({ request, env, params }) =>
  handle(async () => {
    const user = await requireUser(request, env);
    const fileId = param(params.fileId, FILE_ID_PATTERN, "file id");
    const obj = await env.CANVAS_BUCKET.get(fileKey(user.id, fileId));
    if (!obj) throw new HttpError(404, "File not found");
    return new Response(obj.body, {
      headers: fileResponseHeaders(obj.httpMetadata?.contentType ?? "application/octet-stream", obj.size),
    });
  });
