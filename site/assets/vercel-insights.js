// Vercel Web Analytics + Speed Insights (static HTML)
// Also loads Meta Pixel (PageView site-wide; Lead only on thank-you after form success).
// The pixel is deferred until after page load (idle or first interaction) so it doesn't slow first paint.
// On the thank-you page it loads right away so the Lead event isn't lost.
(function () {
  window.va = window.va || function () { (window.vaq = window.vaq || []).push(arguments); };
  window.si = window.si || function () { (window.siq = window.siq || []).push(arguments); };

  function load(src) {
    var s = document.createElement('script');
    s.defer = true;
    s.src = src;
    document.head.appendChild(s);
  }

  // Keep ad attribution (UTM tags, fbclid) for this visit so the contact form can include it
  // even if the visitor lands on another page first.
  try {
    var q = new URLSearchParams(location.search), a = {}, has = false;
    ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'fbclid'].forEach(function (k) {
      var v = q.get(k); if (v) { a[k] = v; has = true; }
    });
    if (has) { a.first_page = location.pathname + location.search; sessionStorage.setItem('md_attrib', JSON.stringify(a)); }
  } catch (e) {}
  load('/_vercel/insights/script.js');
  load('/_vercel/speed-insights/script.js');
  // Google Ads conversions (lead on thank-you, phone link clicks). Loaded right away so a quick tap still counts.
  load('/assets/google-ads.js');
  var pixelLoaded = false;
  function loadPixel() {
    if (pixelLoaded) return;
    pixelLoaded = true;
    // Pixel ID set inline so meta-pixel.js skips the /api/meta-config round trip.
    window.META_PIXEL_ID = window.META_PIXEL_ID || '914276838392424';
    load('/assets/meta-pixel.js?v=914276838392424');
  }
  if (/\/(thank-you|contact)(\.html)?\/?$/i.test(location.pathname)) {
    loadPixel();
  } else {
    ['pointerdown', 'keydown', 'scroll', 'touchstart'].forEach(function (ev) {
      window.addEventListener(ev, loadPixel, { once: true, passive: true });
    });
    // Fire PageView right after the load event (not 3.5s later) so quick visitors from ads still count
    // as landing page views. It still runs after first paint, so it doesn't slow rendering.
    var afterLoad = function () {
      var idle = window.requestIdleCallback || function (cb) { return setTimeout(cb, 1); };
      idle(loadPixel, { timeout: 1000 });
    };
    if (document.readyState === 'complete') afterLoad();
    else window.addEventListener('load', afterLoad);
  }
})();
