import React, { useEffect } from 'react';
import { Gift, Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { FREE_DELIVERY_THRESHOLD, Product, formatNaira } from '../data/products';

export interface CartItem {
  product: Product;
  variant: string;
  quantity: number;
}

interface CartDrawerProps {
  open: boolean;
  items: CartItem[];
  giftWrap: boolean;
  giftNote: string;
  freeDeliveryThreshold?: number;
  checkingOut?: boolean;
  checkoutError?: string | null;
  onClose: () => void;
  onUpdateQty: (productId: string, variant: string, delta: number) => void;
  onRemoveItem: (productId: string, variant: string) => void;
  onToggleGiftWrap: (checked: boolean) => void;
  onChangeGiftNote: (note: string) => void;
  onProceedToCheckout: () => void;
}

export const CartDrawer: React.FC<CartDrawerProps> = ({
  open,
  items,
  giftWrap,
  giftNote,
  freeDeliveryThreshold = FREE_DELIVERY_THRESHOLD,
  checkingOut = false,
  checkoutError = null,
  onClose,
  onUpdateQty,
  onRemoveItem,
  onToggleGiftWrap,
  onChangeGiftNote,
  onProceedToCheckout,
}) => {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    if (open) {
      document.body.style.overflow = 'hidden';
      window.addEventListener('keydown', onKeyDown);
    }
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onClose]);

  if (!open) return null;

  const getItemUnitPrice = (item: CartItem) => {
    const matched = item.product.variantDetails?.find((v) => v.title === item.variant);
    return matched ? matched.price : item.product.price;
  };

  const getItemComparePrice = (item: CartItem) => {
    const matched = item.product.variantDetails?.find((v) => v.title === item.variant);
    return matched ? matched.compareAtPrice : item.product.compareAtPrice;
  };

  const subtotal = items.reduce((sum, item) => sum + getItemUnitPrice(item) * item.quantity, 0);
  const totalSavings = items.reduce((sum, item) => {
    const unit = getItemUnitPrice(item);
    const compare = getItemComparePrice(item);
    if (compare && compare > unit) {
      return sum + (compare - unit) * item.quantity;
    }
    return sum;
  }, 0);
  const remainingForFreeDelivery = Math.max(0, freeDeliveryThreshold - subtotal);
  const progressPct =
    freeDeliveryThreshold > 0
      ? Math.min(100, (subtotal / freeDeliveryThreshold) * 100)
      : 100;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-obsidian/45 backdrop-blur-[2px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Shopping bag"
    >
      <div
        className="w-full max-w-md bg-alabaster h-full flex flex-col border-l border-stone-200 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-5 border-b border-stone-200 flex items-center justify-between">
          <div>
            <h2 className="font-serif text-2xl font-normal text-obsidian">Your Bag</h2>
            <p className="text-[11px] uppercase tracking-[0.18em] text-stone-500 mt-0.5">
              {items.reduce((acc, i) => acc + i.quantity, 0)} Selected{' '}
              {items.reduce((acc, i) => acc + i.quantity, 0) === 1 ? 'Piece' : 'Pieces'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 text-stone-600 hover:text-obsidian transition-colors"
            aria-label="Close bag"
          >
            <X className="w-5 h-5 stroke-[1.5]" />
          </button>
        </div>

        {/* Complimentary Delivery Progress */}
        {items.length > 0 && (
          <div className="px-6 py-3.5 bg-stone-50 border-b border-stone-200/80">
            <p className="text-xs text-stone-700">
              {remainingForFreeDelivery === 0 ? (
                <span className="text-gold-600 font-medium">
                  Complimentary Lagos Island courier delivery unlocked.
                </span>
              ) : (
                <>
                  Add <span className="font-medium text-obsidian">{formatNaira(remainingForFreeDelivery)}</span>{' '}
                  more for complimentary Lagos Island delivery.
                </>
              )}
            </p>
            <div className="mt-2 h-[2px] w-full bg-stone-200 overflow-hidden">
              <div
                className="h-full bg-gold-500 transition-all duration-500 ease-luxury"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>
        )}

        {/* Bag Items */}
        <div className="flex-1 overflow-y-auto px-6 py-5">
          {items.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-12">
              <ShoppingBag className="w-8 h-8 stroke-[1.2] text-stone-400 mb-4" />
              <p className="font-serif text-2xl text-obsidian">Your bag is empty</p>
              <p className="mt-2 text-xs text-stone-500 max-w-[240px] leading-relaxed">
                Explore curated home essentials, hosting pieces, and ready-to-present gifts.
              </p>
              <button
                type="button"
                onClick={onClose}
                className="mt-7 px-7 py-3 bg-obsidian text-alabaster text-[11px] uppercase tracking-[0.2em] hover:bg-gold-600 transition-colors"
              >
                Explore the Edit
              </button>
            </div>
          ) : (
            <div className="space-y-6">
              {items.map((item) => (
                <div
                  key={`${item.product.id}-${item.variant}`}
                  className="flex gap-4 pb-6 border-b border-stone-200/80 last:border-b-0"
                >
                  <div className="w-20 h-24 bg-stone-100 shrink-0 overflow-hidden">
                    <img
                      src={item.product.image}
                      alt={item.product.name}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="flex-1 flex flex-col justify-between">
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="font-serif text-lg text-obsidian leading-snug">
                          {item.product.name}
                        </h3>
                        <button
                          type="button"
                          onClick={() => onRemoveItem(item.product.id, item.variant)}
                          className="text-stone-400 hover:text-obsidian transition-colors p-0.5"
                          aria-label={`Remove ${item.product.name}`}
                        >
                          <Trash2 className="w-3.5 h-3.5 stroke-[1.5]" />
                        </button>
                      </div>
                      <p className="text-[11px] text-stone-500 mt-0.5">{item.variant}</p>
                    </div>

                    <div className="flex items-center justify-between mt-3">
                      <div className="inline-flex items-center border border-stone-300">
                        <button
                          type="button"
                          onClick={() => onUpdateQty(item.product.id, item.variant, -1)}
                          className="px-2.5 py-1 text-stone-600 hover:text-obsidian"
                          aria-label="Decrease quantity"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="px-2.5 text-xs font-medium">{item.quantity}</span>
                        <button
                          type="button"
                          onClick={() => onUpdateQty(item.product.id, item.variant, 1)}
                          className="px-2.5 py-1 text-stone-600 hover:text-obsidian"
                          aria-label="Increase quantity"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>
                      <span className="text-sm text-obsidian">
                        {formatNaira(getItemUnitPrice(item) * item.quantity)}
                      </span>
                    </div>
                  </div>
                </div>
              ))}

              {/* Complimentary Gift Presentation Option */}
              <div className="pt-2">
                <label className="flex items-start gap-3 cursor-pointer p-4 bg-stone-50 border border-stone-200/90">
                  <input
                    type="checkbox"
                    checked={giftWrap}
                    onChange={(e) => onToggleGiftWrap(e.target.checked)}
                    className="mt-0.5 accent-obsidian"
                  />
                  <div className="flex-1">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-medium text-obsidian flex items-center gap-1.5">
                        <Gift className="w-3.5 h-3.5 text-gold-600 stroke-[1.5]" />
                        Signature Nevora Gift Wrapping
                      </span>
                      <span className="text-[10px] uppercase tracking-[0.16em] text-gold-600">
                        Complimentary
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] text-stone-500 leading-relaxed">
                      Cotton wrapping paper, champagne satin ribbon &amp; handwritten card.
                    </p>
                  </div>
                </label>

                {giftWrap && (
                  <div className="mt-3">
                    <label
                      htmlFor="gift-note"
                      className="block text-[10px] uppercase tracking-[0.18em] text-stone-500 mb-1.5"
                    >
                      Handwritten Card Message (Optional)
                    </label>
                    <textarea
                      id="gift-note"
                      rows={2}
                      value={giftNote}
                      onChange={(e) => onChangeGiftNote(e.target.value)}
                      placeholder="Warmest wishes for your new home..."
                      className="w-full bg-porcelain border border-stone-300 px-3 py-2 text-xs text-obsidian placeholder:text-stone-400 focus:outline-none focus:border-obsidian resize-none"
                    />
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        {items.length > 0 && (
          <div className="p-6 border-t border-stone-200 bg-porcelain">
            {totalSavings > 0 && (
              <div className="flex items-center justify-between text-xs mb-2 text-gold-600">
                <span>Daily Deal Savings</span>
                <span className="font-medium">−{formatNaira(totalSavings)}</span>
              </div>
            )}
            <div className="flex items-center justify-between text-sm mb-1.5">
              <span className="text-stone-600">Subtotal</span>
              <span className="font-medium text-obsidian text-base">{formatNaira(subtotal)}</span>
            </div>
            <p className="text-[11px] text-stone-500 mb-5">
              Lagos courier or studio collection selected at checkout.
            </p>
            {checkoutError && (
              <p className="text-xs text-red-700 mb-3">{checkoutError}</p>
            )}
            <button
              type="button"
              disabled={checkingOut}
              onClick={onProceedToCheckout}
              className="w-full h-12 bg-obsidian text-alabaster text-[11px] uppercase tracking-[0.22em] hover:bg-gold-600 transition-colors duration-300 disabled:opacity-60"
            >
              {checkingOut ? 'Preparing Secure Checkout…' : 'Proceed to Checkout'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
