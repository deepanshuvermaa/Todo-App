/**
 * Bindings the canvas Functions need. Add these to your Pages project
 * (see docs/life-canvas/config/wrangler.pages.snippet.toml).
 */
export interface CanvasEnv {
  /** LIFE's D1 database (the one /api/sync already uses). */
  todo_db: D1Database;
  /** New R2 bucket for scenes, images, thumbnails and libraries. */
  CANVAS_BUCKET: R2Bucket;
  /** Optional: Durable Object namespace from workers/canvas-collab (live collaboration). */
  CANVAS_ROOMS?: DurableObjectNamespace;
  /** Optional: enables the AI text-to-diagram and wireframe-to-code tools. */
  ANTHROPIC_API_KEY?: string;
  /** Optional: model override for the AI tools. Defaults to claude-opus-5-5. */
  CANVAS_AI_MODEL?: string;
  /** Optional: AI requests per user per day. Defaults to 50. */
  CANVAS_AI_DAILY_LIMIT?: string;
  /** Optional: session signing secret (else functions/api/auth/_crypto.js keeps one in D1). */
  SESSION_SECRET?: string;
}

export function canvasDb(env: CanvasEnv): D1Database {
  return env.todo_db;
}
