// GET /api/canvas?since=<iso>  → the signed-in user's drawings (changed since `since`)
import { type CanvasEnv, handle, json, listDrawings, nowIso, requireUser } from "../../../server/canvas";

/** Small overlap so writes racing the previous poll are never skipped. */
const SINCE_OVERLAP_MS = 5000;

export const onRequestGet: PagesFunction<CanvasEnv> = ({ request, env }) =>
  handle(async () => {
    const user = await requireUser(request, env);
    const serverTime = nowIso();
    const raw = new URL(request.url).searchParams.get("since");
    const sinceMs = raw ? Date.parse(raw) : NaN;
    const since = Number.isFinite(sinceMs) ? new Date(sinceMs - SINCE_OVERLAP_MS).toISOString() : null;
    const drawings = await listDrawings(env, user.id, since);
    return json({ drawings, serverTime });
  });
