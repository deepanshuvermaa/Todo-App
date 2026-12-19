// GET /api/canvas/shared/:shareId/files/:fileId  → an image the shared drawing uses
// PUT /api/canvas/shared/:shareId/files/:fileId  → upload an image (edit links only)
import {
  ALLOWED_FILE_MIME_TYPES,
  type CanvasEnv,
  FILE_ID_PATTERN,
  HttpError,
  LIMITS,
  SHARE_ID_PATTERN,
  drawingReferencesFile,
  fileKey,
  fileResponseHeaders,
  handle,
  json,
  param,
  putFile,
  readBytes,
  resolveShare,
} from "../../../../../../server/canvas";

type Fn = PagesFunction<CanvasEnv, "shareId" | "fileId">;

export const onRequestGet: Fn = ({ env, params }) =>
  handle(async () => {
    const shareId = param(params.shareId, SHARE_ID_PATTERN, "share id");
    const fileId = param(params.fileId, FILE_ID_PATTERN, "file id");
    const { share, ownerId, drawing } = await resolveShare(env, shareId);
    // View links only expose images the drawing uses. Edit links can also read
    // images a collaborator added moments ago, before the next save lists them.
    if (share.role !== "edit" && !drawingReferencesFile(drawing, fileId)) throw new HttpError(404, "File not found");
    const obj = await env.CANVAS_BUCKET.get(fileKey(ownerId, fileId));
    if (!obj) throw new HttpError(404, "File not found");
    return new Response(obj.body, {
      headers: fileResponseHeaders(obj.httpMetadata?.contentType ?? "application/octet-stream", obj.size),
    });
  });

export const onRequestPut: Fn = ({ request, env, params }) =>
  handle(async () => {
    const shareId = param(params.shareId, SHARE_ID_PATTERN, "share id");
    const fileId = param(params.fileId, FILE_ID_PATTERN, "file id");
    const { share, ownerId } = await resolveShare(env, shareId);
    if (share.role !== "edit") throw new HttpError(403, "This link is view-only");
    const type = (request.headers.get("Content-Type") ?? "").split(";")[0].trim().toLowerCase();
    if (!ALLOWED_FILE_MIME_TYPES.has(type)) throw new HttpError(415, "Unsupported image type");
    const body = await readBytes(request, LIMITS.maxFileBytes);
    const { created } = await putFile(env, ownerId, fileId, body, type);
    return json({ ok: true, created }, created ? 201 : 200);
  });
