import React, { useEffect, useState } from 'react';
import { Check, Gift, Package, Search, Truck, X } from 'lucide-react';
import { formatNaira } from '../data/products';
import { StoreOrder, trackOrder } from '../lib/storeApi';

interface TrackOrderModalProps {
  open: boolean;
  initialOrder?: StoreOrder | null;
  onClose: () => void;
}

const STEPS = ['pending', 'confirmed', 'dispatched', 'delivered'] as const;

function stepIndex(status: string): number {
  const idx = STEPS.indexOf(status as (typeof STEPS)[number]);
  return idx === -1 ? 0 : idx;
}

export const TrackOrderModal: React.FC<TrackOrderModalProps> = ({
  open,
  initialOrder = null,
  onClose,
}) => {
  const [orderRef, setOrderRef] = useState('');
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [order, setOrder] = useState<StoreOrder | null>(initialOrder);

  useEffect(() => {
    if (initialOrder) {
      setOrder(initialOrder);
      setOrderRef(initialOrder.orderRef);
      setEmail(initialOrder.customerEmail);
    }
  }, [initialOrder]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    if (open) {
      window.addEventListener('keydown', onKey);
    }
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const handleLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const found = await trackOrder(orderRef, email);
      setOrder(found);
    } catch (err) {
      setOrder(null);
      setError(err instanceof Error ? err.message : 'Unable to locate that order.');
    } finally {
      setLoading(false);
    }
  };

  const currentStep = order ? stepIndex(order.fulfillmentStatus) : 0;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-obsidian/55 backdrop-blur-[2px] p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Track Your Order"
    >
      <div
        className="w-full max-w-xl max-h-[92vh] overflow-y-auto bg-alabaster border border-stone-200 p-6 sm:p-9 relative shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute top-5 right-5 p-1.5 text-stone-500 hover:text-obsidian transition-colors"
          aria-label="Close order tracker"
        >
          <X className="w-5 h-5 stroke-[1.5]" />
        </button>

        <p className="text-[10px] uppercase tracking-[0.22em] text-gold-600">
          NEVORA Client Care · Dispatch Status
        </p>
        <h3 className="mt-2 font-serif text-3xl text-obsidian">Track Your Order</h3>
        <p className="mt-1.5 text-xs text-stone-600">
          Enter the order reference (e.g. <span className="text-obsidian font-medium">NEV-229471</span>)
          and the email address used at checkout.
        </p>

        <form onSubmit={handleLookup} className="mt-5 grid grid-cols-1 sm:grid-cols-12 gap-3">
          <input
            required
            type="text"
            value={orderRef}
            onChange={(e) => setOrderRef(e.target.value)}
            placeholder="NEV-123456"
            className="sm:col-span-4 bg-porcelain border border-stone-300 px-3.5 py-2.5 text-xs uppercase text-obsidian focus:outline-none focus:border-obsidian"
          />
          <input
            required
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@email.com"
            className="sm:col-span-5 bg-porcelain border border-stone-300 px-3.5 py-2.5 text-xs text-obsidian focus:outline-none focus:border-obsidian"
          />
          <button
            type="submit"
            disabled={loading}
            className="sm:col-span-3 h-10 bg-obsidian text-alabaster text-[10px] uppercase tracking-[0.2em] hover:bg-gold-600 transition-colors inline-flex items-center justify-center gap-1.5 disabled:opacity-60"
          >
            <Search className="w-3.5 h-3.5" />
            <span>{loading ? 'Checking' : 'Track'}</span>
          </button>
        </form>

        {error && (
          <div className="mt-4 p-3.5 bg-red-50 border border-red-200 text-xs text-red-800">
            {error}
          </div>
        )}

        {order && (
          <div className="mt-7 pt-6 border-t border-stone-200 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="font-serif text-2xl text-obsidian">{order.orderRef}</p>
                <p className="text-xs text-stone-500 mt-0.5">
                  {order.customerName} · {order.deliveryZoneLabel}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <span
                  className={`px-2.5 py-1 text-[10px] uppercase tracking-[0.16em] border ${
                    order.paymentStatus === 'paid'
                      ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                      : 'border-gold-300 bg-gold-100/70 text-gold-700'
                  }`}
                >
                  Payment: {order.paymentStatus}
                </span>
              </div>
            </div>

            {order.fulfillmentStatus === 'cancelled' ? (
              <div className="p-4 bg-stone-100 border border-stone-300 text-xs text-stone-700">
                This order has been marked as cancelled. Reach out to{' '}
                <span className="font-medium text-obsidian">help@nevoradailyfinds.com</span> for
                assistance.
              </div>
            ) : (
              <div className="grid grid-cols-4 gap-2">
                {[
                  { key: 'pending', label: 'Received', icon: Package },
                  { key: 'confirmed', label: 'Confirmed', icon: Check },
                  { key: 'dispatched', label: 'Dispatched', icon: Truck },
                  { key: 'delivered', label: 'Delivered', icon: Gift },
                ].map((step, idx) => {
                  const Icon = step.icon;
                  const reached = idx <= currentStep;
                  return (
                    <div
                      key={step.key}
                      className={`p-3 border text-center transition-colors ${
                        reached
                          ? 'border-obsidian bg-porcelain text-obsidian'
                          : 'border-stone-200 bg-alabaster text-stone-400'
                      }`}
                    >
                      <Icon
                        className={`w-4 h-4 mx-auto mb-1.5 ${
                          reached ? 'text-gold-600' : 'text-stone-300'
                        }`}
                      />
                      <p className="text-[10px] uppercase tracking-[0.14em] font-medium">
                        {step.label}
                      </p>
                    </div>
                  );
                })}
              </div>
            )}

            <div className="bg-porcelain border border-stone-200 p-4 space-y-2.5 text-xs">
              {order.items.map((item, idx) => (
                <div key={`${item.productId}-${idx}`} className="flex justify-between gap-2">
                  <span className="text-stone-700">
                    <span className="text-obsidian font-medium">{item.name}</span> ({item.variant}) ×{' '}
                    {item.quantity}
                  </span>
                  <span className="text-obsidian">{formatNaira(item.unitPrice * item.quantity)}</span>
                </div>
              ))}
              {order.giftWrap && (
                <div className="pt-2 border-t border-stone-200 text-gold-700">
                  Complimentary Satin Gift Wrap
                  {order.giftNote ? ` — “${order.giftNote}”` : ''}
                </div>
              )}
              <div className="pt-2 border-t border-stone-200 flex justify-between font-medium text-sm text-obsidian">
                <span>Total</span>
                <span>{formatNaira(order.total)}</span>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
