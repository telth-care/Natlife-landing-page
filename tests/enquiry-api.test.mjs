import test from 'node:test';
import assert from 'node:assert/strict';
import { submitEnquiry, buildTradeEnquiryPayload, DEFAULT_ENQUIRY_API_URL } from '../src/enquiryApi.js';

const enquiry = {
  company: 'Green Valley Foods', contactName: 'Priya Menon', email: 'priya@greenvalley.example',
  country: 'India', region: 'Karnataka', businessType: 'Distributor', volume: '40 cases', website: 'https://greenvalley.example',
  message: 'Heritage red rice for 12 stores.', selectedProducts: ['Heritage red rice — 25 lb × 2'], submissionId: 'sub-123',
};
const respond = (status, body, extra = {}) => {
  const calls = [];
  const fn = async (url, init) => { calls.push({ url, init, body: JSON.parse(init.body) }); return { ok: status >= 200 && status < 300, status, redirected: false, text: async () => (typeof body === 'string' ? body : JSON.stringify(body)), ...extra }; };
  fn.calls = calls; return fn;
};

test('default endpoint is the central API without the redirecting trailing slash', () => {
  assert.equal(DEFAULT_ENQUIRY_API_URL, 'https://enquiry.mytelth.com/api/submissions/submit');
});

test('trade payload keeps every form value and maps common fields', () => {
  const p = buildTradeEnquiryPayload(enquiry, { now: new Date('2026-12-19T09:30:00Z'), page: 'https://www.natlife.org/b2b' });
  assert.equal(p.form, 'natlife-b2b-trade-enquiry');
  assert.equal(p.source, 'natlife.org');
  assert.deepEqual([p.name, p.email, p.company, p.country, p.state, p.business_type, p.monthly_volume, p.website, p.message],
    ['Priya Menon', 'priya@greenvalley.example', 'Green Valley Foods', 'India', 'Karnataka', 'Distributor', '40 cases', 'https://greenvalley.example', 'Heritage red rice for 12 stores.']);
  assert.deepEqual(p.selected_products, ['Heritage red rice — 25 lb × 2']);
  assert.equal(p.submission_id, 'sub-123');
  assert.equal(p.submitted_at, '2026-12-19T09:30:00.000Z');
  assert.equal(p.submitted_at_local, '19 Dec 2026, 15:00 IST');
  assert.equal(p.fields['Company name'], 'Green Valley Foods');
  assert.equal(p.fields['Product requirements'], 'Heritage red rice for 12 stores.');
  assert.equal(Object.keys(p.fields).length, 9, 'one entry per visible form field');
});

test('POSTs JSON once, refuses redirects, sends no cookies', async () => {
  const fetchImpl = respond(201, { success: true, id: 42 });
  const r = await submitEnquiry({ a: 1 }, { fetchImpl, url: 'https://api.example/submit' });
  assert.deepEqual(r, { ok: true, data: { success: true, id: 42 } });
  assert.equal(fetchImpl.calls.length, 1);
  const { init } = fetchImpl.calls[0];
  assert.equal(init.method, 'POST');
  assert.equal(init.headers['Content-Type'], 'application/json');
  assert.equal(init.redirect, 'error');
  assert.equal(init.credentials, 'omit');
});

test('2xx with an empty or non-JSON body still counts as recorded', async () => {
  assert.equal((await submitEnquiry({}, { fetchImpl: respond(204, '') })).ok, true);
});

test('explicit failure flags and error statuses are failures', async () => {
  for (const [status, body] of [[200, { success: false, message: 'Form inactive' }], [500, { error: 'boom' }], [401, 'Unauthorized'], [404, '']]) {
    const r = await submitEnquiry({}, { fetchImpl: respond(status, body) });
    assert.equal(r.ok, false, `status ${status}`);
    assert.match(r.message, /contact@natlife.org|could not be accepted/);
  }
});

test('validation errors show the API message', async () => {
  const r = await submitEnquiry({}, { fetchImpl: respond(400, { errors: { email: ['Enter a valid email address.'] } }) });
  assert.equal(r.ok, false);
  assert.match(r.message, /Enter a valid email address/);
});

test('rate limiting and network failures have their own messages', async () => {
  assert.match((await submitEnquiry({}, { fetchImpl: respond(429, {}) })).message, /wait/);
  const down = await submitEnquiry({}, { fetchImpl: async () => { throw new TypeError('Failed to fetch'); } });
  assert.equal(down.ok, false);
  assert.equal(down.status, 0);
  assert.match(down.message, /could not reach/);
});

test('a redirected answer (e.g. to a login page) is never success', async () => {
  const r = await submitEnquiry({}, { fetchImpl: respond(200, '<html>login</html>', { redirected: true }) });
  assert.equal(r.ok, false);
});
