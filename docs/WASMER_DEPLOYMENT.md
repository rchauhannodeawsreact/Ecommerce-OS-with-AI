# Meenakshi AI Commerce Wasmer Deployment Architecture

This document describes the production deployment for Meenakshi AI Commerce on Wasmer Edge.

## Architecture

```text
Customer browser
      |
      v
Wasmer Edge: React/Vite static app
      |  VITE_API_URL
      v
Wasmer Edge: Express API
      |
      +--> MongoDB Atlas (users, products, orders)
      +--> Cloudinary or S3-compatible storage (product images)
      +--> OpenAI-compatible API (AI features, optional)
      +--> Stripe (payments, optional)
```

The frontend and API are deployed as separate Wasmer apps. The API is stateless; persistent application data must remain in managed external services.

## Project deployment files

- `frontend/.env.production.example` documents the public API URL.
- `backend/.env.production.example` documents production API variables.
- `backend/src/server.js` exposes `/api/health` for deployment checks.
- `frontend/package.json` builds the production static bundle with `npm run build`.

## 1. Prepare MongoDB Atlas

1. Create a MongoDB Atlas cluster and database named `mern-ecommerce-ai`.
2. Create a database user with a strong password.
3. Allow the Wasmer egress addresses required by your plan, or use the provider's approved network access option.
4. Copy the SRV connection string into `MONGODB_URI`.

Do not deploy the local `backend/data` directory or run MongoDB inside the Wasmer app. Wasmer Edge application instances are stateless and ephemeral.

## 2. Prepare Cloudinary (recommended for images)

Create a Cloudinary account and set `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and `CLOUDINARY_API_SECRET` as API secrets. Product image URLs should point to Cloudinary rather than a local filesystem path.

## 3. Deploy the backend

From the backend directory:

```bash
cd backend
npm install
npm start
```

First create a Wasmer Edge app using the current Express/Node template or the Wasmer dashboard. Then configure these runtime secrets in the app:

```text
MONGODB_URI
JWT_SECRET
JWT_EXPIRE=7d
CLIENT_URL=https://shopai-<namespace>.wasmer.app
OPENAI_API_KEY             # optional
OPENAI_BASE_URL            # optional
OPENAI_MODEL               # optional
CLOUDINARY_CLOUD_NAME      # optional
CLOUDINARY_API_KEY         # optional
CLOUDINARY_API_SECRET      # optional
STRIPE_SECRET_KEY          # optional
STRIPE_WEBHOOK_SECRET      # optional
```

The server listens on `process.env.PORT`, which is compatible with Wasmer's assigned HTTP port. Set the app health check to:

```text
GET /api/health
Expected status: 200
```

Verify the API before deploying the frontend:

```bash
curl https://shopai-api-<namespace>.wasmer.app/api/health
```

Expected response shape:

```json
{"status":"ok","message":"Meenakshi AI Commerce API is running"}
```

## 4. Seed production demo data (optional)

Only do this for a new demo database. The seed script deletes existing users and products before inserting demo records.

```bash
cd backend
MONGODB_URI="<production-uri>" npm run seed
```

For a real store, use the seller/admin UI instead of running the seed script against production.

## 5. Deploy the frontend

Create `frontend/.env.production` locally or configure the same variable in the Wasmer build environment:

```env
VITE_API_URL=https://shopai-api-<namespace>.wasmer.app/api
```

Build and verify the static bundle:

```bash
cd frontend
npm ci
npm run build
```

Deploy the generated `frontend/dist` output with Wasmer's React/static-site template. The frontend app URL becomes the value of the backend's `CLIENT_URL`.

## 6. CORS and custom domains

After the frontend has a stable Wasmer URL, set the backend `CLIENT_URL` to that exact origin, including `https://` and excluding a trailing path. If you add a custom frontend domain, update `CLIENT_URL` and redeploy the API.

## 7. Release process

1. Deploy the backend and wait for `/api/health` to return 200.
2. From the repository root, run `npm run deploy` to validate the backend and build the frontend.
3. Deploy the frontend.
4. Test login, product browsing, product creation, and checkout.
5. Keep the previous Wasmer app version available for rollback.

## 8. Operational checklist

- [ ] MongoDB Atlas backups enabled.
- [ ] Production JWT secret is not committed to Git.
- [ ] API and frontend use HTTPS Wasmer URLs.
- [ ] `CLIENT_URL` matches the frontend origin.
- [ ] `/api/health` passes after every API deployment.
- [ ] Cloudinary/S3 is configured before enabling image uploads.
- [ ] OpenAI and Stripe keys are configured only if those features are enabled.
- [ ] Demo seed data has not been run against a live customer database.

## Wasmer references

- [Wasmer Edge introduction](https://docs.wasmer.io/edge/)
- [Wasmer app configuration](https://docs.wasmer.io/edge/configuration/)
- [React static-site deployment](https://docs.wasmer.io/edge/guides/react-static-site/)
- [Git repository deployments](https://docs.wasmer.io/edge/git/)
