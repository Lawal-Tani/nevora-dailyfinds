# Supabase Backend & `/admin` Setup Guide — NEVORA

This storefront comes with a complete **Supabase Postgres + Storage + Auth** backend and a mobile-friendly **`/admin`** studio dashboard built right into the app — **₦0/month** on Supabase's Free Tier.

- **Without env vars**: `/admin` runs in **Interactive Demo Mode** (saved in browser localStorage) so you can demonstrate adding products, uploading photos, toggling Daily Deals, and managing orders live to the client today.
- **With env vars**: Every product, photo upload, order, bespoke inquiry, newsletter signup, and delivery setting syncs live in Supabase across all devices, secured by Row-Level Security (RLS).

---

## 1. Create the Supabase Project (2 Minutes)
1. Go to https://supabase.com and click **New Project** (e.g. `nevora-store`).
2. Once provisioned, open **SQL Editor → New Query**.
3. Paste the entire contents of `supabase/schema.sql` and click **Run**.
   - Creates tables: `products`, `orders`, `bespoke_inquiries`, `newsletter_subscribers`, `store_settings`, `admin_users`.
   - Creates the public **`product-images`** storage bucket for phone/desktop photo uploads.
   - Enables Row-Level Security so shoppers can browse & place orders, while only allowlisted admins can edit products or read customer orders.
4. *(Optional)* Run `supabase/seed.sql` in SQL Editor to populate the starter catalog.

## 2. Create Her Admin Login (1 Minute)
1. In **Supabase Dashboard → Authentication → Users**, click **Add user → Create new user** with her email & password (check **Auto Confirm User**).
2. Grant that email admin permissions in **SQL Editor**:
   ```sql
   insert into public.admin_users (email) values ('founder@nevora.ng');
   ```

## 3. Connect to Vercel (1 Minute)
1. In **Supabase Dashboard → Project Settings → API**, copy:
   - **Project URL** (`https://xxxx.supabase.co`)
   - **anon public key**
2. In **Vercel → Project Settings → Environment Variables**, add:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
3. Click **Redeploy**.

---

## 4. Using `/admin` on Her Phone
Open **`https://nevora-dailyfinds.vercel.app/admin`** (or tap **Studio Admin** in the footer):
- **Products & Daily Deals**: Upload photos straight from her camera roll, set Naira prices & Compare-at prices, and toggle **Daily Deal** or **Sold Out** in one tap.
- **Orders**: View every customer order, see handwritten gift-wrapping notes, update Payment & Dispatch status, and message the customer on WhatsApp in one tap.
- **Bespoke Inquiries**: Review wedding/corporate gifting leads.
- **Store Settings**: Edit the top announcement banner, WhatsApp number, free Lagos Island delivery threshold, and courier fees anytime.
