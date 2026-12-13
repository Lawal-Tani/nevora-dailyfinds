import type { VercelRequest, VercelResponse } from '@vercel/node';
import { ensureSchema, getSql, isDatabaseConfigured } from './_lib/db.js';
import { requireAdmin } from './_lib/auth.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }
  if (!isDatabaseConfigured()) {
    return res.status(503).json({ error: 'DATABASE_URL is not configured.' });
  }
  if (!requireAdmin(req, res)) return;

  const products = Array.isArray(req.body?.products) ? req.body.products : [];
  if (products.length === 0) {
    return res.status(400).json({ error: 'No starter products provided.' });
  }

  try {
    await ensureSchema();
    const sql = getSql();

    for (let idx = 0; idx < products.length; idx++) {
      const p = products[idx];
      await sql`
        INSERT INTO products (
          id, name, subtitle, category, price, compare_at_price, is_daily_deal, deal_label,
          in_stock, image_url, variants, description, details, dimensions, dispatch_note, tag,
          rating, review_count, sold_count, stock_count, sort_order
        ) VALUES (
          ${String(p.id)}, ${String(p.name)}, ${String(p.subtitle || '')}, ${String(p.category)},
          ${Math.round(Number(p.price) || 0)},
          ${p.compareAtPrice ? Math.round(Number(p.compareAtPrice)) : null},
          ${Boolean(p.isDailyDeal)}, ${p.dealLabel ? String(p.dealLabel) : null},
          ${p.inStock !== false}, ${String(p.image)},
          ${JSON.stringify(p.variants || ['Standard'])}::jsonb,
          ${String(p.description || '')},
          ${JSON.stringify(p.details || [])}::jsonb,
          ${String(p.dimensions || '')},
          ${String(p.dispatchNote || 'Same-day Lagos Island delivery available')},
          ${p.tag ? String(p.tag) : null},
          ${Number(p.rating ?? 4.9)},
          ${Math.round(Number(p.reviewCount ?? 0))},
          ${Math.round(Number(p.soldCount ?? 0))},
          ${p.stockCount !== undefined && p.stockCount !== null ? Math.round(Number(p.stockCount)) : null},
          ${idx + 1}
        )
        ON CONFLICT (id) DO UPDATE SET
          rating = EXCLUDED.rating,
          review_count = EXCLUDED.review_count,
          sold_count = EXCLUDED.sold_count,
          stock_count = EXCLUDED.stock_count
      `;
    }

    return res.status(200).json({ seeded: products.length });
  } catch (err) {
    return res.status(500).json({
      error: err instanceof Error ? err.message : 'Could not seed starter catalog.',
    });
  }
}
