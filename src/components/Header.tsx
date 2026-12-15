import React, { useEffect, useState } from 'react';
import { Heart, Menu, Search, ShoppingBag, X } from 'lucide-react';
import { NevoraLogo } from './NevoraLogo';
import { Category } from '../data/products';

interface HeaderProps {
  announcementText?: string;
  bagCount: number;
  savedCount: number;
  activeCategory: Category;
  dealsOnly: boolean;
  onSelectCategory: (cat: Category) => void;
  onSelectDeals: () => void;
  onOpenBag: () => void;
  onOpenSearch: () => void;
  onToggleSavedFilter: () => void;
  showingSavedOnly: boolean;
  onOpenBespoke: () => void;
  onOpenTrackOrder: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  announcementText = 'Daily Deals Live — Up to 20% Off Selected Finds',
  bagCount,
  savedCount,
  dealsOnly,
  onSelectCategory,
  onSelectDeals,
  onOpenBag,
  onOpenSearch,
  onToggleSavedFilter,
  showingSavedOnly,
  onOpenBespoke,
  onOpenTrackOrder,
}) => {
  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const navigateToShop = (cat: Category) => {
    onSelectCategory(cat);
    setMobileMenuOpen(false);
    const el = document.getElementById('shop-edit');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const navigateToDeals = () => {
    onSelectDeals();
    setMobileMenuOpen(false);
    const el = document.getElementById('shop-edit');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const scrollToSection = (id: string) => {
    setMobileMenuOpen(false);
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <header className="sticky top-0 z-40 w-full">
      {/* Understated announcement ribbon */}
      <div className="bg-obsidian text-alabaster/90 px-4 py-2 text-center text-[10px] sm:text-[11px] tracking-[0.2em] uppercase">
        <span>{announcementText}</span>
        <span className="mx-3 text-gold-300 hidden sm:inline">·</span>
        <span className="hidden sm:inline">Same-Day Lagos Island Dispatch</span>
      </div>

      {/* Main Navigation */}
      <div
        className={`transition-all duration-500 ease-luxury ${
          scrolled
            ? 'bg-alabaster/95 backdrop-blur-md border-b border-stone-200/90 py-3'
            : 'bg-alabaster border-b border-stone-200/70 py-4'
        }`}
      >
        <div className="mx-auto max-w-[1380px] px-5 sm:px-8 lg:px-12 grid grid-cols-3 items-center">
          {/* Left: Desktop navigation + Mobile menu button */}
          <div className="flex items-center">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="lg:hidden p-1.5 -ml-1.5 text-obsidian hover:text-gold-500 transition-colors"
              aria-label="Toggle menu"
            >
              {mobileMenuOpen ? (
                <X className="w-5 h-5 stroke-[1.5]" />
              ) : (
                <Menu className="w-5 h-5 stroke-[1.5]" />
              )}
            </button>

            <nav className="hidden lg:flex items-center gap-6 text-[11px] uppercase tracking-[0.17em] text-stone-700 whitespace-nowrap">
              <button
                type="button"
                onClick={() => navigateToShop('All')}
                className="editorial-link hover:text-obsidian transition-colors"
              >
                Shop
              </button>
              <button
                type="button"
                onClick={navigateToDeals}
                className={`editorial-link transition-colors gap-1.5 font-medium ${
                  dealsOnly ? 'text-gold-600' : 'text-obsidian hover:text-gold-600'
                }`}
              >
                <span className="h-1.5 w-1.5 rounded-full bg-gold-500" />
                <span>Daily Deals</span>
              </button>
              <button
                type="button"
                onClick={() => navigateToShop('Home Essentials')}
                className="editorial-link hover:text-obsidian transition-colors"
              >
                Home
              </button>
              <button
                type="button"
                onClick={() => navigateToShop('Party Supplies')}
                className="editorial-link hover:text-obsidian transition-colors"
              >
                Party
              </button>
              <button
                type="button"
                onClick={() => navigateToShop('Curated Gifts')}
                className="editorial-link hover:text-obsidian transition-colors"
              >
                Gifts
              </button>
              <button
                type="button"
                onClick={() => scrollToSection('our-story')}
                className="editorial-link hover:text-obsidian transition-colors hidden xl:inline-flex"
              >
                Story
              </button>
            </nav>
          </div>

          {/* Center: Brand Logo */}
          <div className="flex justify-center">
            <a
              href="#top"
              onClick={(e) => {
                e.preventDefault();
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="focus:outline-none group"
              aria-label="NEVORA Home"
            >
              <NevoraLogo size="sm" />
            </a>
          </div>

          {/* Right: Utilities */}
          <div className="flex items-center justify-end gap-4 sm:gap-5">
            <button
              type="button"
              onClick={onOpenTrackOrder}
              className="hidden xl:inline-flex text-[11px] uppercase tracking-[0.18em] text-stone-600 hover:text-obsidian transition-colors editorial-link whitespace-nowrap"
            >
              Track Order
            </button>

            <button
              type="button"
              onClick={onOpenBespoke}
              className="hidden xl:inline-flex text-[11px] uppercase tracking-[0.18em] text-gold-600 hover:text-obsidian transition-colors editorial-link whitespace-nowrap"
            >
              Bespoke Gifting
            </button>

            <button
              type="button"
              onClick={onOpenSearch}
              className="p-1 text-obsidian hover:text-gold-500 transition-colors"
              aria-label="Search catalog"
            >
              <Search className="w-[18px] h-[18px] stroke-[1.5]" />
            </button>

            <button
              type="button"
              onClick={onToggleSavedFilter}
              className={`relative p-1 transition-colors ${
                showingSavedOnly ? 'text-gold-500' : 'text-obsidian hover:text-gold-500'
              }`}
              aria-label="Saved pieces"
              title="Saved pieces"
            >
              <Heart
                className={`w-[18px] h-[18px] stroke-[1.5] ${
                  showingSavedOnly ? 'fill-gold-500 text-gold-500' : ''
                }`}
              />
              {savedCount > 0 && (
                <span className="absolute -top-1 -right-1.5 text-[9px] font-medium text-gold-600">
                  {savedCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={onOpenBag}
              className="inline-flex items-center gap-2 text-obsidian hover:text-gold-500 transition-colors whitespace-nowrap"
              aria-label="Open shopping bag"
            >
              <ShoppingBag className="w-[18px] h-[18px] stroke-[1.5]" />
              <span className="text-[11px] uppercase tracking-[0.16em] font-medium hidden sm:inline">
                Bag ({bagCount})
              </span>
              <span className="text-[11px] font-medium sm:hidden">({bagCount})</span>
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Drawer Navigation */}
      {mobileMenuOpen && (
        <div className="lg:hidden bg-alabaster border-b border-stone-200 px-6 py-6">
          <nav className="flex flex-col gap-4 text-xs uppercase tracking-[0.2em] text-stone-800">
            <button
              type="button"
              onClick={navigateToDeals}
              className="text-left py-1.5 border-b border-stone-200/70 text-gold-600 font-medium flex items-center gap-2"
            >
              <span className="h-1.5 w-1.5 rounded-full bg-gold-500" />
              <span>Daily Deals &amp; Offers</span>
            </button>
            <button
              type="button"
              onClick={() => navigateToShop('All')}
              className="text-left py-1.5 border-b border-stone-200/70"
            >
              Shop All Pieces
            </button>
            <button
              type="button"
              onClick={() => navigateToShop('Home Essentials')}
              className="text-left py-1.5 border-b border-stone-200/70"
            >
              Home Essentials
            </button>
            <button
              type="button"
              onClick={() => navigateToShop('Party Supplies')}
              className="text-left py-1.5 border-b border-stone-200/70"
            >
              Party &amp; Hosting
            </button>
            <button
              type="button"
              onClick={() => navigateToShop('Curated Gifts')}
              className="text-left py-1.5 border-b border-stone-200/70"
            >
              Curated Gifts
            </button>
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onOpenBespoke();
              }}
              className="text-left py-1.5 border-b border-stone-200/70"
            >
              Bespoke &amp; Corporate Gifting
            </button>
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onOpenTrackOrder();
              }}
              className="text-left py-1.5 border-b border-stone-200/70"
            >
              Track Your Order
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('our-story')}
              className="text-left py-1.5"
            >
              Our Story
            </button>
          </nav>
        </div>
      )}
    </header>
  );
};
