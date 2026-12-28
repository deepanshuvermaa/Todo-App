# LIFE - Personal Operating System

## What It Is

A full-stack, offline-first Progressive Web App that consolidates daily productivity tools into one installable application. Built with **React 19**, **Zustand**, **Cloudflare Pages Functions**, **D1**, and **IndexedDB**. It works without internet and syncs across devices when online.

The React app lives in `todo-app-react/`.

---

## Tech Stack

| Layer | Technology | Why |
|-------|-----------|-----|
| UI Framework | React 19 + JSX | Component model, Virtual DOM, hooks |
| State Management | Zustand (devtools + subscribeWithSelector) | Minimal boilerplate, selector-based re-renders |
| Routing | React Router v7 | Client-side SPA routing via History API |
| Styling | Tailwind CSS v3 + Astryx | Utility-first styling and shared components |
| Animation | Framer Motion | Declarative motion |
| Icons | Lucide React | Tree-shakeable SVG icon library |
| Local Storage | IndexedDB via Dexie.js | Offline persistence |
| Backend/Auth | Cloudflare Pages Functions + D1 | Session auth and `/api/sync` |
| Files | Cloudflare R2 (`life-canvas`) | Canvas files and images |
| Collaboration | Worker `life-canvas-collab` | Live canvas rooms |
| Build Tool | Vite | ES module dev server, tree-shaking, code-splitting |
| PWA | vite-plugin-pwa + Workbox | Service worker, manifest, caching |
| OCR | Tesseract.js | Client-side text extraction |
| Voice | Web Speech API | SpeechRecognition + SpeechSynthesis |
| CSV Parsing | PapaParse | IMDB dataset for movie recommendations |

---

## Architecture

```
Browser
  ├── React 19 (UI layer)
  ├── Zustand Store (single source of truth at runtime)
  │     ├── reads/writes ──→ StorageAdapter
  │     │                      ├── In-memory Map cache (hot reads)
  │     │                      └── IndexedDB via Dexie (persistence)
  │     └── syncs ──→ Cloudflare D1 through /api/sync
  │                    ├── Session auth
  │                    └── user_data document per account
  └── Service Worker (Workbox)
        ├── Asset caching
        └── Offline fallback
```

**Data flow**: User action → Zustand `set()` → IndexedDB persist → debounced POST to `/api/sync`. Incoming changes are pulled and merged with last-write-wins by `updatedAt`.

The store still imports `supabaseService` from `src/services/CloudflareSyncService.js`. That export name is legacy. The service talks to Cloudflare, not Supabase.

---

## Features

| Module | Key Capabilities |
|--------|-----------------|
| **Dashboard** | Aggregated view of today's tasks, habits, expenses, streaks |
| **Tasks** | CRUD, priorities, tags, due dates, recurring tasks, rollover, schedule |
| **Expenses** | Add/edit/delete, filters, budget tracking, category breakdown |
| **Notes** | Rich text notes with search |
| **Canvas** | LIFEDraw boards, sharing, optional live collaboration |
| **Habits** | Daily check-ins, streaks, history |
| **Meals** | Nutrition tracking |
| **Journal** | Daily journal entries |
| **Movies** | IMDB-powered recommendations from CSV |
| **Bucket List** | Vision board and goal list |
| **Call Reminders** | Track calls to make |
| **Alarms** | In-app alarms and timers |
| **Links** | Bookmark manager |
| **OCR** | Extract text from images and convert to tasks or notes |
| **Voice** | Voice commands |
| **Settings** | Theme, export, account, Google connectors |

**Cross-cutting**: Global search (Ctrl+K), keyboard shortcuts, soft delete with trash/restore, onboarding, error boundaries.

---

## Key Engineering Decisions

**Offline-First** — IndexedDB is the local source of truth. Cloud sync is eventual.

**Single Zustand Store** — App state lives in one store. Components subscribe to slices.

**StorageAdapter** — In-memory cache over IndexedDB.

**Conflict Resolution** — `mergeById()` keeps both sides and prefers the newer `updatedAt`.

**Recurring Tasks** — Master tasks generate today's instances on load.

**Soft Delete** — Deleted items move to `trash` and can be restored.

**PWA** — `vite-plugin-pwa` with Workbox makes the app installable.

---

## Project Structure

```
todo-app-react/
  ├── src/store/          Zustand store
  ├── src/core/storage/   StorageAdapter → IndexedDB
  ├── src/services/       Cloudflare sync, notifications, Google connectors
  ├── src/features/       Feature modules
  ├── src/components/     Shared UI
  ├── functions/          Pages Functions (/api/*)
  ├── workers/            Canvas collaboration Worker
  └── schema/             D1 schema files
```

Deploy: `todo-app-react/DEPLOY.md`.
