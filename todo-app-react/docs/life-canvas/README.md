# LIFE Canvas

Excalidraw whiteboards inside LIFE, synced through LIFE's Cloudflare backend,
and installable as their own desktop app. To wire it in, follow **[MERGE.md](MERGE.md)**.

## What users get

- **The full Excalidraw editor:** shapes, arrows that bind to shapes, freehand,
  text, images, frames, laser pointer, eraser, lock, group, align, flowchart
  shortcuts, search inside the canvas, command palette, the shape library
  (including "Browse libraries"), export to PNG, SVG, clipboard or
  `.excalidraw`, and import.
- **AI tools:** text → diagram (via Mermaid), Mermaid → diagram offline, and
  wireframe → HTML ("magic frame").
- **A canvas list:** thumbnails, search by title or by text inside drawings,
  rename, duplicate, trash and restore, delete forever, and import/export of
  `.excalidraw` files.
- **Sync:** saves to the device as you draw, works offline, and syncs to
  Cloudflare when online. Edits from different devices merge shape by shape,
  so they never overwrite each other.
- **Sharing:** view-only links (no login, they update as you draw), edit links,
  and live sessions with named cursors.
- **The LIFE Canvas desktop app:** "Install app" adds it to the Dock, Start
  menu or desktop (Chrome/Edge in one click; Safari via File → Add to Dock).
  One click opens a fresh sketch, and right-click gives "New sketch" or
  "All canvases". It shares the same login and sync, with nothing extra to deploy.
- **Fits LIFE:** follows its theme, brand blue, fonts and guest mode, and
  hooks into the sidebar, Ctrl+K search, voice commands and "Add to Notes".

## How it fits LIFE's stack

```
Browser (React 19 + react-router 7)            Cloudflare
─────────────────────────────────              ─────────────────────────────────────────
Excalidraw editor                              Pages Functions /api/canvas/*
  │ onChange (0.5 s)                             │ auth: LIFE's bearer token
  ▼                                              │ merge element-by-element (version wins)
IndexedDB "life_canvas" (own Dexie DB) ── push ─►│ D1: canvas_drawings / shares / files / ai_usage
  ▲  offline-first, dirty flags        ◄─ pull ──│ R2: scenes, images, thumbnails, libraries
  │                                  ?since=…    │
WebSocket ◄──── live edits + cursors ──────────► Durable Object "CanvasRoom" (one per drawing,
                                                 relay only, hibernates when idle)
```

Canvases deliberately stay out of the `/api/sync` workspace blob. That blob is
re-downloaded every 15 s by every device, and is already 470 KB (mostly two
notes with inline images). A drawing with a few pasted images would multiply
it, and could hit D1's 2 MB value limit.

## Layout

```
src/features/canvas/       index.tsx (public exports), config.ts (host adapter),
                           sync.ts (local-first engine), api.ts, db.ts, collab.ts,
                           library.ts, search.ts, keyboard.ts, appInstall.ts,
                           components/ (CanvasBoard, ShareDialog, …), pages/,
                           shared/ (merge + scene helpers used by client and server)
server/canvas/             auth.ts (integration point), store.ts (D1 + R2), ai.ts, …
functions/api/canvas/      route files (Pages Functions)
workers/canvas-collab/     Durable Object Worker for live sessions
schema/life_canvas.sql     D1 tables
public/                    canvas.webmanifest + icons (desktop app)
tests/canvas/              unit tests + API smoke test
config/                    vite and wrangler snippets
```

## Next step, if you want a true widget

A browser app cannot have a menu-bar icon, a global hotkey or an always-on-top
floating window. A thin Tauri wrapper that loads `/canvas/quick` from the
deployed site would add those, but is not included here. It would reuse
everything above unchanged, so the server needs nothing new. To give it to
users, ship signed `.dmg` and `.msi` files from a LIFE download page (the macOS
build needs an Apple Developer ID to pass Gatekeeper).
