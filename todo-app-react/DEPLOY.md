# Deploy LIFE

Production site: https://lifetodoapp.pages.dev  
Cloudflare Pages project: `lifetodoapp`  
This is a **direct-upload** project. There is no Git connection. Whatever folder wrangler uploads becomes the live site.

## Cloudflare resources

| Resource | Name | Notes |
|---|---|---|
| Pages project | `lifetodoapp` | Production branch `main`. Serves `dist/` and Pages Functions in `functions/`. |
| D1 database | `todo-db` (`4d38d587-e6e7-412c-8abb-7af77038d60f`), binding `todo_db` | Production user data. |
| R2 bucket | `life-canvas`, binding `CANVAS_BUCKET` | Canvas files and images. |
| Worker | `life-canvas-collab` (Durable Object `CanvasRoom`), binding `CANVAS_ROOMS` | Source: `workers/canvas-collab/`. Redeploy only when that folder changes. |
| Pages variables | Dashboard → `lifetodoapp` → Settings → Variables and Secrets | Server reads `GOOGLE_CLIENT_ID` / `VITE_GOOGLE_CLIENT_ID`, `SESSION_SECRET`, `ANTHROPIC_API_KEY`, `CANVAS_AI_MODEL`, `CANVAS_AI_DAILY_LIMIT`. `wrangler pages secret list` does not show plain dashboard variables. Check those by name in the dashboard. Never print a value. |
| Local build env | `.env` (git-ignored) | Names are listed in `.env.example`. Never commit `.env`. |

D1 tables: `user_data`, `user_accounts`, `app_config`, `canvas_drawings`, `canvas_files`, `canvas_shares`, `canvas_ai_usage`. `user_accounts` and `app_config` are created at runtime by `functions/api/auth/_crypto.js`.

## Traps

1. `wrangler.toml` must keep `name = "lifetodoapp"`. Always pass `--project-name lifetodoapp` anyway.
2. The same Cloudflare account has other Pages projects: `deepanshublogs`, `somedaylater`, `someday`, `life`, `deepanshu-todo`. Never deploy to them, rename them, or delete them.
3. Preview deploys use the same D1 and R2 bindings as production. Test with a throwaway account. Do not run destructive actions on preview.
4. Never run a D1 write or migration against `--remote` unless you intend to change production data.

## Clean-tree rule

Deploy only when `git status --porcelain` prints nothing, and only from a commit that has been pushed. Uncommitted files in `dist/` go live, including leftovers such as `public/dist.zip`.

Pass `--commit-hash` and `--commit-message` so the Cloudflare dashboard names the real commit.

After every production deploy, live `index.html` must equal the `dist/index.html` you just built.

## Preview deploy

```bash
cd todo-app-react
git status --porcelain
npm ci && npm run build
npx wrangler pages deploy dist --project-name lifetodoapp --branch redesign \
  --commit-hash "$(git rev-parse HEAD)" --commit-message "$(git log -1 --format=%s)"
```

Preview URL: https://redesign.lifetodoapp.pages.dev

Google sign-in may fail on a preview origin. Email sign-in works.

## Production deploy

Merge to `main`, push, then run the same command with `--branch main`.

Verify:

- live `index.html` equals `dist/index.html`
- `https://lifetodoapp.pages.dev/dist.zip` is not served as `application/zip`
- sign-in and sync work on production
- `npx wrangler pages deployment list --project-name lifetodoapp` shows the new commit hash

## Collab Worker

```bash
cd todo-app-react/workers/canvas-collab
npx wrangler deploy
```

Redeploy this Worker only when its source changes.
