import crypto from 'node:crypto';
import type { VercelRequest, VercelResponse } from '@vercel/node';
import { ensureSchema, getSql, isDatabaseConfigured } from './_lib/db.js';
import { requireAdmin } from './_lib/auth.js';

function mapRow(row: Record<string, unknown>) {
  return {
    id: String(row.id),
    name: String(row.name),
    subtitle: String(row.subtitle || ''),
    category: String(row.category),
    price: Number(row.price),
    compareAtPrice: row.compare_at_price ? Number(row.compare_at_price) : undefined,
    isDailyDeal: Boolean(row.is_daily_deal),
    dealLabel: row.deal_label ? String(row.deal_label) : undefined,
    inStock: row.in_stock !== false,
    image: String(row.image_url),
    variants: Array.isArray(row.variants) && row.variants.length > 0 ? row.variants : ['Standard'],
    description: String(row.description || ''),
    details: Array.isArray(row.details) ? row.details : [],
    dimensions: String(row.dimensions || ''),
    dispatchNote: String(row.dispatch_note || 'Same-day Lagos Island delivery available'),
    tag: row.tag ? String(row.tag) : undefined,
    rating: row.rating !== null && row.rating !== undefined ? Number(row.rating) : 4.9,
    reviewCount: Number(row.review_count || 0),
    soldCount: Number(row.sold_count || 0),
    stockCount:
      row.stock_count !== null && row.stock_count !== undefined
        ? Number(row.stock_count)
        : undefined,
  };
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (!isDatabaseConfigured()) {
    return res.status(503).json({ error: 'DATABASE_URL is not configured.' });
  }

  try {
    await ensureSchema();
    const sql = getSql();

    if (req.method === 'GET') {
      const rows = await sql`
        SELECT * FROM products
        ORDER BY sort_order ASC, created_at DESC
      `;
      return res.status(200).json({ products: rows.map((r) => mapRow(r as Record<string, unknown>)) });
    }

    if (req.method === 'POST') {
      if (!requireAdmin(req, res)) return;

      const body = req.body || {};
      const name = String(body.name || '').trim();
      const category = String(body.category || 'Home Essentials').trim().slice(0, 60);
      if (!name) return res.status(400).json({ error: 'Product title is required.' });
      if (!category) return res.status(400).json({ error: 'Category is required.' });

      const id =
        String(body.id || '').trim() ||
        `${name
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/(^-|-$)/g, '')
          .slice(0, 32)}-${crypto.randomBytes(2).toString('hex')}`;

      const price = Math.max(0, Math.round(Number(body.price) || 0));
      const rawCompare = body.compareAtPrice ? Math.round(Number(body.compareAtPrice)) : null;
      const compareAtPrice = rawCompare && rawCompare > price ? rawCompare : null;
      const isDailyDeal = Boolean(body.isDailyDeal);
      const dealLabel = isDailyDeal ? String(body.dealLabel || 'NEVORA DAILY DEAL').trim() : null;
      const inStock = body.inStock !== false;
      const imageUrl = String(body.image || '/images/prod-candle.jpg').trim();
      const subtitle = String(body.subtitle || '').trim();
      const description = String(body.description || '').trim();
      const dimensions = String(body.dimensions || '').trim();
      const dispatchNote =
        String(body.dispatchNote || 'Same-day Lagos Island delivery available').trim();
      const tag = body.tag ? String(body.tag).trim() : null;
      const variants =
        Array.isArray(body.variants) && body.variants.length > 0
          ? body.variants.map((v: unknown) => String(v).trim()).filter(Boolean)
          : ['Standard'];
      const details = Array.isArray(body.details)
        ? body.details.map((d: unknown) => String(d).trim()).filter(Boolean)
        : [];
      const rating = Math.min(5, Math.max(1, Number(body.rating ?? 4.9) || 4.9));
      const reviewCount = Math.max(0, Math.round(Number(body.reviewCount ?? 0) || 0));
      const soldCount = Math.max(0, Math.round(Number(body.soldCount ?? 0) || 0));
      const stockCount =
        body.stockCount !== undefined && body.stockCount !== null && body.stockCount !== ''
          ? Math.max(0, Math.round(Number(body.stockCount)))
          : null;

      const rows = await sql`
        INSERT INTO products (
          id, name, subtitle, category, price, compare_at_price, is_daily_deal, deal_label,
          in_stock, image_url, variants, description, details, dimensions, dispatch_note, tag,
          rating, review_count, sold_count, stock_count, updated_at
        ) VALUES (
          ${id}, ${name}, ${subtitle}, ${category}, ${price}, ${compareAtPrice}, ${isDailyDeal}, ${dealLabel},
          ${inStock}, ${imageUrl}, ${JSON.stringify(variants)}::jsonb, ${description},
          ${JSON.stringify(details)}::jsonb, ${dimensions}, ${dispatchNote}, ${tag},
          ${rating}, ${reviewCount}, ${soldCount}, ${stockCount}, NOW()
        )
        ON CONFLICT (id) DO UPDATE SET
          name = EXCLUDED.name,
          subtitle = EXCLUDED.subtitle,
          category = EXCLUDED.category,
          price = EXCLUDED.price,
          compare_at_price = EXCLUDED.compare_at_price,
          is_daily_deal = EXCLUDED.is_daily_deal,
          deal_label = EXCLUDED.deal_label,
          in_stock = EXCLUDED.in_stock,
          image_url = EXCLUDED.image_url,
          variants = EXCLUDED.variants,
          description = EXCLUDED.description,
          details = EXCLUDED.details,
          dimensions = EXCLUDED.dimensions,
          dispatch_note = EXCLUDED.dispatch_note,
          tag = EXCLUDED.tag,
          rating = EXCLUDED.rating,
          review_count = EXCLUDED.review_count,
          sold_count = EXCLUDED.sold_count,
          stock_count = EXCLUDED.stock_count,
          updated_at = NOW()
        RETURNING *
      `;

      return res.status(200).json({ product: mapRow(rows[0] as Record<string, unknown>) });
    }

    if (req.method === 'DELETE') {
      if (!requireAdmin(req, res)) return;
      const id = String(req.query.id || req.body?.id || '').trim();
      if (!id) return res.status(400).json({ error: 'Product id is required.' });
      await sql`DELETE FROM products WHERE id = ${id}`;
      return res.status(200).json({ deleted: true, id });
    }

    return res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    return res.status(500).json({
      error: err instanceof Error ? err.message : 'Database request failed.',
    });
  }
}
