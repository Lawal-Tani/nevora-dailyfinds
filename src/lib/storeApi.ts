import {
  DELIVERY_ZONES,
  DeliveryZone,
  FREE_DELIVERY_THRESHOLD,
  PRODUCTS,
  Product,
} from '../data/products';

const DEFAULT_WA_NUMBER = (import.meta.env.VITE_WHATSAPP_NUMBER || '').replace(/[^\d]/g, '');

// ============================================================================
// Shared Domain Types (Vercel + Neon Postgres + Vercel Blob <-> Storefront)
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
  emailDomain: string;
  freeDeliveryThreshold: number;
  islandFee: number;
  lekkiFee: number;
  mainlandFee: number;
  nationwideFee: number;
}

export interface BackendHealth {
  configured: boolean;
  blobConfigured: boolean;
  adminConfigured: boolean;
  emailConfigured: boolean;
  paystackConfigured: boolean;
}

export interface ProductReview {
  id: string;
  productId: string;
  productName?: string;
  reviewerName: string;
  reviewerLocation: string;
  rating: number;
  comment: string;
  createdAt: string;
}

export interface EmailContact {
  email: string;
  name?: string;
  source: 'subscriber' | 'customer' | 'both';
  createdAt: string;
}

export type CampaignAudience = 'all' | 'subscribers' | 'customers' | 'test';
export type SenderDeskKey = 'info' | 'help' | 'orders' | 'concierge';

export interface EmailCampaign {
  id: string;
  subject: string;
  previewText: string;
  heading: string;
  body: string;
  ctaLabel: string;
  ctaUrl: string;
  fromAddress?: string;
  audience: string;
  recipientCount: number;
  includeDailyDeals: boolean;
  deliveryMode: 'resend' | 'logged';
  status: 'sent' | 'partial' | 'draft';
  sentAt: string;
}

export interface SendCampaignPayload {
  subject: string;
  previewText: string;
  heading: string;
  body: string;
  ctaLabel: string;
  ctaUrl: string;
  senderKey: SenderDeskKey;
  audience: CampaignAudience;
  testEmail?: string;
  includeDailyDeals: boolean;
  saveOnly?: boolean;
}

export const DEFAULT_STORE_SETTINGS: StoreSettings = {
  announcementText: 'Daily Deals Live — Up to 20% Off Selected Finds',
  whatsappNumber: DEFAULT_WA_NUMBER,
  emailDomain: 'nevoradailyfinds.com',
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
// Backend Health Probe (Cached per page load)
// ============================================================================
let cachedHealth: BackendHealth | null = null;

export async function getBackendHealth(forceRefresh = false): Promise<BackendHealth> {
  if (cachedHealth && !forceRefresh) return cachedHealth;
  try {
    const res = await fetch('/api/health', { credentials: 'include' });
    const ct = res.headers.get('content-type') || '';
    if (res.ok && ct.includes('application/json')) {
      const data = (await res.json()) as Partial<BackendHealth>;
      cachedHealth = {
        configured: Boolean(data.configured),
        blobConfigured: Boolean(data.blobConfigured),
        adminConfigured: Boolean(data.adminConfigured),
        emailConfigured: Boolean(data.emailConfigured),
        paystackConfigured: Boolean(data.paystackConfigured),
      };
      return cachedHealth;
    }
  } catch {
    // Running locally with Vite dev server or offline
  }
  cachedHealth = {
    configured: false,
    blobConfigured: false,
    adminConfigured: false,
    emailConfigured: false,
    paystackConfigured: false,
  };
  return cachedHealth;
}

async function apiJson<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers || {}),
    },
    ...init,
  });
  const data = (await res.json().catch(() => ({}))) as { error?: string } & T;
  if (!res.ok) {
    throw new Error(data.error || `Request failed (HTTP ${res.status})`);
  }
  return data;
}

// ============================================================================
// Local Demo Storage (Seamless preview before Neon Postgres is attached)
// ============================================================================
const LS_PRODUCTS = 'nevora_demo_products_v1';
const LS_ORDERS = 'nevora_demo_orders_v1';
const LS_INQUIRIES = 'nevora_demo_inquiries_v1';
const LS_SETTINGS = 'nevora_demo_settings_v1';
const LS_NEWSLETTER = 'nevora_demo_newsletter_v1';
const LS_CAMPAIGNS = 'nevora_demo_campaigns_v1';
const LS_REVIEWS = 'nevora_demo_reviews_v1';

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
    // Ignore storage quota errors
  }
}

// ============================================================================
// Admin Auth API (HttpOnly Signed Session Cookie)
// ============================================================================
export async function checkAdminStatus(): Promise<{
  mode: 'neon' | 'demo';
  authenticated: boolean;
  blobConfigured: boolean;
  adminConfigured: boolean;
  paystackConfigured: boolean;
}> {
  const health = await getBackendHealth();
  if (!health.configured) {
    return {
      mode: 'demo',
      authenticated: true,
      blobConfigured: false,
      adminConfigured: false,
      paystackConfigured: false,
    };
  }

  try {
    const data = await apiJson<{ authenticated: boolean; configured: boolean }>('/api/auth');
    return {
      mode: 'neon',
      authenticated: Boolean(data.authenticated),
      blobConfigured: health.blobConfigured,
      adminConfigured: Boolean(data.configured),
      paystackConfigured: health.paystackConfigured,
    };
  } catch {
    return {
      mode: 'neon',
      authenticated: false,
      blobConfigured: health.blobConfigured,
      adminConfigured: health.adminConfigured,
      paystackConfigured: health.paystackConfigured,
    };
  }
}

export async function signInAdmin(password: string): Promise<void> {
  await apiJson('/api/auth', {
    method: 'POST',
    body: JSON.stringify({ password }),
  });
}

export async function signOutAdmin(): Promise<void> {
  await apiJson('/api/auth', { method: 'DELETE' });
}

// ============================================================================
// Catalog API
// ============================================================================
export async function fetchCatalog(): Promise<{
  products: Product[];
  source: 'neon' | 'demo';
}> {
  const health = await getBackendHealth();
  if (health.configured) {
    try {
      const data = await apiJson<{ products: Product[] }>('/api/products');
      return { products: data.products || [], source: 'neon' };
    } catch {
      // Fall through cleanly if DB temporarily unreachable
    }
  }

  const demo = readLS<Product[] | null>(LS_PRODUCTS, null);
  return { products: demo ?? PRODUCTS, source: 'demo' };
}

export async function upsertProduct(product: Product): Promise<Product> {
  const health = await getBackendHealth();
  if (health.configured) {
    const data = await apiJson<{ product: Product }>('/api/products', {
      method: 'POST',
      body: JSON.stringify(product),
    });
    return data.product;
  }

  const normalizedId =
    product.id ||
    `${product.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '')
      .slice(0, 32)}-${Math.random().toString(36).slice(2, 6)}`;

  const fullProduct: Product = { ...product, id: normalizedId };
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
  const health = await getBackendHealth();
  if (health.configured) {
    await apiJson(`/api/products?id=${encodeURIComponent(productId)}`, {
      method: 'DELETE',
    });
    return;
  }

  const existing = readLS<Product[]>(LS_PRODUCTS, PRODUCTS);
  writeLS(
    LS_PRODUCTS,
    existing.filter((p) => p.id !== productId)
  );
}

export async function seedStarterCatalog(): Promise<Product[]> {
  const health = await getBackendHealth();
  if (health.configured) {
    await apiJson('/api/seed', {
      method: 'POST',
      body: JSON.stringify({ products: PRODUCTS }),
    });
    const refreshed = await fetchCatalog();
    return refreshed.products;
  }
  writeLS(LS_PRODUCTS, PRODUCTS);
  return PRODUCTS;
}

export async function uploadProductPhoto(file: File): Promise<string> {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Could not read image file'));
    reader.readAsDataURL(file);
  });

  const health = await getBackendHealth();
  if (health.configured && health.blobConfigured) {
    const base64 = dataUrl.includes(',') ? dataUrl.split(',')[1] : dataUrl;
    const data = await apiJson<{ url: string }>('/api/upload', {
      method: 'POST',
      body: JSON.stringify({
        filename: file.name,
        contentType: file.type || 'image/jpeg',
        dataBase64: base64,
      }),
    });
    return data.url;
  }

  // Interactive demo mode or before Vercel Blob is attached
  return dataUrl;
}

// ============================================================================
// Orders API
// ============================================================================
export async function submitOrder(
  payload: Omit<StoreOrder, 'id' | 'createdAt' | 'paymentStatus' | 'fulfillmentStatus'>
): Promise<StoreOrder> {
  const health = await getBackendHealth();
  if (health.configured) {
    const data = await apiJson<{ order: StoreOrder }>('/api/orders', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return data.order;
  }

  const order: StoreOrder = {
    ...payload,
    id: `demo-${Date.now()}`,
    paymentStatus: 'pending',
    fulfillmentStatus: 'pending',
    createdAt: new Date().toISOString(),
  };
  const existing = readLS<StoreOrder[]>(LS_ORDERS, []);
  writeLS(LS_ORDERS, [order, ...existing]);

  // Update demo inventory & sold counts immediately
  const existingProducts = readLS<Product[]>(LS_PRODUCTS, PRODUCTS);
  const updatedProducts = existingProducts.map((p) => {
    const bought = payload.items
      .filter((i) => i.productId === p.id)
      .reduce((sum, i) => sum + i.quantity, 0);
    if (bought <= 0) return p;
    const nextStock =
      typeof p.stockCount === 'number' ? Math.max(0, p.stockCount - bought) : p.stockCount;
    return {
      ...p,
      soldCount: (p.soldCount ?? 0) + bought,
      stockCount: nextStock,
      inStock: nextStock === 0 ? false : p.inStock,
    };
  });
  writeLS(LS_PRODUCTS, updatedProducts);

  return order;
}

export async function initializePaystackOrder(
  payload: Omit<StoreOrder, 'id' | 'createdAt' | 'paymentStatus' | 'fulfillmentStatus'>
): Promise<{ mode: 'paystack' | 'manual'; authorizationUrl?: string; order: StoreOrder }> {
  const health = await getBackendHealth();
  if (health.configured) {
    return apiJson('/api/paystack', {
      method: 'POST',
      body: JSON.stringify({
        ...payload,
        callbackUrl: window.location.origin,
      }),
    });
  }

  const order = await submitOrder({ ...payload, paymentMethod: 'paystack' });
  return { mode: 'manual', order };
}

export async function verifyPaystackOrder(
  reference: string
): Promise<{ verified: boolean; order: StoreOrder }> {
  return apiJson(`/api/paystack?reference=${encodeURIComponent(reference)}`);
}

export async function trackOrder(orderRef: string, email: string): Promise<StoreOrder> {
  const cleanRef = orderRef.trim().toUpperCase();
  const cleanEmail = email.trim().toLowerCase();
  if (!cleanRef || !cleanEmail) {
    throw new Error('Enter both your order reference and email address.');
  }

  const health = await getBackendHealth();
  if (health.configured) {
    const data = await apiJson<{ order: StoreOrder }>(
      `/api/orders?ref=${encodeURIComponent(cleanRef)}&email=${encodeURIComponent(cleanEmail)}`
    );
    return data.order;
  }

  const orders = readLS<StoreOrder[]>(LS_ORDERS, []);
  const found = orders.find(
    (o) =>
      o.orderRef.toUpperCase() === cleanRef && o.customerEmail.toLowerCase() === cleanEmail
  );
  if (!found) {
    throw new Error('No order found matching that reference number and email address.');
  }
  return found;
}

export async function fetchOrders(): Promise<StoreOrder[]> {
  const health = await getBackendHealth();
  if (health.configured) {
    const data = await apiJson<{ orders: StoreOrder[] }>('/api/orders');
    return data.orders || [];
  }
  return readLS<StoreOrder[]>(LS_ORDERS, []);
}

export async function updateOrderStatus(
  id: string,
  updates: { paymentStatus?: PaymentStatus; fulfillmentStatus?: FulfillmentStatus }
): Promise<void> {
  const health = await getBackendHealth();
  if (health.configured) {
    await apiJson('/api/orders', {
      method: 'PATCH',
      body: JSON.stringify({ id, ...updates }),
    });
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
  const health = await getBackendHealth();
  if (health.configured) {
    await apiJson('/api/inquiries', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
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
  const health = await getBackendHealth();
  if (health.configured) {
    const data = await apiJson<{ inquiries: BespokeInquiry[] }>('/api/inquiries');
    return data.inquiries || [];
  }
  return readLS<BespokeInquiry[]>(LS_INQUIRIES, []);
}

export async function updateInquiryStatus(id: string, status: InquiryStatus): Promise<void> {
  const health = await getBackendHealth();
  if (health.configured) {
    await apiJson('/api/inquiries', {
      method: 'PATCH',
      body: JSON.stringify({ id, status }),
    });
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
  const health = await getBackendHealth();
  if (health.configured) {
    await apiJson('/api/newsletter', {
      method: 'POST',
      body: JSON.stringify({ email: clean }),
    });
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
  const health = await getBackendHealth();
  if (health.configured) {
    try {
      const data = await apiJson<{ settings: StoreSettings | null }>('/api/settings');
      if (data.settings) return data.settings;
    } catch {
      // Fallback cleanly
    }
  }
  return readLS<StoreSettings>(LS_SETTINGS, DEFAULT_STORE_SETTINGS);
}

export async function saveStoreSettings(settings: StoreSettings): Promise<StoreSettings> {
  const health = await getBackendHealth();
  if (health.configured) {
    const data = await apiJson<{ settings: StoreSettings }>('/api/settings', {
      method: 'PUT',
      body: JSON.stringify(settings),
    });
    return data.settings;
  }
  writeLS(LS_SETTINGS, settings);
  return settings;
}

// ============================================================================
// Email Broadcasts & Audience Directory API
// ============================================================================
export async function fetchEmailStudioData(): Promise<{
  emailConfigured: boolean;
  fromAddress: string;
  contacts: EmailContact[];
  campaigns: EmailCampaign[];
}> {
  const health = await getBackendHealth();
  if (health.configured) {
    return apiJson('/api/campaigns');
  }

  const subs = readLS<string[]>(LS_NEWSLETTER, []);
  const orders = readLS<StoreOrder[]>(LS_ORDERS, []);
  const campaigns = readLS<EmailCampaign[]>(LS_CAMPAIGNS, []);

  const map = new Map<string, EmailContact>();
  for (const email of subs) {
    const clean = email.trim().toLowerCase();
    if (!clean) continue;
    map.set(clean, {
      email: clean,
      source: 'subscriber',
      createdAt: new Date().toISOString(),
    });
  }
  for (const o of orders) {
    const clean = o.customerEmail.trim().toLowerCase();
    if (!clean) continue;
    const prev = map.get(clean);
    map.set(clean, {
      email: clean,
      name: o.customerName || prev?.name,
      source: prev ? 'both' : 'customer',
      createdAt: o.createdAt,
    });
  }

  return {
    emailConfigured: false,
    fromAddress: 'NEVORA Lagos <hello@nevoradailyfinds.com>',
    contacts: Array.from(map.values()),
    campaigns,
  };
}

export async function addEmailSubscriber(email: string): Promise<void> {
  const clean = email.trim().toLowerCase();
  if (!clean || !clean.includes('@')) {
    throw new Error('Enter a valid email address.');
  }
  const health = await getBackendHealth();
  if (health.configured) {
    await apiJson('/api/campaigns', {
      method: 'POST',
      body: JSON.stringify({ action: 'add_subscriber', email: clean }),
    });
    return;
  }

  const subs = readLS<string[]>(LS_NEWSLETTER, []);
  if (!subs.includes(clean)) {
    writeLS(LS_NEWSLETTER, [clean, ...subs]);
  }
}

export async function removeEmailSubscriber(email: string): Promise<void> {
  const clean = email.trim().toLowerCase();
  const health = await getBackendHealth();
  if (health.configured) {
    await apiJson(`/api/campaigns?email=${encodeURIComponent(clean)}`, {
      method: 'DELETE',
    });
    return;
  }

  const subs = readLS<string[]>(LS_NEWSLETTER, []);
  writeLS(
    LS_NEWSLETTER,
    subs.filter((s) => s.toLowerCase() !== clean)
  );
}

export async function sendEmailCampaign(
  payload: SendCampaignPayload
): Promise<{ deliveredViaResend: boolean; campaign: EmailCampaign }> {
  const health = await getBackendHealth();
  if (health.configured) {
    return apiJson('/api/campaigns', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  const studio = await fetchEmailStudioData();
  let count = 0;
  if (payload.audience === 'test') {
    if (!payload.testEmail || !payload.testEmail.includes('@')) {
      throw new Error('Enter a valid test email address.');
    }
    count = 1;
  } else if (payload.audience === 'all') {
    count = studio.contacts.length;
  } else if (payload.audience === 'subscribers') {
    count = studio.contacts.filter((c) => c.source === 'subscriber' || c.source === 'both').length;
  } else if (payload.audience === 'customers') {
    count = studio.contacts.filter((c) => c.source === 'customer' || c.source === 'both').length;
  }

  if (!payload.saveOnly && count === 0) {
    throw new Error('No recipients in this audience yet. Add a contact or send to a test email.');
  }

  const senderLabels: Record<SenderDeskKey, string> = {
    info: 'NEVORA Lagos <info@nevoradailyfinds.com>',
    help: 'NEVORA Client Care <help@nevoradailyfinds.com>',
    orders: 'NEVORA Studio Orders <orders@nevoradailyfinds.com>',
    concierge: 'NEVORA Bespoke Gifting <concierge@nevoradailyfinds.com>',
  };

  const campaign: EmailCampaign = {
    id: `cmp-${Date.now()}`,
    subject: payload.subject,
    previewText: payload.previewText,
    heading: payload.heading || payload.subject,
    body: payload.body,
    ctaLabel: payload.ctaLabel || 'Explore the Edit',
    ctaUrl: payload.ctaUrl || 'https://nevora-dailyfinds.vercel.app',
    fromAddress: senderLabels[payload.senderKey || 'info'],
    audience: payload.audience === 'test' ? `test:${payload.testEmail}` : payload.audience,
    recipientCount: payload.saveOnly ? 0 : count,
    includeDailyDeals: payload.includeDailyDeals,
    deliveryMode: 'logged',
    status: payload.saveOnly ? 'draft' : 'sent',
    sentAt: new Date().toISOString(),
  };

  const existing = readLS<EmailCampaign[]>(LS_CAMPAIGNS, []);
  writeLS(LS_CAMPAIGNS, [campaign, ...existing]);
  return { deliveredViaResend: false, campaign };
}

// ============================================================================
// Live Product Reviews API
// ============================================================================
export async function fetchProductReviews(productId: string): Promise<ProductReview[]> {
  const health = await getBackendHealth();
  if (health.configured) {
    const data = await apiJson<{ reviews: ProductReview[] }>(
      `/api/reviews?productId=${encodeURIComponent(productId)}`
    );
    return data.reviews || [];
  }

  const all = readLS<ProductReview[]>(LS_REVIEWS, []);
  return all.filter((r) => r.productId === productId);
}

export async function submitProductReview(payload: {
  productId: string;
  reviewerName: string;
  reviewerLocation: string;
  rating: number;
  comment: string;
}): Promise<{ review: ProductReview; stats: { rating: number; reviewCount: number } }> {
  const health = await getBackendHealth();
  if (health.configured) {
    return apiJson('/api/reviews', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  const review: ProductReview = {
    id: `rev-${Date.now()}`,
    productId: payload.productId,
    reviewerName: payload.reviewerName,
    reviewerLocation: payload.reviewerLocation || 'Lagos, Nigeria',
    rating: payload.rating,
    comment: payload.comment,
    createdAt: new Date().toISOString(),
  };
  const all = readLS<ProductReview[]>(LS_REVIEWS, []);
  const next = [review, ...all];
  writeLS(LS_REVIEWS, next);

  const forProduct = next.filter((r) => r.productId === payload.productId);
  const avg =
    Math.round(
      (forProduct.reduce((sum, r) => sum + r.rating, 0) / Math.max(1, forProduct.length)) * 10
    ) / 10;

  const existingProducts = readLS<Product[]>(LS_PRODUCTS, PRODUCTS);
  writeLS(
    LS_PRODUCTS,
    existingProducts.map((p) =>
      p.id === payload.productId ? { ...p, rating: avg, reviewCount: forProduct.length } : p
    )
  );

  return { review, stats: { rating: avg, reviewCount: forProduct.length } };
}

export async function fetchAllReviews(): Promise<ProductReview[]> {
  const health = await getBackendHealth();
  if (health.configured) {
    const data = await apiJson<{ reviews: ProductReview[] }>('/api/reviews');
    return data.reviews || [];
  }
  return readLS<ProductReview[]>(LS_REVIEWS, []);
}

export async function deleteProductReview(id: string): Promise<void> {
  const health = await getBackendHealth();
  if (health.configured) {
    await apiJson(`/api/reviews?id=${encodeURIComponent(id)}`, { method: 'DELETE' });
    return;
  }
  const all = readLS<ProductReview[]>(LS_REVIEWS, []);
  writeLS(
    LS_REVIEWS,
    all.filter((r) => r.id !== id)
  );
}
