// Run with: npm run test:email   (Node 18+; no extra dependencies)
import test, { beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { sendOrderNotification, validateOrder, __resetOrderNotificationState } from '../api/_lib/orderNotification.js';
import { sampleOrder } from '../scripts/sample-order.mjs';

const ENV = {
  RESEND_API_KEY: 're_test_123',
  ORDER_EMAIL_FROM: 'Natlife Orders <orders@natlife.org>',
  PUBLIC_SITE_URL: 'https://natlife.example',
};

function mockFetch(responses) {
  const calls = [];
  const queue = [...responses];
  const fn = async (url, init) => {
    calls.push({ url, init, body: JSON.parse(init.body) });
    const next = queue.length > 1 ? queue.shift() : queue[0];
    if (next instanceof Error) throw next;
    return { ok: next.status < 300, status: next.status, json: async () => next.body ?? {} };
  };
  fn.calls = calls;
  return fn;
}
const ok = { status: 200, body: { id: 'email_abc123' } };

beforeEach(() => __resetOrderNotificationState());

test('sends one email to order@mytelth.com with every order detail', async () => {
  const fetchImpl = mockFetch([ok]);
  const order = sampleOrder();
  const result = await sendOrderNotification(order, { env: ENV, fetchImpl });

  assert.equal(result.status, 'sent');
  assert.equal(result.emailId, 'email_abc123');
  assert.equal(fetchImpl.calls.length, 1);

  const { url, init, body } = fetchImpl.calls[0];
  assert.equal(url, 'https://api.resend.com/emails');
  assert.equal(init.headers.Authorization, 'Bearer re_test_123');
  assert.equal(init.headers['Idempotency-Key'], `order-notification/${order.orderId}`);
  assert.deepEqual(body.to, ['order@mytelth.com']);
  assert.equal(body.from, ENV.ORDER_EMAIL_FROM);
  assert.equal(body.reply_to, order.customer.email);
  assert.match(body.subject, /New order #NL-10234/);

  const html = body.html;
  for (const expected of [
    'NL-10234', 'ord_7f3a9c21', 'Ananya Raman', 'ananya.raman@example.com', '+91 98400 12345',
    'Heritage red rice', 'Forest honey selection', 'Seven-grain breakfast', 'SKU TRZ-RR-1KG',
    '₹1,180.00', '₹2,360.00', '₹4,019.00', '₹120.00', '₹200.00', '₹3,939.00', 'WELCOME10',
    '14 Lake View Road', 'Chennai', '600017', 'India', 'paid', 'UPI', 'pay_Q2x81LmA',
    '19 Dec 2026', 'https://natlife.example/images/NAtlife.png', 'Please leave with the security desk.',
  ]) assert.ok(html.includes(expected), `email HTML should include "${expected}"`);

  assert.match(body.text, /TOTAL: ₹3,939\.00/);
  assert.match(body.text, /Heritage red rice \(1 kg pack\) × 2 @ ₹1,180\.00 = ₹2,360\.00/);
});

test('duplicate notifications for the same order are suppressed', async () => {
  const fetchImpl = mockFetch([ok]);
  const first = await sendOrderNotification(sampleOrder(), { env: ENV, fetchImpl });
  const second = await sendOrderNotification(sampleOrder(), { env: ENV, fetchImpl });
  assert.equal(first.status, 'sent');
  assert.equal(second.status, 'duplicate');
  assert.equal(fetchImpl.calls.length, 1);
});

test('concurrent submissions of the same order send exactly one email', async () => {
  const fetchImpl = mockFetch([ok]);
  const results = await Promise.all([1, 2, 3].map(() => sendOrderNotification(sampleOrder(), { env: ENV, fetchImpl })));
  assert.equal(fetchImpl.calls.length, 1);
  assert.deepEqual(results.map((r) => r.status).sort(), ['duplicate', 'duplicate', 'sent']);
});

test('every attempt uses the same idempotency key, so retries cannot double-send', async () => {
  const fetchImpl = mockFetch([{ status: 503, body: { message: 'unavailable' } }, ok]);
  const result = await sendOrderNotification(sampleOrder(), { env: ENV, fetchImpl });
  assert.equal(result.status, 'sent');
  assert.equal(fetchImpl.calls.length, 2);
  assert.equal(new Set(fetchImpl.calls.map((c) => c.init.headers['Idempotency-Key'])).size, 1);
  assert.equal(fetchImpl.calls[0].init.body, fetchImpl.calls[1].init.body, 'payload must be identical for idempotency');
});

test('provider outage: retries 3 times, returns "failed", never throws', async () => {
  const fetchImpl = mockFetch([{ status: 500, body: { message: 'boom' } }]);
  const result = await sendOrderNotification(sampleOrder(), { env: ENV, fetchImpl });
  assert.equal(result.status, 'failed');
  assert.equal(fetchImpl.calls.length, 3);
  // A failed send is not cached, so a later retry is allowed.
  const retry = await sendOrderNotification(sampleOrder(), { env: ENV, fetchImpl: mockFetch([ok]) });
  assert.equal(retry.status, 'sent');
});

test('network errors / timeouts are handled gracefully', async () => {
  const fetchImpl = mockFetch([new TypeError('fetch failed')]);
  const result = await sendOrderNotification(sampleOrder(), { env: ENV, fetchImpl });
  assert.equal(result.status, 'failed');
  assert.equal(result.error, 'fetch failed');
});

test('permanent errors (e.g. unverified sender domain) are not retried', async () => {
  const fetchImpl = mockFetch([{ status: 403, body: { name: 'validation_error', message: 'The natlife.org domain is not verified.' } }]);
  const result = await sendOrderNotification(sampleOrder(), { env: ENV, fetchImpl });
  assert.equal(result.status, 'failed');
  assert.equal(fetchImpl.calls.length, 1);
  assert.match(result.error, /not verified/);
});

test('missing configuration skips sending without throwing', async () => {
  const fetchImpl = mockFetch([ok]);
  const result = await sendOrderNotification(sampleOrder(), { env: {}, fetchImpl });
  assert.equal(result.status, 'skipped');
  assert.equal(fetchImpl.calls.length, 0);
});

test('invalid orders are rejected with clear errors', async () => {
  const fetchImpl = mockFetch([ok]);
  const result = await sendOrderNotification({ orderId: 'x y', items: [] }, { env: ENV, fetchImpl });
  assert.equal(result.status, 'invalid');
  assert.ok(result.errors.length >= 4);
  assert.equal(fetchImpl.calls.length, 0);
});

test('customer-supplied text is HTML-escaped and subjects cannot inject headers', async () => {
  const fetchImpl = mockFetch([ok]);
  const order = sampleOrder({ customer: { name: '<script>alert(1)</script>\r\nBcc: x@evil.test', email: 'a@b.co' }, notes: '<img src=x onerror=alert(1)>' });
  await sendOrderNotification(order, { env: ENV, fetchImpl });
  const { html, subject } = fetchImpl.calls[0].body;
  assert.ok(!html.includes('<script>alert(1)</script>'));
  assert.ok(!html.includes('<img src=x'));
  assert.ok(html.includes('&lt;script&gt;'));
  assert.ok(!/[\r\n]/.test(subject));
});

test('totals mismatch is flagged for review but still sent', async () => {
  const fetchImpl = mockFetch([ok]);
  const order = sampleOrder({ totals: { subtotal: 4019, shipping: 120, discount: 200, total: 9999 } });
  const result = await sendOrderNotification(order, { env: ENV, fetchImpl });
  assert.equal(result.status, 'sent');
  assert.match(fetchImpl.calls[0].body.html, /Please review/);
});

test('order creation succeeds even when the email fails', async () => {
  const db = [];
  async function placeOrder(order) {
    db.push(order); // 1. persist the order (source of truth)
    const email = await sendOrderNotification(order, { env: ENV, fetchImpl: mockFetch([new Error('SMTP down')]) });
    return { ok: true, orderId: order.orderId, email: email.status };
  }
  const result = await placeOrder(sampleOrder());
  assert.equal(result.ok, true);
  assert.equal(result.email, 'failed');
  assert.equal(db.length, 1);
});

test('validateOrder computes line totals and defaults', () => {
  const { ok: valid, order } = validateOrder(sampleOrder());
  assert.ok(valid);
  assert.equal(order.items[0].lineTotal, 2360);
  assert.equal(order.warnings.length, 0);
});

// ---------------------------------------------------------------- HTTP endpoint
function mockRes() {
  const res = { statusCode: 0, headers: {}, payload: undefined };
  res.setHeader = (k, v) => { res.headers[k] = v; };
  res.status = (code) => { res.statusCode = code; return res; };
  res.json = (data) => { res.payload = data; return res; };
  return res;
}

test('endpoint: method, auth and configuration guards', async () => {
  const { default: handler } = await import('../api/order-notification.js');
  const saved = { ...process.env };
  const realFetch = globalThis.fetch;
  try {
    delete process.env.ORDER_NOTIFICATION_SECRET;
    let res = mockRes();
    await handler({ method: 'POST', headers: {}, body: {} }, res);
    assert.equal(res.statusCode, 503, 'fails closed without a secret');

    Object.assign(process.env, ENV, { ORDER_NOTIFICATION_SECRET: 'top-secret-value' });
    res = mockRes();
    await handler({ method: 'GET', headers: {} }, res);
    assert.equal(res.statusCode, 405);

    res = mockRes();
    await handler({ method: 'POST', headers: { authorization: 'Bearer wrong' }, body: { order: sampleOrder() } }, res);
    assert.equal(res.statusCode, 401);

    globalThis.fetch = mockFetch([ok]);
    res = mockRes();
    await handler({ method: 'POST', headers: { authorization: 'Bearer top-secret-value' }, body: { order: sampleOrder() } }, res);
    assert.equal(res.statusCode, 200);
    assert.equal(res.payload.status, 'sent');

    globalThis.fetch = mockFetch([{ status: 500, body: {} }]);
    res = mockRes();
    await handler({ method: 'POST', headers: { authorization: 'Bearer top-secret-value' }, body: { order: sampleOrder({ orderId: 'ord_failing' }) } }, res);
    assert.equal(res.statusCode, 200, 'email failure never surfaces as a 5xx');
    assert.equal(res.payload.status, 'failed');
  } finally {
    globalThis.fetch = realFetch;
    process.env = saved;
  }
});
