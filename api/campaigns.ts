import crypto from 'node:crypto';
import type { VercelRequest, VercelResponse } from '@vercel/node';
import { ensureSchema, getSql, isDatabaseConfigured } from './_lib/db.js';
import { requireAdmin } from './_lib/auth.js';

interface DealSnippet {
  name: string;
  price: number;
  compareAtPrice?: number;
  image: string;
}

const SENDER_DESKS: Record<string, { displayName: string; localPart: string }> = {
  info: { displayName: 'NEVORA Lagos', localPart: 'info' },
  help: { displayName: 'NEVORA Client Care', localPart: 'help' },
  orders: { displayName: 'NEVORA Studio Orders', localPart: 'orders' },
  concierge: { displayName: 'NEVORA Bespoke Gifting', localPart: 'concierge' },
};

function resolveSender(senderKey: string, domain: string): {
  labelFrom: string;
  replyToEmail: string;
  resendFrom: string;
} {
  const desk = SENDER_DESKS[senderKey] || SENDER_DESKS.info;
  const cleanDomain = domain.trim().toLowerCase() || 'nevoradailyfinds.com';
  const deskEmail = `${desk.localPart}@${cleanDomain}`;
  const labelFrom = `${desk.displayName} <${deskEmail}>`;

  // Use custom domain directly if EMAIL_DOMAIN (or custom EMAIL_FROM) is verified in Resend
  const verifiedDomain = (process.env.EMAIL_DOMAIN || '').trim().toLowerCase();
  const explicitFrom = (process.env.EMAIL_FROM || '').trim();
  const resendFrom = verifiedDomain
    ? `${desk.displayName} <${desk.localPart}@${verifiedDomain}>`
    : explicitFrom || 'NEVORA Lagos <onboarding@resend.dev>';

  return { labelFrom, replyToEmail: deskEmail, resendFrom };
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function formatNaira(amount: number): string {
  return `&#8358;${Math.round(amount).toLocaleString('en-NG')}`;
}

function buildNevoraEmailHtml(params: {
  previewText: string;
  heading: string;
  body: string;
  ctaLabel: string;
  ctaUrl: string;
  deals: DealSnippet[];
}): string {
  const safeBaseUrl = 'https://nevora-dailyfinds.vercel.app';
  const paragraphs = params.body
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean)
    .map(
      (p) =>
        `<p style="margin:0 0 16px;font-family:'DM Sans',Helvetica,Arial,sans-serif;font-size:15px;line-height:1.75;color:#4A433B;">${escapeHtml(
          p
        ).replace(/\n/g, '<br/>')}</p>`
    )
    .join('');

  const dealsHtml =
    params.deals.length > 0
      ? `
      <table width="100%" cellpadding="0" cellspacing="0" style="margin:28px 0 8px;border-top:1px solid #E5DDD0;padding-top:24px;">
        <tr>
          <td style="padding-bottom:14px;font-family:'DM Sans',Helvetica,Arial,sans-serif;font-size:10px;letter-spacing:2.4px;text-transform:uppercase;color:#9F7425;">
            TODAY&rsquo;S DAILY DEALS
          </td>
        </tr>
        ${params.deals
          .map((d) => {
            const imgSrc = d.image.startsWith('http') ? d.image : `${safeBaseUrl}${d.image}`;
            return `
            <tr>
              <td style="padding:10px 0;border-bottom:1px solid #EFEAE0;">
                <table width="100%" cellpadding="0" cellspacing="0">
                  <tr>
                    <td width="72" valign="top">
                      <img src="${escapeHtml(imgSrc)}" alt="${escapeHtml(
              d.name
            )}" width="64" height="64" style="display:block;object-fit:cover;background:#F1ECE3;" />
                    </td>
                    <td valign="middle" style="padding-left:14px;">
                      <div style="font-family:Georgia,'Times New Roman',serif;font-size:18px;color:#151412;line-height:1.25;">${escapeHtml(
                        d.name
                      )}</div>
                      <div style="margin-top:4px;font-family:'DM Sans',Helvetica,Arial,sans-serif;font-size:13px;color:#151412;">
                        <strong>${formatNaira(d.price)}</strong>
                        ${
                          d.compareAtPrice && d.compareAtPrice > d.price
                            ? `<span style="margin-left:8px;color:#8F8475;text-decoration:line-through;font-size:12px;">${formatNaira(
                                d.compareAtPrice
                              )}</span>`
                            : ''
                        }
                      </div>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>`;
          })
          .join('')}
      </table>`
      : '';

  return `<!doctype html>
<html>
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width,initial-scale=1" />
  </head>
  <body style="margin:0;padding:0;background:#F3EFE8;">
    <div style="display:none;max-height:0;overflow:hidden;opacity:0;">${escapeHtml(
      params.previewText || params.heading
    )}</div>
    <table width="100%" cellpadding="0" cellspacing="0" style="background:#F3EFE8;padding:32px 16px;">
      <tr>
        <td align="center">
          <table width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:#FAF8F4;border:1px solid #E5DDD0;">
            <!-- Obsidian Header -->
            <tr>
              <td align="center" style="background:#151412;padding:30px 24px;">
                <div style="font-family:Georgia,'Times New Roman',serif;font-size:28px;letter-spacing:6px;color:#FAF8F4;font-weight:500;">NEVORA</div>
                <div style="margin-top:8px;font-family:'DM Sans',Helvetica,Arial,sans-serif;font-size:9px;letter-spacing:3px;text-transform:uppercase;color:#D4B062;">
                  HOME &nbsp;|&nbsp; PARTY &nbsp;|&nbsp; LIFESTYLE
                </div>
              </td>
            </tr>

            <!-- Main Content -->
            <tr>
              <td style="padding:40px 36px 36px;">
                <div style="font-family:'DM Sans',Helvetica,Arial,sans-serif;font-size:10px;letter-spacing:2.4px;text-transform:uppercase;color:#9F7425;margin-bottom:12px;">
                  LAGOS &middot; CURATED LIVING
                </div>
                <h1 style="margin:0 0 22px;font-family:Georgia,'Times New Roman',serif;font-size:32px;font-weight:400;line-height:1.18;color:#151412;">
                  ${escapeHtml(params.heading)}
                </h1>
                ${paragraphs}
                ${dealsHtml}

                <table cellpadding="0" cellspacing="0" style="margin-top:30px;">
                  <tr>
                    <td style="background:#151412;">
                      <a href="${escapeHtml(
                        params.ctaUrl || safeBaseUrl
                      )}" style="display:inline-block;padding:15px 32px;font-family:'DM Sans',Helvetica,Arial,sans-serif;font-size:11px;letter-spacing:2.4px;text-transform:uppercase;color:#FAF8F4;text-decoration:none;">
                        ${escapeHtml(params.ctaLabel || 'Explore the Edit')}
                      </a>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>

            <!-- Footer -->
            <tr>
              <td style="padding:24px 36px;border-top:1px solid #E5DDD0;background:#F1ECE3;text-align:center;">
                <p style="margin:0;font-family:'DM Sans',Helvetica,Arial,sans-serif;font-size:11px;color:#6B6257;line-height:1.6;">
                  NEVORA &middot; Curated finds for everyday living &middot; Lagos, Nigeria<br/>
                  Instagram: <a href="https://instagram.com/nevora.ng" style="color:#9F7425;text-decoration:none;">@nevora.ng</a>
                </p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (!isDatabaseConfigured()) {
    return res.status(503).json({ error: 'DATABASE_URL is not configured.' });
  }
  if (!requireAdmin(req, res)) return;

  try {
    await ensureSchema();
    const sql = getSql();

    if (req.method === 'GET') {
      const [subRows, orderRows, campaignRows] = await Promise.all([
        sql`SELECT email, created_at FROM newsletter_subscribers ORDER BY created_at DESC`,
        sql`SELECT customer_email, customer_name, MAX(created_at) AS last_order_at FROM orders GROUP BY customer_email, customer_name ORDER BY last_order_at DESC`,
        sql`SELECT * FROM email_campaigns ORDER BY sent_at DESC LIMIT 30`,
      ]);

      const contactMap = new Map<
        string,
        { email: string; name?: string; source: 'subscriber' | 'customer' | 'both'; createdAt: string }
      >();

      for (const r of subRows) {
        const email = String(r.email || '').trim().toLowerCase();
        if (!email) continue;
        contactMap.set(email, {
          email,
          source: 'subscriber',
          createdAt: String(r.created_at),
        });
      }

      for (const r of orderRows) {
        const email = String(r.customer_email || '').trim().toLowerCase();
        if (!email) continue;
        const existing = contactMap.get(email);
        contactMap.set(email, {
          email,
          name: String(r.customer_name || '') || existing?.name,
          source: existing ? 'both' : 'customer',
          createdAt: existing?.createdAt || String(r.last_order_at),
        });
      }

      return res.status(200).json({
        emailConfigured: Boolean((process.env.RESEND_API_KEY || '').trim()),
        verifiedDomain: (process.env.EMAIL_DOMAIN || '').trim().toLowerCase(),
        fromAddress: (process.env.EMAIL_FROM || 'NEVORA Lagos <info@nevoradailyfinds.com>').trim(),
        contacts: Array.from(contactMap.values()),
        campaigns: campaignRows.map((c) => ({
          id: String(c.id),
          subject: String(c.subject),
          previewText: String(c.preview_text || ''),
          heading: String(c.heading),
          body: String(c.body),
          ctaLabel: String(c.cta_label),
          ctaUrl: String(c.cta_url),
          fromAddress: String(c.from_address || 'NEVORA Lagos <info@nevoradailyfinds.com>'),
          audience: String(c.audience),
          recipientCount: Number(c.recipient_count),
          includeDailyDeals: Boolean(c.include_daily_deals),
          deliveryMode: String(c.delivery_mode),
          status: String(c.status),
          sentAt: String(c.sent_at),
        })),
      });
    }

    if (req.method === 'DELETE') {
      const email = String(req.query.email || req.body?.email || '').trim().toLowerCase();
      if (!email) return res.status(400).json({ error: 'Email is required.' });
      await sql`DELETE FROM newsletter_subscribers WHERE lower(email) = ${email}`;
      return res.status(200).json({ deleted: true, email });
    }

    if (req.method === 'POST') {
      const b = req.body || {};

      // Quick add VIP contact to Private List
      if (b.action === 'add_subscriber') {
        const email = String(b.email || '').trim().toLowerCase();
        if (!email || !email.includes('@')) {
          return res.status(400).json({ error: 'Enter a valid email address.' });
        }
        await sql`
          INSERT INTO newsletter_subscribers (email)
          VALUES (${email})
          ON CONFLICT (email) DO NOTHING
        `;
        return res.status(201).json({ added: true, email });
      }

      // Send / Save Campaign
      const subject = String(b.subject || '').trim();
      const previewText = String(b.previewText || '').trim();
      const heading = String(b.heading || subject).trim();
      const body = String(b.body || '').trim();
      const ctaLabel = String(b.ctaLabel || 'Explore the Edit').trim();
      const ctaUrl = String(b.ctaUrl || 'https://nevora-dailyfinds.vercel.app').trim();
      const senderKey = String(b.senderKey || 'info').trim().toLowerCase();
      const audience = String(b.audience || 'all');
      const testEmail = String(b.testEmail || '').trim().toLowerCase();
      const includeDailyDeals = Boolean(b.includeDailyDeals);
      const saveOnly = Boolean(b.saveOnly);

      const settingsRows = await sql`SELECT email_domain FROM store_settings WHERE id = 'default' LIMIT 1`;
      const activeDomain = String(settingsRows[0]?.email_domain || 'nevoradailyfinds.com');
      const sender = resolveSender(senderKey, activeDomain);

      if (!subject || !body) {
        return res.status(400).json({ error: 'Subject line and email message are required.' });
      }

      // Gather recipients based on audience segment
      const recipientSet = new Set<string>();
      if (audience === 'test') {
        if (!testEmail || !testEmail.includes('@')) {
          return res.status(400).json({ error: 'Enter a valid test email address.' });
        }
        recipientSet.add(testEmail);
      } else {
        if (audience === 'all' || audience === 'subscribers') {
          const subs = await sql`SELECT email FROM newsletter_subscribers`;
          for (const s of subs) {
            const e = String(s.email || '').trim().toLowerCase();
            if (e) recipientSet.add(e);
          }
        }
        if (audience === 'all' || audience === 'customers') {
          const ords = await sql`SELECT DISTINCT customer_email FROM orders`;
          for (const o of ords) {
            const e = String(o.customer_email || '').trim().toLowerCase();
            if (e) recipientSet.add(e);
          }
        }
      }

      const recipients = Array.from(recipientSet);
      if (!saveOnly && recipients.length === 0) {
        return res.status(400).json({
          error: 'No recipients in this audience yet. Add a contact or send to a test email first.',
        });
      }

      let deals: DealSnippet[] = [];
      if (includeDailyDeals) {
        const dealRows = await sql`
          SELECT name, price, compare_at_price, image_url
          FROM products
          WHERE is_daily_deal = TRUE AND in_stock = TRUE
          ORDER BY sort_order ASC, created_at DESC
          LIMIT 3
        `;
        deals = dealRows.map((d) => ({
          name: String(d.name),
          price: Number(d.price),
          compareAtPrice: d.compare_at_price ? Number(d.compare_at_price) : undefined,
          image: String(d.image_url),
        }));
      }

      const html = buildNevoraEmailHtml({
        previewText,
        heading,
        body,
        ctaLabel,
        ctaUrl,
        deals,
      });

      const resendKey = (process.env.RESEND_API_KEY || '').trim();

      let deliveryMode: 'resend' | 'logged' = 'logged';
      let status: 'sent' | 'draft' | 'partial' = saveOnly ? 'draft' : 'sent';
      let deliveredCount = saveOnly ? 0 : recipients.length;

      if (!saveOnly && resendKey) {
        deliveryMode = 'resend';
        deliveredCount = 0;
        // Resend batch API supports up to 100 emails per request
        for (let i = 0; i < recipients.length; i += 100) {
          const chunk = recipients.slice(i, i + 100);
          const batchPayload = chunk.map((to) => ({
            from: sender.resendFrom,
            reply_to: sender.replyToEmail,
            to: [to],
            subject,
            html,
          }));
          const sendRes = await fetch('https://api.resend.com/emails/batch', {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${resendKey}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify(batchPayload),
          });
          if (!sendRes.ok) {
            const errBody = await sendRes.json().catch(() => ({}));
            const msg =
              typeof errBody?.message === 'string'
                ? errBody.message
                : `Resend HTTP ${sendRes.status}`;
            if (deliveredCount === 0) {
              return res.status(502).json({ error: `Email delivery error: ${msg}` });
            }
            status = 'partial';
            break;
          }
          deliveredCount += chunk.length;
        }
      } else if (!saveOnly && !resendKey) {
        deliveryMode = 'logged';
        status = 'draft';
      }

      const id = `cmp-${crypto.randomBytes(4).toString('hex')}`;
      const inserted = await sql`
        INSERT INTO email_campaigns (
          id, subject, preview_text, heading, body, cta_label, cta_url, from_address,
          audience, recipient_count, include_daily_deals, delivery_mode, status
        ) VALUES (
          ${id}, ${subject}, ${previewText}, ${heading}, ${body}, ${ctaLabel}, ${ctaUrl}, ${sender.labelFrom},
          ${audience === 'test' ? `test:${testEmail}` : audience},
          ${deliveredCount}, ${includeDailyDeals}, ${deliveryMode}, ${status}
        )
        RETURNING *
      `;

      const row = inserted[0];
      return res.status(200).json({
        deliveredViaResend: deliveryMode === 'resend',
        campaign: {
          id: String(row.id),
          subject: String(row.subject),
          previewText: String(row.preview_text || ''),
          heading: String(row.heading),
          body: String(row.body),
          ctaLabel: String(row.cta_label),
          ctaUrl: String(row.cta_url),
          fromAddress: String(row.from_address || sender.labelFrom),
          audience: String(row.audience),
          recipientCount: Number(row.recipient_count),
          includeDailyDeals: Boolean(row.include_daily_deals),
          deliveryMode: String(row.delivery_mode),
          status: String(row.status),
          sentAt: String(row.sent_at),
        },
      });
    }

    return res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    return res.status(500).json({
      error: err instanceof Error ? err.message : 'Campaign request failed.',
    });
  }
}
