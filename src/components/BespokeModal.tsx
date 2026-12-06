import React, { useState } from 'react';
import { Check, X } from 'lucide-react';
import { submitBespokeInquiry } from '../lib/storeApi';

interface BespokeModalProps {
  open: boolean;
  onClose: () => void;
}

export const BespokeModal: React.FC<BespokeModalProps> = ({ open, onClose }) => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [occasion, setOccasion] = useState('Corporate / Client Gifting');
  const [quantity, setQuantity] = useState('15 – 50 boxes');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setErrorMsg(null);
    try {
      await submitBespokeInquiry({
        name: name.trim(),
        contact: email.trim(),
        occasion,
        quantity,
        notes: notes.trim(),
      });
      setSubmitted(true);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to submit inquiry right now.');
    } finally {
      setSubmitting(false);
    }
  };

  const resetAndClose = () => {
    setSubmitted(false);
    setName('');
    setEmail('');
    setNotes('');
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-obsidian/55 backdrop-blur-[2px] p-4"
      onClick={resetAndClose}
      role="dialog"
      aria-modal="true"
      aria-label="Bespoke Gifting & Event Curation"
    >
      <div
        className="w-full max-w-lg bg-alabaster border border-stone-200 p-7 sm:p-10 relative shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={resetAndClose}
          className="absolute top-5 right-5 p-1.5 text-stone-500 hover:text-obsidian transition-colors"
          aria-label="Close inquiry modal"
        >
          <X className="w-5 h-5 stroke-[1.5]" />
        </button>

        {submitted ? (
          <div className="py-8 text-center">
            <div className="mx-auto w-11 h-11 border border-gold-500 flex items-center justify-center text-gold-600 mb-5">
              <Check className="w-5 h-5 stroke-[1.5]" />
            </div>
            <p className="text-[10px] uppercase tracking-[0.22em] text-gold-600">
              Concierge Inquiry Received
            </p>
            <h3 className="mt-2 font-serif text-3xl text-obsidian">Thank you, {name || 'there'}.</h3>
            <p className="mt-3 text-sm text-stone-600 leading-relaxed max-w-sm mx-auto">
              Our Lagos curation studio will respond within 24 hours with a tailored proposal,
              lookbook, and ribbon/packaging options.
            </p>
            <button
              type="button"
              onClick={resetAndClose}
              className="mt-7 px-8 py-3 bg-obsidian text-alabaster text-[11px] uppercase tracking-[0.2em] hover:bg-gold-600 transition-colors"
            >
              Return to Nevora
            </button>
          </div>
        ) : (
          <>
            <p className="text-[10px] uppercase tracking-[0.22em] text-gold-600">
              Lagos Concierge · Private &amp; Corporate
            </p>
            <h3 className="mt-2 font-serif text-3xl text-obsidian leading-tight">
              Bespoke Gifting &amp; Event Hosting
            </h3>
            <p className="mt-2.5 text-xs text-stone-600 leading-relaxed">
              From intimate dinner tablescapes to wedding favours and executive hampers — tell us
              about your occasion and we will assemble a quiet, considered edit.
            </p>

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] uppercase tracking-[0.18em] text-stone-500 mb-1.5">
                    Your Name
                  </label>
                  <input
                    required
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Amara Okafor"
                    className="w-full bg-porcelain border border-stone-300 px-3.5 py-2.5 text-xs text-obsidian focus:outline-none focus:border-obsidian"
                  />
                </div>
                <div>
                  <label className="block text-[10px] uppercase tracking-[0.18em] text-stone-500 mb-1.5">
                    Email or WhatsApp
                  </label>
                  <input
                    required
                    type="text"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="amara@studio.ng"
                    className="w-full bg-porcelain border border-stone-300 px-3.5 py-2.5 text-xs text-obsidian focus:outline-none focus:border-obsidian"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] uppercase tracking-[0.18em] text-stone-500 mb-1.5">
                    Occasion
                  </label>
                  <select
                    value={occasion}
                    onChange={(e) => setOccasion(e.target.value)}
                    className="w-full bg-porcelain border border-stone-300 px-3.5 py-2.5 text-xs text-obsidian focus:outline-none focus:border-obsidian"
                  >
                    <option>Corporate / Client Gifting</option>
                    <option>Wedding &amp; Bridal Favours</option>
                    <option>Private Dinner / Party Hosting</option>
                    <option>Housewarming Curated Edit</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] uppercase tracking-[0.18em] text-stone-500 mb-1.5">
                    Estimated Quantity
                  </label>
                  <select
                    value={quantity}
                    onChange={(e) => setQuantity(e.target.value)}
                    className="w-full bg-porcelain border border-stone-300 px-3.5 py-2.5 text-xs text-obsidian focus:outline-none focus:border-obsidian"
                  >
                    <option>5 – 15 boxes</option>
                    <option>15 – 50 boxes</option>
                    <option>50 – 150 boxes</option>
                    <option>Full event tablescape</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[10px] uppercase tracking-[0.18em] text-stone-500 mb-1.5">
                  Brief &amp; Target Date
                </label>
                <textarea
                  rows={3}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Share your preferred palette, event date in Lagos, or budget range..."
                  className="w-full bg-porcelain border border-stone-300 px-3.5 py-2.5 text-xs text-obsidian focus:outline-none focus:border-obsidian resize-none"
                />
              </div>

              {errorMsg && <p className="text-xs text-red-700">{errorMsg}</p>}

              <button
                type="submit"
                disabled={submitting}
                className="w-full h-12 bg-obsidian text-alabaster text-[11px] uppercase tracking-[0.22em] hover:bg-gold-600 transition-colors duration-300 disabled:opacity-60"
              >
                {submitting ? 'Sending Request…' : 'Request Private Consultation'}
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
};
