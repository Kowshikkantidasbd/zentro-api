# Digital Shop T.M — Standalone Portable Backend API

একটি সম্পূর্ণ স্বয়ংসম্পূর্ণ (Standalone), প্রোডাকশন-রেডি Node.js + Express + TypeScript ব্যাকএন্ড সার্ভার।
এই `Backend/` ফোল্ডারটি সম্পূর্ণ আলাদা—এতে কোনো বাইরের ফাইলের উপর নির্ভরতা নেই। আপনি এই ফোল্ডারটি কপি করে নিজের কম্পিউটার, VPS, Render, Railway, Vercel বা Docker-এ নিয়ে সরাসরি লাইভ চালাতে পারবেন এবং যেকোনো জায়গা থেকে `/api` বা `/api/overview` ওপেন করে সব লাইভ ডাটা দেখতে ও লিংক করতে পারবেন।

---

## Live API Dashboard (যেভাবে সরাসরি ডাটা দেখবেন)

সার্ভার চালু থাকলে ব্রাউজার বা অন্য অ্যাপ থেকে নিচের URL ওপেন করুন:

- **লাইভ এপিআই এক্সপ্লোরার ও ডাটা ভিউয়ার**: `/api` অথবা `/api-explorer` (এবং Standalone সার্ভারে `/`)
- **এক ক্লিকে সম্পূর্ণ লাইভ স্টোর ওভারভিউ JSON**: `/api/overview`

এক্সপ্লোরার পেজে ঢুকলেই আপনার লাইভ Base URL অটো-ডিটেক্ট হবে এবং এক ক্লিকে সব প্রোডাক্ট, ক্যাটাগরি, কুপন, সাইট কনফিগ, শপ, রিভিউ, প্রশ্নোত্তর এবং অর্ডার ডাটা পরীক্ষা ও কপি করতে পারবেন।

---

## ফোল্ডার স্ট্রাকচার (100% Portable Structure)

```text
Backend/
├── render.yaml                   # Render.com ১-ক্লিক ডিপ্লয়মেন্ট কনফিগ
├── vercel.json                   # Vercel সার্ভারলেস ডিপ্লয়মেন্ট কনফিগ
├── Dockerfile                    # ডকার কন্টেইনার বিল্ড ফাইল
├── package.json                  # স্বতন্ত্র ডিপেন্ডেন্সি ও স্ক্রিপ্ট (dev, build, start, lint)
├── tsconfig.json                 # TypeScript কম্পাইলার কনফিগ
├── .env.example                  # এনভায়রনমেন্ট ভেরিয়েবল টেমপ্লেট
└── src/
    ├── createApp.ts              # শেয়ার্ড Express অ্যাপ ও রাউটার ফ্যাক্টরি
    ├── index.ts                  # Standalone সার্ভার এন্ট্রি পয়েন্ট (Default Port: 5000)
    ├── config/
    │   ├── betterAuth.ts         # Better Auth ইঞ্জিন (Email/Password, Google OAuth, Bearer)
    │   └── database.ts           # পারসিস্টেন্ট MongoDB / JSON ফাইল ডাটা স্টোর
    ├── data/
    │   ├── catalog.ts            # সম্পূর্ণ স্বয়ংসম্পূর্ণ প্রোডাক্ট ক্যাটালগ
    │   └── defaultData.ts        # ডিফল্ট প্রোডাক্ট, ক্যাটাগরি, কুপন ও সাইট কনফিগ
    ├── middleware/
    │   ├── auth.ts               # Better Auth সেশন, Bearer ও Admin ভেরিফিকেশন
    │   └── rateLimiter.ts        # স্লাইডিং উইন্ডো API রেট লিমিটার
    ├── routes/
    │   ├── authRoutes.ts         # /api/auth/* (Better Auth, Profile, Addresses, Recovery)
    │   ├── productRoutes.ts      # /api/products & /api/categories
    │   ├── orderRoutes.ts        # /api/orders, track & invoice
    │   ├── couponRoutes.ts       # /api/coupons & /api/coupons/validate
    │   ├── configRoutes.ts       # /api/site-config (ব্যানার, স্লাইডার ও স্টোর কনফিগ)
    │   ├── storeDataRoutes.ts    # /api/shops, /api/reviews, /api/questions, /api/chats
    │   ├── userRoutes.ts         # /api/admin/verify & /api/users
    │   ├── aiRoutes.ts           # /api/gemini/product-chat
    │   └── healthRoutes.ts       # /api/health, /api/time & /api/overview
    └── views/
        └── explorerPage.ts       # Interactive Live API Explorer ও Request Tester UI
```

---

## লোকাল কম্পিউটারে যেভাবে চালাবেন (Run Standalone Locally)

1. `Backend` ফোল্ডারে প্রবেশ করুন:
   ```bash
   cd Backend
   ```
2. প্যাকেজ ইনস্টল করুন:
   ```bash
   npm install
   ```
3. এনভায়রনমেন্ট ফাইল তৈরি করুন (ঐচ্ছিক):
   ```bash
   cp .env.example .env
   ```
4. সার্ভার চালু করুন:
   ```bash
   npm run dev
   ```
5. ব্রাউজারে ওপেন করুন:
   - API Explorer: `http://localhost:5000/` অথবা `http://localhost:5000/api`
   - Live JSON Overview: `http://localhost:5000/api/overview`

প্রোডাকশন বিল্ড ও রান:
```bash
npm run build
npm start
```

---

## অনলাইনে আলাদাভাবে লাইভ করার উপায় (Separate Backend Hosting)

### ১. Render.com (সবচেয়ে সহজ ও ফ্রি)
- `Backend/render.yaml` ইতোমধ্যে প্রস্তুত আছে।
- Render-এ নতুন **Web Service** খুলে **Root Directory** হিসেবে `Backend` দিন।
- **Build Command:** `npm install && npm run build`
- **Start Command:** `npm start`
- **Health Check Path:** `/api/health`
- **Environment Variables:**
  - `NODE_ENV=production`
  - `FIREBASE_PROJECT_ID=galvanized-correlate-m5gvv`
  - `ALLOWED_ORIGINS=https://galvanized-correlate-m5gvv.web.app,https://galvanized-correlate-m5gvv.firebaseapp.com,http://localhost:3000,http://localhost:5173`
  - `BETTER_AUTH_SECRET=<32+ অক্ষরের র‍্যান্ডম সিক্রেট>`
  - `BETTER_AUTH_URL=https://your-live-backend.onrender.com`
  - `ADMIN_EMAILS=kowshikkantidas@gmail.com`
  - *(ঐচ্ছিক: `GEMINI_API_KEY`, `MONGODB_URI`)*

### ২. Railway.app / Google Cloud Run / VPS / Docker
- `Backend/railway.json` ও `Backend/Dockerfile` প্রস্তুত আছে।
- Railway-তে Root Directory হিসেবে `Backend` দিন অথবা Docker দিয়ে চালান:
```bash
cd Backend
docker build -t digital-shop-backend .
docker run -p 5000:5000 -e PORT=5000 -e FIREBASE_PROJECT_ID=galvanized-correlate-m5gvv -e ALLOWED_ORIGINS=https://galvanized-correlate-m5gvv.web.app digital-shop-backend
```

### ৩. Vercel
- Vercel-এ নতুন প্রজেক্ট খুলে Root Directory হিসেবে `Backend` দিন — `vercel-build` ও `vercel.json` স্বয়ংক্রিয়ভাবে Express API বিল্ড ও ডিপ্লয় করে দেবে।

---

## আলাদা হোস্ট করা ফ্রন্টএন্ড (Firebase Hosting) এর সাথে কানেক্ট করা

ব্যাকএন্ড লাইভ হওয়ার পর যে URL পাবেন (যেমন `https://your-live-backend.onrender.com`), প্রজেক্টের মূল `.env` ফাইলে সেটি বসিয়ে ফ্রন্টএন্ড বিল্ড ও Firebase Hosting-এ ডিপ্লয় করুন:

```env
VITE_API_BASE_URL=https://your-live-backend.onrender.com
```

তারপর রুট ফোল্ডার থেকে রান করুন:
```bash
npm run deploy:firebase
```

অথবা লোকালি ফ্রন্টএন্ড ও ব্যাকএন্ড আলাদা টার্মিনালে চালাতে চাইলে:
- **টার্মিনাল ১ (Backend — Port 5000):** `npm run dev:api`
- **টার্মিনাল ২ (Frontend — Port 5173):** `VITE_DEV_API_TARGET=http://localhost:5000 npm run dev:web`
```javascript
const API_BASE = "https://your-live-backend.onrender.com";

// স্টোরের সব লাইভ প্রোডাক্ট, কনফিগ ও শপ ডাটা একসাথে দেখা:
const overview = await fetch(`${API_BASE}/api/overview`).then(r => r.json());
const products = await fetch(`${API_BASE}/api/products`).then(r => r.json());
const config   = await fetch(`${API_BASE}/api/site-config`).then(r => r.json());
```

---

## সম্পূর্ণ REST API এন্ডপয়েন্ট তালিকা

| Method | Endpoint | কাজ |
|---|---|---|
| `GET` | `/api` বা `/api-explorer` | ভিজ্যুয়াল Interactive Live API Explorer ড্যাশবোর্ড |
| `GET` | `/api/overview` | একত্রে স্টোর সামারি, সোর্স ও স্যাম্পল ডাটা |
| `GET` | `/api/products` | সব প্রোডাক্ট (`?category=`, `?brand=`, `?search=`, `?sort=`, `?limit=`) |
| `GET` | `/api/products/:id` | নির্দিষ্ট পণ্যের সম্পূর্ণ ডাটা |
| `POST / PUT / DELETE` | `/api/products` | প্রোডাক্ট তৈরি, আপডেট ও ডিলিট (Admin Auth প্রয়োজন) |
| `GET` | `/api/categories` | সব ডিপার্টমেন্ট ও প্রোডাক্ট সংখ্যা |
| `GET` | `/api/coupons/public` | অ্যাক্টিভ পাবলিক প্রোমো কোডসমূহ |
| `POST` | `/api/coupons/validate` | সাবটোটাল অনুযায়ী কুপন ডিসকাউন্ট যাচাই |
| `GET` | `/api/site-config` | ডেলিভারি চার্জ, নোটিশ ও স্টোর কনফিগ |
| `GET` | `/api/shops` | স্টোরের সব লাইভ মার্চেন্ট শপ |
| `GET` | `/api/reviews` | লাইভ কাস্টমার রিভিউ (`?productId=`) |
| `GET` | `/api/questions` | প্রোডাক্ট প্রশ্ন ও উত্তর (`?productId=`) |
| `GET / POST` | `/api/orders` | অর্ডার লিস্ট, ক্যালকুলেশন ও প্লেসমেন্ট |
| `GET` | `/api/orders/track/:query` | অর্ডার আইডি বা ফোন নম্বর দিয়ে পার্সেল ট্র্যাকিং |
| `GET` | `/api/orders/invoice/:orderId` | JSON অথবা `?format=html` প্রিন্টেবল ইনভয়েস |
| `POST` | `/api/auth/sign-in/email` | Better Auth ইমেইল ও পাসওয়ার্ড সাইন-ইন |
| `POST` | `/api/admin/verify` | Better Auth Admin রোল যাচাই |
| `POST` | `/api/gemini/product-chat` | AI প্রোডাক্ট স্পেশালিস্ট চ্যাট |
| `GET` | `/api/health` | সার্ভার হেলথ ও Better Auth স্ট্যাটাস |
| `GET` | `/api/time` | সিঙ্ক করা UTC ও Asia/Dhaka সার্ভার সময় |

---
## Standalone run (alada zip)
```
cp .env.example .env     # MONGODB_URI, BETTER_AUTH_SECRET, GEMINI_API_KEY ityadi dao
npm install
npm run dev              # http://localhost:5000
```
Frontend alada zip (`elora-frontend`) theke chalate hobe; shetar `/api` request backend-e (port 5000) proxy hoy.
