// GET /api/canvas/:id/collab  (WebSocket; token sent as subprotocol: ["life-canvas", <token>])
import {
  type CanvasEnv,
  DRAWING_ID_PATTERN,
  cleanName,
  forwardToRoom,
  handle,
  param,
  requireOwned,
  requireUser,
} from "../../../../server/canvas";

export const onRequestGet: PagesFunction<CanvasEnv, "id"> = ({ request, env, params }) =>
  handle(async () => {
    const user = await requireUser(request, env);
    const id = param(params.id, DRAWING_ID_PATTERN, "drawing id");
    await requireOwned(env, user.id, id);
    const fallback = user.email ? user.email.split("@")[0] : "Owner";
    return forwardToRoom(env, request, id, { name: cleanName(user.name, fallback), role: "owner" });
  });
