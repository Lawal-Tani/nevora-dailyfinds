import React, { useEffect, useState } from 'react';
import { Check, Gift, Heart, Star, Tag, Truck, X } from 'lucide-react';
import { Product, formatNaira } from '../data/products';
import {
  ProductReview,
  fetchProductReviews,
  submitProductReview,
} from '../lib/storeApi';

interface ProductModalProps {
  product: Product | null;
  isSaved: boolean;
  openReviewDirectly?: boolean;
  onClose: () => void;
  onToggleSave: (productId: string) => void;
  onAddToBag: (product: Product, variant: string, quantity: number) => void;
  onProductStatsUpdated?: (productId: string, rating: number, reviewCount: number) => void;
}

export const ProductModal: React.FC<ProductModalProps> = ({
  product,
  isSaved,
  openReviewDirectly = false,
  onClose,
  onToggleSave,
  onAddToBag,
  onProductStatsUpdated,
}) => {
  const [selectedVariant, setSelectedVariant] = useState<string>('');
  const [quantity, setQuantity] = useState(1);
  const [justAdded, setJustAdded] = useState(false);

  // Live Customer Reviews state
  const [reviews, setReviews] = useState<ProductReview[]>([]);
  const [loadingReviews, setLoadingReviews] = useState(false);
  const [showReviewForm, setShowReviewForm] = useState(false);
  const [reviewerName, setReviewerName] = useState('');
  const [reviewerLocation, setReviewerLocation] = useState('Lagos');
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);
  const [reviewNotice, setReviewNotice] = useState<string | null>(null);

  useEffect(() => {
    if (product) {
      setSelectedVariant(product.variants[0]);
      setQuantity(1);
      setJustAdded(false);
      setShowReviewForm(openReviewDirectly);
      setReviewNotice(null);
      setLoadingReviews(true);
      fetchProductReviews(product.id)
        .then((list) => setReviews(list))
        .catch(() => setReviews([]))
        .finally(() => setLoadingReviews(false));
    }
  }, [product, openReviewDirectly]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    if (product) {
      document.body.style.overflow = 'hidden';
      window.addEventListener('keydown', onKeyDown);
    }
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [product, onClose]);

  if (!product) return null;

  const activeVariantObj = product.variantDetails?.find((v) => v.title === selectedVariant);
  const unitPrice = activeVariantObj ? activeVariantObj.price : product.price;
  const unitCompareAt = activeVariantObj ? activeVariantObj.compareAtPrice : product.compareAtPrice;
  const variantAvailable = activeVariantObj ? activeVariantObj.availableForSale : product.inStock !== false;

  const handleAdd = () => {
    if (!variantAvailable) return;
    onAddToBag(product, selectedVariant || product.variants[0], quantity);
    setJustAdded(true);
    setTimeout(() => {
      setJustAdded(false);
      onClose();
    }, 550);
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewerName.trim() || !reviewComment.trim()) return;
    setSubmittingReview(true);
    setReviewNotice(null);
    try {
      const { review, stats } = await submitProductReview({
        productId: product.id,
        reviewerName: reviewerName.trim(),
        reviewerLocation: reviewerLocation.trim() || 'Lagos, Nigeria',
        rating: reviewRating,
        comment: reviewComment.trim(),
      });
      setReviews((prev) => [review, ...prev]);
      onProductStatsUpdated?.(product.id, stats.rating, stats.reviewCount);
      setReviewerName('');
      setReviewComment('');
      setReviewRating(5);
      setShowReviewForm(false);
      setReviewNotice('Thank you — your review is now live.');
    } catch (err) {
      setReviewNotice(err instanceof Error ? err.message : 'Unable to post review right now.');
    } finally {
      setSubmittingReview(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-obsidian/55 backdrop-blur-[2px] p-0 sm:p-6"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={product.name}
    >
      <div
        className="relative w-full max-w-4xl max-h-[100vh] sm:max-h-[90vh] overflow-y-auto bg-alabaster grid grid-cols-1 md:grid-cols-12 border border-stone-200 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 z-10 p-2 bg-alabaster/90 text-obsidian hover:text-gold-600 transition-colors border border-stone-200/80"
          aria-label="Close product view"
        >
          <X className="w-4 h-4 stroke-[1.5]" />
        </button>

        {/* Left: Editorial studio photography */}
        <div className="md:col-span-6 bg-stone-100 aspect-[4/5] md:aspect-auto md:h-full relative overflow-hidden">
          <img
            src={product.image}
            alt={product.name}
            className="w-full h-full object-cover"
          />
          {product.isDailyDeal ? (
            <span className="absolute bottom-5 left-5 bg-alabaster/95 border border-obsidian/80 px-3 py-1 text-[10px] uppercase tracking-[0.2em] text-obsidian inline-flex items-center gap-1.5">
              <Tag className="w-3 h-3 text-gold-600 stroke-[1.75]" />
              {product.dealLabel || 'NEVORA DAILY DEAL'}
            </span>
          ) : product.tag ? (
            <span className="absolute bottom-5 left-5 bg-alabaster/95 px-3 py-1 text-[10px] uppercase tracking-[0.2em] text-obsidian">
              {product.tag}
            </span>
          ) : null}
        </div>

        {/* Right: Product curation & actions */}
        <div className="md:col-span-6 p-7 sm:p-10 flex flex-col justify-between">
          <div>
            <p className="text-[10px] uppercase tracking-[0.22em] text-gold-600 font-medium">
              {product.category}
            </p>
            <h2 className="mt-2 font-serif text-3xl sm:text-[2.15rem] font-normal text-obsidian leading-tight">
              {product.name}
            </h2>
            <p className="mt-1 text-sm text-stone-500">{product.subtitle}</p>

            {/* Rating, Sold Count & Low Stock Indicator */}
            <div className="mt-3 flex flex-wrap items-center gap-3 text-xs">
              <button
                type="button"
                onClick={() => setShowReviewForm(true)}
                className="inline-flex items-center gap-1 hover:text-gold-600 transition-colors"
              >
                <span className="inline-flex items-center gap-0.5">
                  {[1, 2, 3, 4, 5].map((i) => (
                    <Star
                      key={i}
                      className={`w-3.5 h-3.5 ${
                        (product.reviewCount ?? 0) > 0 && i <= Math.round(product.rating ?? 0)
                          ? 'fill-obsidian text-obsidian'
                          : 'text-stone-300'
                      }`}
                    />
                  ))}
                </span>
                {(product.reviewCount ?? 0) > 0 ? (
                  <>
                    <span className="font-medium text-obsidian ml-1">
                      {Number(product.rating ?? 0).toFixed(1)}
                    </span>
                    <span className="text-stone-500">({product.reviewCount} reviews)</span>
                  </>
                ) : (
                  <span className="text-stone-500 ml-1 underline underline-offset-4">
                    No reviews yet — Rate now
                  </span>
                )}
              </button>

              {Boolean(product.soldCount) && (
                <>
                  <span className="text-stone-300">·</span>
                  <span className="text-stone-600">{product.soldCount} sold</span>
                </>
              )}

              {typeof product.stockCount === 'number' &&
                product.stockCount > 0 &&
                product.stockCount <= 12 && (
                  <>
                    <span className="text-stone-300">·</span>
                    <span className="text-gold-600 font-medium uppercase tracking-[0.1em] text-[10px]">
                      Only {product.stockCount} left
                    </span>
                  </>
                )}
            </div>

            <div className="mt-5 flex items-baseline gap-3 flex-wrap">
              <p className="text-xl font-medium tracking-wide text-obsidian">
                {formatNaira(unitPrice)}
              </p>
              {unitCompareAt && unitCompareAt > unitPrice && (
                <>
                  <span className="text-sm text-stone-400 line-through">
                    {formatNaira(unitCompareAt)}
                  </span>
                  <span className="text-[10px] uppercase tracking-[0.16em] text-gold-600 font-medium">
                    Save {formatNaira(unitCompareAt - unitPrice)} (
                    {Math.round(((unitCompareAt - unitPrice) / unitCompareAt) * 100)}%)
                  </span>
                </>
              )}
            </div>

            <div className="mt-6 pt-6 border-t border-stone-200">
              <p className="text-sm leading-relaxed text-stone-700">{product.description}</p>
            </div>

            {/* Variant Selection */}
            <div className="mt-6">
              <span className="block text-[10px] uppercase tracking-[0.2em] text-stone-500 mb-2.5">
                Select Option
              </span>
              <div className="flex flex-wrap gap-2.5">
                {product.variants.map((variant) => {
                  const active = selectedVariant === variant;
                  return (
                    <button
                      key={variant}
                      type="button"
                      onClick={() => setSelectedVariant(variant)}
                      className={`px-4 py-2 text-xs tracking-wide transition-all border ${
                        active
                          ? 'border-obsidian bg-obsidian text-alabaster'
                          : 'border-stone-300 bg-transparent text-stone-700 hover:border-obsidian'
                      }`}
                    >
                      {variant}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Details & Dimensions */}
            <div className="mt-7 pt-6 border-t border-stone-200 space-y-4">
              <div>
                <span className="block text-[10px] uppercase tracking-[0.2em] text-stone-500 mb-2">
                  Details &amp; Craft
                </span>
                <ul className="space-y-1.5 text-xs text-stone-600">
                  {product.details.map((item) => (
                    <li key={item} className="flex items-start gap-2.5">
                      <span className="mt-1.5 h-1 w-1 rounded-full bg-gold-500 shrink-0" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="flex flex-col gap-2 pt-2 text-xs text-stone-500">
                <p>
                  <span className="text-stone-800 font-medium">Dimensions:</span> {product.dimensions}
                </p>
                <div className="flex items-center gap-2 text-stone-600">
                  <Truck className="w-3.5 h-3.5 text-gold-600 stroke-[1.5]" />
                  <span>{product.dispatchNote}</span>
                </div>
                <div className="flex items-center gap-2 text-stone-600">
                  <Gift className="w-3.5 h-3.5 text-gold-600 stroke-[1.5]" />
                  <span>Complimentary satin-ribbon gift presentation available at checkout</span>
                </div>
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="mt-8 pt-6 border-t border-stone-200 flex items-center gap-3">
            <div className="flex items-center border border-stone-300 h-12">
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                className="px-3.5 h-full text-stone-700 hover:text-obsidian transition-colors"
                aria-label="Decrease quantity"
              >
                −
              </button>
              <span className="w-8 text-center text-xs font-medium">{quantity}</span>
              <button
                type="button"
                onClick={() => setQuantity((q) => q + 1)}
                className="px-3.5 h-full text-stone-700 hover:text-obsidian transition-colors"
                aria-label="Increase quantity"
              >
                +
              </button>
            </div>

            <button
              type="button"
              disabled={!variantAvailable}
              onClick={handleAdd}
              className={`flex-1 h-12 text-[11px] uppercase tracking-[0.22em] transition-colors duration-300 flex items-center justify-center gap-2 ${
                variantAvailable
                  ? 'bg-obsidian text-alabaster hover:bg-gold-600'
                  : 'bg-stone-200 text-stone-500 cursor-not-allowed'
              }`}
            >
              {!variantAvailable ? (
                <span>Currently Sold Out</span>
              ) : justAdded ? (
                <>
                  <Check className="w-4 h-4 stroke-[1.75]" />
                  <span>Added to Bag</span>
                </>
              ) : (
                <span>Add to Bag — {formatNaira(unitPrice * quantity)}</span>
              )}
            </button>

            <button
              type="button"
              onClick={() => onToggleSave(product.id)}
              className={`h-12 w-12 flex items-center justify-center border transition-colors ${
                isSaved
                  ? 'border-gold-500 text-gold-600 bg-gold-100/40'
                  : 'border-stone-300 text-stone-600 hover:border-obsidian hover:text-obsidian'
              }`}
              aria-label={isSaved ? 'Remove from saved' : 'Save piece'}
            >
              <Heart className={`w-4 h-4 stroke-[1.5] ${isSaved ? 'fill-gold-500 text-gold-500' : ''}`} />
            </button>
          </div>

          {/* Live Customer Reviews Section */}
          <div className="mt-8 pt-6 border-t border-stone-200 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] uppercase tracking-[0.2em] text-stone-600 font-medium">
                Client Reviews ({reviews.length || product.reviewCount || 0})
              </span>
              <button
                type="button"
                onClick={() => setShowReviewForm((v) => !v)}
                className="text-[10px] uppercase tracking-[0.18em] text-gold-600 hover:text-obsidian underline underline-offset-4"
              >
                {showReviewForm ? 'Cancel' : 'Write a Review'}
              </button>
            </div>

            {reviewNotice && (
              <p className="text-xs text-gold-700 bg-gold-100/50 border border-gold-300/60 px-3 py-2">
                {reviewNotice}
              </p>
            )}

            {showReviewForm && (
              <form
                onSubmit={handleSubmitReview}
                className="p-4 bg-porcelain border border-stone-200 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[10px] uppercase tracking-[0.16em] text-stone-500">
                    Your Rating
                  </span>
                  <div className="flex items-center gap-1">
                    {[1, 2, 3, 4, 5].map((starVal) => (
                      <button
                        key={starVal}
                        type="button"
                        onClick={() => setReviewRating(starVal)}
                        className="p-0.5"
                        aria-label={`Rate ${starVal} stars`}
                      >
                        <Star
                          className={`w-4 h-4 ${
                            starVal <= reviewRating
                              ? 'fill-obsidian text-obsidian'
                              : 'text-stone-300'
                          }`}
                        />
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <input
                    required
                    type="text"
                    value={reviewerName}
                    onChange={(e) => setReviewerName(e.target.value)}
                    placeholder="Your Name"
                    className="bg-alabaster border border-stone-300 px-3 py-2 text-xs text-obsidian focus:outline-none focus:border-obsidian"
                  />
                  <input
                    type="text"
                    value={reviewerLocation}
                    onChange={(e) => setReviewerLocation(e.target.value)}
                    placeholder="City (e.g. Ikoyi, Lagos)"
                    className="bg-alabaster border border-stone-300 px-3 py-2 text-xs text-obsidian focus:outline-none focus:border-obsidian"
                  />
                </div>

                <textarea
                  required
                  rows={2}
                  value={reviewComment}
                  onChange={(e) => setReviewComment(e.target.value)}
                  placeholder="Share how this piece feels in your space..."
                  className="w-full bg-alabaster border border-stone-300 px-3 py-2 text-xs text-obsidian focus:outline-none focus:border-obsidian resize-none"
                />

                <button
                  type="submit"
                  disabled={submittingReview}
                  className="w-full py-2.5 bg-obsidian text-alabaster text-[10px] uppercase tracking-[0.2em] hover:bg-gold-600 transition-colors disabled:opacity-60"
                >
                  {submittingReview ? 'Publishing…' : 'Publish Review'}
                </button>
              </form>
            )}

            {loadingReviews ? (
              <p className="text-xs text-stone-400">Loading reviews…</p>
            ) : reviews.length === 0 ? (
              <p className="text-xs text-stone-500">
                Be the first client to share a written note on this piece.
              </p>
            ) : (
              <div className="space-y-3 max-h-48 overflow-y-auto pr-1">
                {reviews.map((rev) => (
                  <div
                    key={rev.id}
                    className="p-3 bg-porcelain border border-stone-200/80 space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-medium text-obsidian">
                        {rev.reviewerName}
                        <span className="font-normal text-stone-400">
                          {' '}
                          · {rev.reviewerLocation}
                        </span>
                      </span>
                      <span className="inline-flex items-center gap-0.5">
                        {[1, 2, 3, 4, 5].map((i) => (
                          <Star
                            key={i}
                            className={`w-2.5 h-2.5 ${
                              i <= rev.rating ? 'fill-obsidian text-obsidian' : 'text-stone-300'
                            }`}
                          />
                        ))}
                      </span>
                    </div>
                    <p className="text-xs text-stone-600 leading-relaxed">{rev.comment}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
