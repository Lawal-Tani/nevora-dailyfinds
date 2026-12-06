import {
  Category,
  DELIVERY_ZONES,
  DeliveryZone,
  FREE_DELIVERY_THRESHOLD,
  PRODUCTS,
  Product,
} from '../data/products';
import { getSupabase, isSupabaseConfigured } from './supabase';
import { fetchShopifyProducts, isShopifyConfigured, WHATSAPP_NUMBER } from './shopify';

// ============================================================================
// Shared Domain Types (Supabase Postgres <-> Storefront <-> /admin)
// ============================================================================
export interface OrderLineItem {
  productId: string;
  name: string;
  variant: string;
  quantity: number;
  unitPrice: number;
  image: string;
}

export type PaymentStatus = 'pending' | 'paid' | 'refunded';
export type FulfillmentStatus = 'pending' | 'confirmed' | 'dispatched' | 'delivered' | 'cancelled';

export interface StoreOrder {
  id: string;
  orderRef: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  deliveryZoneId: string;
  deliveryZoneLabel: string;
  deliveryAddress: string;
  items: OrderLineItem[];
  giftWrap: boolean;
  giftNote: string;
  subtotal: number;
  shippingFee: number;
  total: number;
  paymentMethod: 'paystack' | 'whatsapp';
  paymentStatus: PaymentStatus;
  fulfillmentStatus: FulfillmentStatus;
  createdAt: string;
}

export type InquiryStatus = 'new' | 'contacted' | 'booked' | 'archived';

export interface BespokeInquiry {
  id: string;
  name: string;
  contact: string;
  occasion: string;
  quantity: string;
  notes: string;
  status: InquiryStatus;
  createdAt: string;
}

export interface StoreSettings {
  announcementText: string;
  whatsappNumber: string;
  freeDeliveryThreshold: number;
  islandFee: number;
  lekkiFee: number;
  mainlandFee: number;
  nationwideFee: number;
}

export const DEFAULT_STORE_SETTINGS: StoreSettings = {
  announcementText: 'Daily Deals Live — Up to 20% Off Selected Finds',
  whatsappNumber: WHATSAPP_NUMBER,
  freeDeliveryThreshold: FREE_DELIVERY_THRESHOLD,
  islandFee: 4500,
  lekkiFee: 5500,
  mainlandFee: 6000,
  nationwideFee: 9500,
};

export function buildDeliveryZones(settings: StoreSettings): DeliveryZone[] {
  return DELIVERY_ZONES.map((zone) => {
    if (zone.id === 'island') return { ...zone, fee: settings.islandFee };
    if (zone.id === 'lekki-ext') return { ...zone, fee: settings.lekkiFee };
    if (zone.id === 'mainland') return { ...zone, fee: settings.mainlandFee };
    if (zone.id === 'nationwide') return { ...zone, fee: settings.nationwideFee };
    return zone;
  });
}

// ============================================================================
// Local Demo Storage Keys (Used cleanly before Supabase env vars are added)
// ============================================================================
const LS_PRODUCTS = 'nevora_demo_products_v1';
const LS_ORDERS = 'nevora_demo_orders_v1';
const LS_INQUIRIES = 'nevora_demo_inquiries_v1';
const LS_SETTINGS = 'nevora_demo_settings_v1';
const LS_NEWSLETTER = 'nevora_demo_newsletter_v1';

function readLS<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeLS<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage full or unavailable
  }
}

// ============================================================================
// Row Mappers (snake_case Postgres <-> camelCase TypeScript)
// ============================================================================
interface ProductRow {
  id: string;
  name: string;
  subtitle: string;
  category: Exclude<Category, 'All'>;
  price: number;
  compare_at_price: number | null;
  is_daily_deal: boolean;
  deal_label: string | null;
  in_stock: boolean;
  image_url: string;
  variants: string[];
  description: string;
  details: string[];
  dimensions: string;
  dispatch_note: string;
  tag: string | null;
  sort_order: number;
}

function mapProductRow(row: ProductRow): Product {
  return {
    id: row.id,
    name: row.name,
    subtitle: row.subtitle || '',
    category: row.category,
    price: Number(row.price),
    compareAtPrice: row.compare_at_price ? Number(row.compare_at_price) : undefined,
    isDailyDeal: Boolean(row.is_daily_deal),
    dealLabel: row.deal_label || undefined,
    inStock: row.in_stock !== false,
    image: row.image_url,
    variants: Array.isArray(row.variants) && row.variants.length > 0 ? row.variants : ['Standard'],
    description: row.description || '',
    details: Array.isArray(row.details) ? row.details : [],
    dimensions: row.dimensions || '',
    dispatchNote: row.dispatch_note || 'Same-day Lagos Island delivery available',
    tag: row.tag || undefined,
  };
}

function toProductRow(product: Product, sortOrder = 0): Omit<ProductRow, 'id'> & { id?: string } {
  return {
    ...(product.id ? { id: product.id } : {}),
    name: product.name.trim(),
    subtitle: product.subtitle.trim(),
    category: product.category,
    price: Math.max(0, Math.round(Number(product.price) || 0)),
    compare_at_price:
      product.compareAtPrice && product.compareAtPrice > product.price
        ? Math.round(Number(product.compareAtPrice))
        : null,
    is_daily_deal: Boolean(product.isDailyDeal),
    deal_label: product.isDailyDeal ? product.dealLabel || 'NEVORA DAILY DEAL' : null,
    in_stock: product.inStock !== false,
    image_url: product.image,
    variants: product.variants.length > 0 ? product.variants : ['Standard'],
    description: product.description.trim(),
    details: product.details.filter(Boolean),
    dimensions: product.dimensions.trim(),
    dispatch_note: product.dispatchNote.trim() || 'Same-day Lagos Island delivery available',
    tag: product.tag?.trim() || null,
    sort_order: sortOrder,
  };
}

// ============================================================================
// Catalog API
// ============================================================================
export async function fetchCatalog(): Promise<{ products: Product[]; source: 'supabase' | 'shopify' | 'demo' }> {
  const supabase = getSupabase();
  if (supabase) {
    const { data, error } = await supabase
      .from('products')
      .select('*')
      .order('sort_order', { ascending: true })
      .order('created_at', { ascending: false });

    if (!error && data && data.length > 0) {
      return {
        products: (data as ProductRow[]).map(mapProductRow),
        source: 'supabase',
      };
    }
    if (!error && data && data.length === 0) {
      return { products: [], source: 'supabase' };
    }
  }

  if (isShopifyConfigured()) {
    try {
      const shopifyProducts = await fetchShopifyProducts();
      if (shopifyProducts.length > 0) {
        return { products: shopifyProducts, source: 'shopify' };
      }
    } catch {
      // Fallback cleanly to demo catalog
    }
  }

  const demo = readLS<Product[] | null>(LS_PRODUCTS, null);
  return { products: demo ?? PRODUCTS, source: 'demo' };
}

export async function upsertProduct(product: Product): Promise<Product> {
  const supabase = getSupabase();
  const normalizedId =
    product.id ||
    `${product.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '')
      .slice(0, 32)}-${Math.random().toString(36).slice(2, 6)}`;

  const fullProduct: Product = { ...product, id: normalizedId };

  if (supabase) {
    const row = toProductRow(fullProduct);
    const { data, error } = await supabase
      .from('products')
      .upsert({ ...row, updated_at: new Date().toISOString() }, { onConflict: 'id' })
      .select()
      .single();

    if (error) throw new Error(error.message);
    return mapProductRow(data as ProductRow);
  }

  const existing = readLS<Product[]>(LS_PRODUCTS, PRODUCTS);
  const idx = existing.findIndex((p) => p.id === fullProduct.id);
  const next =
    idx > -1
      ? existing.map((p) => (p.id === fullProduct.id ? fullProduct : p))
      : [fullProduct, ...existing];
  writeLS(LS_PRODUCTS, next);
  return fullProduct;
}

export async function removeProduct(productId: string): Promise<void> {
  const supabase = getSupabase();
  if (supabase) {
    const { error } = await supabase.from('products').delete().eq('id', productId);
    if (error) throw new Error(error.message);
    return;
  }

  const existing = readLS<Product[]>(LS_PRODUCTS, PRODUCTS);
  writeLS(
    LS_PRODUCTS,
    existing.filter((p) => p.id !== productId)
  );
}

export async function uploadProductPhoto(file: File): Promise<string> {
  const supabase = getSupabase();
  if (supabase) {
    const ext = file.name.split('.').pop()?.toLowerCase() || 'jpg';
    const filePath = `products/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
    const { error: uploadError } = await supabase.storage
      .from('product-images')
      .upload(filePath, file, { cacheControl: '3600', upsert: false });

    if (uploadError) throw new Error(uploadError.message);
    const { data } = supabase.storage.from('product-images').getPublicUrl(filePath);
    return data.publicUrl;
  }

  // Local Demo Mode: read as data URL so preview works immediately
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Could not read image file'));
    reader.readAsDataURL(file);
  });
}

// ============================================================================
// Orders API
// ============================================================================
export async function submitOrder(
  payload: Omit<StoreOrder, 'id' | 'createdAt' | 'paymentStatus' | 'fulfillmentStatus'>
): Promise<StoreOrder> {
  const supabase = getSupabase();
  const createdAt = new Date().toISOString();

  if (supabase) {
    const { error } = await supabase.from('orders').insert({
      order_ref: payload.orderRef,
      customer_name: payload.customerName,
      customer_email: payload.customerEmail,
      customer_phone: payload.customerPhone,
      delivery_zone_id: payload.deliveryZoneId,
      delivery_zone_label: payload.deliveryZoneLabel,
      delivery_address: payload.deliveryAddress,
      items: payload.items,
      gift_wrap: payload.giftWrap,
      gift_note: payload.giftNote,
      subtotal: payload.subtotal,
      shipping_fee: payload.shippingFee,
      total: payload.total,
      payment_method: payload.paymentMethod,
      payment_status: 'pending',
      fulfillment_status: 'pending',
    });

    if (error) throw new Error(error.message);

    return {
      ...payload,
      id: payload.orderRef,
      paymentStatus: 'pending',
      fulfillmentStatus: 'pending',
      createdAt,
    };
  }

  const order: StoreOrder = {
    ...payload,
    id: `demo-${Date.now()}`,
    paymentStatus: 'pending',
    fulfillmentStatus: 'pending',
    createdAt,
  };
  const existing = readLS<StoreOrder[]>(LS_ORDERS, []);
  writeLS(LS_ORDERS, [order, ...existing]);
  return order;
}

export async function fetchOrders(): Promise<StoreOrder[]> {
  const supabase = getSupabase();
  if (supabase) {
    const { data, error } = await supabase
      .from('orders')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) throw new Error(error.message);
    return (data || []).map((r) => ({
      id: r.id,
      orderRef: r.order_ref,
      customerName: r.customer_name,
      customerEmail: r.customer_email,
      customerPhone: r.customer_phone,
      deliveryZoneId: r.delivery_zone_id,
      deliveryZoneLabel: r.delivery_zone_label,
      deliveryAddress: r.delivery_address || '',
      items: (r.items || []) as OrderLineItem[],
      giftWrap: Boolean(r.gift_wrap),
      giftNote: r.gift_note || '',
      subtotal: Number(r.subtotal),
      shippingFee: Number(r.shipping_fee),
      total: Number(r.total),
      paymentMethod: r.payment_method,
      paymentStatus: r.payment_status,
      fulfillmentStatus: r.fulfillment_status,
      createdAt: r.created_at,
    }));
  }

  return readLS<StoreOrder[]>(LS_ORDERS, []);
}

export async function updateOrderStatus(
  id: string,
  updates: { paymentStatus?: PaymentStatus; fulfillmentStatus?: FulfillmentStatus }
): Promise<void> {
  const supabase = getSupabase();
  if (supabase) {
    const patch: Record<string, string> = {};
    if (updates.paymentStatus) patch.payment_status = updates.paymentStatus;
    if (updates.fulfillmentStatus) patch.fulfillment_status = updates.fulfillmentStatus;
    const { error } = await supabase.from('orders').update(patch).eq('id', id);
    if (error) throw new Error(error.message);
    return;
  }

  const existing = readLS<StoreOrder[]>(LS_ORDERS, []);
  writeLS(
    LS_ORDERS,
    existing.map((o) => (o.id === id ? { ...o, ...updates } : o))
  );
}

// ============================================================================
// Bespoke Inquiries & Newsletter API
// ============================================================================
export async function submitBespokeInquiry(
  payload: Omit<BespokeInquiry, 'id' | 'status' | 'createdAt'>
): Promise<void> {
  const supabase = getSupabase();
  if (supabase) {
    const { error } = await supabase.from('bespoke_inquiries').insert({
      name: payload.name,
      contact: payload.contact,
      occasion: payload.occasion,
      quantity: payload.quantity,
      notes: payload.notes,
      status: 'new',
    });
    if (error) throw new Error(error.message);
    return;
  }

  const entry: BespokeInquiry = {
    ...payload,
    id: `inq-${Date.now()}`,
    status: 'new',
    createdAt: new Date().toISOString(),
  };
  const existing = readLS<BespokeInquiry[]>(LS_INQUIRIES, []);
  writeLS(LS_INQUIRIES, [entry, ...existing]);
}

export async function fetchBespokeInquiries(): Promise<BespokeInquiry[]> {
  const supabase = getSupabase();
  if (supabase) {
    const { data, error } = await supabase
      .from('bespoke_inquiries')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) throw new Error(error.message);
    return (data || []).map((r) => ({
      id: r.id,
      name: r.name,
      contact: r.contact,
      occasion: r.occasion,
      quantity: r.quantity,
      notes: r.notes || '',
      status: r.status,
      createdAt: r.created_at,
    }));
  }

  return readLS<BespokeInquiry[]>(LS_INQUIRIES, []);
}

export async function updateInquiryStatus(id: string, status: InquiryStatus): Promise<void> {
  const supabase = getSupabase();
  if (supabase) {
    const { error } = await supabase.from('bespoke_inquiries').update({ status }).eq('id', id);
    if (error) throw new Error(error.message);
    return;
  }

  const existing = readLS<BespokeInquiry[]>(LS_INQUIRIES, []);
  writeLS(
    LS_INQUIRIES,
    existing.map((i) => (i.id === id ? { ...i, status } : i))
  );
}

export async function subscribeNewsletter(email: string): Promise<void> {
  const clean = email.trim().toLowerCase();
  if (!clean) return;
  const supabase = getSupabase();
  if (supabase) {
    const { error } = await supabase
      .from('newsletter_subscribers')
      .upsert({ email: clean }, { onConflict: 'email' });
    if (error) throw new Error(error.message);
    return;
  }

  const existing = readLS<string[]>(LS_NEWSLETTER, []);
  if (!existing.includes(clean)) {
    writeLS(LS_NEWSLETTER, [clean, ...existing]);
  }
}

// ============================================================================
// Store Settings API
// ============================================================================
export async function fetchStoreSettings(): Promise<StoreSettings> {
  const supabase = getSupabase();
  if (supabase) {
    const { data, error } = await supabase
      .from('store_settings')
      .select('*')
      .eq('id', 'default')
      .single();

    if (!error && data) {
      return {
        announcementText: data.announcement_text || DEFAULT_STORE_SETTINGS.announcementText,
        whatsappNumber: data.whatsapp_number || DEFAULT_STORE_SETTINGS.whatsappNumber,
        freeDeliveryThreshold: Number(data.free_delivery_threshold ?? 100000),
        islandFee: Number(data.island_fee ?? 4500),
        lekkiFee: Number(data.lekki_fee ?? 5500),
        mainlandFee: Number(data.mainland_fee ?? 6000),
        nationwideFee: Number(data.nationwide_fee ?? 9500),
      };
    }
  }

  return readLS<StoreSettings>(LS_SETTINGS, DEFAULT_STORE_SETTINGS);
}

export async function saveStoreSettings(settings: StoreSettings): Promise<StoreSettings> {
  const supabase = getSupabase();
  if (supabase) {
    const { error } = await supabase.from('store_settings').upsert({
      id: 'default',
      announcement_text: settings.announcementText.trim(),
      whatsapp_number: settings.whatsappNumber.replace(/[^\d]/g, ''),
      free_delivery_threshold: Math.max(0, Math.round(settings.freeDeliveryThreshold)),
      island_fee: Math.max(0, Math.round(settings.islandFee)),
      lekki_fee: Math.max(0, Math.round(settings.lekkiFee)),
      mainland_fee: Math.max(0, Math.round(settings.mainlandFee)),
      nationwide_fee: Math.max(0, Math.round(settings.nationwideFee)),
      updated_at: new Date().toISOString(),
    });
    if (error) throw new Error(error.message);
    return settings;
  }

  writeLS(LS_SETTINGS, settings);
  return settings;
}

export async function checkIsLiveAdmin(): Promise<{
  mode: 'supabase' | 'demo';
  authenticated: boolean;
  email?: string;
}> {
  if (!isSupabaseConfigured()) {
    return { mode: 'demo', authenticated: true, email: 'demo@nevora.ng' };
  }
  const supabase = getSupabase();
  if (!supabase) return { mode: 'demo', authenticated: true };

  const {
    data: { session },
  } = await supabase.auth.getSession();

  if (!session?.user?.email) {
    return { mode: 'supabase', authenticated: false };
  }

  // Verify the signed-in user is on the admin_users allowlist via RLS
  const { data } = await supabase
    .from('admin_users')
    .select('email')
    .eq('email', session.user.email)
    .maybeSingle();

  return {
    mode: 'supabase',
    authenticated: Boolean(data),
    email: session.user.email,
  };
}
