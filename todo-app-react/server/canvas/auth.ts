/**
 * The LIFE client sends `Authorization: Bearer <token>`, where <token> is the
 * value /api/auth/session returned at login (stored in localStorage under
 * `life_auth_session`). It is checked by the same verifier /api/sync uses;
 * its payload carries the lowercased email as `uid`, which is also the
 * client session's `id`. Bad, expired or unverifiable tokens return null
 * (fails closed, never open).
 */
import { verifySessionToken as verifyLifeToken } from "../../functions/api/auth/_crypto.js";
import type { CanvasEnv } from "./env";
import { HttpError } from "./http";

export interface CanvasUser {
  id: string;
  email?: string;
  name?: string;
}

export async function verifySessionToken(token: string, env: CanvasEnv): Promise<CanvasUser | null> {
  const payload = await verifyLifeToken(token, env);
  if (!payload || typeof payload.uid !== "string" || !payload.uid) return null;
  return { id: payload.uid, email: payload.uid };
}

function bearer(request: Request): string | null {
  const header = request.headers.get("Authorization");
  if (!header || !header.startsWith("Bearer ")) return null;
  const token = header.slice(7).trim();
  return token || null;
}

/** Browsers cannot set headers on a WebSocket, so the token rides as a subprotocol. */
export const WS_PROTOCOL = "life-canvas";

function websocketToken(request: Request): string | null {
  const header = request.headers.get("Sec-WebSocket-Protocol");
  if (!header) return null;
  const offered = header.split(",").map((p) => p.trim());
  if (!offered.includes(WS_PROTOCOL)) return null;
  return offered.find((p) => p !== WS_PROTOCOL) ?? null;
}

export async function requireUser(request: Request, env: CanvasEnv): Promise<CanvasUser> {
  const token = bearer(request) ?? websocketToken(request);
  const user = token ? await verifySessionToken(token, env) : null;
  if (!user) throw new HttpError(401, "Session expired. Please sign in again.");
  return user;
}
