# LIFE - Personal Productivity App

## What It Is

A full-stack, offline-first Progressive Web App that consolidates 15+ daily productivity tools into one installable application. Built with **React 19**, **Zustand**, **Supabase**, and **IndexedDB** — it works without internet, syncs across devices when online, and feels like a native app.

---

## Tech Stack

| Layer | Technology | Why |
|-------|-----------|-----|
| UI Framework | React 19 + JSX | Component model, Virtual DOM, hooks |
| State Management | Zustand (devtools + subscribeWithSelector) | Minimal boilerplate, selector-based re-renders |
| Routing | React Router v7 | Client-side SPA routing via History API |
| Styling | Tailwind CSS v3 | Utility-first, dark mode (`class` strategy), purged CSS |
| Animation | Framer Motion | Declarative spring-physics animations |
| Accessible UI | Headless UI | Unstyled ARIA-compliant components |
| Icons | Lucide React | Tree-shakeable SVG icon library |
| Local Storage | IndexedDB via Dexie.js | 50MB+ async offline storage |
| Backend/Auth | Supabase (PostgreSQL + Auth + Realtime) | Open-source BaaS with RLS, JWT, WebSocket sync |
| Build Tool | Vite + Rollup | ES module dev server, tree-shaking, code-splitting |
| PWA | vite-plugin-pwa + Workbox | Service worker, manifest, caching strategies |
| OCR | Tesseract.js (WebAssembly) | Client-side text extraction from images |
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
  │     └── syncs ──→ Supabase
  │                    ├── Auth (JWT + RLS)
  │                    ├── PostgreSQL (user_data table)
  │                    └── Realtime (WebSocket push on changes)
  └── Service Worker (Workbox)
        ├── Asset caching (CacheFirst for fonts, NetworkFirst for APIs)
        └── Offline fallback
```

**Data flow**: User action → Zustand `set()` (instant UI update) → IndexedDB persist → debounced cloud sync → Supabase upsert. Incoming changes arrive via Realtime WebSocket → merge with local data using timestamp-based conflict resolution (Last-Write-Wins).

---

## Features (15 Modules)

| Module | Key Capabilities |
|--------|-----------------|
| **Dashboard** | Aggregated view of today's tasks, habits, expenses, streaks |
| **Tasks** | CRUD, priorities, tags, categories, due dates, recurring tasks (daily/weekly/monthly/weekdays/custom), overdue detection, daily rollover, 15-min pre-task notifications |
| **Expenses** | Add/edit/delete, date range filters, budget tracking with alerts, category breakdown |
| **Notes** | Rich text notes with search |
| **Habits** | Daily check-ins, streak tracking, history visualization |
| **Meals** | Nutrition tracking with optimized nutrition service |
| **Journal** | Daily journal entries |
| **Movies** | IMDB-powered recommendations, parsed from CSV with PapaParse |
| **Bucket List** | Vision board (Pinterest-style image grid) + goal list |
| **Call Reminders** | Track calls to make, mark completed |
| **Alarms** | In-app alarm management |
| **Links** | Bookmark manager |
| **OCR** | Extract text from images using Tesseract.js, convert to tasks/notes |
| **Voice** | Voice commands via Web Speech API — add tasks, notes, navigate by voice |
| **Settings** | Theme toggle, data export, account management |

**Cross-cutting**: Global search (Ctrl+K), keyboard shortcuts, soft delete with trash/restore, onboarding flow, engagement analytics, error boundaries.

---

## Key Engineering Decisions

**Offline-First** — Local IndexedDB is the source of truth, not the cloud. The app works fully offline; cloud sync is eventual and asynchronous. This means the UI never waits for network round-trips (optimistic updates).

**Single Zustand Store** — All app state lives in one store with `devtools` and `subscribeWithSelector` middleware. Components subscribe to specific slices, so only affected components re-render. Async actions use `get()` to read current state inside action handlers.

**StorageAdapter Facade** — A unified `get`/`set`/`remove` interface with an in-memory cache layer over IndexedDB. The cache eliminates redundant async I/O; the observer pattern (`subscribe`/`notifyListeners`) decouples storage events from consumers.

**Parallel Initialization** — App boot loads 26 storage keys via `Promise.all()`, reducing sequential I/O to a single concurrent batch. Session restore and cloud pull happen after local state is hydrated.

**Conflict Resolution** — `mergeById()` performs a union merge of local and cloud arrays. For items with the same `id`, the one with the newer `updatedAt` timestamp wins (LWW strategy). A `_syncInProgress` flag prevents concurrent sync races.

**Recurring Tasks** — Master tasks define recurrence rules. On each app load, `processRecurringTasks()` generates today's instances (with `parentTaskId` linking back to the master), skipping if an instance already exists. Supports daily, weekly, monthly, weekdays, weekends, and custom day-of-week patterns.

**Soft Delete** — Deleted items move to a `trash` array with `deletedAt` and `deletedFrom` metadata, enabling restore. Permanent deletion is a separate explicit action.

**PWA** — `vite-plugin-pwa` with Workbox handles service worker generation, asset pre-caching (`globPatterns`), and runtime caching with per-origin strategies. `display: standalone` + manifest makes the app installable.

---

## Project Structure

```
src/
  ├── store/          Zustand store (single file, all state + actions)
  ├── core/storage/   StorageAdapter → IndexedDBProvider → Dexie
  ├── config/         Supabase client, theme config
  ├── services/       SupabaseService, MovieService, NutritionService
  ├── features/       15 feature modules (tasks/, expenses/, habits/, ...)
  ├── components/     Shared UI (Sidebar, ErrorBoundary, GlobalSearch)
  ├── hooks/          Custom hooks (useKeyboardShortcuts)
  ├── pages/          Landing page
  └── shared/         Shared utilities, components, hooks
```

Feature-based (vertical slice) architecture — each feature is self-contained and can be added or removed independently.

---

## How to Explain This in 60 Seconds

> "I built LIFE, a productivity PWA that combines 15 tools — tasks, expenses, habits, journal, voice commands, OCR, and more — into one installable app. It's offline-first: data lives in IndexedDB, renders instantly via Zustand, and syncs to Supabase when online using a last-write-wins merge strategy over WebSocket. The app is built with React 19, styled with Tailwind, animated with Framer Motion, and bundled with Vite. The service worker (Workbox) caches assets for offline use, and the whole thing is installable as a standalone PWA."
