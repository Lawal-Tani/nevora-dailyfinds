# Headless Shopify Setup Guide — NEVORA

This storefront is built to run **Headless on Shopify** (using the Shopify Storefront GraphQL API) while keeping the custom NEVORA React + Vercel frontend.

- **Without env vars**: The site runs automatically in curated demo mode so you can present and test it anytime.
- **With env vars**: Products, variants, inventory, Daily Deals discounts, and checkout (Paystack / Card / Bank Transfer) sync live from her Shopify Admin & Shopify Mobile App.

---

## 1. Set Up Her Shopify Admin (5 Minutes)
1. Create a Shopify store at https://www.shopify.com and set store currency to **Nigerian Naira (NGN ₦)**.
2. In **Shopify Admin → Settings → Payments**, add **Paystack** (supports Naira cards, instant bank transfer, and USSD).
3. In **Shopify Admin → Settings → Shipping and delivery**, add Lagos delivery rates (e.g., Lagos Island `₦4,500`, Lekki Axis `₦5,500`, Mainland `₦6,000`, Nationwide `₦9,500`, plus free shipping over `₦100,000`).

## 2. Generate the Storefront API Token
1. In **Shopify Admin → Sales channels**, install Shopify's official free **Headless** channel.
2. Click **Create storefront** → **Manage Storefront API**.
3. Copy the **Public access token** and her store domain (`your-store.myshopify.com`).
   - Required permissions: `unauthenticated_read_product_listings`, `unauthenticated_write_checkouts`, `unauthenticated_read_checkouts` (enabled by default in the Headless channel).

## 3. Connect to Vercel
1. Open the Vercel project: **Settings → Environment Variables**.
2. Add:
   - `VITE_SHOPIFY_STORE_DOMAIN` = `your-store.myshopify.com`
   - `VITE_SHOPIFY_STOREFRONT_ACCESS_TOKEN` = `<public storefront token>`
3. Click **Redeploy** — the site immediately switches from demo products to her live Shopify catalog and Shopify hosted checkout.

---

## 4. How the Client Manages Her Store (From the Shopify Mobile App)
She never has to touch code:
- **Add / Edit Products**: Add photos, title, description, price, and variants in the Shopify app.
- **Categories (`Filter By:` sidebar)**: Set **Product Type** (or a Tag) containing `Home`, `Party`, or `Gift` to place items into **Home Essentials**, **Party Supplies**, or **Curated Gifts**.
- **Run Daily Deals & Discounts**:
  - Simply enter a higher **Compare-at price** on any product (or add the tag `daily-deal` / `limited-offer`).
  - The storefront automatically places it into **Today's Daily Deals**, adds the **`NEVORA DAILY DEAL`** badge, and displays the crossed-out price + `% saved`!
- **Sold Out / Inventory**: Set inventory to `0` in Shopify and the product automatically displays **`SOLD OUT`**.
- **Gift Wrapping Notes**: When a customer enters a handwritten card message in the bag drawer, it is automatically attached to the Shopify order's **Order Note** so she sees it right in her Shopify app before packing.
