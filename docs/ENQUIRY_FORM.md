# Enquiry form → central MyTelth enquiry API

The website has one enquiry form: **JOIN NATLIFE TRADE** on `/b2b` (`src/B2B.jsx`, `TradeForm`).
It posts JSON to the central enquiry API, which records the submission. The website sends no email
(no Resend, no Web3Forms).

- Service: `src/enquiryApi.js`. `submitEnquiry(payload)` is the shared POST; `buildTradeEnquiryPayload()` maps the trade form.
- Endpoint: `https://enquiry.mytelth.com/api/submissions/submit` (POST, `Content-Type: application/json`).
  The `/submit/` form with a trailing slash answers `308` → `/submit`, and browsers will not follow a redirect
  on a cross-origin preflight, so the URL without the slash is used. Override at build time with `VITE_ENQUIRY_API_URL`.
- The request is sent with `redirect: "error"` and `credentials: "omit"`. A redirect (for example to `/login`) is a failure, never a success.

## Payload

```json
{
  "form": "natlife-b2b-trade-enquiry",
  "form_name": "NatLife B2B Trade Enquiry",
  "source": "natlife.org",
  "page_url": "https://www.natlife.org/b2b",
  "name": "<Contact name>",
  "email": "<Business email>",
  "company": "<Company name>",
  "country": "<Country>",
  "state": "<State / province>",
  "business_type": "<Partnership type>",
  "monthly_volume": "<Estimated monthly volume>",
  "website": "<Website>",
  "message": "<Product requirements>",
  "selected_products": ["Heritage red rice — 25 lb × 2"],
  "submission_id": "<uuid, one per filled-in form; repeat clicks reuse it>",
  "submitted_at": "2026-12-19T09:30:00.000Z",
  "submitted_at_local": "19 Dec 2026, 15:00 IST",
  "fields": { "Company name": "…", "Business email": "…", "…": "every visible form field, unchanged" }
}
```

## Responses

| API answer | Form shows |
| --- | --- |
| 2xx (body not `success:false` / `ok:false`) | success message, form cleared |
| 400 / 422 | "Your enquiry could not be accepted: <API message>", input kept |
| 429 | "Too many enquiries… please wait", input kept |
| other / redirect / network error | generic error with contact@natlife.org, input kept |

## Requirements on the enquiry API side

For browsers on natlife.org to submit, `/api/submissions/submit` must:

1. Be reachable **without login** (exclude it from the auth middleware; today every request is redirected to `/login`).
2. Answer the CORS preflight (`OPTIONS`) with `204` and `Access-Control-Allow-Origin: https://www.natlife.org` (and `https://natlife.org`),
   `Access-Control-Allow-Methods: POST, OPTIONS`, `Access-Control-Allow-Headers: content-type, accept`, and include
   `Access-Control-Allow-Origin` on the POST response.
3. Accept the JSON above (or tell us the expected field names) and return `2xx` once the enquiry is recorded.

Spam protection in the browser: hidden honeypot input and a minimum fill time (1.5 s). Rate limiting belongs in the API.

Tests: `npm run test:email`.
