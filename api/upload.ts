import type { VercelRequest, VercelResponse } from '@vercel/node';
import { put } from '@vercel/blob';
import { requireAdmin } from './_lib/auth.js';

const ALLOWED_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/avif']);

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }
  if (!requireAdmin(req, res)) return;

  if (!(process.env.BLOB_READ_WRITE_TOKEN || '').trim()) {
    return res.status(503).json({
      error: 'Vercel Blob is not connected yet. Add Blob in Vercel -> Storage to enable uploads.',
    });
  }

  try {
    const filename = String(req.body?.filename || 'product.jpg').replace(/[^a-zA-Z0-9._-]/g, '-');
    const contentType = String(req.body?.contentType || 'image/jpeg');
    const dataBase64 = String(req.body?.dataBase64 || '');

    if (!ALLOWED_TYPES.has(contentType)) {
      return res.status(400).json({ error: 'Please upload a JPEG, PNG, WebP, or AVIF image.' });
    }
    if (!dataBase64) {
      return res.status(400).json({ error: 'Missing image payload.' });
    }

    const buffer = Buffer.from(dataBase64, 'base64');
    if (buffer.byteLength > 4 * 1024 * 1024) {
      return res.status(413).json({ error: 'Image must be smaller than 4 MB.' });
    }

    const blob = await put(`nevora/products/${Date.now()}-${filename}`, buffer, {
      access: 'public',
      contentType,
    });

    return res.status(200).json({ url: blob.url });
  } catch (err) {
    return res.status(500).json({
      error: err instanceof Error ? err.message : 'Blob upload failed.',
    });
  }
}
