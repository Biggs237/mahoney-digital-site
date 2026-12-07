/**
 * Mahoney Digital site chat widget.
 * - Local FAQ first (works without XAI_API_KEY)
 * - Optional /api/chat (xAI) when configured
 * - Soft-book only on explicit book intent → /api/lead + ntfy
 */
(function () {
  const EMAIL = 'hello@mahoneydigital.net';
  const PHONE = '(740) 530-8790';

  const FAQ = [
    {
      keys: [
        'price',
        'cost',
        'how much',
        'pricing',
        'package',
        'essential',
        'growth',
        'signature',
        'refresh',
        'rebuild',
        'premium',
        'quote',
      ],
      answer:
        'Price ranges (we confirm your exact quote in writing):\n\n• Website refresh or redesign: $499\n• New site or major rebuild: $999\n• Premium (extra tools that catch more leads, like instant text replies and missed-call follow-up, plus custom features): $1,999+\n• No Money Down: $179/mo, $0 up front (new site plus Standard Care, 12-month minimum)\n• Monthly care: Basic $79/mo, Standard $149/mo, Care Plus $250/mo\n\nDetails: mahoneydigital.net/websites\n\nWant a callback? Tap “Book a call” or say book a call.',
    },
    {
      keys: ['website', 'web site', 'site build', 'build a site', 'new site', 'redesign', 'what do you', 'services', 'offer', 'help with', 'what can you'],
      answer:
        'Mahoney Digital builds websites that bring in calls for local service businesses.\n\n• Website refresh or redesign: $499\n• New site or major rebuild: $999\n• Premium with extra lead tools and custom features: $1,999+\n• No Money Down: $179/mo, $0 up front\n• Monthly care: $79, $149, or $250 a month\n• Free site check for an existing site\n\nBrowse: mahoneydigital.net/websites · mahoneydigital.net/ai-services',
    },
    {
      keys: ['tune', 'tune-up', 'fix', 'slow', 'mobile'],
      answer:
        'Already have a site? Start with the free site check at mahoneydigital.net/tune-ups. If it needs work, a refresh or redesign runs $499.',
    },
    {
      keys: ['no money down', 'nothing up front', 'nothing down', '$0 down', 'zero down', 'financing', 'payment plan'],
      answer:
        'No Money Down: $179/mo, $0 up front. You get a new site build (the same as the $999 build) plus Standard Care. 12-month minimum, then month to month at Standard Care pricing ($149/mo). The site is yours to keep after 12 months.\n\nMore: mahoneydigital.net/care-plans#no-money-down',
    },
    {
      keys: ['google profile', 'google business profile', 'google listing', 'gbp', 'google my business', 'reviews', 'review requests', 'google review', 'google reviews'],
      answer:
        '• Google Profile Care: $99/mo, month to month. For businesses not on a care plan (Standard Care and Care Plus already include Google Business Profile help). Keeps your Google listing up to date: hours, photos, posts, and answering questions.\n• Review Requests: $49/mo, an add-on to any plan, month to month. After a job, your customer gets a friendly email asking for a Google review, with a one-tap link.\n\nMore: mahoneydigital.net/care-plans#add-ons',
    },
    {
      keys: ['care', 'support', 'monthly', 'maintenance', 'hosting plan', 'retainer'],
      answer:
        'Monthly care, month to month, cancel anytime:\n\n• Basic Care $79/mo: hosting, security and software updates, backups, uptime checks\n• Standard Care $149/mo: everything in Basic, plus up to 1 hour of small edits a month, fast direct support, Google Business Profile help, and local SEO monitoring\n• Care Plus $250/mo: everything in Standard, plus missed-call text-back (every missed call gets a friendly text right away, so you don\'t lose the job), we keep your auto texts and replies up to date, and up to 2 hours of edits a month\n\nExtra work beyond the included hours is quoted separately.\n\nAdd-ons: Google Profile Care $99/mo (for businesses not on a care plan) and Review Requests $49/mo (add it to any plan).\n\nMore: mahoneydigital.net/care-plans',
    },
    {
      keys: ['example', 'demo', 'work', 'portfolio', 'sample', 'riverside', 'summit', 'heritage'],
      answer:
        'Sample builds (demo sites, not client work): mahoneydigital.net/work\n\n• Riverside Lawn: 4 pages\n• Summit Comfort HVAC: 7 pages\n• Heritage Home Partners: 6 pages',
    },
    {
      keys: ['hours', 'open', 'when are you', 'business hours'],
      answer:
        'The owner is typically available Mon to Fri, 8am to 5pm (Chillicothe / eastern time). This chat can soft-book a call anytime. Calls are confirmed during business hours.',
    },
    {
      keys: ['contact', 'email', 'reach', 'phone number', 'call you'],
      answer:
        'Call ' + PHONE + ', email hello@mahoneydigital.net, or use mahoneydigital.net/contact.\n\nOr soft-book here: say “book a call.”',
    },
    {
      keys: ['where', 'location', 'chillicothe', 'ohio', 'area', 'ross', 'serve'],
      answer:
        'Mahoney Digital is based in Chillicothe, Ohio, and serves Ross County, southern Ohio, and similar local service businesses (remote-friendly for many projects).',
    },
    {
      keys: ['how long', 'timeline', 'weeks', 'fast', 'how soon'],
      answer:
        'Most refreshes and new sites take about 2 to 4 weeks. Premium work with extra tools or custom features can take longer.',
    },
    {
      keys: ['ai', 'chatbot', 'bot', 'agent', 'profitagent', 'after hours', 'lead response'],
      answer:
        'Websites are the core. Extra tools that catch more leads, like instant text replies and after-hours soft-booking, are part of the Premium tier ($1,999+). See mahoneydigital.net/ai-services.\n\nThis chat answers questions and can soft-book a call with the owner. It does not hard-lock a calendar.',
    },
    {
      keys: ['seo', 'google', 'rank', 'search'],
      answer:
        'We do solid on-page and local SEO setup (especially on new sites and with monthly care). We don’t promise “#1 on Google.” The owner can discuss what fits your shop on a short call.',
    },
    {
      keys: ['facebook', 'ads', 'marketing', 'traffic'],
      answer:
        'We focus on the website and conversion (clear contact, mobile, optional lead chat). Ads and Facebook boosts can send traffic. The site’s job is to turn visits into calls and soft-books. Happy to talk fit on a call.',
    },
    {
      keys: ['veteran', 'military'],
      answer:
        'Mahoney Digital is veteran-owned, based in Chillicothe. Glad to help local shops with straightforward web work.',
    },
  ];

  function extractPhone(text) {
    const m = text.match(/(?:\+?1[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}/);
    return m ? m[0] : '';
  }

  function looksLikeName(text) {
    const t = text.trim();
    if (t.length < 2 || t.length > 60) return false;
    if (extractPhone(t)) return false;
    if (/\d{3}/.test(t)) return false;
    if (/\b(yes|no|ok|thanks|thank|hi|hello|hey)\b/i.test(t) && t.split(/\s+/).length < 2)
      return false;
    return /^[a-zA-Z][a-zA-Z\s.'-]{1,58}$/.test(t);
  }

  /** Soft nudge only, does NOT start soft-book by itself */
  function isBuyingIntent(text) {
    const q = text.toLowerCase();
    return /price|cost|how much|package|website|site|quote|proposal|interested|hire|build|need a site|want a site|get a site/.test(
      q,
    );
  }

  /** Only these start the name/phone/windows flow */
  function wantsSoftBook(text) {
    return /soft-?book|book a call|schedule a call|call with the owner|talk to the owner|hire you|get started|i want to book|set up a call|request a call|callback|call me back/i.test(
      text,
    );
  }

  function localAnswer(text) {
    const q = text.toLowerCase();
    let best = null;
    let bestLen = 0;
    for (const item of FAQ) {
      for (const k of item.keys) {
        if (q.includes(k) && k.length >= bestLen) {
          best = item.answer;
          bestLen = k.length;
        }
      }
    }
    if (best) return best;
    return (
      'I can help with:\n• Pricing ranges\n• Monthly care & free site checks\n• Sample builds\n• Soft-booking a call with the owner\n\nTry a chip below, or ask a specific question. Call ' + PHONE + ' or email ' +
      EMAIL +
      ' · mahoneydigital.net/contact'
    );
  }

  function el(tag, cls, html) {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (html != null) n.innerHTML = html;
    return n;
  }

  function init() {
    if (document.getElementById('md-chat-root')) return;

    const root = el('div', 'md-chat-root');
    root.id = 'md-chat-root';

    const fab = el('button', 'md-chat-fab', '<i class="fas fa-comment-dots" aria-hidden="true"></i>');
    fab.type = 'button';
    fab.setAttribute('aria-label', 'Open chat');
    fab.setAttribute('aria-expanded', 'false');
    fab.setAttribute('aria-controls', 'md-chat-panel');

    const panel = el('div', 'md-chat-panel');
    panel.id = 'md-chat-panel';
    panel.hidden = true;
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-label', 'Mahoney Digital chat');

    panel.innerHTML =
      '<div class="md-chat-header">' +
      '<div><h2>Mahoney Digital</h2><p>Quick answers · soft-book a call · ' +
      EMAIL +
      '</p></div>' +
      '<button type="button" class="md-chat-close" aria-label="Close chat">&times;</button>' +
      '</div>' +
      '<div class="md-chat-messages" id="md-chat-messages"></div>' +
      '<div class="md-chat-chips" id="md-chat-chips"></div>' +
      '<form class="md-chat-form" id="md-chat-form">' +
      '<input type="text" id="md-chat-input" placeholder="Ask about websites, pricing…" autocomplete="off" maxlength="2000" />' +
      '<button type="submit" id="md-chat-send">Send</button>' +
      '</form>';

    root.appendChild(panel);
    root.appendChild(fab);
    document.body.appendChild(root);

    const messagesEl = panel.querySelector('#md-chat-messages');
    const form = panel.querySelector('#md-chat-form');
    const input = panel.querySelector('#md-chat-input');
    const sendBtn = panel.querySelector('#md-chat-send');
    const chipsEl = panel.querySelector('#md-chat-chips');
    const closeBtn = panel.querySelector('.md-chat-close');

    const history = [];
    let busy = false;
    let welcomed = false;

    const lead = { name: '', phone: '', windows: '', intent: '' };
    let softStep = null;

    function addBubble(role, text) {
      const b = el('div', 'md-chat-bubble ' + (role === 'user' ? 'user' : 'bot'));
      b.textContent = text;
      messagesEl.appendChild(b);
      messagesEl.scrollTop = messagesEl.scrollHeight;
    }

    async function submitLead() {
      try {
        await fetch('/api/lead', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: lead.name,
            phone: lead.phone,
            windows: lead.windows,
            intent: lead.intent,
            page: location.pathname,
          }),
        });
      } catch {
        /* still confirm to user */
      }
      try {
        const prev = JSON.parse(localStorage.getItem('md-softbook-leads') || '[]');
        prev.unshift({
          ...lead,
          at: new Date().toISOString(),
          page: location.pathname,
        });
        localStorage.setItem('md-softbook-leads', JSON.stringify(prev.slice(0, 20)));
      } catch {
        /* ignore */
      }
    }

    function startSoftBook(seedIntent) {
      if (seedIntent) lead.intent = seedIntent;
      if (!lead.name) {
        softStep = 'name';
        return 'Happy to soft-book a short call with the owner (no hard calendar lock). What’s your name?';
      }
      if (!lead.phone) {
        softStep = 'phone';
        return 'Thanks' + (lead.name ? ', ' + lead.name : '') + '. What’s the best phone number to reach you?';
      }
      if (!lead.windows) {
        softStep = 'windows';
        return 'Got it. Two time windows that work this week? (e.g. “Tue afternoon or Wed morning”)';
      }
      return null;
    }

    async function handleSoftBook(text) {
      if (softStep === 'name') {
        if (!looksLikeName(text) && text.trim().split(/\s+/).length > 4) {
          const p = extractPhone(text);
          if (p) {
            lead.phone = p;
            softStep = lead.windows ? null : 'windows';
            if (!lead.windows) {
              return 'Thanks. Two time windows that work this week? (day + morning/afternoon)';
            }
          }
        }
        lead.name = text.trim().slice(0, 80);
        softStep = 'phone';
        return 'Thanks, ' + lead.name + '. Best phone number?';
      }
      if (softStep === 'phone') {
        const p = extractPhone(text);
        if (!p) {
          return 'I need a 10-digit phone number so the owner can confirm. What’s the best number?';
        }
        lead.phone = p;
        softStep = 'windows';
        return 'Perfect. Two preferred time windows this week? (e.g. “Mon morning or Thu after 2”)';
      }
      if (softStep === 'windows') {
        lead.windows = text.trim().slice(0, 200);
        softStep = 'done';
        await submitLead();
        return (
          'Soft-booked. I’ve logged:\n• ' +
          (lead.name || 'n/a') +
          '\n• ' +
          lead.phone +
          '\n• ' +
          lead.windows +
          '\n\nThe owner will confirm during business hours (Mon to Fri, 8 to 5). You can also email ' +
          EMAIL +
          '.'
        );
      }
      return null;
    }

    function openPanel() {
      panel.hidden = false;
      fab.setAttribute('aria-expanded', 'true');
      if (!welcomed) {
        welcomed = true;
        addBubble(
          'bot',
          'Hi! Ask me about pricing, monthly care, or sample builds. When you’re ready, tap “Book a call” to soft-book time with the owner.\n\nEmail: ' +
            EMAIL +
            ' · mahoneydigital.net/contact',
        );
      }
      setTimeout(() => input.focus(), 50);
    }

    function closePanel() {
      panel.hidden = true;
      fab.setAttribute('aria-expanded', 'false');
    }

    fab.addEventListener('click', () => {
      if (panel.hidden) openPanel();
      else closePanel();
    });
    closeBtn.addEventListener('click', closePanel);

    ['Pricing', 'Packages', 'Monthly care', 'Demos', 'Book a call'].forEach((label) => {
      const chip = el('button', 'md-chat-chip');
      chip.type = 'button';
      chip.textContent = label;
      chip.addEventListener('click', () => {
        input.value =
          label === 'Book a call'
            ? 'I want to soft-book a call with the owner'
            : label === 'Monthly care'
              ? 'Tell me about monthly care'
              : label === 'Packages'
                ? 'What website packages do you offer?'
                : label === 'Demos'
                  ? 'Show me demo examples'
                  : 'How much does a website cost?';
        form.requestSubmit();
      });
      chipsEl.appendChild(chip);
    });

    async function replyTo(text) {
      addBubble('user', text);
      history.push({ role: 'user', content: text });
      busy = true;
      sendBtn.disabled = true;
      const typing = el('div', 'md-chat-typing');
      typing.textContent = 'Thinking…';
      messagesEl.appendChild(typing);
      messagesEl.scrollTop = messagesEl.scrollHeight;

      let answer = null;

      if (softStep && softStep !== 'done') {
        answer = await handleSoftBook(text);
      } else {
        const phoneInMsg = extractPhone(text);
        const bookNow = wantsSoftBook(text);

        if (phoneInMsg && !lead.phone && bookNow) {
          lead.phone = phoneInMsg;
          lead.intent = lead.intent || text;
          if (!lead.name) {
            softStep = 'name';
            answer = 'Thanks, I have your number. What’s your name so the owner can soft-book a follow-up?';
          } else if (!lead.windows) {
            softStep = 'windows';
            answer = 'Got your number. Two time windows that work this week?';
          }
        } else if (bookNow) {
          lead.intent = text;
          answer = startSoftBook(text);
        }
      }

      if (!answer) {
        answer = localAnswer(text);
        try {
          const res = await fetch('/api/chat', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              message: text,
              history: history.slice(0, -1),
            }),
          });
          const data = await res.json().catch(() => ({}));
          if (res.ok && data.reply && String(data.reply).trim()) {
            answer = String(data.reply).trim();
          }
        } catch {
          /* keep localAnswer */
        }

        if (
          softStep !== 'done' &&
          !lead.phone &&
          isBuyingIntent(text) &&
          !/book a call|soft-book|phone number/i.test(answer)
        ) {
          answer +=
            '\n\nWant the owner to call you? Tap “Book a call” or say book a call.';
        }
      }

      typing.remove();
      addBubble('bot', answer);
      history.push({ role: 'assistant', content: answer });
      if (history.length > 16) history.splice(0, history.length - 16);
      busy = false;
      sendBtn.disabled = false;
    }

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      if (busy) return;
      const text = (input.value || '').trim();
      if (!text) return;
      input.value = '';
      replyTo(text);
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
