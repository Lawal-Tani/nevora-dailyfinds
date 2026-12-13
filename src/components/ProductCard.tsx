import React, { useEffect, useState } from 'react';
import { Heart, Tag } from 'lucide-react';
import { Product, formatNaira, getSavingsPercent } from '../data/products';

interface ProductCardProps {
  product: Product;
  isSaved: boolean;
  onInspect: (product: Product) => void;
  onToggleSave: (productId: string) => void;
  onQuickAdd: (product: Product, variant?: string) => void;
}

export const ProductCard: React.FC<ProductCardProps> = ({
  product,
  isSaved,
  onInspect,
  onToggleSave,
  onQuickAdd,
}) => {
  const [selectedVariant, setSelectedVariant] = useState<string>(product.variants[0] || 'Standard');

  useEffect(() => {
    setSelectedVariant(product.variants[0] || 'Standard');
  }, [product.id, product.variants]);

  const showVariantChips =
    product.variants.length > 1 ||
    (product.variants.length === 1 && product.variants[0].toLowerCase() !== 'standard');
  const isDiscounted = Boolean(product.compareAtPrice && product.compareAtPrice > product.price);
  const pctOff = getSavingsPercent(product);
  const soldOut = product.inStock === false;

  return (
    <article className="group flex flex-col h-full">
      {/* Uniform 1:1 clean editorial square studio frame */}
      <div className="relative aspect-square bg-stone-100 overflow-hidden">
        <button
          type="button"
          onClick={() => onInspect(product)}
          className="block w-full h-full focus:outline-none"
          aria-label={`Inspect ${product.name}`}
        >
          <img
            src={product.image}
            alt={product.name}
            className="w-full h-full object-cover group-hover:scale-[1.035] transition-transform duration-700 ease-luxury"
          />
        </button>

        {/* Save / Wishlist icon */}
        <button
          type="button"
          onClick={() => onToggleSave(product.id)}
          className="absolute top-3 right-3 p-2 bg-alabaster/90 backdrop-blur-[2px] text-obsidian hover:text-gold-600 transition-colors"
          aria-label={isSaved ? 'Remove from saved' : 'Save piece'}
        >
          <Heart
            className={`w-3.5 h-3.5 stroke-[1.5] ${
              isSaved ? 'fill-gold-500 text-gold-500' : ''
            }`}
          />
        </button>

        {/* Signature bottom-left Deal / Sold Out badge */}
        {soldOut ? (
          <div className="pointer-events-none absolute bottom-3 left-3 bg-obsidian text-alabaster px-3 py-1 text-[9px] uppercase tracking-[0.2em]">
            Sold Out
          </div>
        ) : product.isDailyDeal ? (
          <div className="pointer-events-none absolute bottom-3 left-3 bg-alabaster/95 backdrop-blur-[2px] border border-obsidian/80 px-2.5 py-1 flex items-center gap-1.5 shadow-sm">
            <Tag className="w-2.5 h-2.5 text-gold-600 stroke-[1.8]" />
            <span className="text-[9px] font-medium uppercase tracking-[0.18em] text-obsidian">
              {product.dealLabel || 'NEVORA DAILY DEAL'}
            </span>
          </div>
        ) : product.tag ? (
          <div className="pointer-events-none absolute bottom-3 left-3 bg-alabaster/95 backdrop-blur-[2px] border border-stone-300 px-2.5 py-1 text-[9px] uppercase tracking-[0.18em] text-obsidian">
            {product.tag}
          </div>
        ) : null}
      </div>

      {/* Product Copy, Sizes & Pricing */}
      <div className="mt-4 flex flex-col flex-1 justify-between">
        <div>
          <p className="text-[10px] uppercase tracking-[0.18em] text-stone-500">
            {product.category}
          </p>

          <button
            type="button"
            onClick={() => onInspect(product)}
            className="mt-1 text-left font-serif text-[1.35rem] leading-[1.2] text-obsidian group-hover:underline underline-offset-4 decoration-gold-500/70 transition-colors"
          >
            {product.name}
          </button>

          <p className="mt-1 text-xs text-stone-500 font-light line-clamp-2 leading-relaxed">
            {product.subtitle}
          </p>

          {/* Compact interactive sizes / options selector right on the card */}
          {showVariantChips && !soldOut && (
            <div className="mt-3 flex flex-wrap gap-1.5">
              {product.variants.slice(0, 6).map((variant) => {
                const active = selectedVariant === variant;
                return (
                  <button
                    key={variant}
                    type="button"
                    onClick={() => setSelectedVariant(variant)}
                    className={`min-w-[28px] px-2 py-1 text-[10px] tracking-wide border transition-colors ${
                      active
                        ? 'border-obsidian bg-obsidian text-alabaster font-medium'
                        : 'border-stone-200 bg-porcelain text-stone-600 hover:border-obsidian hover:text-obsidian'
                    }`}
                  >
                    {variant}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Stacked Compare-At & Current Price + Full-Width CTA */}
        <div className="mt-4">
          <div className="min-h-[44px] flex flex-col justify-end">
            {isDiscounted && product.compareAtPrice ? (
              <>
                <div className="flex items-center gap-2">
                  <span className="text-xs text-stone-400 line-through">
                    {formatNaira(product.compareAtPrice)}
                  </span>
                  <span className="text-[10px] uppercase tracking-[0.14em] text-gold-600 font-medium">
                    Save {pctOff}%
                  </span>
                </div>
                <span className="text-[15px] font-medium text-obsidian tracking-wide mt-0.5">
                  {formatNaira(product.price)}
                </span>
              </>
            ) : (
              <span className="text-[15px] font-medium text-obsidian tracking-wide">
                {formatNaira(product.price)}
              </span>
            )}
          </div>

          <button
            type="button"
            disabled={soldOut}
            onClick={() => onQuickAdd(product, selectedVariant)}
            className={`mt-3.5 w-full h-11 text-[10px] uppercase tracking-[0.2em] font-medium transition-colors duration-300 border ${
              soldOut
                ? 'border-stone-200 bg-stone-100 text-stone-400 cursor-not-allowed'
                : 'border-obsidian bg-transparent text-obsidian hover:bg-obsidian hover:text-alabaster'
            }`}
          >
            {soldOut ? 'Sold Out' : 'Add to Bag'}
          </button>
        </div>
      </div>
    </article>
  );
};
