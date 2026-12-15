import crypto from 'node:crypto';
import type { VercelRequest, VercelResponse } from '@vercel/node';
import { ensureSchema, getSql, isDatabaseConfigured } from './_lib/db.js';
import { requireAdmin } from './_lib/auth.js';

const PAYMENT_STATUSES = new Set(['pending', 'paid', 'refunded']);
const FULFILLMENT_STATUSES = new Set(['pending', 'confirmed', 'dispatched', 'delivered', 'cancelled']);

export interface NormalizedOrderItem {
  productId: string;
  name: string;
  variant: string;
  quantity: number;
  unitPrice: number;
  image: string;
}

export function mapOrder(r: Record<string, unknown>) {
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
    paystackReference: r.paystack_reference ? String(r.paystack_reference) : undefined,
    createdAt: String(r.created_at),
  };
}

export async function createVerifiedOrder(rawBody: Record<string, unknown>) {
  const sql = getSql();
  const customerName = String(rawBody.customerName || '').trim();
  const customerEmail = String(rawBody.customerEmail || '').trim().toLowerCase();
  const customerPhone = String(rawBody.customerPhone || '').trim();
  const deliveryZoneId = String(rawBody.deliveryZoneId || 'island').trim();
  const deliveryZoneLabel = String(rawBody.deliveryZoneLabel || 'Lagos Island').trim();
  const deliveryAddress = String(rawBody.deliveryAddress || '').trim();
  const giftWrap = Boolean(rawBody.giftWrap);
  const giftNote = giftWrap ? String(rawBody.giftNote || '').trim() : '';
  const paymentMethod = rawBody.paymentMethod === 'whatsapp' ? 'whatsapp' : 'paystack';
  const rawItems = Array.isArray(rawBody.items) ? rawBody.items : [];

  if (!customerName || !customerEmail || !customerPhone || rawItems.length === 0) {
    throw Object.assign(new Error('Missing required client details or bag items.'), { statusCode: 400 });
  }

  // Load authoritative product prices & stock from Postgres
  const productRows = await sql`
    SELECT id, name, price, image_url, in_stock, stock_count
    FROM products
  `;
  const productMap = new Map<string, Record<string, unknown>>();
  for (const row of productRows) {
    productMap.set(String(row.id), row as Record<string, unknown>);
  }

  const verifiedItems: NormalizedOrderItem[] = [];
  let computedSubtotal = 0;

  for (const entry of rawItems) {
    const item = entry as Record<string, unknown>;
    const productId = String(item.productId || '').trim();
    const quantity = Math.max(1, Math.min(99, Math.round(Number(item.quantity) || 1)));
    const dbProduct = productMap.get(productId);

    if (dbProduct) {
      if (dbProduct.in_stock === false) {
        throw Object.assign(
          new Error(`"${String(dbProduct.name)}" is currently sold out.`),
          { statusCode: 409 }
        );
      }
      if (
        dbProduct.stock_count !== null &&
        dbProduct.stock_count !== undefined &&
        Number(dbProduct.stock_count) < quantity
      ) {
        throw Object.assign(
          new Error(
            `Only ${Number(dbProduct.stock_count)} left of "${String(dbProduct.name)}".`
          ),
          { statusCode: 409 }
        );
      }

      const unitPrice = Number(dbProduct.price);
      computedSubtotal += unitPrice * quantity;
      verifiedItems.push({
        productId,
        name: String(dbProduct.name),
        variant: String(item.variant || 'Standard'),
        quantity,
        unitPrice,
        image: String(dbProduct.image_url || item.image || ''),
      });
    } else {
      const unitPrice = Math.max(0, Math.round(Number(item.unitPrice) || 0));
      computedSubtotal += unitPrice * quantity;
      verifiedItems.push({
        productId,
        name: String(item.name || 'NEVORA Item'),
        variant: String(item.variant || 'Standard'),
        quantity,
        unitPrice,
        image: String(item.image || ''),
      });
    }
  }

  // Compute authoritative shipping fee from store_settings
  const settingsRows = await sql`SELECT * FROM store_settings WHERE id = 'default' LIMIT 1`;
  const settings = (settingsRows[0] || {}) as Record<string, unknown>;
  const freeThreshold = Number(settings.free_delivery_threshold ?? 100000);
  const feeMap: Record<string, number> = {
    island: Number(settings.island_fee ?? 4500),
    'lekki-ext': Number(settings.lekki_fee ?? 5500),
    mainland: Number(settings.mainland_fee ?? 6000),
    nationwide: Number(settings.nationwide_fee ?? 9500),
    pickup: 0,
  };

  let shippingFee = feeMap[deliveryZoneId] ?? 4500;
  if (deliveryZoneId === 'island' && computedSubtotal >= freeThreshold) {
    shippingFee = 0;
  }
  const total = computedSubtotal + shippingFee;

  const id = crypto.randomUUID();
  const orderRef =
    String(rawBody.orderRef || '').trim() || `NEV-${Math.floor(100000 + Math.random() * 900000)}`;

  const rows = await sql`
    INSERT INTO orders (
      id, order_ref, customer_name, customer_email, customer_phone,
      delivery_zone_id, delivery_zone_label, delivery_address,
      items, gift_wrap, gift_note, subtotal, shipping_fee, total,
      payment_method, payment_status, fulfillment_status, paystack_reference
    ) VALUES (
      ${id}, ${orderRef}, ${customerName}, ${customerEmail}, ${customerPhone},
      ${deliveryZoneId}, ${deliveryZoneLabel}, ${deliveryAddress},
      ${JSON.stringify(verifiedItems)}::jsonb, ${giftWrap}, ${giftNote},
      ${computedSubtotal}, ${shippingFee}, ${total},
      ${paymentMethod}, 'pending', 'pending', ${orderRef}
    )
    RETURNING *
  `;

  // Update live sold_count and stock_count on purchased products
  for (const item of verifiedItems) {
    if (!productMap.has(item.productId)) continue;
    await sql`
      UPDATE products
      SET
        sold_count = COALESCE(sold_count, 0) + ${item.quantity},
        stock_count = CASE
          WHEN stock_count IS NULL THEN NULL
          ELSE GREATEST(0, stock_count - ${item.quantity})
        END,
        in_stock = CASE
          WHEN stock_count IS NOT NULL AND stock_count - ${item.quantity} <= 0 THEN FALSE
          ELSE in_stock
        END,
        updated_at = NOW()
      WHERE id = ${item.productId}
    `;
  }

  return mapOrder(rows[0] as Record<string, unknown>);
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (!isDatabaseConfigured()) {
    return res.status(503).json({ error: 'DATABASE_URL is not configured.' });
  }

  try {
    await ensureSchema();
    const sql = getSql();

    if (req.method === 'GET') {
      const ref = String(req.query.ref || '').trim().toUpperCase();
      const email = String(req.query.email || '').trim().toLowerCase();

      // Public customer order tracking lookup (requires both order ref and email)
      if (ref) {
        if (!email) {
          return res.status(400).json({ error: 'Enter the email address used for this order.' });
        }
        const found = await sql`
          SELECT * FROM orders
          WHERE upper(order_ref) = ${ref} AND lower(customer_email) = ${email}
          LIMIT 1
        `;
        if (!found || found.length === 0) {
          return res.status(404).json({
            error: 'No order found matching that reference number and email address.',
          });
        }
        return res.status(200).json({ order: mapOrder(found[0] as Record<string, unknown>) });
      }

      if (!requireAdmin(req, res)) return;
      const rows = await sql`SELECT * FROM orders ORDER BY created_at DESC`;
      return res.status(200).json({ orders: rows.map((r) => mapOrder(r as Record<string, unknown>)) });
    }

    if (req.method === 'POST') {
      const order = await createVerifiedOrder((req.body || {}) as Record<string, unknown>);
      return res.status(201).json({ order });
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
    const status =
      typeof (err as { statusCode?: number }).statusCode === 'number'
        ? (err as { statusCode: number }).statusCode
        : 500;
    return res.status(status).json({
      error: err instanceof Error ? err.message : 'Order request failed.',
    });
  }
}
