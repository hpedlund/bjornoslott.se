// Asks before any visitor statistics are collected. Google Tag Manager is fetched only after a yes.
{
  const KEY = 'bjorno-statistik';
  const YEAR = 365 * 24 * 60 * 60 * 1000;
  const id = document.currentScript.dataset.gtm;
  const box = document.getElementById('samtycke');
  const settings = document.getElementById('kakval');
  let loaded = false;

  // An answer is kept for a year, then the question comes back
  function answer() {
    try {
      const { value, time } = JSON.parse(localStorage.getItem(KEY)) || {};
      return Date.now() - time < YEAR ? value : null;
    } catch { return null; }
  }

  function save(value) {
    try { localStorage.setItem(KEY, JSON.stringify({ value, time: Date.now() })); } catch { /* asked again on the next page */ }
  }

  function load() {
    if (loaded) return;
    loaded = true;
    window.dataLayer = window.dataLayer || [];
    // Google's consent commands must be an arguments object, not an array
    function gtag() { window.dataLayer.push(arguments); }
    gtag('consent', 'default', { analytics_storage: 'denied', ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' });
    gtag('consent', 'update', { analytics_storage: 'granted' });
    // The container also serves the old WordPress site, where Cookiebot (this template) asks the question
    window.dataLayer.push({ 'gtm.blocklist': ['cvt_57SF4'] });
    window.dataLayer.push({ 'gtm.start': Date.now(), event: 'gtm.js' });
    const script = document.createElement('script');
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(id)}`;
    document.head.append(script);
  }

  // Google Analytics stores its cookies on the widest domain it can, so every level is tried
  function clearCookies() {
    const parts = location.hostname.split('.');
    const domains = ['', ...parts.map((_, i) => `; domain=${parts.slice(i).join('.')}`)];
    for (const name of document.cookie.split('; ').map((c) => c.split('=')[0]).filter((n) => /^_ga(_|$)/.test(n))) {
      for (const domain of domains) document.cookie = `${name}=; max-age=0; path=/${domain}`;
    }
  }

  box.addEventListener('click', (e) => {
    const value = e.target.closest('button')?.value;
    if (!value) return;
    save(value);
    box.hidden = true;
    if (value === 'ja') return load();
    clearCookies();
    // Scripts that are already running can only be stopped by loading the page again
    if (loaded) location.reload();
  });

  settings.hidden = false;
  settings.addEventListener('click', () => {
    box.hidden = false;
    box.querySelector('button').focus();
  });

  const value = answer();
  if (value === 'ja') load();
  else if (value !== 'nej') box.hidden = false;
}
