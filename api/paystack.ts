import type { VercelRequest, VercelResponse } from '@vercel/node';
import { ensureSchema, getSql, isDatabaseConfigured } from './_lib/db.js';
import { createVerifiedOrder, mapOrder } from './orders.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (!isDatabaseConfigured()) {
    return res.status(503).json({ error: 'DATABASE_URL is not configured.' });
  }

  const secretKey = (process.env.PAYSTACK_SECRET_KEY || '').trim();

  try {
    await ensureSchema();
    const sql = getSql();

    // Verify a completed Paystack redirect (?reference=NEV-...)
    if (req.method === 'GET') {
      const reference = String(req.query.reference || req.query.trxref || '').trim();
      if (!reference) {
        return res.status(400).json({ error: 'Payment reference is required.' });
      }

      const found = await sql`
        SELECT * FROM orders
        WHERE upper(order_ref) = ${reference.toUpperCase()} OR upper(paystack_reference) = ${reference.toUpperCase()}
        LIMIT 1
      `;
      if (!found || found.length === 0) {
        return res.status(404).json({ error: 'Order not found for this payment reference.' });
      }
      const orderRow = found[0] as Record<string, unknown>;

      if (orderRow.payment_status === 'paid') {
        return res.status(200).json({ verified: true, order: mapOrder(orderRow) });
      }

      if (!secretKey) {
        return res.status(503).json({ error: 'PAYSTACK_SECRET_KEY is not configured.' });
      }

      const verifyRes = await fetch(
        `https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`,
        {
          headers: { Authorization: `Bearer ${secretKey}` },
        }
      );
      const verifyJson = (await verifyRes.json()) as {
        status?: boolean;
        message?: string;
        data?: { status?: string; amount?: number; reference?: string };
      };

      if (!verifyRes.ok || !verifyJson.status || verifyJson.data?.status !== 'success') {
        return res.status(400).json({
          verified: false,
          error: verifyJson.message || 'Payment has not been completed on Paystack yet.',
        });
      }

      const expectedKobo = Number(orderRow.total) * 100;
      const paidKobo = Number(verifyJson.data.amount || 0);
      if (paidKobo < expectedKobo) {
        return res.status(400).json({
          verified: false,
          error: 'Paid amount does not match order total.',
        });
      }

      const updated = await sql`
        UPDATE orders
        SET
          payment_status = 'paid',
          fulfillment_status = CASE
            WHEN fulfillment_status = 'pending' THEN 'confirmed'
            ELSE fulfillment_status
          END,
          paystack_reference = ${String(verifyJson.data.reference || reference)}
        WHERE id = ${String(orderRow.id)}
        RETURNING *
      `;

      return res.status(200).json({
        verified: true,
        order: mapOrder(updated[0] as Record<string, unknown>),
      });
    }

    // Create verified order & initialize Paystack checkout session
    if (req.method === 'POST') {
      const body = (req.body || {}) as Record<string, unknown>;
      const order = await createVerifiedOrder({ ...body, paymentMethod: 'paystack' });

      if (!secretKey) {
        return res.status(201).json({
          mode: 'manual',
          order,
        });
      }

      const proto = String(req.headers['x-forwarded-proto'] || 'https');
      const host = String(req.headers['x-forwarded-host'] || req.headers.host || 'nevora-dailyfinds.vercel.app');
      const callbackBase = String(body.callbackUrl || `${proto}://${host}`).replace(/\/$/, '');
      const callbackUrl = `${callbackBase}/?payment_ref=${encodeURIComponent(order.orderRef)}`;

      const initRes = await fetch('https://api.paystack.co/transaction/initialize', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${secretKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: order.customerEmail,
          amount: Math.round(order.total * 100),
          currency: 'NGN',
          reference: order.orderRef,
          callback_url: callbackUrl,
          metadata: {
            order_ref: order.orderRef,
            customer_name: order.customerName,
            customer_phone: order.customerPhone,
            delivery_zone: order.deliveryZoneLabel,
            gift_wrap: order.giftWrap,
          },
        }),
      });

      const initJson = (await initRes.json()) as {
        status?: boolean;
        message?: string;
        data?: { authorization_url?: string; reference?: string };
      };

      if (!initRes.ok || !initJson.status || !initJson.data?.authorization_url) {
        return res.status(502).json({
          error: initJson.message || 'Could not initialize Paystack checkout session.',
        });
      }

      return res.status(201).json({
        mode: 'paystack',
        authorizationUrl: initJson.data.authorization_url,
        order,
      });
    }

    return res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    const status =
      typeof (err as { statusCode?: number }).statusCode === 'number'
        ? (err as { statusCode: number }).statusCode
        : 500;
    return res.status(status).json({
      error: err instanceof Error ? err.message : 'Paystack request failed.',
    });
  }
}
