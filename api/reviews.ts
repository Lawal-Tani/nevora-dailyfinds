import crypto from 'node:crypto';
import type { VercelRequest, VercelResponse } from '@vercel/node';
import { ensureSchema, getSql, isDatabaseConfigured } from './_lib/db.js';
import { requireAdmin } from './_lib/auth.js';

function mapReview(r: Record<string, unknown>) {
  return {
    id: String(r.id),
    productId: String(r.product_id),
    reviewerName: String(r.reviewer_name),
    reviewerLocation: String(r.reviewer_location || 'Lagos'),
    rating: Number(r.rating),
    comment: String(r.comment),
    createdAt: String(r.created_at),
  };
}

async function recalculateProductStats(productId: string) {
  const sql = getSql();
  const agg = await sql`
    SELECT COUNT(*)::int AS cnt, COALESCE(ROUND(AVG(rating)::numeric, 1), 4.9) AS avg_rating
    FROM product_reviews
    WHERE product_id = ${productId}
  `;
  const cnt = Number(agg[0]?.cnt || 0);
  const avg = cnt > 0 ? Number(agg[0]?.avg_rating || 4.9) : 4.9;

  await sql`
    UPDATE products
    SET rating = ${avg}, review_count = ${cnt}, updated_at = NOW()
    WHERE id = ${productId}
  `;

  return { rating: avg, reviewCount: cnt };
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (!isDatabaseConfigured()) {
    return res.status(503).json({ error: 'DATABASE_URL is not configured.' });
  }

  try {
    await ensureSchema();
    const sql = getSql();

    if (req.method === 'GET') {
      const productId = String(req.query.productId || '').trim();
      if (productId) {
        const rows = await sql`
          SELECT * FROM product_reviews
          WHERE product_id = ${productId}
          ORDER BY created_at DESC
          LIMIT 40
        `;
        return res.status(200).json({ reviews: rows.map((r) => mapReview(r as Record<string, unknown>)) });
      }

      if (!requireAdmin(req, res)) return;
      const rows = await sql`
        SELECT r.*, p.name AS product_name
        FROM product_reviews r
        LEFT JOIN products p ON p.id = r.product_id
        ORDER BY r.created_at DESC
        LIMIT 80
      `;
      return res.status(200).json({
        reviews: rows.map((r) => ({
          ...mapReview(r as Record<string, unknown>),
          productName: r.product_name ? String(r.product_name) : String(r.product_id),
        })),
      });
    }

    if (req.method === 'POST') {
      const b = (req.body || {}) as Record<string, unknown>;
      const productId = String(b.productId || '').trim();
      const reviewerName = String(b.reviewerName || '').trim().slice(0, 60);
      const reviewerLocation = String(b.reviewerLocation || 'Lagos, Nigeria').trim().slice(0, 60);
      const rating = Math.min(5, Math.max(1, Math.round(Number(b.rating) || 5)));
      const comment = String(b.comment || '').trim().slice(0, 600);

      if (!productId || !reviewerName || !comment) {
        return res.status(400).json({ error: 'Your name, rating, and review comment are required.' });
      }

      const id = `rev-${crypto.randomBytes(4).toString('hex')}`;
      const inserted = await sql`
        INSERT INTO product_reviews (id, product_id, reviewer_name, reviewer_location, rating, comment)
        VALUES (${id}, ${productId}, ${reviewerName}, ${reviewerLocation}, ${rating}, ${comment})
        RETURNING *
      `;

      const stats = await recalculateProductStats(productId);
      return res.status(201).json({
        review: mapReview(inserted[0] as Record<string, unknown>),
        stats,
      });
    }

    if (req.method === 'DELETE') {
      if (!requireAdmin(req, res)) return;
      const id = String(req.query.id || req.body?.id || '').trim();
      if (!id) return res.status(400).json({ error: 'Review id is required.' });

      const existing = await sql`SELECT product_id FROM product_reviews WHERE id = ${id} LIMIT 1`;
      const productId = existing[0]?.product_id ? String(existing[0].product_id) : '';
      await sql`DELETE FROM product_reviews WHERE id = ${id}`;
      if (productId) {
        await recalculateProductStats(productId);
      }
      return res.status(200).json({ deleted: true, id });
    }

    return res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    return res.status(500).json({
      error: err instanceof Error ? err.message : 'Review request failed.',
    });
  }
}
