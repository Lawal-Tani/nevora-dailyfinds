import type { VercelRequest, VercelResponse } from '@vercel/node';
import {
  clearSessionCookie,
  createSessionToken,
  isAdminPasswordConfigured,
  isRequestAuthenticated,
  setSessionCookie,
  verifyPassword,
} from './_lib/auth.js';

export default function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method === 'GET') {
    return res.status(200).json({
      configured: isAdminPasswordConfigured(),
      authenticated: isRequestAuthenticated(req),
    });
  }

  if (req.method === 'POST') {
    if (!isAdminPasswordConfigured()) {
      return res.status(503).json({ error: 'ADMIN_PASSWORD is not configured in Vercel.' });
    }
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    if (!verifyPassword(password)) {
      return res.status(401).json({ error: 'Incorrect studio passcode.' });
    }
    const token = createSessionToken();
    setSessionCookie(res, token);
    return res.status(200).json({ authenticated: true });
  }

  if (req.method === 'DELETE') {
    clearSessionCookie(res);
    return res.status(200).json({ authenticated: false });
  }

  return res.status(405).json({ error: 'Method not allowed' });
}
