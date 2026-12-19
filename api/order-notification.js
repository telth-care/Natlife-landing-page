// POST /api/order-notification
//
// Server-to-server endpoint that sends the "new order" email to the order team.
// Call it from your order backend or payment webhook AFTER the order is saved.
// It must NOT be called from browser code: it requires a secret bearer token.
//
//   Authorization: Bearer <ORDER_NOTIFICATION_SECRET>
//   Content-Type: application/json
//   { "order": { ...see docs/ORDER_EMAIL_NOTIFICATIONS.md } }
//
// Email failures never return a 5xx, so callers can treat this as
// fire-and-forget and order creation is never affected.

import { timingSafeEqual } from 'node:crypto';
import { sendOrderNotification } from './_lib/orderNotification.js';

function isAuthorized(header, secret) {
  if (!secret || typeof header !== 'string' || !header.startsWith('Bearer ')) return false;
  const given = Buffer.from(header.slice(7).trim());
  const expected = Buffer.from(secret);
  return given.length === expected.length && timingSafeEqual(given, expected);
}

async function readJson(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  if (typeof req.body === 'string') return JSON.parse(req.body);
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  const raw = Buffer.concat(chunks).toString('utf8');
  return raw ? JSON.parse(raw) : {};
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed.' });
  }

  const secret = process.env.ORDER_NOTIFICATION_SECRET;
  if (!secret) {
    console.error(JSON.stringify({ level: 'error', event: 'order_email.endpoint_not_configured', service: 'order-notification' }));
    return res.status(503).json({ error: 'Order notifications are not configured.' });
  }
  if (!isAuthorized(req.headers.authorization, secret)) {
    return res.status(401).json({ error: 'Unauthorized.' });
  }

  let body;
  try {
    body = await readJson(req);
  } catch {
    return res.status(400).json({ error: 'Request body must be valid JSON.' });
  }

  const result = await sendOrderNotification(body?.order ?? body);
  if (result.status === 'invalid') return res.status(400).json(result);
  // sent | duplicate | skipped | failed: always 200 so the order flow is never blocked.
  return res.status(200).json(result);
}
