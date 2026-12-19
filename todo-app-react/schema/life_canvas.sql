-- LIFE Canvas (Excalidraw) tables for your existing D1 database.
-- Idempotent: safe to run more than once.
--
-- Either copy this into your migrations folder with the next free number
-- (e.g. migrations/00NN_life_canvas.sql) and run `wrangler d1 migrations apply`,
-- or run it once directly:
--   npx wrangler d1 execute <your-db-name> --remote --file=schema/life_canvas.sql

-- One row per drawing. Scene content lives in R2; this is the index.
CREATE TABLE IF NOT EXISTS canvas_drawings (
  id            TEXT PRIMARY KEY,
  user_id       TEXT NOT NULL,
  title         TEXT NOT NULL DEFAULT 'Untitled',
  version       INTEGER NOT NULL DEFAULT 0,      -- bumps on every content/title change
  element_count INTEGER NOT NULL DEFAULT 0,
  search_text   TEXT NOT NULL DEFAULT '',        -- text inside the drawing, for search
  file_ids      TEXT NOT NULL DEFAULT '[]',      -- JSON array of image file ids in use
  has_thumbnail INTEGER NOT NULL DEFAULT 0,
  created_at    TEXT NOT NULL,
  updated_at    TEXT NOT NULL,
  deleted_at    TEXT,                            -- in the trash
  purged        INTEGER NOT NULL DEFAULT 0       -- deleted for good (tombstone)
);
CREATE INDEX IF NOT EXISTS idx_canvas_drawings_user_updated ON canvas_drawings (user_id, updated_at);

-- Share links: "view" = read-only, "edit" = live collaboration.
CREATE TABLE IF NOT EXISTS canvas_shares (
  id         TEXT PRIMARY KEY,                   -- 128-bit random, the link secret
  drawing_id TEXT NOT NULL,
  user_id    TEXT NOT NULL,
  role       TEXT NOT NULL CHECK (role IN ('view', 'edit')),
  created_at TEXT NOT NULL,
  revoked_at TEXT
);
CREATE INDEX IF NOT EXISTS idx_canvas_shares_drawing ON canvas_shares (drawing_id);

-- Uploaded images (content-addressed, stored once per user).
CREATE TABLE IF NOT EXISTS canvas_files (
  user_id    TEXT NOT NULL,
  file_id    TEXT NOT NULL,
  mime_type  TEXT NOT NULL,
  size       INTEGER NOT NULL,
  created_at TEXT NOT NULL,
  PRIMARY KEY (user_id, file_id)
);

-- Daily AI request counter per user.
CREATE TABLE IF NOT EXISTS canvas_ai_usage (
  user_id TEXT NOT NULL,
  day     TEXT NOT NULL,
  count   INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (user_id, day)
);
