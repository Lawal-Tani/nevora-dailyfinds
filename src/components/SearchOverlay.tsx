import React, { useEffect, useRef } from 'react';
import { ArrowRight, Search, X } from 'lucide-react';
import { Product, formatNaira } from '../data/products';

interface SearchOverlayProps {
  open: boolean;
  query: string;
  products: Product[];
  onChangeQuery: (q: string) => void;
  onClose: () => void;
  onSelectProduct: (product: Product) => void;
}

const SUGGESTED_TERMS = ['Amber Candle', 'Champagne Coupes', 'Travertine', 'Gift Box', 'Linen'];

export const SearchOverlay: React.FC<SearchOverlayProps> = ({
  open,
  query,
  products,
  onChangeQuery,
  onClose,
  onSelectProduct,
}) => {
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setTimeout(() => inputRef.current?.focus(), 60);
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const trimmed = query.trim().toLowerCase();
  const matches = trimmed
    ? products.filter(
        (p) =>
          p.name.toLowerCase().includes(trimmed) ||
          p.subtitle.toLowerCase().includes(trimmed) ||
          p.category.toLowerCase().includes(trimmed) ||
          p.description.toLowerCase().includes(trimmed)
      )
    : products.slice(0, 4);

  return (
    <div
      className="fixed inset-0 z-50 bg-obsidian/45 backdrop-blur-[2px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Search Nevora"
    >
      <div
        className="w-full bg-alabaster border-b border-stone-200 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto max-w-[1160px] px-6 sm:px-10 py-8">
          <div className="flex items-center gap-4 border-b border-obsidian/80 pb-3">
            <Search className="w-5 h-5 stroke-[1.4] text-stone-500" />
            <input
              ref={inputRef}
              type="text"
              value={query}
              onChange={(e) => onChangeQuery(e.target.value)}
              placeholder="Search candles, crystal coupes, linen, gift boxes..."
              className="w-full bg-transparent font-serif text-2xl sm:text-3xl text-obsidian placeholder:text-stone-400 focus:outline-none"
            />
            {query && (
              <button
                type="button"
                onClick={() => onChangeQuery('')}
                className="text-[11px] uppercase tracking-[0.16em] text-stone-500 hover:text-obsidian"
              >
                Clear
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 text-obsidian hover:text-gold-600 transition-colors"
              aria-label="Close search"
            >
              <X className="w-5 h-5 stroke-[1.5]" />
            </button>
          </div>

          {/* Quick suggestions */}
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <span className="text-[10px] uppercase tracking-[0.2em] text-stone-500 mr-2">
              Suggested:
            </span>
            {SUGGESTED_TERMS.map((term) => (
              <button
                key={term}
                type="button"
                onClick={() => onChangeQuery(term)}
                className="px-3 py-1 text-xs border border-stone-200 text-stone-700 hover:border-obsidian hover:text-obsidian transition-colors"
              >
                {term}
              </button>
            ))}
          </div>

          {/* Live Results */}
          <div className="mt-8">
            <div className="flex items-center justify-between mb-4">
              <span className="text-[10px] uppercase tracking-[0.22em] text-stone-500">
                {trimmed ? `${matches.length} matching pieces` : 'Featured Selections'}
              </span>
            </div>

            {matches.length === 0 ? (
              <p className="py-8 text-sm text-stone-500">
                No pieces matched “{query}”. Try searching for candles, glassware, stoneware, or gifts.
              </p>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-5">
                {matches.slice(0, 4).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      onSelectProduct(item);
                      onClose();
                    }}
                    className="group text-left"
                  >
                    <div className="aspect-[4/5] bg-stone-100 overflow-hidden">
                      <img
                        src={item.image}
                        alt={item.name}
                        className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500 ease-luxury"
                      />
                    </div>
                    <p className="mt-2.5 text-[10px] uppercase tracking-[0.16em] text-stone-500">
                      {item.category}
                    </p>
                    <p className="mt-0.5 font-serif text-lg text-obsidian group-hover:text-gold-600 transition-colors flex items-center justify-between">
                      <span className="truncate">{item.name}</span>
                      <ArrowRight className="w-3.5 h-3.5 opacity-0 group-hover:opacity-100 transition-opacity shrink-0 ml-1" />
                    </p>
                    <p className="text-xs text-stone-700 mt-0.5">{formatNaira(item.price)}</p>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
