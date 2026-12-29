# Production Setup & Deployment Guide

This guide covers configuring, building, running locally in production mode, and deploying to Vercel Production using `backend/.env.production`.

## 1. Environment Configuration

Production environment variables live in `backend/.env.production` (gitignored and excluded from Vercel function bundles via `vercel.json`).

If you need to recreate it from the template:
```bash
cp backend/.env.production.vercel.example backend/.env.production
```

### Required Variables
- `MONGODB_URI`: MongoDB Atlas SRV connection string (or tunneled local `mongod` URI).
- `JWT_SECRET`: Long random secret for signing JWTs (must not be a placeholder).
- `JWT_EXPIRE`: Token expiration (e.g. `7d`).

### Optional Variables
- `MONGODB_SERVER_SELECTION_TIMEOUT_MS`: Connection timeout in milliseconds (default `10000`).
- `AI_DEMO_MODE`: Set to `true` for demo mode, or `false` with `OPENAI_API_KEY` / `OPENAI_API_KEYS` configured.
- `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`: For media uploads.
- `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`: For Stripe payments.
- `CLIENT_URL` / `CLIENT_URLS`: Extra CORS origins if frontend is hosted on a separate domain.

## 2. Production Build

Verify backend syntax and build the frontend bundle (`frontend/dist`):
```bash
npm run build
```

## 3. Running Locally in Production Mode

`backend/src/config/env.js` automatically loads `backend/.env.production` when `NODE_ENV=production` (and `VERCEL` is not set):
```bash
NODE_ENV=production npm --prefix backend start
```

## 4. Deploying to Vercel Production

1. **Preview environment variables to sync:**
   ```bash
   node scripts/mongo-prod.js sync-vercel --dry-run
   ```
2. **Sync `backend/.env.production` to Vercel Production:**
   ```bash
   npm run vercel:env:sync
   ```
3. **Deploy to Vercel:**
   ```bash
   vercel --prod
   ```
