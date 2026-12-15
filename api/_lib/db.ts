import { neon } from '@neondatabase/serverless';

export function getDatabaseUrl(): string {
  return (process.env.DATABASE_URL || process.env.POSTGRES_URL || '').trim();
}

export function isDatabaseConfigured(): boolean {
  return Boolean(getDatabaseUrl());
}

export function getSql() {
  const url = getDatabaseUrl();
  if (!url) {
    throw new Error('DATABASE_URL is not configured.');
  }
  return neon(url);
}

let schemaInitialized = false;

export async function ensureSchema(): Promise<void> {
  if (schemaInitialized) return;
  const sql = getSql();

  await sql`
    CREATE TABLE IF NOT EXISTS products (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      subtitle TEXT NOT NULL DEFAULT '',
      category TEXT NOT NULL DEFAULT 'Home Essentials',
      price INTEGER NOT NULL CHECK (price >= 0),
      compare_at_price INTEGER CHECK (compare_at_price IS NULL OR compare_at_price >= 0),
      is_daily_deal BOOLEAN NOT NULL DEFAULT FALSE,
      deal_label TEXT,
      in_stock BOOLEAN NOT NULL DEFAULT TRUE,
      image_url TEXT NOT NULL,
      variants JSONB NOT NULL DEFAULT '["Standard"]'::jsonb,
      description TEXT NOT NULL DEFAULT '',
      details JSONB NOT NULL DEFAULT '[]'::jsonb,
      dimensions TEXT NOT NULL DEFAULT '',
      dispatch_note TEXT NOT NULL DEFAULT 'Same-day Lagos Island delivery available',
      tag TEXT,
      sort_order INTEGER NOT NULL DEFAULT 0,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;

  // Allow custom flexible categories on existing databases created with the initial CHECK constraint
  await sql`
    ALTER TABLE products DROP CONSTRAINT IF EXISTS products_category_check
  `;

  // Social proof & scarcity fields for high-conversion product cards
  await sql`ALTER TABLE products ADD COLUMN IF NOT EXISTS rating NUMERIC(2,1) NOT NULL DEFAULT 4.9`;
  await sql`ALTER TABLE products ADD COLUMN IF NOT EXISTS review_count INTEGER NOT NULL DEFAULT 0`;
  await sql`ALTER TABLE products ADD COLUMN IF NOT EXISTS sold_count INTEGER NOT NULL DEFAULT 0`;
  await sql`ALTER TABLE products ADD COLUMN IF NOT EXISTS stock_count INTEGER`;

  await sql`
    CREATE TABLE IF NOT EXISTS orders (
      id TEXT PRIMARY KEY,
      order_ref TEXT NOT NULL UNIQUE,
      customer_name TEXT NOT NULL,
      customer_email TEXT NOT NULL,
      customer_phone TEXT NOT NULL,
      delivery_zone_id TEXT NOT NULL,
      delivery_zone_label TEXT NOT NULL,
      delivery_address TEXT NOT NULL DEFAULT '',
      items JSONB NOT NULL,
      gift_wrap BOOLEAN NOT NULL DEFAULT FALSE,
      gift_note TEXT NOT NULL DEFAULT '',
      subtotal INTEGER NOT NULL CHECK (subtotal >= 0),
      shipping_fee INTEGER NOT NULL CHECK (shipping_fee >= 0),
      total INTEGER NOT NULL CHECK (total >= 0),
      payment_method TEXT NOT NULL CHECK (payment_method IN ('paystack', 'whatsapp')),
      payment_status TEXT NOT NULL DEFAULT 'pending' CHECK (payment_status IN ('pending', 'paid', 'refunded')),
      fulfillment_status TEXT NOT NULL DEFAULT 'pending' CHECK (fulfillment_status IN ('pending', 'confirmed', 'dispatched', 'delivered', 'cancelled')),
      paystack_reference TEXT,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;

  await sql`ALTER TABLE orders ADD COLUMN IF NOT EXISTS paystack_reference TEXT`;

  await sql`
    CREATE TABLE IF NOT EXISTS product_reviews (
      id TEXT PRIMARY KEY,
      product_id TEXT NOT NULL,
      reviewer_name TEXT NOT NULL,
      reviewer_location TEXT NOT NULL DEFAULT 'Lagos',
      rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
      comment TEXT NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS bespoke_inquiries (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      contact TEXT NOT NULL,
      occasion TEXT NOT NULL,
      quantity TEXT NOT NULL,
      notes TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'contacted', 'booked', 'archived')),
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS newsletter_subscribers (
      email TEXT PRIMARY KEY,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS email_campaigns (
      id TEXT PRIMARY KEY,
      subject TEXT NOT NULL,
      preview_text TEXT NOT NULL DEFAULT '',
      heading TEXT NOT NULL,
      body TEXT NOT NULL,
      cta_label TEXT NOT NULL DEFAULT 'Explore the Edit',
      cta_url TEXT NOT NULL DEFAULT 'https://nevora-dailyfinds.vercel.app',
      from_address TEXT NOT NULL DEFAULT 'NEVORA Lagos <info@nevoradailyfinds.com>',
      audience TEXT NOT NULL DEFAULT 'all',
      recipient_count INTEGER NOT NULL DEFAULT 0,
      include_daily_deals BOOLEAN NOT NULL DEFAULT FALSE,
      delivery_mode TEXT NOT NULL DEFAULT 'resend',
      status TEXT NOT NULL DEFAULT 'sent',
      sent_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;

  await sql`
    ALTER TABLE email_campaigns ADD COLUMN IF NOT EXISTS from_address TEXT NOT NULL DEFAULT 'NEVORA Lagos <info@nevoradailyfinds.com>'
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS store_settings (
      id TEXT PRIMARY KEY DEFAULT 'default',
      announcement_text TEXT NOT NULL DEFAULT 'Daily Deals Live — Up to 20% Off Selected Finds',
      whatsapp_number TEXT NOT NULL DEFAULT '',
      email_domain TEXT NOT NULL DEFAULT 'nevoradailyfinds.com',
      free_delivery_threshold INTEGER NOT NULL DEFAULT 100000,
      island_fee INTEGER NOT NULL DEFAULT 4500,
      lekki_fee INTEGER NOT NULL DEFAULT 5500,
      mainland_fee INTEGER NOT NULL DEFAULT 6000,
      nationwide_fee INTEGER NOT NULL DEFAULT 9500,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;

  await sql`
    ALTER TABLE store_settings ADD COLUMN IF NOT EXISTS email_domain TEXT NOT NULL DEFAULT 'nevoradailyfinds.com'
  `;

  await sql`
    INSERT INTO store_settings (id) VALUES ('default') ON CONFLICT (id) DO NOTHING
  `;

  schemaInitialized = true;
}
