import React, { useEffect, useState } from 'react';
import { Check, Copy, CreditCard, ExternalLink, Lock, MessageCircle, X } from 'lucide-react';
import { formatNaira } from '../data/products';
import {
  DEFAULT_STORE_SETTINGS,
  StoreOrder,
  StoreSettings,
  buildDeliveryZones,
  initializePaystackOrder,
  submitOrder,
} from '../lib/storeApi';
import { CartItem } from './CartDrawer';
import { NevoraLogo } from './NevoraLogo';

interface CheckoutModalProps {
  open: boolean;
  items: CartItem[];
  giftWrap: boolean;
  giftNote: string;
  settings?: StoreSettings;
  verifiedOrder?: StoreOrder | null;
  onClose: () => void;
  onOrderCreated?: (order: StoreOrder) => void;
  onOrderComplete: () => void;
}

export const CheckoutModal: React.FC<CheckoutModalProps> = ({
  open,
  items,
  giftWrap,
  giftNote,
  settings = DEFAULT_STORE_SETTINGS,
  verifiedOrder = null,
  onClose,
  onOrderCreated,
  onOrderComplete,
}) => {
  const deliveryZones = buildDeliveryZones(settings);

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [zoneId, setZoneId] = useState(deliveryZones[0].id);
  const [paymentMethod, setPaymentMethod] = useState<'paystack' | 'whatsapp'>('paystack');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [completedOrder, setCompletedOrder] = useState<StoreOrder | null>(verifiedOrder);
  const [copiedSummary, setCopiedSummary] = useState(false);

  useEffect(() => {
    if (verifiedOrder) {
      setCompletedOrder(verifiedOrder);
    }
  }, [verifiedOrder]);

  if (!open) return null;

  const getItemUnitPrice = (item: CartItem) => {
    const matched = item.product.variantDetails?.find((v) => v.title === item.variant);
    return matched ? matched.price : item.product.price;
  };

  const subtotal = items.reduce((sum, item) => sum + getItemUnitPrice(item) * item.quantity, 0);
  const selectedZone = deliveryZones.find((z) => z.id === zoneId) ?? deliveryZones[0];
  const qualifiesForFreeIsland =
    selectedZone.id === 'island' && subtotal >= settings.freeDeliveryThreshold;
  const shippingFee = qualifiesForFreeIsland ? 0 : selectedZone.fee;
  const total = subtotal + shippingFee;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setSubmitError(null);
    const ref = `NEV-${Math.floor(100000 + Math.random() * 900000)}`;

    const payload = {
      orderRef: ref,
      customerName: fullName.trim(),
      customerEmail: email.trim(),
      customerPhone: phone.trim(),
      deliveryZoneId: selectedZone.id,
      deliveryZoneLabel: selectedZone.label,
      deliveryAddress: zoneId === 'pickup' ? 'Lagos Studio Collection' : address.trim(),
      items: items.map((i) => ({
        productId: i.product.id,
        name: i.product.name,
        variant: i.variant,
        quantity: i.quantity,
        unitPrice: getItemUnitPrice(i),
        image: i.product.image,
      })),
      giftWrap,
      giftNote: giftWrap ? giftNote.trim() : '',
      subtotal,
      shippingFee,
      total,
      paymentMethod,
    };

    try {
      if (paymentMethod === 'paystack') {
        const res = await initializePaystackOrder(payload);
        onOrderCreated?.(res.order);
        if (res.mode === 'paystack' && res.authorizationUrl) {
          onOrderComplete();
          window.location.href = res.authorizationUrl;
          return;
        }
        setCompletedOrder(res.order);
        onOrderComplete();
      } else {
        const saved = await submitOrder(payload);
        onOrderCreated?.(saved);
        setCompletedOrder(saved);
        onOrderComplete();
      }
    } catch (err) {
      setSubmitError(
        err instanceof Error ? err.message : 'Unable to save your order right now. Please retry.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleDone = () => {
    setCompletedOrder(null);
    setFullName('');
    setEmail('');
    setPhone('');
    setAddress('');
    setSubmitError(null);
    onClose();
  };

  const orderRef = completedOrder?.orderRef || null;

  const copySummary = async () => {
    if (!completedOrder) return;
    try {
      const text = [
        `NEVORA Order ${completedOrder.orderRef}`,
        `Client: ${completedOrder.customerName} (${completedOrder.customerPhone})`,
        `Delivery: ${completedOrder.deliveryZoneLabel}`,
        completedOrder.deliveryAddress ? `Address: ${completedOrder.deliveryAddress}` : null,
        '',
        'Items:',
        ...completedOrder.items.map(
          (i) => `• ${i.name} (${i.variant}) × ${i.quantity} — ${formatNaira(i.unitPrice * i.quantity)}`
        ),
        '',
        completedOrder.giftWrap
          ? `Gift Wrapping: Complimentary${
              completedOrder.giftNote ? ` — Note: "${completedOrder.giftNote}"` : ''
            }`
          : null,
        `Delivery Fee: ${
          completedOrder.shippingFee === 0
            ? 'Complimentary'
            : formatNaira(completedOrder.shippingFee)
        }`,
        `Total: ${formatNaira(completedOrder.total)}`,
      ]
        .filter(Boolean)
        .join('\n');

      await navigator.clipboard.writeText(text);
      setCopiedSummary(true);
      setTimeout(() => setCopiedSummary(false), 2000);
    } catch {
      // Clipboard API unavailable in restricted context
    }
  };

  const cleanWaNumber = settings.whatsappNumber.replace(/[^\d]/g, '');
  const whatsappDirectUrl =
    completedOrder && cleanWaNumber
      ? `https://wa.me/${cleanWaNumber}?text=${encodeURIComponent(
          `Hello NEVORA! I just placed order ${completedOrder.orderRef} (${formatNaira(
            completedOrder.total
          )}) for ${completedOrder.customerName}.`
        )}`
      : null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-obsidian/60 backdrop-blur-[2px] p-0 sm:p-6"
      onClick={orderRef ? handleDone : onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Checkout"
    >
      <div
        className="w-full max-w-4xl max-h-[100vh] sm:max-h-[92vh] overflow-y-auto bg-alabaster border border-stone-200 shadow-2xl relative"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Bar */}
        <div className="px-6 sm:px-10 py-5 border-b border-stone-200 flex items-center justify-between bg-porcelain">
          <NevoraLogo size="sm" />
          <div className="flex items-center gap-4">
            <span className="hidden sm:inline-flex items-center gap-1.5 text-[10px] uppercase tracking-[0.2em] text-stone-500">
              <Lock className="w-3 h-3 text-gold-600" />
              Secure Checkout
            </span>
            <button
              type="button"
              onClick={orderRef ? handleDone : onClose}
              className="p-1.5 text-stone-600 hover:text-obsidian transition-colors"
              aria-label="Close checkout"
            >
              <X className="w-5 h-5 stroke-[1.5]" />
            </button>
          </div>
        </div>

        {completedOrder ? (
          <div className="p-8 sm:p-14 text-center max-w-xl mx-auto">
            <div className="mx-auto w-12 h-12 border border-gold-500 flex items-center justify-center text-gold-600 mb-6">
              <Check className="w-6 h-6 stroke-[1.5]" />
            </div>
            <p className="text-[10px] uppercase tracking-[0.24em] text-gold-600">
              Order Reference · {completedOrder.orderRef}
            </p>
            <h2 className="mt-2 font-serif text-4xl text-obsidian font-normal">
              {completedOrder.paymentStatus === 'paid'
                ? 'Payment Confirmed.'
                : `Thank you, ${completedOrder.customerName.split(' ')[0] || 'dear client'}.`}
            </h2>
            <p className="mt-3 text-sm text-stone-600 leading-relaxed">
              {completedOrder.paymentStatus === 'paid'
                ? 'Your Paystack payment has been verified and your order is confirmed at our Lagos studio. You can track dispatch anytime using your order reference.'
                : completedOrder.paymentMethod === 'whatsapp'
                ? 'Your order is reserved in our studio system. Send or copy your order summary below to finalize directly with our WhatsApp concierge (@nevora.ng).'
                : 'Your order is reserved in our studio system (payment pending). Our Lagos concierge will reach out with bank transfer / payment confirmation details, or you can track it anytime using your reference.'}
            </p>

            <div className="mt-7 p-5 bg-stone-50 border border-stone-200 text-left text-xs text-stone-700 space-y-2">
              <div className="flex justify-between">
                <span className="text-stone-500">Payment Status</span>
                <span
                  className={`uppercase tracking-[0.14em] font-medium ${
                    completedOrder.paymentStatus === 'paid' ? 'text-emerald-700' : 'text-gold-700'
                  }`}
                >
                  {completedOrder.paymentStatus}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-stone-500">Delivery Method</span>
                <span className="text-obsidian font-medium">
                  {completedOrder.deliveryZoneLabel}
                </span>
              </div>
              {completedOrder.deliveryAddress && (
                <div className="flex justify-between gap-4">
                  <span className="text-stone-500 shrink-0">Address</span>
                  <span className="text-right">{completedOrder.deliveryAddress}</span>
                </div>
              )}
              {completedOrder.giftWrap && (
                <div className="flex justify-between">
                  <span className="text-stone-500">Presentation</span>
                  <span className="text-gold-600">Complimentary Satin Gift Wrap</span>
                </div>
              )}
              <div className="flex justify-between pt-2 border-t border-stone-200 text-sm">
                <span className="text-obsidian font-medium">Total</span>
                <span className="text-obsidian font-medium">
                  {formatNaira(completedOrder.total)}
                </span>
              </div>
            </div>

            <div className="mt-7 flex flex-col sm:flex-row flex-wrap gap-3 justify-center">
              {whatsappDirectUrl && (
                <a
                  href={whatsappDirectUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="px-6 py-3 border border-gold-500 text-gold-700 text-[11px] uppercase tracking-[0.2em] hover:bg-gold-100/60 transition-colors inline-flex items-center justify-center gap-2"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>Open WhatsApp</span>
                </a>
              )}
              <button
                type="button"
                onClick={copySummary}
                className="px-6 py-3 border border-obsidian text-obsidian text-[11px] uppercase tracking-[0.2em] hover:bg-stone-100 transition-colors inline-flex items-center justify-center gap-2"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>{copiedSummary ? 'Summary Copied' : 'Copy Order Summary'}</span>
              </button>
              <button
                type="button"
                onClick={handleDone}
                className="px-8 py-3 bg-obsidian text-alabaster text-[11px] uppercase tracking-[0.2em] hover:bg-gold-600 transition-colors"
              >
                Continue Exploring
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12">
            {/* Left: Delivery & Payment Details */}
            <div className="lg:col-span-7 p-6 sm:p-10 space-y-7 border-b lg:border-b-0 lg:border-r border-stone-200">
              <div>
                <h3 className="font-serif text-2xl text-obsidian">Client Details</h3>
                <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="sm:col-span-2">
                    <label className="block text-[10px] uppercase tracking-[0.18em] text-stone-500 mb-1.5">
                      Full Name
                    </label>
                    <input
                      required
                      type="text"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Zainab Adeyemi"
                      className="w-full bg-porcelain border border-stone-300 px-3.5 py-2.5 text-xs text-obsidian focus:outline-none focus:border-obsidian"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] uppercase tracking-[0.18em] text-stone-500 mb-1.5">
                      Email Address
                    </label>
                    <input
                      required
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="zainab@email.com"
                      className="w-full bg-porcelain border border-stone-300 px-3.5 py-2.5 text-xs text-obsidian focus:outline-none focus:border-obsidian"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] uppercase tracking-[0.18em] text-stone-500 mb-1.5">
                      Phone / WhatsApp
                    </label>
                    <input
                      required
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+234 809 000 0000"
                      className="w-full bg-porcelain border border-stone-300 px-3.5 py-2.5 text-xs text-obsidian focus:outline-none focus:border-obsidian"
                    />
                  </div>
                </div>
              </div>

              <div>
                <h3 className="font-serif text-2xl text-obsidian">Delivery &amp; Dispatch</h3>
                <div className="mt-4 space-y-2.5">
                  {deliveryZones.map((zone) => {
                    const isFree =
                      zone.id === 'island' && subtotal >= settings.freeDeliveryThreshold;
                    const active = zoneId === zone.id;
                    return (
                      <label
                        key={zone.id}
                        className={`flex items-center justify-between p-3.5 border cursor-pointer transition-colors ${
                          active
                            ? 'border-obsidian bg-porcelain'
                            : 'border-stone-200 bg-transparent hover:border-stone-400'
                        }`}
                      >
                        <div className="flex items-start gap-3">
                          <input
                            type="radio"
                            name="delivery-zone"
                            checked={active}
                            onChange={() => setZoneId(zone.id)}
                            className="mt-0.5 accent-obsidian"
                          />
                          <div>
                            <p className="text-xs font-medium text-obsidian">{zone.label}</p>
                            <p className="text-[11px] text-stone-500">{zone.eta}</p>
                          </div>
                        </div>
                        <span className="text-xs text-obsidian font-medium shrink-0 ml-3">
                          {zone.fee === 0 || isFree ? (
                            <span className="text-gold-600">Complimentary</span>
                          ) : (
                            formatNaira(zone.fee)
                          )}
                        </span>
                      </label>
                    );
                  })}
                </div>

                {zoneId !== 'pickup' && (
                  <div className="mt-4">
                    <label className="block text-[10px] uppercase tracking-[0.18em] text-stone-500 mb-1.5">
                      Street Address &amp; Landmark
                    </label>
                    <input
                      required
                      type="text"
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      placeholder="14 Bourdillon Road, Ikoyi, Lagos"
                      className="w-full bg-porcelain border border-stone-300 px-3.5 py-2.5 text-xs text-obsidian focus:outline-none focus:border-obsidian"
                    />
                  </div>
                )}
              </div>

              <div>
                <h3 className="font-serif text-2xl text-obsidian">Payment Preference</h3>
                <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('paystack')}
                    className={`p-4 border text-left transition-colors ${
                      paymentMethod === 'paystack'
                        ? 'border-obsidian bg-porcelain'
                        : 'border-stone-200 hover:border-stone-400'
                    }`}
                  >
                    <CreditCard className="w-4 h-4 text-gold-600 stroke-[1.5] mb-2" />
                    <p className="text-xs font-medium text-obsidian">Card / Instant Transfer</p>
                    <p className="text-[11px] text-stone-500 mt-0.5">Secured via Paystack</p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setPaymentMethod('whatsapp')}
                    className={`p-4 border text-left transition-colors ${
                      paymentMethod === 'whatsapp'
                        ? 'border-obsidian bg-porcelain'
                        : 'border-stone-200 hover:border-stone-400'
                    }`}
                  >
                    <MessageCircle className="w-4 h-4 text-gold-600 stroke-[1.5] mb-2" />
                    <p className="text-xs font-medium text-obsidian">WhatsApp Concierge</p>
                    <p className="text-[11px] text-stone-500 mt-0.5">Confirm &amp; pay with our team</p>
                  </button>
                </div>
              </div>
            </div>

            {/* Right: Order Summary */}
            <div className="lg:col-span-5 p-6 sm:p-10 bg-stone-50 flex flex-col justify-between">
              <div>
                <h3 className="font-serif text-2xl text-obsidian">Order Summary</h3>
                <div className="mt-5 space-y-4 max-h-64 overflow-y-auto pr-1">
                  {items.map((item) => (
                    <div
                      key={`${item.product.id}-${item.variant}`}
                      className="flex items-center gap-3.5"
                    >
                      <div className="w-14 h-16 bg-stone-100 shrink-0 overflow-hidden">
                        <img
                          src={item.product.image}
                          alt={item.product.name}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-serif text-base text-obsidian truncate">
                          {item.product.name}
                        </p>
                        <p className="text-[11px] text-stone-500">
                          {item.variant} · Qty {item.quantity}
                        </p>
                      </div>
                      <span className="text-xs text-obsidian">
                        {formatNaira(getItemUnitPrice(item) * item.quantity)}
                      </span>
                    </div>
                  ))}
                </div>

                {giftWrap && (
                  <div className="mt-5 p-3.5 bg-alabaster border border-stone-200 text-[11px] text-stone-600">
                    <p className="text-obsidian font-medium">Signature Gift Wrapping Included</p>
                    {giftNote && <p className="mt-1 italic text-stone-500">“{giftNote}”</p>}
                  </div>
                )}

                <div className="mt-6 pt-5 border-t border-stone-200 space-y-2.5 text-xs">
                  <div className="flex justify-between text-stone-600">
                    <span>Subtotal</span>
                    <span>{formatNaira(subtotal)}</span>
                  </div>
                  <div className="flex justify-between text-stone-600">
                    <span>Delivery ({selectedZone.id === 'pickup' ? 'Studio' : 'Courier'})</span>
                    <span>
                      {shippingFee === 0 ? (
                        <span className="text-gold-600">Complimentary</span>
                      ) : (
                        formatNaira(shippingFee)
                      )}
                    </span>
                  </div>
                  <div className="flex justify-between pt-3 border-t border-stone-200 text-base font-medium text-obsidian">
                    <span>Total</span>
                    <span>{formatNaira(total)}</span>
                  </div>
                </div>
              </div>

              <div className="mt-8">
                {submitError && <p className="text-xs text-red-700 mb-3">{submitError}</p>}
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full h-12 bg-obsidian text-alabaster text-[11px] uppercase tracking-[0.22em] hover:bg-gold-600 transition-colors duration-300 disabled:opacity-60"
                >
                  {submitting
                    ? 'Placing Order…'
                    : paymentMethod === 'whatsapp'
                    ? `Reserve & Send Summary — ${formatNaira(total)}`
                    : `Complete Order — ${formatNaira(total)}`}
                </button>
                <p className="mt-3 text-center text-[10px] text-stone-500 leading-relaxed">
                  Every order is hand-inspected and cushioned in protective packaging before leaving
                  our Lagos studio.
                </p>
              </div>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
