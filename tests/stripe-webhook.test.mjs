// Run: node --test tests/  (mocks Resend, sends no email)
import test from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import { Readable } from "node:stream";
import handler, { customerLabel, alertKind } from "../api/stripe-webhook.js";

const SECRET = "whsec_test";
process.env.STRIPE_WEBHOOK_SECRET = SECRET;
process.env.RESEND_API_KEY = "re_test";
delete process.env.LEAD_WEBHOOK_URL;
delete process.env.STRIPE_SECRET_KEY;

function call(event, { sig } = {}) {
  const body = JSON.stringify(event);
  const t = Math.floor(Date.now() / 1000);
  const v1 = crypto.createHmac("sha256", SECRET).update(`${t}.${body}`).digest("hex");
  const req = Readable.from([Buffer.from(body)]);
  req.method = "POST";
  req.headers = { "stripe-signature": sig ?? `t=${t},v1=${v1}` };
  const sent = [];
  const fakeFetch = async (url, opts) => {
    assert.equal(url, "https://api.resend.com/emails");
    sent.push(JSON.parse(opts.body));
    return { ok: true, text: async () => "" };
  };
  return new Promise((resolve) => {
    const res = { code: 0, status(c) { this.code = c; return this; }, json(b) { resolve({ code: this.code, body: b, sent }); } };
    handler(req, res, { fetch: fakeFetch });
  });
}

// Tod's real event shapes from Oct 21, 2026 (trimmed).
const session = { type: "checkout.session.completed", id: "evt_1", data: { object: { id: "cs_live_x", mode: "subscription", payment_status: "paid", amount_total: 34900, currency: "usd", customer: "cus_x", customer_details: { name: "TOD A COMBS", email: "t@example.com" }, metadata: { plan: "local_search" }, custom_fields: [] } } };
const firstInvoice = { type: "invoice.paid", id: "evt_2", data: { object: { id: "in_x", billing_reason: "subscription_create", amount_paid: 34900, customer_name: "TOD A COMBS", metadata: {} } } };
const renewal = { type: "invoice.paid", id: "evt_3", data: { object: { id: "in_y", billing_reason: "subscription_cycle", amount_paid: 34900, customer_name: "TOD A COMBS", customer_email: "t@example.com", metadata: {} } } };

test("subscription checkout sends exactly one alert across session + first invoice", async () => {
  const a = await call(session);
  const b = await call(firstInvoice);
  assert.equal(a.code, 200); assert.equal(b.code, 200);
  assert.equal(a.sent.length + b.sent.length, 1);
  assert.equal(a.sent[0].subject, "Payment received: TOD A COMBS");
  assert.equal(a.sent[0].to[0], "hello@mahoneydigital.net");
  assert.match(a.sent[0].text, /Local Search \(\$349\/mo\)/);
  assert.doesNotMatch(a.sent[0].text + a.sent[0].subject, /deposit/i);
});

test("renewal invoice alerts once", async () => {
  const r = await call(renewal);
  assert.equal(r.sent.length, 1);
  assert.equal(r.sent[0].subject, "Payment received: TOD A COMBS");
});

test("one-time deposit link session still alerts with payment wording", async () => {
  const ev = { type: "checkout.session.completed", id: "e", data: { object: { mode: "payment", payment_status: "paid", amount_total: 25000, customer_details: { name: "Jane Roe", email: "j@example.com" }, metadata: { package: "refresh" } } } };
  const r = await call(ev);
  assert.equal(r.sent.length, 1);
  assert.match(r.sent[0].text, /half up front payment/);
  assert.doesNotMatch(r.sent[0].text, /deposit/i);
});

test("unpaid async session does not alert; async success does", async () => {
  const o = { payment_status: "unpaid", customer_details: { email: "a@example.com" } };
  assert.equal((await call({ type: "checkout.session.completed", id: "a", data: { object: o } })).sent.length, 0);
  const s = await call({ type: "checkout.session.async_payment_succeeded", id: "b", data: { object: { ...o, payment_status: "paid" } } });
  assert.equal(s.sent.length, 1);
  assert.equal(s.sent[0].subject, "Payment received: a@example.com");
});

test("failed payment subject", async () => {
  const r = await call({ type: "invoice.payment_failed", id: "f", data: { object: { customer_name: "Bob" } } });
  assert.equal(r.sent[0].subject, "Payment failed: Bob");
});

test("name fallbacks", async () => {
  assert.equal(await customerLabel({ customer_details: { name: "Ann" }, custom_fields: [{ key: "businessname", text: { value: "Ann's Bakery" } }] }), "Ann (Ann's Bakery)");
  assert.equal(await customerLabel({ custom_fields: [{ key: "company", label: { custom: "Company" }, text: { value: "Acme" } }] }), "Acme");
  assert.equal(await customerLabel({ customer: { object: "customer", name: "Cust Obj" } }), "Cust Obj");
  assert.equal(await customerLabel({ customer_details: { email: "e@example.com" } }), "e@example.com");
  assert.equal(await customerLabel({}), "unknown customer");
  const looked = await customerLabel({ customer: "cus_1" }, { stripeKey: "sk", fetchImpl: async () => ({ ok: true, json: async () => ({ name: "Looked Up" }) }) });
  assert.equal(looked, "Looked Up");
});

test("bad signature gets 400 and no email", async () => {
  const r = await call(session, { sig: "t=1,v1=bad" });
  assert.equal(r.code, 400); assert.equal(r.sent.length, 0);
});

test("alertKind table", () => {
  assert.equal(alertKind(firstInvoice), null);
  assert.equal(alertKind(session), "paid");
  assert.equal(alertKind({ type: "customer.created", data: { object: {} } }), null);
});
