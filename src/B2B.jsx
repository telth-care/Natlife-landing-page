import { useMemo, useRef, useState } from 'react';
import { SiteHeader, SiteFooter } from './components/SiteChrome.jsx';
import { submitEnquiry, buildTradeEnquiryPayload } from './enquiryApi.js';

const brands = ['OrganiX', 'TraZe', 'TraZe-U', 'TraZe-URS', 'Jungle', 'Wild'];
const products = [
  ['Heritage red rice', 'TraZe', '25 lb / 25 kg', 'India'], ['Organic oats', 'OrganiX', '25 lb / 50 lb', 'Canada / USA'],
  ['Turmeric', 'OrganiX', 'Case / 20 kg', 'India'], ['Millet breakfast flakes', 'TraZe-U', 'Retail case / bulk', 'India'],
  ['Lentils', 'OrganiX', '25 lb / 25 kg', 'Canada / India'], ['Almonds', 'OrganiX', '25 lb case', 'USA'],
  ['Millet meal blend', 'TraZe-URS', 'Retail case', 'India'], ['Forest honey', 'Jungle', 'Retail case / pail', 'India'],
  ['Wild rice', 'Wild', 'Case / bulk', 'Canada / USA'], ['Wild salmon (future cold chain)', 'Wild', 'Frozen case', 'USA / Canada'],
  ['Premium poultry (future cold chain)', 'TraZe-URS', 'Frozen case', 'USA / Canada'], ['Dried forest spices', 'Jungle', 'Case / bulk', 'India'],
];
const roles = [
  ['Retailers & specialty grocers', 'Retail-ready packs, assortment planning, case orders and merchandising support.', 'white', 'Retailer'],
  ['Wholesalers', 'Mixed cases, pallet enquiries, volume quotations and repeat procurement.', 'sage', 'Wholesaler'],
  ['Regional & national distributors', 'Territory proposals, channel planning, demand forecasts and negotiated distribution agreements.', 'green', 'Distributor'],
  ['Food manufacturers', 'Bulk ingredients, technical specifications, samples and contract supply enquiries.', 'gold', 'Food manufacturer'],
  ['Foodservice & institutions', 'Commercial pack formats for restaurants, hotels, caterers and institutional kitchens.', 'white', 'Foodservice'],
  ['Producers & independent brands', 'Supply under Natlife labels, explore buyer private label or apply to sell your own brand.', 'mint', 'Producer / brand'],
];
const questions = [
  ['Can I purchase under my own brand?', 'Private-label opportunities can be discussed based on product fit, volumes, documentation and written commercial agreement.'],
  ['Are all products certified organic?', 'No. Organic status varies by product and market. Applicable certificates and scope must be verified for each item before sale.'],
  ['Can I become an exclusive distributor?', 'Territory proposals are reviewed against market coverage, capabilities and agreed performance terms. Exclusivity requires a written agreement.'],
  ['How do I access wholesale prices?', 'Share your business details, destination, product requirements and estimated volumes through the trade enquiry form. Pricing is confirmed by quotation.'],
];
function Hero() { return <section className="b2b-hero"><div className="b2b-hero-image" role="img" aria-label="Business partners shaking hands in a field"/><div className="b2b-hero-overlay"/><div className="b2b-hero-copy"><small>GLOBAL ORIGINS · COMMERCIAL PARTNERSHIPS</small><h1>Exceptional food.<br/><em>Extraordinary business</em></h1><p>Discover a curated portfolio of organic, heritage and specialty foods for retailers, wholesalers, distributors and food manufacturers across the United States and Canada.</p><a className="b2b-white-button" href="#apply">Join Natlife Trade <span>↗</span></a></div></section>; }
function productKey(name) { return name; }
function ProductCatalogue({ selected, setSelected, onRequest }) {
  const [query, setQuery] = useState('');
  const [brand, setBrand] = useState('All brands');
  const [message, setMessage] = useState('');
  const filtered = useMemo(() => products.filter((product) => (brand === 'All brands' || product[1] === brand) && product[0].toLowerCase().includes(query.trim().toLowerCase())), [query, brand]);
  const updateProduct = (name, changes) => setSelected((current) => current.map((item) => item.name === name ? { ...item, ...changes } : item));
  const toggle = (product) => {
    const [name, productBrand, formats] = product;
    const selectedItem = selected.find((item) => item.name === name);
    if (selectedItem) setSelected((current) => current.filter((item) => item.name !== name));
    else setSelected((current) => [...current, { name, brand: productBrand, format: formats.split('/').map((item) => item.trim())[0], quantity: 1 }]);
    setMessage('');
  };
  const submitRequest = () => {
    if (!selected.length) { setMessage('Select at least one product before starting an enquiry.'); return; }
    onRequest(selected);
    setMessage('Selected products have been added to the enquiry form below.');
  };
  return <section className="b2b-catalogue" id="catalogue"><div className="b2b-catalogue-title"><div><small className="b2b-eyebrow">THE NATLIFE PORTFOLIO</small><h2>Six brands. Distinct<br/>opportunities.</h2></div><p>Indicative trade assortment, not a live inventory or certified product list.</p></div>
    <div className="b2b-brand-strip">{brands.map((name, index) => <article key={name}><b>{name}</b><p>{['Organic pantry essentials', 'Heritage grains and traditional ingredients', 'Lifestyle-oriented food and breakfast blends', 'Premium proteins and meal ingredients', 'Forest-grown and indigenous food traditions', 'Distinctive wild-harvested specialties'][index]}</p></article>)}</div>
    <div className="b2b-filter-row"><h3>Build your sourcing enquiry</h3><label>Search products<input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Rice, oats, spices..."/></label><label>Brand<select value={brand} onChange={(event) => setBrand(event.target.value)}><option>All brands</option>{brands.map((name) => <option key={name}>{name}</option>)}</select></label></div>
    <div className="b2b-table-wrap"><table><thead><tr><th>Product concept</th><th>Brand</th><th>Proposed format</th><th>Origin candidate</th><th>Quantity</th><th>Enquiry</th></tr></thead><tbody>{filtered.map((product) => {
      const [name, productBrand, format, origin] = product;
      const item = selected.find((entry) => entry.name === name);
      const formats = format.split('/').map((entry) => entry.trim());
      return <tr key={name}><td>{name}</td><td>{productBrand}</td><td>{item && formats.length > 1 ? <select aria-label={`${name} format`} value={item.format} onChange={(event) => updateProduct(name, { format: event.target.value })}>{formats.map((option) => <option key={option}>{option}</option>)}</select> : format}</td><td>{origin}</td><td>{item ? <input className="trade-quantity" type="number" min="1" step="1" value={item.quantity} aria-label={`${name} quantity`} onChange={(event) => updateProduct(name, { quantity: Math.max(1, Number(event.target.value) || 1) })}/> : '—'}</td><td><button type="button" className={item ? 'selected' : ''} aria-pressed={Boolean(item)} onClick={() => toggle(product)}>{item ? 'Remove' : 'Add'}</button></td></tr>;
    })}{!filtered.length && <tr><td colSpan="6">No matching product concepts.</td></tr>}</tbody></table></div>
    <div className="b2b-selected"><span>{selected.length ? `${selected.length} products selected` : 'No items selected.'}</span><button type="button" onClick={submitRequest}>Request selected products</button></div>
    {selected.length > 0 && <ul className="selected-product-list" aria-label="Selected enquiry products">{selected.map((item) => <li key={item.name}><span>{item.name} · {item.format} × {item.quantity}</span><button type="button" onClick={() => setSelected((current) => current.filter((entry) => entry.name !== item.name))} aria-label={`Remove ${item.name}`}>Remove</button></li>)}</ul>}
    {message && <p className="enquiry-feedback" role="status">{message}</p>}
    <aside className="b2b-assurance" id="quality"><small className="b2b-eyebrow">NATLIFE ORIGIN PASSPORT™</small><h2>Confidence begins with evidence.</h2><div>{[['01', 'Product documentation', 'Specifications, ingredient and allergen declarations, applicable organic certificates, lot identification and risk-based test reports.'], ['02', 'Market compliance', 'Destination-specific labeling, importer responsibilities, applicable FDA/USDA or Canadian requirements and documented recall procedures.'], ['03', 'Supply integrity', 'Producer qualification, packaging specifications, shelf-life requirements, lot tracking and agreed storage conditions.']].map(([number, title, copy]) => <article key={number}><b>{number}</b><h3>{title}</h3><p>{copy}</p></article>)}</div><p className="b2b-disclaimer">Documents and certification claims must be verified for each product before sale. Wild and heritage foods are not automatically organic.</p></aside>
  </section>;
}
function Programs() { return <><section id="programs" className="b2b-programs"><small className="b2b-eyebrow">BUILT FOR YOUR BUSINESS</small><h2>One sourcing vision. Six ways<br/>to partner.</h2><div>{roles.map(([title, copy, cardClass, partnership], index) => <article className={cardClass} key={title}><small>0{index + 1} / Partnership</small><h3>{title}</h3><p>{copy}</p><a href={`/b2b?partnership=${encodeURIComponent(partnership)}#apply`}>Discuss partnership →</a></article>)}</div></section><section className="b2b-sourcing"><div><small className="b2b-eyebrow">FROM SOURCE TO SHELF</small><h2>Global sourcing, local<br/>market focus.</h2><p>Proposed sourcing spans India for heritage grains and spices, the United States for nuts and pantry ingredients, Canada for oats, pulses and maple, and qualified producers worldwide for specialty foods.</p><p>Commercial availability, import eligibility, lead times and minimum orders are confirmed per quotation.</p></div><img src="/images/Image (Agricultural landscape).png" alt="Sunrise over productive farmland"/></section></>; }
function Workflow({ selected, formRef, requirements, setRequirements }) { return <><section className="b2b-workflow"><small className="b2b-eyebrow">COMMERCIAL WORKFLOW</small><h2>From enquiry to repeat order.</h2><div>{[['01 · Qualify', 'Business profile, market, channel and required volumes.'], ['02 · Specify', 'Samples, technical files, case configuration and landed quotation.'], ['03 · Supply', 'Contract, approved payment terms, shipment and lot-level records.']].map(([title, copy]) => <article key={title}><h3>{title}</h3><p>{copy}</p></article>)}</div><p className="b2b-disclaimer">Proposed trade terms: prepaid initial orders; credit subject to underwriting; freight and minimums quoted by destination; exclusivity subject to performance and written agreement.</p></section><section className="b2b-apply" id="apply"><div><small className="b2b-eyebrow">JOIN NATLIFE TRADE</small><h2>Grow with better<br/>origins.</h2><p>Complete the enquiry and our trade team will reply by email. You can also reach us at <a href="mailto:contact@natlife.org">contact@natlife.org</a>.</p></div><TradeForm selected={selected} formRef={formRef} requirements={requirements} setRequirements={setRequirements}/></section></>; }
function storedCountry() {
  try { const code = localStorage.getItem('natlife-country'); return ({ IN: 'India', US: 'United States', CA: 'Canada', GB: 'United Kingdom', AU: 'Australia', AE: 'United Arab Emirates' })[code] || 'United States'; }
  catch { return 'United States'; }
}
// Form field name -> enquiry key.
const ENQUIRY_FIELDS = { Company: 'company', Email: 'email', Contact: 'contactName', Country: 'country', Partnership: 'businessType', Volume: 'volume', Region: 'region', Website: 'website', Requirements: 'message' };
const ENQUIRY_FALLBACK_ERROR = 'We could not send your enquiry right now. Please try again in a few minutes, or email contact@natlife.org.';
function newSubmissionId() {
  try { return crypto.randomUUID(); } catch { return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`; }
}
function validateTradeEnquiry(values) {
  const errors = {};
  if (!values.Company) errors.Company = 'Enter your company name.';
  if (!values.Email) errors.Email = 'Enter your business email.';
  else if (!/^[^\s@<>"',;]+@[^\s@<>"',;]+\.[A-Za-z]{2,}$/.test(values.Email)) errors.Email = 'Enter a valid email address, e.g. name@company.com.';
  if (!values.Contact) errors.Contact = 'Enter a contact name.';
  if (values.Website) { try { if (!/^https?:$/.test(new URL(values.Website).protocol)) throw 0; } catch { errors.Website = 'Enter a full website address starting with https://'; } }
  return errors;
}
function FieldError({ name, errors }) {
  return errors[name] ? <small className="field-error" id={`trade-error-${name}`}>{errors[name]}</small> : null;
}
function TradeForm({ selected, formRef, requirements, setRequirements }) {
  const validTypes = ['Retailer', 'Wholesaler', 'Distributor', 'Food manufacturer', 'Foodservice', 'Producer / brand', 'Seller', 'Partner'];
  const requestedType = new URLSearchParams(window.location.search).get('partnership');
  const initialType = validTypes.includes(requestedType) ? requestedType : 'Retailer';
  const [status, setStatus] = useState({ state: 'idle', message: '' }); // idle | sending | success | error
  const [errors, setErrors] = useState({});
  const submissionId = useRef(newSubmissionId());
  const startedAt = useRef(Date.now());
  const submitting = useRef(false);
  const sending = status.state === 'sending';
  const fieldProps = (name) => ({ name, 'aria-invalid': errors[name] ? 'true' : undefined, 'aria-describedby': errors[name] ? `trade-error-${name}` : undefined });

  function clearFieldError(event) {
    const { name } = event.target;
    if (errors[name]) setErrors((current) => { const next = { ...current }; delete next[name]; return next; });
  }

  async function submit(event) {
    event.preventDefault();
    if (submitting.current) return; // ignore double clicks / repeated Enter presses
    const form = event.currentTarget;
    const raw = Object.fromEntries(new FormData(form));
    const values = Object.fromEntries(Object.keys(ENQUIRY_FIELDS).map((name) => [name, String(raw[name] ?? '').trim()]));
    const found = validateTradeEnquiry(values);
    setErrors(found);
    if (Object.keys(found).length) {
      setStatus({ state: 'error', message: 'Please correct the highlighted fields.' });
      form.querySelector(`[name="${Object.keys(found)[0]}"]`)?.focus();
      return;
    }

    submitting.current = true;
    setStatus({ state: 'sending', message: '' });
    const payload = {
      ...Object.fromEntries(Object.entries(ENQUIRY_FIELDS).map(([name, key]) => [key, values[name]])),
      selectedProducts: selected.map((item) => `${item.name} — ${item.format} × ${item.quantity}`),
      submissionId: submissionId.current,
      elapsedMs: Date.now() - startedAt.current,
      fax: String(raw.Fax ?? ''),
    };
    const looksAutomated = Boolean(payload.fax.trim()) || payload.elapsedMs < 1500; // honeypot / instant submit
    try {
      const result = looksAutomated ? { ok: true } : await submitEnquiry(buildTradeEnquiryPayload(payload, { page: window.location.href.split('#')[0] }));
      if (result.ok) {
        form.reset();
        setRequirements('');
        setErrors({});
        submissionId.current = newSubmissionId();
        startedAt.current = Date.now();
        setStatus({ state: 'success', message: `Thank you. Your enquiry has been sent to the Natlife trade team, and we will reply to ${values.Email}.` });
      } else {
        setStatus({ state: 'error', message: result.message || ENQUIRY_FALLBACK_ERROR });
      }
    } catch {
      setStatus({ state: 'error', message: 'We could not reach the enquiry service. Please check your connection and try again, or email contact@natlife.org.' });
    } finally {
      submitting.current = false;
    }
  }

  return <form ref={formRef} onSubmit={submit} onInput={clearFieldError} className="trade-form" noValidate aria-busy={sending}>
    <label>Company name <span aria-hidden="true">*</span><input {...fieldProps('Company')} autoComplete="organization" required maxLength={150}/><FieldError name="Company" errors={errors}/></label>
    <label>Business email <span aria-hidden="true">*</span><input type="email" {...fieldProps('Email')} autoComplete="email" required maxLength={254}/><FieldError name="Email" errors={errors}/></label>
    <label>Contact name <span aria-hidden="true">*</span><input {...fieldProps('Contact')} autoComplete="name" required maxLength={120}/><FieldError name="Contact" errors={errors}/></label>
    <label>Country<select name="Country" defaultValue={storedCountry()}>{['India', 'United States', 'Canada', 'United Kingdom', 'Australia', 'United Arab Emirates', 'Other'].map((country) => <option key={country}>{country}</option>)}</select></label>
    <label>Partnership type<select name="Partnership" defaultValue={initialType}>{validTypes.map((type) => <option key={type}>{type}</option>)}</select></label>
    <label>Estimated monthly volume<input name="Volume" placeholder="Cases, kg or pallets" maxLength={120}/></label>
    <label>State / province<input name="Region" autoComplete="address-level1" maxLength={100}/></label>
    <label>Website<input type="url" {...fieldProps('Website')} placeholder="https://example.com" autoComplete="url" maxLength={300}/><FieldError name="Website" errors={errors}/></label>
    <label className="wide">Product requirements<textarea name="Requirements" rows="4" value={requirements} maxLength={4000} onChange={(event) => setRequirements(event.target.value)}/></label>
    <div className="trade-hp" aria-hidden="true"><label>Fax<input name="Fax" tabIndex={-1} autoComplete="off"/></label></div>
    <button className="b2b-submit" type="submit" disabled={sending}>{sending ? 'Sending enquiry…' : 'Submit trade enquiry'}</button>
    <div className="form-status-region" aria-live="polite">{status.message && <p className={`form-status download-confirm${status.state === 'error' ? ' is-error' : ''}`} role={status.state === 'error' ? 'alert' : 'status'}>{status.message}</p>}</div>
  </form>;
}
function FAQ() { return <section className="b2b-faq"><small className="b2b-eyebrow">TRADE QUESTIONS</small><h2>Trade questions</h2>{questions.map(([question, answer]) => <details key={question}><summary>{question}</summary><p>{answer}</p></details>)}</section>; }
export default function B2BPage() {
  const [selected, setSelected] = useState([]);
  const [requirements, setRequirements] = useState('');
  const formRef = useRef(null);
  function requestProducts(items) {
    const productsText = items.map((item) => `${item.name} — ${item.format} × ${item.quantity}`).join('\n');
    setRequirements((current) => current.trim() ? `${current.trim()}\n\nSelected products:\n${productsText}` : `Selected products:\n${productsText}`);
    window.setTimeout(() => { formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' }); formRef.current?.querySelector('[name="Requirements"]')?.focus({ preventScroll: true }); }, 0);
  }
  return <div className="b2b-page"><SiteHeader variant="b2b"/><main><Hero/><div className="b2b-proof"><span>Documented origins</span><span>Organic credentials where applicable</span><span>Case &amp; bulk formats</span><span>Private-label opportunities</span></div><Programs/><ProductCatalogue selected={selected} setSelected={setSelected} onRequest={requestProducts}/><Workflow selected={selected} formRef={formRef} requirements={requirements} setRequirements={setRequirements}/><FAQ/></main><SiteFooter variant="b2b"/></div>;
}
