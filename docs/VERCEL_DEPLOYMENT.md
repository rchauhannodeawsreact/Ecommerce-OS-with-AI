# Meenakshi AI Commerce Vercel Deployment & CI/CD Pipeline

This project deploys as a unified full-stack application on **Vercel** using:

- **Static Frontend (React + Vite):** built into `frontend/dist` and served by Vercel's CDN.
- **Serverless API (Express):** exposed under `/api/*` via [`api/index.mjs`](../api/index.mjs) wrapping [`backend/src/app.js`](../backend/src/app.js).
- **CI/CD Pipeline:** automated verification, preview deployments, and production deployments via [`.github/workflows/vercel-deploy.yml`](../.github/workflows/vercel-deploy.yml).

## Architecture

```text
Browser
  │
  ├─► /* (non-/api routes) ──► frontend/dist (SPA fallback to /index.html)
  │
  └─► /api/*               ──► api/index.mjs ──► backend/src/app.js
                                                    ├── MongoDB Atlas (MONGODB_URI)
                                                    ├── OpenAI-compatible API (optional / AI_DEMO_MODE)
                                                    ├── Cloudinary (optional)
                                                    └── Stripe (optional)
```

In production, [`frontend/src/api/axios.js`](../frontend/src/api/axios.js) defaults to `/api` automatically when `VITE_API_URL` is unset, so the frontend and API share the same Vercel deployment origin without extra CORS configuration.

## Deployment Files

- [`vercel.json`](../vercel.json): Configures Node/Vite install and build commands, `frontend/dist` output, `api/index.mjs` function bundle exclusions, `/api/*` routing, and SPA rewrites.
- [`api/index.mjs`](../api/index.mjs): Vercel Serverless Function entrypoint exporting the Express app.
- [`backend/.env.production.vercel.example`](../backend/.env.production.vercel.example): Separate production environment configuration template (copy to gitignored `backend/.env.production`; never overwrites dev `backend/.env`).
- [`backend/config/mongod.production.conf`](../backend/config/mongod.production.conf): Separate auth-enabled production `mongod` config on port `27018` (`backend/data-prod`), isolated from local dev `27017` (`backend/data`).
- [`scripts/mongo-prod.js`](../scripts/mongo-prod.js): Manages the separate production MongoDB instance, local-to-Atlas migration, SSH/ngrok tunneling, and syncing `backend/.env.production` to Vercel.
- [`.vercelignore`](../.vercelignore): Excludes local `backend/data`, `backend/data-prod`, `backend/.env*`, `backend/config`, `docs`, and repository metadata from Vercel uploads.
- [`.github/workflows/vercel-deploy.yml`](../.github/workflows/vercel-deploy.yml): GitHub Actions pipeline using `vercel pull`, `vercel build`, and `vercel deploy --prebuilt`.

## 1. Create and Link the Vercel Project

Install or run the Vercel CLI from the repository root:

```bash
npx vercel login
npx vercel link
```

When prompted:
- Set the **Root Directory** to `./` (repository root).
- Linking creates `.vercel/project.json` locally (ignored by Git via `.gitignore`) containing `orgId` and `projectId`.

## 2. Configure Vercel Environment Variables

In the **Vercel Dashboard → Project → Settings → Environment Variables** (for **Production** and **Preview**), add:

| Variable | Required | Notes |
| --- | --- | --- |
| `MONGODB_URI` | Yes | MongoDB Atlas SRV URI (allow Vercel serverless egress in Atlas Network Access, e.g. `0.0.0.0/0`) |
| `JWT_SECRET` | Yes | Long random secret for JWT signing |
| `JWT_EXPIRE` | No | Defaults to `7d` |
| `AI_DEMO_MODE` | No | Set `true` for deterministic AI responses without an API key |
| `OPENAI_API_KEY` | No | OpenAI-compatible API key (or `OPENAI_API_KEYS` for failover) |
| `OPENAI_BASE_URL` | No | Defaults to `https://api.openai.com/v1` |
| `OPENAI_MODEL` | No | Defaults to `gpt-4o-mini` |
| `CLOUDINARY_CLOUD_NAME` | No | Optional image upload config |
| `CLOUDINARY_API_KEY` | No | Optional image upload config |
| `CLOUDINARY_API_SECRET` | No | Optional image upload config |
| `STRIPE_SECRET_KEY` | No | Optional Stripe payment config |
| `STRIPE_WEBHOOK_SECRET` | No | Optional Stripe webhook secret |
| `CLIENT_URL` / `CLIENT_URLS` | No | Only needed if an external frontend origin calls the API |

> Do not rely on local `backend/data` or `backend/.env` in Vercel; serverless functions are stateless and ephemeral.

### Using a Separate Production Config File (`backend/.env.production`)

To keep local dev (`backend/.env` + `127.0.0.1:27017`) separate from production:

```bash
cp backend/.env.production.vercel.example backend/.env.production
# Fill in MONGODB_URI, JWT_SECRET, etc. in backend/.env.production (gitignored)
```

1. **Recommended (MongoDB Atlas):** set your Atlas SRV URI as `MONGODB_URI` in `backend/.env.production`, then migrate your local dev data and sync env vars to Vercel:
   ```bash
   npm run mongo:atlas:migrate
   npm run vercel:env:sync -- --dry-run
   npm run vercel:env:sync
   npx vercel --prod
   ```
2. **Optional (Separate auth-enabled local production `mongod` + tunnel on `127.0.0.1:27018`):**
   ```bash
   # 1. Set PROD_MONGO_USER, PROD_MONGO_PASS, and tunnel vars in backend/.env.production
   npm run mongo:prod:start
   npm run mongo:prod:init-user
   npm run mongo:prod:sync
   npm run mongo:prod:tunnel
   ```
   Then set `MONGODB_URI` in `backend/.env.production` to your tunneled endpoint (`mongodb://<dbuser>:<dbpass>@<tunnel-host>:<tunnel-port>/mern-ecommerce-ai?authSource=admin`), run `npm run vercel:env:sync`, and redeploy.

When running the backend directly outside Vercel with `NODE_ENV=production`, [`backend/src/config/env.js`](../backend/src/config/env.js) automatically loads `backend/.env.production` instead of `backend/.env`.

## 3. Configure GitHub Actions Secrets

In your GitHub repository under **Settings → Secrets and variables → Actions**, add:

| Secret | Where to find it |
| --- | --- |
| `VERCEL_TOKEN` | Vercel Account Settings → Tokens |
| `VERCEL_ORG_ID` | `orgId` in `.vercel/project.json` (or Team Settings → General) |
| `VERCEL_PROJECT_ID` | `projectId` in `.vercel/project.json` (or Project Settings → General) |

## 4. Pipeline Behavior

The workflow in [`.github/workflows/vercel-deploy.yml`](../.github/workflows/vercel-deploy.yml) runs two jobs:

1. **`verify`**: Installs `backend` and `frontend` dependencies (`npm ci`), validates `vercel.json`, runs `npm run build` (syntax checks + Vite production bundle), and verifies `api/index.mjs` loads cleanly.
2. **`deploy`**:
   - **Pull requests to `main`** (same-repo PRs): pulls `preview` environment, builds `.vercel/output`, deploys a Preview URL, and checks `/api/health`.
   - **Pushes to `main`**: pulls `production` environment, builds `.vercel/output`, deploys to Production (`--prod`), and verifies `/` and `/api/health`.
   - **Manual trigger (`workflow_dispatch`)**: choose `production` or `preview`.

> **Tip:** If you use the GitHub Actions pipeline exclusively and already connected the Git repository inside the Vercel Dashboard, disable automatic Git deployments in Vercel **Project Settings → Git → Ignored Build Step** (or disconnect the Git integration) to avoid duplicate deployments on every push.

## 5. Manual CLI Deployment (Optional)

You can also deploy directly from your machine:

```bash
# Preview deployment
npx vercel

# Production deployment
npx vercel --prod
```
