import React, { useEffect, useState } from 'react';
import { Heart, ShoppingCart, Star, Zap } from 'lucide-react';
import { Product, formatNaira } from '../data/products';

interface ProductCardProps {
  product: Product;
  isSaved: boolean;
  onInspect: (product: Product) => void;
  onReview?: (product: Product) => void;
  onToggleSave: (productId: string) => void;
  onQuickAdd: (product: Product, variant?: string) => void;
}

export const ProductCard: React.FC<ProductCardProps> = ({
  product,
  isSaved,
  onInspect,
  onReview,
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
  const soldOut = product.inStock === false;
  const reviewCount = Number(product.reviewCount ?? 0);
  const rating = reviewCount > 0 ? Math.min(5, Math.max(0, Number(product.rating ?? 0))) : 0;
  const filledStars = Math.round(rating);
  const soldCount = Number(product.soldCount ?? 0);
  const showLowStock =
    !soldOut &&
    typeof product.stockCount === 'number' &&
    product.stockCount > 0 &&
    product.stockCount <= 12;
  const positivePercent = Math.min(100, Math.round((rating / 5) * 100));

  return (
    <article className="group flex flex-col h-full">
      {/* Clean 1:1 square studio image */}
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

        {/* Subtle Save / Wishlist icon */}
        <button
          type="button"
          onClick={() => onToggleSave(product.id)}
          className="absolute top-2.5 right-2.5 p-1.5 sm:p-2 bg-alabaster/90 backdrop-blur-[2px] text-obsidian hover:text-gold-600 transition-colors"
          aria-label={isSaved ? 'Remove from saved' : 'Save piece'}
        >
          <Heart
            className={`w-3.5 h-3.5 stroke-[1.5] ${
              isSaved ? 'fill-gold-500 text-gold-500' : ''
            }`}
          />
        </button>

        {soldOut && (
          <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-obsidian/85 text-alabaster text-center py-1.5 text-[9px] uppercase tracking-[0.22em]">
            Sold Out
          </div>
        )}
      </div>

      {/* Reference-Aligned Clean Card Body (NEVORA Luxury Palette) */}
      <div className="mt-2.5 sm:mt-3 flex flex-col flex-1 justify-between">
        <div>
          {/* Row 1: Inline Daily Deal Badge + Single-Line Title */}
          <button
            type="button"
            onClick={() => onInspect(product)}
            className="w-full text-left flex items-center gap-1.5 group-hover:text-gold-700 transition-colors"
          >
            {product.isDailyDeal && !soldOut && (
              <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 bg-gold-500 text-alabaster text-[8px] sm:text-[9px] font-medium uppercase tracking-[0.12em] shrink-0">
                <Zap className="w-2.5 h-2.5 fill-current" />
                <span>{product.dealLabel === 'LIMITED OFFER' ? 'LIMITED' : 'DAILY DEAL'}</span>
              </span>
            )}
            <span className="text-xs sm:text-[13.5px] font-normal text-stone-800 truncate leading-snug">
              {product.name}
            </span>
          </button>

          {/* Row 2: Price + Compare-At + Sold Count + 1-Tap Cart Button */}
          <div className="mt-1.5 flex items-center justify-between gap-2">
            <div className="flex items-baseline flex-wrap gap-x-1.5 gap-y-0.5 min-w-0">
              <span
                className={`text-sm sm:text-[16px] font-semibold tracking-tight ${
                  isDiscounted ? 'text-gold-600' : 'text-obsidian'
                }`}
              >
                {formatNaira(product.price)}
              </span>

              {isDiscounted && product.compareAtPrice && (
                <span className="text-[11px] text-stone-400 line-through">
                  {formatNaira(product.compareAtPrice)}
                </span>
              )}

              {soldCount > 0 && (
                <span className="text-[11px] text-stone-500 whitespace-nowrap">
                  {soldCount} sold
                </span>
              )}
            </div>

            <button
              type="button"
              disabled={soldOut}
              onClick={() => onQuickAdd(product, selectedVariant)}
              className={`shrink-0 h-8 w-8 sm:h-9 sm:w-9 flex items-center justify-center rounded-full border transition-colors ${
                soldOut
                  ? 'border-stone-200 text-stone-300 cursor-not-allowed'
                  : 'border-stone-300 bg-porcelain text-obsidian hover:border-obsidian hover:bg-obsidian hover:text-alabaster'
              }`}
              aria-label={`Add ${product.name} (${selectedVariant}) to bag`}
              title={`Add to bag (${selectedVariant})`}
            >
              <ShoppingCart className="w-3.5 h-3.5 sm:w-4 sm:h-4 stroke-[1.6]" />
            </button>
          </div>

          {/* Row 3: Low-Stock Scarcity Callout */}
          {showLowStock && (
            <p className="mt-1 text-[10px] sm:text-[11px] font-medium uppercase tracking-[0.08em] text-gold-600">
              Only {product.stockCount} left
            </p>
          )}

          {/* Row 4: Customer-Driven 5-Star Rating + Review Action */}
          <button
            type="button"
            onClick={() => (onReview ? onReview(product) : onInspect(product))}
            className="mt-1.5 flex items-center gap-1.5 text-left group/rev"
            title="Read or write a customer review"
          >
            <span className="inline-flex items-center gap-0.5" aria-label={reviewCount > 0 ? `${rating} out of 5 stars` : 'No reviews yet'}>
              {[1, 2, 3, 4, 5].map((idx) => (
                <Star
                  key={idx}
                  className={`w-3 h-3 ${
                    idx <= filledStars
                      ? 'fill-obsidian text-obsidian'
                      : 'fill-transparent text-stone-300'
                  }`}
                />
              ))}
            </span>

            {reviewCount > 0 ? (
              rating >= 4.8 ? (
                <span className="text-[10.5px] sm:text-[11px] text-gold-600 font-medium">
                  {positivePercent}% positive ({reviewCount})
                </span>
              ) : (
                <span className="text-[10.5px] sm:text-[11px] text-stone-600">
                  {rating.toFixed(1)} ({reviewCount})
                </span>
              )
            ) : (
              <span className="text-[10.5px] sm:text-[11px] text-stone-400 group-hover/rev:text-gold-600 transition-colors">
                Rate &amp; review
              </span>
            )}
          </button>
        </div>

        {/* Row 5: Compact Interactive Sizes / Options Chips */}
        {showVariantChips && !soldOut && (
          <div className="mt-2.5 pt-2 border-t border-stone-200/70 flex flex-wrap gap-1">
            {product.variants.slice(0, 6).map((variant) => {
              const active = selectedVariant === variant;
              return (
                <button
                  key={variant}
                  type="button"
                  onClick={() => setSelectedVariant(variant)}
                  className={`min-w-[24px] px-1.5 py-0.5 text-[9.5px] sm:text-[10px] tracking-wide border transition-colors ${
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
    </article>
  );
};
