import React, { useMemo, useState } from 'react';
import { ArrowRight, ArrowUpRight, Check, Heart, Instagram, MapPin, Plus } from 'lucide-react';
import {
  CURATED_WORLDS,
  Category,
  PRODUCTS,
  Product,
  formatNaira,
} from './data/products';
import { Header } from './components/Header';
import { NevoraEmblem, NevoraLogo } from './components/NevoraLogo';
import { ProductModal } from './components/ProductModal';
import { CartDrawer, CartItem } from './components/CartDrawer';
import { CheckoutModal } from './components/CheckoutModal';
import { SearchOverlay } from './components/SearchOverlay';
import { BespokeModal } from './components/BespokeModal';

type SortOption = 'featured' | 'price-asc' | 'price-desc';

const CATEGORIES: Category[] = ['All', 'Home Essentials', 'Party Supplies', 'Curated Gifts'];

export default function App() {
  const [activeCategory, setActiveCategory] = useState<Category>('All');
  const [sortBy, setSortBy] = useState<SortOption>('featured');
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [bagOpen, setBagOpen] = useState(false);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const [showingSavedOnly, setShowingSavedOnly] = useState(false);
  const [giftWrap, setGiftWrap] = useState(true);
  const [giftNote, setGiftNote] = useState('');
  const [bespokeOpen, setBespokeOpen] = useState(false);
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [newsletterJoined, setNewsletterJoined] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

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

  const visibleProducts = useMemo(() => {
    let list = [...PRODUCTS];
    if (showingSavedOnly) {
      list = list.filter((p) => savedIds.includes(p.id));
    } else if (activeCategory !== 'All') {
      list = list.filter((p) => p.category === activeCategory);
    }

    if (sortBy === 'price-asc') {
      list.sort((a, b) => a.price - b.price);
    } else if (sortBy === 'price-desc') {
      list.sort((a, b) => b.price - a.price);
    }
    return list;
  }, [activeCategory, sortBy, showingSavedOnly, savedIds]);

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
    setActiveCategory(cat);
    const el = document.getElementById('shop-edit');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleNewsletterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newsletterEmail.trim()) return;
    setNewsletterJoined(true);
    setNewsletterEmail('');
  };

  return (
    <div id="top" className="min-h-screen bg-alabaster text-obsidian flex flex-col">
      <Header
        bagCount={bagCount}
        savedCount={savedIds.length}
        activeCategory={activeCategory}
        onSelectCategory={(cat) => {
          setShowingSavedOnly(false);
          setActiveCategory(cat);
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
      />

      <main className="flex-1">
        {/* ============================================================
            HERO — Architectural Editorial Split
        ============================================================ */}
        <section className="border-b border-stone-200/80">
          <div className="mx-auto max-w-[1380px] grid grid-cols-1 lg:grid-cols-12">
            {/* Left Copy Column */}
            <div className="lg:col-span-5 px-6 sm:px-10 lg:px-12 py-16 sm:py-24 lg:py-28 flex flex-col justify-between lg:border-r border-stone-200/80">
              <div>
                <p className="text-[10px] uppercase tracking-[0.26em] text-gold-600 font-medium">
                  Lagos, Nigeria · Curated Living
                </p>

                <h1 className="mt-6 font-serif text-[2.85rem] sm:text-[3.75rem] lg:text-[4.15rem] font-light leading-[1.06] tracking-[-0.01em] text-obsidian">
                  Beautiful things,
                  <br />
                  <span className="italic font-light text-stone-800">thoughtfully selected.</span>
                </h1>

                <p className="mt-7 text-sm sm:text-[15px] leading-[1.75] text-stone-600 max-w-md font-light">
                  Curated finds for everyday living — tactile home essentials, considered party
                  tableware, and ready-to-present gifts prepared with quiet attention to detail.
                </p>

                <div className="mt-10 flex flex-wrap items-center gap-6">
                  <button
                    type="button"
                    onClick={() => handleSelectWorld('All')}
                    className="px-8 py-4 bg-obsidian text-alabaster text-[11px] uppercase tracking-[0.22em] hover:bg-gold-600 transition-colors duration-300"
                  >
                    Explore the Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSelectWorld('Curated Gifts')}
                    className="editorial-link text-[11px] uppercase tracking-[0.2em] text-obsidian pb-0.5 gap-2"
                  >
                    <span>Curated Gifts</span>
                    <ArrowRight className="w-3.5 h-3.5 stroke-[1.5]" />
                  </button>
                </div>
              </div>

              {/* Quiet Editorial Footnote */}
              <div className="mt-14 pt-7 border-t border-stone-200/80 grid grid-cols-3 gap-4 text-[10px] uppercase tracking-[0.18em] text-stone-500">
                <div>
                  <span className="block text-gold-600 mb-1">01</span>
                  Home Essentials
                </div>
                <div>
                  <span className="block text-gold-600 mb-1">02</span>
                  Party &amp; Hosting
                </div>
                <div>
                  <span className="block text-gold-600 mb-1">03</span>
                  Signature Gifts
                </div>
              </div>
            </div>

            {/* Right Editorial Photography Column */}
            <div className="lg:col-span-7 relative bg-stone-100 min-h-[420px] sm:min-h-[540px] lg:min-h-[680px] overflow-hidden">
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
            THE THREE WORLDS — Category Editorial Showcase
        ============================================================ */}
        <section className="py-20 sm:py-28 border-b border-stone-200/80">
          <div className="mx-auto max-w-[1380px] px-6 sm:px-10 lg:px-12">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-14">
              <div>
                <p className="text-[10px] uppercase tracking-[0.26em] text-gold-600">
                  Home · Party · Lifestyle
                </p>
                <h2 className="mt-3 font-serif text-3xl sm:text-5xl font-light text-obsidian">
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
            THE SHOP EDIT — Clean Gallery Product Grid
        ============================================================ */}
        <section id="shop-edit" className="py-20 sm:py-28 scroll-mt-24">
          <div className="mx-auto max-w-[1380px] px-6 sm:px-10 lg:px-12">
            {/* Section Title & Filter Bar */}
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-8 pb-8 border-b border-stone-200">
              <div>
                <p className="text-[10px] uppercase tracking-[0.26em] text-gold-600">
                  {showingSavedOnly ? 'Your Shortlist' : 'Online Boutique'}
                </p>
                <h2 className="mt-2.5 font-serif text-3xl sm:text-5xl font-light text-obsidian">
                  {showingSavedOnly
                    ? 'Saved Pieces'
                    : activeCategory === 'All'
                    ? 'The Complete Edit'
                    : activeCategory}
                </h2>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center gap-6 sm:gap-8">
                {/* Category Tabs */}
                <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
                  {CATEGORIES.map((cat) => {
                    const active = !showingSavedOnly && activeCategory === cat;
                    return (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => {
                          setShowingSavedOnly(false);
                          setActiveCategory(cat);
                        }}
                        className={`pb-1.5 text-[11px] uppercase tracking-[0.18em] transition-colors border-b ${
                          active
                            ? 'border-gold-500 text-obsidian font-medium'
                            : 'border-transparent text-stone-500 hover:text-obsidian'
                        }`}
                      >
                        {cat === 'All' ? 'All' : cat.replace(' Essentials', '').replace(' Supplies', '').replace('Curated ', '')}
                      </button>
                    );
                  })}
                  {showingSavedOnly && (
                    <button
                      type="button"
                      onClick={() => setShowingSavedOnly(false)}
                      className="pb-1.5 text-[11px] uppercase tracking-[0.18em] text-gold-600 border-b border-gold-500"
                    >
                      Showing Saved ({savedIds.length}) ×
                    </button>
                  )}
                </div>

                {/* Sort Select */}
                <div className="flex items-center gap-2 text-[11px] uppercase tracking-[0.16em] text-stone-500">
                  <label htmlFor="sort-select" className="sr-only">
                    Sort pieces
                  </label>
                  <select
                    id="sort-select"
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as SortOption)}
                    className="bg-transparent border-b border-stone-300 pb-1 text-obsidian focus:outline-none focus:border-obsidian cursor-pointer text-[11px] uppercase tracking-[0.16em]"
                  >
                    <option value="featured">Curated Order</option>
                    <option value="price-asc">Price: Low to High</option>
                    <option value="price-desc">Price: High to Low</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Product Grid */}
            {visibleProducts.length === 0 ? (
              <div className="py-24 text-center">
                <p className="font-serif text-3xl text-obsidian">No saved pieces yet</p>
                <p className="mt-2 text-sm text-stone-500">
                  Tap the heart icon on any piece to curate your personal shortlist.
                </p>
                <button
                  type="button"
                  onClick={() => setShowingSavedOnly(false)}
                  className="mt-6 px-7 py-3 bg-obsidian text-alabaster text-[11px] uppercase tracking-[0.2em] hover:bg-gold-600 transition-colors"
                >
                  View All Pieces
                </button>
              </div>
            ) : (
              <div className="mt-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-7 gap-y-12">
                {visibleProducts.map((product) => {
                  const isSaved = savedIds.includes(product.id);
                  return (
                    <article key={product.id} className="group flex flex-col">
                      <div className="relative aspect-[4/5] bg-stone-100 overflow-hidden">
                        <button
                          type="button"
                          onClick={() => setSelectedProduct(product)}
                          className="block w-full h-full focus:outline-none"
                          aria-label={`Inspect ${product.name}`}
                        >
                          <img
                            src={product.image}
                            alt={product.name}
                            className="w-full h-full object-cover group-hover:scale-[1.035] transition-transform duration-700 ease-luxury"
                          />
                        </button>

                        {product.tag && (
                          <span className="pointer-events-none absolute top-3.5 left-3.5 bg-alabaster/95 backdrop-blur-[2px] border border-stone-200/70 px-2.5 py-1 text-[9px] uppercase tracking-[0.2em] text-obsidian">
                            {product.tag}
                          </span>
                        )}

                        <button
                          type="button"
                          onClick={() => handleToggleSave(product.id)}
                          className="absolute top-3.5 right-3.5 p-2 bg-alabaster/90 backdrop-blur-[2px] text-obsidian hover:text-gold-600 transition-colors"
                          aria-label={isSaved ? 'Remove from saved' : 'Save piece'}
                        >
                          <Heart
                            className={`w-3.5 h-3.5 stroke-[1.5] ${
                              isSaved ? 'fill-gold-500 text-gold-500' : ''
                            }`}
                          />
                        </button>

                        {/* Hover Quick Add Bar */}
                        <div className="absolute inset-x-0 bottom-0 translate-y-full group-hover:translate-y-0 transition-transform duration-300 ease-luxury">
                          <button
                            type="button"
                            onClick={() => handleAddToBag(product)}
                            className="w-full py-3.5 bg-obsidian/95 text-alabaster text-[10px] uppercase tracking-[0.22em] hover:bg-gold-600 transition-colors flex items-center justify-center gap-1.5"
                          >
                            <Plus className="w-3.5 h-3.5 stroke-[1.5]" />
                            <span>Quick Add</span>
                          </button>
                        </div>
                      </div>

                      <div className="mt-4 flex flex-col flex-1 justify-between">
                        <div>
                          <p className="text-[10px] uppercase tracking-[0.18em] text-stone-500">
                            {product.category}
                          </p>
                          <button
                            type="button"
                            onClick={() => setSelectedProduct(product)}
                            className="mt-1 text-left font-serif text-[1.3rem] leading-snug text-obsidian hover:text-gold-600 transition-colors"
                          >
                            {product.name}
                          </button>
                          <p className="mt-0.5 text-xs text-stone-500 font-light line-clamp-1">
                            {product.subtitle}
                          </p>
                        </div>

                        <div className="mt-3 flex items-center justify-between">
                          <span className="text-sm text-obsidian tracking-wide">
                            {formatNaira(product.price)}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleAddToBag(product)}
                            className="sm:hidden text-[10px] uppercase tracking-[0.18em] text-gold-600 underline underline-offset-4"
                          >
                            + Add
                          </button>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        </section>

        {/* ============================================================
            THE ART OF GIFTING — Editorial Split Feature
        ============================================================ */}
        <section className="bg-stone-100 border-y border-stone-200/90">
          <div className="mx-auto max-w-[1380px] grid grid-cols-1 lg:grid-cols-12 items-stretch">
            <div className="lg:col-span-6 relative min-h-[380px] sm:min-h-[480px] overflow-hidden">
              <img
                src="/images/cat-gifts.jpg"
                alt="Nevora signature luxury gift presentation with cream linen box and satin ribbon"
                className="w-full h-full object-cover"
              />
            </div>

            <div className="lg:col-span-6 px-6 sm:px-12 lg:px-16 py-16 sm:py-24 flex flex-col justify-center">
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
        <section id="our-story" className="py-24 sm:py-32 scroll-mt-20">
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
                Curated finds for everyday living. Receive private previews of new seasonal drops,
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
                  <li>hello@nevora.ng</li>
                  <li>Lagos, Nigeria</li>
                  <li className="text-stone-500">Mon – Sat · 9am – 6pm WAT</li>
                </ul>
              </div>
            </div>
          </div>

          <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-[11px] text-stone-500">
            <p>© {new Date().getFullYear()} NEVORA. All rights reserved.</p>
            <p className="tracking-[0.18em] uppercase text-[10px]">
              Home · Party · Lifestyle — Lagos
            </p>
          </div>
        </div>
      </footer>

      {/* ============================================================
          MODALS, DRAWERS & QUIET TOAST
      ============================================================ */}
      <ProductModal
        product={selectedProduct}
        isSaved={selectedProduct ? savedIds.includes(selectedProduct.id) : false}
        onClose={() => setSelectedProduct(null)}
        onToggleSave={handleToggleSave}
        onAddToBag={handleAddToBag}
      />

      <CartDrawer
        open={bagOpen}
        items={cartItems}
        giftWrap={giftWrap}
        giftNote={giftNote}
        onClose={() => setBagOpen(false)}
        onUpdateQty={handleUpdateQty}
        onRemoveItem={handleRemoveItem}
        onToggleGiftWrap={setGiftWrap}
        onChangeGiftNote={setGiftNote}
        onProceedToCheckout={() => {
          setBagOpen(false);
          setCheckoutOpen(true);
        }}
      />

      <CheckoutModal
        open={checkoutOpen}
        items={cartItems}
        giftWrap={giftWrap}
        giftNote={giftNote}
        onClose={() => setCheckoutOpen(false)}
        onOrderComplete={() => {
          setCartItems([]);
          setGiftNote('');
        }}
      />

      <SearchOverlay
        open={searchOpen}
        query={searchQuery}
        products={PRODUCTS}
        onChangeQuery={setSearchQuery}
        onClose={() => setSearchOpen(false)}
        onSelectProduct={(p) => setSelectedProduct(p)}
      />

      <BespokeModal open={bespokeOpen} onClose={() => setBespokeOpen(false)} />

      {/* Understated Toast Notification */}
      {toastMessage && (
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
