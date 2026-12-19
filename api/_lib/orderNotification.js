// Server-only order notification service (Resend).
//
// Usage from any server-side order flow, AFTER the order has been saved:
//
//   import { sendOrderNotification } from './_lib/orderNotification.js';
//   const emailResult = await sendOrderNotification(order); // never throws
//
// The function never throws and has a bounded run time, so a mail problem can
// never roll back or fail order creation.

import { buildOrderEmail } from './orderEmailTemplate.js';

const RESEND_ENDPOINT = 'https://api.resend.com/emails';
const DEFAULT_RECIPIENT = 'order@mytelth.com';
const ATTEMPT_TIMEOUT_MS = 6000;
const MAX_ATTEMPTS = 3;
const RETRY_DELAYS_MS = [400, 1200];
const DEDUPE_TTL_MS = 24 * 60 * 60 * 1000; // mirrors Resend's 24h idempotency window
const MAX_ITEMS = 200;

// Per-instance duplicate guard. Resend's Idempotency-Key is the cross-instance guard.
const sent = new Map(); // orderId -> { at, emailId }
const inFlight = new Map(); // orderId -> Promise<result>

// ---------------------------------------------------------------- logging
function log(level, event, data) {
  const line = JSON.stringify({ level, event, service: 'order-notification', ts: new Date().toISOString(), ...data });
  if (level === 'error') console.error(line);
  else if (level === 'warn') console.warn(line);
  else console.log(line);
}

// ---------------------------------------------------------------- validation
const str = (v, max = 300) => (typeof v === 'string' ? v.trim().slice(0, max) : typeof v === 'number' ? String(v) : '');
const num = (v) => (typeof v === 'number' ? v : typeof v === 'string' && v.trim() !== '' ? Number(v) : NaN);
const round2 = (n) => Math.round(n * 100) / 100;

/**
 * Validates and normalises an order. Returns { ok: true, order } or { ok: false, errors }.
 */
export function validateOrder(input) {
  const errors = [];
  if (!input || typeof input !== 'object') return { ok: false, errors: ['Order payload must be an object.'] };

  const orderId = str(input.orderId, 100);
  if (!orderId) errors.push('orderId is required.');
  else if (!/^[A-Za-z0-9._:-]+$/.test(orderId)) errors.push('orderId may only contain letters, numbers, ".", "_", ":" and "-".');

  const currency = (str(input.currency, 3) || 'INR').toUpperCase();
  if (!/^[A-Z]{3}$/.test(currency)) errors.push('currency must be a 3-letter ISO code.');

  const createdAt = str(input.createdAt, 40);
  if (!createdAt || Number.isNaN(new Date(createdAt).getTime())) errors.push('createdAt must be an ISO date string.');

  const c = input.customer || {};
  const customer = { name: str(c.name, 120), email: str(c.email, 254), phone: str(c.phone, 40) };
  if (!customer.name) errors.push('customer.name is required.');
  if (!customer.email && !customer.phone) errors.push('customer.email or customer.phone is required.');
  if (customer.email && !/^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]+$/.test(customer.email)) errors.push('customer.email is not valid.');

  const rawItems = Array.isArray(input.items) ? input.items : [];
  if (!rawItems.length) errors.push('items must contain at least one product.');
  if (rawItems.length > MAX_ITEMS) errors.push(`items cannot exceed ${MAX_ITEMS} lines.`);
  const items = rawItems.slice(0, MAX_ITEMS).map((item, i) => {
    const quantity = num(item?.quantity);
    const unitPrice = num(item?.unitPrice);
    const name = str(item?.name, 200);
    if (!name) errors.push(`items[${i}].name is required.`);
    if (!Number.isInteger(quantity) || quantity < 1) errors.push(`items[${i}].quantity must be a positive whole number.`);
    if (!Number.isFinite(unitPrice) || unitPrice < 0) errors.push(`items[${i}].unitPrice must be a number ≥ 0.`);
    return { name, sku: str(item?.sku, 80), variant: str(item?.variant, 120), quantity, unitPrice, lineTotal: round2(quantity * unitPrice) };
  });

  const t = input.totals || {};
  const computedSubtotal = round2(items.reduce((sum, i) => sum + (Number.isFinite(i.lineTotal) ? i.lineTotal : 0), 0));
  const totals = {
    subtotal: Number.isFinite(num(t.subtotal)) ? num(t.subtotal) : computedSubtotal,
    shipping: Number.isFinite(num(t.shipping)) ? num(t.shipping) : 0,
    discount: Math.abs(Number.isFinite(num(t.discount)) ? num(t.discount) : 0),
    tax: Number.isFinite(num(t.tax)) ? num(t.tax) : 0,
    total: num(t.total),
  };
  if (!Number.isFinite(totals.total) || totals.total < 0) errors.push('totals.total must be a number ≥ 0.');

  const p = input.payment || {};
  const payment = { status: str(p.status, 40) || 'pending', method: str(p.method, 60) || 'Not specified', reference: str(p.reference, 120) };

  const a = input.shippingAddress || {};
  const shippingAddress = {
    name: str(a.name, 120), line1: str(a.line1, 200), line2: str(a.line2, 200), city: str(a.city, 100),
    state: str(a.state, 100), postalCode: str(a.postalCode, 20), country: str(a.country, 80),
  };
  if (!shippingAddress.line1 || !shippingAddress.city) errors.push('shippingAddress.line1 and shippingAddress.city are required.');

  if (errors.length) return { ok: false, errors };

  // Consistency checks: never block the email, but flag for the order team.
  const warnings = [];
  if (Math.abs(totals.subtotal - computedSubtotal) > 0.01) {
    warnings.push(`Subtotal sent by checkout (${totals.subtotal}) differs from the sum of line items (${computedSubtotal}).`);
  }
  const expectedTotal = round2(totals.subtotal + totals.shipping - totals.discount + totals.tax);
  if (Math.abs(totals.total - expectedTotal) > 0.01) {
    warnings.push(`Total (${totals.total}) differs from subtotal + shipping − discount + tax (${expectedTotal}).`);
  }

  return {
    ok: true,
    order: {
      orderId,
      orderNumber: str(input.orderNumber, 60) || orderId,
      createdAt,
      currency,
      customer,
      items,
      totals,
      payment,
      shippingAddress,
      discountCode: str(input.discountCode, 60),
      notes: str(input.notes, 1000),
      warnings,
    },
  };
}

// ---------------------------------------------------------------- config
export function readConfig(env = process.env) {
  const productionHost = env.VERCEL_PROJECT_PRODUCTION_URL || env.VERCEL_URL;
  const siteUrl = (env.PUBLIC_SITE_URL || (productionHost ? `https://${productionHost}` : '')).replace(/\/+$/, '');
  return {
    apiKey: env.RESEND_API_KEY || '',
    from: env.ORDER_EMAIL_FROM || '',
    to: (env.ORDER_EMAIL_TO || DEFAULT_RECIPIENT).split(',').map((s) => s.trim()).filter(Boolean),
    replyToCustomer: env.ORDER_EMAIL_REPLY_TO_CUSTOMER !== 'false',
    siteUrl,
    logoUrl: env.ORDER_EMAIL_LOGO_URL || (siteUrl ? `${siteUrl}/images/NAtlife.png` : ''),
  };
}

// ---------------------------------------------------------------- sending
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function pruneSent(now) {
  for (const [id, entry] of sent) if (now - entry.at > DEDUPE_TTL_MS) sent.delete(id);
}

async function postToResend({ payload, idempotencyKey, apiKey, fetchImpl, orderId }) {
  let lastError = 'unknown_error';
  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt += 1) {
    try {
      const response = await fetchImpl(RESEND_ENDPOINT, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
          'Idempotency-Key': idempotencyKey,
          'User-Agent': 'natlife-order-notification/1.0',
        },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(ATTEMPT_TIMEOUT_MS),
      });
      const body = await response.json().catch(() => ({}));

      if (response.ok) return { ok: true, emailId: body.id || null, attempt };

      lastError = `${response.status} ${body.name || ''} ${body.message || ''}`.trim();
      // 409 "invalid_idempotent_request" = same key, different body. Not retryable.
      const retryable = response.status === 429 || response.status >= 500 || body.name === 'concurrent_idempotent_requests';
      log(retryable ? 'warn' : 'error', 'order_email.attempt_failed', { orderId, attempt, status: response.status, error: lastError });
      if (!retryable) return { ok: false, error: lastError, attempt, permanent: true };
    } catch (err) {
      lastError = err?.name === 'TimeoutError' ? 'timeout' : (err?.message || String(err));
      log('warn', 'order_email.attempt_failed', { orderId, attempt, error: lastError });
    }
    if (attempt < MAX_ATTEMPTS) await sleep(RETRY_DELAYS_MS[attempt - 1] ?? 1500);
  }
  return { ok: false, error: lastError, attempt: MAX_ATTEMPTS };
}

/**
 * Sends the order notification email. Never throws.
 * @returns {Promise<{status:'sent'|'duplicate'|'skipped'|'failed'|'invalid', orderId?:string, emailId?:string, error?:string, errors?:string[]}>}
 */
export async function sendOrderNotification(rawOrder, { env = process.env, fetchImpl = globalThis.fetch } = {}) {
  try {
    const validation = validateOrder(rawOrder);
    if (!validation.ok) {
      log('warn', 'order_email.invalid_order', { orderId: str(rawOrder?.orderId, 100) || null, errors: validation.errors });
      return { status: 'invalid', errors: validation.errors };
    }
    const order = validation.order;
    const { orderId } = order;

    const now = Date.now();
    pruneSent(now);
    if (sent.has(orderId)) {
      log('info', 'order_email.duplicate_suppressed', { orderId, emailId: sent.get(orderId).emailId });
      return { status: 'duplicate', orderId, emailId: sent.get(orderId).emailId };
    }
    if (inFlight.has(orderId)) {
      log('info', 'order_email.duplicate_in_flight', { orderId });
      const result = await inFlight.get(orderId);
      return result.status === 'sent' ? { ...result, status: 'duplicate' } : result;
    }

    const config = readConfig(env);
    if (!config.apiKey || !config.from) {
      log('error', 'order_email.not_configured', { orderId, missing: [!config.apiKey && 'RESEND_API_KEY', !config.from && 'ORDER_EMAIL_FROM'].filter(Boolean) });
      return { status: 'skipped', orderId, error: 'Email service is not configured.' };
    }

    const job = (async () => {
      const { subject, html, text } = buildOrderEmail(order, { logoUrl: config.logoUrl, siteUrl: config.siteUrl });
      const payload = {
        from: config.from,
        to: config.to,
        subject,
        html,
        text,
        tags: [{ name: 'category', value: 'order_notification' }],
        ...(config.replyToCustomer && order.customer.email ? { reply_to: order.customer.email } : {}),
      };
      const result = await postToResend({ payload, idempotencyKey: `order-notification/${orderId}`, apiKey: config.apiKey, fetchImpl, orderId });
      if (result.ok) {
        sent.set(orderId, { at: Date.now(), emailId: result.emailId });
        log('info', 'order_email.sent', { orderId, emailId: result.emailId, attempts: result.attempt, to: config.to });
        return { status: 'sent', orderId, emailId: result.emailId };
      }
      log('error', 'order_email.failed', { orderId, attempts: result.attempt, error: result.error });
      return { status: 'failed', orderId, error: result.error };
    })();

    inFlight.set(orderId, job);
    try {
      return await job;
    } finally {
      inFlight.delete(orderId);
    }
  } catch (err) {
    log('error', 'order_email.unexpected_error', { orderId: str(rawOrder?.orderId, 100) || null, error: err?.message || String(err) });
    return { status: 'failed', error: 'Unexpected error while sending the notification.' };
  }
}

// Test helper: clears the per-instance duplicate cache.
export function __resetOrderNotificationState() {
  sent.clear();
  inFlight.clear();
}
