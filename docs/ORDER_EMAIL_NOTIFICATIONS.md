# Order email notifications

Every successfully placed order sends one notification email to **order@mytelth.com** (change it with `ORDER_EMAIL_TO`).

## Current status

This site does not take orders yet. The consumer marketplace is a concept catalogue ("Price on request", no checkout). The notification service is built and tested, and it is ready to be called by the checkout or order backend when that exists. Nothing on the public site triggers it today.

## Provider: Resend (free plan)

| Provider | Free allowance | API / SMTP | Domain verification | Notes |
|---|---|---|---|---|
| **Resend** (selected) | 3,000 emails/month, max 100/day | REST API + SMTP | Required to send to any address other than the account owner | Built-in `Idempotency-Key` (24h) for duplicate protection, simple JSON API, works from Vercel functions with plain `fetch` (no SDK needed) |
| Brevo | 300 emails/day | REST API + SMTP | Recommended (required for good deliverability) | Free plan adds "Sent with Brevo" branding to emails |
| Gmail / Workspace SMTP | ~500/day (personal) | SMTP only | n/a | Needs app password, poor fit for serverless, deliverability risk |

Limits were checked in December 2026. Recheck them on the [Resend pricing page](https://resend.com/pricing) before launch.

**Capacity:** one email per order means the free plan covers up to 100 orders/day and 3,000/month. If volume grows past that, Resend Pro or Brevo would be needed. Do not upgrade without a business decision.

## How it works

```
checkout / payment webhook (server)
  1. save the order in the database   <- source of truth
  2. await sendOrderNotification(order)   <- never throws; returns a status
        -> validate + normalise order
        -> per-instance duplicate guard (same orderId within 24h)
        -> POST https://api.resend.com/emails
             Idempotency-Key: order-notification/<orderId>   (cross-instance duplicate guard)
             up to 3 attempts on 429/5xx/timeouts, same key, so retries cannot double-send
        -> structured JSON log line (order_email.sent / .failed / .duplicate_suppressed ...)
```

- **Failures never affect orders.** The function never throws. Each attempt times out after 6s, with at most 3 attempts. The HTTP endpoint never returns 5xx for an email failure.
- **Duplicates.** The same `orderId` produces at most one email. This holds across retries, double-clicks, concurrent requests and multiple serverless instances (Resend idempotency window: 24h).
- **Security.** The API key lives only in server environment variables. Customer text is HTML-escaped. Subject lines are stripped of line breaks. The HTTP endpoint requires a bearer secret and fails closed if the secret is missing.
- **Logs.** Vercel → Project → Logs, filter `order_email`. Logs contain the order ID and status, not customer data.

### Files

| File | Purpose |
|---|---|
| `api/_lib/orderNotification.js` | `sendOrderNotification(order)`: validation, dedupe, Resend call, retries, logging |
| `api/_lib/orderEmailTemplate.js` | Branded responsive HTML + plain-text email |
| `api/order-notification.js` | `POST /api/order-notification`, a server-to-server endpoint (bearer secret) |
| `tests/order-notification.test.mjs` | 14 automated tests (`npm run test:email`) |
| `scripts/order-email.mjs` | `npm run email:preview` (HTML preview) / `npm run email:send-test` (real send) |

## Integrating with the checkout

**Option A: same Vercel project (preferred).** Inside the order-creation function, after the order is committed:

```js
import { sendOrderNotification } from './_lib/orderNotification.js';

const order = await saveOrder(payload);            // your DB write
const email = await sendOrderNotification(order);  // { status: 'sent' | 'duplicate' | 'skipped' | 'failed' | 'invalid' }
return res.status(201).json({ orderId: order.orderId });
```

Optionally store `email.status` / `email.emailId` on the order record for auditing.

**Option B: external backend or payment webhook.**

```bash
curl -X POST https://<your-domain>/api/order-notification \
  -H "Authorization: Bearer $ORDER_NOTIFICATION_SECRET" \
  -H "Content-Type: application/json" \
  -d '{"order": { ... }}'
```

Never call this endpoint from browser code. The secret would be exposed.

### Order payload

```jsonc
{
  "orderId": "ord_7f3a9c21",          // required, unique, [A-Za-z0-9._:-]
  "orderNumber": "NL-10234",          // optional display number
  "createdAt": "2026-12-19T09:42:00Z",// required ISO date
  "currency": "INR",                  // ISO code, default INR
  "customer": { "name": "…", "email": "…", "phone": "…" },  // name + (email or phone)
  "items": [{ "name": "Heritage red rice", "sku": "TRZ-RR-1KG", "variant": "1 kg", "quantity": 2, "unitPrice": 1180 }],
  "totals": { "subtotal": 4019, "shipping": 120, "discount": 200, "tax": 0, "total": 3939 },
  "discountCode": "WELCOME10",
  "shippingAddress": { "name": "…", "line1": "…", "line2": "…", "city": "…", "state": "…", "postalCode": "…", "country": "India" },
  "payment": { "status": "paid", "method": "UPI", "reference": "pay_…" },
  "notes": "optional customer note"
}
```

If the totals don't add up, the email is still sent, with a "Please review" banner.

## Environment variables

Set these in **Vercel → Project → Settings → Environment Variables** (Production and Preview). For local runs, copy `.env.example` to `.env.local`. Never use a `VITE_` prefix, because that would put the value in the browser bundle.

| Variable | Required | Example |
|---|---|---|
| `RESEND_API_KEY` | yes | `re_…` (create a *Sending access* key) |
| `ORDER_EMAIL_FROM` | yes | `Natlife Orders <orders@natlife.org>` (the domain must be verified in Resend) |
| `ORDER_EMAIL_TO` | no | `order@mytelth.com` (default; comma-separate for several) |
| `ORDER_NOTIFICATION_SECRET` | for the HTTP endpoint | 64-char random hex |
| `PUBLIC_SITE_URL` | recommended | `https://natlife.org` (used for the logo image in the email) |
| `ORDER_EMAIL_REPLY_TO_CUSTOMER` | no | `false` disables Reply-To = customer email |

## Domain verification (DNS)

Resend only delivers to arbitrary recipients (such as order@mytelth.com) from a **verified sending domain**. Without one, sends fail with a 403 "domain is not verified" error. That failure is logged, and the order is unaffected.

1. Create a free account at resend.com and go to **Domains → Add domain**. Use a subdomain such as `mail.natlife.org`, or `natlife.org` itself (whichever domain `ORDER_EMAIL_FROM` uses).
2. Add the records Resend shows at your DNS provider. The values are specific to your account, so copy them exactly:
   - **TXT** `resend._domainkey` (DKIM public key)
   - **MX** `send` → `feedback-smtp.<region>.amazonses.com`, priority 10 (bounce handling / SPF return path)
   - **TXT** `send` → `v=spf1 include:amazonses.com ~all` (SPF)
   - Recommended: **TXT** `_dmarc` → `v=DMARC1; p=none;` (start with `p=none`, tighten later)
3. Click **Verify**. DNS changes can take minutes to a few hours.
4. Create an API key, add the env vars above in Vercel, and redeploy.
5. Run `npm run email:send-test` locally (with `.env.local`) and confirm the email arrives at order@mytelth.com. Check spam the first time and allow-list the sender.

The recipient domain (mytelth.com) needs no changes, as long as its mailbox accepts external mail.

## Testing

```bash
npm run test:email        # 14 automated tests with a mocked Resend API
npm run email:preview     # writes order-email-preview.html for a visual check
npm run email:send-test   # real email via Resend (needs .env.local)
```
