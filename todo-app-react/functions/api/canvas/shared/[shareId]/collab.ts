// GET /api/canvas/shared/:shareId/collab?name=<display name>  (WebSocket, edit links only)
import {
  type CanvasEnv,
  HttpError,
  SHARE_ID_PATTERN,
  cleanName,
  forwardToRoom,
  handle,
  param,
  resolveShare,
} from "../../../../../server/canvas";

export const onRequestGet: PagesFunction<CanvasEnv, "shareId"> = ({ request, env, params }) =>
  handle(async () => {
    const shareId = param(params.shareId, SHARE_ID_PATTERN, "share id");
    const { share, drawing } = await resolveShare(env, shareId);
    if (share.role !== "edit") throw new HttpError(403, "This link is view-only");
    const name = cleanName(new URL(request.url).searchParams.get("name"), "Guest");
    return forwardToRoom(env, request, drawing.id, { name, role: "editor" });
  });
