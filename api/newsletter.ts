import type { VercelRequest, VercelResponse } from '@vercel/node';
import { ensureSchema, getSql, isDatabaseConfigured } from './_lib/db.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }
  if (!isDatabaseConfigured()) {
    return res.status(503).json({ error: 'DATABASE_URL is not configured.' });
  }

  const email = String(req.body?.email || '').trim().toLowerCase();
  if (!email || !email.includes('@')) {
    return res.status(400).json({ error: 'Valid email address required.' });
  }

  try {
    await ensureSchema();
    const sql = getSql();
    await sql`
      INSERT INTO newsletter_subscribers (email)
      VALUES (${email})
      ON CONFLICT (email) DO NOTHING
    `;
    return res.status(200).json({ subscribed: true });
  } catch (err) {
    return res.status(500).json({
      error: err instanceof Error ? err.message : 'Newsletter request failed.',
    });
  }
}
