# Meenakshi AI Commerce — MERN Ecommerce with AI

A full-stack ecommerce platform built with the **MERN** stack (MongoDB, Express, React, Node.js) featuring AI-powered product descriptions, recommendations, and a shopping assistant chatbot.

## Features

### For Buyers
- Browse & search products with category filters
- Product detail pages with ratings & reviews
- Shopping cart + Cash on Delivery checkout
- Order history
- **AI Shopping Assistant** (floating chat widget)
- **AI Product Recommendations** on product pages

### For Sellers
- Register as seller and manage a store
- **Post products** with images, pricing, stock
- **One-click AI product description generator**
- AI auto-tags generation
- Seller dashboard (products, orders, revenue)

### Tech Stack
| Layer     | Tech                                      |
|-----------|-------------------------------------------|
| Frontend  | React 18 + Vite, React Router, Zustand    |
| Backend   | Node.js + Express                         |
| Database  | MongoDB + Mongoose                       |
| AI        | OpenAI API (GPT-4o-mini compatible)       |
| Auth      | JWT + bcrypt                              |
| UI        | Custom dark theme, Lucide icons           |

---

## Quick Start

### Prerequisites
- Node.js 24.x (LTS, used for Vercel deployments) or 25.x
- MongoDB (local or Atlas)
- OpenAI API key (optional — AI features degrade gracefully without it)

### 1. Clone / Open the project

```bash
cd mern-ecommerce-ai
```

### 2. Backend setup

```bash
cd backend
cp .env.example .env
# Edit .env with your MongoDB URI and OpenAI key
npm install
npm run seed          # optional: load demo data
npm run dev           # starts on http://localhost:5000
```

### 3. Frontend setup

```bash
cd ../frontend
npm install
npm run dev           # starts on http://localhost:5173
```

Open **http://localhost:5173**. The local backend runs on port **5000**.

For local demos, set `AI_DEMO_MODE=true` in `backend/.env`. This enables deterministic product descriptions, tags, recommendations, and chat replies without an OpenAI API key. Set it to `false` and provide `OPENAI_API_KEY` to use a real OpenAI-compatible service. For server-side key failover, set `OPENAI_API_KEYS` to a comma-separated list; rate-limit or quota errors automatically try the next key. Never expose these keys to the frontend or commit them to Git.

### Build and deploy

Build the backend syntax checks and frontend production bundle from the repository root:

```bash
npm run build
```

The frontend output is generated in `frontend/dist`. The deploy alias runs the same build before deployment tooling or a Wasmer Git deployment:

```bash
npm run deploy
```

#### Vercel Deployment & CI/CD Pipeline

This repository includes a unified Vercel deployment setup (`vercel.json`, `api/index.mjs`) and a GitHub Actions pipeline (`.github/workflows/vercel-deploy.yml`) that verifies builds and deploys previews on pull requests and production on pushes to `main`. See [docs/VERCEL_DEPLOYMENT.md](docs/VERCEL_DEPLOYMENT.md) for setup and required secrets.

---

## Environment Variables (`backend/.env`)

```env
PORT=5000
MONGODB_URI=mongodb://localhost:27017/mern-ecommerce-ai
JWT_SECRET=change_this_to_a_long_random_string
JWT_EXPIRE=7d

OPENAI_API_KEY=sk-...
OPENAI_BASE_URL=https://api.openai.com/v1
OPENAI_MODEL=gpt-4o-mini

CLIENT_URL=http://localhost:5173
```

> You can use any OpenAI-compatible endpoint (Groq, Together, OpenRouter, Azure, etc.) by changing `OPENAI_BASE_URL` and `OPENAI_MODEL`.

---

## Demo Accounts (after `npm run seed`)

| Role   | Email                | Password   |
|--------|----------------------|------------|
| Admin  | admin@shopai.com     | admin123   |
| Seller | seller@tech.com      | seller123  |
| Seller | seller@fashion.com   | seller123  |
| Buyer  | buyer@example.com    | buyer123   |

---

## API Overview

| Method | Endpoint                              | Description                    |
|--------|---------------------------------------|--------------------------------|
| POST   | /api/auth/register                    | Register (buyer/seller)        |
| POST   | /api/auth/login                       | Login                          |
| GET    | /api/products                         | List / search products         |
| POST   | /api/products                         | Create product (seller)        |
| POST   | /api/products/ai/generate-description | AI description                 |
| POST   | /api/ai/chat                          | AI shopping assistant          |
| GET    | /api/ai/recommendations/:productId    | AI recommendations             |
| POST   | /api/orders                           | Place order                    |
| GET    | /api/orders/myorders                  | Buyer orders                   |
| GET    | /api/orders/seller                    | Seller orders                  |

---

## Project Structure

```
mern-ecommerce-ai/
├── backend/
│   ├── src/
│   │   ├── config/db.js
│   │   ├── controllers/
│   │   ├── middleware/auth.js
│   │   ├── models/ (User, Product, Order)
│   │   ├── routes/
│   │   ├── utils/aiService.js
│   │   └── server.js
│   ├── .env.example
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── api/axios.js
│   │   ├── components/ (Navbar, ProductCard, AIChat)
│   │   ├── pages/
│   │   ├── store/useStore.js
│   │   └── App.jsx
│   └── package.json
└── README.md
```

---

## AI Features Explained

1. **Description Generator** — Sellers click “Generate with AI” on the post-product form. The backend calls the LLM with product name + category + brand and returns polished copy.

2. **Smart Recommendations** — On a product page the frontend requests `/api/ai/recommendations/:id`. The AI picks related items from the catalog (falls back to same-category products if the key is missing).

3. **Meenakshi AI Commerce Chatbot** — Floating widget on every page. Sends conversation history + optional product context to `/api/ai/chat`.

---

## Next Steps You Can Add

- Cloudinary image upload (multer already listed)
- Stripe / PayPal live payments
- Admin analytics dashboard
- Email notifications
- Wishlist & coupons
- Vector search (embeddings) for better recommendations

---

Built with ❤️ using the MERN stack + AI.
