---
name: mern-ecommerce-ai
description: Project-specific workflow, architecture, environment, and Vercel production deployment guide for Ecommerce-OS-with-AI. Use when developing, building, seeding, or deploying this MERN + AI ecommerce application.
---

# Ecommerce-OS-with-AI

MERN ecommerce platform with AI product posting, recommendations, and chatbot, configured for local development and Vercel serverless production.

## Architecture
- **Frontend**: React + Vite (`frontend/`), built to `frontend/dist`.
- **Backend**: Express + Mongoose (`backend/src/`), entry point `backend/src/server.js` (local) and `api/index.mjs` (Vercel serverless).
- **Database**: MongoDB (`backend/src/config/db.js` with serverless connection reuse).

## Key Commands
- `npm run dev`: Run backend + frontend concurrently for local development.
- `npm run build`: Run backend syntax check (`scripts/check-backend.js`) and build `frontend/dist`.
- `npm run seed`: Seed the database (`backend/src/utils/seed.js`).
- `NODE_ENV=production npm --prefix backend start`: Run backend locally in production mode.
- `node scripts/mongo-prod.js sync-vercel --dry-run`: Preview env vars to sync to Vercel Production.
- `npm run vercel:env:sync`: Sync `backend/.env.production` to Vercel Production.
- `vercel --prod`: Deploy to Vercel Production.

## Environment Files
- **Development**: `backend/.env` (loaded automatically when `NODE_ENV !== 'production'`).
- **Production**: `backend/.env.production` (copy from `backend/.env.production.vercel.example`; loaded automatically when `NODE_ENV=production` and `VERCEL` is unset). Never commit real secrets.

## Vercel Configuration
- `vercel.json` routes `/api/*` to `/api` (`api/index.mjs`) and all other routes to `/index.html`.
- `backend/.env`, `backend/.env.production`, `backend/data/**`, and `frontend/**` are excluded from the `api/index.mjs` function bundle.
- See `docs/PRODUCTION.md` and `docs/VERCEL_DEPLOYMENT.md` for full deployment details.
