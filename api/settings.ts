import type { VercelRequest, VercelResponse } from '@vercel/node';
import { ensureSchema, getSql, isDatabaseConfigured } from './_lib/db.js';
import { requireAdmin } from './_lib/auth.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (!isDatabaseConfigured()) {
    return res.status(503).json({ error: 'DATABASE_URL is not configured.' });
  }

  try {
    await ensureSchema();
    const sql = getSql();

    if (req.method === 'GET') {
      const rows = await sql`SELECT * FROM store_settings WHERE id = 'default' LIMIT 1`;
      const row = rows[0] as Record<string, unknown> | undefined;
      return res.status(200).json({
        settings: row
          ? {
              announcementText: String(row.announcement_text),
              whatsappNumber: String(row.whatsapp_number || ''),
              emailDomain: String(row.email_domain || 'nevoradailyfinds.com'),
              freeDeliveryThreshold: Number(row.free_delivery_threshold),
              islandFee: Number(row.island_fee),
              lekkiFee: Number(row.lekki_fee),
              mainlandFee: Number(row.mainland_fee),
              nationwideFee: Number(row.nationwide_fee),
            }
          : null,
      });
    }

    if (req.method === 'PUT') {
      if (!requireAdmin(req, res)) return;
      const b = req.body || {};
      const announcementText = String(
        b.announcementText || 'Daily Deals Live — Up to 20% Off Selected Finds'
      ).trim();
      const whatsappNumber = String(b.whatsappNumber || '').replace(/[^\d]/g, '');
      const emailDomain = String(b.emailDomain || 'nevoradailyfinds.com')
        .trim()
        .toLowerCase()
        .replace(/^https?:\/\//, '')
        .replace(/^www\./, '')
        .replace(/\/.*$/, '') || 'nevoradailyfinds.com';
      const freeDeliveryThreshold = Math.max(0, Math.round(Number(b.freeDeliveryThreshold) || 0));
      const islandFee = Math.max(0, Math.round(Number(b.islandFee) || 0));
      const lekkiFee = Math.max(0, Math.round(Number(b.lekkiFee) || 0));
      const mainlandFee = Math.max(0, Math.round(Number(b.mainlandFee) || 0));
      const nationwideFee = Math.max(0, Math.round(Number(b.nationwideFee) || 0));

      await sql`
        INSERT INTO store_settings (
          id, announcement_text, whatsapp_number, email_domain, free_delivery_threshold,
          island_fee, lekki_fee, mainland_fee, nationwide_fee, updated_at
        ) VALUES (
          'default', ${announcementText}, ${whatsappNumber}, ${emailDomain}, ${freeDeliveryThreshold},
          ${islandFee}, ${lekkiFee}, ${mainlandFee}, ${nationwideFee}, NOW()
        )
        ON CONFLICT (id) DO UPDATE SET
          announcement_text = EXCLUDED.announcement_text,
          whatsapp_number = EXCLUDED.whatsapp_number,
          email_domain = EXCLUDED.email_domain,
          free_delivery_threshold = EXCLUDED.free_delivery_threshold,
          island_fee = EXCLUDED.island_fee,
          lekki_fee = EXCLUDED.lekki_fee,
          mainland_fee = EXCLUDED.mainland_fee,
          nationwide_fee = EXCLUDED.nationwide_fee,
          updated_at = NOW()
      `;

      return res.status(200).json({
        settings: {
          announcementText,
          whatsappNumber,
          emailDomain,
          freeDeliveryThreshold,
          islandFee,
          lekkiFee,
          mainlandFee,
          nationwideFee,
        },
      });
    }

    return res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    return res.status(500).json({
      error: err instanceof Error ? err.message : 'Settings request failed.',
    });
  }
}
