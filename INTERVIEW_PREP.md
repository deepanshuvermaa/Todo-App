# LIFE App - Interview Preparation Guide

## Project Overview (Elevator Pitch)

> "LIFE is a full-stack, offline-first Progressive Web App built with React 19, Zustand, Supabase, and IndexedDB. It's a personal productivity suite covering tasks, expenses, habits, journals, movies, OCR, voice commands, and more — with real-time cloud sync, PWA installability, and dark mode."

---

## 1. FRONTEND CORE

### Q: Why React 19? What's new?
React 19 introduces automatic batching for all state updates (not just event handlers), the new `use()` hook, React Server Components, improved Suspense, and Actions for form handling. We use it for its mature ecosystem, component model, and virtual DOM diffing.

### Q: Explain the Virtual DOM.
React maintains a lightweight JS copy of the real DOM. On state change, it diffs the new virtual tree against the old one (reconciliation), computes minimal changes, and batch-applies them to the real DOM — avoiding expensive full repaints.

### Q: What are hooks? Which ones do you use?
Hooks let functional components use state and lifecycle features. We use:
- **useState** — local component state (e.g., `isListening`, `transcript`)
- **useEffect** — side effects (initialize app, attach listeners, dark mode toggle)
- **useRef** — mutable refs that persist across renders without causing re-renders (e.g., `recognition.current` for SpeechRecognition)
- **useCallback** — memoized function references to avoid re-creating handlers every render
- **Custom hooks** — `useKeyboardShortcuts`, `useAppStore` (Zustand selector)

### Q: What is `useRef` and why did you use it for SpeechRecognition?
`useRef` returns a mutable object `{ current: value }` that persists across renders without triggering re-renders. We store the SpeechRecognition instance in a ref because it's an imperative browser API — we don't want React to re-create it on every render, and changing it shouldn't cause a re-render.

### Q: What is `useCallback` and when is it needed?
`useCallback(fn, deps)` returns a memoized version of `fn` that only changes when `deps` change. It prevents unnecessary re-renders of child components that receive the callback as a prop, and avoids re-creating event handlers on every render.

### Q: Explain Error Boundaries.
Error Boundaries are **class components** (hooks can't do this) that catch JS errors in their child component tree during rendering, lifecycle methods, and constructors. We use `getDerivedStateFromError` (to render fallback UI) and `componentDidCatch` (to log errors). They do NOT catch errors in event handlers, async code, or SSR.

### Q: Why class component for ErrorBoundary?
React does not yet provide a hook equivalent for `componentDidCatch` / `getDerivedStateFromError`. Error boundaries must be class components — this is a React limitation, not a design choice.

---

## 2. STATE MANAGEMENT (Zustand)

### Q: Why Zustand over Redux or Context API?
| Aspect | Zustand | Redux | Context API |
|--------|---------|-------|-------------|
| Boilerplate | Minimal | Heavy (actions, reducers, types) | Moderate |
| Re-renders | Selector-based, only subscribing components re-render | Requires `useSelector` + memoization | All consumers re-render on any change |
| Middleware | `devtools`, `subscribeWithSelector`, `persist` | Redux middleware | None built-in |
| Bundle size | ~1KB | ~7KB + toolkit | 0 (built-in) |
| Async | Native (just use async/await in actions) | Needs thunks/sagas | Manual |

### Q: How does your store work?
```js
const useAppStore = create(
  devtools(
    subscribeWithSelector((set, get) => ({
      tasks: [],
      addTask: (task) => { set({ tasks: [...get().tasks, task] }); storage.set('tasks', ...); }
    }))
  )
);
```
- `create` — creates the store
- `set` — immutably updates state
- `get` — reads current state (useful inside actions)
- `devtools` middleware — Redux DevTools integration for debugging
- `subscribeWithSelector` — allows subscribing to specific state slices so components only re-render when their slice changes

### Q: What is the subscriber pattern in Zustand?
Components select only the state they need: `const tasks = useAppStore(state => state.tasks)`. Zustand uses **referential equality** checks — the component only re-renders if the selected value's reference changes. This is more efficient than Context API, which re-renders all consumers.

### Q: How do you handle concurrent sync conflicts?
We use `_syncInProgress` as a race guard to prevent concurrent syncs. The `mergeById` function resolves conflicts by comparing `updatedAt` timestamps — the newer version wins. This is a **Last-Write-Wins (LWW)** conflict resolution strategy.

### Q: Explain the mergeById function.
```
mergeById(localArr, cloudArr):
  1. Put all local items in a Map keyed by id
  2. For each cloud item: if no local version exists, add it; if local exists, keep whichever has the newer timestamp
  3. Return all values from the Map
```
This is a **union merge with timestamp-based conflict resolution** — no data is lost, and the most recent edit wins.

---

## 3. ROUTING (React Router v7)

### Q: How does client-side routing work?
`BrowserRouter` uses the HTML5 History API (`pushState`, `replaceState`, `popstate` events) to update the URL without full page reloads. React Router intercepts navigation, matches the URL to `<Route>` components, and renders the matching component.

### Q: What's the difference between `BrowserRouter` and `HashRouter`?
- **BrowserRouter**: Uses clean URLs (`/tasks`), requires server-side configuration to serve `index.html` for all routes (SPA fallback)
- **HashRouter**: Uses hash URLs (`/#/tasks`), works without server config but URLs are less clean

### Q: Why `useNavigate` instead of `<Link>`?
`useNavigate` is used for **programmatic navigation** (e.g., keyboard shortcuts navigating to `/tasks` on pressing 't'). `<Link>` is for declarative navigation in JSX. Both avoid full page reloads.

---

## 4. OFFLINE-FIRST ARCHITECTURE

### Q: What does "offline-first" mean?
The app works fully without an internet connection. Data is stored locally in IndexedDB first, rendered immediately, and synced to the cloud when connectivity is available. The cloud is a secondary, eventual-consistency layer — not a prerequisite.

### Q: Explain your storage architecture.
```
StorageAdapter (Facade)
  ├── IndexedDBProvider (primary — Dexie.js wrapper, 50MB+ capacity)
  ├── LocalStorageProvider (fallback — 5-10MB limit, synchronous)
  └── In-memory Map cache (hot reads, avoids async I/O)
```

### Q: What is IndexedDB? Why not localStorage?
| Feature | IndexedDB | localStorage |
|---------|-----------|--------------|
| Capacity | 50MB-unlimited | 5-10MB |
| API | Async (non-blocking) | Sync (blocks main thread) |
| Data types | Any JS object | Strings only |
| Indexing | Supports indexes | Key-only lookup |
| Transactions | Yes | No |

We use IndexedDB via **Dexie.js** (a wrapper that simplifies its notoriously awkward API) for primary storage, with a memory cache for hot reads.

### Q: What is Dexie.js?
Dexie is a minimalist wrapper around IndexedDB that provides a Promise-based API, schema versioning (`db.version(2).stores({...})`), and simplified CRUD. Our schema: `kv: 'key'` — a simple key-value store where `key` is the primary index.

### Q: Explain the caching layer in StorageAdapter.
The `cache` is an in-memory `Map` that acts as a **read-through / write-through cache**:
- **Read**: Check cache first → if miss, read from IndexedDB → populate cache → return
- **Write**: Update cache → persist to IndexedDB → notify listeners
- **Benefits**: Eliminates async I/O for repeated reads, sub-millisecond access for hot data

### Q: What is the Observer/Listener pattern in StorageAdapter?
StorageAdapter maintains a `listeners` Map. Components can subscribe to key changes via `subscribe(key, callback)`. When `set()` is called, `notifyListeners()` invokes all registered callbacks for that key. This is the **Observer pattern** — decoupling data producers from consumers.

---

## 5. PWA (Progressive Web App)

### Q: What makes this a PWA?
1. **Web App Manifest** (`manifest.webmanifest`) — app name, icons, theme color, `display: standalone`
2. **Service Worker** — caches assets for offline use, handles background sync
3. **HTTPS** — required for service workers
4. **Installable** — meets Chrome's installability criteria (manifest + service worker + HTTPS)

### Q: Explain `display: standalone`.
When installed, the app opens in its own window without browser chrome (no URL bar, tabs, etc.) — looks and feels like a native app.

### Q: What is a Service Worker?
A JavaScript file that runs in a **separate thread** from the main page. It acts as a programmable network proxy — intercepting fetch requests, caching responses, enabling offline functionality, and handling push notifications. It has no DOM access.

### Q: Explain Workbox and your caching strategies.
Workbox is Google's library for service worker caching. We use two strategies:
- **NetworkFirst** (Google Sheets API): Try network → if fails, use cache. Best for dynamic data where freshness matters.
- **CacheFirst** (Google Fonts): Try cache → if miss, fetch from network. Best for static assets that rarely change.

Other strategies (not used but know them): **StaleWhileRevalidate** (serve cache immediately, update cache in background), **NetworkOnly**, **CacheOnly**.

### Q: What is `registerType: 'autoUpdate'`?
When a new service worker is detected, it automatically activates (skip waiting) and reloads the page. Alternative is `'prompt'` — shows the user a "New version available" banner.

### Q: What's the service worker lifecycle?
`Install → Wait → Activate → Fetch`
1. **Install**: Download and cache assets (`globPatterns`)
2. **Wait**: Old SW still controls pages; new SW waits
3. **Activate**: Old SW is gone; new SW takes over, cleans old caches
4. **Fetch**: Intercepts network requests, applies caching strategies

---

## 6. BACKEND & AUTH (Supabase)

### Q: What is Supabase?
Open-source Firebase alternative built on PostgreSQL. Provides: Auth, Database (Postgres), Realtime subscriptions (WebSocket), Storage, Edge Functions. We use it for auth and data sync.

### Q: What auth methods do you support?
1. **Email/Password** — `signUp` / `signInWithPassword`
2. **Magic Link (OTP)** — `signInWithOtp` — passwordless email link
3. **Session Restore** — `getSession()` checks for existing JWT in storage on app load

### Q: How does JWT auth work in Supabase?
1. User signs in → Supabase returns an **access token** (JWT) and **refresh token**
2. `@supabase/supabase-js` stores tokens in localStorage automatically
3. Every API call includes the JWT in the `Authorization: Bearer <token>` header
4. Supabase validates the JWT server-side; Row Level Security (RLS) uses `auth.uid()` to scope data

### Q: What is Row Level Security (RLS)?
PostgreSQL policy that restricts which rows a user can access. Example: `CREATE POLICY "Users can only access their own data" ON user_data FOR ALL USING (auth.uid() = user_id)`. Even if someone has the anon key, they can only read/write their own rows.

### Q: What is the anon key? Is it safe to expose?
The anon key is a **public** key with minimal privileges. It's safe to include in client-side code because RLS policies enforce access control. The **service_role** key (which bypasses RLS) must never be exposed.

### Q: Explain your data sync architecture.
```
Local (IndexedDB) ←→ Zustand Store ←→ Supabase (PostgreSQL)
                          ↑
                    Realtime WebSocket
```
- **Push**: On local change → debounced `pushToCloud()` upserts entire user_data row
- **Pull**: On login / reconnect → `pullFromCloud()` fetches cloud data → `mergeById` with local
- **Realtime**: Supabase Realtime channel listens for `UPDATE` events on the user's row → triggers `pullFromCloud()`

### Q: What is `upsert`?
`INSERT` if the row doesn't exist, `UPDATE` if it does (matched by `onConflict: 'user_id'`). Avoids separate insert/update logic and prevents duplicate row errors.

### Q: How do you handle network state?
`setupNetworkHandlers()` listens for `online`/`offline` browser events. On going online → triggers sync. `syncStatus` state (`idle | syncing | success | failed | offline`) drives the UI indicator.

---

## 7. BUILD TOOLING (Vite)

### Q: Why Vite over Webpack/CRA?
- **Dev server**: Uses native ES modules (no bundling in dev) → instant cold start
- **HMR**: Module-level hot replacement → sub-50ms updates
- **Build**: Uses Rollup under the hood → tree-shaking, code-splitting, optimized output
- **Config**: Minimal compared to Webpack's verbose config

### Q: What is `import.meta.env`?
Vite's way to access environment variables. Variables prefixed with `VITE_` are exposed to client code. `import.meta` is an ES module feature; `.env` is Vite-specific.

### Q: What is the `@` path alias?
```js
resolve: { alias: { '@': path.resolve(__dirname, './src') } }
```
Maps `@/` to `src/` so imports like `@/store/useAppStore` resolve to `src/store/useAppStore`. Avoids fragile relative paths (`../../../store`).

### Q: What is tree-shaking?
Dead code elimination. The bundler analyzes ES module `import`/`export` statements to determine which exports are actually used, and removes unused code from the final bundle. Only works with ES modules (static analysis), not CommonJS (`require` — dynamic).

---

## 8. STYLING (Tailwind CSS v3)

### Q: What is Tailwind? How is it different from Bootstrap?
Tailwind is a **utility-first** CSS framework. Instead of pre-built components (`btn-primary`), you compose styles from atomic utility classes (`bg-blue-500 px-4 py-2 rounded`).
- **Tailwind**: Maximum flexibility, no unused CSS (purging), consistent design tokens
- **Bootstrap**: Pre-built components, faster prototyping, but harder to customize and larger bundle

### Q: How does dark mode work?
Tailwind's `darkMode: 'class'` strategy. We toggle `dark` class on `<html>`:
```js
document.documentElement.classList.add('dark');
```
Then use `dark:` prefix: `bg-white dark:bg-slate-900`. State is persisted in IndexedDB.

### Q: What is CSS purging?
Tailwind scans your source files for class names used, and removes all unused utilities from the production CSS. A full Tailwind build is ~3MB; after purging, typically 5-20KB.

---

## 9. ANIMATION (Framer Motion)

### Q: Why Framer Motion?
Declarative animation library for React. Uses spring physics by default (more natural than CSS easing). Supports layout animations, gesture animations, AnimatePresence for exit animations, and variants for orchestrated animations.

### Q: What is AnimatePresence?
Enables **exit animations** — components animate out before being unmounted from the DOM. Without it, React immediately removes elements, making exit animations impossible.

---

## 10. UI COMPONENTS (Headless UI)

### Q: What is Headless UI?
Unstyled, accessible UI components (Dialog, Menu, Listbox, etc.) from the Tailwind team. They handle all accessibility (ARIA attributes, keyboard navigation, focus management) but provide zero styling — you style them with Tailwind. This gives full design control while ensuring WCAG compliance.

---

## 11. WEB APIs

### Q: Explain the Web Speech API (Voice Commands).
Two interfaces:
- **SpeechRecognition** — converts speech to text. We use `webkitSpeechRecognition` (Chrome), set `continuous: false`, `interimResults: false`, listen for `onresult` events.
- **SpeechSynthesis** — text-to-speech. `window.speechSynthesis.speak(new SpeechSynthesisUtterance(text))`.

### Q: What is OCR? How does Tesseract.js work?
**Optical Character Recognition** — extracting text from images. Tesseract.js is a JS port of Google's Tesseract OCR engine compiled to WebAssembly. It runs entirely in the browser (no server needed). Process: Load image → preprocess → recognize characters → return text.

### Q: What is the Geolocation API (LocationService)?
`navigator.geolocation.getCurrentPosition()` returns user's coordinates. We use it for location-based reminders. Requires HTTPS and user permission. Falls back gracefully if denied.

---

## 12. DATA HANDLING

### Q: What is PapaParse?
CSV parsing library. We use it to parse `imdb_top_1000.csv` for movie recommendations. It handles edge cases (quoted fields, newlines in values, different delimiters) that `string.split(',')` cannot.

### Q: How does your movie recommendation service work?
Loads IMDB CSV → parses with PapaParse → filters/sorts by genre, rating, year → presents recommendations. The `SmartMovieService` likely adds personalized recommendations based on user preferences/history.

---

## 13. PROJECT ARCHITECTURE

### Q: Explain your folder structure.
```
src/
  ├── components/     # Shared UI components (Sidebar, ErrorBoundary, Navigation)
  ├── config/         # App configuration (Supabase client, themes)
  ├── core/           # Infrastructure (storage adapters, auth, sync)
  ├── features/       # Feature modules (tasks/, expenses/, habits/, etc.)
  ├── hooks/          # Custom React hooks
  ├── pages/          # Top-level page components
  ├── services/       # Business logic services (Supabase, Movies, Nutrition)
  ├── shared/         # Shared utilities, hooks, components
  ├── store/          # Zustand store
  └── styles/         # Global styles
```
This is a **feature-based (vertical slice) architecture** — each feature is self-contained with its own components, logic, and styles.

### Q: Why feature-based over type-based structure?
- **Feature-based** (`features/tasks/TaskManager.jsx`): Related code is co-located. Adding/removing a feature is one folder operation. Scales well.
- **Type-based** (`components/TaskManager.jsx`, `services/TaskService.js`): Files for one feature scattered across folders. Hard to maintain at scale.

---

## 14. SYSTEM DESIGN CONCEPTS

### Q: Explain Offline-First vs Cloud-First.
- **Offline-First**: Local storage is the source of truth. Cloud syncs asynchronously. App works without internet. Our approach.
- **Cloud-First**: Server is the source of truth. App requires connectivity. Simpler sync, but fragile to network issues.

### Q: What is Eventual Consistency?
A consistency model where, given enough time without new updates, all replicas converge to the same state. Our local and cloud data may temporarily differ (during offline periods), but will eventually converge when sync runs. Trade-off: availability over immediate consistency (CAP theorem).

### Q: Explain the CAP Theorem.
A distributed system can guarantee at most 2 of 3: **Consistency** (all nodes see same data), **Availability** (every request gets a response), **Partition Tolerance** (system works despite network splits). We choose **AP** — available and partition-tolerant, with eventual consistency.

### Q: What is Optimistic UI?
Update the UI immediately before the server confirms. If the server rejects, roll back. We do this — state updates in Zustand are instant; sync to Supabase is async. The user never waits for a network round-trip.

### Q: What is Debouncing? Where do you use it?
Delaying execution until a pause in rapid events. We use `_syncDebounce` to prevent hammering Supabase on every keystroke — sync only fires after the user stops making changes for N milliseconds.

### Q: Explain the Facade Pattern (StorageAdapter).
StorageAdapter is a **Facade** — it provides a simple interface (`get`, `set`, `remove`) that hides the complexity of multiple storage backends (IndexedDB, localStorage, cache). Consumers don't know or care which provider is used.

### Q: What is the Singleton Pattern?
`supabaseService` is a singleton — one instance shared across the app. Created once, imported everywhere. Ensures a single auth session, single realtime subscription, and consistent state.

---

## 15. SECURITY

### Q: How do you protect API keys?
- Supabase URL and anon key are in `.env` files (not committed to git)
- Accessed via `import.meta.env.VITE_*` at build time
- Anon key is safe to expose (RLS enforces access control)
- Service role key is never used in client code

### Q: What is XSS? How do you prevent it?
Cross-Site Scripting — injecting malicious scripts. React auto-escapes JSX expressions by default (converts `<script>` to `&lt;script&gt;`). We avoid `dangerouslySetInnerHTML`. Supabase parameterizes queries, preventing SQL injection.

---

## 16. PERFORMANCE

### Q: How do you optimize initial load?
1. **Code-splitting** — Vite/Rollup splits code by route (lazy loading)
2. **Tree-shaking** — removes unused code
3. **CSS purging** — Tailwind removes unused styles
4. **Service worker caching** — return cached assets instantly on repeat visits
5. **Parallel data loading** — `Promise.all()` loads all 26 storage keys simultaneously in `initialize()`

### Q: Why `Promise.all` for initialization?
Loading 26 keys sequentially: `26 * ~5ms = 130ms`. With `Promise.all`: all 26 I/O operations run concurrently → total time ≈ slowest single read (~5ms). **26x improvement**.

### Q: What is React.memo / useMemo?
- `React.memo(Component)` — skips re-rendering if props haven't changed (shallow comparison)
- `useMemo(() => computation, deps)` — caches expensive computation results, recomputes only when deps change

---

## 17. QUICK-FIRE CONCEPTS

| Concept | One-liner |
|---------|-----------|
| **SPA** | Single HTML page; JS swaps content without full page reloads |
| **CSR** | Client-Side Rendering — browser runs JS to build the DOM |
| **SSR** | Server-Side Rendering — server sends pre-rendered HTML |
| **Hydration** | Attaching event handlers to server-rendered HTML on the client |
| **Reconciliation** | React's diffing algorithm to minimize DOM updates |
| **Fiber** | React's internal reconciliation engine enabling incremental rendering |
| **Controlled Component** | Form element whose value is controlled by React state |
| **Lifting State Up** | Moving shared state to the nearest common ancestor |
| **Prop Drilling** | Passing props through many layers; solved by Zustand/Context |
| **WebSocket** | Full-duplex persistent connection (used by Supabase Realtime) |
| **REST vs WebSocket** | REST: request-response, stateless. WS: persistent, bidirectional |
| **CORS** | Browser security policy restricting cross-origin requests |
| **JWT** | JSON Web Token — self-contained, signed token for stateless auth |
| **OAuth** | Delegated authorization protocol (Google sign-in, etc.) |
| **ES Modules** | `import`/`export` — static, tree-shakeable. vs CommonJS `require` — dynamic |
| **Semantic Versioning** | `MAJOR.MINOR.PATCH` — breaking.feature.fix |
| **HMR** | Hot Module Replacement — update modules in dev without full reload |
| **Responsive Design** | Adapting layout to screen size (Tailwind breakpoints: `sm`, `md`, `lg`) |
| **A11y** | Accessibility — ARIA roles, keyboard nav, screen reader support |
| **Soft Delete** | Mark as deleted (move to trash) instead of removing from DB |

---

## 18. BEHAVIORAL / DESIGN DECISION QUESTIONS

### Q: Why not use Redux?
Zustand gives us the same capabilities (global state, middleware, devtools) with 90% less boilerplate. For an app of this size, Redux's ceremony (action creators, reducers, action types, thunks) adds complexity without proportional benefit.

### Q: Why not Firebase?
Supabase is open-source (no vendor lock-in), built on PostgreSQL (SQL, not NoSQL), has built-in RLS, and is self-hostable. Firebase's proprietary NoSQL (Firestore) makes complex queries harder and migration painful.

### Q: How would you scale this app?
1. **Code-splitting by route** — load feature code on demand
2. **Service worker pre-caching** — cache critical assets during install
3. **Database normalization** — currently one row per user with all data; would split into separate tables (tasks, expenses, etc.) with foreign keys
4. **Pagination** — for large datasets (expenses over years)
5. **Web Workers** — offload heavy computation (CSV parsing, OCR) off the main thread

### Q: What would you do differently?
1. Split `user_data` into separate Supabase tables instead of one JSON blob
2. Add TypeScript for type safety at scale
3. Use React Query/TanStack Query for server state management
4. Add E2E tests (Playwright/Cypress)
5. Implement proper CRDT-based conflict resolution instead of LWW
