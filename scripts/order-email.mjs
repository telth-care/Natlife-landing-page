// Preview or test-send the order notification email.
//
//   npm run email:preview                 -> writes order-email-preview.html (open it in a browser)
//   npm run email:send-test               -> sends a real TEST email via Resend
//
// --send reads RESEND_API_KEY, ORDER_EMAIL_FROM, ORDER_EMAIL_TO, PUBLIC_SITE_URL from the
// environment (e.g. `node --env-file=.env.local scripts/order-email.mjs --send`).
import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { buildOrderEmail } from '../api/_lib/orderEmailTemplate.js';
import { readConfig, sendOrderNotification, validateOrder } from '../api/_lib/orderNotification.js';
import { sampleOrder } from './sample-order.mjs';

const send = process.argv.includes('--send');
const outArg = process.argv.find((a) => a.startsWith('--out='));

if (send) {
  const order = sampleOrder({ orderId: `test_${Date.now()}`, orderNumber: `TEST-${Date.now().toString().slice(-6)}`, createdAt: new Date().toISOString() });
  const result = await sendOrderNotification(order);
  console.log(result);
  process.exit(result.status === 'sent' ? 0 : 1);
} else {
  const config = readConfig({ ...process.env, PUBLIC_SITE_URL: process.env.PUBLIC_SITE_URL || 'http://localhost:5173' });
  const { order } = validateOrder(sampleOrder());
  const { subject, html } = buildOrderEmail(order, config);
  const out = resolve(outArg ? outArg.slice(6) : 'order-email-preview.html');
  writeFileSync(out, html);
  console.log(`Subject: ${subject}\nPreview written to ${out}`);
}
