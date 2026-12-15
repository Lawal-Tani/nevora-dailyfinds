import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  Clock,
  Instagram,
  MapPin,
  Minus,
  Plus,
  SlidersHorizontal,
} from 'lucide-react';
import {
  CURATED_WORLDS,
  Category,
  PRODUCTS,
  Product,
} from './data/products';
import {
  DEFAULT_STORE_SETTINGS,
  StoreOrder,
  StoreSettings,
  fetchCatalog,
  fetchStoreSettings,
  subscribeNewsletter,
  verifyPaystackOrder,
} from './lib/storeApi';
import { Header } from './components/Header';
import { NevoraEmblem, NevoraLogo } from './components/NevoraLogo';
import { ProductCard } from './components/ProductCard';
import { ProductModal } from './components/ProductModal';
import { CartDrawer, CartItem } from './components/CartDrawer';
import { CheckoutModal } from './components/CheckoutModal';
import { SearchOverlay } from './components/SearchOverlay';
import { BespokeModal } from './components/BespokeModal';
import { TrackOrderModal } from './components/TrackOrderModal';
import { AdminDashboard } from './components/AdminDashboard';

type SortOption = 'featured' | 'deals-first' | 'price-asc' | 'price-desc' | 'alpha-asc';
type PriceBand = 'all' | 'under-40' | '40-70' | 'over-70';

function useMidnightCountdown() {
  const getTimeLeft = () => {
    const now = new Date();
    const midnight = new Date(now);
    midnight.setHours(24, 0, 0, 0);
    const diff = Math.max(0, Math.floor((midnight.getTime() - now.getTime()) / 1000));
    const hrs = String(Math.floor(diff / 3600)).padStart(2, '0');
    const mins = String(Math.floor((diff % 3600) / 60)).padStart(2, '0');
    const secs = String(diff % 60).padStart(2, '0');
    return `${hrs}h : ${mins}m : ${secs}s`;
  };

  const [timeLeft, setTimeLeft] = useState(getTimeLeft);
  useEffect(() => {
    const id = setInterval(() => setTimeLeft(getTimeLeft()), 1000);
    return () => clearInterval(id);
  }, []);
  return timeLeft;
}

export default function App() {
  const [isAdminRoute, setIsAdminRoute] = useState<boolean>(() =>
    window.location.pathname.startsWith('/admin')
  );
  const [catalog, setCatalog] = useState<Product[]>(PRODUCTS);
  const [storeSettings, setStoreSettings] = useState<StoreSettings>(DEFAULT_STORE_SETTINGS);
  const [activeCategory, setActiveCategory] = useState<Category>('All');
  const [dealsOnly, setDealsOnly] = useState(false);
  const [priceBand, setPriceBand] = useState<PriceBand>('all');
  const [sortBy, setSortBy] = useState<SortOption>('featured');
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [openReviewDirectly, setOpenReviewDirectly] = useState(false);
  const [cartItems, setCartItems] = useState<CartItem[]>(() => {
    try {
      const raw = localStorage.getItem('nevora_bag_v1');
      return raw ? (JSON.parse(raw) as CartItem[]) : [];
    } catch {
      return [];
    }
  });
  const [bagOpen, setBagOpen] = useState(false);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [verifiedCheckoutOrder, setVerifiedCheckoutOrder] = useState<StoreOrder | null>(null);
  const [trackOrderOpen, setTrackOrderOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [savedIds, setSavedIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem('nevora_saved_v1');
      return raw ? (JSON.parse(raw) as string[]) : [];
    } catch {
      return [];
    }
  });
  const [showingSavedOnly, setShowingSavedOnly] = useState(false);
  const [giftWrap, setGiftWrap] = useState<boolean>(() => {
    try {
      const raw = localStorage.getItem('nevora_gift_wrap_v1');
      return raw === null ? true : JSON.parse(raw) === true;
    } catch {
      return true;
    }
  });
  const [giftNote, setGiftNote] = useState<string>(() => {
    try {
      return localStorage.getItem('nevora_gift_note_v1') || '';
    } catch {
      return '';
    }
  });
  const [bespokeOpen, setBespokeOpen] = useState(false);
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [newsletterJoined, setNewsletterJoined] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  // Accordion state for the clean left Filter By sidebar
  const [openFacets, setOpenFacets] = useState({
    category: true,
    offers: true,
    price: false,
  });

  const countdown = useMidnightCountdown();

  const navigateRoute = (path: '/' | '/admin') => {
    window.history.pushState({}, '', path);
    setIsAdminRoute(path.startsWith('/admin'));
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [isAdminRoute]);

  useEffect(() => {
    const onPopState = () => {
      setIsAdminRoute(window.location.pathname.startsWith('/admin'));
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem('nevora_bag_v1', JSON.stringify(cartItems));
    } catch {
      // Ignore storage errors
    }
  }, [cartItems]);

  useEffect(() => {
    try {
      localStorage.setItem('nevora_saved_v1', JSON.stringify(savedIds));
    } catch {
      // Ignore storage errors
    }
  }, [savedIds]);

  useEffect(() => {
    try {
      localStorage.setItem('nevora_gift_wrap_v1', JSON.stringify(giftWrap));
      localStorage.setItem('nevora_gift_note_v1', giftNote);
    } catch {
      // Ignore storage errors
    }
  }, [giftWrap, giftNote]);

  const refreshLiveCatalog = () => {
    fetchCatalog()
      .then(({ products: loadedProducts }) => {
        if (loadedProducts.length > 0) {
          setCatalog(loadedProducts);
        }
      })
      .catch(() => {});
  };

  useEffect(() => {
    let active = true;
    Promise.all([fetchCatalog(), fetchStoreSettings()])
      .then(([{ products: loadedProducts }, loadedSettings]) => {
        if (!active) return;
        if (loadedProducts.length > 0) {
          setCatalog(loadedProducts);
        }
        setStoreSettings(loadedSettings);
      })
      .catch(() => {
        // Keep curated fallback catalog cleanly
      });

    // Auto-verify Paystack redirect (?payment_ref=NEV-...)
    const params = new URLSearchParams(window.location.search);
    const payRef = params.get('payment_ref') || params.get('reference') || params.get('trxref');
    if (payRef) {
      verifyPaystackOrder(payRef)
        .then((res) => {
          if (!active) return;
          if (res.verified && res.order) {
            setVerifiedCheckoutOrder(res.order);
            setCheckoutOpen(true);
            setCartItems([]);
            setGiftNote('');
            refreshLiveCatalog();
          }
        })
        .catch(() => {})
        .finally(() => {
          const url = new URL(window.location.href);
          url.searchParams.delete('payment_ref');
          url.searchParams.delete('reference');
          url.searchParams.delete('trxref');
          window.history.replaceState({}, '', url.pathname + url.search);
        });
    }

    return () => {
      active = false;
    };
  }, []);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 2600);
  };

  const bagCount = useMemo(
    () => cartItems.reduce((sum, item) => sum + item.quantity, 0),
    [cartItems]
  );

  const dailyDeals = useMemo(() => catalog.filter((p) => p.isDailyDeal), [catalog]);

  const dynamicCategories = useMemo<Category[]>(() => {
    const unique = Array.from(
      new Set(catalog.map((p) => p.category.trim()).filter(Boolean))
    );
    return ['All', ...unique];
  }, [catalog]);

  const categoryCounts = useMemo<Record<string, number>>(() => {
    const base = dealsOnly ? catalog.filter((p) => p.isDailyDeal) : catalog;
    const counts: Record<string, number> = { All: base.length };
    for (const p of base) {
      const key = p.category.trim();
      if (key) counts[key] = (counts[key] || 0) + 1;
    }
    return counts;
  }, [dealsOnly, catalog]);

  const visibleProducts = useMemo(() => {
    let list = [...catalog];

    if (showingSavedOnly) {
      list = list.filter((p) => savedIds.includes(p.id));
    } else {
      if (dealsOnly) {
        list = list.filter((p) => p.isDailyDeal);
      }
      if (activeCategory !== 'All') {
        list = list.filter((p) => p.category === activeCategory);
      }
      if (priceBand === 'under-40') {
        list = list.filter((p) => p.price < 40000);
      } else if (priceBand === '40-70') {
        list = list.filter((p) => p.price >= 40000 && p.price <= 70000);
      } else if (priceBand === 'over-70') {
        list = list.filter((p) => p.price > 70000);
      }
    }

    if (sortBy === 'deals-first') {
      list.sort((a, b) => Number(Boolean(b.isDailyDeal)) - Number(Boolean(a.isDailyDeal)));
    } else if (sortBy === 'price-asc') {
      list.sort((a, b) => a.price - b.price);
    } else if (sortBy === 'price-desc') {
      list.sort((a, b) => b.price - a.price);
    } else if (sortBy === 'alpha-asc') {
      list.sort((a, b) => a.name.localeCompare(b.name));
    }
    return list;
  }, [catalog, activeCategory, dealsOnly, priceBand, sortBy, showingSavedOnly, savedIds]);

  const activeCollectionTitle = useMemo(() => {
    if (showingSavedOnly) return 'Saved Pieces';
    if (dealsOnly && activeCategory === 'All') return 'Daily Deals & Offers';
    if (dealsOnly) return `Daily Deals — ${activeCategory}`;
    if (activeCategory === 'All') return 'All Curated Finds';
    return activeCategory;
  }, [showingSavedOnly, dealsOnly, activeCategory]);

  const hasActiveFilters =
    dealsOnly || activeCategory !== 'All' || priceBand !== 'all' || showingSavedOnly;

  const clearAllFilters = () => {
    setActiveCategory('All');
    setDealsOnly(false);
    setPriceBand('all');
    setShowingSavedOnly(false);
  };

  const handleProceedToCheckout = () => {
    setBagOpen(false);
    setCheckoutOpen(true);
  };

  const handleAddToBag = (product: Product, variant?: string, quantity = 1) => {
    const chosenVariant = variant || product.variants[0];
    setCartItems((prev) => {
      const idx = prev.findIndex(
        (i) => i.product.id === product.id && i.variant === chosenVariant
      );
      if (idx > -1) {
        const next = [...prev];
        next[idx] = { ...next[idx], quantity: next[idx].quantity + quantity };
        return next;
      }
      return [...prev, { product, variant: chosenVariant, quantity }];
    });
    showToast(`Added ${product.name} to your bag`);
  };

  const handleUpdateQty = (productId: string, variant: string, delta: number) => {
    setCartItems((prev) =>
      prev
        .map((item) =>
          item.product.id === productId && item.variant === variant
            ? { ...item, quantity: item.quantity + delta }
            : item
        )
        .filter((item) => item.quantity > 0)
    );
  };

  const handleRemoveItem = (productId: string, variant: string) => {
    setCartItems((prev) =>
      prev.filter((item) => !(item.product.id === productId && item.variant === variant))
    );
  };

  const handleToggleSave = (productId: string) => {
    setSavedIds((prev) =>
      prev.includes(productId) ? prev.filter((id) => id !== productId) : [...prev, productId]
    );
  };

  const handleSelectWorld = (cat: Category) => {
    setShowingSavedOnly(false);
    setDealsOnly(false);
    setActiveCategory(cat);
    const el = document.getElementById('shop-edit');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleJumpToDailyDeals = () => {
    setShowingSavedOnly(false);
    setActiveCategory('All');
    setPriceBand('all');
    setDealsOnly(true);
    const el = document.getElementById('shop-edit');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleNewsletterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newsletterEmail.trim()) return;
    try {
      await subscribeNewsletter(newsletterEmail);
    } catch {
      // Softly succeed UI even if duplicate email
    }
    setNewsletterJoined(true);
    setNewsletterEmail('');
  };

  if (isAdminRoute) {
    return (
      <AdminDashboard
        products={catalog}
        settings={storeSettings}
        onCatalogChange={setCatalog}
        onSettingsChange={setStoreSettings}
        onExitAdmin={() => navigateRoute('/')}
      />
    );
  }

  return (
    <div id="top" className="min-h-screen bg-alabaster text-obsidian flex flex-col">
      <Header
        announcementText={storeSettings.announcementText}
        bagCount={bagCount}
        savedCount={savedIds.length}
        activeCategory={activeCategory}
        dealsOnly={dealsOnly}
        onSelectCategory={(cat) => {
          setShowingSavedOnly(false);
          setDealsOnly(false);
          setActiveCategory(cat);
        }}
        onSelectDeals={() => {
          setShowingSavedOnly(false);
          setActiveCategory('All');
          setPriceBand('all');
          setDealsOnly(true);
        }}
        onOpenBag={() => setBagOpen(true)}
        onOpenSearch={() => setSearchOpen(true)}
        onToggleSavedFilter={() => {
          setShowingSavedOnly((s) => !s);
          const el = document.getElementById('shop-edit');
          if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }}
        showingSavedOnly={showingSavedOnly}
        onOpenBespoke={() => setBespokeOpen(true)}
        onOpenTrackOrder={() => setTrackOrderOpen(true)}
      />

      <main className="flex-1">
        {/* ============================================================
            HERO — Architectural Editorial Split
        ============================================================ */}
        <section className="border-b border-stone-200/80">
          <div className="mx-auto max-w-[1380px] grid grid-cols-1 lg:grid-cols-12">
            {/* Left Copy Column */}
            <div className="lg:col-span-5 px-6 sm:px-10 lg:px-12 py-14 sm:py-20 lg:py-24 flex flex-col justify-between lg:border-r border-stone-200/80">
              <div>
                <p className="text-[10px] uppercase tracking-[0.26em] text-gold-600 font-medium">
                  Lagos, Nigeria · Curated Daily Finds
                </p>

                <h1 className="mt-5 font-serif text-[2.75rem] sm:text-[3.6rem] lg:text-[4rem] font-light leading-[1.06] tracking-[-0.01em] text-obsidian">
                  Beautiful things,
                  <br />
                  <span className="italic font-light text-stone-800">thoughtfully selected.</span>
                </h1>

                <p className="mt-6 text-sm sm:text-[15px] leading-[1.75] text-stone-600 max-w-md font-light">
                  Curated finds for everyday living — home essentials, considered party pieces,
                  ready-to-present gifts, and rotating daily deals from Lagos.
                </p>

                <div className="mt-9 flex flex-wrap items-center gap-6">
                  <button
                    type="button"
                    onClick={handleJumpToDailyDeals}
                    className="px-8 py-4 bg-obsidian text-alabaster text-[11px] uppercase tracking-[0.22em] hover:bg-gold-600 transition-colors duration-300"
                  >
                    Shop Daily Deals
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSelectWorld('All')}
                    className="editorial-link text-[11px] uppercase tracking-[0.2em] text-obsidian pb-0.5 gap-2"
                  >
                    <span>Browse All Finds</span>
                    <ArrowRight className="w-3.5 h-3.5 stroke-[1.5]" />
                  </button>
                </div>
              </div>

              {/* Quiet Editorial Footnote */}
              <div className="mt-12 pt-6 border-t border-stone-200/80 grid grid-cols-3 gap-4 text-[10px] uppercase tracking-[0.18em] text-stone-500">
                <div>
                  <span className="block text-gold-600 mb-1">01</span>
                  Daily Deals
                </div>
                <div>
                  <span className="block text-gold-600 mb-1">02</span>
                  Home &amp; Party
                </div>
                <div>
                  <span className="block text-gold-600 mb-1">03</span>
                  Signature Gifts
                </div>
              </div>
            </div>

            {/* Right Editorial Photography Column */}
            <div className="lg:col-span-7 relative bg-stone-100 min-h-[380px] sm:min-h-[480px] lg:min-h-[600px] overflow-hidden">
              <img
                src="/images/hero-editorial.jpg"
                alt="Sunlit travertine console styled with Nevora matte alabaster ceramic vase, brushed brass taper holders, and fluted crystal glass carafe"
                className="w-full h-full object-cover object-center"
              />
              <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-obsidian/55 via-obsidian/15 to-transparent px-6 sm:px-10 py-6 flex items-end justify-between text-alabaster">
                <div>
                  <p className="text-[10px] uppercase tracking-[0.24em] text-gold-200">
                    The Opening Edit
                  </p>
                  <p className="font-serif text-xl sm:text-2xl font-light mt-0.5">
                    Stoneware, Brass &amp; Fluted Glass
                  </p>
                </div>
                <span className="hidden sm:inline text-[10px] uppercase tracking-[0.22em] text-alabaster/80">
                  @nevora.ng
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* ============================================================
            TODAY'S DAILY DEALS — Dedicated Discounted Spotlight
        ============================================================ */}
        <section id="daily-deals" className="bg-porcelain py-16 sm:py-22 border-b border-stone-200/90">
          <div className="mx-auto max-w-[1380px] px-6 sm:px-10 lg:px-12">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-8 border-b border-stone-200">
              <div>
                <div className="inline-flex items-center gap-2 text-[10px] uppercase tracking-[0.24em] text-gold-600 font-medium">
                  <span className="h-1.5 w-1.5 rounded-full bg-gold-500" />
                  <span>Limited-Time Offers · Updated Daily</span>
                </div>
                <h2 className="mt-2.5 font-serif italic text-3xl sm:text-5xl font-normal text-obsidian">
                  Today&apos;s Daily Deals
                </h2>
              </div>

              <div className="flex flex-wrap items-center gap-6">
                <div className="inline-flex items-center gap-2.5 px-4 py-2 bg-alabaster border border-stone-200 text-xs text-stone-700">
                  <Clock className="w-3.5 h-3.5 text-gold-600 stroke-[1.5]" />
                  <span className="text-[10px] uppercase tracking-[0.18em] text-stone-500">
                    Refreshes in
                  </span>
                  <span className="font-medium tabular-nums text-obsidian">{countdown}</span>
                </div>

                <button
                  type="button"
                  onClick={handleJumpToDailyDeals}
                  className="editorial-link text-[11px] uppercase tracking-[0.2em] text-obsidian pb-0.5 gap-1.5"
                >
                  <span>View All {dailyDeals.length} Deals</span>
                  <ArrowRight className="w-3.5 h-3.5 stroke-[1.5]" />
                </button>
              </div>
            </div>

            <div className="mt-8 sm:mt-10 grid grid-cols-2 lg:grid-cols-4 gap-x-3.5 gap-y-7 sm:gap-x-7 sm:gap-y-11">
              {dailyDeals.slice(0, 4).map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  isSaved={savedIds.includes(product.id)}
                  onInspect={(p) => {
                    setOpenReviewDirectly(false);
                    setSelectedProduct(p);
                  }}
                  onReview={(p) => {
                    setOpenReviewDirectly(true);
                    setSelectedProduct(p);
                  }}
                  onToggleSave={handleToggleSave}
                  onQuickAdd={(p, v) => handleAddToBag(p, v)}
                />
              ))}
            </div>
          </div>
        </section>

        {/* ============================================================
            COLLECTION & DEALS EXPLORER — Clean Dang-Style Simplicity
            (Editorial Banner + Breadcrumb/Sort + Filter By Sidebar + 3-Col Grid)
        ============================================================ */}
        <section id="shop-edit" className="scroll-mt-24 bg-alabaster border-b border-stone-200/80">
          {/* Editorial Collection Header Band */}
          <div className="bg-stone-100/80 border-b border-stone-200/80 py-12 sm:py-16">
            <div className="mx-auto max-w-[1380px] px-6 sm:px-10 lg:px-12 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <p className="text-[10px] uppercase tracking-[0.24em] text-gold-600">
                  NEVORA Online Boutique
                </p>
                <h2 className="mt-2 font-serif italic text-3xl sm:text-5xl font-normal text-obsidian">
                  {activeCollectionTitle}
                </h2>
              </div>
              <p className="text-xs text-stone-500 tracking-wide">
                Showing {visibleProducts.length}{' '}
                {visibleProducts.length === 1 ? 'curated piece' : 'curated pieces'}
              </p>
            </div>
          </div>

          {/* Breadcrumb & Sort Bar */}
          <div className="border-b border-stone-200/90 bg-porcelain">
            <div className="mx-auto max-w-[1380px] px-6 sm:px-10 lg:px-12 py-4 flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-2 text-xs text-stone-500">
                <button
                  type="button"
                  onClick={clearAllFilters}
                  className="hover:text-obsidian transition-colors"
                >
                  Home
                </button>
                <span className="text-stone-300">/</span>
                <span className="text-obsidian font-medium">{activeCollectionTitle}</span>
              </div>

              <div className="flex items-center gap-3">
                {/* Mobile Filter Toggle */}
                <button
                  type="button"
                  onClick={() => setMobileFiltersOpen((v) => !v)}
                  className="lg:hidden inline-flex items-center gap-2 px-4 py-2 border border-stone-300 text-[10px] uppercase tracking-[0.18em] text-obsidian"
                >
                  <SlidersHorizontal className="w-3.5 h-3.5 stroke-[1.5]" />
                  <span>Filter</span>
                </button>

                {/* Refined Sort Selector */}
                <div className="relative inline-flex items-center">
                  <label htmlFor="sort-select" className="sr-only">
                    Sort by
                  </label>
                  <select
                    id="sort-select"
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as SortOption)}
                    className="bg-obsidian text-alabaster px-4 py-2.5 text-[10px] uppercase tracking-[0.2em] cursor-pointer focus:outline-none hover:bg-gold-600 transition-colors"
                  >
                    <option value="featured">Sort By: Featured</option>
                    <option value="deals-first">Sort By: Daily Deals First</option>
                    <option value="price-asc">Price: Low to High</option>
                    <option value="price-desc">Price: High to Low</option>
                    <option value="alpha-asc">Alphabetically: A–Z</option>
                  </select>
                </div>
              </div>
            </div>
          </div>

          {/* Main 2-Column Sidebar + 3-Column Product Grid */}
          <div className="mx-auto max-w-[1380px] px-6 sm:px-10 lg:px-12">
            <div className="grid grid-cols-1 lg:grid-cols-12">
              {/* Left Sidebar: Filter By */}
              <aside
                className={`lg:col-span-3 lg:pr-8 lg:border-r border-stone-200/90 py-8 lg:py-12 ${
                  mobileFiltersOpen ? 'block border-b border-stone-200' : 'hidden lg:block'
                }`}
              >
                <div className="flex items-center justify-between mb-5">
                  <h3 className="font-serif text-xl text-obsidian">Filter By:</h3>
                  {hasActiveFilters && (
                    <button
                      type="button"
                      onClick={clearAllFilters}
                      className="text-[10px] uppercase tracking-[0.18em] text-gold-600 hover:text-obsidian underline underline-offset-4"
                    >
                      Reset All
                    </button>
                  )}
                </div>

                {/* Facet 1: Product Type / Category */}
                <div className="border-b border-stone-200 pb-5 mb-5">
                  <button
                    type="button"
                    onClick={() =>
                      setOpenFacets((f) => ({ ...f, category: !f.category }))
                    }
                    className={`w-full flex items-center justify-between px-3.5 py-2.5 text-[10px] uppercase tracking-[0.2em] font-medium transition-colors ${
                      openFacets.category
                        ? 'bg-obsidian text-gold-200'
                        : 'bg-transparent text-obsidian hover:bg-stone-100'
                    }`}
                  >
                    <span>Product Type</span>
                    {openFacets.category ? (
                      <Minus className="w-3.5 h-3.5" />
                    ) : (
                      <Plus className="w-3.5 h-3.5" />
                    )}
                  </button>

                  {openFacets.category && (
                    <ul className="mt-4 space-y-2.5 px-1 text-xs">
                      {dynamicCategories.map((cat) => {
                        const active = !showingSavedOnly && activeCategory === cat;
                        return (
                          <li key={cat}>
                            <button
                              type="button"
                              onClick={() => {
                                setShowingSavedOnly(false);
                                setActiveCategory(cat);
                              }}
                              className={`w-full flex items-center justify-between py-1 text-left transition-colors ${
                                active
                                  ? 'text-obsidian font-medium'
                                  : 'text-stone-600 hover:text-obsidian'
                              }`}
                            >
                              <span className="flex items-center gap-2.5">
                                <span
                                  className={`h-3 w-3 border flex items-center justify-center ${
                                    active
                                      ? 'border-obsidian bg-obsidian'
                                      : 'border-stone-300'
                                  }`}
                                >
                                  {active && <span className="h-1.5 w-1.5 bg-gold-300" />}
                                </span>
                                <span>{cat === 'All' ? 'All Products' : cat}</span>
                              </span>
                              <span className="text-stone-400">({categoryCounts[cat] || 0})</span>
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>

                {/* Facet 2: Deals & Offers */}
                <div className="border-b border-stone-200 pb-5 mb-5">
                  <button
                    type="button"
                    onClick={() => setOpenFacets((f) => ({ ...f, offers: !f.offers }))}
                    className={`w-full flex items-center justify-between px-3.5 py-2.5 text-[10px] uppercase tracking-[0.2em] font-medium transition-colors ${
                      openFacets.offers
                        ? 'bg-obsidian text-gold-200'
                        : 'bg-transparent text-obsidian hover:bg-stone-100'
                    }`}
                  >
                    <span>Deals &amp; Offers</span>
                    {openFacets.offers ? (
                      <Minus className="w-3.5 h-3.5" />
                    ) : (
                      <Plus className="w-3.5 h-3.5" />
                    )}
                  </button>

                  {openFacets.offers && (
                    <ul className="mt-4 space-y-2.5 px-1 text-xs">
                      <li>
                        <button
                          type="button"
                          onClick={() => {
                            setShowingSavedOnly(false);
                            setDealsOnly(true);
                          }}
                          className={`w-full flex items-center justify-between py-1 text-left transition-colors ${
                            dealsOnly && !showingSavedOnly
                              ? 'text-obsidian font-medium'
                              : 'text-stone-600 hover:text-obsidian'
                          }`}
                        >
                          <span className="flex items-center gap-2.5">
                            <span
                              className={`h-3 w-3 border flex items-center justify-center ${
                                dealsOnly && !showingSavedOnly
                                  ? 'border-obsidian bg-obsidian'
                                  : 'border-stone-300'
                              }`}
                            >
                              {dealsOnly && !showingSavedOnly && (
                                <span className="h-1.5 w-1.5 bg-gold-300" />
                              )}
                            </span>
                            <span>Daily Deals &amp; Discounts</span>
                          </span>
                          <span className="text-gold-600">({dailyDeals.length})</span>
                        </button>
                      </li>
                      <li>
                        <button
                          type="button"
                          onClick={() => {
                            setShowingSavedOnly(false);
                            setDealsOnly(false);
                          }}
                          className={`w-full flex items-center justify-between py-1 text-left transition-colors ${
                            !dealsOnly && !showingSavedOnly
                              ? 'text-obsidian font-medium'
                              : 'text-stone-600 hover:text-obsidian'
                          }`}
                        >
                          <span className="flex items-center gap-2.5">
                            <span
                              className={`h-3 w-3 border flex items-center justify-center ${
                                !dealsOnly && !showingSavedOnly
                                  ? 'border-obsidian bg-obsidian'
                                  : 'border-stone-300'
                              }`}
                            >
                              {!dealsOnly && !showingSavedOnly && (
                                <span className="h-1.5 w-1.5 bg-gold-300" />
                              )}
                            </span>
                            <span>Full Catalog</span>
                          </span>
                          <span className="text-stone-400">({catalog.length})</span>
                        </button>
                      </li>
                    </ul>
                  )}
                </div>

                {/* Facet 3: Price Range */}
                <div className="pb-2">
                  <button
                    type="button"
                    onClick={() => setOpenFacets((f) => ({ ...f, price: !f.price }))}
                    className={`w-full flex items-center justify-between px-3.5 py-2.5 text-[10px] uppercase tracking-[0.2em] font-medium transition-colors ${
                      openFacets.price
                        ? 'bg-obsidian text-gold-200'
                        : 'bg-transparent text-obsidian hover:bg-stone-100'
                    }`}
                  >
                    <span>Price Range</span>
                    {openFacets.price ? (
                      <Minus className="w-3.5 h-3.5" />
                    ) : (
                      <Plus className="w-3.5 h-3.5" />
                    )}
                  </button>

                  {openFacets.price && (
                    <ul className="mt-4 space-y-2.5 px-1 text-xs">
                      {[
                        { id: 'all' as const, label: 'Any Price' },
                        { id: 'under-40' as const, label: 'Under ₦40,000' },
                        { id: '40-70' as const, label: '₦40,000 – ₦70,000' },
                        { id: 'over-70' as const, label: 'Above ₦70,000' },
                      ].map((opt) => {
                        const active = priceBand === opt.id;
                        return (
                          <li key={opt.id}>
                            <button
                              type="button"
                              onClick={() => {
                                setShowingSavedOnly(false);
                                setPriceBand(opt.id);
                              }}
                              className={`w-full flex items-center gap-2.5 py-1 text-left transition-colors ${
                                active
                                  ? 'text-obsidian font-medium'
                                  : 'text-stone-600 hover:text-obsidian'
                              }`}
                            >
                              <span
                                className={`h-3 w-3 border flex items-center justify-center ${
                                  active ? 'border-obsidian bg-obsidian' : 'border-stone-300'
                                }`}
                              >
                                {active && <span className="h-1.5 w-1.5 bg-gold-300" />}
                              </span>
                              <span>{opt.label}</span>
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>
              </aside>

              {/* Right 3-Column Product Grid */}
              <div className="lg:col-span-9 lg:pl-10 py-10 lg:py-12">
                {visibleProducts.length === 0 ? (
                  <div className="py-20 text-center">
                    <p className="font-serif text-3xl text-obsidian">
                      {showingSavedOnly
                        ? 'No saved pieces yet'
                        : 'No pieces match these filters'}
                    </p>
                    <p className="mt-2 text-sm text-stone-500">
                      {showingSavedOnly
                        ? 'Tap the heart icon on any piece to curate your personal shortlist.'
                        : 'Try clearing a filter to browse the complete Nevora edit.'}
                    </p>
                    <button
                      type="button"
                      onClick={clearAllFilters}
                      className="mt-6 px-7 py-3 bg-obsidian text-alabaster text-[11px] uppercase tracking-[0.2em] hover:bg-gold-600 transition-colors"
                    >
                      Show All Finds
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 xl:grid-cols-3 gap-x-3.5 gap-y-7 sm:gap-x-7 sm:gap-y-11">
                    {visibleProducts.map((product) => (
                      <ProductCard
                        key={product.id}
                        product={product}
                        isSaved={savedIds.includes(product.id)}
                        onInspect={(p) => {
                          setOpenReviewDirectly(false);
                          setSelectedProduct(p);
                        }}
                        onReview={(p) => {
                          setOpenReviewDirectly(true);
                          setSelectedProduct(p);
                        }}
                        onToggleSave={handleToggleSave}
                        onQuickAdd={(p, v) => handleAddToBag(p, v)}
                      />
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* ============================================================
            THE THREE WORLDS — Category Editorial Showcase
        ============================================================ */}
        <section className="py-20 sm:py-26 border-b border-stone-200/80 bg-porcelain">
          <div className="mx-auto max-w-[1380px] px-6 sm:px-10 lg:px-12">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
              <div>
                <p className="text-[10px] uppercase tracking-[0.26em] text-gold-600">
                  Home · Party · Lifestyle
                </p>
                <h2 className="mt-2.5 font-serif text-3xl sm:text-5xl font-light text-obsidian">
                  Curated by occasion
                </h2>
              </div>
              <p className="text-sm text-stone-600 max-w-sm leading-relaxed font-light">
                Every piece is selected for longevity, natural texture, and the quiet pleasure it
                brings to daily rituals and shared tables.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8 lg:gap-10">
              {CURATED_WORLDS.map((world) => (
                <button
                  key={world.id}
                  type="button"
                  onClick={() => handleSelectWorld(world.id)}
                  className="group text-left focus:outline-none"
                >
                  <div className="flex items-center justify-between pb-3 mb-4 border-b border-stone-200">
                    <span className="text-[10px] uppercase tracking-[0.22em] text-gold-600">
                      {world.number}
                    </span>
                    <span className="text-[10px] uppercase tracking-[0.2em] text-stone-500 group-hover:text-obsidian transition-colors inline-flex items-center gap-1">
                      View Collection
                      <ArrowUpRight className="w-3 h-3 stroke-[1.5]" />
                    </span>
                  </div>

                  <div className="aspect-[4/5] bg-stone-100 overflow-hidden">
                    <img
                      src={world.image}
                      alt={world.title}
                      className="w-full h-full object-cover group-hover:scale-[1.035] transition-transform duration-700 ease-luxury"
                    />
                  </div>

                  <h3 className="mt-5 font-serif text-2xl sm:text-[1.7rem] font-normal text-obsidian group-hover:text-gold-600 transition-colors">
                    {world.title}
                  </h3>
                  <p className="mt-1.5 text-xs sm:text-[13px] text-stone-600 leading-relaxed font-light">
                    {world.subtitle}
                  </p>
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* ============================================================
            THE ART OF GIFTING — Editorial Split Feature
        ============================================================ */}
        <section className="bg-stone-100 border-b border-stone-200/90">
          <div className="mx-auto max-w-[1380px] grid grid-cols-1 lg:grid-cols-12 items-stretch">
            <div className="lg:col-span-6 relative min-h-[360px] sm:min-h-[460px] overflow-hidden">
              <img
                src="/images/cat-gifts.jpg"
                alt="Nevora signature luxury gift presentation with cream linen box and satin ribbon"
                className="w-full h-full object-cover"
              />
            </div>

            <div className="lg:col-span-6 px-6 sm:px-12 lg:px-16 py-16 sm:py-22 flex flex-col justify-center">
              <p className="text-[10px] uppercase tracking-[0.26em] text-gold-600">
                The Nevora Ritual
              </p>
              <h2 className="mt-4 font-serif text-3xl sm:text-5xl font-light text-obsidian leading-[1.1]">
                Wrapped with restraint,
                <br />
                <span className="italic">remembered long after.</span>
              </h2>
              <p className="mt-6 text-sm sm:text-[15px] leading-[1.8] text-stone-600 font-light max-w-lg">
                Whether you are welcoming friends into a new home, thanking a client, or setting
                an intimate table in Lagos, every Nevora order arrives dressed in textured cotton
                paper, champagne satin ribbon, and a handwritten card at no extra cost.
              </p>

              <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 gap-6 pt-8 border-t border-stone-200 max-w-lg">
                <div>
                  <p className="text-[10px] uppercase tracking-[0.2em] text-obsidian font-medium">
                    Private &amp; Corporate Hampers
                  </p>
                  <p className="mt-1.5 text-xs text-stone-600 leading-relaxed font-light">
                    Custom-curated boxes for weddings, birthdays, and executive appreciation across
                    Nigeria.
                  </p>
                </div>
                <div>
                  <p className="text-[10px] uppercase tracking-[0.2em] text-obsidian font-medium">
                    Same-Day Lagos Island
                  </p>
                  <p className="mt-1.5 text-xs text-stone-600 leading-relaxed font-light">
                    Order before 2:00 PM for white-glove dispatch across VI, Ikoyi, and Lekki Phase
                    1.
                  </p>
                </div>
              </div>

              <div className="mt-10 flex flex-wrap items-center gap-6">
                <button
                  type="button"
                  onClick={() => setBespokeOpen(true)}
                  className="px-8 py-4 bg-obsidian text-alabaster text-[11px] uppercase tracking-[0.22em] hover:bg-gold-600 transition-colors duration-300"
                >
                  Inquire for Bespoke Gifting
                </button>
                <button
                  type="button"
                  onClick={() => handleSelectWorld('Curated Gifts')}
                  className="editorial-link text-[11px] uppercase tracking-[0.2em] text-obsidian pb-0.5"
                >
                  Shop Ready-to-Gift Boxes
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* ============================================================
            OUR STORY — Quiet Brand Ethos
        ============================================================ */}
        <section id="our-story" className="py-22 sm:py-28 scroll-mt-20">
          <div className="mx-auto max-w-3xl px-6 sm:px-10 text-center">
            <NevoraEmblem className="w-12 h-8 mx-auto mb-6" />
            <p className="text-[10px] uppercase tracking-[0.26em] text-gold-600">
              Our Philosophy · Lagos, Nigeria
            </p>
            <h2 className="mt-4 font-serif text-3xl sm:text-5xl font-light text-obsidian leading-tight">
              Not more things — <span className="italic">better things.</span>
            </h2>
            <p className="mt-7 text-sm sm:text-base leading-[1.9] text-stone-600 font-light">
              NEVORA began in Lagos with a simple conviction: the objects we live with — the glass
              we raise with friends, the candle lit at dusk, the gift handed across a doorway —
              should feel calm, considered, and enduring. We edit relentlessly so you never have to
              sift through noise to find something genuinely lovely.
            </p>

            <div className="mt-10 inline-flex items-center gap-6 text-[11px] uppercase tracking-[0.2em] text-stone-600">
              <span className="inline-flex items-center gap-2">
                <MapPin className="w-3.5 h-3.5 text-gold-600 stroke-[1.5]" />
                Lagos, Nigeria
              </span>
              <span className="text-stone-300">|</span>
              <a
                href="https://instagram.com/nevora.ng"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 text-obsidian hover:text-gold-600 transition-colors"
              >
                <Instagram className="w-3.5 h-3.5 text-gold-600 stroke-[1.5]" />
                @nevora.ng
              </a>
            </div>
          </div>
        </section>
      </main>

      {/* ============================================================
          FOOTER — Deep Obsidian & Brushed Gold
      ============================================================ */}
      <footer className="bg-obsidian text-alabaster pt-20 pb-12">
        <div className="mx-auto max-w-[1380px] px-6 sm:px-10 lg:px-12">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-14 pb-16 border-b border-stone-800">
            {/* Brand & Newsletter */}
            <div className="lg:col-span-5">
              <NevoraLogo variant="light" showTagline size="md" className="items-start" />
              <p className="mt-6 text-xs text-stone-400 leading-relaxed max-w-sm font-light">
                Curated finds for everyday living. Receive private previews of daily deal drops,
                limited hosting editions, and Lagos studio events.
              </p>

              {newsletterJoined ? (
                <div className="mt-6 inline-flex items-center gap-2 text-xs text-gold-300">
                  <Check className="w-4 h-4" />
                  <span>You are on the Nevora private list.</span>
                </div>
              ) : (
                <form
                  onSubmit={handleNewsletterSubmit}
                  className="mt-6 flex max-w-sm border-b border-stone-600 focus-within:border-gold-300 transition-colors pb-2"
                >
                  <input
                    type="email"
                    required
                    value={newsletterEmail}
                    onChange={(e) => setNewsletterEmail(e.target.value)}
                    placeholder="Enter your email address"
                    className="flex-1 bg-transparent text-xs text-alabaster placeholder:text-stone-500 focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="text-[10px] uppercase tracking-[0.22em] text-gold-300 hover:text-alabaster transition-colors ml-3"
                  >
                    Join
                  </button>
                </form>
              )}
            </div>

            {/* Links */}
            <div className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-3 gap-10">
              <div>
                <h4 className="text-[10px] uppercase tracking-[0.22em] text-gold-300 mb-5">
                  Collections
                </h4>
                <ul className="space-y-3 text-xs text-stone-400 font-light">
                  <li>
                    <button
                      type="button"
                      onClick={handleJumpToDailyDeals}
                      className="text-gold-200 hover:text-alabaster transition-colors"
                    >
                      Daily Deals &amp; Offers
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => handleSelectWorld('All')}
                      className="hover:text-alabaster transition-colors"
                    >
                      All Pieces
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => handleSelectWorld('Home Essentials')}
                      className="hover:text-alabaster transition-colors"
                    >
                      Home Essentials
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => handleSelectWorld('Party Supplies')}
                      className="hover:text-alabaster transition-colors"
                    >
                      Party &amp; Hosting
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => handleSelectWorld('Curated Gifts')}
                      className="hover:text-alabaster transition-colors"
                    >
                      Curated Gifts
                    </button>
                  </li>
                </ul>
              </div>

              <div>
                <h4 className="text-[10px] uppercase tracking-[0.22em] text-gold-300 mb-5">
                  Client Care
                </h4>
                <ul className="space-y-3 text-xs text-stone-400 font-light">
                  <li>
                    <button
                      type="button"
                      onClick={() => setTrackOrderOpen(true)}
                      className="hover:text-alabaster transition-colors"
                    >
                      Track Your Order
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => setBespokeOpen(true)}
                      className="hover:text-alabaster transition-colors"
                    >
                      Bespoke &amp; Corporate Gifting
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => setBagOpen(true)}
                      className="hover:text-alabaster transition-colors"
                    >
                      Lagos &amp; Nationwide Delivery
                    </button>
                  </li>
                  <li>
                    <span className="text-stone-500">Complimentary Gift Wrapping</span>
                  </li>
                  <li>
                    <span className="text-stone-500">Returns &amp; Care Guide</span>
                  </li>
                </ul>
              </div>

              <div>
                <h4 className="text-[10px] uppercase tracking-[0.22em] text-gold-300 mb-5">
                  Connect
                </h4>
                <ul className="space-y-3 text-xs text-stone-400 font-light">
                  <li>
                    <a
                      href="https://instagram.com/nevora.ng"
                      target="_blank"
                      rel="noreferrer"
                      className="hover:text-alabaster transition-colors inline-flex items-center gap-1.5"
                    >
                      Instagram (@nevora.ng)
                      <ArrowUpRight className="w-3 h-3" />
                    </a>
                  </li>
                  <li>
                    <a
                      href={`mailto:info@${storeSettings.emailDomain || 'nevoradailyfinds.com'}`}
                      className="hover:text-alabaster transition-colors"
                    >
                      info@{storeSettings.emailDomain || 'nevoradailyfinds.com'}
                    </a>
                  </li>
                  <li>
                    <a
                      href={`mailto:help@${storeSettings.emailDomain || 'nevoradailyfinds.com'}`}
                      className="hover:text-alabaster transition-colors"
                    >
                      help@{storeSettings.emailDomain || 'nevoradailyfinds.com'}
                    </a>
                  </li>
                  <li>Lagos, Nigeria</li>
                  <li className="text-stone-500">Mon – Sat · 9am – 6pm WAT</li>
                </ul>
              </div>
            </div>
          </div>

          <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-[11px] text-stone-500">
            <p>© {new Date().getFullYear()} NEVORA. All rights reserved.</p>
            <div className="flex items-center gap-5">
              <p className="tracking-[0.18em] uppercase text-[10px]">
                Home · Party · Lifestyle — Lagos
              </p>
              <button
                type="button"
                onClick={() => navigateRoute('/admin')}
                className="text-[10px] uppercase tracking-[0.18em] text-stone-500 hover:text-gold-300 transition-colors"
              >
                Studio Admin
              </button>
            </div>
          </div>
        </div>
      </footer>

      {/* ============================================================
          MODALS, DRAWERS & QUIET TOAST
      ============================================================ */}
      <ProductModal
        product={selectedProduct}
        isSaved={selectedProduct ? savedIds.includes(selectedProduct.id) : false}
        openReviewDirectly={openReviewDirectly}
        onClose={() => {
          setOpenReviewDirectly(false);
          setSelectedProduct(null);
        }}
        onToggleSave={handleToggleSave}
        onAddToBag={handleAddToBag}
        onProductStatsUpdated={(productId, rating, reviewCount) => {
          setCatalog((prev) =>
            prev.map((p) => (p.id === productId ? { ...p, rating, reviewCount } : p))
          );
          setSelectedProduct((prev) =>
            prev && prev.id === productId ? { ...prev, rating, reviewCount } : prev
          );
        }}
      />

      <CartDrawer
        open={bagOpen}
        items={cartItems}
        giftWrap={giftWrap}
        giftNote={giftNote}
        freeDeliveryThreshold={storeSettings.freeDeliveryThreshold}
        onClose={() => setBagOpen(false)}
        onUpdateQty={handleUpdateQty}
        onRemoveItem={handleRemoveItem}
        onToggleGiftWrap={setGiftWrap}
        onChangeGiftNote={setGiftNote}
        onProceedToCheckout={handleProceedToCheckout}
      />

      <CheckoutModal
        open={checkoutOpen}
        items={cartItems}
        giftWrap={giftWrap}
        giftNote={giftNote}
        settings={storeSettings}
        verifiedOrder={verifiedCheckoutOrder}
        onClose={() => {
          setVerifiedCheckoutOrder(null);
          setCheckoutOpen(false);
        }}
        onOrderCreated={() => refreshLiveCatalog()}
        onOrderComplete={() => {
          setCartItems([]);
          setGiftNote('');
        }}
      />

      <SearchOverlay
        open={searchOpen}
        query={searchQuery}
        products={catalog}
        onChangeQuery={setSearchQuery}
        onClose={() => setSearchOpen(false)}
        onSelectProduct={(p) => setSelectedProduct(p)}
      />

      <BespokeModal open={bespokeOpen} onClose={() => setBespokeOpen(false)} />

      <TrackOrderModal open={trackOrderOpen} onClose={() => setTrackOrderOpen(false)} />

      {/* Understated Toast Notification */}
      {toastMessage && !bagOpen && !checkoutOpen && (
        <div className="fixed bottom-6 right-6 z-50 bg-obsidian text-alabaster px-5 py-3.5 border border-gold-500/40 shadow-xl flex items-center gap-4 text-xs">
          <span>{toastMessage}</span>
          <button
            type="button"
            onClick={() => {
              setToastMessage(null);
              setBagOpen(true);
            }}
            className="text-[10px] uppercase tracking-[0.2em] text-gold-300 hover:text-alabaster transition-colors border-l border-stone-700 pl-3"
          >
            View Bag
          </button>
        </div>
      )}
    </div>
  );
}
