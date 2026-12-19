import type { CanvasEnv } from "./env";
import { HttpError } from "./http";
import { WS_PROTOCOL } from "./auth";

export interface Participant {
  name: string;
  role: "owner" | "editor";
}

export function cleanName(raw: string | null | undefined, fallback: string): string {
  const name = (raw ?? "").replace(/[\u0000-\u001f<>]/g, "").trim().slice(0, 40);
  return name || fallback;
}

/**
 * Hands an authorized WebSocket upgrade to the drawing's room (one Durable
 * Object per drawing, from workers/canvas-collab). Authorization happens in the
 * calling Function; the room trusts these headers because it has no public route.
 */
export async function forwardToRoom(
  env: CanvasEnv,
  request: Request,
  drawingId: string,
  participant: Participant,
): Promise<Response> {
  if (request.headers.get("Upgrade")?.toLowerCase() !== "websocket") {
    throw new HttpError(426, "Expected a WebSocket upgrade");
  }
  if (!env.CANVAS_ROOMS) throw new HttpError(501, "Live collaboration is not enabled on this server");

  const stub = env.CANVAS_ROOMS.get(env.CANVAS_ROOMS.idFromName(drawingId));
  const offered = (request.headers.get("Sec-WebSocket-Protocol") ?? "")
    .split(",")
    .map((p) => p.trim());
  return stub.fetch("https://canvas-room/connect", {
    headers: {
      Upgrade: "websocket",
      "x-canvas-drawing": drawingId,
      "x-canvas-name": encodeURIComponent(participant.name),
      "x-canvas-role": participant.role,
      "x-canvas-protocol": offered.includes(WS_PROTOCOL) ? WS_PROTOCOL : "",
    },
  });
}
