# COD Platform — Complete Setup & Deployment Guide

## Project Structure

```
cod-platform/
├── backend/               ← Node.js + Express API
│   ├── src/
│   │   ├── index.js       ← Entry point
│   │   ├── models/        ← MongoDB schemas
│   │   ├── routes/        ← API routes
│   │   ├── middleware/    ← Webhook auth
│   │   └── services/      ← WhatsApp service
│   └── .env.example
└── frontend/              ← Next.js dashboard
    ├── src/
    │   ├── app/           ← Pages
    │   ├── components/    ← UI components
    │   └── lib/api.ts     ← API client
    └── .env.local.example
```

---

## STEP 1 — Set Up Your Secret Keys

### Backend (.env file)

Create `backend/.env` by copying `backend/.env.example`:

```
cp backend/.env.example backend/.env
```

Then open `backend/.env` and fill in these values:

```env
PORT=4000
NODE_ENV=production

# MongoDB (from MongoDB Atlas)
MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/cod_orders

# ⚠️  PASTE YOUR WEBHOOK SECRET HERE — and ONLY here
# This is the secret COD Network uses to sign webhook requests.
# Do NOT put this in code. Do NOT commit .env to Git.
WEBHOOK_SECRET=PASTE_YOUR_SECRET_HERE

# WhatsApp provider: MOCK | TWILIO | WATI
WHATSAPP_PROVIDER=MOCK

# Twilio (if using Twilio)
TWILIO_ACCOUNT_SID=ACxxxxxxxx
TWILIO_AUTH_TOKEN=your_token
TWILIO_WHATSAPP_FROM=whatsapp:+14155238886

# WATI (if using WATI)
WATI_API_URL=https://live-server.wati.io
WATI_API_TOKEN=your_wati_token

# Your frontend URL (for CORS)
FRONTEND_URL=https://your-dashboard.vercel.app

RATE_LIMIT_MAX=30
```

### Frontend (.env.local file)

```
cp frontend/.env.local.example frontend/.env.local
```

Edit `frontend/.env.local`:
```env
NEXT_PUBLIC_API_URL=http://localhost:4000
```
(Change to your deployed backend URL after deployment)

---

## STEP 2 — Local Development

### Start the backend

```bash
cd backend
npm install
npm run dev
# Server starts on http://localhost:4000
```

### Start the frontend

```bash
cd frontend
npm install
npm run dev
# Dashboard opens at http://localhost:3000
```

### Test the webhook locally

```bash
# Compute HMAC signature (replace YOUR_SECRET)
SECRET="YOUR_SECRET_HERE"
BODY='{"order_id":"TEST-001","full_name":"Ahmed Al-Ghamdi","phone_number":"+966501234567","product_name":"Nike Shoes","city":"Riyadh","status":"confirmed","message_sent":false}'
SIG=$(echo -n "$BODY" | openssl dgst -sha256 -hmac "$SECRET" -hex | awk '{print $2}')

# Send test webhook
curl -X POST http://localhost:4000/webhook/orders \
  -H "Content-Type: application/json" \
  -H "x-webhook-signature: $SIG" \
  -d "$BODY"
```

---

## STEP 3 — MongoDB Atlas Setup

1. Go to https://cloud.mongodb.com → Create free cluster
2. Create a database user (username + password)
3. Whitelist IP: 0.0.0.0/0 (all IPs, for Railway/Render)
4. Click Connect → Drivers → copy connection string
5. Replace `<password>` in the string with your password
6. Paste into `MONGODB_URI` in your `.env`

---

## STEP 4 — Deploy Backend to Railway

1. Go to https://railway.app → New Project → Deploy from GitHub
2. Select the `backend/` folder (or push as separate repo)
3. Set environment variables in Railway dashboard:
   - Go to your service → Variables tab
   - Add ALL variables from `backend/.env.example`
   - **WEBHOOK_SECRET**: paste your secret here in Railway UI
   - Never put it in code or commit it to Git
4. Railway auto-detects Node.js and runs `npm start`
5. Copy the Railway public URL (e.g. `https://cod-backend.up.railway.app`)

---

## STEP 5 — Deploy Frontend to Vercel

1. Go to https://vercel.com → New Project → Import from GitHub
2. Select the `frontend/` folder
3. Set environment variables in Vercel:
   - `NEXT_PUBLIC_API_URL` = your Railway backend URL
4. Click Deploy
5. Copy your Vercel URL

---

## STEP 6 — Configure COD Network Webhook

In your COD Network dashboard:
- Webhook URL: `https://your-backend.railway.app/webhook/orders`
- Events: Order status changed → Confirmed
- Secret key: same value as your `WEBHOOK_SECRET`

COD Network will sign each request. Our backend validates the signature
and rejects anything that doesn't match.

---

## STEP 7 — Switch WhatsApp Provider

### Using WATI (recommended)

1. Sign up at https://wati.io
2. Get your API token from WATI dashboard
3. Set in `.env` or Railway:
   ```
   WHATSAPP_PROVIDER=WATI
   WATI_API_URL=https://live-server.wati.io
   WATI_API_TOKEN=your_token
   ```

### Using Twilio

1. Sign up at https://twilio.com
2. Enable WhatsApp Sandbox or Business API
3. Set in `.env` or Railway:
   ```
   WHATSAPP_PROVIDER=TWILIO
   TWILIO_ACCOUNT_SID=ACxxxx
   TWILIO_AUTH_TOKEN=xxxx
   TWILIO_WHATSAPP_FROM=whatsapp:+14155238886
   ```

---

## API Reference

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | /webhook/orders | Receive COD webhook |
| GET | /api/orders | List orders (with filters) |
| GET | /api/orders/stats | Dashboard stats |
| POST | /api/orders/send-whatsapp | Send messages to selected orders |
| PATCH | /api/orders/:id/status | Update order status |
| GET | /api/logs | Activity logs |
| GET | /api/settings | Get auto-send setting |
| POST | /api/settings | Update auto-send setting |
| GET | /health | Health check |

---

## Security Summary

| What | Where | How |
|------|-------|-----|
| WEBHOOK_SECRET | `.env` / Railway Variables | HMAC-SHA256 validation on every webhook |
| WHATSAPP_API_KEY | `.env` / Railway Variables | Used only server-side, never exposed to frontend |
| MongoDB credentials | Inside MONGODB_URI | Never logged or returned in responses |
| Rate limiting | Express middleware | 200 req/min global, 30 WhatsApp/min |
| CORS | Express middleware | Only your frontend URL allowed |

**NEVER commit `.env` or `.env.local` to Git.**
They are in `.gitignore` — keep them there.
