-- ============================================================================
-- NEVORA E-Commerce — Supabase Postgres Schema, Storage Bucket & RLS Policies
-- Paste and run this once in: Supabase Dashboard -> SQL Editor -> New Query
-- ============================================================================

create extension if not exists "pgcrypto";

-- ----------------------------------------------------------------------------
-- 1. Admin Allowlist (Controls who can edit products, view orders & settings)
-- ----------------------------------------------------------------------------
create table if not exists public.admin_users (
  email text primary key,
  created_at timestamptz not null default now()
);

alter table public.admin_users enable row level security;

create or replace function public.is_nevora_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.admin_users
    where lower(email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  );
$$;

drop policy if exists "Admins can view allowlist" on public.admin_users;
create policy "Admins can view allowlist"
  on public.admin_users for select
  to authenticated
  using (public.is_nevora_admin());

-- ----------------------------------------------------------------------------
-- 2. Products Catalog (Supports Daily Deals, Compare-At Discounts & Variants)
-- ----------------------------------------------------------------------------
create table if not exists public.products (
  id text primary key default ('prod-' || substr(gen_random_uuid()::text, 1, 8)),
  name text not null,
  subtitle text not null default '',
  category text not null check (category in ('Home Essentials', 'Party Supplies', 'Curated Gifts')),
  price integer not null check (price >= 0),
  compare_at_price integer check (compare_at_price is null or compare_at_price >= 0),
  is_daily_deal boolean not null default false,
  deal_label text default 'NEVORA DAILY DEAL',
  in_stock boolean not null default true,
  image_url text not null,
  variants jsonb not null default '["Standard"]'::jsonb,
  description text not null default '',
  details jsonb not null default '[]'::jsonb,
  dimensions text not null default '',
  dispatch_note text not null default 'Same-day Lagos Island delivery available',
  tag text,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.products enable row level security;

drop policy if exists "Public can read products" on public.products;
create policy "Public can read products"
  on public.products for select
  to anon, authenticated
  using (true);

drop policy if exists "Admins can insert products" on public.products;
create policy "Admins can insert products"
  on public.products for insert
  to authenticated
  with check (public.is_nevora_admin());

drop policy if exists "Admins can update products" on public.products;
create policy "Admins can update products"
  on public.products for update
  to authenticated
  using (public.is_nevora_admin())
  with check (public.is_nevora_admin());

drop policy if exists "Admins can delete products" on public.products;
create policy "Admins can delete products"
  on public.products for delete
  to authenticated
  using (public.is_nevora_admin());

-- ----------------------------------------------------------------------------
-- 3. Orders (Checkout Submissions, Gift Wrapping Notes & Fulfillment Status)
-- ----------------------------------------------------------------------------
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  order_ref text not null unique,
  customer_name text not null,
  customer_email text not null,
  customer_phone text not null,
  delivery_zone_id text not null,
  delivery_zone_label text not null,
  delivery_address text not null default '',
  items jsonb not null,
  gift_wrap boolean not null default false,
  gift_note text not null default '',
  subtotal integer not null check (subtotal >= 0),
  shipping_fee integer not null check (shipping_fee >= 0),
  total integer not null check (total >= 0),
  payment_method text not null check (payment_method in ('paystack', 'whatsapp')),
  payment_status text not null default 'pending' check (payment_status in ('pending', 'paid', 'refunded')),
  fulfillment_status text not null default 'pending' check (fulfillment_status in ('pending', 'confirmed', 'dispatched', 'delivered', 'cancelled')),
  created_at timestamptz not null default now()
);

alter table public.orders enable row level security;

drop policy if exists "Public can submit orders" on public.orders;
create policy "Public can submit orders"
  on public.orders for insert
  to anon, authenticated
  with check (true);

drop policy if exists "Admins can view all orders" on public.orders;
create policy "Admins can view all orders"
  on public.orders for select
  to authenticated
  using (public.is_nevora_admin());

drop policy if exists "Admins can update orders" on public.orders;
create policy "Admins can update orders"
  on public.orders for update
  to authenticated
  using (public.is_nevora_admin())
  with check (public.is_nevora_admin());

-- ----------------------------------------------------------------------------
-- 4. Bespoke & Corporate Gifting Inquiries
-- ----------------------------------------------------------------------------
create table if not exists public.bespoke_inquiries (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  contact text not null,
  occasion text not null,
  quantity text not null,
  notes text not null default '',
  status text not null default 'new' check (status in ('new', 'contacted', 'booked', 'archived')),
  created_at timestamptz not null default now()
);

alter table public.bespoke_inquiries enable row level security;

drop policy if exists "Public can submit bespoke inquiries" on public.bespoke_inquiries;
create policy "Public can submit bespoke inquiries"
  on public.bespoke_inquiries for insert
  to anon, authenticated
  with check (true);

drop policy if exists "Admins can read bespoke inquiries" on public.bespoke_inquiries;
create policy "Admins can read bespoke inquiries"
  on public.bespoke_inquiries for select
  to authenticated
  using (public.is_nevora_admin());

drop policy if exists "Admins can update bespoke inquiries" on public.bespoke_inquiries;
create policy "Admins can update bespoke inquiries"
  on public.bespoke_inquiries for update
  to authenticated
  using (public.is_nevora_admin())
  with check (public.is_nevora_admin());

-- ----------------------------------------------------------------------------
-- 5. Private List / Newsletter Subscribers
-- ----------------------------------------------------------------------------
create table if not exists public.newsletter_subscribers (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  created_at timestamptz not null default now()
);

alter table public.newsletter_subscribers enable row level security;

drop policy if exists "Public can subscribe to newsletter" on public.newsletter_subscribers;
create policy "Public can subscribe to newsletter"
  on public.newsletter_subscribers for insert
  to anon, authenticated
  with check (true);

drop policy if exists "Admins can view subscribers" on public.newsletter_subscribers;
create policy "Admins can view subscribers"
  on public.newsletter_subscribers for select
  to authenticated
  using (public.is_nevora_admin());

-- ----------------------------------------------------------------------------
-- 6. Store Settings (Editable from /admin without touching code)
-- ----------------------------------------------------------------------------
create table if not exists public.store_settings (
  id text primary key default 'default',
  announcement_text text not null default 'Daily Deals Live — Up to 20% Off Selected Finds',
  whatsapp_number text not null default '',
  free_delivery_threshold integer not null default 100000,
  island_fee integer not null default 4500,
  lekki_fee integer not null default 5500,
  mainland_fee integer not null default 6000,
  nationwide_fee integer not null default 9500,
  updated_at timestamptz not null default now()
);

alter table public.store_settings enable row level security;

drop policy if exists "Public can read store settings" on public.store_settings;
create policy "Public can read store settings"
  on public.store_settings for select
  to anon, authenticated
  using (true);

drop policy if exists "Admins can manage store settings" on public.store_settings;
create policy "Admins can manage store settings"
  on public.store_settings for all
  to authenticated
  using (public.is_nevora_admin())
  with check (public.is_nevora_admin());

insert into public.store_settings (id)
values ('default')
on conflict (id) do nothing;

-- ----------------------------------------------------------------------------
-- 7. Storage Bucket for Product Photography (`product-images`)
-- ----------------------------------------------------------------------------
insert into storage.buckets (id, name, public)
values ('product-images', 'product-images', true)
on conflict (id) do nothing;

drop policy if exists "Public can view product images" on storage.objects;
create policy "Public can view product images"
  on storage.objects for select
  to anon, authenticated
  using (bucket_id = 'product-images');

drop policy if exists "Admins can upload product images" on storage.objects;
create policy "Admins can upload product images"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'product-images' and public.is_nevora_admin());

drop policy if exists "Admins can update product images" on storage.objects;
create policy "Admins can update product images"
  on storage.objects for update
  to authenticated
  using (bucket_id = 'product-images' and public.is_nevora_admin());

drop policy if exists "Admins can delete product images" on storage.objects;
create policy "Admins can delete product images"
  on storage.objects for delete
  to authenticated
  using (bucket_id = 'product-images' and public.is_nevora_admin());

-- ----------------------------------------------------------------------------
-- NEXT STEP AFTER RUNNING THIS SQL:
-- 1. Create the client's admin user in Supabase -> Authentication -> Users -> Add user
-- 2. Register her email as an admin by running:
--    insert into public.admin_users (email) values ('her-email@nevora.ng');
-- ----------------------------------------------------------------------------
