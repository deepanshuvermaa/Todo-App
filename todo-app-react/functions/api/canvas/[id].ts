// GET    /api/canvas/:id  → drawing metadata + scene
// PUT    /api/canvas/:id  → create or merge-save { title?, elements, appState? }
// PATCH  /api/canvas/:id  → { title?, deleted?: boolean }  (rename, trash, restore)
// DELETE /api/canvas/:id  → delete for good (keeps a tombstone row for other devices)
import {
  type CanvasEnv,
  DRAWING_ID_PATTERN,
  LIMITS,
  type IncomingScene,
  handle,
  json,
  param,
  patchDrawing,
  purgeDrawing,
  readJson,
  readScene,
  requireOwned,
  requireUser,
  saveScene,
  toMeta,
} from "../../../server/canvas";

type Fn = PagesFunction<CanvasEnv, "id">;

export const onRequestGet: Fn = ({ request, env, params }) =>
  handle(async () => {
    const user = await requireUser(request, env);
    const id = param(params.id, DRAWING_ID_PATTERN, "drawing id");
    const row = await requireOwned(env, user.id, id);
    const scene = await readScene(env, user.id, id);
    return json({ drawing: toMeta(row), scene });
  });

export const onRequestPut: Fn = ({ request, env, params }) =>
  handle(async () => {
    const user = await requireUser(request, env);
    const id = param(params.id, DRAWING_ID_PATTERN, "drawing id");
    const body = await readJson<IncomingScene>(request, LIMITS.maxSceneBytes);
    const result = await saveScene(env, user.id, id, body, { allowCreate: true, allowTitle: true });
    return json(result);
  });

export const onRequestPatch: Fn = ({ request, env, params }) =>
  handle(async () => {
    const user = await requireUser(request, env);
    const id = param(params.id, DRAWING_ID_PATTERN, "drawing id");
    const body = await readJson<{ title?: unknown; deleted?: unknown }>(request, 4096);
    return json({ drawing: await patchDrawing(env, user.id, id, body) });
  });

export const onRequestDelete: Fn = ({ request, env, params }) =>
  handle(async () => {
    const user = await requireUser(request, env);
    const id = param(params.id, DRAWING_ID_PATTERN, "drawing id");
    await purgeDrawing(env, user.id, id);
    return json({ ok: true });
  });
