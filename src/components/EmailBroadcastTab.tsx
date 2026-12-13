import React, { useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Mail,
  Plus,
  Send,
  Sparkles,
  Trash2,
  Users,
} from 'lucide-react';
import { Product, formatNaira } from '../data/products';
import {
  CampaignAudience,
  EmailCampaign,
  EmailContact,
  SenderDeskKey,
  addEmailSubscriber,
  removeEmailSubscriber,
  sendEmailCampaign,
} from '../lib/storeApi';

interface EmailBroadcastTabProps {
  products: Product[];
  emailDomain: string;
  emailConfigured: boolean;
  fromAddress: string;
  contacts: EmailContact[];
  campaigns: EmailCampaign[];
  onRefresh: () => Promise<void>;
  onNotice: (msg: string) => void;
  onError: (msg: string) => void;
}

const SENDER_OPTIONS: Array<{
  key: SenderDeskKey;
  title: string;
  localPart: string;
  role: string;
}> = [
  { key: 'info', title: 'NEVORA Lagos', localPart: 'info', role: 'Drops & Newsletters' },
  { key: 'help', title: 'NEVORA Client Care', localPart: 'help', role: 'Support & Updates' },
  { key: 'orders', title: 'NEVORA Orders', localPart: 'orders', role: 'Dispatch Notices' },
  { key: 'concierge', title: 'NEVORA Concierge', localPart: 'concierge', role: 'Bespoke Gifting' },
];

const TEMPLATES = [
  {
    id: 'daily-deals',
    label: 'Daily Deals Drop',
    subject: "Today's Daily Deals at NEVORA — Up to 20% Off",
    previewText: 'Handpicked home essentials, crystal stemware & ready-to-present gifts.',
    heading: "Today's curated offers, thoughtfully selected.",
    body: "We've opened a limited 24-hour edit across select stoneware, crystal stemware, and signature gifting pieces.\n\nEvery order placed before 2:00 PM qualifies for same-day Lagos Island dispatch — wrapped in cotton paper, satin ribbon, and a handwritten note at no extra cost.",
    ctaLabel: 'Shop Daily Deals',
    ctaUrl: 'https://nevora-dailyfinds.vercel.app/#daily-deals',
    includeDailyDeals: true,
  },
  {
    id: 'new-arrivals',
    label: 'New Arrivals Edit',
    subject: 'Quiet New Arrivals — The Latest NEVORA Edit',
    previewText: 'Fresh stoneware vessels, warm candlelight, and hosting essentials in Lagos.',
    heading: 'New pieces for the table and the home.',
    body: "Our newest small-batch curation has arrived at the Lagos studio. Designed for unhurried mornings, warm evenings, and gatherings worth lingering over.\n\nQuantities are intentionally small — explore the full edit online while pieces remain in stock.",
    ctaLabel: 'Explore the Edit',
    ctaUrl: 'https://nevora-dailyfinds.vercel.app/#shop-edit',
    includeDailyDeals: false,
  },
  {
    id: 'gifting-note',
    label: 'Gifting & Hampers',
    subject: 'Thoughtful Gifting, Wrapped With Restraint',
    previewText: 'Ready-to-present keepsake boxes & bespoke hampers delivered across Lagos.',
    heading: 'Wrapped with restraint, remembered long after.',
    body: "Whether you are celebrating a housewarming, thanking a client, or preparing for an intimate dinner, our signature keepsake boxes arrive ready to hand across the doorway.\n\nReply directly or book a bespoke curation for weddings, birthdays, and executive gifting.",
    ctaLabel: 'Shop Curated Gifts',
    ctaUrl: 'https://nevora-dailyfinds.vercel.app/#shop-edit',
    includeDailyDeals: false,
  },
];

function formatShortDate(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString('en-NG', {
      day: 'numeric',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return iso;
  }
}

export const EmailBroadcastTab: React.FC<EmailBroadcastTabProps> = ({
  products,
  emailDomain,
  emailConfigured,
  fromAddress,
  contacts,
  campaigns,
  onRefresh,
  onNotice,
  onError,
}) => {
  const cleanDomain = emailDomain?.trim() || 'nevoradailyfinds.com';
  const [senderKey, setSenderKey] = useState<SenderDeskKey>('info');
  const [audience, setAudience] = useState<CampaignAudience>('all');
  const [testEmail, setTestEmail] = useState('');
  const [subject, setSubject] = useState(TEMPLATES[0].subject);
  const [previewText, setPreviewText] = useState(TEMPLATES[0].previewText);
  const [heading, setHeading] = useState(TEMPLATES[0].heading);
  const [body, setBody] = useState(TEMPLATES[0].body);
  const [ctaLabel, setCtaLabel] = useState(TEMPLATES[0].ctaLabel);
  const [ctaUrl, setCtaUrl] = useState(TEMPLATES[0].ctaUrl);
  const [includeDailyDeals, setIncludeDailyDeals] = useState(true);
  const [sending, setSending] = useState(false);

  const [newContactEmail, setNewContactEmail] = useState('');
  const [addingContact, setAddingContact] = useState(false);
  const [copiedEmails, setCopiedEmails] = useState(false);

  const subscriberCount = useMemo(
    () => contacts.filter((c) => c.source === 'subscriber' || c.source === 'both').length,
    [contacts]
  );
  const customerCount = useMemo(
    () => contacts.filter((c) => c.source === 'customer' || c.source === 'both').length,
    [contacts]
  );

  const targetCount = useMemo(() => {
    if (audience === 'test') return testEmail.trim() ? 1 : 0;
    if (audience === 'all') return contacts.length;
    if (audience === 'subscribers') return subscriberCount;
    return customerCount;
  }, [audience, testEmail, contacts.length, subscriberCount, customerCount]);

  const activeDeals = useMemo(
    () => products.filter((p) => p.isDailyDeal && p.inStock !== false).slice(0, 3),
    [products]
  );

  const activeSender = SENDER_OPTIONS.find((s) => s.key === senderKey) || SENDER_OPTIONS[0];
  const activeSenderEmail = `${activeSender.localPart}@${cleanDomain}`;

  const applyTemplate = (tpl: (typeof TEMPLATES)[number]) => {
    setSubject(tpl.subject);
    setPreviewText(tpl.previewText);
    setHeading(tpl.heading);
    setBody(tpl.body);
    setCtaLabel(tpl.ctaLabel);
    setCtaUrl(tpl.ctaUrl);
    setIncludeDailyDeals(tpl.includeDailyDeals);
    if (tpl.id === 'gifting-note') {
      setSenderKey('concierge');
    } else {
      setSenderKey('info');
    }
  };

  const handleDispatch = async (saveOnly = false) => {
    if (!subject.trim() || !body.trim()) {
      onError('Please enter both a subject line and email message.');
      return;
    }
    if (!saveOnly && audience !== 'test' && targetCount > 0) {
      const actionLabel = emailConfigured
        ? `Send this email live to ${targetCount} recipient${targetCount === 1 ? '' : 's'}?`
        : `Log this campaign draft for ${targetCount} recipient${targetCount === 1 ? '' : 's'}? (Add RESEND_API_KEY in Vercel to send live emails.)`;
      if (!window.confirm(actionLabel)) return;
    }

    setSending(true);
    try {
      const result = await sendEmailCampaign({
        subject: subject.trim(),
        previewText: previewText.trim(),
        heading: heading.trim() || subject.trim(),
        body: body.trim(),
        ctaLabel: ctaLabel.trim() || 'Explore the Edit',
        ctaUrl: ctaUrl.trim() || 'https://nevora-dailyfinds.vercel.app',
        senderKey,
        audience,
        testEmail: audience === 'test' ? testEmail.trim() : undefined,
        includeDailyDeals,
        saveOnly,
      });

      await onRefresh();
      if (saveOnly) {
        onNotice('Campaign saved to drafts.');
      } else if (result.deliveredViaResend) {
        onNotice(
          `Email push delivered to ${result.campaign.recipientCount} recipient${
            result.campaign.recipientCount === 1 ? '' : 's'
          } via Resend.`
        );
      } else {
        onNotice(
          'Campaign saved. Add RESEND_API_KEY in Vercel Environment Variables to send directly to customer inboxes.'
        );
      }
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Unable to send email campaign.');
    } finally {
      setSending(false);
    }
  };

  const handleAddContact = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newContactEmail.trim()) return;
    setAddingContact(true);
    try {
      await addEmailSubscriber(newContactEmail);
      setNewContactEmail('');
      await onRefresh();
      onNotice('Added contact to Private List.');
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Could not add contact.');
    } finally {
      setAddingContact(false);
    }
  };

  const handleRemoveContact = async (email: string) => {
    try {
      await removeEmailSubscriber(email);
      await onRefresh();
      onNotice(`Removed ${email} from Private List.`);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Could not remove subscriber.');
    }
  };

  const handleCopyAllEmails = async () => {
    if (contacts.length === 0) return;
    try {
      await navigator.clipboard.writeText(contacts.map((c) => c.email).join(', '));
      setCopiedEmails(true);
      setTimeout(() => setCopiedEmails(false), 2000);
    } catch {
      // Clipboard unavailable
    }
  };

  return (
    <div className="space-y-8">
      {/* Delivery Provider Status Strip */}
      <div className="bg-porcelain border border-stone-200 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start sm:items-center gap-3">
          <span
            className={`mt-1 sm:mt-0 h-2 w-2 rounded-full shrink-0 ${
              emailConfigured ? 'bg-emerald-600' : 'bg-gold-500'
            }`}
          />
          <div className="text-xs">
            {emailConfigured ? (
              <p className="text-obsidian">
                <span className="font-medium">Live Email Delivery Active (Resend)</span>
                <span className="text-stone-500 ml-2">Sending from {fromAddress}</span>
              </p>
            ) : (
              <p className="text-stone-700">
                <span className="font-medium text-obsidian">Composer Ready · Resend Not Connected Yet:</span>{' '}
                Add <code className="bg-alabaster px-1.5 py-0.5 border border-stone-200 text-[11px]">RESEND_API_KEY</code>{' '}
                (free 3,000 emails/mo at resend.com) in Vercel Environment Variables to send live
                pushes directly to customer inboxes.
              </p>
            )}
          </div>
        </div>

        <span className="text-[10px] uppercase tracking-[0.2em] text-gold-700 shrink-0">
          {contacts.length} Total Contacts
        </span>
      </div>

      {/* Main Split: Composer (Left) + Live Inbox Preview (Right) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-8 items-start">
        {/* Left: Campaign Composer */}
        <div className="xl:col-span-7 bg-porcelain border border-stone-200 p-6 sm:p-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-stone-200">
            <div>
              <p className="text-[10px] uppercase tracking-[0.22em] text-gold-600">
                Client Broadcast Studio
              </p>
              <h3 className="font-serif text-2xl sm:text-3xl text-obsidian mt-0.5">
                Compose Email Push
              </h3>
            </div>

            <div className="flex flex-wrap gap-2">
              {TEMPLATES.map((tpl) => (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => applyTemplate(tpl)}
                  className="px-3 py-1.5 border border-stone-300 text-[10px] uppercase tracking-[0.15em] text-stone-700 hover:border-obsidian hover:text-obsidian transition-colors inline-flex items-center gap-1"
                >
                  <Sparkles className="w-3 h-3 text-gold-600" />
                  <span>{tpl.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Send From Identity (info@, help@, orders@, concierge@) */}
          <div>
            <label className="block text-[10px] uppercase tracking-[0.18em] text-stone-500 mb-2">
              Send From Desk
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {SENDER_OPTIONS.map((opt) => {
                const active = senderKey === opt.key;
                const addr = `${opt.localPart}@${cleanDomain}`;
                return (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => setSenderKey(opt.key)}
                    className={`px-3.5 py-2.5 border text-left transition-colors ${
                      active
                        ? 'border-obsidian bg-obsidian text-alabaster'
                        : 'border-stone-200 bg-alabaster text-stone-700 hover:border-stone-400'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-medium truncate">{addr}</span>
                      <span
                        className={`text-[9px] uppercase tracking-[0.14em] shrink-0 ${
                          active ? 'text-gold-200' : 'text-stone-400'
                        }`}
                      >
                        {opt.role}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Audience Segment */}
          <div>
            <label className="block text-[10px] uppercase tracking-[0.18em] text-stone-500 mb-2">
              Target Audience
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {[
                { id: 'all' as const, label: 'Everyone', count: contacts.length },
                { id: 'subscribers' as const, label: 'Private List', count: subscriberCount },
                { id: 'customers' as const, label: 'Customers', count: customerCount },
                { id: 'test' as const, label: 'Test Email', count: null },
              ].map((seg) => {
                const active = audience === seg.id;
                return (
                  <button
                    key={seg.id}
                    type="button"
                    onClick={() => setAudience(seg.id)}
                    className={`px-3 py-2.5 border text-left transition-colors ${
                      active
                        ? 'border-obsidian bg-obsidian text-alabaster'
                        : 'border-stone-200 bg-alabaster text-stone-700 hover:border-stone-400'
                    }`}
                  >
                    <p className="text-[10px] uppercase tracking-[0.16em] font-medium">
                      {seg.label}
                    </p>
                    <p
                      className={`text-[11px] mt-0.5 ${
                        active ? 'text-gold-200' : 'text-stone-400'
                      }`}
                    >
                      {seg.count === null ? '1 preview' : `${seg.count} contacts`}
                    </p>
                  </button>
                );
              })}
            </div>

            {audience === 'test' && (
              <div className="mt-3">
                <input
                  type="email"
                  value={testEmail}
                  onChange={(e) => setTestEmail(e.target.value)}
                  placeholder="Enter your email to send a live test preview..."
                  className="w-full bg-alabaster border border-stone-300 px-3.5 py-2.5 text-xs text-obsidian focus:outline-none focus:border-obsidian"
                />
              </div>
            )}
          </div>

          {/* Subject & Preview */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-[10px] uppercase tracking-[0.18em] text-stone-500 mb-1.5">
                Subject Line *
              </label>
              <input
                type="text"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="Today's Daily Deals at NEVORA"
                className="w-full bg-alabaster border border-stone-300 px-3.5 py-2.5 text-xs text-obsidian focus:outline-none focus:border-obsidian"
              />
            </div>
            <div>
              <label className="block text-[10px] uppercase tracking-[0.18em] text-stone-500 mb-1.5">
                Inbox Preview Line
              </label>
              <input
                type="text"
                value={previewText}
                onChange={(e) => setPreviewText(e.target.value)}
                placeholder="Short snippet shown beside subject..."
                className="w-full bg-alabaster border border-stone-300 px-3.5 py-2.5 text-xs text-obsidian focus:outline-none focus:border-obsidian"
              />
            </div>
          </div>

          {/* Headline & Body */}
          <div>
            <label className="block text-[10px] uppercase tracking-[0.18em] text-stone-500 mb-1.5">
              Editorial Headline
            </label>
            <input
              type="text"
              value={heading}
              onChange={(e) => setHeading(e.target.value)}
              className="w-full bg-alabaster border border-stone-300 px-3.5 py-2.5 text-xs text-obsidian focus:outline-none focus:border-obsidian"
            />
          </div>

          <div>
            <label className="block text-[10px] uppercase tracking-[0.18em] text-stone-500 mb-1.5">
              Message Body *
            </label>
            <textarea
              rows={5}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              className="w-full bg-alabaster border border-stone-300 px-3.5 py-2.5 text-xs text-obsidian leading-relaxed focus:outline-none focus:border-obsidian resize-y"
            />
          </div>

          {/* CTA & Daily Deals Embed Toggle */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-[10px] uppercase tracking-[0.18em] text-stone-500 mb-1.5">
                Button Label
              </label>
              <input
                type="text"
                value={ctaLabel}
                onChange={(e) => setCtaLabel(e.target.value)}
                className="w-full bg-alabaster border border-stone-300 px-3.5 py-2.5 text-xs text-obsidian"
              />
            </div>
            <div>
              <label className="block text-[10px] uppercase tracking-[0.18em] text-stone-500 mb-1.5">
                Button Destination URL
              </label>
              <input
                type="url"
                value={ctaUrl}
                onChange={(e) => setCtaUrl(e.target.value)}
                className="w-full bg-alabaster border border-stone-300 px-3.5 py-2.5 text-xs text-obsidian"
              />
            </div>
          </div>

          <label className="flex items-start gap-3 p-4 bg-alabaster border border-stone-200 cursor-pointer">
            <input
              type="checkbox"
              checked={includeDailyDeals}
              onChange={(e) => setIncludeDailyDeals(e.target.checked)}
              className="mt-0.5 accent-obsidian"
            />
            <div>
              <p className="text-xs font-medium text-obsidian">
                Embed Today&apos;s Daily Deals Showcase ({activeDeals.length} active pieces)
              </p>
              <p className="text-[11px] text-stone-500 mt-0.5">
                Automatically inserts product photos, current Naira deal prices, and crossed-out
                original prices inside the email.
              </p>
            </div>
          </label>

          {/* Actions */}
          <div className="pt-2 flex flex-wrap items-center justify-between gap-3 border-t border-stone-200">
            <button
              type="button"
              disabled={sending}
              onClick={() => handleDispatch(true)}
              className="px-5 py-3 border border-stone-300 text-[10px] uppercase tracking-[0.2em] text-stone-700 hover:border-obsidian hover:text-obsidian transition-colors"
            >
              Save Draft
            </button>

            <button
              type="button"
              disabled={sending}
              onClick={() => handleDispatch(false)}
              className="px-7 py-3 bg-obsidian text-alabaster text-[11px] uppercase tracking-[0.22em] hover:bg-gold-600 transition-colors inline-flex items-center gap-2 disabled:opacity-60"
            >
              <Send className="w-3.5 h-3.5" />
              <span>
                {sending
                  ? 'Sending…'
                  : audience === 'test'
                  ? 'Send Test Preview'
                  : `Send Push (${targetCount})`}
              </span>
            </button>
          </div>
        </div>

        {/* Right: Live Branded Email Preview */}
        <div className="xl:col-span-5 space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-[10px] uppercase tracking-[0.22em] text-stone-500">
              Live Customer Inbox Preview
            </p>
            <span className="text-[10px] text-stone-400 truncate max-w-[220px]">{subject}</span>
          </div>

          <div className="bg-[#F3EFE8] border border-stone-200 p-4 sm:p-6">
            {/* Inbox Header Metadata */}
            <div className="mb-3 px-3.5 py-2.5 bg-porcelain border border-stone-200 text-[11px] text-stone-600 space-y-0.5">
              <p className="truncate">
                <span className="text-stone-400 mr-1.5">From:</span>
                <span className="text-obsidian font-medium">
                  {activeSender.title} &lt;{activeSenderEmail}&gt;
                </span>
              </p>
              <p className="truncate">
                <span className="text-stone-400 mr-1.5">Reply-To:</span>
                <span className="text-gold-700">{activeSenderEmail}</span>
              </p>
            </div>

            <div className="bg-alabaster border border-stone-200 overflow-hidden shadow-sm">
              {/* Obsidian Header */}
              <div className="bg-obsidian text-center py-6 px-4">
                <p className="font-serif text-2xl tracking-[0.28em] text-alabaster">NEVORA</p>
                <p className="mt-1.5 text-[8px] uppercase tracking-[0.28em] text-gold-300">
                  Home &nbsp;|&nbsp; Party &nbsp;|&nbsp; Lifestyle
                </p>
              </div>

              {/* Body */}
              <div className="p-6 sm:p-7">
                <p className="text-[9px] uppercase tracking-[0.22em] text-gold-600">
                  Lagos · Curated Living
                </p>
                <h4 className="mt-2 font-serif text-2xl text-obsidian leading-snug">
                  {heading || subject || 'Your Editorial Headline'}
                </h4>

                <div className="mt-4 space-y-3 text-xs text-stone-700 leading-relaxed whitespace-pre-line">
                  {body || 'Write your client message on the left to preview it here.'}
                </div>

                {includeDailyDeals && activeDeals.length > 0 && (
                  <div className="mt-6 pt-5 border-t border-stone-200 space-y-3">
                    <p className="text-[9px] uppercase tracking-[0.22em] text-gold-600">
                      Today&apos;s Daily Deals
                    </p>
                    {activeDeals.map((deal) => (
                      <div
                        key={deal.id}
                        className="flex items-center gap-3 pb-3 border-b border-stone-200/70 last:border-b-0 last:pb-0"
                      >
                        <img
                          src={deal.image}
                          alt={deal.name}
                          className="w-12 h-12 object-cover bg-stone-100 shrink-0"
                        />
                        <div className="min-w-0">
                          <p className="font-serif text-base text-obsidian truncate">{deal.name}</p>
                          <div className="flex items-center gap-2 text-xs">
                            <span className="font-medium text-obsidian">
                              {formatNaira(deal.price)}
                            </span>
                            {deal.compareAtPrice && deal.compareAtPrice > deal.price && (
                              <span className="text-stone-400 line-through text-[11px]">
                                {formatNaira(deal.compareAtPrice)}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                <div className="mt-6">
                  <span className="inline-block px-6 py-3 bg-obsidian text-alabaster text-[10px] uppercase tracking-[0.22em]">
                    {ctaLabel || 'Explore the Edit'}
                  </span>
                </div>
              </div>

              {/* Footer */}
              <div className="bg-stone-100 border-t border-stone-200 py-4 px-5 text-center text-[10px] text-stone-500">
                NEVORA · Curated finds for everyday living · Lagos, Nigeria ·{' '}
                <span className="text-gold-600">@nevora.ng</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Split: Audience Directory + Sent Campaign History */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Audience List */}
        <div className="lg:col-span-6 bg-porcelain border border-stone-200 p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-stone-200">
            <div className="flex items-center gap-2">
              <Users className="w-4 h-4 text-gold-600 stroke-[1.5]" />
              <h4 className="font-serif text-2xl text-obsidian">
                Audience Directory ({contacts.length})
              </h4>
            </div>
            {contacts.length > 0 && (
              <button
                type="button"
                onClick={handleCopyAllEmails}
                className="px-3 py-1.5 border border-stone-300 text-[10px] uppercase tracking-[0.16em] text-stone-700 hover:border-obsidian inline-flex items-center gap-1.5"
              >
                {copiedEmails ? <Check className="w-3 h-3 text-gold-600" /> : <Copy className="w-3 h-3" />}
                <span>{copiedEmails ? 'Copied' : 'Copy All'}</span>
              </button>
            )}
          </div>

          <form onSubmit={handleAddContact} className="mt-4 flex gap-2">
            <input
              type="email"
              required
              value={newContactEmail}
              onChange={(e) => setNewContactEmail(e.target.value)}
              placeholder="Add VIP client email (e.g. amara@lagos.ng)"
              className="flex-1 bg-alabaster border border-stone-300 px-3 py-2 text-xs text-obsidian focus:outline-none focus:border-obsidian"
            />
            <button
              type="submit"
              disabled={addingContact}
              className="px-4 py-2 bg-obsidian text-alabaster text-[10px] uppercase tracking-[0.18em] hover:bg-gold-600 transition-colors inline-flex items-center gap-1.5 shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add</span>
            </button>
          </form>

          {contacts.length === 0 ? (
            <p className="py-10 text-center text-xs text-stone-500">
              No subscribers or past customers yet. Footer newsletter signups, completed orders, and
              VIP contacts added above appear here automatically.
            </p>
          ) : (
            <ul className="mt-4 divide-y divide-stone-200/80 max-h-72 overflow-y-auto">
              {contacts.map((c) => (
                <li key={c.email} className="py-3 flex items-center justify-between gap-3 text-xs">
                  <div className="min-w-0">
                    <p className="text-obsidian font-medium truncate">
                      {c.email}
                      {c.name && <span className="font-normal text-stone-500"> · {c.name}</span>}
                    </p>
                    <p className="text-[10px] uppercase tracking-[0.15em] text-gold-700 mt-0.5">
                      {c.source === 'both'
                        ? 'Customer & Private List'
                        : c.source === 'customer'
                        ? 'Past Customer'
                        : 'Private List'}
                    </p>
                  </div>
                  {(c.source === 'subscriber' || c.source === 'both') && (
                    <button
                      type="button"
                      onClick={() => handleRemoveContact(c.email)}
                      className="p-1.5 text-stone-400 hover:text-red-600 transition-colors shrink-0"
                      title="Remove from Private List"
                      aria-label={`Remove ${c.email}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Sent Campaign History */}
        <div className="lg:col-span-6 bg-porcelain border border-stone-200 p-6">
          <div className="flex items-center gap-2 pb-4 border-b border-stone-200">
            <Mail className="w-4 h-4 text-gold-600 stroke-[1.5]" />
            <h4 className="font-serif text-2xl text-obsidian">
              Recent Pushes &amp; Drafts ({campaigns.length})
            </h4>
          </div>

          {campaigns.length === 0 ? (
            <p className="py-10 text-center text-xs text-stone-500">
              Your sent email broadcasts and saved drafts will be logged here.
            </p>
          ) : (
            <ul className="mt-4 divide-y divide-stone-200/80 max-h-80 overflow-y-auto">
              {campaigns.map((cmp) => (
                <li key={cmp.id} className="py-3.5 space-y-1">
                  <div className="flex items-start justify-between gap-3">
                    <p className="font-serif text-lg text-obsidian leading-snug">{cmp.subject}</p>
                    <span
                      className={`px-2 py-0.5 text-[9px] uppercase tracking-[0.16em] shrink-0 ${
                        cmp.deliveryMode === 'resend' && cmp.status === 'sent'
                          ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                          : 'bg-stone-100 text-stone-700'
                      }`}
                    >
                      {cmp.status === 'draft'
                        ? 'Draft'
                        : cmp.deliveryMode === 'resend'
                        ? 'Delivered'
                        : 'Logged'}
                    </span>
                  </div>
                  <p className="text-[11px] text-stone-500">
                    {cmp.fromAddress && (
                      <>
                        From: <span className="text-obsidian">{cmp.fromAddress}</span> ·{' '}
                      </>
                    )}
                    Audience: <span className="text-obsidian">{cmp.audience}</span> ·{' '}
                    {cmp.recipientCount} recipient{cmp.recipientCount === 1 ? '' : 's'} ·{' '}
                    {formatShortDate(cmp.sentAt)}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
};
