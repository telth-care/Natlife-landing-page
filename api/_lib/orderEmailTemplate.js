// Server-only: builds the order notification email (HTML + plain text).
// Files in api/_lib are not exposed as routes by Vercel.

const BRAND = {
  green: '#173e32',
  deep: '#102f27',
  cream: '#f7f5eb',
  pale: '#e7e9d9',
  line: '#dfded2',
  gold: '#a9844a',
  text: '#26312c',
  muted: '#6b726a',
};

const CURRENCY_LOCALE = { INR: 'en-IN', USD: 'en-US', CAD: 'en-CA', GBP: 'en-GB', EUR: 'en-IE', AED: 'en-AE', AUD: 'en-AU' };

export function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function formatMoney(amount, currency = 'INR') {
  const value = Number(amount) || 0;
  try {
    return new Intl.NumberFormat(CURRENCY_LOCALE[currency] || 'en-US', { style: 'currency', currency }).format(value);
  } catch {
    return `${currency} ${value.toFixed(2)}`;
  }
}

function formatDate(iso) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return String(iso || '—');
  return new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Kolkata' }).format(date) + ' IST';
}

function addressLines(address = {}) {
  return [
    address.name,
    address.line1,
    address.line2,
    [address.city, address.state, address.postalCode].filter(Boolean).join(', '),
    address.country,
  ].filter(Boolean);
}

function statusColors(status = '') {
  const s = status.toLowerCase();
  if (['paid', 'captured', 'succeeded', 'completed'].includes(s)) return ['#e3efe3', '#1f6b3a'];
  if (['failed', 'refunded', 'cancelled', 'canceled'].includes(s)) return ['#f8e3df', '#9a2f1f'];
  return ['#f6edd9', '#8a6420']; // pending / cod / unknown
}

/**
 * @param {object} order normalised order (see validateOrder)
 * @param {{ logoUrl?: string, siteUrl?: string }} opts
 */
export function buildOrderEmail(order, { logoUrl, siteUrl } = {}) {
  const c = order.currency;
  const money = (v) => formatMoney(v, c);
  const orderRef = order.orderNumber || order.orderId;
  const [badgeBg, badgeFg] = statusColors(order.payment.status);
  const t = order.totals;

  const subject = `New order #${orderRef} · ${order.customer.name} · ${money(t.total)}`.replace(/[\r\n]+/g, ' ').slice(0, 200);

  const itemRows = order.items.map((item) => `
          <tr>
            <td class="item-name" style="padding:12px 0;border-bottom:1px solid ${BRAND.line};font-size:14px;color:${BRAND.text};">
              <strong style="font-weight:600;">${escapeHtml(item.name)}</strong>${item.variant ? `<br><span style="font-size:12px;color:${BRAND.muted};">${escapeHtml(item.variant)}</span>` : ''}${item.sku ? `<br><span style="font-size:11px;color:${BRAND.muted};">SKU ${escapeHtml(item.sku)}</span>` : ''}
            </td>
            <td align="center" style="padding:12px 8px;border-bottom:1px solid ${BRAND.line};font-size:14px;color:${BRAND.text};white-space:nowrap;">${item.quantity}</td>
            <td align="right" class="hide-sm" style="padding:12px 8px;border-bottom:1px solid ${BRAND.line};font-size:14px;color:${BRAND.muted};white-space:nowrap;">${money(item.unitPrice)}</td>
            <td align="right" style="padding:12px 0;border-bottom:1px solid ${BRAND.line};font-size:14px;color:${BRAND.text};font-weight:600;white-space:nowrap;">${money(item.lineTotal)}</td>
          </tr>`).join('');

  const totalRow = (label, value, opts = {}) => `
          <tr>
            <td style="padding:5px 0;font-size:${opts.big ? 16 : 14}px;color:${opts.big ? BRAND.green : BRAND.muted};font-weight:${opts.big ? 700 : 400};">${label}</td>
            <td align="right" style="padding:5px 0;font-size:${opts.big ? 18 : 14}px;color:${opts.big ? BRAND.green : BRAND.text};font-weight:${opts.big ? 700 : 500};white-space:nowrap;">${value}</td>
          </tr>`;

  const totalsRows = [
    totalRow('Subtotal', money(t.subtotal)),
    totalRow('Shipping', t.shipping ? money(t.shipping) : 'Free'),
    t.discount ? totalRow(`Discount${order.discountCode ? ` (${escapeHtml(order.discountCode)})` : ''}`, `−${money(t.discount)}`) : '',
    t.tax ? totalRow('Tax', money(t.tax)) : '',
    `<tr><td colspan="2" style="padding:6px 0 0;border-top:1px solid ${BRAND.line};font-size:0;line-height:0;">&nbsp;</td></tr>`,
    totalRow('Total', money(t.total), { big: true }),
  ].join('');

  const warnings = order.warnings.length ? `
      <tr><td style="padding:0 32px 8px;" class="px">
        <div style="padding:12px 14px;border-radius:8px;background:#fdf3e1;border:1px solid #efd9a8;font-size:13px;color:#7a5512;">
          <strong>Please review:</strong> ${order.warnings.map(escapeHtml).join(' ')}
        </div>
      </td></tr>` : '';

  const customer = order.customer;
  const contactHtml = [
    `<strong style="font-weight:600;color:${BRAND.text};">${escapeHtml(customer.name)}</strong>`,
    customer.email ? `<a href="mailto:${escapeHtml(customer.email)}" style="color:${BRAND.green};text-decoration:underline;">${escapeHtml(customer.email)}</a>` : '',
    customer.phone ? `<a href="tel:${escapeHtml(customer.phone.replace(/[^\d+]/g, ''))}" style="color:${BRAND.green};text-decoration:none;">${escapeHtml(customer.phone)}</a>` : '',
  ].filter(Boolean).join('<br>');
  const addressHtml = addressLines(order.shippingAddress).map(escapeHtml).join('<br>') || '—';

  const logoBlock = logoUrl
    ? `<img src="${escapeHtml(logoUrl)}" width="56" height="63" alt="Natlife" style="display:block;border:0;outline:none;width:56px;height:auto;">`
    : `<span style="font:700 24px/1 Georgia,serif;color:${BRAND.gold};letter-spacing:2px;">NATLIFE</span>`;

  const html = `<!DOCTYPE html>
<html lang="en" xmlns="http://www.w3.org/1999/xhtml">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="x-apple-disable-message-reformatting">
<meta name="color-scheme" content="light only">
<title>${escapeHtml(subject)}</title>
<style>
  body{margin:0;padding:0;background:${BRAND.cream};}
  table{border-collapse:collapse;}
  @media (max-width:620px){
    .container{width:100%!important;border-radius:0!important;}
    .px{padding-left:20px!important;padding-right:20px!important;}
    .col{display:block!important;width:100%!important;padding:0 0 18px!important;}
    .hide-sm{display:none!important;}
    .hero-title{font-size:24px!important;}
  }
</style>
</head>
<body style="margin:0;padding:0;background:${BRAND.cream};font-family:'DM Sans',Arial,Helvetica,sans-serif;color:${BRAND.text};">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;">New order #${escapeHtml(orderRef)} from ${escapeHtml(customer.name)} · ${money(t.total)} · ${escapeHtml(order.payment.status)}</div>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${BRAND.cream};">
    <tr><td align="center" style="padding:28px 12px;">
      <table role="presentation" class="container" width="600" cellpadding="0" cellspacing="0" style="width:600px;max-width:600px;background:#ffffff;border-radius:16px;overflow:hidden;border:1px solid ${BRAND.line};">

        <tr><td style="background:${BRAND.green};padding:26px 32px;" class="px">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>
            <td style="vertical-align:middle;">
              <table role="presentation" cellpadding="0" cellspacing="0"><tr>
                <td style="background:${BRAND.cream};border-radius:12px;padding:8px 10px;">${logoBlock}</td>
              </tr></table>
            </td>
            <td align="right" style="vertical-align:middle;font-size:11px;letter-spacing:2px;text-transform:uppercase;color:#d7c79f;">Order notification</td>
          </tr></table>
        </td></tr>

        <tr><td style="padding:30px 32px 10px;" class="px">
          <p style="margin:0 0 6px;font-size:11px;letter-spacing:2px;text-transform:uppercase;color:${BRAND.gold};font-weight:700;">New order received</p>
          <h1 class="hero-title" style="margin:0 0 8px;font:600 28px/1.2 'Playfair Display',Georgia,serif;color:${BRAND.green};">Order #${escapeHtml(orderRef)}</h1>
          <p style="margin:0;font-size:14px;color:${BRAND.muted};">Placed ${escapeHtml(formatDate(order.createdAt))}${order.orderNumber && order.orderNumber !== order.orderId ? ` · ID ${escapeHtml(order.orderId)}` : ''}</p>
        </td></tr>

        <tr><td style="padding:14px 32px 18px;" class="px">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${BRAND.cream};border-radius:12px;">
            <tr>
              <td style="padding:16px 18px;">
                <span style="display:block;font-size:11px;letter-spacing:1px;text-transform:uppercase;color:${BRAND.muted};">Order total</span>
                <span style="display:block;margin-top:2px;font-size:22px;font-weight:700;color:${BRAND.green};">${money(t.total)}</span>
              </td>
              <td align="right" style="padding:16px 18px;">
                <span style="display:inline-block;padding:6px 12px;border-radius:999px;background:${badgeBg};color:${badgeFg};font-size:12px;font-weight:700;text-transform:capitalize;">${escapeHtml(order.payment.status)}</span>
                <span style="display:block;margin-top:6px;font-size:12px;color:${BRAND.muted};">${escapeHtml(order.payment.method)}${order.payment.reference ? ` · ${escapeHtml(order.payment.reference)}` : ''}</span>
              </td>
            </tr>
          </table>
        </td></tr>
${warnings}
        <tr><td style="padding:8px 32px 6px;" class="px">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>
            <td class="col" width="50%" style="vertical-align:top;padding-right:12px;">
              <p style="margin:0 0 8px;font-size:11px;letter-spacing:1.5px;text-transform:uppercase;color:${BRAND.gold};font-weight:700;">Customer</p>
              <p style="margin:0;font-size:14px;line-height:1.6;color:${BRAND.muted};">${contactHtml}</p>
            </td>
            <td class="col" width="50%" style="vertical-align:top;padding-left:12px;">
              <p style="margin:0 0 8px;font-size:11px;letter-spacing:1.5px;text-transform:uppercase;color:${BRAND.gold};font-weight:700;">Shipping address</p>
              <p style="margin:0;font-size:14px;line-height:1.6;color:${BRAND.muted};">${addressHtml}</p>
            </td>
          </tr></table>
        </td></tr>

        <tr><td style="padding:18px 32px 0;" class="px">
          <p style="margin:0 0 4px;font-size:11px;letter-spacing:1.5px;text-transform:uppercase;color:${BRAND.gold};font-weight:700;">Items (${order.items.reduce((n, i) => n + i.quantity, 0)})</p>
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
            <tr>
              <th align="left" style="padding:8px 0;border-bottom:2px solid ${BRAND.green};font-size:11px;color:${BRAND.muted};font-weight:600;text-transform:uppercase;letter-spacing:1px;">Product</th>
              <th align="center" style="padding:8px;border-bottom:2px solid ${BRAND.green};font-size:11px;color:${BRAND.muted};font-weight:600;text-transform:uppercase;letter-spacing:1px;">Qty</th>
              <th align="right" class="hide-sm" style="padding:8px;border-bottom:2px solid ${BRAND.green};font-size:11px;color:${BRAND.muted};font-weight:600;text-transform:uppercase;letter-spacing:1px;">Price</th>
              <th align="right" style="padding:8px 0;border-bottom:2px solid ${BRAND.green};font-size:11px;color:${BRAND.muted};font-weight:600;text-transform:uppercase;letter-spacing:1px;">Amount</th>
            </tr>${itemRows}
          </table>
        </td></tr>

        <tr><td style="padding:14px 32px 26px;" class="px">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>
            <td class="hide-sm" width="45%">&nbsp;</td>
            <td><table role="presentation" width="100%" cellpadding="0" cellspacing="0">${totalsRows}
            </table></td>
          </tr></table>
        </td></tr>
${order.notes ? `
        <tr><td style="padding:0 32px 26px;" class="px">
          <p style="margin:0 0 6px;font-size:11px;letter-spacing:1.5px;text-transform:uppercase;color:${BRAND.gold};font-weight:700;">Customer note</p>
          <p style="margin:0;padding:12px 14px;border-left:3px solid ${BRAND.gold};background:${BRAND.cream};font-size:14px;color:${BRAND.text};white-space:pre-line;">${escapeHtml(order.notes)}</p>
        </td></tr>` : ''}
        <tr><td style="background:${BRAND.pale};padding:18px 32px;font-size:12px;line-height:1.6;color:${BRAND.muted};" class="px">
          This is an automated notification for the Natlife order team. Reply to this email to contact the customer directly${customer.email ? '' : ' (no customer email was provided)'}.
          ${siteUrl ? `<br><a href="${escapeHtml(siteUrl)}" style="color:${BRAND.green};">${escapeHtml(siteUrl.replace(/^https?:\/\//, ''))}</a>` : ''}
        </td></tr>

      </table>
    </td></tr>
  </table>
</body>
</html>`;

  const text = [
    `NEW ORDER #${orderRef}`,
    `Placed: ${formatDate(order.createdAt)}`,
    order.orderNumber && order.orderNumber !== order.orderId ? `Order ID: ${order.orderId}` : null,
    '',
    `Payment: ${order.payment.status} · ${order.payment.method}${order.payment.reference ? ` · ${order.payment.reference}` : ''}`,
    ...(order.warnings.length ? ['', `REVIEW: ${order.warnings.join(' ')}`] : []),
    '',
    'CUSTOMER',
    customer.name,
    customer.email,
    customer.phone,
    '',
    'SHIPPING ADDRESS',
    ...addressLines(order.shippingAddress),
    '',
    'ITEMS',
    ...order.items.map((i) => `- ${i.name}${i.variant ? ` (${i.variant})` : ''} × ${i.quantity} @ ${money(i.unitPrice)} = ${money(i.lineTotal)}`),
    '',
    `Subtotal: ${money(t.subtotal)}`,
    `Shipping: ${t.shipping ? money(t.shipping) : 'Free'}`,
    t.discount ? `Discount: -${money(t.discount)}` : null,
    t.tax ? `Tax: ${money(t.tax)}` : null,
    `TOTAL: ${money(t.total)}`,
    ...(order.notes ? ['', 'CUSTOMER NOTE', order.notes] : []),
  ].filter((line) => line !== null && line !== undefined).join('\n');

  return { subject, html, text };
}
