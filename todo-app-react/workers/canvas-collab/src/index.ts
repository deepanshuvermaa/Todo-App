/**
 * Live collaboration rooms for LIFE Canvas: one Durable Object per drawing.
 *
 * The room only relays messages between the people in it. It stores nothing:
 * every client still saves through /api/canvas (which merges element by
 * element), so a room can restart or hibernate at any moment without losing
 * work. When someone joins, the people already in the room send their whole
 * scene to the newcomer, which covers edits made since the last save.
 *
 * Uses the WebSocket Hibernation API, so an idle room costs nothing.
 * This Worker has no public route: Pages reaches it only through the
 * CANVAS_ROOMS binding, after /api/canvas/.../collab has checked access.
 */
import { DurableObject } from "cloudflare:workers";

export interface Env {
  CANVAS_ROOMS: DurableObjectNamespace<CanvasRoom>;
}

interface Peer {
  sid: string;
  name: string;
  role: string;
  color: { background: string; stroke: string };
}

type ClientMessage =
  | { t: "els"; els: unknown[]; to?: string }
  | { t: "ptr"; x: number; y: number; tool?: string; b?: string; sel?: Record<string, true> }
  | { t: "idle"; s: string }
  | { t: "files"; ids: string[] };

const MAX_PEERS = 25;
const MAX_MESSAGE_CHARS = 4 * 1024 * 1024;

const PALETTE: Peer["color"][] = [
  { background: "#ffc9c9", stroke: "#e03131" },
  { background: "#b2f2bb", stroke: "#2f9e44" },
  { background: "#a5d8ff", stroke: "#1971c2" },
  { background: "#ffec99", stroke: "#f08c00" },
  { background: "#eebefa", stroke: "#9c36b5" },
  { background: "#99e9f2", stroke: "#0c8599" },
  { background: "#ffd8a8", stroke: "#e8590c" },
  { background: "#d0bfff", stroke: "#6741d9" },
];

export class CanvasRoom extends DurableObject<Env> {
  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    // Heartbeats are answered without waking the object.
    this.ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('{"t":"ping"}', '{"t":"pong"}'));
  }

  async fetch(request: Request): Promise<Response> {
    if (request.headers.get("Upgrade")?.toLowerCase() !== "websocket") {
      return new Response("Expected WebSocket", { status: 426 });
    }
    const sockets = this.ctx.getWebSockets();
    if (sockets.length >= MAX_PEERS) return new Response("This canvas has too many people in it", { status: 429 });

    const others = sockets.map((ws) => ws.deserializeAttachment() as Peer).filter(Boolean);
    const taken = new Set(others.map((p) => p.color.stroke));
    const color = PALETTE.find((c) => !taken.has(c.stroke)) ?? PALETTE[others.length % PALETTE.length];

    const peer: Peer = {
      sid: crypto.randomUUID(),
      name: safeDecode(request.headers.get("x-canvas-name")) || "Guest",
      role: request.headers.get("x-canvas-role") === "owner" ? "owner" : "editor",
      color,
    };

    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair);
    this.ctx.acceptWebSocket(server);
    server.serializeAttachment(peer);

    server.send(JSON.stringify({ t: "welcome", you: peer, peers: others }));
    this.broadcast(JSON.stringify({ t: "join", peer }), server);

    const headers = new Headers();
    const protocol = request.headers.get("x-canvas-protocol");
    if (protocol) headers.set("Sec-WebSocket-Protocol", protocol);
    return new Response(null, { status: 101, webSocket: client, headers });
  }

  async webSocketMessage(ws: WebSocket, message: string | ArrayBuffer): Promise<void> {
    if (typeof message !== "string" || message.length > MAX_MESSAGE_CHARS) return;
    let msg: ClientMessage;
    try {
      msg = JSON.parse(message) as ClientMessage;
    } catch {
      return;
    }
    const peer = ws.deserializeAttachment() as Peer;

    switch (msg.t) {
      case "els": {
        if (!Array.isArray(msg.els)) return;
        const out = JSON.stringify({ t: "els", from: peer.sid, els: msg.els });
        if (typeof msg.to === "string") this.sendTo(msg.to, out);
        else this.broadcast(out, ws);
        return;
      }
      case "ptr": {
        if (!Number.isFinite(msg.x) || !Number.isFinite(msg.y)) return;
        this.broadcast(
          JSON.stringify({
            t: "ptr",
            from: peer.sid,
            x: msg.x,
            y: msg.y,
            tool: msg.tool === "laser" ? "laser" : "pointer",
            b: msg.b === "down" ? "down" : "up",
            sel: msg.sel && typeof msg.sel === "object" ? msg.sel : undefined,
          }),
          ws,
        );
        return;
      }
      case "idle": {
        const s = msg.s === "idle" || msg.s === "away" ? msg.s : "active";
        this.broadcast(JSON.stringify({ t: "idle", from: peer.sid, s }), ws);
        return;
      }
      case "files": {
        if (!Array.isArray(msg.ids)) return;
        const ids = msg.ids.filter((id) => typeof id === "string" && id.length <= 128).slice(0, 200);
        this.broadcast(JSON.stringify({ t: "files", from: peer.sid, ids }), ws);
        return;
      }
    }
  }

  async webSocketClose(ws: WebSocket, code: number, reason: string): Promise<void> {
    this.leave(ws);
    try {
      ws.close(code, reason);
    } catch {
      /* already closed */
    }
  }

  async webSocketError(ws: WebSocket): Promise<void> {
    this.leave(ws);
  }

  private leave(ws: WebSocket): void {
    const peer = ws.deserializeAttachment() as Peer | null;
    if (peer) this.broadcast(JSON.stringify({ t: "leave", sid: peer.sid }), ws);
  }

  private broadcast(data: string, except?: WebSocket): void {
    for (const ws of this.ctx.getWebSockets()) {
      if (ws === except) continue;
      try {
        ws.send(data);
      } catch {
        /* socket is closing */
      }
    }
  }

  private sendTo(sid: string, data: string): void {
    for (const ws of this.ctx.getWebSockets()) {
      const peer = ws.deserializeAttachment() as Peer | null;
      if (peer?.sid === sid) {
        try {
          ws.send(data);
        } catch {
          /* socket is closing */
        }
        return;
      }
    }
  }
}

function safeDecode(value: string | null): string {
  if (!value) return "";
  try {
    return decodeURIComponent(value).slice(0, 40);
  } catch {
    return "";
  }
}

export default {
  fetch(): Response {
    return new Response("Not found", { status: 404 });
  },
} satisfies ExportedHandler<Env>;
