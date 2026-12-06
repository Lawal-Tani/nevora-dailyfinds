import type { VercelRequest, VercelResponse } from '@vercel/node';
import { isDatabaseConfigured } from './_lib/db';
import { isAdminPasswordConfigured } from './_lib/auth';

export default function handler(_req: VercelRequest, res: VercelResponse) {
  return res.status(200).json({
    configured: isDatabaseConfigured(),
    blobConfigured: Boolean((process.env.BLOB_READ_WRITE_TOKEN || '').trim()),
    adminConfigured: isAdminPasswordConfigured(),
  });
}
