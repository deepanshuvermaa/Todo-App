import { canvasConfig, cloudSession } from "./config";
import type { SyncElement } from "./shared/merge";
import type { DrawingMetaDTO, ShareDTO, ShareRole, StoredScene } from "./shared/sceneInfo";

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

interface RequestOptions {
  method?: string;
  json?: unknown;
  body?: BodyInit;
  contentType?: string;
  auth?: boolean;
  signal?: AbortSignal;
}

async function request(path: string, opts: RequestOptions = {}): Promise<Response> {
  const headers: Record<string, string> = {};
  if (opts.auth !== false) {
    const session = cloudSession();
    if (!session) throw new ApiError(401, "Not signed in");
    headers.Authorization = `Bearer ${session.token}`;
  }
  let body = opts.body;
  if (opts.json !== undefined) {
    headers["Content-Type"] = "application/json";
    body = JSON.stringify(opts.json);
  } else if (opts.contentType) {
    headers["Content-Type"] = opts.contentType;
  }
  let res: Response;
  try {
    res = await fetch(canvasConfig.apiBase + path, { method: opts.method ?? "GET", headers, body, signal: opts.signal });
  } catch (err) {
    if ((err as Error).name === "AbortError") throw err;
    throw new ApiError(0, "Network unavailable");
  }
  if (!res.ok) {
    let message = res.statusText;
    try {
      message = ((await res.json()) as { error?: string }).error ?? message;
    } catch {
      /* not JSON */
    }
    if (res.status === 401 && opts.auth !== false) canvasConfig.onAuthExpired();
    throw new ApiError(res.status, message);
  }
  return res;
}

const asJson = async <T>(res: Response) => (await res.json()) as T;

export interface SaveResponse {
  drawing: DrawingMetaDTO;
  elements?: SyncElement[];
  appState?: Record<string, unknown>;
}

export interface SharedScene {
  role: ShareRole;
  drawing: { id: string; title: string; updatedAt: string; version: number };
  scene: StoredScene;
}

export const canvasApi = {
  list: (since: string | null) =>
    request(since ? `?since=${encodeURIComponent(since)}` : "").then(
      asJson<{ drawings: DrawingMetaDTO[]; serverTime: string }>,
    ),
  get: (id: string, signal?: AbortSignal) =>
    request(`/${id}`, { signal }).then(asJson<{ drawing: DrawingMetaDTO; scene: StoredScene }>),
  save: (id: string, payload: { title?: string; elements: readonly SyncElement[]; appState?: Record<string, unknown> }) =>
    request(`/${id}`, { method: "PUT", json: payload }).then(asJson<SaveResponse>),
  patch: (id: string, patch: { title?: string; deleted?: boolean }) =>
    request(`/${id}`, { method: "PATCH", json: patch }).then(asJson<{ drawing: DrawingMetaDTO }>),
  purge: (id: string) => request(`/${id}`, { method: "DELETE" }),

  putThumbnail: (id: string, blob: Blob) =>
    request(`/${id}/thumbnail`, { method: "PUT", body: blob, contentType: blob.type || "image/webp" }),
  getThumbnail: (id: string) => request(`/${id}/thumbnail`).then((r) => r.blob()),

  putFile: (fileId: string, blob: Blob) =>
    request(`/files/${encodeURIComponent(fileId)}`, { method: "PUT", body: blob, contentType: blob.type }),
  getFile: (fileId: string) => request(`/files/${encodeURIComponent(fileId)}`).then((r) => r.blob()),

  getLibrary: () => request("/library").then(asJson<{ libraryItems: unknown[] }>),
  putLibrary: (libraryItems: unknown[]) => request("/library", { method: "PUT", json: { libraryItems } }),

  listShares: (id: string) => request(`/${id}/share`).then(asJson<{ shares: ShareDTO[] }>),
  createShare: (id: string, role: ShareRole) =>
    request(`/${id}/share`, { method: "POST", json: { role } }).then(asJson<{ share: ShareDTO }>),
  revokeShare: (id: string, shareId: string) =>
    request(`/${id}/share?shareId=${encodeURIComponent(shareId)}`, { method: "DELETE" }),

  shared: {
    get: (shareId: string) => request(`/shared/${shareId}`, { auth: false }).then(asJson<SharedScene>),
    save: (shareId: string, payload: { elements: readonly SyncElement[]; appState?: Record<string, unknown> }) =>
      request(`/shared/${shareId}`, { method: "PUT", json: payload, auth: false }).then(
        asJson<{ drawing: SharedScene["drawing"]; elements?: SyncElement[]; appState?: Record<string, unknown> }>,
      ),
    getFile: (shareId: string, fileId: string) =>
      request(`/shared/${shareId}/files/${encodeURIComponent(fileId)}`, { auth: false }).then((r) => r.blob()),
    putFile: (shareId: string, fileId: string, blob: Blob) =>
      request(`/shared/${shareId}/files/${encodeURIComponent(fileId)}`, {
        method: "PUT",
        body: blob,
        contentType: blob.type,
        auth: false,
      }),
  },

  ai: {
    textToDiagram: (prompt: string) =>
      request("/ai/text-to-diagram", { method: "POST", json: { prompt } }).then(
        asJson<{ mermaid: string; rateLimit: number; rateLimitRemaining: number }>,
      ),
    diagramToCode: (payload: { image: string; texts: string; theme: "light" | "dark" }) =>
      request("/ai/diagram-to-code", { method: "POST", json: payload }).then(asJson<{ html: string }>),
  },
};

/** WebSocket URL + subprotocols for a live session. */
export function collabEndpoint(target: { drawingId: string } | { shareId: string; name: string }): {
  url: string;
  protocols: string[];
} | null {
  const origin = location.origin.replace(/^http/, "ws");
  if ("drawingId" in target) {
    const session = cloudSession();
    if (!session) return null;
    return { url: `${origin}${canvasConfig.apiBase}/${target.drawingId}/collab`, protocols: ["life-canvas", session.token] };
  }
  return {
    url: `${origin}${canvasConfig.apiBase}/shared/${target.shareId}/collab?name=${encodeURIComponent(target.name)}`,
    protocols: ["life-canvas"],
  };
}
