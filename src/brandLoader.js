// Hides the inline brand loader (see index.html) once BOTH conditions are met:
//   1. at least MIN_VISIBLE_MS have passed since navigation start, and
//   2. the app is ready (React has rendered, the window "load" event fired and fonts are ready).
// A hard cap keeps slow networks from being stuck behind the loader.

const MIN_VISIBLE_MS = 2000;
const MAX_WAIT_MS = 6000;
const FADE_MS = 500;
const SEEN_KEY = 'natlife-loader-seen';

function windowLoaded() {
  if (document.readyState === 'complete') return Promise.resolve();
  return new Promise((resolve) => window.addEventListener('load', resolve, { once: true }));
}

function fontsReady() {
  return document.fonts?.ready ? document.fonts.ready.catch(() => {}) : Promise.resolve();
}

export function hideBrandLoaderWhenReady() {
  const loader = document.getElementById('nl-loader');
  if (!loader) return;

  if (document.documentElement.classList.contains('nl-loader-skip')) {
    loader.remove();
    return;
  }

  const elapsed = performance.now(); // ms since navigation start
  const minDelay = new Promise((resolve) => setTimeout(resolve, Math.max(0, MIN_VISIBLE_MS - elapsed)));
  const ready = Promise.all([windowLoaded(), fontsReady()]);
  // Cap is measured from navigation start, so a late bundle never adds extra waiting on top.
  const cap = new Promise((resolve) => setTimeout(resolve, Math.max(0, MAX_WAIT_MS - elapsed)));

  Promise.all([minDelay, Promise.race([ready, cap])]).then(() => {
    loader.classList.add('is-hidden');
    loader.setAttribute('aria-busy', 'false');
    try { sessionStorage.setItem(SEEN_KEY, '1'); } catch { /* storage unavailable */ }
    setTimeout(() => loader.remove(), FADE_MS + 50);
  });
}
