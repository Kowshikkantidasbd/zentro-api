# Digital Shop T.M — PHP 8.2+ Backend Service

Portable PHP REST API mirroring the active Node.js `/apps/api` endpoints for **MongoDB**, **Better Auth** compatible HMAC HTTP-only sessions, **Payment Verification** (COD, bKash, Nagad, Rocket, Visa/Mastercard Card), and **Fast Gemini AI Concierge**.

> **Note:** The AI Studio preview container executes on Node.js (`tsx server.ts`). Deploy this `/apps/api/php` directory on any PHP 8.2+ server (Apache, Nginx + PHP-FPM, FrankenPHP, or Laravel Forge) by pointing your frontend's `VITE_API_BASE_URL` to this server.

## Quick Start (PHP 8.2+)

```bash
cd apps/api/php
composer install
export MONGODB_URI="mongodb+srv://..."
export MONGODB_DB_NAME="digital_shop_tm"
export BETTER_AUTH_SECRET="your-32-char-secret"
export GEMINI_API_KEY="your-gemini-key"
php -S 0.0.0.0:8080 -t public
```

## Endpoints
- `GET /api/health`
- `GET /api/auth/get-session`
- `POST /api/auth/sign-up/email`
- `POST /api/auth/sign-in/email`
- `POST /api/auth/sign-in/google`
- `POST /api/auth/sign-out`
- `GET /api/payments/methods`
- `POST /api/payments/initiate`
- `POST /api/payments/verify`
- `POST /api/gemini/product-chat`
