import { useEffect, useRef, useState } from 'react';

const logos = { home: '/images/NAtlife.png', b2b: '/images/B2b.png', consumer: '/images/b2c.png' };
const countries = [
  { code: 'IN', name: 'India' },
  { code: 'US', name: 'United States' },
];

function CountryFlag({ code }) {
  if (code === 'IN') return <svg className="country-flag" viewBox="0 0 30 20" aria-hidden="true"><rect width="30" height="6.67" fill="#ff9933"/><rect y="6.67" width="30" height="6.66" fill="#fff"/><rect y="13.33" width="30" height="6.67" fill="#138808"/><circle cx="15" cy="10" r="2.7" fill="none" stroke="#000080" strokeWidth=".8"/><circle cx="15" cy="10" r=".65" fill="#000080"/></svg>;
  if (code === 'US') return <svg className="country-flag" viewBox="0 0 30 20" aria-hidden="true">{Array.from({ length: 13 }, (_, index) => <rect key={index} y={index * 20 / 13} width="30" height={20 / 13} fill={index % 2 ? '#fff' : '#b22234'}/>)}<rect width="13" height="10.8" fill="#3c3b6e"/>{Array.from({ length: 9 }, (_, index) => <circle key={index} cx={1.5 + (index % 3) * 4.6} cy={1.5 + Math.floor(index / 3) * 3.5} r=".55" fill="#fff"/>)}</svg>;
  if (code === 'CA') return <svg className="country-flag" viewBox="0 0 30 20" aria-hidden="true"><rect width="30" height="20" fill="#fff"/><rect width="7" height="20" fill="#d80621"/><rect x="23" width="7" height="20" fill="#d80621"/><path d="M15 3 13.5 6.3 11 5.4 12.1 8.2 9.7 9.5 12.6 10.2 11.8 13 14 12.1 15 16 16 12.1 18.2 13 17.4 10.2 20.3 9.5 17.9 8.2 19 5.4 16.5 6.3Z" fill="#d80621"/></svg>;
  if (code === 'GB') return <svg className="country-flag" viewBox="0 0 30 20" aria-hidden="true"><rect width="30" height="20" fill="#012169"/><path d="m0 0 30 20M30 0 0 20" stroke="#fff" strokeWidth="5"/><path d="m0 0 30 20M30 0 0 20" stroke="#c8102e" strokeWidth="2"/><path d="M15 0v20M0 10h30" stroke="#fff" strokeWidth="7"/><path d="M15 0v20M0 10h30" stroke="#c8102e" strokeWidth="3"/></svg>;
  if (code === 'AU') return <svg className="country-flag" viewBox="0 0 30 20" aria-hidden="true"><rect width="30" height="20" fill="#012169"/><g transform="scale(.48)"><rect width="30" height="20" fill="#012169"/><path d="m0 0 30 20M30 0 0 20" stroke="#fff" strokeWidth="5"/><path d="m0 0 30 20M30 0 0 20" stroke="#c8102e" strokeWidth="2"/><path d="M15 0v20M0 10h30" stroke="#fff" strokeWidth="7"/><path d="M15 0v20M0 10h30" stroke="#c8102e" strokeWidth="3"/></g><circle cx="22.5" cy="5" r="1" fill="#fff"/><circle cx="25" cy="10" r=".8" fill="#fff"/><circle cx="20.5" cy="13" r=".8" fill="#fff"/><circle cx="26" cy="16" r=".8" fill="#fff"/><circle cx="16.5" cy="8" r="1.1" fill="#fff"/></svg>;
  return <svg className="country-flag" viewBox="0 0 30 20" aria-hidden="true"><rect width="7" height="20" fill="#f00000"/><rect x="7" width="23" height="6.67" fill="#00732f"/><rect x="7" y="6.67" width="23" height="6.66" fill="#fff"/><rect x="7" y="13.33" width="23" height="6.67" fill="#000"/></svg>;
}

const headerOptions = {
  home: {
    barClass: 'proposal-bar',
    headerClass: 'site-header',
    message: 'NATLIFE · INDIA-ROOTED · GLOBAL VISION · NOT-FOR-PROFIT INITIATIVE (PROPOSED)',
    logoClass: 'home-header-logo',
    links: [['Home', '#home'], ['About Natlife', '#mission'], ['Our brands', '#brands'], ['Standards & advisory', '#standards'], ['Global trade', '#trade'], ['Women entrepreneurs', '#women']],
    locale: true,
  },
  b2b: {
    barClass: 'b2b-topline',
    headerClass: 'b2b-header',
    message: 'NORTH AMERICA · BUSINESS & TRADE · UNITED STATES / CANADA',
    logoClass: 'b2b-header-logo',
    links: [['Trade programs', '#programs'], ['Catalogue', '#catalogue'], ['Quality', '#quality'], ['Apply', '#apply']],
    actions: [['Natlife Home', '/', 'b2b-nav-btn'], ['Consumer Shop', '/consumer', 'b2b-nav-btn']],
    locale: true,
  },
  consumer: {
    barClass: 'consumer-topline',
    headerClass: 'consumer-header',
    message: 'GLOBAL ORIGINS · EXCEPTIONAL FOOD · NORTH AMERICA | PRE-LAUNCH PREVIEW',
    logoClass: 'consumer-header-logo',
    links: [['Shop', '#shop'], ['Our brands', '#collections'], ['Global origins', '#origins'], ['Traceability', '#passport'], ['Sell with us', '#sell']],
    actions: [['Natlife Home', '/', 'consumer-nav-pill'], ['Business & Trade', '/b2b', 'consumer-nav-pill']],
    locale: true,
  },
};

const footerOptions = {
  home: {
    natlifeTitle: 'Natlife',
    natlifeLinks: [['Home', '#home'], ['About Natlife', '#mission'], ['Our brands', '#brands'], ['Standards & advisory', '#standards'], ['Global trade', '#trade'], ['Women entrepreneurs', '#women']],
  },
  b2b: {
    natlifeTitle: 'Natlife',
    natlifeLinks: [['Trade programs', '#programs'], ['Catalogue', '#catalogue'], ['Quality', '#quality'], ['Apply', '#apply']],
  },
  consumer: {
    natlifeTitle: 'Natlife',
    natlifeLinks: [['Shop', '#shop'], ['Our brands', '#collections'], ['Global origins', '#origins'], ['Traceability', '#passport'], ['Sell with us', '#sell']],
  },
};

const legalLinks = ['Privacy Policy', 'Terms of Use', 'Cookie Preferences', 'Accessibility', 'Regulatory Information', 'Product Availability', 'Corporate Governance'];

export function SiteHeader({ variant = 'home' }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [productsOpen, setProductsOpen] = useState(false);
  const [countryOpen, setCountryOpen] = useState(false);
  const [countryCode, setCountryCode] = useState(() => {
    try {
      const savedCountry = window.localStorage.getItem('natlife-country');
      return countries.some((country) => country.code === savedCountry) ? savedCountry : 'IN';
    } catch {
      return 'IN';
    }
  });
  const countryPickerRef = useRef(null);
  const productsPickerRef = useRef(null);
  const options = headerOptions[variant] || headerOptions.home;
  const logoClass = variant === 'home' ? 'brand-home' : `${variant}-logo`;
  const headerLogoClass = `${variant === 'home' ? 'home' : variant}-header-logo`;
  const screenLogo = logos[variant] || logos.home;
  const navId = `${variant}-site-navigation`;
  const activeCountry = countries.find((country) => country.code === countryCode) || countries[0];

  useEffect(() => {
    try {
      window.localStorage.setItem('natlife-country', countryCode);
    } catch {
      // The current selection still works when browser storage is unavailable.
    }
  }, [countryCode]);

  useEffect(() => {
    const closeOnOutsideClick = (event) => {
      if (!countryPickerRef.current?.contains(event.target)) setCountryOpen(false);
      if (!productsPickerRef.current?.contains(event.target)) setProductsOpen(false);
    };
    const closeOnEscape = (event) => {
      if (event.key === 'Escape') {
        setCountryOpen(false);
        setProductsOpen(false);
      }
    };
    document.addEventListener('click', closeOnOutsideClick);
    document.addEventListener('keydown', closeOnEscape);
    return () => {
      document.removeEventListener('click', closeOnOutsideClick);
      document.removeEventListener('keydown', closeOnEscape);
    };
  }, []);

  return <>
    <div className={options.barClass}><div className="b2b-marquee"><span>{variant === 'home' && activeCountry.code === 'US' ? 'NATLIFE · U.S.A. VISION · GLOBAL VISION · NOT-FOR-PROFIT INITIATIVE (PROPOSED)' : options.message}</span></div></div>
    <header className={`${options.headerClass}${menuOpen ? ' is-menu-open' : ''}`}>
      <a className={logoClass} href="/" aria-label="Natlife home"><img className={`natlife-logo ${headerLogoClass}`} src={screenLogo} alt={variant === "b2b" ? "Natlife for Business" : variant === "consumer" ? "Natlife for Consumers" : "Natlife"}/></a>
      <nav id={navId}>
        {options.links.map(([label, href]) => <a key={label} href={href} onClick={() => setMenuOpen(false)}>{label}</a>)}
        {variant === 'home' ? <div className="home-nav-actions">
          <div className="products-picker" ref={productsPickerRef}>
            <button className="nav-pill products-trigger" type="button" aria-haspopup="menu" aria-expanded={productsOpen} onClick={() => setProductsOpen((open) => !open)}>
              Explore Products <span className="products-chevron" aria-hidden="true"/>
            </button>
            {productsOpen && <div className="products-menu" role="menu" aria-label="Explore Natlife products">
              <a role="menuitem" href="/b2b" onClick={() => { setProductsOpen(false); setMenuOpen(false); }}>Explore B2B</a>
              <a role="menuitem" href="/consumer" onClick={() => { setProductsOpen(false); setMenuOpen(false); }}>Explore B2C</a>
            </div>}
          </div>
          <a className="nav-pill marketplace-pill" href="https://shop.telthmart.com" target="_blank" rel="noreferrer">Explore Marketplace <span aria-hidden="true">↗</span></a>
        </div> : <>
          <div className="products-picker site-switcher" ref={productsPickerRef}>
            <button className={`site-switcher-trigger ${variant}-nav-switcher`} type="button" aria-haspopup="menu" aria-expanded={productsOpen} onClick={() => setProductsOpen((open) => !open)}>
              {variant === 'b2b' ? 'B2B · Business & Trade' : 'B2C · Consumer Shop'} <span className={`products-chevron${productsOpen ? ' is-open' : ''}`} aria-hidden="true"/>
            </button>
            {productsOpen && <div className="products-menu" role="menu" aria-label="Switch between B2B and B2C">
              <a role="menuitem" href="/b2b" aria-current={variant === 'b2b' ? 'page' : undefined} onClick={() => { setProductsOpen(false); setMenuOpen(false); }}>B2B · Business &amp; Trade</a>
              <a role="menuitem" href="/consumer" aria-current={variant === 'consumer' ? 'page' : undefined} onClick={() => { setProductsOpen(false); setMenuOpen(false); }}>B2C · Consumer Shop</a>
            </div>}
          </div>
          <a className="nav-marketplace-link" href="https://shop.telthmart.com" target="_blank" rel="noreferrer">Explore Marketplace <span aria-hidden="true">↗</span></a>
        </>}
      </nav>
      {options.locale && <div className="country-picker" ref={countryPickerRef}>
        <button className="locale" type="button" aria-label={`Country: ${activeCountry.name}`} aria-haspopup="listbox" aria-expanded={countryOpen} onClick={() => setCountryOpen((open) => !open)}>
          <CountryFlag code={activeCountry.code}/>
          <span>{activeCountry.code}</span>
          <i className={`locale-chevron${countryOpen ? ' is-open' : ''}`} aria-hidden="true"/>
        </button>
        {countryOpen && <div className="country-menu" role="listbox" aria-label="Select your country">
           {countries.map((country) => <button className="country-option" type="button" role="option" aria-selected={country.code === countryCode} key={country.code} onClick={() => { setCountryCode(country.code); setCountryOpen(false); window.dispatchEvent(new CustomEvent('natlife-country-change', { detail: country.code })); }}>
            <CountryFlag code={country.code}/>
            <span>{country.name}</span>
            <small>{country.code}</small>
          </button>)}
        </div>}
      </div>}
      <button className="site-menu-toggle" type="button" aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'} aria-expanded={menuOpen} aria-controls={navId} onClick={() => setMenuOpen((open) => !open)}>
        <span aria-hidden="true"/><span aria-hidden="true"/><span aria-hidden="true"/>
      </button>
    </header>
  </>;
}

export function SiteFooter({ variant = 'home' }) {
  const options = footerOptions[variant] || footerOptions.home;
  const [activeLegal, setActiveLegal] = useState('');
  const legalMessage = activeLegal === 'Cookie Preferences'
    ? 'This preview does not use optional analytics or advertising cookies. It stores your country choice in this browser so the site can remember the market you selected.'
    : 'This information page has not been published in the preview. No policy or corporate statement is being represented here. For questions, contact contact@natlife.org.';
  return <footer id="contact" className="site-footer shared-footer">
    <div className="footer-brand">
      <a className="shared-footer-logo" href="/" aria-label="Natlife home"><img className={`natlife-logo ${variant}-footer-logo`} src={logos[variant] || logos.home} alt={variant === "b2b" ? "Natlife for Business" : variant === "consumer" ? "Natlife for Consumers" : "Natlife"}/></a>
      <p>Organic integrity · Traceability · Responsible trade</p>
      <nav className="footer-socials" aria-label="Natlife social media">
        <a href="https://www.instagram.com/natlife.social/?hl=en" target="_blank" rel="noreferrer" aria-label="Natlife on Instagram" title="Instagram"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.25" y="3.25" width="17.5" height="17.5" rx="5.2" fill="none" stroke="currentColor" strokeWidth="1.8"/><circle cx="12" cy="12" r="4.1" fill="none" stroke="currentColor" strokeWidth="1.8"/><circle cx="17.65" cy="6.55" r="1.15" fill="currentColor"/></svg></a>
        <a href="https://www.facebook.com/profile.php?id=61596638522965" target="_blank" rel="noreferrer" aria-label="Natlife on Facebook" title="Facebook">f</a>
        <a href="https://www.youtube.com/@NatlifeNetwork" target="_blank" rel="noreferrer" aria-label="Natlife Network on YouTube" title="YouTube">▶</a>
      </nav>
      <div className="footer-contact"><a href="mailto:contact@natlife.org">contact@natlife.org</a><small>© 2026 Natlife · Natlife.org · All rights reserved</small></div>
    </div>
    <div className="footer-links"><b>{options.natlifeTitle}</b>{options.natlifeLinks.map(([label, href]) => <a href={href} key={label}>{label}</a>)}</div>
    <div className="footer-links"><b>For Business</b><a href="/b2b">Explore B2B</a></div>
    <div className="footer-links"><b>For Consumers</b><a href="/consumer">Explore Consumer</a></div>
      <nav className="footer-legal" aria-label="Legal and information links">{legalLinks.map(label => <a key={label} href="#footer-information" onClick={() => setActiveLegal(label)}>{label}</a>)}</nav>
      {activeLegal && <section id="footer-information" className="footer-information" aria-live="polite"><div><h3>{activeLegal}</h3><p>{legalMessage}</p><a href="mailto:contact@natlife.org">Contact Natlife</a></div><button type="button" onClick={() => setActiveLegal('')} aria-label="Close information panel">Close</button></section>}
  </footer>;
}
