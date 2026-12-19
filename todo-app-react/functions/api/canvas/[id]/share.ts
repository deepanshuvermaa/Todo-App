// GET    /api/canvas/:id/share              → active share links
// POST   /api/canvas/:id/share  { role }    → new link ("view" = read-only, "edit" = live collaboration)
// DELETE /api/canvas/:id/share?shareId=...  → revoke a link
import {
  type CanvasEnv,
  DRAWING_ID_PATTERN,
  HttpError,
  SHARE_ID_PATTERN,
  createShare,
  handle,
  json,
  listShares,
  param,
  readJson,
  requireOwned,
  requireUser,
  revokeShare,
} from "../../../../server/canvas";

type Fn = PagesFunction<CanvasEnv, "id">;

export const onRequestGet: Fn = ({ request, env, params }) =>
  handle(async () => {
    const user = await requireUser(request, env);
    const id = param(params.id, DRAWING_ID_PATTERN, "drawing id");
    return json({ shares: await listShares(env, user.id, id) });
  });

export const onRequestPost: Fn = ({ request, env, params }) =>
  handle(async () => {
    const user = await requireUser(request, env);
    const id = param(params.id, DRAWING_ID_PATTERN, "drawing id");
    const body = await readJson<{ role?: unknown }>(request, 1024);
    if (body.role !== "view" && body.role !== "edit") throw new HttpError(400, 'role must be "view" or "edit"');
    return json({ share: await createShare(env, user.id, id, body.role) }, 201);
  });

export const onRequestDelete: Fn = ({ request, env, params }) =>
  handle(async () => {
    const user = await requireUser(request, env);
    const id = param(params.id, DRAWING_ID_PATTERN, "drawing id");
    const shareId = param(new URL(request.url).searchParams.get("shareId") ?? undefined, SHARE_ID_PATTERN, "share id");
    await requireOwned(env, user.id, id);
    await revokeShare(env, user.id, id, shareId);
    return json({ ok: true });
  });
