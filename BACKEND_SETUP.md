# Vercel + Neon Postgres + Vercel Blob Setup Guide — NEVORA

Everything for NEVORA — frontend, serverless APIs (`/api/*`), Postgres database, product photo storage, and `/admin` Studio Dashboard — runs inside **one Vercel project** at **₦0/month** on the Free Tier.

- **Tables auto-create automatically** on the first request (`api/_lib/db.ts`) — zero manual SQL needed.
- **Without storage attached yet**: The storefront and `/admin` run smoothly in Interactive Demo Mode so you can test or pitch immediately.

---

## 3-Minute Live Activation (All Inside Vercel Dashboard)

Open your Vercel project: https://vercel.com/tanilawal/nevora-dailyfinds

### 1. Attach Neon Serverless Postgres
1. Click the **Storage** tab → **Create Database** → choose **Neon (Serverless Postgres)**.
2. Connect it to the `nevora-dailyfinds` project.
   - Vercel automatically adds `DATABASE_URL` to your environment variables.

### 2. Attach Vercel Blob (For Phone/Desktop Photo Uploads)
1. Still in the **Storage** tab → **Create Database** → choose **Blob**.
2. Connect it to `nevora-dailyfinds`.
   - Vercel automatically adds `BLOB_READ_WRITE_TOKEN`.

### 3. Set Her Studio Admin Passcode
1. Go to **Settings → Environment Variables**.
2. Add:
   - `ADMIN_PASSWORD` = *(her chosen password for `/admin`, e.g. `NevoraStudio2026!`)*
3. Go to **Deployments → Redeploy** (latest commit).

---

## First Login at `/admin`
1. Open **`https://nevora-dailyfinds.vercel.app/admin`** on desktop or phone.
2. Enter her `ADMIN_PASSWORD` (stored securely in an `HttpOnly` signed session cookie for 7 days).
3. Click **`Load 8 Starter Pieces`** to populate Neon Postgres with the starter catalog in one tap — or click **`+ Add New Product`** to upload her own products straight from her camera roll into Vercel Blob!

---

## Optional: Enable Live Email Pushes (Resend — Free 3,000 emails/month)
1. Create a free account at https://resend.com and generate an API key (`re_...`).
2. In **Vercel → Project Settings → Environment Variables**, add:
   - `RESEND_API_KEY` = `re_xxxxxxxx`
   - `EMAIL_FROM` = `NEVORA Lagos <hello@nevoradailyfinds.com>` *(once `nevoradailyfinds.com` is verified in Resend; defaults to `onboarding@resend.dev` for testing)*
3. Redeploy — the **Email Pushes** tab inside `/admin` immediately switches to live inbox delivery!
