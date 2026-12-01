<div align="center">

# 🔌 Zentro API — Standalone Backend

[![Node.js](https://img.shields.io/badge/Node.js-v24-green?style=for-the-badge)](https://nodejs.org/)
[![Express](https://img.shields.io/badge/Express-4.x-lightgrey?style=for-the-badge)](https://expressjs.com/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.x-blue?style=for-the-badge)](https://www.typescriptlang.org/)
[![Better Auth](https://img.shields.io/badge/Auth-Better%20Auth-purple?style=for-the-badge)](https://better-auth.com/)
[![MongoDB](https://img.shields.io/badge/DB-MongoDB-green?style=for-the-badge)](https://mongodb.com/)

</div>

> **Zentro API** একটি সম্পূর্ণ স্বয়ংসম্পূর্ণ (Standalone), প্রোডাকশন-রেডি Node.js + Express + TypeScript ব্যাকএন্ড সার্ভার।
> এই ফোল্ডারটি ১০০% আলাদা—এখানে কোনো বাইরের ফাইলের ওপর নির্ভরতা নেই। কপি করে নিজের কম্পিউটার, VPS, Render, Railway, Vercel বা ডকার-এ সরাসরি লাইভ চালান।

---

## 📂 ফোল্ডার স্ট্রাকচার (১০০% পোর্টেবল)

```text
backend/
├── render.yaml                   # Render.com ১-ক্লিক ডিপ্লয়মেন্ট
├── vercel.json                   # Vercel সার্ভারলেস কনফিগ
├── Dockerfile                    # ডকার কন্টেইনার বিল্ড
├── package.json                  # স্বতন্ত্র ডিপেন্ডেন্সি ও স্ক্রিপ্ট
├── tsconfig.json                 # TypeScript কনফিগারেশন
├── .env.example                  # এনভায়রনমেন্ট ভেরিয়েবল টেমপ্লেট
├── api/
│   └── index.ts                  # Vercel সার্ভারলেস হ্যান্ডলার
├── src/
│   ├── index.ts                  # স্ট্যান্ডালোন সার্ভার এন্ট্রি (পোর্ট: 5000)
│   ├── createApp.ts              # শেয়ার্ড Express অ্যাপ ফ্যাক্টরি
│   ├── config/
│   │   ├── betterAuth.ts         # Better Auth ইঞ্জিন (Email/Pass, Google OAuth, Bearer)
│   │   └── database.ts           # MongoDB / JSON ডাটা স্টোর
│   ├── data/
│   │   ├── catalog.ts            # প্রোডাক্ট ক্যাটালগ
│   │   └── defaultData.ts        # ডিফল্ট প্রোডাক্ট, ক্যাটাগরি, কুপন
│   ├── middleware/
│   │   ├── auth.ts               # Auth সেশন, Bearer ও Admin ভেরিফিকেশন
│   │   └── rateLimiter.ts        # স্লাইডিং উইন্ডো রেট লিমিটার
│   ├── routes/
│   │   ├── authRoutes.ts         # /api/auth/*
│   │   ├── productRoutes.ts      # /api/products & /api/categories
│   │   ├── orderRoutes.ts        # /api/orders, track & invoice
│   │   ├── couponRoutes.ts       # /api/coupons & validate
│   │   ├── configRoutes.ts       # /api/site-config
│   │   ├── storeDataRoutes.ts    # /api/shops, reviews, questions
│   │   ├── userRoutes.ts         # /api/admin/verify & /api/users
│   │   ├── aiRoutes.ts           # /api/gemini/product-chat
│   │   └── healthRoutes.ts       # /api/health, /api/time, /api/overview
│   └── views/
│       └── explorerPage.ts       # Interactive Live API Explorer UI
└── stubs/                        # Node.js শিম ফাইলসমূহ
```

---

## 🖥️ লোকালি চালানো

```bash
# ১. ব্যাকএন্ড ফোল্ডারে যান
cd backend

# ২. প্যাকেজ ইনস্টল করুন
npm install

# ৩. এনভায়রনমেন্ট ফাইল তৈরি করুন
cp .env.example .env

# ৪. .env ফাইলটি এডিট করে আপনার REAL ভ্যালু যোগ করুন
#    (MONGODB_URI, BETTER_AUTH_SECRET, BETTER_AUTH_URL, CORS_ORIGINS ইত্যাদি)

# ৫. ডেভেলপমেন্ট সার্ভার চালু করুন
npm run dev

# ৬. ব্রাউজারে ওপেন করুন:
#    http://localhost:5000/       → API Explorer
#    http://localhost:5000/api     → একই এক্সপ্লোরার
#    http://localhost:5000/api/overview → লাইভ জেএসও ওভারভিউ
```

**প্রোডাকশন বিল্ড ও রান:**
```bash
npm run build
npm start
```

---

## ☁️ অনলাইনে আলাদাভাবে লাইভ করা

### ১. Render.com (সহজ ও ফ্রি)
- রেন্ডার-এ নতুন **Web Service** খুলুন
- **Root Directory:** `backend`
- **Build Command:** `npm install && npm run build`
- **Start Command:** `npm start`
- **Health Check Path:** `/api/health`

**এনভায়রনমেন্ট ভেরিয়েবল (Render Dashboard → Environment Variables):**

| ভেরিয়েবল | উদাহরণ মান |
|-----------|------------|
| `NODE_ENV` | `production` |
| `MONGODB_URI` | `mongodb+srv://...` |
| `BETTER_AUTH_SECRET` | `৩২+ অক্ষরের র্যান্ডম স্ট্রিং` |
| `BETTER_AUTH_URL` | `https://zenro-api.onrender.com` |
| `CORS_ORIGINS` | `https://zenro-frontend.web.app,https://zenro-frontend.firebaseapp.com` |
| `GEMINI_API_KEY` | `আপনার-জিমিনি-কী` |
| `FIREBASE_PROJECT_ID` | `আপনার-ফায়ারবেস-প্রোজেক্ট-আইডি` |
| `ADMIN_EMAILS` | `adittod296@gmail.com` |

### ২. Vercel
- ভার্সেল-ে নতুন প্রজেক্ট খুলে Root Directory হিসেবে `backend` দিন
- `vercel-build` ও `vercel.json` স্বয়ংক্রিয়ভাবে Express API বিল্ড ও ডিপ্লয় করবে

### ৩. Railway / Docker / VPS
```bash
cd backend
docker build -t zentro-api .
docker run -p 5000:5000 \
  -e NODE_ENV=production \
  -e MONGODB_URI="mongodb+srv://..." \
  -e BETTER_AUTH_SECRET="..." \
  -e BETTER_AUTH_URL="https://zenro-api.onrender.com" \
  -e CORS_ORIGINS="https://zenro-frontend.web.app" \
  -e ADMIN_EMAILS="adittod296@gmail.com" \
  zentro-api
```

---

## 🌐 ফ্রন্টএন্ডের সাথে কানেক্ট করা

ব্যাকএন্ড লাইভ হলে আপনি যে URL পাবেন (উদাহরণ: `https://zenro-api.onrender.com`), फ्रंटএন্ডের `.env`-এ সেটি বসান:

```env
# frontend/.env
VITE_API_BASE_URL=https://zenro-api.onrender.com
```

তারপর ফ্রন্টএন্ড বিল্ড ও ডিপ্লয় করুন:
```bash
cd ../frontend
npm run build
npm run deploy:firebase
```

---

## 📋 সম্পূর্ণ REST API তালিকা

| Method | Endpoint | কাজ |
|--------|----------|-----|
| `GET` | `/api` | Interactive Live API Explorer ড্যাশবোর্ড |
| `GET` | `/api/overview` | সম্পূর্ণ স্টোর ওভারভিউ জেএসও |
| `GET` | `/api/products` | সব প্রোডাক্ট (`?category=`, `?search=`, `?sort=`) |
| `GET` | `/api/products/:id` | নির্দিষ্ট পণ্যের ডাটা |
| `GET` | `/api/categories` | সব ক্যাটাগরি |
| `GET` | `/api/coupons/public` | অ্যাক্টিভ প্রোমো কোড |
| `POST` | `/api/coupons/validate` | কুপন ডিসকাউন্ট যাচাই |
| `GET` | `/api/site-config` | স্টোর কনফিগ, ব্যানার, স্লাইডার |
| `GET` | `/api/shops` | লাইভ মার্চেন্ট শপ |
| `GET` | `/api/reviews` | কাস্টমার রিভিউ |
| `GET` | `/api/questions` | প্রোডাক্ট প্রশ্ন-উত্তর |
| `GET / POST` | `/api/orders` | অর্ডার লিস্ট ও প্লেসমেন্ট |
| `GET` | `/api/orders/track/:query` | পার্সেল ট্র্যাকিং |
| `GET` | `/api/orders/invoice/:orderId` | প্রিন্টেবল ইনভয়েস |
| `POST` | `/api/auth/sign-in/email` | ইমেইল ও পাসওয়ার্ড সাইন-ইন |
| `POST` | `/api/admin/verify` | অ্যাড민 রোল ভেরিফিকেশন |
| `POST` | `/api/gemini/product-chat` | AI প্রোডাক্ট স্পেশালিস্ট চ্যাট |
| `GET` | `/api/health` | সার্ভার হেলথ ও অথ স্ট্যাটাস |
| `GET` | `/api/time` | UTC ও বাংলাদেশ সময় |

---

<div align="center">

**Zentro API** — Proudly built for Digital Shop T.M  
**Admin Contact:** adittod296@gmail.com

</div>
