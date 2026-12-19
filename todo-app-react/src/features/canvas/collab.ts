/**
 * Client for a live collaboration room (workers/canvas-collab).
 * Messages are small JSON frames; scenes are split into chunks so no frame
 * exceeds the WebSocket message limit.
 */
import type { SyncElement } from "./shared/merge";

export interface RoomPeer {
  sid: string;
  name: string;
  role: string;
  color: { background: string; stroke: string };
}

export type CollabStatus = "off" | "connecting" | "connected" | "reconnecting" | "unavailable";

export interface CollabHandlers {
  onStatus(status: CollabStatus): void;
  onWelcome(you: RoomPeer, peers: RoomPeer[]): void;
  onJoin(peer: RoomPeer): void;
  onLeave(sid: string): void;
  onElements(elements: SyncElement[], from: string): void;
  onPointer(from: string, pointer: { x: number; y: number; tool: "pointer" | "laser" }, button: "up" | "down", selected?: Record<string, true>): void;
  onIdle(from: string, state: "active" | "idle" | "away"): void;
  onFiles(ids: string[]): void;
}

type ServerMessage =
  | { t: "welcome"; you: RoomPeer; peers: RoomPeer[] }
  | { t: "join"; peer: RoomPeer }
  | { t: "leave"; sid: string }
  | { t: "els"; from: string; els: SyncElement[] }
  | { t: "ptr"; from: string; x: number; y: number; tool: "pointer" | "laser"; b: "up" | "down"; sel?: Record<string, true> }
  | { t: "idle"; from: string; s: "active" | "idle" | "away" }
  | { t: "files"; from: string; ids: string[] }
  | { t: "pong" };

const CHUNK_CHARS = 256 * 1024;
const HEARTBEAT_MS = 25_000;
const POINTER_THROTTLE_MS = 50;
const MAX_FAILED_ATTEMPTS = 5;

export class CollabClient {
  private ws: WebSocket | null = null;
  private heartbeat: ReturnType<typeof setInterval> | undefined;
  private retry: ReturnType<typeof setTimeout> | undefined;
  private failures = 0;
  private wanted = false;
  private everConnected = false;
  private lastPointerAt = 0;
  private pendingPointer: (() => void) | null = null;
  private pointerTimer: ReturnType<typeof setTimeout> | undefined;

  constructor(
    private readonly endpoint: () => { url: string; protocols: string[] } | null,
    private readonly handlers: CollabHandlers,
  ) {}

  get connected(): boolean {
    return this.ws?.readyState === WebSocket.OPEN;
  }

  connect(): void {
    this.wanted = true;
    this.open();
  }

  disconnect(): void {
    this.wanted = false;
    clearTimeout(this.retry);
    clearInterval(this.heartbeat);
    clearTimeout(this.pointerTimer);
    this.ws?.close(1000, "left");
    this.ws = null;
    this.handlers.onStatus("off");
  }

  private open(): void {
    const target = this.endpoint();
    if (!target) {
      this.handlers.onStatus("unavailable");
      return;
    }
    this.handlers.onStatus(this.everConnected ? "reconnecting" : "connecting");
    let ws: WebSocket;
    try {
      ws = new WebSocket(target.url, target.protocols);
    } catch {
      this.scheduleRetry();
      return;
    }
    this.ws = ws;
    ws.addEventListener("open", () => {
      this.failures = 0;
      this.everConnected = true;
      this.handlers.onStatus("connected");
      clearInterval(this.heartbeat);
      this.heartbeat = setInterval(() => this.send({ t: "ping" }), HEARTBEAT_MS);
    });
    ws.addEventListener("message", (event) => this.receive(event.data));
    ws.addEventListener("close", () => {
      clearInterval(this.heartbeat);
      if (this.ws === ws) this.ws = null;
      if (this.wanted) this.scheduleRetry();
    });
  }

  private scheduleRetry(): void {
    this.failures++;
    if (this.failures > MAX_FAILED_ATTEMPTS && !this.everConnected) {
      this.wanted = false;
      this.handlers.onStatus("unavailable");
      return;
    }
    this.handlers.onStatus("reconnecting");
    const delay = Math.min(30_000, 1000 * 2 ** Math.min(this.failures, 5));
    clearTimeout(this.retry);
    this.retry = setTimeout(() => this.wanted && this.open(), delay);
  }

  private receive(raw: unknown): void {
    if (typeof raw !== "string") return;
    let msg: ServerMessage;
    try {
      msg = JSON.parse(raw) as ServerMessage;
    } catch {
      return;
    }
    switch (msg.t) {
      case "welcome":
        return this.handlers.onWelcome(msg.you, msg.peers);
      case "join":
        return this.handlers.onJoin(msg.peer);
      case "leave":
        return this.handlers.onLeave(msg.sid);
      case "els":
        return this.handlers.onElements(msg.els, msg.from);
      case "ptr":
        return this.handlers.onPointer(msg.from, { x: msg.x, y: msg.y, tool: msg.tool }, msg.b, msg.sel);
      case "idle":
        return this.handlers.onIdle(msg.from, msg.s);
      case "files":
        return this.handlers.onFiles(msg.ids);
    }
  }

  private send(data: object): boolean {
    if (!this.connected) return false;
    try {
      this.ws!.send(JSON.stringify(data));
      return true;
    } catch {
      return false;
    }
  }

  /** Sends elements in chunks; `to` targets one peer (scene for a newcomer). */
  sendElements(elements: readonly SyncElement[], to?: string): void {
    if (!elements.length || !this.connected) return;
    let batch: SyncElement[] = [];
    let size = 0;
    for (const el of elements) {
      const len = JSON.stringify(el).length;
      if (batch.length && size + len > CHUNK_CHARS) {
        this.send({ t: "els", els: batch, to });
        batch = [];
        size = 0;
      }
      batch.push(el);
      size += len;
    }
    if (batch.length) this.send({ t: "els", els: batch, to });
  }

  sendPointer(pointer: { x: number; y: number; tool: "pointer" | "laser" }, button: "up" | "down", selected?: Record<string, true>): void {
    const fire = () => {
      this.lastPointerAt = Date.now();
      this.pendingPointer = null;
      this.send({ t: "ptr", x: pointer.x, y: pointer.y, tool: pointer.tool, b: button, sel: selected });
    };
    const wait = POINTER_THROTTLE_MS - (Date.now() - this.lastPointerAt);
    if (wait <= 0) return fire();
    this.pendingPointer = fire;
    clearTimeout(this.pointerTimer);
    this.pointerTimer = setTimeout(() => this.pendingPointer?.(), wait);
  }

  sendIdle(state: "active" | "idle" | "away"): void {
    this.send({ t: "idle", s: state });
  }

  sendFiles(ids: string[]): void {
    if (ids.length) this.send({ t: "files", ids });
  }
}
