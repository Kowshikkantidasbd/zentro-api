<div align="center">

<img src="./docs/hero-3d.svg" alt="Zentro Backend API 3D Banner" width="100%" />

<br />

[![Node.js](https://img.shields.io/badge/Node.js-%3E%3D20.0-339933?style=for-the-badge&logo=nodedotjs&logoColor=FFFFFF)](https://nodejs.org/)
[![Express](https://img.shields.io/badge/Express-4.21-000000?style=for-the-badge&logo=express&logoColor=FFFFFF)](https://expressjs.com/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.7_ESM-3178C6?style=for-the-badge&logo=typescript&logoColor=FFFFFF)](https://www.typescriptlang.org/)
[![MongoDB](https://img.shields.io/badge/MongoDB-7.0-47A248?style=for-the-badge&logo=mongodb&logoColor=FFFFFF)](https://www.mongodb.com/)
[![Better Auth](https://img.shields.io/badge/Better_Auth-1.7-7C3AED?style=for-the-badge)](https://www.better-auth.com/)
[![Gemini AI](https://img.shields.io/badge/Google_Gemini-2.5_Flash-4285F4?style=for-the-badge&logo=googlegemini&logoColor=FFFFFF)](https://ai.google.dev/)
[![n8n](https://img.shields.io/badge/n8n-Webhooks_&_HMAC-EA4B71?style=for-the-badge&logo=n8n&logoColor=FFFFFF)](https://n8n.io/)
[![Vercel](https://img.shields.io/badge/Vercel-Serverless-000000?style=for-the-badge&logo=vercel&logoColor=FFFFFF)](https://vercel.com/)

<h3>⚡ Secure, Serverless-Ready REST API &amp; AI Engine for Zentro (<code>@zentro/api</code>)</h3>

<p>
  <a href="#how-it-works">কীভাবে কাজ করে</a> •
  <a href="#features">সুবিধা ও সিকিউরিটি</a> •
  <a href="#tech-stack">টেকনোলজি</a> •
  <a href="#api-reference">API রেফারেন্স</a> •
  <a href="#local-setup">লোকাল সেটআপ</a> •
  <a href="#deploy">ডিপ্লয়মেন্ট</a>
</p>

</div>

---

> **Zentro API (`@zentro/api`)** একটি সম্পূর্ণ স্বয়ংসম্পূর্ণ (Standalone), প্রোডাকশন-হার্ডেন্ড **Node.js ESM + Express + TypeScript** ব্যাকএন্ড সার্ভার।  
> এটি **Vercel Serverless**, **Render**, **Railway** এবং লোকাল **Node.js**—সব পরিবেশেই একইসাথে কাজ করে এবং এতে গ্লোবাল কানেকশন-পুল্ড MongoDB, ডুয়াল অথেনটিকেশন (**Better Auth + Firebase ID Token**), সার্ভার-সাইড অর্ডার প্রাইসিং ও **Google Gemini AI** ইন্টিগ্রেশন রয়েছে।

---

<a id="how-it-works"></a>
## 🧠 কীভাবে কাজ করে (How It Works)

<div align="center">
  <img src="./docs/architecture-3d.svg" alt="Zentro API 3D Request Pipeline" width="100%" />
</div>

### রিকোয়েস্ট লাইফসাইকেল ও সার্ভারলেস ফ্লো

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

1. **ইউনিফাইড এন্ট্রিপয়েন্ট (Vercel + Standalone):**
   - `src/index.ts` Vercel-এর Express রানটাইম এবং লোকাল `npm start`—উভয়েরই এন্ট্রিপয়েন্ট হিসেবে কাজ করে (`process.env.VERCEL` থাকলে `app.listen` স্কিপ করে শুধু Express `app` এক্সপোর্ট করে)।
   - `normalizeApiUrl()` `/health` বা `/products`-এর মতো রুট রিকোয়েস্টগুলোকে অটোমেটিক `/api/*`-এ নরমালাইজ করে।
   - `src/createApp.ts`, `src/config/cors.ts` ও `src/middleware/rateLimit.ts`-এ **CJS/ESM `.default` আনর‍্যাপিং** থাকায় `NodeNext` ESM ও Vercel বান্ডলার দুই জায়গাতেই নির্বিঘ্নে বিল্ড হয়।
2. **গ্লোবাল MongoDB কানেকশন ক্যাশিং (`src/config/db.ts`):**
   - `globalThis.__eloraMongoCache`-এ MongoClient ও Db পুল সেভ থাকে, ফলে Vercel-এর ওয়ার্ম ইনভোকেশনে নতুন কানেকশন খুলতে সময় নষ্ট হয় না। স্টার্টআপে অটোমেটিক ইউনিক, টেক্সট-সার্চ ও TTL ইনডেক্স তৈরি হয়।
3. **জিরো-ট্রাস্ট অর্ডার ও পেমেন্ট ক্যালকুলেশন:**
   - চেকআউটের সময় ক্লায়েন্টের পাঠানো দাম বিশ্বাস না করে `orderRoutes.ts` সার্ভার থেকে আসল প্রোডাক্ট প্রাইস, ডেলিভারি চার্জ ও কুপন ডিসকাউন্ট হিসাব করে অর্ডার সেভ করে।

---

<a id="features"></a>
## ✨ মূল সুবিধাসমূহ ও সিকিউরিটি

<table>
  <tr>
    <td width="50%" valign="top">
      <h3>🔐 অথেনটিকেশন ও ডাটা সিকিউরিটি</h3>
      <ul>
        <li><b>ডুয়াল অথ সিস্টেম:</b> <code>better-auth</code> (Email/Password, Google OAuth, Bearer টোকেন) এবং <code>firebaseTokenVerifier.ts</code>-এর মাধ্যমে Firebase Google Sign-In ID টোকেন ভেরিফিকেশন।</li>
        <li><b>অ্যাডমিন ও রোল গার্ড:</b> <code>ADMIN_EMAILS</code> এবং ডাটাবেস-ভিত্তিক <code>adminRoles</code> দিয়ে রোল-বেজড অ্যাক্সেস কন্ট্রোল ও অডিট লগিং।</li>
        <li><b>স্ট্রিক্ট CORS পলিসি:</b> কোনো ওয়াইল্ডকার্ড (<code>*</code>) ছাড়াই এক্সাক্ট-অরিজিন অ্যালাউ-লিস্ট (<code>CORS_ORIGINS</code> / <code>ALLOWED_ORIGINS</code>)।</li>
        <li><b>NoSQL ইনজেকশন প্রতিরোধ:</b> <code>sanitizeNoSqlMiddleware</code> সব রিকোয়েস্ট বডি থেকে বিপজ্জনক <code>$</code> অপারেটর ও প্রোটোটাইপ কী ফিল্টার করে।</li>
        <li><b>সিকিউরিটি হেডার:</b> Helmet-এর মাধ্যমে HSTS (প্রোডাকশনে), COOP ও কাস্টম হেডার সুরক্ষা।</li>
      </ul>
    </td>
    <td width="50%" valign="top">
      <h3>⚡ পারফরম্যান্স, AI ও ই-কমার্স API</h3>
      <ul>
        <li><b>টায়ার্ড রেট লিমিটিং:</b> সাধারণ API-এর জন্য O(1) ফাস্ট ইন-মেমরি স্টোর এবং Auth, Order, Upload ও AI রুটের জন্য MongoDB TTL-ভিত্তিক ডিস্ট্রিবিউটেড লিমিটার।</li>
        <li><b>SSE-সেফ কম্প্রেশন:</b> সব API রেসপন্সে gzip কম্প্রেশন, তবে <code>/stream</code> (AI চ্যাট) রুটে ০ms ফ্লাশের জন্য অটোমেটিক বাইপাস।</li>
        <li><b>Gemini 2.5 Flash AI ইঞ্জিন:</b> প্রোডাক্ট ক্যাটালগ-সচেতন সার্ভার-সাইড AI চ্যাট (<code>/api/gemini/product-chat</code> ও <code>/stream</code>) ইন-মেমরি রেসপন্স ক্যাশসহ।</li>
        <li><b>n8n দ্বিমুখী অটোমেশন ইঞ্জিন:</b> <code>n8nService.ts</code>-এর মাধ্যমে নন-ব্লকিং আউটবাউন্ড Webhook (HMAC-SHA256 সাইন্ড, ৫s টাইমআউট, ডেলিভারি লগিং) এবং <code>/api/n8n/inbound</code> দিয়ে নিরাপদ ইনবাউন্ড অ্যাকশন।</li>
        <li><b>সম্পূর্ণ কমার্স ইকোসিস্টেম:</b> প্রোডাক্ট, ক্যাটাগরি, অর্ডার ও পার্সেল ট্র্যাকিং, ইনভয়েস, পেমেন্ট (COD/bKash/Nagad), কুপন, রিভিউ, Q&amp;A, লাইভ চ্যাট ও রিটার্নস।</li>
        <li><b>ইন্টারঅ্যাক্টিভ API Explorer:</b> নন-প্রোডাকশন মোডে <code>/</code> ও <code>/api</code>-তে বিল্ট-ইন API এক্সপ্লোরার UI (প্রোডাকশনে অটো-ডিসেবল্ড)।</li>
      </ul>
    </td>
  </tr>
</table>

---

<a id="tech-stack"></a>
## 🛠️ ব্যবহৃত টেকনোলজি (Tech Stack)

| ক্যাটাগরি | প্যাকেজ ও ভার্সন | প্রজেক্টে যে কাজে ব্যবহৃত হয়েছে |
| :--- | :--- | :--- |
| **Runtime & Language** | Node.js `>=20.0.0`, `typescript` `^5.7.2`, `tsx` `^4.19.2` | নেটিভ `NodeNext` ESM কম্পাইলেশন ও ডেভ ওয়াচ মোড |
| **Web Framework** | `express` `^4.21.2` | মডুলার REST রাউটিং, মিডলওয়্যার চেইন ও এরর হ্যান্ডলিং |
| **Database Driver** | `mongodb` `^7.0.0` | কানেকশন পুলিং, অ্যাগ্রিগেশন, ইনডেক্সিং ও পার্সিস্টেন্স |
| **Auth Engine** | `better-auth` `^1.7.25` | সেশন, Bearer প্লাগইন, ইমেইল/পাসওয়ার্ড ও Google OAuth |
| **Generative AI** | `@google/genai` `^3.3.0` | সার্ভার-সাইড Gemini 2.5 Flash চ্যাট ও SSE স্ট্রিমিং |
| **Validation** | `zod` `^4.6.7` | স্টার্টআপ এনভায়রনমেন্ট ভ্যালিডেশন (`src/config/env.ts`) ও স্কিমা চেক |
| **Security Middleware** | `helmet` `^8.3.0`, `cors` `^2.8.5` | HTTP সিকিউরিটি হেডার ও এক্সাক্ট-অরিজিন CORS নীতি |
| **Rate Limiting** | `express-rate-limit` `^8.7.5` | ব্রুট-ফোর্স ও স্প্যাম প্রতিরোধে ডুয়াল মেমোরি/Mongo স্টোর |
| **Performance & Env** | `compression` `^1.8.0`, `dotenv` `^16.4.7` | রেসপন্স কম্প্রেশন ও `.env` লোডিং |
| **Workflow Automation** | `n8n` Webhooks (`src/services/n8nService.ts`) | নন-ব্লকিং HMAC-SHA256 সাইন্ড ইভেন্ট ডেলিভারি ও ইনবাউন্ড অ্যাকশন (`crypto.timingSafeEqual`) |

---

<a id="api-reference"></a>
## 📡 সম্পূর্ণ REST API এন্ডপয়েন্ট

<details open>
<summary><b>১. Health, Bootstrap &amp; System</b> (<code>healthRoutes.ts</code>, <code>configRoutes.ts</code>)</summary>

| Method | Endpoint | অ্যাক্সেস | কাজ |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Public | সার্ভার হেলথ, MongoDB ও Auth স্ট্যাটাস |
| `GET` | `/api/time` | Public | UTC ও বাংলাদেশ সময় (`Asia/Dhaka`) |
| `GET` | `/api/bootstrap` | Public | এক রিকোয়েস্টে প্রোডাক্ট, কনফিগ ও স্টোর ইনিশিয়াল ডাটা |
| `GET` | `/api/overview` | Public | সম্পূর্ণ স্টোর ওভারভিউ সামারি |
| `GET / PUT` | `/api/site-config` | Public / Admin | সাইট কনফিগ, স্লাইডার ও ব্যানার ম্যানেজমেন্ট |

</details>

<details open>
<summary><b>২. Authentication &amp; Users</b> (<code>betterAuth.ts</code>, <code>authRoutes.ts</code>, <code>userRoutes.ts</code>)</summary>

| Method | Endpoint | অ্যাক্সেস | কাজ |
| :--- | :--- | :--- | :--- |
| `ALL` | `/api/auth/*` | Public / Session | Better Auth (Sign-In, Sign-Up, OAuth, Session) |
| `POST` | `/api/auth/firebase-google` | Public | Firebase Google ID টোকেন ভেরিফাই করে সেশন ইস্যু |
| `GET` | `/api/auth/providers` | Public | সক্রিয় Auth প্রোভাইডার তালিকা |
| `GET / PUT` | `/api/auth/profile` | Auth | ইউজার প্রোফাইল দেখা ও আপডেট |
| `GET / PUT` | `/api/auth/addresses` | Auth | সেভড ডেলিভারি ঠিকানা ম্যানেজমেন্ট |
| `POST` | `/api/auth/forgot-password` | Public | পাসওয়ার্ড রিসেট রিকোয়েস্ট |
| `POST` | `/api/admin/verify` | Auth | অ্যাডমিন রোল ও ইমেইল ভেরিফিকেশন |
| `GET / PUT` | `/api/users` &amp; `/api/users/:id` | Admin | কাস্টমার/ইউজার লিস্ট ও আপডেট |

</details>

<details>
<summary><b>৩. Products, Orders, Payments &amp; Coupons</b> (<code>productRoutes.ts</code>, <code>orderRoutes.ts</code>, <code>paymentRoutes.ts</code>, <code>couponRoutes.ts</code>)</summary>

| Method | Endpoint | অ্যাক্সেস | কাজ |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/products` &amp; `/api/products/:id` | Public | প্রোডাক্ট লিস্ট (ফিল্টার/সার্চ/সর্ট) ও ডিটেইলস |
| `POST / PUT / DELETE` | `/api/products` &amp; `/api/products/:id` | Admin | প্রোডাক্ট তৈরি, আপডেট ও ডিলিট |
| `GET` | `/api/categories` | Public | কাউন্টসহ সব ক্যাটাগরি |
| `POST` | `/api/orders/calculate` &amp; `/api/orders` | Public / Auth | সার্ভার-সাইড প্রাইস ক্যালকুলেশন ও অর্ডার তৈরি |
| `GET` | `/api/orders/track/:query` &amp; `/api/orders/invoice/:orderId` | Public / Auth | পার্সেল ট্র্যাকিং ও ইনভয়েস ডাটা |
| `PUT / DELETE` | `/api/orders/:id` &amp; `/api/orders/:id/status` | Auth / Admin | অর্ডার ও স্ট্যাটাস আপডেট |
| `GET / POST` | `/api/payments/methods`, `/initiate`, `/verify`, `/status/:id` | Public / Auth | পেমেন্ট মেথড, ইনিশিয়েট ও ভেরিফিকেশন |
| `GET / POST / PUT / DELETE` | `/api/coupons/public`, `/validate`, `/` | Public / Admin | কুপন ভ্যালিডেশন ও ম্যানেজমেন্ট |

</details>

<details>
<summary><b>৪. Store Data, AI Concierge, n8n &amp; Admin Tools</b> (<code>storeDataRoutes.ts</code>, <code>aiRoutes.ts</code>, <code>n8nRoutes.ts</code>)</summary>

| Method | Endpoint | অ্যাক্সেস | কাজ |
| :--- | :--- | :--- | :--- |
| `GET / PUT` | `/api/cart` | Auth | ইউজার কার্ট সিঙ্ক |
| `GET / POST / PUT / DELETE` | `/api/shops`, `/api/reviews`, `/api/questions` | Public / Auth / Admin | মার্চেন্ট শপ, প্রোডাক্ট রিভিউ ও Q&amp;A |
| `GET / POST / PUT / DELETE` | `/api/chats`, `/api/chats/:chatId/messages` | Public / Auth / Admin | কাস্টমার-সাপোর্ট লাইভ চ্যাট |
| `GET / POST / PUT` | `/api/notifications`, `/api/returns`, `/api/ad-boards` | Auth / Admin | নোটিফিকেশন, রিটার্ন ও অ্যাড-বোর্ড |
| `GET / POST / DELETE` | `/api/admin/roles`, `/api/admin/audit-logs`, `/api/admin/stats` | Admin | রোলস, অডিট লগ ও ড্যাশবোর্ড স্ট্যাটস |
| `POST` | `/api/uploads` | Public / Auth | মিডিয়া আপলোড (৫MB লিমিট) |
| `GET / POST` | `/api/gemini/warmup`, `/product-chat`, `/product-chat/stream` | Public | Gemini AI প্রোডাক্ট স্পেশালিস্ট চ্যাট ও SSE স্ট্রিম |
| `GET / PUT` | `/api/n8n/config` | Admin | n8n Webhook URL, ইভেন্ট টগল ও ডেলিভারি লগ |
| `POST` | `/api/n8n/test` &amp; `/api/n8n/trigger` | Admin | n8n ওয়েবхуক টেস্ট পিং ও ম্যানুয়াল ইভেন্ট ট্রিগার |
| `POST` | `/api/n8n/inbound` | `X-N8N-Secret` | n8n থেকে অর্ডার স্ট্যাটাস, নোটিফিকেশন ও চ্যাট রিপ্লাই |

</details>

---

## 📂 ফোল্ডার স্ট্রাকচার

```text
backend/
├── docs/                          # README 3D ব্যানার ও পাইপলাইন SVG ডায়াগ্রাম
│   ├── hero-3d.svg
│   └── architecture-3d.svg
├── api/
│   └── index.ts                   # Vercel হ্যান্ডলার ফাংশন (লিগ্যাসি/সাপোর্ট)
├── src/
│   ├── index.ts                   # ইউনিফাইড Vercel Express ও স্ট্যান্ডালোন সার্ভার এন্ট্রি
│   ├── createApp.ts               # Express অ্যাপ ফ্যাক্টরি, মিডলওয়্যার চেইন ও DB গার্ড
│   ├── app.ts                     # এক্সপোর্ট ব্রিজ
│   ├── config/                    # env (Zod), db (Mongo Cache), betterAuth, cors
│   ├── data/                      # ডিফল্ট ক্যাটালগ ও সিড ডাটা
│   ├── middleware/                # auth, rateLimit, validate (NoSQL), corsConfig, errorHandler
│   ├── routes/                    # ১২টি মডুলার Express রাউটার (n8nRoutes.ts সহ)
│   ├── services/                  # n8nService.ts (HMAC সাইন্ড Webhook ডেলিভারি ইঞ্জিন)
│   ├── utils/                     # Firebase ID টোকেন ভেরিফায়ার
│   └── views/                     # Interactive API Explorer HTML
├── functions/                     # Firebase Cloud Functions সাপোর্ট ফোল্ডার
├── vercel.json                    # Vercel কনফিগারেশন
├── render.yaml                    # Render.com ১-ক্লিক কনফিগ
├── railway.json                   # Railway Nixpacks কনফিগ
├── tsconfig.json                  # TypeScript NodeNext ESM কনফিগ
└── package.json
```

---

<a id="local-setup"></a>
## 🖥️ লোকালি চালানো

```powershell
# ১. backend ফোল্ডারে যান
cd backend

# ২. ডিপেন্ডেন্সি ইনস্টল করুন
npm install

# ৩. এনভায়রনমেন্ট ফাইল তৈরি করুন
Copy-Item .env.example .env

# ৪. backend/.env ফাইলে আপনার REAL ভ্যালু বসান (MONGODB_URI, BETTER_AUTH_SECRET ইত্যাদি)
# ৫. ডেভেলপমেন্ট সার্ভার চালু করুন (http://localhost:5000)
npm run dev
```

**প্রোডাকশন বিল্ড ও চালানো:**
```powershell
npm run lint     # tsc --noEmit
npm run build    # dist/ ফোল্ডারে কম্পাইল
npm start        # node dist/index.js
```

---

<a id="deploy"></a>
## ☁️ অনলাইন ডিপ্লয়মেন্ট

### ১. Vercel (Serverless Express — প্রস্তাবিত)
1. Vercel ড্যাশবোর্ডে `zentro-api` প্রোজেক্টের **Root Directory** খালি/রুট (`backend` রিপো) রাখুন।
2. `vercel-build` (`npm run build`) ও `src/index.ts` স্বয়ংক্রিয়ভাবে Vercel-এ বিল্ড ও সার্ভ হবে।
3. **Settings → Environment Variables**-এ নিচের ভ্যালুগুলো সেট করুন (কখনোই `.env.example`-এ আসল সিক্রেট কমিট করবেন না):

| ভেরিয়েবল | উদাহরণ মান |
| :--- | :--- |
| `NODE_ENV` | `production` |
| `MONGODB_URI` | `mongodb+srv://...` |
| `MONGODB_DB_NAME` | `digitalshoptm` |
| `BETTER_AUTH_SECRET` | `৩২+ অক্ষরের র্যান্ডম সিক্রেট` |
| `BETTER_AUTH_URL` | `https://zentro-api.vercel.app` |
| `CORS_ORIGINS` | `https://zentro-hq.web.app,https://zentro-hq.firebaseapp.com` |
| `FIREBASE_PROJECT_ID` | `zentro-hq` |
| `ADMIN_EMAILS` | `adittod296@gmail.com` |
| `GOOGLE_CLIENT_ID` | `...apps.googleusercontent.com` |
| `GOOGLE_CLIENT_SECRET` | `GOCSPX-...` |
| `GEMINI_API_KEY` | `AIza...` |
| `GEMINI_MODEL` | `gemini-2.5-flash` |
| `N8N_WEBHOOK_URL` | `https://your-n8n.app.n8n.cloud/webhook/zentro-events` *(ঐচ্ছিক)* |
| `N8N_WEBHOOK_SECRET` | `n8n-shared-secret-key` *(ঐচ্ছিক — `/api/n8n/inbound` এর জন্য প্রয়োজন)* |

> [!IMPORTANT]
> `CORS_ORIGINS`-এ URL-এর শেষে কখনোই `/` দেবেন না (`https://zentro-hq.web.app` লিখবেন, `https://zentro-hq.web.app/` নয়)।

### ২. Render.com / Railway
- **Build Command:** `npm install && npm run build`
- **Start Command:** `npm start`
- **Health Check Path:** `/api/health`

---

<div align="center">

**Zentro Core API (`@zentro/api`)** — Built with Node.js, Express, TypeScript, MongoDB &amp; Gemini AI  
**Frontend:** `https://zentro-hq.web.app` • **Admin:** `adittod296@gmail.com`

</div>
