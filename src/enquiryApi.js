// Central enquiry API: the one submission service for NatLife enquiry forms.
//
// Every enquiry form posts JSON to the MyTelth central enquiry API, which records the
// submission and handles any follow-up. The website itself sends no email.
//
// The endpoint can be overridden at build time with VITE_ENQUIRY_API_URL (e.g. for a
// staging API). The default has no trailing slash: the "/submit/" form answers with a
// 308 redirect, and browsers refuse to follow redirects on cross-origin preflights.

export const DEFAULT_ENQUIRY_API_URL = 'https://enquiry.mytelth.com/api/submissions/submit';
export const SOURCE_SITE = 'natlife.org';
const GENERIC_ERROR = 'We could not send your enquiry right now. Please try again in a few minutes, or email contact@natlife.org.';

export function enquiryApiUrl() {
  try { return (import.meta.env?.VITE_ENQUIRY_API_URL || '').trim() || DEFAULT_ENQUIRY_API_URL; } catch { return DEFAULT_ENQUIRY_API_URL; }
}

function messageFrom(body) {
  if (!body || typeof body !== 'object') return '';
  for (const key of ['message', 'error', 'detail']) if (typeof body[key] === 'string' && body[key].trim()) return body[key].trim();
  if (body.errors && typeof body.errors === 'object') {
    const first = Object.values(body.errors).flat().find((v) => typeof v === 'string');
    if (first) return first;
  }
  return '';
}

/**
 * POSTs one enquiry to the central API.
 * Success is reported only for a 2xx answer that does not say otherwise ({success:false}/{ok:false}).
 * Redirects are treated as failures (an unauthenticated API answers with a redirect to /login).
 * @param {object} payload JSON body
 * @returns {Promise<{ok:true, data:any} | {ok:false, status:number, message:string}>}
 */
export async function submitEnquiry(payload, { fetchImpl = globalThis.fetch, url = enquiryApiUrl(), timeoutMs = 30000 } = {}) {
  const signal = typeof AbortSignal !== 'undefined' && AbortSignal.timeout ? AbortSignal.timeout(timeoutMs) : undefined;
  let response;
  try {
    response = await fetchImpl(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(payload),
      redirect: 'error',
      credentials: 'omit',
      signal,
    });
  } catch (error) {
    console.warn('Enquiry API could not be reached:', error?.name || error);
    return { ok: false, status: 0, message: 'We could not reach the enquiry service. Please check your connection and try again, or email contact@natlife.org.' };
  }

  const text = await response.text().catch(() => '');
  let body = null;
  try { body = text ? JSON.parse(text) : null; } catch { body = null; }

  const explicitFailure = body && typeof body === 'object' && (body.success === false || body.ok === false);
  if (response.ok && !response.redirected && !explicitFailure) return { ok: true, data: body };

  console.warn('Enquiry API rejected the submission:', response.status, messageFrom(body) || text.slice(0, 200));
  if (response.status === 429) return { ok: false, status: 429, message: 'Too many enquiries were sent from this connection. Please wait a little while and try again, or email contact@natlife.org.' };
  if (response.status === 400 || response.status === 422) {
    const detail = messageFrom(body);
    return { ok: false, status: response.status, message: detail ? `Your enquiry could not be accepted: ${detail}` : 'Your enquiry could not be accepted. Please check the details and try again.' };
  }
  return { ok: false, status: response.status, message: GENERIC_ERROR };
}

function formatSubmitted(date) {
  const ist = new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Kolkata' }).format(date);
  return `${ist} IST`;
}

/**
 * Maps the B2B "JOIN NATLIFE TRADE" form to the central API payload.
 * Common top-level keys (name, email, company, message…) carry the main data;
 * every original form value is also kept, unchanged, under `fields`.
 * @param {object} e  company, contactName, email, country, region, businessType,
 *                    volume, website, message, selectedProducts[], submissionId
 */
export function buildTradeEnquiryPayload(e, { now = new Date(), page = '' } = {}) {
  const fields = {
    'Company name': e.company,
    'Business email': e.email,
    'Contact name': e.contactName,
    Country: e.country,
    'Partnership type': e.businessType,
    'Estimated monthly volume': e.volume || '',
    'State / province': e.region || '',
    Website: e.website || '',
    'Product requirements': e.message || '',
  };
  return {
    form: 'natlife-b2b-trade-enquiry',
    form_name: 'NatLife B2B Trade Enquiry',
    source: SOURCE_SITE,
    page_url: page,
    name: e.contactName,
    email: e.email,
    company: e.company,
    country: e.country,
    state: e.region || '',
    business_type: e.businessType,
    monthly_volume: e.volume || '',
    website: e.website || '',
    message: e.message || '',
    selected_products: e.selectedProducts || [],
    submission_id: e.submissionId,
    submitted_at: now.toISOString(),
    submitted_at_local: formatSubmitted(now),
    fields,
  };
}
