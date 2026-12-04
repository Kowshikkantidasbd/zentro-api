<div align="center">

<img src="./docs/hero-3d.svg" alt="Zentro Backend API 3D Banner" width="100%" />

<br />

[![Node.js](https://img.shields.io/badge/Node.js-%3E%3D20.0-339933?style=for-the-badge&logo=nodedotjs&logoColor=FFFFFF)](https://nodejs.org/)
[![Express](https://img.shields.io/badge/Express-4.21-000000?style=for-the-badge&logo=express&logoColor=FFFFFF)](https://expressjs.com/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.7_ESM-3178C6?style=for-the-badge&logo=typescript&logoColor=FFFFFF)](https://www.typescriptlang.org/)
[![MongoDB](https://img.shields.io/badge/MongoDB-7.0-47A248?style=for-the-badge&logo=mongodb&logoColor=FFFFFF)](https://www.mongodb.com/)
[![Better Auth](https://img.shields.io/badge/Better_Auth-1.7-7C3AED?style=for-the-badge)](https://www.better-auth.com/)
[![Gemini AI](https://img.shields.io/badge/Google_Gemini-2.5_Flash-4285F4?style=for-the-badge&logo=googlegemini&logoColor=FFFFFF)](https://ai.google.dev/)
[![n8n](https://img.shields.io/badge/n8n-Webhooks_%26_HMAC-EA4B71?style=for-the-badge&logo=n8n&logoColor=FFFFFF)](https://n8n.io/)
[![Vercel](https://img.shields.io/badge/Vercel-Serverless-000000?style=for-the-badge&logo=vercel&logoColor=FFFFFF)](https://vercel.com/)

<h3>⚡ Secure, Serverless-Ready REST API, AI &amp; n8n Automation Engine for Zentro (<code>@zentro/api</code>)</h3>

<p>
  <a href="#how-it-works">How It Works</a> •
  <a href="#features">Features &amp; Security</a> •
  <a href="#tech-stack">Tech Stack</a> •
  <a href="#api-reference">API Reference</a> •
  <a href="#local-setup">Local Setup</a> •
  <a href="#deploy">Deployment</a>
</p>

</div>

---

> **Zentro API (`@zentro/api`)** is a standalone, production-hardened **Node.js ESM + Express + TypeScript** backend server.  
> It runs seamlessly across **Vercel Serverless**, **Render**, **Railway**, and local **Node.js**, featuring connection-cached MongoDB, dual authentication (**Better Auth + Firebase ID Token verification**), server-side order pricing, **Google Gemini AI** streaming, and bidirectional **n8n webhook automation**.

---

<a id="how-it-works"></a>
## 🧠 How It Works

<div align="center">
  <img src="./docs/architecture-3d.svg" alt="Zentro API 3D Request Pipeline" width="100%" />
</div>

### Request Lifecycle & Serverless Flow

```mermaid
flowchart LR
    C["🌐 Frontend / Client"] --> ENTRY["⚡ src/index.ts & api/index.ts<br/>(CJS/ESM Interop + URL Normalizer)"]
    ENTRY --> DBCONN["🗄️ ensureDatabaseMiddleware<br/>(Cached MongoDB Pool + Indexes)"]
    DBCONN --> SEC["🛡️ Helmet + Compression + CORS<br/>(Strict Exact-Origin Check)"]
    SEC --> RL["🚦 Tiered Rate Limiter<br/>(Memory O(1) + MongoDB TTL Store)"]
    RL --> AUTH["🔐 Better Auth + verifyToken<br/>(Session / Bearer / Firebase ID Token)"]
    AUTH --> SAN["🧹 sanitizeNoSqlMiddleware<br/>(Blocks $gt, $ne, Prototype Pollution)"]
    SAN --> ROUTES["📡 12 Modular REST Routers<br/>(Orders, Products, Payments, AI, n8n, Admin)"]
    ROUTES --> N8N["🔄 n8nService (HMAC-SHA256)<br/>(Outbound Events &amp; Inbound Actions)"]
```

1. **Unified Entrypoint (Vercel + Standalone):**
   - `src/index.ts` serves both Vercel's Express serverless runtime (`process.env.VERCEL` skips `app.listen` and exports `app`) and standalone `npm start`.
   - `normalizeApiUrl()` normalizes root routes like `/health` or `/products` to `/api/*`.
   - `src/createApp.ts`, `src/config/cors.ts`, `src/middleware/rateLimit.ts`, and `src/index.ts` unwrap `.default` exports for CJS/ESM compatibility across `NodeNext` and Vercel's bundler.
2. **Global MongoDB Connection Caching (`src/config/db.ts`):**
   - Stores the pooled `MongoClient` and `Db` handle in `globalThis.__eloraMongoCache` across warm serverless invocations, and ensures unique, text-search, and TTL indexes on startup.
3. **Zero-Trust Server-Side Pricing:**
   - During checkout, `orderRoutes.ts` recalculates item totals, delivery fees, and coupon discounts on the server instead of trusting client totals.
4. **Bidirectional n8n Webhooks (`src/services/n8nService.ts`):**
   - Outbound events (`order.created`, `order.status_updated`, `chat.message`, `return.created`) fire asynchronously with a 5-second timeout and HMAC-SHA256 signatures (`X-Zentro-Signature`), while `/api/n8n/inbound` accepts authenticated actions back from n8n.

---

<a id="features"></a>
## ✨ Features & Security

<table>
  <tr>
    <td width="50%" valign="top">
      <h3>🔐 Authentication &amp; Security</h3>
      <ul>
        <li><b>Dual Auth Engine:</b> <code>better-auth</code> (email/password, Google OAuth, Bearer tokens) plus Firebase Google ID token verification in <code>firebaseTokenVerifier.ts</code>.</li>
        <li><b>Role &amp; Admin Guards:</b> Bootstrapped via <code>ADMIN_EMAILS</code> and database <code>admin_roles</code> with audit log tracking.</li>
        <li><b>Strict Exact-Origin CORS:</b> Rejects wildcard (<code>*</code>) origins; enforces exact origins from <code>CORS_ORIGINS</code> / <code>ALLOWED_ORIGINS</code>.</li>
        <li><b>NoSQL Injection Guard:</b> <code>sanitizeNoSqlMiddleware</code> strips dangerous <code>$</code> operators and prototype pollution keys.</li>
        <li><b>HTTP Security Headers:</b> Configured via Helmet (HSTS in production, COOP, and CORP headers).</li>
      </ul>
    </td>
    <td width="50%" valign="top">
      <h3>⚡ Performance, AI &amp; n8n Automation</h3>
      <ul>
        <li><b>Tiered Rate Limiting:</b> Fast O(1) in-memory limiter for general reads and MongoDB TTL-backed limiter for auth, orders, uploads, and AI routes.</li>
        <li><b>SSE-Safe Compression:</b> Gzip compression across REST responses, automatically bypassed on <code>/stream</code> routes for 0ms chunk flushing.</li>
        <li><b>Gemini 2.5 Flash AI Engine:</b> Catalog-aware product assistant chat (<code>/api/gemini/product-chat</code> &amp; <code>/stream</code>) with response caching.</li>
        <li><b>n8n Webhook Engine:</b> Non-blocking outbound webhooks, HMAC-SHA256 signing, delivery logging, test ping, and timing-safe inbound action endpoint.</li>
        <li><b>Interactive API Explorer:</b> Built-in explorer dashboard at <code>/</code> and <code>/api</code> in non-production environments.</li>
      </ul>
    </td>
  </tr>
</table>

---

<a id="tech-stack"></a>
## 🛠️ Tech Stack

| Category | Package & Version | Purpose in This Project |
| :--- | :--- | :--- |
| **Runtime & Language** | Node.js `>=20.0.0`, `typescript` `^5.7.2`, `tsx` `^4.19.2` | Native `NodeNext` ESM compilation and watch-mode dev server |
| **Web Framework** | `express` `^4.21.2` | Modular REST routers, middleware pipeline, and JSON error handling |
| **Database Driver** | `mongodb` `^7.0.0` | Connection pooling, atomic updates, indexing, and persistence |
| **Auth Engine** | `better-auth` `^1.7.25` | Session management, Bearer plugin, email/password, and Google OAuth |
| **Generative AI** | `@google/genai` `^3.3.0` | Server-side Gemini 2.5 Flash chat and SSE streaming |
| **Validation** | `zod` `^4.6.7` | Startup environment validation (`src/config/env.ts`) and input checks |
| **Security Middleware** | `helmet` `^8.3.0`, `cors` `^2.8.5` | Security headers and strict exact-origin CORS enforcement |
| **Rate Limiting** | `express-rate-limit` `^8.7.5` | Tiered memory and MongoDB TTL abuse protection |
| **Performance & Env** | `compression` `^1.8.0`, `dotenv` `^16.4.7` | Response compression and `.env` loading |
| **Workflow Automation** | `n8n` Webhooks (`src/services/n8nService.ts`) | Signed outbound webhook delivery and `crypto.timingSafeEqual` inbound actions |

---

<a id="api-reference"></a>
## 📡 REST API Reference

<details open>
<summary><b>1. Health, Bootstrap &amp; System</b> (<code>healthRoutes.ts</code>, <code>configRoutes.ts</code>)</summary>

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Public | Server health, MongoDB, and auth status |
| `GET` | `/api/time` | Public | UTC and Asia/Dhaka server time |
| `GET` | `/api/bootstrap` | Public | Initial products, config, and store bootstrap payload |
| `GET` | `/api/overview` | Public | Store overview summary JSON |
| `GET / PUT` | `/api/site-config` | Public / Admin | Site settings, slider settings, and banners |

</details>

<details open>
<summary><b>2. Authentication &amp; Users</b> (<code>betterAuth.ts</code>, <code>authRoutes.ts</code>, <code>userRoutes.ts</code>)</summary>

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `ALL` | `/api/auth/*` | Public / Session | Better Auth endpoints (sign-in, sign-up, OAuth, session) |
| `POST` | `/api/auth/firebase-google` | Public | Verify Firebase Google ID token and issue session |
| `GET` | `/api/auth/providers` | Public | Enabled auth providers list |
| `GET / PUT` | `/api/auth/profile` | Auth | Read and update user profile |
| `GET / PUT` | `/api/auth/addresses` | Auth | Manage saved delivery addresses |
| `POST` | `/api/auth/forgot-password` | Public | Password reset request |
| `POST` | `/api/admin/verify` | Auth | Verify admin role and email permissions |
| `GET / PUT` | `/api/users` &amp; `/api/users/:id` | Admin | List and manage users |

</details>

<details>
<summary><b>3. Products, Orders, Payments &amp; Coupons</b> (<code>productRoutes.ts</code>, <code>orderRoutes.ts</code>, <code>paymentRoutes.ts</code>, <code>couponRoutes.ts</code>)</summary>

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/products` &amp; `/api/products/:id` | Public | List products (filter/search/sort) and get product details |
| `POST / PUT / DELETE` | `/api/products` &amp; `/api/products/:id` | Admin | Create, update, and delete products |
| `GET` | `/api/categories` | Public | List all categories with product counts |
| `POST` | `/api/orders/calculate` &amp; `/api/orders` | Public / Auth | Server-side order total calculation and order placement |
| `GET` | `/api/orders/track/:query` &amp; `/api/orders/invoice/:orderId` | Public / Auth | Parcel tracking and invoice retrieval |
| `PUT / DELETE` | `/api/orders/:id` &amp; `/api/orders/:id/status` | Auth / Admin | Update order or order status |
| `GET / POST` | `/api/payments/methods`, `/initiate`, `/verify`, `/status/:id` | Public / Auth | Payment methods, initiation, verification, and status |
| `GET / POST / PUT / DELETE` | `/api/coupons/public`, `/validate`, `/` | Public / Admin | Coupon validation and management |

</details>

<details>
<summary><b>4. Store Data, AI Concierge, n8n &amp; Admin Tools</b> (<code>storeDataRoutes.ts</code>, <code>aiRoutes.ts</code>, <code>n8nRoutes.ts</code>)</summary>

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET / PUT` | `/api/cart` | Auth | Sync persistent user cart |
| `GET / POST / PUT / DELETE` | `/api/shops`, `/api/reviews`, `/api/questions` | Public / Auth / Admin | Merchant shops, product reviews, and Q&amp;A |
| `GET / POST / PUT / DELETE` | `/api/chats`, `/api/chats/:chatId/messages` | Public / Auth / Admin | Customer support live chat |
| `GET / POST / PUT` | `/api/notifications`, `/api/returns`, `/api/ad-boards` | Auth / Admin | Notifications, return requests, and ad boards |
| `GET / POST / DELETE` | `/api/admin/roles`, `/api/admin/audit-logs`, `/api/admin/stats` | Admin | Admin roles, audit logs, and dashboard stats |
| `POST` | `/api/uploads` | Public / Auth | Media upload (10 MB limit) |
| `GET / POST` | `/api/gemini/warmup`, `/product-chat`, `/product-chat/stream` | Public | Gemini AI product specialist chat and SSE streaming |
| `GET / PUT` | `/api/n8n/config` | Admin | Get/save n8n webhook URL, secret, event toggles, and logs |
| `POST` | `/api/n8n/test` &amp; `/api/n8n/trigger` | Admin | Send live n8n test ping or manual event trigger |
| `POST` | `/api/n8n/inbound` | `X-N8N-Secret` | Execute `update_order_status`, `send_notification`, or `reply_chat` from n8n |

</details>

---

## 📂 Folder Structure

```text
backend/
├── docs/                          # 3D SVG hero banner and pipeline architecture diagram
│   ├── hero-3d.svg
│   └── architecture-3d.svg
├── api/
│   └── index.ts                   # Vercel handler function
├── src/
│   ├── index.ts                   # Unified Vercel Express & standalone server entrypoint
│   ├── createApp.ts               # Express app factory, middleware chain, DB middleware
│   ├── app.ts                     # Export bridge
│   ├── config/                    # env (Zod), db (Mongo cache), betterAuth, cors
│   ├── data/                      # Default catalog and seed data
│   ├── middleware/                # auth, rateLimit, validate (NoSQL), corsConfig, errorHandler
│   ├── routes/                    # 12 modular Express routers (including n8nRoutes.ts)
│   ├── services/                  # n8nService.ts (HMAC-signed webhook delivery engine)
│   ├── utils/                     # Firebase ID token verifier
│   └── views/                     # Interactive API Explorer HTML
├── functions/                     # Firebase Cloud Functions support files
├── vercel.json                    # Vercel config
├── render.yaml                    # Render.com config
├── railway.json                   # Railway Nixpacks config
├── tsconfig.json                  # TypeScript NodeNext ESM config
└── package.json
```

---

<a id="local-setup"></a>
## 🖥️ Local Setup

```powershell
# 1. Enter backend directory
cd backend

# 2. Install dependencies
npm install

# 3. Create environment file
Copy-Item .env.example .env

# 4. Fill in real values in backend/.env (MONGODB_URI, BETTER_AUTH_SECRET, etc.)
# 5. Start dev server (http://localhost:5000)
npm run dev
```

**Production build & run:**
```powershell
npm run lint     # tsc --noEmit
npm run build    # Compile to dist/
npm start        # node dist/index.js
```

---

<a id="deploy"></a>
## ☁️ Deployment

### 1. Vercel (Serverless Express — Recommended)
1. Connect the `zentro-api` repository to Vercel.
2. `vercel-build` (`npm run build`) and `src/index.ts` are detected and built automatically.
3. Add these variables under **Project Settings → Environment Variables** (never commit real secrets to `.env.example`):

| Variable | Example Value |
| :--- | :--- |
| `NODE_ENV` | `production` |
| `MONGODB_URI` | `mongodb+srv://...` |
| `MONGODB_DB_NAME` | `digitalshoptm` |
| `BETTER_AUTH_SECRET` | `32+ character random secret` |
| `BETTER_AUTH_URL` | `https://zentro-api.vercel.app` |
| `CORS_ORIGINS` | `https://zentro-hq.web.app,https://zentro-hq.firebaseapp.com` |
| `FIREBASE_PROJECT_ID` | `zentro-hq` |
| `ADMIN_EMAILS` | `adittod296@gmail.com` |
| `GOOGLE_CLIENT_ID` | `...apps.googleusercontent.com` |
| `GOOGLE_CLIENT_SECRET` | `GOCSPX-...` |
| `GEMINI_API_KEY` | `AIza...` |
| `GEMINI_MODEL` | `gemini-2.5-flash` |
| `N8N_WEBHOOK_URL` | `https://your-n8n.app.n8n.cloud/webhook/zentro-events` *(optional)* |
| `N8N_WEBHOOK_SECRET` | `n8n-shared-secret-key` *(optional — required for `/api/n8n/inbound`)* |

> [!IMPORTANT]
> Never add a trailing `/` to origins in `CORS_ORIGINS` (use `https://zentro-hq.web.app`, not `https://zentro-hq.web.app/`).

### 2. Render.com / Railway
- **Build Command:** `npm install && npm run build`
- **Start Command:** `npm start`
- **Health Check Path:** `/api/health`

---

<div align="center">

**Zentro Core API (`@zentro/api`)** — Built with Node.js, Express, TypeScript, MongoDB, Gemini AI &amp; n8n  
**Frontend:** `https://zentro-hq.web.app` • **Admin:** `adittod296@gmail.com`

</div>
