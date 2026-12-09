import crypto from 'node:crypto';
import type { VercelRequest, VercelResponse } from '@vercel/node';
import { ensureSchema, getSql, isDatabaseConfigured } from './_lib/db.js';
import { requireAdmin } from './_lib/auth.js';

const VALID_STATUSES = new Set(['new', 'contacted', 'booked', 'archived']);

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (!isDatabaseConfigured()) {
    return res.status(503).json({ error: 'DATABASE_URL is not configured.' });
  }

  try {
    await ensureSchema();
    const sql = getSql();

    if (req.method === 'GET') {
      if (!requireAdmin(req, res)) return;
      const rows = await sql`SELECT * FROM bespoke_inquiries ORDER BY created_at DESC`;
      return res.status(200).json({
        inquiries: rows.map((r) => ({
          id: String(r.id),
          name: String(r.name),
          contact: String(r.contact),
          occasion: String(r.occasion),
          quantity: String(r.quantity),
          notes: String(r.notes || ''),
          status: String(r.status),
          createdAt: String(r.created_at),
        })),
      });
    }

    if (req.method === 'POST') {
      const b = req.body || {};
      const name = String(b.name || '').trim();
      const contact = String(b.contact || '').trim();
      if (!name || !contact) {
        return res.status(400).json({ error: 'Name and contact are required.' });
      }
      const id = crypto.randomUUID();
      await sql`
        INSERT INTO bespoke_inquiries (id, name, contact, occasion, quantity, notes, status)
        VALUES (
          ${id}, ${name}, ${contact},
          ${String(b.occasion || 'Corporate / Client Gifting')},
          ${String(b.quantity || '15 – 50 boxes')},
          ${String(b.notes || '')}, 'new'
        )
      `;
      return res.status(201).json({ id });
    }

    if (req.method === 'PATCH') {
      if (!requireAdmin(req, res)) return;
      const id = String(req.body?.id || '').trim();
      const status = String(req.body?.status || '');
      if (!id || !VALID_STATUSES.has(status)) {
        return res.status(400).json({ error: 'Invalid inquiry update.' });
      }
      await sql`UPDATE bespoke_inquiries SET status = ${status} WHERE id = ${id}`;
      return res.status(200).json({ updated: true });
    }

    return res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    return res.status(500).json({
      error: err instanceof Error ? err.message : 'Inquiry request failed.',
    });
  }
}
