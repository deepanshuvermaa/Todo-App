# LIFE

LIFE is an offline-first personal operating system: tasks, schedule, notes, canvas, habits, expenses, journal, and related daily tools in one installable web app.

The application lives in `todo-app-react/`. Work from that folder.

## Develop

```bash
cd todo-app-react
npm ci
npm run dev
```

## Build

```bash
cd todo-app-react
npm run lint
npm run test:canvas
npm run build
```

## Deploy

See `todo-app-react/DEPLOY.md`. Deploy only from a clean, pushed commit, and always pass `--project-name lifetodoapp`.

## Docs

- `DESCRIPTION.md` — product and architecture overview
- `todo-app-react/DEPLOY.md` — Cloudflare Pages, D1, R2, and the collab Worker
