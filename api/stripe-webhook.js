/**
 * Stripe webhook for Mahoney Digital payments.
 *
 * One alert per payment:
 *  - checkout.session.completed (when paid) and checkout.session.async_payment_succeeded
 *    alert for every Checkout payment, including the first month of a subscription.
 *  - invoice.paid alerts only for renewals. The first invoice of a subscription
 *    (billing_reason subscription_create) is skipped because the Checkout session
 *    already alerted. Before Oct 21, 2026 both fired, so one payment sent two alerts.
 * Source of truth is the signed Stripe event, not the /pay/thanks page.
 *
 * Alert: email from alerts@mahoneydigital.net to hello@mahoneydigital.net via Resend.
 *
 * Env:
 *  - STRIPE_WEBHOOK_SECRET  required (Vercel)
 *  - RESEND_API_KEY         required for the alert email. If missing, the event is
 *                           still acknowledged to Stripe and a warning is logged.
 *  - LEAD_NOTIFY_EMAIL      optional, override the alert recipient
 *  - LEAD_WEBHOOK_URL       optional Grok/Make hook after a paid event
 *  - STRIPE_SECRET_KEY      optional, used only to look up the customer name when the
 *                           event itself has no name
 */

import crypto from "node:crypto";

export const config = {
  api: { bodyParser: false },
};

const DEFAULT_EMAIL = "hello@mahoneydigital.net";
const ALERT_FROM = "Mahoney Digital Alerts <alerts@mahoneydigital.net>";

// metadata.package on the Stripe payment links -> human label.
// Current links (Oct 17, 2026 prices): refresh / rebuild / premium. Older links are deactivated.
const PACKAGE_LABELS = {
  refresh: "Website Refresh (half up front payment, $250)",
  rebuild: "New Site / Rebuild (half up front payment, $500)",
  premium: "Premium (half up front payment, $1,000)",
  essential: "Essential (old link, $725 payment)",
  growth: "Growth (old link, $1,325 payment)",
  signature: "Signature (old link, $2,425 payment)",
  basic: "Basic Care ($79/mo)",
  standard: "Standard Care ($149/mo)",
  local_search: "Local Search ($349/mo)",
  care_plus: "Care Plus ($250/mo)",
  no_money_down: "No Money Down ($179/mo)",
  google_profile_care: "Google Profile Care ($99/mo)",
  review_requests: "Review Requests ($49/mo)",
};

function packageLabel(key) {
  if (!key) return "-";
  return PACKAGE_LABELS[key] || key;
}

function readRawBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    req.on("data", (chunk) => chunks.push(Buffer.from(chunk)));
    req.on("end", () => resolve(Buffer.concat(chunks)));
    req.on("error", reject);
  });
}

function verifyStripeSignature(rawBody, header, secret) {
  if (!header || !secret) return null;
  const parts = Object.fromEntries(
    header.split(",").map((piece) => {
      const [k, ...rest] = piece.trim().split("=");
      return [k, rest.join("=")];
    })
  );
  const timestamp = parts.t;
  const expected = parts.v1;
  if (!timestamp || !expected) return null;

  const age = Math.abs(Date.now() / 1000 - Number(timestamp));
  if (!Number.isFinite(Number(timestamp)) || age > 300) return null;

  const signed = `${timestamp}.${rawBody.toString("utf8")}`;
  const digest = crypto.createHmac("sha256", secret).update(signed).digest("hex");

  const a = Buffer.from(digest, "utf8");
  const b = Buffer.from(expected, "utf8");
  if (a.length !== b.length) return null;
  if (!crypto.timingSafeEqual(a, b)) return null;
  return JSON.parse(rawBody.toString("utf8"));
}

function dollars(cents) {
  if (typeof cents !== "number") return "-";
  return `$${(cents / 100).toFixed(2)}`;
}

function clean(v) {
  return typeof v === "string" && v.trim() ? v.trim() : "";
}

// Business name from Checkout custom fields (key or label mentions business/company).
function businessFromCustomFields(obj) {
  for (const f of obj.custom_fields || []) {
    const tag = `${f.key || ""} ${f.label?.custom || ""}`.toLowerCase();
    if (/business|company|organization/.test(tag)) {
      const v = clean(f.text?.value) || clean(f.dropdown?.value) || clean(f.numeric?.value);
      if (v) return v;
    }
  }
  return "";
}

function firstCustomFieldText(obj) {
  for (const f of obj.custom_fields || []) {
    const v = clean(f.text?.value);
    if (v) return v;
  }
  return "";
}

async function fetchCustomer(id, key, fetchImpl) {
  if (!id || typeof id !== "string" || !key) return null;
  try {
    const r = await fetchImpl(`https://api.stripe.com/v1/customers/${encodeURIComponent(id)}`, {
      headers: { Authorization: `Bearer ${key}` },
    });
    if (!r.ok) return null;
    return await r.json();
  } catch {
    return null;
  }
}

// "Name (Business)", name, business, email, then "unknown customer".
export async function customerLabel(obj, { stripeKey = "", fetchImpl = fetch } = {}) {
  const custObj = obj.customer && typeof obj.customer === "object" ? obj.customer : null;
  let name =
    clean(obj.customer_details?.name) ||
    clean(obj.customer_name) ||
    clean(custObj?.name);
  let business = businessFromCustomFields(obj) || clean(obj.customer_details?.business_name) || clean(custObj?.business_name);
  let email =
    clean(obj.customer_details?.email) || clean(obj.customer_email) || clean(custObj?.email);
  if (!name && !business) {
    const looked = await fetchCustomer(obj.customer, stripeKey, fetchImpl);
    if (looked) {
      name = clean(looked.name) || clean(looked.business_name);
      email = email || clean(looked.email);
    }
  }
  if (!name && !business) business = firstCustomFieldText(obj);
  if (name && business && name.toLowerCase() !== business.toLowerCase()) return `${name} (${business})`;
  return name || business || email || "unknown customer";
}

// Decide whether this event should send an alert, so each payment alerts once.
export function alertKind(event) {
  const obj = event.data?.object || {};
  switch (event.type) {
    case "checkout.session.completed":
      // Delayed methods (bank debits) finish later via async_payment_succeeded.
      return obj.payment_status === "unpaid" ? null : "paid";
    case "checkout.session.async_payment_succeeded":
      return "paid";
    case "invoice.paid":
      // First invoice of a Checkout subscription is already covered by the session.
      return obj.billing_reason === "subscription_create" ? null : "paid";
    case "checkout.session.async_payment_failed":
    case "invoice.payment_failed":
      return "failed";
    default:
      return null;
  }
}

function formatPayment(event, who) {
  const obj = event.data?.object || {};
  const meta = obj.metadata || {};
  const amount = obj.amount_total ?? obj.amount_paid ?? obj.amount_due;
  return [
    `PAID EVENT: Mahoney Digital`,
    `Type: ${event.type}`,
    `Customer: ${who}`,
    `Package: ${packageLabel(meta.package || meta.plan)}`,
    `Kind: ${meta.kind || "-"}`,
    `Amount: ${dollars(amount)} ${obj.currency || "usd"}`,
    `Email: ${obj.customer_details?.email || obj.customer_email || "-"}`,
    `Name: ${obj.customer_details?.name || obj.customer_name || "-"}`,
    `Phone: ${obj.customer_details?.phone || "-"}`,
    `Session: ${obj.id || "-"}`,
    `Payment status: ${obj.payment_status || obj.status || "-"}`,
    `When: ${new Date().toISOString()}`,
  ].join("\n");
}

async function notifyResend(text, to, apiKey, subject, fetchImpl = fetch) {
  const res = await fetchImpl("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: ALERT_FROM,
      to: [to],
      subject,
      text,
    }),
  });
  if (!res.ok) throw new Error(`resend ${res.status} ${await res.text()}`);
}

async function notifyWebhook(payload, url, fetchImpl = fetch) {
  const res = await fetchImpl(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error(`webhook ${res.status}`);
}

export default async function handler(req, res, deps = {}) {
  const fetchImpl = deps.fetch || fetch;
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const secret = (process.env.STRIPE_WEBHOOK_SECRET || "").trim();
  if (!secret) {
    console.error("STRIPE_WEBHOOK_SECRET missing");
    return res.status(500).json({ error: "webhook_not_configured" });
  }

  let raw;
  try {
    raw = await readRawBody(req);
  } catch (err) {
    console.error("read body failed", err);
    return res.status(400).json({ error: "invalid_body" });
  }

  let event;
  try {
    event = verifyStripeSignature(raw, req.headers["stripe-signature"], secret);
  } catch (err) {
    console.error("signature parse failed", err);
    return res.status(400).json({ error: "invalid_payload" });
  }
  if (!event) {
    return res.status(400).json({ error: "invalid_signature" });
  }

  const handled = new Set([
    "checkout.session.completed",
    "checkout.session.async_payment_succeeded",
    "checkout.session.async_payment_failed",
    "invoice.paid",
    "invoice.payment_failed",
  ]);
  if (!handled.has(event.type)) {
    return res.status(200).json({ received: true, ignored: event.type });
  }

  const kind = alertKind(event);
  if (!kind) {
    console.log("[stripe webhook] no alert", JSON.stringify({ type: event.type, id: event.id }));
    return res.status(200).json({ received: true, alert: "skipped" });
  }

  const obj = event.data?.object || {};
  const who = await customerLabel(obj, {
    stripeKey: (process.env.STRIPE_SECRET_KEY || "").trim(),
    fetchImpl,
  });
  const text = formatPayment(event, who);
  const subject = kind === "failed" ? `Payment failed: ${who}` : `Payment received: ${who}`;
  const results = {};
  const notifyEmail = (process.env.LEAD_NOTIFY_EMAIL || DEFAULT_EMAIL).trim();
  const resendKey = (process.env.RESEND_API_KEY || "").trim();
  const extraHook = (process.env.LEAD_WEBHOOK_URL || "").trim();

  if (!resendKey) {
    console.warn("RESEND_API_KEY missing: payment alert email not sent");
    results.email = "skipped";
  } else {
    try {
      await notifyResend(text, notifyEmail, resendKey, subject, fetchImpl);
      results.email = "resend";
    } catch (err) {
      console.error("payment alert email failed:", err.message);
      results.email = "fail";
    }
  }

  if (extraHook) {
    try {
      await notifyWebhook(
        {
          source: "stripe-webhook",
          type: event.type,
          id: event.id,
          object: event.data?.object || {},
        },
        extraHook,
        fetchImpl
      );
      results.webhook = "ok";
    } catch (err) {
      console.error("forward webhook failed", err);
      results.webhook = "fail";
    }
  }

  console.log("[stripe webhook]", JSON.stringify({ type: event.type, id: event.id, results }));
  return res.status(200).json({ received: true, notify: results });
}
