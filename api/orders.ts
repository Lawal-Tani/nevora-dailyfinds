import crypto from 'node:crypto';
import type { VercelRequest, VercelResponse } from '@vercel/node';
import { ensureSchema, getSql, isDatabaseConfigured } from './_lib/db.js';
import { requireAdmin } from './_lib/auth.js';

const PAYMENT_STATUSES = new Set(['pending', 'paid', 'refunded']);
const FULFILLMENT_STATUSES = new Set(['pending', 'confirmed', 'dispatched', 'delivered', 'cancelled']);

function mapOrder(r: Record<string, unknown>) {
  return {
    id: String(r.id),
    orderRef: String(r.order_ref),
    customerName: String(r.customer_name),
    customerEmail: String(r.customer_email),
    customerPhone: String(r.customer_phone),
    deliveryZoneId: String(r.delivery_zone_id),
    deliveryZoneLabel: String(r.delivery_zone_label),
    deliveryAddress: String(r.delivery_address || ''),
    items: Array.isArray(r.items) ? r.items : [],
    giftWrap: Boolean(r.gift_wrap),
    giftNote: String(r.gift_note || ''),
    subtotal: Number(r.subtotal),
    shippingFee: Number(r.shipping_fee),
    total: Number(r.total),
    paymentMethod: String(r.payment_method),
    paymentStatus: String(r.payment_status),
    fulfillmentStatus: String(r.fulfillment_status),
    createdAt: String(r.created_at),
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
      if (!requireAdmin(req, res)) return;
      const rows = await sql`SELECT * FROM orders ORDER BY created_at DESC`;
      return res.status(200).json({ orders: rows.map((r) => mapOrder(r as Record<string, unknown>)) });
    }

    if (req.method === 'POST') {
      const b = req.body || {};
      const customerName = String(b.customerName || '').trim();
      const customerEmail = String(b.customerEmail || '').trim();
      const customerPhone = String(b.customerPhone || '').trim();
      const items = Array.isArray(b.items) ? b.items : [];

      if (!customerName || !customerEmail || !customerPhone || items.length === 0) {
        return res.status(400).json({ error: 'Missing required order fields.' });
      }

      const id = crypto.randomUUID();
      const orderRef =
        String(b.orderRef || '').trim() || `NEV-${Math.floor(100000 + Math.random() * 900000)}`;
      const paymentMethod = b.paymentMethod === 'whatsapp' ? 'whatsapp' : 'paystack';

      const rows = await sql`
        INSERT INTO orders (
          id, order_ref, customer_name, customer_email, customer_phone,
          delivery_zone_id, delivery_zone_label, delivery_address,
          items, gift_wrap, gift_note, subtotal, shipping_fee, total,
          payment_method, payment_status, fulfillment_status
        ) VALUES (
          ${id}, ${orderRef}, ${customerName}, ${customerEmail}, ${customerPhone},
          ${String(b.deliveryZoneId || 'island')}, ${String(b.deliveryZoneLabel || 'Lagos Island')},
          ${String(b.deliveryAddress || '')}, ${JSON.stringify(items)}::jsonb,
          ${Boolean(b.giftWrap)}, ${String(b.giftNote || '')},
          ${Math.max(0, Math.round(Number(b.subtotal) || 0))},
          ${Math.max(0, Math.round(Number(b.shippingFee) || 0))},
          ${Math.max(0, Math.round(Number(b.total) || 0))},
          ${paymentMethod}, 'pending', 'pending'
        )
        RETURNING *
      `;

      return res.status(201).json({ order: mapOrder(rows[0] as Record<string, unknown>) });
    }

    if (req.method === 'PATCH') {
      if (!requireAdmin(req, res)) return;
      const id = String(req.body?.id || '').trim();
      if (!id) return res.status(400).json({ error: 'Order id is required.' });

      const paymentStatus = req.body?.paymentStatus ? String(req.body.paymentStatus) : null;
      const fulfillmentStatus = req.body?.fulfillmentStatus
        ? String(req.body.fulfillmentStatus)
        : null;

      if (paymentStatus && !PAYMENT_STATUSES.has(paymentStatus)) {
        return res.status(400).json({ error: 'Invalid payment status.' });
      }
      if (fulfillmentStatus && !FULFILLMENT_STATUSES.has(fulfillmentStatus)) {
        return res.status(400).json({ error: 'Invalid fulfillment status.' });
      }

      if (paymentStatus && fulfillmentStatus) {
        await sql`
          UPDATE orders
          SET payment_status = ${paymentStatus}, fulfillment_status = ${fulfillmentStatus}
          WHERE id = ${id}
        `;
      } else if (paymentStatus) {
        await sql`UPDATE orders SET payment_status = ${paymentStatus} WHERE id = ${id}`;
      } else if (fulfillmentStatus) {
        await sql`UPDATE orders SET fulfillment_status = ${fulfillmentStatus} WHERE id = ${id}`;
      }

      return res.status(200).json({ updated: true });
    }

    return res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    return res.status(500).json({
      error: err instanceof Error ? err.message : 'Order request failed.',
    });
  }
}
