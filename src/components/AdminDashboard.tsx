import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Database,
  Gift,
  Lock,
  LogOut,
  Mail,
  MessageCircle,
  Package,
  Pencil,
  Plus,
  Settings,
  ShoppingBag,
  Sparkles,
  Star,
  Tag,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { DEFAULT_CATEGORIES, Product, formatNaira } from '../data/products';
import { NevoraLogo } from './NevoraLogo';
import { EmailBroadcastTab } from './EmailBroadcastTab';
import {
  BespokeInquiry,
  EmailCampaign,
  EmailContact,
  FulfillmentStatus,
  InquiryStatus,
  PaymentStatus,
  ProductReview,
  StoreOrder,
  StoreSettings,
  checkAdminStatus,
  deleteProductReview,
  fetchAllReviews,
  fetchBespokeInquiries,
  fetchEmailStudioData,
  fetchOrders,
  removeProduct,
  saveStoreSettings,
  seedStarterCatalog,
  signInAdmin,
  signOutAdmin,
  updateInquiryStatus,
  updateOrderStatus,
  uploadProductPhoto,
  upsertProduct,
} from '../lib/storeApi';

type AdminTab = 'products' | 'orders' | 'emails' | 'reviews' | 'inquiries' | 'settings';

interface AdminDashboardProps {
  products: Product[];
  settings: StoreSettings;
  onCatalogChange: (nextProducts: Product[]) => void;
  onSettingsChange: (nextSettings: StoreSettings) => void;
  onExitAdmin: () => void;
}

const EMPTY_PRODUCT: Product = {
  id: '',
  name: '',
  subtitle: '',
  category: 'Home Essentials',
  price: 25000,
  compareAtPrice: undefined,
  isDailyDeal: false,
  dealLabel: 'NEVORA DAILY DEAL',
  inStock: true,
  image: '/images/prod-candle.jpg',
  variants: ['Standard'],
  description: '',
  details: ['Thoughtfully curated by NEVORA Lagos', 'Complimentary gift wrapping available'],
  dimensions: '',
  dispatchNote: 'Same-day Lagos Island delivery available',
  tag: '',
  rating: 4.9,
  reviewCount: 0,
  soldCount: 0,
  stockCount: 10,
};

function formatDate(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString('en-NG', {
      day: 'numeric',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return iso;
  }
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  products,
  settings,
  onCatalogChange,
  onSettingsChange,
  onExitAdmin,
}) => {
  const [authChecking, setAuthChecking] = useState(true);
  const [authMode, setAuthMode] = useState<'neon' | 'demo'>('demo');
  const [blobReady, setBlobReady] = useState(false);
  const [adminPasswordReady, setAdminPasswordReady] = useState(false);
  const [paystackReady, setPaystackReady] = useState(false);
  const [isAuthed, setIsAuthed] = useState(false);

  const [loginPassword, setLoginPassword] = useState('');
  const [loginError, setLoginError] = useState<string | null>(null);
  const [loginBusy, setLoginBusy] = useState(false);

  const [tab, setTab] = useState<AdminTab>('products');
  const [orders, setOrders] = useState<StoreOrder[]>([]);
  const [inquiries, setInquiries] = useState<BespokeInquiry[]>([]);
  const [reviews, setReviews] = useState<ProductReview[]>([]);
  const [emailConfigured, setEmailConfigured] = useState(false);
  const [emailFromAddress, setEmailFromAddress] = useState('NEVORA Lagos <hello@nevoradailyfinds.com>');
  const [emailContacts, setEmailContacts] = useState<EmailContact[]>([]);
  const [emailCampaigns, setEmailCampaigns] = useState<EmailCampaign[]>([]);
  const [settingsForm, setSettingsForm] = useState<StoreSettings>(settings);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [customVariantInput, setCustomVariantInput] = useState('');
  const [detailsInput, setDetailsInput] = useState('');
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [savingProduct, setSavingProduct] = useState(false);
  const [savingSettings, setSavingSettings] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const flashNotice = (msg: string) => {
    setErrorMessage(null);
    setStatusMessage(msg);
    setTimeout(() => setStatusMessage((prev) => (prev === msg ? null : prev)), 3000);
  };

  useEffect(() => {
    setSettingsForm(settings);
  }, [settings]);

  const loadEmailStudio = async () => {
    try {
      const studio = await fetchEmailStudioData();
      setEmailConfigured(studio.emailConfigured);
      setEmailFromAddress(studio.fromAddress);
      setEmailContacts(studio.contacts);
      setEmailCampaigns(studio.campaigns);
    } catch {
      // Softly ignore if email table not queried yet
    }
  };

  const loadAdminRecords = async () => {
    try {
      const [ord, inq, revs] = await Promise.all([
        fetchOrders(),
        fetchBespokeInquiries(),
        fetchAllReviews().catch(() => [] as ProductReview[]),
      ]);
      setOrders(ord);
      setInquiries(inq);
      setReviews(revs);
      await loadEmailStudio();
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Unable to load studio records.');
    }
  };

  useEffect(() => {
    let active = true;
    checkAdminStatus().then((state) => {
      if (!active) return;
      setAuthMode(state.mode);
      setBlobReady(state.blobConfigured);
      setAdminPasswordReady(state.adminConfigured);
      setPaystackReady(state.paystackConfigured);
      setIsAuthed(state.authenticated);
      setAuthChecking(false);
      if (state.authenticated) {
        loadAdminRecords();
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);
    setLoginBusy(true);
    try {
      await signInAdmin(loginPassword);
      setIsAuthed(true);
      setLoginPassword('');
      await loadAdminRecords();
    } catch (err) {
      setLoginError(err instanceof Error ? err.message : 'Incorrect studio passcode.');
    } finally {
      setLoginBusy(false);
    }
  };

  const handleSignOut = async () => {
    if (authMode === 'neon') {
      await signOutAdmin().catch(() => {});
      setIsAuthed(false);
    } else {
      onExitAdmin();
    }
  };

  const openEditor = (product?: Product) => {
    const base = product
      ? { ...product, variants: [...product.variants] }
      : { ...EMPTY_PRODUCT, variants: ['Standard'] };
    setEditingProduct(base);
    setCustomVariantInput('');
    setDetailsInput(base.details.join('\n'));
  };

  const categorySuggestions = Array.from(
    new Set([
      ...DEFAULT_CATEGORIES,
      ...products.map((p) => p.category.trim()).filter(Boolean),
    ])
  );

  const toggleVariantOption = (opt: string) => {
    if (!editingProduct) return;
    const clean = opt.trim();
    if (!clean) return;
    const current = editingProduct.variants.filter((v) => v !== 'Standard');
    const exists = current.some((v) => v.toLowerCase() === clean.toLowerCase());
    const next = exists
      ? current.filter((v) => v.toLowerCase() !== clean.toLowerCase())
      : [...current, clean];
    setEditingProduct({
      ...editingProduct,
      variants: next.length > 0 ? next : ['Standard'],
    });
  };

  const applyVariantPreset = (preset: string[]) => {
    if (!editingProduct) return;
    setEditingProduct({ ...editingProduct, variants: [...preset] });
  };

  const handleAddCustomVariant = () => {
    if (!editingProduct) return;
    const parts = customVariantInput
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    if (parts.length === 0) return;
    const current = editingProduct.variants.filter((v) => v !== 'Standard');
    const merged = [...current];
    for (const part of parts) {
      if (!merged.some((v) => v.toLowerCase() === part.toLowerCase())) {
        merged.push(part);
      }
    }
    setEditingProduct({ ...editingProduct, variants: merged });
    setCustomVariantInput('');
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !editingProduct) return;
    setUploadingPhoto(true);
    setErrorMessage(null);
    try {
      const url = await uploadProductPhoto(file);
      setEditingProduct({ ...editingProduct, image: url });
      flashNotice(blobReady ? 'Uploaded to Vercel Blob storage.' : 'Photo loaded into preview.');
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Photo upload failed.');
    } finally {
      setUploadingPhoto(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProduct) return;
    setSavingProduct(true);
    setErrorMessage(null);
    try {
      const pendingCustom = customVariantInput
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      const baseVariants = editingProduct.variants.filter(
        (v) => !(pendingCustom.length > 0 && v === 'Standard')
      );
      const parsedVariants = Array.from(new Set([...baseVariants, ...pendingCustom])).filter(
        Boolean
      );
      const parsedDetails = detailsInput
        .split('\n')
        .map((d) => d.trim())
        .filter(Boolean);

      const saved = await upsertProduct({
        ...editingProduct,
        category: editingProduct.category.trim() || 'Home Essentials',
        variants: parsedVariants.length > 0 ? parsedVariants : ['Standard'],
        details: parsedDetails,
      });

      const exists = products.some((p) => p.id === saved.id);
      const next = exists
        ? products.map((p) => (p.id === saved.id ? saved : p))
        : [saved, ...products];

      onCatalogChange(next);
      setEditingProduct(null);
      flashNotice(exists ? `Updated "${saved.name}".` : `Published "${saved.name}" to storefront.`);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Could not save product.');
    } finally {
      setSavingProduct(false);
    }
  };

  const handleQuickToggle = async (product: Product, field: 'isDailyDeal' | 'inStock') => {
    try {
      const updated: Product =
        field === 'isDailyDeal'
          ? {
              ...product,
              isDailyDeal: !product.isDailyDeal,
              dealLabel: !product.isDailyDeal ? product.dealLabel || 'NEVORA DAILY DEAL' : undefined,
              compareAtPrice:
                !product.isDailyDeal && !product.compareAtPrice
                  ? Math.round(product.price * 1.2)
                  : product.compareAtPrice,
            }
          : { ...product, inStock: product.inStock === false };

      const saved = await upsertProduct(updated);
      onCatalogChange(products.map((p) => (p.id === saved.id ? saved : p)));
      flashNotice(
        field === 'isDailyDeal'
          ? `${saved.name} ${saved.isDailyDeal ? 'added to' : 'removed from'} Daily Deals.`
          : `${saved.name} marked ${saved.inStock ? 'In Stock' : 'Sold Out'}.`
      );
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Update failed.');
    }
  };

  const handleDeleteProduct = async (product: Product) => {
    if (!window.confirm(`Remove "${product.name}" from the NEVORA catalog?`)) return;
    try {
      await removeProduct(product.id);
      onCatalogChange(products.filter((p) => p.id !== product.id));
      flashNotice(`Removed "${product.name}".`);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Delete failed.');
    }
  };

  const handleSeedStarter = async () => {
    setSeeding(true);
    setErrorMessage(null);
    try {
      const loaded = await seedStarterCatalog();
      onCatalogChange(loaded);
      flashNotice(`Loaded ${loaded.length} starter NEVORA pieces into Neon Postgres.`);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Failed to seed starter catalog.');
    } finally {
      setSeeding(false);
    }
  };

  const handleOrderUpdate = async (
    orderId: string,
    updates: { paymentStatus?: PaymentStatus; fulfillmentStatus?: FulfillmentStatus }
  ) => {
    try {
      await updateOrderStatus(orderId, updates);
      setOrders((prev) => prev.map((o) => (o.id === orderId ? { ...o, ...updates } : o)));
      flashNotice('Order status updated.');
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Failed to update order.');
    }
  };

  const handleInquiryUpdate = async (id: string, status: InquiryStatus) => {
    try {
      await updateInquiryStatus(id, status);
      setInquiries((prev) => prev.map((i) => (i.id === id ? { ...i, status } : i)));
      flashNotice('Inquiry status updated.');
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Failed to update inquiry.');
    }
  };

  const handleDeleteReview = async (rev: ProductReview) => {
    try {
      await deleteProductReview(rev.id);
      setReviews((prev) => prev.filter((r) => r.id !== rev.id));
      flashNotice('Review removed.');
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Failed to remove review.');
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    try {
      const saved = await saveStoreSettings(settingsForm);
      onSettingsChange(saved);
      flashNotice('Storefront settings saved.');
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Could not save settings.');
    } finally {
      setSavingSettings(false);
    }
  };

  // ============================================================================
  // Loading / Passcode Auth Gate
  // ============================================================================
  if (authChecking) {
    return (
      <div className="min-h-screen bg-alabaster flex items-center justify-center">
        <p className="text-xs uppercase tracking-[0.22em] text-stone-500">
          Opening NEVORA Studio Admin…
        </p>
      </div>
    );
  }

  if (authMode === 'neon' && !isAuthed) {
    return (
      <div className="min-h-screen bg-alabaster flex flex-col items-center justify-center px-5 py-12">
        <div className="w-full max-w-md bg-porcelain border border-stone-200 p-8 sm:p-10 shadow-sm">
          <div className="text-center mb-8">
            <NevoraLogo size="md" />
            <p className="mt-4 text-[10px] uppercase tracking-[0.24em] text-gold-600 inline-flex items-center gap-1.5">
              <Lock className="w-3 h-3" />
              <span>Studio Administration</span>
            </p>
          </div>

          {!adminPasswordReady ? (
            <div className="p-4 bg-gold-100/70 border border-gold-300/70 text-xs text-stone-700 leading-relaxed mb-5">
              Set <code className="bg-porcelain px-1 py-0.5 border">ADMIN_PASSWORD</code> in{' '}
              <strong>Vercel → Project Settings → Environment Variables</strong> and redeploy to
              unlock Studio Admin.
            </div>
          ) : (
            <form onSubmit={handleSignIn} className="space-y-4">
              <div>
                <label className="block text-[10px] uppercase tracking-[0.18em] text-stone-500 mb-1.5">
                  Studio Passcode
                </label>
                <input
                  required
                  type="password"
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  placeholder="Enter admin password"
                  className="w-full bg-alabaster border border-stone-300 px-3.5 py-2.5 text-xs text-obsidian focus:outline-none focus:border-obsidian"
                />
              </div>

              {loginError && <p className="text-xs text-red-700">{loginError}</p>}

              <button
                type="submit"
                disabled={loginBusy}
                className="w-full h-12 bg-obsidian text-alabaster text-[11px] uppercase tracking-[0.22em] hover:bg-gold-600 transition-colors disabled:opacity-60"
              >
                {loginBusy ? 'Verifying…' : 'Enter Studio Admin'}
              </button>
            </form>
          )}

          <button
            type="button"
            onClick={onExitAdmin}
            className="mt-6 w-full text-center text-[11px] uppercase tracking-[0.18em] text-stone-500 hover:text-obsidian inline-flex items-center justify-center gap-1.5"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Storefront</span>
          </button>
        </div>
      </div>
    );
  }

  const totalRevenue = orders.reduce((s, o) => s + o.total, 0);
  const dailyDealsCount = products.filter((p) => p.isDailyDeal).length;
  const openOrdersCount = orders.filter(
    (o) => o.fulfillmentStatus !== 'delivered' && o.fulfillmentStatus !== 'cancelled'
  ).length;

  return (
    <div className="min-h-screen bg-alabaster text-obsidian flex flex-col">
      {/* Top Admin Bar */}
      <header className="sticky top-0 z-30 bg-obsidian text-alabaster border-b border-stone-800">
        <div className="mx-auto max-w-[1380px] px-5 sm:px-8 lg:px-12 py-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-5">
            <NevoraLogo variant="light" size="sm" />
            <div className="hidden sm:block h-6 w-px bg-stone-700" />
            <div className="hidden sm:block">
              <p className="text-[10px] uppercase tracking-[0.22em] text-gold-300">Studio Admin</p>
              <p className="text-[11px] text-stone-400">
                {authMode === 'neon'
                  ? `Vercel + Neon Postgres Live${blobReady ? ' · Blob Storage Active' : ''}`
                  : 'Interactive Demo Mode (Browser Storage)'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 sm:gap-5">
            <button
              type="button"
              onClick={onExitAdmin}
              className="px-4 py-2 border border-stone-700 text-[10px] uppercase tracking-[0.2em] text-alabaster hover:border-gold-400 hover:text-gold-200 transition-colors inline-flex items-center gap-1.5"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>View Storefront</span>
            </button>

            {authMode === 'neon' && (
              <button
                type="button"
                onClick={handleSignOut}
                className="p-2 text-stone-400 hover:text-alabaster transition-colors"
                title="Sign out"
                aria-label="Sign out"
              >
                <LogOut className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Demo mode banner */}
      {authMode === 'demo' && (
        <div className="bg-gold-100/80 border-b border-gold-300/60 px-5 py-2.5 text-center text-xs text-stone-800">
          <span className="font-medium text-obsidian">Interactive Admin Preview:</span> Changes save
          instantly in this browser so you can demo live. Attach <strong>Neon Postgres</strong> &amp;{' '}
          <strong>Vercel Blob</strong> in <strong>Vercel → Storage</strong> + set{' '}
          <code className="text-[11px] bg-porcelain px-1.5 py-0.5 border border-stone-200">
            ADMIN_PASSWORD
          </code>{' '}
          to go live across all devices.
        </div>
      )}

      <main className="flex-1 mx-auto w-full max-w-[1380px] px-5 sm:px-8 lg:px-12 py-8 sm:py-10">
        {/* KPI Overview Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6 mb-8">
          <div className="bg-porcelain border border-stone-200 p-5">
            <p className="text-[10px] uppercase tracking-[0.2em] text-stone-500">Catalog Pieces</p>
            <p className="mt-2 font-serif text-3xl text-obsidian">{products.length}</p>
            <p className="mt-1 text-[11px] text-gold-600">{dailyDealsCount} active Daily Deals</p>
          </div>
          <div className="bg-porcelain border border-stone-200 p-5">
            <p className="text-[10px] uppercase tracking-[0.2em] text-stone-500">Total Orders</p>
            <p className="mt-2 font-serif text-3xl text-obsidian">{orders.length}</p>
            <p className="mt-1 text-[11px] text-stone-500">{openOrdersCount} open for dispatch</p>
          </div>
          <div className="bg-porcelain border border-stone-200 p-5">
            <p className="text-[10px] uppercase tracking-[0.2em] text-stone-500">Order Volume</p>
            <p className="mt-2 font-serif text-3xl text-obsidian">{formatNaira(totalRevenue)}</p>
            <p className="mt-1 text-[11px] text-stone-500">Paystack &amp; WhatsApp combined</p>
          </div>
          <div className="bg-porcelain border border-stone-200 p-5">
            <p className="text-[10px] uppercase tracking-[0.2em] text-stone-500">Bespoke Requests</p>
            <p className="mt-2 font-serif text-3xl text-obsidian">{inquiries.length}</p>
            <p className="mt-1 text-[11px] text-stone-500">
              {inquiries.filter((i) => i.status === 'new').length} awaiting reply
            </p>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-stone-200 pb-4 mb-8">
          <div className="flex flex-wrap items-center gap-2 sm:gap-6">
            {[
              { id: 'products' as const, label: 'Products & Daily Deals', icon: Package },
              { id: 'orders' as const, label: `Orders (${orders.length})`, icon: ShoppingBag },
              { id: 'emails' as const, label: `Email Pushes (${emailContacts.length})`, icon: Mail },
              { id: 'reviews' as const, label: `Reviews (${reviews.length})`, icon: Star },
              { id: 'inquiries' as const, label: `Bespoke (${inquiries.length})`, icon: Sparkles },
              { id: 'settings' as const, label: 'Store Settings', icon: Settings },
            ].map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`inline-flex items-center gap-2 pb-2 text-[11px] uppercase tracking-[0.18em] border-b-2 transition-colors ${
                    active
                      ? 'border-gold-500 text-obsidian font-medium'
                      : 'border-transparent text-stone-500 hover:text-obsidian'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 stroke-[1.5]" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>

          {tab === 'products' && (
            <div className="flex items-center gap-2.5">
              {products.length === 0 && (
                <button
                  type="button"
                  disabled={seeding}
                  onClick={handleSeedStarter}
                  className="px-4 py-2.5 border border-obsidian text-obsidian text-[10px] uppercase tracking-[0.2em] hover:bg-stone-100 transition-colors inline-flex items-center gap-2"
                >
                  <Database className="w-3.5 h-3.5" />
                  <span>{seeding ? 'Loading…' : 'Load 8 Starter Pieces'}</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => openEditor()}
                className="px-5 py-2.5 bg-obsidian text-alabaster text-[10px] uppercase tracking-[0.2em] hover:bg-gold-600 transition-colors inline-flex items-center gap-2"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add New Product</span>
              </button>
            </div>
          )}
        </div>

        {/* Alerts */}
        {statusMessage && (
          <div className="mb-6 px-4 py-3 bg-obsidian text-alabaster text-xs flex items-center gap-2">
            <Check className="w-4 h-4 text-gold-300" />
            <span>{statusMessage}</span>
          </div>
        )}
        {errorMessage && (
          <div className="mb-6 px-4 py-3 bg-red-50 border border-red-200 text-red-800 text-xs">
            {errorMessage}
          </div>
        )}

        {/* ============================================================
            TAB 1: PRODUCTS & DAILY DEALS
        ============================================================ */}
        {tab === 'products' && (
          <div className="space-y-4">
            {products.length === 0 ? (
              <div className="bg-porcelain border border-stone-200 py-16 px-6 text-center">
                <Package className="w-7 h-7 stroke-[1.2] text-stone-400 mx-auto mb-3" />
                <p className="font-serif text-2xl text-obsidian">Your Neon catalog is ready</p>
                <p className="mt-1.5 text-xs text-stone-500 max-w-md mx-auto">
                  Start fresh by adding her first product, or import the 8 starter NEVORA pieces
                  in one click so she can edit them directly.
                </p>
                <div className="mt-6 flex flex-wrap justify-center gap-3">
                  <button
                    type="button"
                    disabled={seeding}
                    onClick={handleSeedStarter}
                    className="px-6 py-3 border border-obsidian text-obsidian text-[11px] uppercase tracking-[0.2em] hover:bg-stone-100 transition-colors"
                  >
                    {seeding ? 'Importing…' : 'Load 8 Starter Pieces'}
                  </button>
                  <button
                    type="button"
                    onClick={() => openEditor()}
                    className="px-7 py-3 bg-obsidian text-alabaster text-[11px] uppercase tracking-[0.2em] hover:bg-gold-600 transition-colors"
                  >
                    Add First Product
                  </button>
                </div>
              </div>
            ) : (
              products.map((product) => (
                <div
                  key={product.id}
                  className="bg-porcelain border border-stone-200 p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4"
                >
                  <div className="flex items-center gap-4 min-w-0">
                    <div className="w-16 h-16 sm:w-20 sm:h-20 bg-stone-100 shrink-0 overflow-hidden">
                      <img
                        src={product.image}
                        alt={product.name}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[10px] uppercase tracking-[0.16em] text-stone-500">
                          {product.category}
                        </span>
                        {product.isDailyDeal && (
                          <span className="px-2 py-0.5 bg-gold-100 text-gold-700 text-[9px] uppercase tracking-[0.16em] font-medium">
                            {product.dealLabel || 'Daily Deal'}
                          </span>
                        )}
                        {product.inStock === false && (
                          <span className="px-2 py-0.5 bg-obsidian text-alabaster text-[9px] uppercase tracking-[0.16em]">
                            Sold Out
                          </span>
                        )}
                      </div>
                      <h3 className="font-serif text-xl text-obsidian truncate mt-0.5">
                        {product.name}
                      </h3>
                      <div className="flex items-center gap-2.5 mt-1 text-xs">
                        <span className="font-medium text-obsidian">
                          {formatNaira(product.price)}
                        </span>
                        {product.compareAtPrice && product.compareAtPrice > product.price && (
                          <span className="text-stone-400 line-through">
                            {formatNaira(product.compareAtPrice)}
                          </span>
                        )}
                        <span className="text-stone-400">·</span>
                        <span className="text-stone-500 truncate">
                          {product.variants.join(', ')}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 sm:gap-2.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleQuickToggle(product, 'isDailyDeal')}
                      className={`px-3 py-2 text-[10px] uppercase tracking-[0.16em] border transition-colors inline-flex items-center gap-1.5 ${
                        product.isDailyDeal
                          ? 'border-gold-500 bg-gold-100/70 text-gold-700 font-medium'
                          : 'border-stone-300 text-stone-600 hover:border-obsidian'
                      }`}
                    >
                      <Tag className="w-3 h-3" />
                      <span>{product.isDailyDeal ? 'Daily Deal On' : 'Set Daily Deal'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleQuickToggle(product, 'inStock')}
                      className={`px-3 py-2 text-[10px] uppercase tracking-[0.16em] border transition-colors ${
                        product.inStock === false
                          ? 'border-obsidian bg-obsidian text-alabaster'
                          : 'border-stone-300 text-stone-600 hover:border-obsidian'
                      }`}
                    >
                      {product.inStock === false ? 'Mark In Stock' : 'Mark Sold Out'}
                    </button>

                    <button
                      type="button"
                      onClick={() => openEditor(product)}
                      className="p-2 border border-stone-300 text-stone-700 hover:border-obsidian hover:text-obsidian transition-colors"
                      aria-label={`Edit ${product.name}`}
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDeleteProduct(product)}
                      className="p-2 border border-stone-300 text-stone-500 hover:border-red-600 hover:text-red-600 transition-colors"
                      aria-label={`Delete ${product.name}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* ============================================================
            TAB 2: ORDERS
        ============================================================ */}
        {tab === 'orders' && (
          <div className="space-y-5">
            {orders.length === 0 ? (
              <div className="bg-porcelain border border-stone-200 py-16 px-6 text-center">
                <ShoppingBag className="w-7 h-7 stroke-[1.2] text-stone-400 mx-auto mb-3" />
                <p className="font-serif text-2xl text-obsidian">No orders yet</p>
                <p className="mt-1.5 text-xs text-stone-500 max-w-sm mx-auto">
                  Place a test order from the storefront checkout and it will appear here
                  instantly with its delivery zone and gift-wrapping card note.
                </p>
              </div>
            ) : (
              orders.map((order) => {
                const cleanPhone = order.customerPhone.replace(/[^\d]/g, '');
                const waText = encodeURIComponent(
                  `Hello ${order.customerName}, thank you for your NEVORA order ${order.orderRef}. Your curated pieces are being prepared at our Lagos studio!`
                );
                return (
                  <div key={order.id} className="bg-porcelain border border-stone-200 p-6">
                    <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4 pb-5 border-b border-stone-200">
                      <div>
                        <div className="flex flex-wrap items-center gap-2.5">
                          <span className="font-serif text-2xl text-obsidian">
                            {order.orderRef}
                          </span>
                          <span className="text-[10px] uppercase tracking-[0.16em] px-2.5 py-0.5 bg-stone-100 text-stone-700">
                            {order.paymentMethod === 'paystack' ? 'Paystack' : 'WhatsApp Concierge'}
                          </span>
                          <span className="text-xs text-stone-400">
                            {formatDate(order.createdAt)}
                          </span>
                        </div>
                        <p className="mt-1.5 text-xs text-stone-700">
                          <span className="font-medium text-obsidian">{order.customerName}</span> ·{' '}
                          {order.customerPhone} · {order.customerEmail}
                        </p>
                        <p className="mt-0.5 text-xs text-stone-500">
                          {order.deliveryZoneLabel}
                          {order.deliveryAddress ? ` — ${order.deliveryAddress}` : ''}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2.5">
                        <select
                          value={order.paymentStatus}
                          onChange={(e) =>
                            handleOrderUpdate(order.id, {
                              paymentStatus: e.target.value as PaymentStatus,
                            })
                          }
                          className="bg-alabaster border border-stone-300 px-3 py-2 text-[10px] uppercase tracking-[0.16em] text-obsidian"
                          aria-label="Payment status"
                        >
                          <option value="pending">Payment: Pending</option>
                          <option value="paid">Payment: Paid</option>
                          <option value="refunded">Payment: Refunded</option>
                        </select>

                        <select
                          value={order.fulfillmentStatus}
                          onChange={(e) =>
                            handleOrderUpdate(order.id, {
                              fulfillmentStatus: e.target.value as FulfillmentStatus,
                            })
                          }
                          className="bg-obsidian text-alabaster px-3 py-2 text-[10px] uppercase tracking-[0.16em]"
                          aria-label="Fulfillment status"
                        >
                          <option value="pending">Status: Pending</option>
                          <option value="confirmed">Status: Confirmed</option>
                          <option value="dispatched">Status: Dispatched</option>
                          <option value="delivered">Status: Delivered</option>
                          <option value="cancelled">Status: Cancelled</option>
                        </select>

                        {cleanPhone && (
                          <a
                            href={`https://wa.me/${cleanPhone}?text=${waText}`}
                            target="_blank"
                            rel="noreferrer"
                            className="px-3.5 py-2 border border-gold-500 text-gold-700 hover:bg-gold-100/60 transition-colors text-[10px] uppercase tracking-[0.16em] inline-flex items-center gap-1.5"
                          >
                            <MessageCircle className="w-3.5 h-3.5" />
                            <span>WhatsApp Client</span>
                          </a>
                        )}
                      </div>
                    </div>

                    <div className="pt-4 grid grid-cols-1 md:grid-cols-12 gap-5">
                      <div className="md:col-span-8 space-y-2.5">
                        {order.items.map((item, idx) => (
                          <div
                            key={`${order.id}-${idx}`}
                            className="flex items-center justify-between text-xs"
                          >
                            <span className="text-stone-700">
                              <span className="text-obsidian font-medium">{item.name}</span> (
                              {item.variant}) × {item.quantity}
                            </span>
                            <span className="text-obsidian">
                              {formatNaira(item.unitPrice * item.quantity)}
                            </span>
                          </div>
                        ))}
                        {order.giftWrap && (
                          <div className="mt-3 p-3 bg-alabaster border border-gold-300/60 text-xs flex items-start gap-2">
                            <Gift className="w-4 h-4 text-gold-600 shrink-0 mt-0.5" />
                            <div>
                              <span className="font-medium text-obsidian">
                                Complimentary Gift Wrapping Requested
                              </span>
                              {order.giftNote && (
                                <p className="italic text-stone-600 mt-0.5">“{order.giftNote}”</p>
                              )}
                            </div>
                          </div>
                        )}
                      </div>

                      <div className="md:col-span-4 md:border-l border-stone-200 md:pl-5 text-xs space-y-1.5">
                        <div className="flex justify-between text-stone-500">
                          <span>Subtotal</span>
                          <span>{formatNaira(order.subtotal)}</span>
                        </div>
                        <div className="flex justify-between text-stone-500">
                          <span>Delivery</span>
                          <span>
                            {order.shippingFee === 0
                              ? 'Complimentary'
                              : formatNaira(order.shippingFee)}
                          </span>
                        </div>
                        <div className="flex justify-between pt-2 border-t border-stone-200 text-sm font-medium text-obsidian">
                          <span>Total</span>
                          <span>{formatNaira(order.total)}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}

        {/* ============================================================
            TAB 3: EMAIL PUSHES & CAMPAIGNS
        ============================================================ */}
        {tab === 'emails' && (
          <EmailBroadcastTab
            products={products}
            emailDomain={settings.emailDomain}
            emailConfigured={emailConfigured}
            fromAddress={emailFromAddress}
            contacts={emailContacts}
            campaigns={emailCampaigns}
            onRefresh={loadEmailStudio}
            onNotice={flashNotice}
            onError={(msg) => setErrorMessage(msg)}
          />
        )}

        {/* ============================================================
            TAB 4: CUSTOMER REVIEWS MODERATION
        ============================================================ */}
        {tab === 'reviews' && (
          <div className="space-y-4">
            {reviews.length === 0 ? (
              <div className="bg-porcelain border border-stone-200 py-16 px-6 text-center">
                <Star className="w-7 h-7 stroke-[1.2] text-stone-400 mx-auto mb-3" />
                <p className="font-serif text-2xl text-obsidian">No written reviews yet</p>
                <p className="mt-1.5 text-xs text-stone-500">
                  Client ratings and written reviews posted on product pages appear here for
                  moderation.
                </p>
              </div>
            ) : (
              reviews.map((rev) => (
                <div
                  key={rev.id}
                  className="bg-porcelain border border-stone-200 p-5 flex flex-col sm:flex-row sm:items-start justify-between gap-4"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="font-serif text-xl text-obsidian">{rev.reviewerName}</span>
                      <span className="text-[10px] uppercase tracking-[0.16em] px-2 py-0.5 bg-stone-100 text-stone-700">
                        {rev.productName || rev.productId}
                      </span>
                      <span className="inline-flex items-center gap-0.5">
                        {[1, 2, 3, 4, 5].map((i) => (
                          <Star
                            key={i}
                            className={`w-3 h-3 ${
                              i <= rev.rating ? 'fill-obsidian text-obsidian' : 'text-stone-300'
                            }`}
                          />
                        ))}
                      </span>
                    </div>
                    <p className="mt-1.5 text-xs text-stone-700 leading-relaxed">{rev.comment}</p>
                    <p className="mt-1 text-[11px] text-stone-400">
                      {rev.reviewerLocation} · {formatDate(rev.createdAt)}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleDeleteReview(rev)}
                    className="p-2 border border-stone-300 text-stone-500 hover:border-red-600 hover:text-red-600 transition-colors shrink-0 self-start"
                    title="Remove review"
                    aria-label="Remove review"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))
            )}
          </div>
        )}

        {/* ============================================================
            TAB 5: BESPOKE INQUIRIES
        ============================================================ */}
        {tab === 'inquiries' && (
          <div className="space-y-4">
            {inquiries.length === 0 ? (
              <div className="bg-porcelain border border-stone-200 py-16 px-6 text-center">
                <Sparkles className="w-7 h-7 stroke-[1.2] text-stone-400 mx-auto mb-3" />
                <p className="font-serif text-2xl text-obsidian">No bespoke inquiries yet</p>
                <p className="mt-1.5 text-xs text-stone-500">
                  Corporate hampers, wedding favours, and event inquiries submitted on the site
                  appear here.
                </p>
              </div>
            ) : (
              inquiries.map((inq) => (
                <div
                  key={inq.id}
                  className="bg-porcelain border border-stone-200 p-5 flex flex-col sm:flex-row sm:items-start justify-between gap-4"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2.5">
                      <h3 className="font-serif text-xl text-obsidian">{inq.name}</h3>
                      <span className="text-[10px] uppercase tracking-[0.16em] px-2 py-0.5 bg-stone-100 text-stone-700">
                        {inq.occasion}
                      </span>
                      <span className="text-xs text-stone-400">{formatDate(inq.createdAt)}</span>
                    </div>
                    <p className="mt-1 text-xs text-gold-700">
                      {inq.contact} · Est. {inq.quantity}
                    </p>
                    {inq.notes && (
                      <p className="mt-2 text-xs text-stone-600 leading-relaxed max-w-2xl">
                        {inq.notes}
                      </p>
                    )}
                  </div>

                  <select
                    value={inq.status}
                    onChange={(e) => handleInquiryUpdate(inq.id, e.target.value as InquiryStatus)}
                    className="bg-alabaster border border-stone-300 px-3 py-2 text-[10px] uppercase tracking-[0.16em] text-obsidian shrink-0"
                  >
                    <option value="new">New</option>
                    <option value="contacted">Contacted</option>
                    <option value="booked">Booked</option>
                    <option value="archived">Archived</option>
                  </select>
                </div>
              ))
            )}
          </div>
        )}

        {/* ============================================================
            TAB 4: STORE SETTINGS
        ============================================================ */}
        {tab === 'settings' && (
          <form
            onSubmit={handleSaveSettings}
            className="max-w-2xl bg-porcelain border border-stone-200 p-6 sm:p-8 space-y-6"
          >
            <div>
              <h3 className="font-serif text-2xl text-obsidian">
                Storefront &amp; Delivery Settings
              </h3>
              <p className="mt-1 text-xs text-stone-500">
                Update announcement banner copy, WhatsApp concierge contact, and Lagos delivery
                pricing live without code changes.
              </p>
            </div>

            <div>
              <label className="block text-[10px] uppercase tracking-[0.18em] text-stone-500 mb-1.5">
                Top Announcement Ribbon
              </label>
              <input
                type="text"
                value={settingsForm.announcementText}
                onChange={(e) =>
                  setSettingsForm({ ...settingsForm, announcementText: e.target.value })
                }
                className="w-full bg-alabaster border border-stone-300 px-3.5 py-2.5 text-xs text-obsidian focus:outline-none focus:border-obsidian"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-[10px] uppercase tracking-[0.18em] text-stone-500 mb-1.5">
                  Brand Email Domain
                </label>
                <input
                  type="text"
                  placeholder="nevoradailyfinds.com"
                  value={settingsForm.emailDomain}
                  onChange={(e) =>
                    setSettingsForm({ ...settingsForm, emailDomain: e.target.value })
                  }
                  className="w-full bg-alabaster border border-stone-300 px-3.5 py-2.5 text-xs text-obsidian focus:outline-none focus:border-obsidian"
                />
                <p className="mt-1 text-[10px] text-stone-400">
                  Powers info@, help@, orders@ &amp; concierge@ across the site
                </p>
              </div>
              <div>
                <label className="block text-[10px] uppercase tracking-[0.18em] text-stone-500 mb-1.5">
                  WhatsApp Concierge Number
                </label>
                <input
                  type="text"
                  placeholder="2348090000000"
                  value={settingsForm.whatsappNumber}
                  onChange={(e) =>
                    setSettingsForm({ ...settingsForm, whatsappNumber: e.target.value })
                  }
                  className="w-full bg-alabaster border border-stone-300 px-3.5 py-2.5 text-xs text-obsidian focus:outline-none focus:border-obsidian"
                />
                <p className="mt-1 text-[10px] text-stone-400">
                  International format without + (e.g. 2348091234567)
                </p>
              </div>
            </div>

            <div>
              <label className="block text-[10px] uppercase tracking-[0.18em] text-stone-500 mb-1.5">
                Free Lagos Island Delivery Above (₦)
              </label>
              <input
                type="number"
                min={0}
                value={settingsForm.freeDeliveryThreshold}
                onChange={(e) =>
                  setSettingsForm({
                    ...settingsForm,
                    freeDeliveryThreshold: Number(e.target.value) || 0,
                  })
                }
                className="w-full bg-alabaster border border-stone-300 px-3.5 py-2.5 text-xs text-obsidian focus:outline-none focus:border-obsidian"
              />
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-2 border-t border-stone-200">
              <div>
                <label className="block text-[10px] uppercase tracking-[0.16em] text-stone-500 mb-1.5">
                  Lagos Island (₦)
                </label>
                <input
                  type="number"
                  min={0}
                  value={settingsForm.islandFee}
                  onChange={(e) =>
                    setSettingsForm({ ...settingsForm, islandFee: Number(e.target.value) || 0 })
                  }
                  className="w-full bg-alabaster border border-stone-300 px-3 py-2 text-xs text-obsidian"
                />
              </div>
              <div>
                <label className="block text-[10px] uppercase tracking-[0.16em] text-stone-500 mb-1.5">
                  Lekki Axis (₦)
                </label>
                <input
                  type="number"
                  min={0}
                  value={settingsForm.lekkiFee}
                  onChange={(e) =>
                    setSettingsForm({ ...settingsForm, lekkiFee: Number(e.target.value) || 0 })
                  }
                  className="w-full bg-alabaster border border-stone-300 px-3 py-2 text-xs text-obsidian"
                />
              </div>
              <div>
                <label className="block text-[10px] uppercase tracking-[0.16em] text-stone-500 mb-1.5">
                  Mainland (₦)
                </label>
                <input
                  type="number"
                  min={0}
                  value={settingsForm.mainlandFee}
                  onChange={(e) =>
                    setSettingsForm({ ...settingsForm, mainlandFee: Number(e.target.value) || 0 })
                  }
                  className="w-full bg-alabaster border border-stone-300 px-3 py-2 text-xs text-obsidian"
                />
              </div>
              <div>
                <label className="block text-[10px] uppercase tracking-[0.16em] text-stone-500 mb-1.5">
                  Nationwide (₦)
                </label>
                <input
                  type="number"
                  min={0}
                  value={settingsForm.nationwideFee}
                  onChange={(e) =>
                    setSettingsForm({
                      ...settingsForm,
                      nationwideFee: Number(e.target.value) || 0,
                    })
                  }
                  className="w-full bg-alabaster border border-stone-300 px-3 py-2 text-xs text-obsidian"
                />
              </div>
            </div>

            <div className="p-4 bg-alabaster border border-stone-200 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div>
                <p className="text-[10px] uppercase tracking-[0.16em] text-stone-400">
                  Neon Postgres &amp; Blob
                </p>
                <p className="mt-1 font-medium text-obsidian">
                  {authMode === 'neon' ? 'Connected Live' : 'Demo Mode'}
                </p>
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-[0.16em] text-stone-400">
                  Paystack Checkout
                </p>
                <p className="mt-1 font-medium text-obsidian">
                  {paystackReady ? 'Live (PAYSTACK_SECRET_KEY set)' : 'Pending PAYSTACK_SECRET_KEY'}
                </p>
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-[0.16em] text-stone-400">
                  Resend Email Pushes
                </p>
                <p className="mt-1 font-medium text-obsidian">
                  {emailConfigured ? 'Live (RESEND_API_KEY set)' : 'Pending RESEND_API_KEY'}
                </p>
              </div>
            </div>

            <button
              type="submit"
              disabled={savingSettings}
              className="px-8 py-3.5 bg-obsidian text-alabaster text-[11px] uppercase tracking-[0.22em] hover:bg-gold-600 transition-colors disabled:opacity-60"
            >
              {savingSettings ? 'Saving Settings…' : 'Save Storefront Settings'}
            </button>
          </form>
        )}
      </main>

      {/* ============================================================
          ADD / EDIT PRODUCT MODAL
      ============================================================ */}
      {editingProduct && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-obsidian/60 backdrop-blur-[2px] p-0 sm:p-6"
          onClick={() => setEditingProduct(null)}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="w-full max-w-2xl max-h-[100vh] sm:max-h-[92vh] overflow-y-auto bg-alabaster border border-stone-200 p-6 sm:p-8 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-4 border-b border-stone-200 mb-6">
              <div>
                <p className="text-[10px] uppercase tracking-[0.22em] text-gold-600">
                  Catalog Studio
                </p>
                <h3 className="font-serif text-3xl text-obsidian mt-0.5">
                  {editingProduct.id ? 'Edit Product' : 'Add New Product'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setEditingProduct(null)}
                className="p-2 text-stone-500 hover:text-obsidian"
                aria-label="Close editor"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveProduct} className="space-y-5">
              {/* Photo Upload + Preview */}
              <div className="flex flex-col sm:flex-row gap-5 items-start">
                <div className="w-28 h-28 bg-stone-100 border border-stone-200 overflow-hidden shrink-0">
                  <img
                    src={editingProduct.image || '/images/hero-editorial.jpg'}
                    alt="Preview"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="flex-1 w-full space-y-2.5">
                  <label className="block text-[10px] uppercase tracking-[0.18em] text-stone-500">
                    Product Photo {blobReady ? '(Vercel Blob)' : ''}
                  </label>
                  <div className="flex flex-wrap gap-2.5">
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handlePhotoUpload}
                      className="hidden"
                    />
                    <button
                      type="button"
                      disabled={uploadingPhoto}
                      onClick={() => fileInputRef.current?.click()}
                      className="px-4 py-2 bg-obsidian text-alabaster text-[10px] uppercase tracking-[0.18em] hover:bg-gold-600 transition-colors inline-flex items-center gap-2"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      <span>{uploadingPhoto ? 'Uploading…' : 'Upload from Phone / Device'}</span>
                    </button>
                  </div>
                  <input
                    type="text"
                    value={editingProduct.image}
                    onChange={(e) =>
                      setEditingProduct({ ...editingProduct, image: e.target.value })
                    }
                    placeholder="/images/prod-candle.jpg or https://..."
                    className="w-full bg-porcelain border border-stone-300 px-3 py-2 text-xs text-obsidian"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] uppercase tracking-[0.18em] text-stone-500 mb-1.5">
                    Product Title *
                  </label>
                  <input
                    required
                    type="text"
                    value={editingProduct.name}
                    onChange={(e) =>
                      setEditingProduct({ ...editingProduct, name: e.target.value })
                    }
                    placeholder="Solis Ribbed Amber Candle"
                    className="w-full bg-porcelain border border-stone-300 px-3.5 py-2.5 text-xs text-obsidian"
                  />
                </div>

                <div>
                  <label className="block text-[10px] uppercase tracking-[0.18em] text-stone-500 mb-1.5">
                    Category (Type Any or Pick Below) *
                  </label>
                  <input
                    required
                    type="text"
                    value={editingProduct.category}
                    onChange={(e) =>
                      setEditingProduct({
                        ...editingProduct,
                        category: e.target.value,
                      })
                    }
                    placeholder="e.g. Home Essentials, Apparel, Fragrance..."
                    className="w-full bg-porcelain border border-stone-300 px-3.5 py-2.5 text-xs text-obsidian focus:outline-none focus:border-obsidian"
                  />
                </div>
              </div>

              {/* Quick-pick Category Chips */}
              <div className="flex flex-wrap gap-1.5 -mt-2">
                {categorySuggestions.map((cat) => {
                  const active =
                    editingProduct.category.trim().toLowerCase() === cat.toLowerCase();
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setEditingProduct({ ...editingProduct, category: cat })}
                      className={`px-2.5 py-1 text-[10px] uppercase tracking-[0.14em] border transition-colors ${
                        active
                          ? 'border-obsidian bg-obsidian text-alabaster'
                          : 'border-stone-200 bg-porcelain text-stone-600 hover:border-obsidian hover:text-obsidian'
                      }`}
                    >
                      {cat}
                    </button>
                  );
                })}
              </div>

              <div>
                <label className="block text-[10px] uppercase tracking-[0.18em] text-stone-500 mb-1.5">
                  Short Subtitle
                </label>
                <input
                  type="text"
                  value={editingProduct.subtitle}
                  onChange={(e) =>
                    setEditingProduct({ ...editingProduct, subtitle: e.target.value })
                  }
                  placeholder="Cedarwood, White Fig & Warm Amber"
                  className="w-full bg-porcelain border border-stone-300 px-3.5 py-2.5 text-xs text-obsidian"
                />
              </div>

              {/* Pricing & Daily Deal Control */}
              <div className="p-4 bg-porcelain border border-stone-200 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[10px] uppercase tracking-[0.18em] text-stone-500 mb-1.5">
                      Selling Price (₦) *
                    </label>
                    <input
                      required
                      type="number"
                      min={0}
                      value={editingProduct.price}
                      onChange={(e) =>
                        setEditingProduct({
                          ...editingProduct,
                          price: Number(e.target.value) || 0,
                        })
                      }
                      className="w-full bg-alabaster border border-stone-300 px-3.5 py-2.5 text-xs text-obsidian"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] uppercase tracking-[0.18em] text-stone-500 mb-1.5">
                      Compare-At Price (₦)
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={editingProduct.compareAtPrice ?? ''}
                      onChange={(e) =>
                        setEditingProduct({
                          ...editingProduct,
                          compareAtPrice: e.target.value ? Number(e.target.value) : undefined,
                        })
                      }
                      placeholder="31000"
                      className="w-full bg-alabaster border border-stone-300 px-3.5 py-2.5 text-xs text-obsidian"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-stone-200/80">
                  <label className="inline-flex items-center gap-2.5 text-xs text-obsidian cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(editingProduct.isDailyDeal)}
                      onChange={(e) =>
                        setEditingProduct({
                          ...editingProduct,
                          isDailyDeal: e.target.checked,
                          dealLabel: e.target.checked
                            ? editingProduct.dealLabel || 'NEVORA DAILY DEAL'
                            : undefined,
                        })
                      }
                      className="accent-obsidian"
                    />
                    <span className="font-medium">Feature in Today&apos;s Daily Deals</span>
                  </label>

                  <label className="inline-flex items-center gap-2.5 text-xs text-obsidian cursor-pointer">
                    <input
                      type="checkbox"
                      checked={editingProduct.inStock !== false}
                      onChange={(e) =>
                        setEditingProduct({ ...editingProduct, inStock: e.target.checked })
                      }
                      className="accent-obsidian"
                    />
                    <span>In Stock</span>
                  </label>
                </div>

                {editingProduct.isDailyDeal && (
                  <div>
                    <label className="block text-[10px] uppercase tracking-[0.18em] text-stone-500 mb-1.5">
                      Deal Badge Label
                    </label>
                    <input
                      type="text"
                      value={editingProduct.dealLabel || 'NEVORA DAILY DEAL'}
                      onChange={(e) =>
                        setEditingProduct({ ...editingProduct, dealLabel: e.target.value })
                      }
                      className="w-full bg-alabaster border border-stone-300 px-3 py-2 text-xs text-obsidian"
                    />
                  </div>
                )}
              </div>

              {/* Interactive Sizes & Options Builder */}
              <div className="p-4 bg-porcelain border border-stone-200 space-y-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="block text-[10px] uppercase tracking-[0.18em] text-stone-600 font-medium">
                    Sizes &amp; Options (Shown on Product Card)
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    {[
                      { label: 'S–XL', values: ['S', 'M', 'L', 'XL'] },
                      { label: 'XS–XXL', values: ['XS', 'S', 'M', 'L', 'XL', 'XXL'] },
                      { label: 'Sm / Md / Lg', values: ['Small', 'Medium', 'Large'] },
                      { label: 'Set of 4 / 6', values: ['Set of 4', 'Set of 6'] },
                    ].map((preset) => (
                      <button
                        key={preset.label}
                        type="button"
                        onClick={() => applyVariantPreset(preset.values)}
                        className="px-2 py-0.5 text-[9px] uppercase tracking-[0.14em] border border-stone-300 text-stone-600 hover:border-obsidian hover:text-obsidian transition-colors"
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Quick toggle size buttons */}
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[10px] text-stone-400 mr-1">Quick sizes:</span>
                  {['XS', 'S', 'M', 'L', 'XL', 'XXL', 'One Size'].map((sz) => {
                    const selected = editingProduct.variants.some(
                      (v) => v.toLowerCase() === sz.toLowerCase()
                    );
                    return (
                      <button
                        key={sz}
                        type="button"
                        onClick={() => toggleVariantOption(sz)}
                        className={`min-w-[34px] px-2.5 py-1 text-[11px] border transition-colors ${
                          selected
                            ? 'border-obsidian bg-obsidian text-alabaster font-medium'
                            : 'border-stone-200 bg-alabaster text-stone-700 hover:border-obsidian'
                        }`}
                      >
                        {sz}
                      </button>
                    );
                  })}
                </div>

                {/* Active Sizes / Options Pills */}
                <div className="flex flex-wrap gap-2 pt-1">
                  {editingProduct.variants.map((v) => (
                    <span
                      key={v}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-alabaster border border-stone-300 text-xs text-obsidian"
                    >
                      <span>{v}</span>
                      {editingProduct.variants.length > 1 && (
                        <button
                          type="button"
                          onClick={() => toggleVariantOption(v)}
                          className="text-stone-400 hover:text-obsidian"
                          aria-label={`Remove ${v}`}
                        >
                          <X className="w-3 h-3" />
                        </button>
                      )}
                    </span>
                  ))}
                </div>

                {/* Custom Option Input */}
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={customVariantInput}
                    onChange={(e) => setCustomVariantInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddCustomVariant();
                      }
                    }}
                    placeholder="Add custom size, colour, or pack (e.g. 280g, Gold, 3XL)..."
                    className="flex-1 bg-alabaster border border-stone-300 px-3 py-2 text-xs text-obsidian focus:outline-none focus:border-obsidian"
                  />
                  <button
                    type="button"
                    onClick={handleAddCustomVariant}
                    className="px-4 py-2 border border-obsidian text-obsidian text-[10px] uppercase tracking-[0.18em] hover:bg-obsidian hover:text-alabaster transition-colors shrink-0"
                  >
                    + Add
                  </button>
                </div>
              </div>

              {/* Social Proof, Ratings & Stock Scarcity (Shown on Product Card) */}
              <div className="p-4 bg-porcelain border border-stone-200 space-y-3">
                <p className="text-[10px] uppercase tracking-[0.18em] text-stone-600 font-medium">
                  Card Ratings, Sales &amp; Low-Stock Counter
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div>
                    <label className="block text-[10px] uppercase tracking-[0.14em] text-stone-500 mb-1">
                      Stock Left
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={editingProduct.stockCount ?? ''}
                      onChange={(e) =>
                        setEditingProduct({
                          ...editingProduct,
                          stockCount: e.target.value ? Number(e.target.value) : undefined,
                        })
                      }
                      placeholder="e.g. 7"
                      className="w-full bg-alabaster border border-stone-300 px-3 py-2 text-xs text-obsidian"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] uppercase tracking-[0.14em] text-stone-500 mb-1">
                      Sold Count
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={editingProduct.soldCount ?? 0}
                      onChange={(e) =>
                        setEditingProduct({
                          ...editingProduct,
                          soldCount: Number(e.target.value) || 0,
                        })
                      }
                      className="w-full bg-alabaster border border-stone-300 px-3 py-2 text-xs text-obsidian"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] uppercase tracking-[0.14em] text-stone-500 mb-1">
                      Rating (1–5)
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={5}
                      step={0.1}
                      value={editingProduct.rating ?? 4.9}
                      onChange={(e) =>
                        setEditingProduct({
                          ...editingProduct,
                          rating: Math.min(5, Math.max(1, Number(e.target.value) || 4.9)),
                        })
                      }
                      className="w-full bg-alabaster border border-stone-300 px-3 py-2 text-xs text-obsidian"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] uppercase tracking-[0.14em] text-stone-500 mb-1">
                      Reviews
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={editingProduct.reviewCount ?? 0}
                      onChange={(e) =>
                        setEditingProduct({
                          ...editingProduct,
                          reviewCount: Number(e.target.value) || 0,
                        })
                      }
                      className="w-full bg-alabaster border border-stone-300 px-3 py-2 text-xs text-obsidian"
                    />
                  </div>
                </div>
                <p className="text-[10px] text-stone-400">
                  Tip: Setting Stock Left to 1–12 displays &ldquo;ONLY X LEFT&rdquo; on the card.
                </p>
              </div>

              <div>
                <label className="block text-[10px] uppercase tracking-[0.18em] text-stone-500 mb-1.5">
                  Dimensions / Sizing Notes
                </label>
                <input
                  type="text"
                  value={editingProduct.dimensions}
                  onChange={(e) =>
                    setEditingProduct({ ...editingProduct, dimensions: e.target.value })
                  }
                  placeholder="8.8 cm × 11 cm · True to size"
                  className="w-full bg-porcelain border border-stone-300 px-3.5 py-2.5 text-xs text-obsidian"
                />
              </div>

              <div>
                <label className="block text-[10px] uppercase tracking-[0.18em] text-stone-500 mb-1.5">
                  Description
                </label>
                <textarea
                  rows={3}
                  value={editingProduct.description}
                  onChange={(e) =>
                    setEditingProduct({ ...editingProduct, description: e.target.value })
                  }
                  className="w-full bg-porcelain border border-stone-300 px-3.5 py-2.5 text-xs text-obsidian resize-none"
                />
              </div>

              <div>
                <label className="block text-[10px] uppercase tracking-[0.18em] text-stone-500 mb-1.5">
                  Bullet Highlights (one per line)
                </label>
                <textarea
                  rows={3}
                  value={detailsInput}
                  onChange={(e) => setDetailsInput(e.target.value)}
                  className="w-full bg-porcelain border border-stone-300 px-3.5 py-2.5 text-xs text-obsidian resize-none"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-stone-200">
                <button
                  type="button"
                  onClick={() => setEditingProduct(null)}
                  className="px-6 py-3 border border-stone-300 text-[11px] uppercase tracking-[0.18em] text-stone-600 hover:border-obsidian hover:text-obsidian"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingProduct}
                  className="px-8 py-3 bg-obsidian text-alabaster text-[11px] uppercase tracking-[0.22em] hover:bg-gold-600 transition-colors disabled:opacity-60"
                >
                  {savingProduct ? 'Saving…' : 'Save & Publish'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
