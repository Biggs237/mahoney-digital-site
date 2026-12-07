/**
 * Google Ads conversion tracking for mahoneydigital.net (account 1002106237).
 *
 * Primary conversion: lead form success. Fires only on /thank-you, the page FormSubmit
 * sends visitors to after a successful contact or Free Website Check submit.
 * Never fires on a button click.
 * Secondary conversion: clicks on tel:+17405308790 links.
 *
 * Values come from Google Ads (Goals, Conversions, the action, Tag setup).
 * An empty label turns that conversion off. Without a valid AW_ID this file does nothing.
 *
 * Google Analytics 4 (property "Mahoney Digital", stream mahoneydigital.net): the same gtag.js
 * loader also configures GA4_ID below. GA4 gets page views on every page and a generate_lead event
 * on /thank-you. Set GA4_ID to "" to turn GA4 off. Add ?debug_mode=1 to any URL to see that visit
 * in GA4 DebugView.
 */
(function () {
  "use strict";

  var AW_ID = "AW-18604912617";           // Conversion ID, same for both actions
  var LEAD_LABEL = "BCTWCOfkyMIdEOnfwadF";  // MD Website Lead Form Submit (id 7924232807)
  var PHONE_LABEL = "AgE-CITBzcIdEOnfwadF"; // MD Website Phone Click (id 7924310148)

  var GA4_ID = "G-8XJM37WSFE";            // GA4 measurement ID (single place to change it)

  var LEAD_PATH = /\/thank-you(\.html)?\/?$/i;
  var PHONE_HREF = /^tel:\+?1?7405308790$/;

  if (!/^AW-\d{6,15}$/.test(AW_ID)) return;
  if (window.__mdGadsBooted) return;
  window.__mdGadsBooted = true;

  window.dataLayer = window.dataLayer || [];
  window.gtag = window.gtag || function () { window.dataLayer.push(arguments); };
  var s = document.createElement("script");
  s.async = true;
  s.src = "https://www.googletagmanager.com/gtag/js?id=" + AW_ID;
  document.head.appendChild(s);
  window.gtag("js", new Date());
  window.gtag("config", AW_ID);

  var ga4On = /^G-[A-Z0-9]{6,12}$/.test(GA4_ID);
  var onLeadPage = LEAD_PATH.test(location.pathname);
  function configGa4() {
    if (!ga4On || window.__mdGa4Configured) return;
    window.__mdGa4Configured = true;
    var debug = /[?&]debug_mode=1(&|$)/.test(location.search);
    window.gtag("config", GA4_ID, debug ? { debug_mode: true } : {});
  }
  // GA4 is configured right away on /thank-you so the lead is never lost. Everywhere else it waits
  // until the page has finished loading and the browser is idle, so it adds no blocking time.
  if (onLeadPage) {
    configGa4();
  } else {
    var ga4Later = function () {
      var idle = window.requestIdleCallback || function (cb) { return setTimeout(cb, 1); };
      idle(configGa4, { timeout: 2000 });
    };
    if (document.readyState === "complete") ga4Later();
    else window.addEventListener("load", ga4Later);
  }

  function validLabel(l) { return typeof l === "string" && /^[A-Za-z0-9_-]{6,40}$/.test(l); }

  if (LEAD_PATH.test(location.pathname) && validLabel(LEAD_LABEL)) {
    var fired = false;
    try { fired = sessionStorage.getItem("md_gads_lead_fired") === "1"; } catch (e) {}
    if (!fired) {
      try { sessionStorage.setItem("md_gads_lead_fired", "1"); } catch (e) {}
      window.gtag("event", "conversion", { send_to: AW_ID + "/" + LEAD_LABEL, value: 1.0, currency: "USD" });
    }
  }

  // GA4 lead event: once per browser session on /thank-you, sent only to the GA4 property.
  if (ga4On && onLeadPage) {
    var ga4Fired = false;
    try { ga4Fired = sessionStorage.getItem("md_ga4_lead_fired") === "1"; } catch (e) {}
    if (!ga4Fired) {
      try { sessionStorage.setItem("md_ga4_lead_fired", "1"); } catch (e) {}
      window.gtag("event", "generate_lead", { send_to: GA4_ID });
    }
  }

  if (validLabel(PHONE_LABEL)) {
    document.addEventListener("click", function (ev) {
      var a = ev.target && ev.target.closest ? ev.target.closest("a[href^='tel:']") : null;
      if (!a) return;
      var href = (a.getAttribute("href") || "").replace(/[^\d+:a-z]/gi, "");
      if (!PHONE_HREF.test(href)) return;
      window.gtag("event", "conversion", { send_to: AW_ID + "/" + PHONE_LABEL, transport_type: "beacon" });
    }, true);
  }
})();
