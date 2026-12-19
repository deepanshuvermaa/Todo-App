// Public share links. No LIFE account needed: the unguessable share id is the key.
// GET /api/canvas/shared/:shareId  → { role, drawing: { title, updatedAt }, scene }
// PUT /api/canvas/shared/:shareId  → merge-save (edit links only)
import {
  type CanvasEnv,
  HttpError,
  type IncomingScene,
  LIMITS,
  SHARE_ID_PATTERN,
  handle,
  json,
  param,
  readJson,
  readScene,
  resolveShare,
  saveScene,
} from "../../../../../server/canvas";

type Fn = PagesFunction<CanvasEnv, "shareId">;

export const onRequestGet: Fn = ({ env, params }) =>
  handle(async () => {
    const shareId = param(params.shareId, SHARE_ID_PATTERN, "share id");
    const { share, ownerId, drawing } = await resolveShare(env, shareId);
    const scene = await readScene(env, ownerId, drawing.id);
    return json({
      role: share.role,
      drawing: { id: drawing.id, title: drawing.title, updatedAt: drawing.updated_at, version: drawing.version },
      scene,
    });
  });

export const onRequestPut: Fn = ({ request, env, params }) =>
  handle(async () => {
    const shareId = param(params.shareId, SHARE_ID_PATTERN, "share id");
    const { share, ownerId, drawing } = await resolveShare(env, shareId);
    if (share.role !== "edit") throw new HttpError(403, "This link is view-only");
    const body = await readJson<IncomingScene>(request, LIMITS.maxSceneBytes);
    const result = await saveScene(env, ownerId, drawing.id, body, { allowCreate: false, allowTitle: false });
    return json({
      drawing: { id: drawing.id, title: result.drawing.title, updatedAt: result.drawing.updatedAt, version: result.drawing.version },
      ...(result.elements ? { elements: result.elements, appState: result.appState } : {}),
    });
  });
