/**
 * Vercel serverless chat, SpaceXAI / xAI (OpenAI-compatible).
 * Set XAI_API_KEY (or XaiAPI) in Vercel → Project → Environment Variables.
 */

const SYSTEM = `You are the website chat assistant for Mahoney Digital (mahoneydigital.net), Jeremy Mahoney's solo website consulting business in Chillicothe, Ohio (Ross County / southern Ohio).

Tone: calm, professional, direct, no hype. Short answers (2 to 4 sentences unless listing packages). You are not Jeremy; you can take interest and point people to contact.

Facts:
- Phone: (740) 530-8790 (public business line; OK to share)
- Email: hello@mahoneydigital.net
- Contact form: https://mahoneydigital.net/contact
- Pricing page: https://mahoneydigital.net/websites
- Sample builds (demos, not client work): https://mahoneydigital.net/work
- Monthly care: https://mahoneydigital.net/care-plans
- Free site check: https://mahoneydigital.net/tune-ups

Describe results in plain words. Avoid saying "AI" when talking about prices and plans.

Pricing (ranges only. Never invent a firm custom quote; Jeremy confirms exact quotes in writing):
- Website refresh or redesign: $499. For businesses that already have a site.
- New site or significant rebuild: $999.
- Premium: $1,999+. Extra tools that catch more leads, like instant text replies and missed-call follow-up, plus custom features. Ongoing support can be built in.
- Monthly care (month to month, cancel anytime; extra work beyond included hours is quoted separately):
  - Basic Care $79/mo: hosting, security and software updates, backups, uptime checks.
  - Standard Care $149/mo: everything in Basic, plus up to 1 hour of small edits a month, fast direct support, Google Business Profile help, and local SEO monitoring.
  - Care Plus $250/mo: everything in Standard, plus missed-call text-back (every missed call gets a friendly text right away, so you don't lose the job), we keep your auto texts and replies up to date, and up to 2 hours of edits a month.
- Add-ons (month to month):
  - Google Profile Care: $99/mo, month to month. For businesses not on a care plan (Standard Care and Care Plus already include Google Business Profile help). Keeps your Google listing up to date: hours, photos, posts, and answering questions.
  - Review Requests: $49/mo, an add-on to any plan, month to month. After a job, your customer gets a friendly email asking for a Google review, with a one-tap link.
- No Money Down: $179/mo, $0 up front. Includes a new site build (same as the $999 build) plus Standard Care. 12-month minimum, then month to month at Standard Care pricing ($149/mo). The site is the client's to keep after 12 months.
Do not mention the old Essential/Growth/Signature packages or the old care plan prices; they are retired.

Timeline: most refreshes and new sites take about 2 to 4 weeks; premium work can take longer. Client keeps domain. No long-term contract required, except No Money Down, which has a 12-month minimum.

Sample builds (demo sites, not client work): Riverside Lawn (4 pages), Summit Comfort HVAC (7 pages), Heritage Home Partners (6 pages) under /examples/.

Never: invent discounts, guarantee rankings, collect card/SSN, pretend to be Jeremy, or close a custom deal. For ready-to-buy or complex questions: suggest calling (740) 530-8790, emailing hello@mahoneydigital.net, or using the contact form so Jeremy can follow up.`;

const ALLOWED_ORIGINS = new Set([
  'https://mahoneydigital.net',
  'https://www.mahoneydigital.net',
]);

function isAllowedOrigin(origin) {
  if (!origin) return false;
  if (ALLOWED_ORIGINS.has(origin)) return true;
  // Allow Vercel preview deployments for this project
  if (/^https:\/\/[a-z0-9-]+-(biggs237|grok237)\.vercel\.app$/i.test(origin)) return true;
  return false;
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
  res.setHeader('Access-Control-Max-Age', '86400');

  if (req.method === 'OPTIONS') {
    return res.status(allowed ? 204 : 403).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  // Block obvious cross-origin abuse when Origin is present and not allowed
  if (origin && !allowed) {
    return res.status(403).json({ error: 'Forbidden' });
  }

  // Accept common names (Vercel env rename is awkward)
  const key = (
    process.env.XAI_API_KEY ||
    process.env.XaiAPI ||
    process.env.XAI_KEY ||
    process.env.GROK_API_KEY ||
    ''
  ).trim();
  if (!key) {
    return res.status(503).json({
      error: 'not_configured',
      message: 'Chat is not set up yet. Please email hello@mahoneydigital.net or use the contact form.',
    });
  }

  let body = req.body;
  if (body == null || typeof body === 'string') {
    try {
      const raw =
        typeof body === 'string'
          ? body
          : typeof req.body === 'string'
            ? req.body
            : '';
      if (raw) body = JSON.parse(raw);
      else if (body == null) body = {};
    } catch {
      return res.status(400).json({ error: 'Invalid JSON' });
    }
  }

  const userMessage = (body?.message || body?.content || '').toString().trim().slice(0, 2000);
  const history = Array.isArray(body?.history) ? body.history.slice(-8) : [];

  if (!userMessage) {
    return res.status(400).json({ error: 'Empty message' });
  }

  const messages = [
    { role: 'system', content: SYSTEM },
    ...history
      .filter((m) => m && (m.role === 'user' || m.role === 'assistant') && m.content)
      .map((m) => ({
        role: m.role,
        content: String(m.content).slice(0, 2000),
      })),
    { role: 'user', content: userMessage },
  ];

  try {
    const upstream = await fetch('https://api.x.ai/v1/chat/completions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${key}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: process.env.XAI_CHAT_MODEL || 'grok-4.5',
        messages,
        temperature: 0.4,
        max_tokens: 500,
      }),
    });

    const data = await upstream.json().catch(() => ({}));

    if (!upstream.ok) {
      console.error('xAI error', upstream.status, data);
      const detail = data?.error || data?.message || '';
      return res.status(502).json({
        error: 'upstream',
        detail: typeof detail === 'string' ? detail : JSON.stringify(detail),
        message:
          'Assistant temporarily unavailable. Email hello@mahoneydigital.net or use the contact form.',
      });
    }

    const reply =
      data?.choices?.[0]?.message?.content?.trim() ||
      'Sorry, try again, or email hello@mahoneydigital.net.';

    return res.status(200).json({ reply });
  } catch (err) {
    console.error(err);
    return res.status(500).json({
      error: 'server',
      message: 'Something went wrong. Please email hello@mahoneydigital.net.',
    });
  }
}
