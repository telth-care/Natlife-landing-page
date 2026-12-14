import { useState } from 'react';

const logo = '/images/Natlife Logo with Leaf and Sun Motif 2.png';

const headerOptions = {
  home: {
    barClass: 'proposal-bar',
    headerClass: 'site-header',
    message: 'INDIA-ROOTED · GLOBAL VISION · NOT-FOR-PROFIT INITIATIVE (PROPOSED)',
    logoClass: 'home-header-logo',
    links: [['Home', '#home'], ['About Natlife', '#mission'], ['Our brands', '#brands'], ['Standards & advisory', '#standards'], ['Global trade', '#trade'], ['Women entrepreneurs', '#women']],
    actions: [['Explore B2B', '/b2b', 'nav-pill'], ['Explore Consumer', '/consumer', 'nav-pill pale-pill']],
    locale: true,
  },
  b2b: {
    barClass: 'b2b-topline',
    headerClass: 'b2b-header',
    message: 'NORTH AMERICA · BUSINESS & TRADE · UNITED STATES / CANADA',
    logoClass: 'b2b-header-logo',
    links: [['Trade programs', '#programs'], ['Catalogue', '#catalogue'], ['Quality', '#quality'], ['Apply', '#apply']],
    actions: [['Explore Natlife', '/', 'b2b-nav-btn'], ['Explore Consumer', '/consumer', 'b2b-nav-btn']],
  },
  consumer: {
    barClass: 'consumer-topline',
    headerClass: 'consumer-header',
    message: 'GLOBAL ORIGINS · EXCEPTIONAL FOOD · NORTH AMERICA | PRE-LAUNCH PREVIEW',
    logoClass: 'consumer-header-logo',
    links: [['Shop', '#shop'], ['Our brands', '#collections'], ['Global origins', '#origins'], ['Traceability', '#passport'], ['Sell with us', '#sell']],
    actions: [['Explore Natlife', '/', 'consumer-nav-pill'], ['Explore B2B', '/b2b', 'consumer-nav-pill']],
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
  const options = headerOptions[variant] || headerOptions.home;
  const logoClass = variant === 'home' ? 'brand-home' : `${variant}-logo`;
  const navId = `${variant}-site-navigation`;
  return <>
    <div className={options.barClass}><div className="b2b-marquee"><span>{options.message}</span></div></div>
    <header className={`${options.headerClass}${menuOpen ? ' is-menu-open' : ''}`}>
      <a className={logoClass} href="/" aria-label="Natlife home"><img className={`natlife-logo ${options.logoClass}`} src={logo} alt="Natlife"/></a>
      <button className="site-menu-toggle" type="button" aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'} aria-expanded={menuOpen} aria-controls={navId} onClick={() => setMenuOpen((open) => !open)}>
        <span aria-hidden="true"/><span aria-hidden="true"/><span aria-hidden="true"/>
      </button>
      <nav id={navId}>
        {options.links.map(([label, href]) => <a key={label} href={href} onClick={() => setMenuOpen(false)}>{label}</a>)}
        {options.actions.map(([label, href, className]) => <a key={label} className={className} href={href} onClick={() => setMenuOpen(false)}>{label}</a>)}
        {options.locale && <a className="locale" href="#home" aria-label="Country: India"><svg className="locale-flag" viewBox="0 0 30 20" aria-hidden="true"><rect width="30" height="6.67" fill="#ff9933"/><rect y="6.67" width="30" height="6.66" fill="#fff"/><rect y="13.33" width="30" height="6.67" fill="#138808"/><circle cx="15" cy="10" r="2.7" fill="none" stroke="#000080" strokeWidth=".8"/><circle cx="15" cy="10" r=".65" fill="#000080"/></svg><span>IN</span><i className="locale-chevron" aria-hidden="true"/></a>}
      </nav>
    </header>
  </>;
}

export function SiteFooter({ variant = 'home' }) {
  const options = footerOptions[variant] || footerOptions.home;
  return <footer id="contact" className="site-footer shared-footer">
    <div className="footer-brand">
      <a className="shared-footer-logo" href="/" aria-label="Natlife home"><img className="natlife-logo home-footer-logo" src={logo} alt="Natlife"/></a>
      <p>Organic integrity · Traceability · Responsible trade</p>
      <div className="footer-socials"><a href="#contact" aria-label="X">𝕏</a><a href="#contact" aria-label="LinkedIn">in</a><a href="#contact" aria-label="Instagram">◎</a><a href="#contact" aria-label="YouTube">▶</a><a href="#contact" aria-label="Facebook">f</a></div>
      <div className="footer-contact"><a href="mailto:contact@natlife.org">contact@natlife.org</a><small>© 2026 Natlife · Natlife.org · All rights reserved</small></div>
    </div>
    <div className="footer-links"><b>{options.natlifeTitle}</b>{options.natlifeLinks.map(([label, href]) => <a href={href} key={label}>{label}</a>)}</div>
    <div className="footer-links"><b>For Business</b><a href="/b2b">Explore B2B</a></div>
    <div className="footer-links"><b>For Consumers</b><a href="/consumer">Explore Consumer</a></div>
    <nav className="footer-legal">{legalLinks.map(label => <a key={label} href="#contact">{label}</a>)}</nav>
  </footer>;
}
