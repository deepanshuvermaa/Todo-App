# Merging LIFE Canvas into the LIFE app

This guide is for whoever wires this folder into the LIFE repository (the
React 19 + Vite + react-router-dom 7 app on Cloudflare Pages, with Pages
Functions and D1). This folder was built from outside the repo, from the live
production bundle, so a few names below are inferred. Each one is marked
**check**: confirm it against the real code before relying on it.

Do the steps in order. Steps 1–9 make it work; step 10 verifies it.

---

## 1. Copy the folders

Copy each one to the same path at the root of the LIFE repo. The server code
imports `../../src/features/canvas/shared/*`, so keep the layout:

| From this folder | To the LIFE repo | What it is |
|---|---|---|
| `src/features/canvas/` | `src/features/canvas/` | The feature (pages, sync, editor) |
| `server/canvas/` | `server/canvas/` | Shared server code for the Functions |
| `functions/api/canvas/` | `functions/api/canvas/` | Pages Functions (`/api/canvas/*`) |
| `workers/canvas-collab/` | `workers/canvas-collab/` | Durable Object Worker for live sessions (deployed separately) |
| `schema/life_canvas.sql` | your migrations folder (step 9) | D1 tables |
| `public/canvas.webmanifest`, `public/canvas-icons/` | `public/` | The installable "LIFE Canvas" app |
| `scripts/copy-excalidraw-assets.mjs` | `scripts/` | Copies Excalidraw fonts to `public/` |
| `tests/canvas/` | `tests/canvas/` | Unit tests + API smoke test |
| `config/*.snippet.*` | do not copy | Reference for steps 2 and 9 |

If the app's `tsconfig` has an `include` list, add `server` and `functions`, or
give the Functions their own tsconfig with `"types": ["@cloudflare/workers-types"]`.

## 2. Dependencies and build

```bash
npm i @excalidraw/excalidraw@0.18.1 dexie lucide-react @anthropic-ai/sdk
npm i -D @cloudflare/workers-types vitest
```

`dexie` and `lucide-react` are already used by LIFE (**check** the versions:
the code needs Dexie 4). `@anthropic-ai/sdk` is only needed for the AI tools.

In `package.json`:

```json
"predev": "node scripts/copy-excalidraw-assets.mjs",
"prebuild": "node scripts/copy-excalidraw-assets.mjs"
```

Add `public/excalidraw-assets/` to `.gitignore`: it is generated, about 13 MB.

In `vite.config`, merge the marked lines from `config/vite.config.snippet.ts`
into the existing `VitePWA({...})` call (`maximumFileSizeToCacheInBytes`,
`globIgnores`, `navigateFallbackDenylist`, `runtimeCaching`). Without the size
bump, the Excalidraw chunk is left out of the precache and the canvas won't
open offline.

## 3. Routes

LIFE declares `<Route path=... element={<LazyPage/>}>` inside `<Routes>`, wrapped
in `<Suspense>` (production bundle: `/notes` → `NotesManager`, etc.).

```tsx
import { canvasAppRoutes, canvasPublicRoutes } from "./features/canvas";

// Inside the signed-in/guest layout, next to /notes, /habits, …:
{canvasAppRoutes.map((r) => <Route key={r.path} path={r.path} element={r.element} />)}

// OUTSIDE the sign-in gate, so share links open for people without an account:
{canvasPublicRoutes.map((r) => <Route key={r.path} path={r.path} element={<Suspense fallback={null}>{r.element}</Suspense>} />)}
```

App routes: `/canvas` (list), `/canvas/quick` (new sketch, where the installed
app opens), `/canvas/:id` (editor). Public route: `/canvas/s/:shareId`.
**Check** how the app gates on `isAuthenticated`/`isGuest`. The public route
must render even when the user is signed out.

The editor and share pages render full-screen (`position: fixed; z-index: 1000`)
over the app chrome, so they work inside the existing layout. If the mobile nav
or toasts sit above them, raise `.life-canvas-board`'s z-index in `canvas.css`.

## 4. Navigation, voice and search

- **Side nav:** add `canvasNavItem` to one of the section arrays (the ones with
  `{ id: "notes", label: "Notes", icon, path: "/notes", count }`). It has the
  same shape.
- **Mobile:** add it to the "More" menu. The bottom bar is Home, Tasks, Capture,
  Notes, More.
- **Voice commands:** add `canvasVoiceCommand` to the navigation list (entries
  like `{ keywords: ["notes vault", "notes", "documents"], path: "/notes", label: "Notes" }`).
- **Ctrl+K palette:** call `searchCanvases(query)` and show results. Each has
  `{ id, title, snippet, path }`. It searches titles and the text written inside
  drawings, and works offline.

## 5. Keyboard guard (required)

LIFE's global shortcut hook listens on `window` for Ctrl+K, Ctrl+Shift+K,
Escape, Ctrl/Alt combos and **plain letters**. Excalidraw uses plain letters for
tools (R rectangle, T text, …) and Ctrl+K for links, so both would fire. Add one
line at the top of that hook's keydown handler:

```ts
import { isCanvasEditorActive } from "./features/canvas";
// first line of the handler:
if (isCanvasEditorActive()) return;
```

The editor sets the flag while it is open. Do not stop propagation instead:
Excalidraw also listens on `window`.

## 6. Session and theme (works as-is)

Defaults match production: the session is read from
`localStorage["life_auth_session"]` (`{ id, email, name, token, isGuest }`), and
dark mode from the `dark` class on `<html>`. To read from the Zustand store
instead, call once at startup:

```ts
configureCanvas({
  getSession: () => { const s = useStore.getState(); return s.isAuthenticated ? { id: s.userId, email: s.userEmail, token: /* … */, isGuest: s.isGuest } : null; },
  onAuthExpired: () => useStore.getState().signOut(),
});
```

Guests get the full editor; their canvases stay on the device. After sign-in,
the list page offers "Move to my account".

## 7. Sign-out

In the store's `signOut()`, next to `await vt.clear()`:

```ts
import { clearCanvasLocalData } from "./features/canvas";
await clearCanvasLocalData();
```

Canvases use their own IndexedDB database (`life_canvas`). Do **not** add
tables to the app's existing Dexie database: it deletes itself on any schema
version change.

## 8. "Add to Notes" (optional)

```ts
configureCanvas({
  onAddToNotes: async ({ id, title, url, thumbnail }) => {
    await useStore.getState().addNote({ title, content: `Canvas: ${url}`, tags: ["canvas"] });
  },
});
```

Keep the note to a link. Notes live in the `/api/sync` blob that every device
downloads every 15 s, and two notes with inline images already make up 465 KB
of the 470 KB blob. If you add the thumbnail, keep it small.

## 9. Cloudflare

1. **Auth (required, do this first).** Open `server/canvas/auth.ts` and make
   `verifySessionToken` call the token check that `functions/api/sync` already
   uses. The default verifier only accepts `base64url(payload).base64url(HMAC-SHA256)`
   tokens signed with `CANVAS_AUTH_SECRET`/`AUTH_SECRET`/`SESSION_SECRET`/`JWT_SECRET`.
   If yours differ, every request gets 401. It fails closed, never open.
2. **D1:** add `schema/life_canvas.sql` as the next migration and apply it,
   or run `npx wrangler d1 execute <db> --remote --file=schema/life_canvas.sql`.
   If the D1 binding isn't named `DB`, change `canvasDb()` in `server/canvas/env.ts`.
3. **R2:** `npx wrangler r2 bucket create life-canvas`, then bind it as
   `CANVAS_BUCKET` (see `config/wrangler.pages.snippet.toml`, or the dashboard:
   Pages → Settings → Bindings, for Production and Preview).
4. **Live collaboration (optional):** `cd workers/canvas-collab && npx wrangler deploy`,
   then bind its Durable Object to Pages as `CANVAS_ROOMS` (class `CanvasRoom`,
   script `life-canvas-collab`). Without it, everything else works and the share
   dialog says live sessions aren't enabled.
5. **AI tools (optional):** `npx wrangler pages secret put ANTHROPIC_API_KEY`.
   This enables text → diagram and wireframe → code. The default model is
   `claude-opus-5-5` (`CANVAS_AI_MODEL` overrides it), with 50 requests per user
   per day (`CANVAS_AI_DAILY_LIMIT`). Server-side refusal fallbacks are on
   (`fallbacks: "default"` in `server/canvas/ai.ts`). Without a key the AI menu
   item returns an error, but the Mermaid → diagram tab still works.

## 10. Verify

```bash
npx vitest run tests/canvas                  # merge rules + token verifier (20 tests)
npx wrangler pages dev dist                  # after `npm run build`, with the bindings
BASE=http://localhost:8788 TOKEN=<a real token> TOKEN_B=<another user's token> \
  node tests/canvas/api.smoke.mjs            # 48 API checks, incl. live sessions
```

Then by hand: create a canvas, draw, reload (it's still there), open it on a
second device, make a view link and open it in a private window, start a live
session from an edit link, go offline and draw, come back online.

---

## What was verified before handover

Against real local Cloudflare emulation (`wrangler pages dev` with D1, R2 and
the Durable Object) and Chrome, using a stand-in app shell with the same router,
Suspense and shortcut-hook pattern as LIFE:

- `tsc --strict` is clean for the client and the server. The production
  `vite build` with the PWA plugin succeeds.
- 20/20 unit tests and 48/48 API checks pass: auth, isolation between users,
  two-device merge, 6 concurrent saves with nothing lost, images, thumbnails,
  library, view and edit links, revoking, live relay, and delete propagating to
  other devices.
- 21/21 browser checks pass: create, draw, sync, rename, keyboard guard, menu,
  view link without login, live session with a second person, offline then
  reconnect, thumbnails, search inside drawings, second device, dark mode.

**Not verified:** the real LIFE token format (step 9.1), the real router and nav
code (steps 3–5), deployment to Cloudflare, and the AI endpoints against the
live API (no key was used).

## Known notes

- **PWA size:** with Excalidraw precached, the service worker downloads about
  7.9 MB once, in the background. To keep the canvas out of the precache for
  users who never open it, move those chunks to runtime caching. The trade-off
  is that the canvas then works offline only after its first online use.
- Chrome logs "Permissions policy violation: unload". It comes from Excalidraw's
  own bundle and is harmless.
- Share links are capability URLs: whoever has the link can view or edit,
  until it is revoked. Content is not end-to-end encrypted, unlike
  excalidraw.com.
- Deleted elements stay in the scene as tombstones (needed for sync). Images
  are stored once per user and never garbage-collected; add a cleanup job later
  if storage grows.
- Excalidraw is MIT-licensed. Keep its license notice in your third-party
  notices.
