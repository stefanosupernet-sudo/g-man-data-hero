/**
 * G-Man i18n helper
 * - Never auto-redirect by geo, cookie, or browser language (Google must see each URL as itself)
 * - Cookie gman_lang remembers an explicit IT | EN click
 * - ?lang=it|en is an explicit choice and may switch once
 * - Visible IT | EN switcher on every page
 */
(function () {
  var COOKIE = 'gman_lang';
  var MAX_AGE = 365 * 24 * 60 * 60;

  var IT_TO_EN = {
    '/': '/en/',
    '/chi-sono/': '/en/who-i-am/',
    '/come-ti-vedono-le-ai/': '/en/how-ai-and-google-see-you/',
    '/blog/': '/en/blog/',
    '/blog/carosello-instagram-data-hero-tracking-gtm/': '/en/blog/instagram-carousel-dirty-tracking-gtm/',
    '/blog/etichette-personalizzate-filtri-concorrenza/': '/en/blog/custom-labels-competition-filters/',
    '/blog/faq-google-ads-analytics-tracking/': '/en/blog/faq-google-ads-analytics-tracking/',
    '/blog/glossario-metriche-google-ads/': '/en/blog/google-ads-metrics-glossary/',
    '/blog/hard-reset-campagne-google-ads/': '/en/blog/hard-reset-google-ads-campaigns/',
    '/blog/lead-generation-b2b-google-ads-salute-benessere/': '/en/blog/b2b-lead-generation-health-wellness/',
    '/blog/lead-generation-certificazione-ambientale/': '/en/blog/b2b-lead-generation-environmental-certification/',
    '/blog/performance-max-vs-shopping-ecommerce-moda/': '/en/blog/performance-max-vs-shopping-ecommerce-fashion/',
    '/blog/prestashop-tracciamenti-fantasma-data-hero/': '/en/blog/prestashop-ghost-tracking/',
    '/blog/quando-il-sito-blocca-la-strategia/': '/en/blog/when-website-blocks-strategy/',
    '/blog/roas-200-costo-cpc-dimezzati/': '/en/blog/roas-200-cpc-halved/',
    '/blog/roas-google-ads-200-agosto-2026/': '/en/blog/google-ads-roas-200-percent/',
    '/servizi/': '/en/services/',
    '/servizi/consulenza-strategica-ai/': '/en/services/strategy-ai/',
    '/servizi/consulenza-strategica-ai/ai-controllo-umano/': '/en/services/strategy-ai/ai-human-control/',
    '/servizi/consulenza-strategica-ai/audit-strategico/': '/en/services/strategy-ai/strategic-audit/',
    '/servizi/consulenza-strategica-ai/smart-bidding/': '/en/services/strategy-ai/smart-bidding/',
    '/servizi/google-ads/': '/en/services/google-ads/',
    '/servizi/google-ads/demand-gen/': '/en/services/google-ads/demand-gen/',
    '/servizi/google-ads/performance-max/': '/en/services/google-ads/performance-max/',
    '/servizi/google-ads/remarketing/': '/en/services/google-ads/remarketing/',
    '/servizi/google-ads/search/': '/en/services/google-ads/search/',
    '/servizi/google-ads/shopping/': '/en/services/google-ads/shopping/',
    '/servizi/google-ads/youtube/': '/en/services/google-ads/youtube/',
    '/servizi/google-analytics-4/': '/en/services/google-analytics-4/',
    '/servizi/google-analytics-4/eventi-chiave/': '/en/services/google-analytics-4/key-events/',
    '/servizi/google-analytics-4/metriche/': '/en/services/google-analytics-4/metrics/',
    '/servizi/google-analytics-4/remarketing-audience/': '/en/services/google-analytics-4/remarketing-audiences/',
    '/servizi/merchant-center-feed/': '/en/services/merchant-center-feed/',
    '/servizi/merchant-center-feed/feed-formati/': '/en/services/merchant-center-feed/feed-formats/',
    '/servizi/merchant-center-feed/policy/': '/en/services/merchant-center-feed/policies/',
    '/servizi/merchant-center-feed/regole-promozioni/': '/en/services/merchant-center-feed/rules-promotions/',
    '/servizi/tag-manager-tracking/': '/en/services/tag-manager-tracking/',
    '/servizi/tag-manager-tracking/conversion-linker/': '/en/services/tag-manager-tracking/conversion-linker/',
    '/servizi/tag-manager-tracking/data-layer/': '/en/services/tag-manager-tracking/data-layer/',
    '/servizi/tag-manager-tracking/eventi/': '/en/services/tag-manager-tracking/events/',
    '/servizi/tag-manager-tracking/multi-piattaforma/': '/en/services/tag-manager-tracking/multi-platform/'
  };

  var EN_TO_IT = {};
  Object.keys(IT_TO_EN).forEach(function (it) {
    EN_TO_IT[IT_TO_EN[it]] = it;
  });
  EN_TO_IT['/en/chi-sono/'] = '/chi-sono/';

  function setCookie(name, value) {
    document.cookie =
      name +
      '=' +
      encodeURIComponent(value) +
      ';path=/;max-age=' +
      MAX_AGE +
      ';SameSite=Lax';
  }

  function normalizePath(pathname) {
    if (!pathname) return '/';
    if (pathname === '/en') return '/en/';
    if (pathname.slice(-1) !== '/' && pathname.indexOf('.') === -1) return pathname + '/';
    return pathname;
  }

  function pathLang(pathname) {
    var p = normalizePath(pathname);
    if (p === '/en/' || p.indexOf('/en/') === 0) return 'en';
    return 'it';
  }

  function toEnPath(pathname) {
    var p = normalizePath(pathname);
    if (p === '/index/' || p === '/index.html') return '/en/';
    if (pathLang(p) === 'en') {
      if (p === '/en/chi-sono/') return '/en/who-i-am/';
      return p;
    }
    if (IT_TO_EN[p]) return IT_TO_EN[p];
    if (p.indexOf('/blog/') === 0) return '/en/blog/';
    return '/en/';
  }

  function toItPath(pathname) {
    var p = normalizePath(pathname);
    if (pathLang(p) === 'it') return p;
    if (EN_TO_IT[p]) return EN_TO_IT[p];
    if (p.indexOf('/en/blog/') === 0) return '/blog/';
    return '/';
  }

  function injectSwitcher(active) {
    if (document.getElementById('gman-lang-switch')) return;

    var wrap = document.createElement('div');
    wrap.id = 'gman-lang-switch';
    wrap.setAttribute('role', 'navigation');
    wrap.setAttribute('aria-label', 'Language / Lingua');
    wrap.innerHTML =
      '<span class="gman-lang-label">' +
      (pathLang(location.pathname) === 'en' ? 'Lang' : 'Lingua') +
      '</span>' +
      '<button type="button" data-lang="it" class="' +
      (active === 'it' ? 'is-active' : '') +
      '" title="Italiano" aria-pressed="' +
      (active === 'it' ? 'true' : 'false') +
      '">IT</button>' +
      '<button type="button" data-lang="en" class="' +
      (active === 'en' ? 'is-active' : '') +
      '" title="English" aria-pressed="' +
      (active === 'en' ? 'true' : 'false') +
      '">EN</button>';

    var style = document.createElement('style');
    style.id = 'gman-lang-switch-css';
    style.textContent =
      '#gman-lang-switch{' +
      'position:fixed;top:14px;right:14px;z-index:9999;' +
      'display:flex;align-items:center;gap:0;' +
      'border-radius:999px;overflow:hidden;' +
      'border:2px solid rgba(255,77,46,.55);' +
      'background:rgba(10,14,26,.96);' +
      'backdrop-filter:blur(10px);' +
      'box-shadow:0 6px 24px rgba(0,0,0,.45),0 0 0 1px rgba(255,255,255,.06);' +
      'font-family:Barlow,system-ui,sans-serif}' +
      '#gman-lang-switch .gman-lang-label{' +
      'display:none;padding:0 10px 0 14px;font-size:11px;font-weight:600;' +
      'letter-spacing:.08em;text-transform:uppercase;color:#94a3b8}' +
      '#gman-lang-switch button{' +
      'font:700 13px/1 Barlow,system-ui,sans-serif;letter-spacing:.08em;' +
      'padding:11px 14px;border:0;background:transparent;color:#94a3b8;cursor:pointer;' +
      'min-width:44px;transition:background .15s,color .15s}' +
      '#gman-lang-switch button.is-active{background:#ff4d2e;color:#fff}' +
      '#gman-lang-switch button:hover:not(.is-active){color:#f1f5f9;background:rgba(255,255,255,.06)}' +
      '@media(min-width:640px){#gman-lang-switch .gman-lang-label{display:inline}}' +
      '@media(max-width:600px){' +
      '#gman-lang-switch{top:auto;bottom:88px;right:12px}' +
      '#gman-lang-switch button{padding:12px 16px;font-size:14px}' +
      '}';

    function mount() {
      if (!document.getElementById('gman-lang-switch-css')) {
        document.head.appendChild(style);
      }
      if (!document.body) return false;
      if (!document.getElementById('gman-lang-switch')) {
        document.body.appendChild(wrap);
      }
      return true;
    }

    if (!mount()) {
      document.addEventListener('DOMContentLoaded', mount);
    }

    wrap.addEventListener('click', function (e) {
      var btn = e.target.closest('button[data-lang]');
      if (!btn) return;
      var lang = btn.getAttribute('data-lang');
      setCookie(COOKIE, lang);
      var path = location.pathname;
      var target = lang === 'en' ? toEnPath(path) : toItPath(path);
      var qs = location.search.replace(/[?&]lang=(it|en)/g, '').replace(/^&/, '?');
      if (qs === '?') qs = '';
      if (target !== path) location.href = target + qs + location.hash;
    });
  }

  function start() {
    var lang = pathLang(location.pathname);
    injectSwitcher(lang);

    var params = new URLSearchParams(location.search);
    var forced = params.get('lang');
    if (forced === 'it' || forced === 'en') {
      setCookie(COOKIE, forced);
      var target = forced === 'en' ? toEnPath(location.pathname) : toItPath(location.pathname);
      var qs = location.search.replace(/[?&]lang=(it|en)/g, '').replace(/^&/, '?');
      if (qs === '?') qs = '';
      if (target !== normalizePath(location.pathname) && target !== location.pathname) {
        location.replace(target + qs + location.hash);
      }
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start);
  } else {
    start();
  }
})();
