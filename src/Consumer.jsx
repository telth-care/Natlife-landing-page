import { useMemo, useState } from 'react';
import { SiteHeader, SiteFooter } from './components/SiteChrome.jsx';

const collections = [
  ['OrganiX', 'Organic pantry essentials', 'image 80.png'],
  ['TraZe', 'Heritage grains & culinary traditions', 'image 81.png'],
  ['TraZe-U', 'Food that fits your life', 'image 86.png'],
  ['TraZe-URS', 'Thoughtfully sourced proteins & meals', 'image 89.png'],
  ['Jungle', 'Forest-grown & indigenous food traditions', 'image 88.png'],
  ['Wild', 'Remarkable foods from wild landscapes', 'image 87.png'],
];
const products = [
  ['Heritage red rice', 'TraZe', 'India', 'Image (Illustrative food selection)-7.png'],
  ['Golden pantry grain blend', 'OrganiX', 'India', 'Image (Illustrative food selection)-6.png'],
  ['Seven-grain breakfast', 'TraZe-U', 'India', 'Image (Illustrative food selection)-5.png'],
  ['Pacific salmon selection', 'Wild', 'United States', 'Image (Illustrative food selection)-4.png'],
  ['Millet & protein meal kit', 'TraZe-URS', 'United States', 'image 89.png'],
  ['Forest honey selection', 'Jungle', 'India', 'Image (Illustrative food selection)-1.png'],
  ['Canadian wild rice', 'Wild', 'Canada', 'Image (Illustrative food selection)-2.png'],
  ['Mediterranean pantry selection', 'Independent brands', 'Italy', 'Image (Illustrative food selection).png'],
];
const regions = [
  ['India', 'Heritage rice, millets, spices, tea and pulses'],
  ['United States', 'Nuts, grains, fruits and responsibly sourced proteins'],
  ['Canada', 'Oats, maple, lentils, wild rice and berries'],
  ['Mediterranean', 'Italian and Greek olive oils, herbs and specialty grains'],
  ['Asia & Pacific', 'Sri Lankan cinnamon, Japanese tea, Vietnamese coffee, Australian and New Zealand specialties'],
  ['Latin America & Africa', 'Peruvian quinoa, Mexican chia, Brazilian coffee and Ethiopian teff'],
];

function Hero() {
  return <section className="consumer-hero"><div className="consumer-hero-image"/><div className="consumer-hero-copy">
    <small>A WORLD OF EXTRAORDINARY INGREDIENTS</small><h1>The best of nature.<br/><em>From the best of origins.</em></h1>
    <p>Discover heritage grains, remarkable pantry essentials and distinctive regional foods.<br/>Our vision: a more transparent journey from the world's finest producers to your table.</p>
    <a href="#shop" className="consumer-cta">Explore the marketplace <span>↗</span></a>
  </div></section>;
}
function Proof() { return <div className="consumer-proof"><span>Applicable credentials listed</span><span>Origin-led selection</span><span>Batch traceability planned</span><span>Independent producers</span></div>; }
function Collections() {
  return <section className="consumer-collections" id="collections"><div className="consumer-section-heading"><div><small className="consumer-eyebrow">THE NATLIFE COLLECTION</small><h2>Six worlds of natural<br/>living.</h2></div><p>From everyday essentials to rare discoveries, each collection has its own character and sourcing standards.</p></div>
    <div className="consumer-collection-grid">{collections.map(([name, description, image], index) => <a className="consumer-collection" key={name} href={`/consumer?collection=${encodeURIComponent(name)}#shop`} aria-label={`Explore ${name} collection`}>
      <div className={`collection-photo collection-photo-${index + 1}`} style={{ backgroundImage: `url('/images/${image}')`, backgroundPosition: 'center', backgroundSize: 'cover' }}/>
      <div><h3>{name}</h3><p>{description}</p><b>Explore collection →</b></div>
    </a>)}</div>
  </section>;
}
function initialCollection() {
  const candidate = new URLSearchParams(window.location.search).get('collection');
  return collections.some(([name]) => name === candidate) ? candidate : 'All';
}
function Shop() {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState(initialCollection);
  const [bag, setBag] = useState([]);
  const filters = ['All', ...collections.map(([name]) => name), 'Independent brands'];
  const shown = useMemo(() => products.filter((product) => (filter === 'All' || product[1] === filter) && product[0].toLowerCase().includes(query.trim().toLowerCase())), [filter, query]);
  const updateFilter = (next) => { setFilter(next); setQuery(''); };
  const addToBag = (name) => setBag((items) => items.includes(name) ? items : [...items, name]);
  const removeFromBag = (name) => setBag((items) => items.filter((item) => item !== name));
  return <section className="consumer-shop" id="shop"><small className="consumer-eyebrow">THE MARKETPLACE · CONCEPT CATALOGUE</small><h2>Discover your next favorite.</h2>
    <div className="consumer-filters"><input aria-label="Search ingredients or origins" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search product names"/>
      <div aria-label="Filter by collection">{filters.map((name) => <button type="button" className={filter === name ? 'active' : ''} aria-pressed={filter === name} key={name} onClick={() => updateFilter(name)}>{name}</button>)}</div>
    </div>
    {filter !== 'All' && <p className="active-collection-filter" aria-live="polite">Showing the {filter} collection. <button type="button" onClick={() => updateFilter('All')}>Clear collection</button></p>}
    <div className="consumer-product-grid">{shown.map(([name, brand, origin, image]) => <article className="consumer-product" key={name}>
      <div className="product-photo"><img src={`/images/${image}`} alt={name}/></div><small>{brand} · {origin} (proposed origin)</small><h3>{name}</h3>
      <details className="product-details"><summary>View product details</summary><dl><div><dt>Pack size</dt><dd>Pending supplier confirmation</dd></div><div><dt>Price and currency</dt><dd>Not supplied yet</dd></div><div><dt>Ingredients and allergens</dt><dd>Pending product specification</dd></div><div><dt>Storage and origin</dt><dd>Pending supplier verification</dd></div></dl></details>
      <div className="product-bottom"><b>Price on request</b><button type="button" onClick={() => addToBag(name)}>{bag.includes(name) ? 'Saved for preview ✓' : 'Save for preview +'}</button></div>
    </article>)}</div>
    {!shown.length && <p>No products match this collection and search. <button type="button" onClick={() => { updateFilter('All'); setQuery(''); }}>Clear filters</button></p>}
    <div className="consumer-shop-note">Preview catalogue only. Product prices, pack sizes, ingredients, allergens and storage details are pending supplier confirmation. No checkout or purchase is available here.</div>
    <section className="consumer-bag" aria-live="polite" aria-label="Saved products for preview"><h3>Saved for preview ({bag.length})</h3>{bag.length ? <ul>{bag.map((name) => <li key={name}><span>{name}</span><button type="button" onClick={() => removeFromBag(name)} aria-label={`Remove ${name} from saved products`}>Remove</button></li>)}</ul> : <p>No products saved yet.</p>}</section>
  </section>;
}
function Passport() {
  return <section className="consumer-passport" id="passport"><div><small className="consumer-eyebrow">THE NATLIFE ORIGIN PASSPORT</small><h2>Every ingredient has a<br/>story.</h2><p>Our proposed digital passport connects a product to its producer, growing region, harvest lot, certification records and applicable testing. Organic and wild-harvested are distinct claims.</p><a href="/#trace">Explore a sample passport →</a></div><div className="passport-visual"><img src="/images/image%2090.png" alt="Illustrative origin passport with grains and regional foods"/><div className="passport-chips"><span>Origin</span><span>Harvest lot</span><span>Certification records</span><span>Applicable testing</span></div></div></section>;
}
function Origins() {
  return <section className="consumer-origins" id="origins"><div className="consumer-section-heading"><div><small className="consumer-eyebrow">OUR PROPOSED SOURCING NETWORK</small><h2>Good food knows no borders.</h2></div><p>Local North American discoveries alongside exceptional ingredients from around the world.</p></div>
    <div className="origin-grid">{regions.map(([name, description], index) => <article className={`origin-card origin-${index + 1}`} key={name}><b>0{index + 1}</b><h3>{name}</h3><p>{description}</p><small>PROPOSED SOURCING REGION</small></article>)}</div>
  </section>;
}
function Makers() { return <section className="consumer-makers"><div className="maker-photo"><img src="/images/Image%20(Illustrative%20farm%20landscape).png" alt="Independent growers and makers in a wheat field"/></div><div><small className="consumer-eyebrow">A NEW KIND OF FOOD MARKETPLACE</small><h2>Independent<br/>makers.<br/>Shared<br/>standards.</h2><p>Shop Natlife's own collections alongside qualified independent brands. Every seller must meet applicable food safety, origin and labeling requirements before listing.</p><a href="#sell">Meet the partnership model</a></div></section>; }
function Sell() {
  const applicationLinks = [['Become a Natlife producer', 'Supply qualified products under one of our six brands, with agreed specifications, packaging and traceability.', 'Producer / brand'], ['Sell your own brand', 'Retain your identity and reach US and Canadian customers through our curated third-party marketplace.', 'Seller'], ['Fulfilment partnerships', 'Explore approved North American warehousing or domestic producer-direct delivery. Cross-border shipments require compliance review.', 'Partner']];
  return <section className="consumer-sell" id="sell"><small className="consumer-eyebrow">GROW LOCALLY. REACH GLOBALLY.</small><h2>Extraordinary food deserves a<br/>global audience.</h2><div>{applicationLinks.map(([title, description, role]) => <article key={title}><h3>{title}</h3><p>{description}</p><a href={`/b2b?partnership=${encodeURIComponent(role)}#apply`}>{role === 'Producer / brand' ? 'Producer application' : role === 'Seller' ? 'Seller application' : 'Partner application'}</a></article>)}</div></section>;
}
function Standards() { return <section className="consumer-standards" id="standards"><small>OUR STANDARDS</small><h2>Trust is earned, not printed.</h2><p>Our planned qualification process covers producer identity, food safety, applicable organic certification, batch documentation, responsible harvesting and destination-market labeling. Wild foods are not automatically organic. Fresh and frozen products will launch only when cold-chain controls are established.</p><p>United States: applicable FDA, USDA and organic import requirements. Canada: applicable CFIA, organic regime and bilingual labeling requirements.</p></section>; }
export default function ConsumerPage() { return <div className="consumer-page"><SiteHeader variant="consumer"/><main><Hero/><Proof/><Collections/><Shop/><Passport/><Origins/><Makers/><Sell/><Standards/></main><SiteFooter variant="consumer"/></div>; }
