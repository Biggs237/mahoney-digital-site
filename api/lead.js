/**
 * Soft-book / Instant Lead capture + owner notify.
 *
 * Alert: email from alerts@mahoneydigital.net to hello@mahoneydigital.net via Resend.
 *
 * Env (Vercel > Settings > Environment Variables):
 *  - RESEND_API_KEY       required for the alert email. If missing, the lead is
 *                         still accepted and a warning is logged.
 *  - LEAD_NOTIFY_EMAIL    optional, override the alert recipient
 *  - LEAD_WEBHOOK_URL     optional, Make/Zapier/custom webhook
 *  - TELEGRAM_BOT_TOKEN + TELEGRAM_ALLOWED_USER_ID  optional Telegram DM
 */

const DEFAULT_EMAIL = 'hello@mahoneydigital.net';
const ALERT_FROM = 'Mahoney Digital Alerts <alerts@mahoneydigital.net>';

const ALLOWED_ORIGINS = new Set([
  'https://mahoneydigital.net',
  'https://www.mahoneydigital.net',
]);

function isAllowedOrigin(origin) {
  if (!origin) return false;
  if (ALLOWED_ORIGINS.has(origin)) return true;
  if (/^https:\/\/[a-z0-9-]+-biggs237\.vercel\.app$/i.test(origin)) return true;
  return false;
}

function formatLeadText(lead) {
  return [
    'SOFT-BOOK LEAD: Mahoney Digital',
    `Name: ${lead.name || '-'}`,
    `Phone: ${lead.phone}`,
    `Windows: ${lead.windows || '-'}`,
    `Intent: ${lead.intent || '-'}`,
    `Page: ${lead.page || '-'}`,
    `When: ${lead.at}`,
  ].join('\n');
}

async function notifyResend(lead, to, apiKey) {
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from: ALERT_FROM,
      to: [to],
      subject: `Soft-book: ${lead.name || 'Lead'} · ${lead.phone}`,
      text: formatLeadText(lead),
    }),
  });
  if (!res.ok) {
    const t = await res.text();
    throw new Error(`resend ${res.status} ${t}`);
  }
}

async function notifyTelegram(lead, token, chatId) {
  const text = formatLeadText(lead);
  const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      chat_id: chatId,
      text,
      disable_web_page_preview: true,
    }),
  });
  if (!res.ok) {
    const t = await res.text();
    throw new Error(`telegram ${res.status} ${t}`);
  }
}

async function notifyWebhook(lead, url) {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(lead),
  });
  if (!res.ok) throw new Error(`webhook ${res.status}`);
}

export default async function handler(req, res) {
  const origin = req.headers.origin || '';
  const allowed = isAllowedOrigin(origin);

  if (allowed) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
  }
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(allowed ? 204 : 403).end();
  }
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }
  if (origin && !allowed) {
    return res.status(403).json({ error: 'Forbidden' });
  }

  let body = req.body;
  if (typeof body === 'string') {
    try {
      body = JSON.parse(body);
    } catch {
      return res.status(400).json({ error: 'Invalid JSON' });
    }
  }
  body = body || {};

  const lead = {
    name: String(body.name || '').slice(0, 120),
    phone: String(body.phone || '').slice(0, 40),
    windows: String(body.windows || '').slice(0, 240),
    intent: String(body.intent || body.message || '').slice(0, 500),
    page: String(body.page || '').slice(0, 300),
    source: 'site-chat-softbook',
    at: new Date().toISOString(),
  };

  if (!lead.phone || lead.phone.replace(/\D/g, '').length < 10) {
    return res.status(400).json({ error: 'phone_required' });
  }

  const results = {};
  const notifyEmail = (process.env.LEAD_NOTIFY_EMAIL || DEFAULT_EMAIL).trim();
  const webhook = (process.env.LEAD_WEBHOOK_URL || '').trim();
  const resendKey = (process.env.RESEND_API_KEY || '').trim();
  const tgToken = (process.env.TELEGRAM_BOT_TOKEN || '').trim();
  const tgChat = (process.env.TELEGRAM_ALLOWED_USER_ID || '').trim();

  // 1) Email alert via Resend
  if (!resendKey) {
    console.warn('RESEND_API_KEY missing: lead alert email not sent');
    results.email = 'skipped';
  } else {
    try {
      await notifyResend(lead, notifyEmail, resendKey);
      results.email = 'resend';
    } catch (err) {
      console.error('lead alert email failed:', err.message);
      results.email = 'fail';
    }
  }

  // 2) Optional Telegram
  if (tgToken && tgChat) {
    try {
      await notifyTelegram(lead, tgToken, tgChat);
      results.telegram = 'ok';
    } catch (err) {
      console.error('telegram failed', err);
      results.telegram = 'fail';
    }
  }

  // 3) Optional custom webhook
  if (webhook) {
    try {
      await notifyWebhook(lead, webhook);
      results.webhook = 'ok';
    } catch (err) {
      console.error('webhook failed', err);
      results.webhook = 'fail';
    }
  }

  console.log('lead received', JSON.stringify(results));

  return res.status(200).json({
    ok: true,
    message:
      'Got it, soft-booked. Jeremy will confirm during business hours (Mon to Fri, 8 to 5).',
    notify: results,
  });
}
