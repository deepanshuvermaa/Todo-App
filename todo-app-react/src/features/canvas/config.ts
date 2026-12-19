/**
 * Everything the canvas feature needs from the host app, in one place.
 * Defaults match the live LIFE app (read from its production bundle):
 *   - session in localStorage["life_auth_session"] = { id, email, name, role, provider, token, isGuest }
 *   - dark mode = `dark` class on <html> (set from localStorage["life_theme"])
 *   - API under /api on the same origin (Cloudflare Pages Functions)
 * If you would rather read these from the Zustand store, call configureCanvas()
 * once at startup (see MERGE.md, step 6).
 */
export interface CanvasSession {
  id: string;
  email?: string | null;
  name?: string | null;
  token?: string | null;
  isGuest?: boolean;
}

export interface CanvasConfig {
  apiBase: string;
  /** Path that serves Excalidraw's fonts (copied there by scripts/copy-excalidraw-assets.mjs). */
  assetPath: string;
  routes: {
    list: string;
    editor: (id: string) => string;
    shared: (shareId: string) => string;
  };
  /** Shows the AI tools (text to diagram, wireframe to code). The server returns 501 if not configured. */
  aiEnabled: boolean;
  getSession: () => CanvasSession | null;
  /** Called when the server says the session expired. */
  onAuthExpired: () => void;
  /**
   * Optional: shows "Add to Notes" in the editor menu. Wire it to the store's
   * addNote (MERGE.md, step 8). Keep the note small: link to `url` and, if
   * you want a preview, a small thumbnail, not the full drawing.
   */
  onAddToNotes?: (canvas: { id: string; title: string; url: string; thumbnail: Blob | null }) => void | Promise<void>;
}

const SESSION_KEY = "life_auth_session";

function readStoredSession(): CanvasSession | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const s = JSON.parse(raw) as CanvasSession;
    return s && typeof s.id === "string" ? s : null;
  } catch {
    return null;
  }
}

export const canvasConfig: CanvasConfig = {
  apiBase: "/api/canvas",
  assetPath: "/excalidraw-assets/",
  routes: {
    list: "/canvas",
    editor: (id) => `/canvas/${id}`,
    shared: (shareId) => `/canvas/s/${shareId}`,
  },
  aiEnabled: true,
  getSession: readStoredSession,
  onAuthExpired: () => {},
};

export function configureCanvas(overrides: Partial<CanvasConfig>): void {
  Object.assign(canvasConfig, overrides);
}

/** Signed-in, non-guest session with a token: cloud sync is possible. */
export function cloudSession(): (CanvasSession & { token: string }) | null {
  const s = canvasConfig.getSession();
  if (!s || s.isGuest || !s.token) return null;
  return s as CanvasSession & { token: string };
}

/** Whose drawings this device shows: the user id, or "guest". */
export function currentOwnerId(): string {
  const s = canvasConfig.getSession();
  return s && !s.isGuest ? s.id : "guest";
}

export function displayName(): string {
  const s = canvasConfig.getSession();
  if (!s || s.isGuest) return "Guest";
  return s.name || (s.email ? s.email.split("@")[0] : "Me");
}
