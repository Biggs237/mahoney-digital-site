"""Rebuild the main Mahoney Digital pages: blog pages from tools/blog-posts/, then the shared
head/nav/footer/tail partials on every page listed in PAGES. Run: python3 tools/build.py
Idempotent: regions are delimited with <!-- md:xxx --> ... <!-- /md:xxx --> markers."""
import re, os, sys
sys.path.insert(0, os.path.dirname(__file__))
import partials as P
import schema as S

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'site')

PAGES = {
 'index.html': ('/', '/', 'Chillicothe Web Design for Service Businesses | Mahoney Digital',
    'Ohio web design for contractors, trades, and local shops in Chillicothe, Ross County, and Columbus. Refreshes from $499. Veteran-owned. Call (740) 530-8790.', {}),
 'websites/index.html': ('/websites', '/websites', 'Chillicothe Website Pricing | Refresh from $499 | Mahoney Digital',
    'Website refresh from $499, new site $999, or Premium from $1,999. For contractors and shops in Chillicothe, Ross County, Columbus, and southern Ohio.', {}),
 'tune-ups/index.html': ('/tune-ups', '/tune-ups', 'Free Website Check | Chillicothe &amp; Ross County | Mahoney Digital',
    'Free website check for businesses in Chillicothe and Ross County, Ohio. Find out what is slowing your site down and costing you calls, and how to fix it.', {}),
 'care-plans/index.html': ('/care-plans', '/care-plans', 'Monthly Website Care in Chillicothe | From $79/mo | Mahoney Digital',
    'Basic Care $79, Standard Care $149, Care Plus $250, or Local Search $349 a month. Or a new site with No Money Down for $179/mo. Month to month. Based in Chillicothe.', {}),
 'care-add-ons/index.html': ('/care-add-ons', '/care-plans', 'Google Profile Care and Review Requests | Chillicothe | Mahoney Digital',
    'Month to month add-ons for Ohio businesses: Google Profile Care $99 and Review Requests $49. No long contract. Veteran-owned, Chillicothe, Ohio.', {}),
 'local-search/index.html': ('/local-search', '/care-plans', 'Local Search for Chillicothe Businesses | $349/mo | Mahoney Digital',
    'Local Search is $349 a month with no setup fee. Everything in Standard Care, plus active work on your Google profile and local listings. Month to month. Serving Chillicothe, Ross County, Columbus, and southern Ohio.', {}),
 'plans/which-plan.html': ('/plans/which-plan', '/care-plans', 'Which Monthly Care Plan Fits You? | Mahoney Digital',
    'Five quick questions to help you pick a monthly website care plan: Basic Care $79, Standard Care $149, or Care Plus $250 a month.', {}),
 'ai-services/index.html': ('/ai-services', '/ai-services', 'Lead Tools for Chillicothe Service Businesses | Mahoney Digital',
    'Missed-call follow-up, site chat, and steady lead recovery, built into Premium sites from $1,999. For contractors and shops in Chillicothe, Columbus, and southern Ohio.', {}),
 'work/index.html': ('/work', '/work', 'Sample Websites | Chillicothe Web Design | Mahoney Digital',
    'Demo websites for lawn care, HVAC, and remodeling businesses, built by Mahoney Digital to show what your site could look like. Demos, not client work.', {}),
 'contact/index.html': ('/contact', None, 'Contact a Chillicothe Web Designer | Mahoney Digital',
    'Get in touch with Mahoney Digital in Chillicothe, Ohio. Call (740) 530-8790, email hello@mahoneydigital.net, or send a message. I usually reply within one business day.', {'pixel': True}),
 'tech-help/index.html': ('/tech-help', None, 'Tech Help in Chillicothe &amp; Ross County | Mahoney Digital',
    'Patient tech setup and troubleshooting in Chillicothe and Ross County. Computers, phones, WiFi, email, printers, and common apps, in plain English.', {}),
 'google-business-profile-help-chillicothe/index.html': ('/google-business-profile-help-chillicothe', None, 'Google Business Profile Help Chillicothe | Mahoney Digital',
    'Google Business Profile help for Chillicothe and Ross County businesses. Setup, fixes, photos, and updates from $99 a month. Call (740) 530-8790.', {}),
 'contractor-websites-chillicothe/index.html': ('/contractor-websites-chillicothe', None, 'Contractor Websites in Chillicothe, Ohio | Mahoney Digital',
    'Websites for contractors and trades in Chillicothe and Ross County. Refresh from $499, new site $999, or $179 a month, nothing down. Call (740) 530-8790.', {}),
 'blog/index.html': ('/blog', None, 'Blog | Website Tips for Ohio Businesses | Mahoney Digital',
    'Plain-English website tips from a Chillicothe web designer for contractors, trades, and local service businesses in Ross County, Columbus, and across Ohio.', {'extra': 'BLOG_INDEX'}),
 'privacy/index.html': ('/privacy', None, 'Privacy Policy | Mahoney Digital',
    'How Mahoney Digital collects, uses, and protects information from site visitors, contact form submissions, and chat requests.', {}),
 'pay/index.html': ('/pay', None, 'Pay Your Start Deposit | Mahoney Digital',
    'Pay the half up front deposit for a website refresh, new site or rebuild, or premium site after we agree on your project. Secure checkout through Stripe.', {'noindex': True}),
 'pay/thanks/index.html': ('/pay/thanks', None, 'Payment Received | Mahoney Digital',
    'Payment received. Stripe will email your receipt, and we will follow up with next steps within one business day.', {'noindex': True, 'canonical': False}),
 'thank-you.html': ('/thank-you', None, 'Message Sent | Mahoney Digital',
    'Thanks for contacting Mahoney Digital. We usually reply within one business day.', {'noindex': True}),
 '404.html': ('/404', None, 'Page Not Found | Mahoney Digital',
    'That page does not exist. Find website pricing, sample builds, and contact details for Mahoney Digital in Chillicothe, Ohio.', {'noindex': True, 'canonical': False}),
 'blog/post.html': ('/blog/post', None, 'Article | Mahoney Digital Blog',
    'Practical articles for contractors, mechanics, and local service businesses from Mahoney Digital in Chillicothe, Ohio.', {'canonical': False, 'noindex': True}),
}
import blog as B
SEO_TITLES = {
 'website-costing-you-calls-checklist': 'Is Your Website Costing You Calls? A Checklist',
 'website-refresh-vs-rebuild': 'Website Refresh vs. Rebuild: What Each Includes',
 'ai-answer-leads-faster-small-business': 'How Small Businesses Can Answer Leads Faster',
 'website-vs-facebook-page': 'Do I Need a Website If I Have Facebook?',
 'google-business-profile-costing-you-calls': 'Is Your Google Business Profile Costing You Calls?',
 'december-website-checklist-local-shops': 'December Website Checklist for Local Shops and Trades',
 'furnace-repair-searches-chillicothe': 'Showing Up for Furnace Repair Searches in Chillicothe',
}
for _p in B.POSTS:
    PAGES['blog/%s.html' % _p['slug']] = (_p['url'], '/blog', SEO_TITLES[_p['slug']] + ' | Mahoney Digital', B.esc(_p['meta_description']),
                                          {'og_type': 'article', 'extra': _p['extra'], 'og_title': B.esc(_p['title'])})
PAGES['blog/index.html'] = PAGES['blog/index.html'][:4] + ({'extra': B.INDEX_EXTRA},)
for _k in list(PAGES):
    if _k.startswith('blog/') and _k != 'blog/post.html':
        _v = PAGES[_k]; PAGES[_k] = (_v[0], '/blog') + _v[2:]

# ---- icon subset (replaces the full Font Awesome CDN stylesheet on these pages) ----
# The pages embed a tiny icon font (only the icons actually used) as a data URI inside the
# <!-- md:head --> region. If the set of icons in use has not changed, the existing embedded CSS is
# reused as is, so a rebuild needs nothing beyond Python. If icons were added or removed (or you pass
# --regen-icons), the font is rebuilt from Font Awesome Free 6.5.1 with pyftsubset (see README.md).
import subprocess, glob, tempfile, base64
TOOLS = os.path.dirname(os.path.abspath(__file__))
FA = os.environ.get('FA_DIR') or os.path.join(TOOLS, 'node_modules', '@fortawesome', 'fontawesome-free')
NON_ICON = {'solid','regular','brands','xs','sm','lg','xl','2xl','fw','spin','pulse','beat','fade','flip','shake','bounce','border','pull-left','pull-right','stack','inverse','li','ul'}
IGNORE = ('chat','6','free','solid-900','v4compatibility')

def existing_icon_css():
    s = open(os.path.join(ROOT, 'index.html'), encoding='utf-8').read()
    m = re.search(r'(@font-face\{font-family:"MD Icons".*?)</style>', s, re.S)
    return m.group(1) if m else ''

def fa_codepoints():
    css = open(os.path.join(FA, 'css', 'all.css')).read()
    m = {}
    for sel, cp in re.findall(r'((?:\.fa-[a-z0-9-]+::before,?\s*)+)\{\s*content:\s*"\\([0-9a-f]+)";\s*\}', css):
        for n in re.findall(r'\.fa-([a-z0-9-]+)::before', sel): m[n] = cp
    return m

used = set()
srcs = [os.path.join(ROOT, r) for r in PAGES] + [os.path.join(ROOT, 'assets/chatbot.js'), os.path.join(ROOT, 'assets/blog.js'), os.path.join(TOOLS, 'partials.py')]
for f in srcs:
    used |= set(re.findall(r'fa-([a-z0-9-]+)', open(f, encoding='utf-8').read()))
current = existing_icon_css()
have = set(re.findall(r'\.fa-([a-z0-9-]+)::before', current))
wanted = {n for n in used if n not in NON_ICON and not n.startswith('md-') and n not in IGNORE}
if current and '--regen-icons' not in sys.argv and wanted == have:
    print('icons: unchanged, reusing embedded icon font (%d icons)' % len(have))
    P.ICON_CSS = current
else:
    if not os.path.isdir(FA):
        raise SystemExit('Icon set changed (%s). Install Font Awesome to rebuild the icon font:\n'
                         '  npm install --prefix tools @fortawesome/fontawesome-free@6.5.1\n'
                         'or set FA_DIR to an unpacked fontawesome-free 6.5.1 folder.' % sorted(wanted ^ have))
    cps = fa_codepoints()
    icons = {n: cps[n] for n in wanted if n in cps}
    print('icons:', sorted(icons), 'unknown:', sorted(wanted - set(cps)))
    with tempfile.TemporaryDirectory() as td:
        out = os.path.join(td, 'md-icons.woff2')
        subprocess.run(['pyftsubset', os.path.join(FA, 'webfonts', 'fa-solid-900.ttf'), '--unicodes=' + ','.join('U+' + c for c in sorted(set(icons.values()))),
                        '--flavor=woff2', '--output-file=' + out, '--no-hinting', '--desubroutinize'], check=True)
        font = base64.b64encode(open(out, 'rb').read()).decode()
    rules = ''.join('.fa-%s::before{content:"\\%s"}' % (n, c) for n, c in sorted(icons.items()))
    P.ICON_CSS = ('@font-face{font-family:"MD Icons";font-style:normal;font-weight:900;font-display:block;src:url(data:font/woff2;base64,' + font + ') format("woff2")}'
                  '.fas,.fa-solid{font-family:"MD Icons";font-weight:900;font-style:normal;font-variant:normal;display:inline-block;line-height:1;text-rendering:auto;-webkit-font-smoothing:antialiased}'
                  + rules)


def remove_balanced_div(s, start_pat):
    m = re.search(start_pat, s)
    if not m: return s
    i = m.start(); depth = 0; pos = i
    for t in re.finditer(r'<div\b|</div>', s[i:]):
        depth += 1 if t.group(0) == '<div' else -1
        if depth == 0:
            end = i + t.end(); break
    else:
        return s
    # also drop trailing whitespace/newline
    return s[:i] + s[end:]

def region(s, name, content):
    pat = re.compile(r'<!-- md:%s -->.*?<!-- /md:%s -->' % (name, name), re.S)
    if pat.search(s):
        return pat.sub(lambda m: content, s, count=1)
    raise SystemExit(f'missing region {name}')

def legacy_convert(s):
    """First-run conversion of an old page to region markers."""
    if '<!-- md:nav -->' in s: return s
    head_end = s.index('</head>')
    head, body = s[:head_end], s[head_end:]
    for pat in [r'\s*<title>.*?</title>', r'\s*<meta name="description"[^>]*>', r'\s*<meta property="og:[^>]*>',
                r'\s*<meta name="twitter:[^>]*>', r'\s*<link rel="canonical"[^>]*>', r'\s*<link rel="icon"[^>]*>',
                r'\s*<link rel="stylesheet" href="/assets/site.css">', r'\s*<link rel="stylesheet" href="https://cdnjs[^>]*>',
                r'\s*@import url\([^)]*\);', r'\s*<!-- Font Awesome[^>]*-->']:
        head = re.sub(pat, '', head, flags=re.S)
    head = re.sub(r'(<meta name="viewport"[^>]*>)', r'\1\n    <!-- md:head --><!-- /md:head -->', head, count=1)
    body = re.sub(r'<nav\b.*?</nav>', '<!-- md:nav --><!-- /md:nav -->', body, count=1, flags=re.S)
    body = remove_balanced_div(body, r'<div id="mobile-menu"')
    body = re.sub(r'<footer\b.*?</footer>', '<!-- md:footer --><!-- /md:footer -->\n    <!-- md:tail --><!-- /md:tail -->', body, count=1, flags=re.S)
    body = re.sub(r'\s*<link rel="stylesheet" href="/assets/chatbot.css">', '', body)
    body = re.sub(r'\s*<script defer src="/assets/(chatbot|vercel-insights)\.js"></script>', '', body)
    body = re.sub(r'\s*<!-- Vercel Web Analytics[^>]*-->', '', body)
    body = re.sub(r'\s*<script>\s*const menuButton.*?</script>', '', body, flags=re.S)
    body = re.sub(r'\s*<script>[^<]*mobile-menu-button.*?</script>', '', body, flags=re.S)
    def bodycls(m):
        c = m.group(1)
        return '<body class="%s">' % (c if 'has-mobile-cta' in c else c + ' has-mobile-cta')
    body = re.sub(r'<body class="([^"]*)">', bodycls, body, count=1)
    return head + body

def fix_links(s):
    s = s.replace('href="https://mahoneydigital.net/#contact"', 'href="/contact"').replace('href="/#contact"', 'href="/contact"')
    # internal trailing slashes: /path/ -> /path, /path/?q -> /path?q, /path/#x -> /path#x
    s = re.sub(r'href="(/[A-Za-z0-9_\-/]+?)/(\?[^"]*|#[^"]*)?"', lambda m: 'href="%s%s"' % (m.group(1), m.group(2) or ''), s)
    s = s.replace('href="/plans/which-plan.html"', 'href="/plans/which-plan"')
    s = s.replace('href="tel:7405308790"', 'href="tel:+17405308790"')
    return add_noopener(s)

def add_noopener(s):
    def fix(m):
        tag = m.group(0)
        if 'mahoneydigital.net' in tag: return tag
        if re.search(r'\brel="', tag):
            return re.sub(r'\brel="([^"]*)"', lambda r: 'rel="%s"' % (r.group(1) if 'noopener' in r.group(1) else (r.group(1) + ' noopener').strip()), tag)
        return tag[:-1] + ' rel="noopener">'
    return re.sub(r'<a\b[^>]*\bhref="https?://[^"]*"[^>]*>', fix, s)

for rel, (path, active, title, desc, opts) in PAGES.items():
    fp = os.path.join(ROOT, rel)
    s = open(fp, encoding='utf-8').read()
    s = legacy_convert(s)
    h = P.head(path, title, desc, noindex=opts.get('noindex', False), canonical=opts.get('canonical', True), og_type=opts.get('og_type', 'website'), og_title=opts.get('og_title'), extra=opts.get('extra', ''), pixel=opts.get('pixel', False))
    s = region(s, 'head', h)
    if rel in S.BY_PAGE:
        s = region(s, 'schema', S.region(rel))
    s = region(s, 'nav', P.nav(active))
    s = region(s, 'footer', P.FOOTER)
    s = region(s, 'tail', P.TAIL)
    s = fix_links(s)
    # if main has no id, add id="main" for skip link
    if 'id="main"' not in s:
        s = re.sub(r'<main\b(?![^>]*\bid=)', '<main id="main"', s, count=1)
    open(fp, 'w', encoding='utf-8').write(s)
    print('built', rel)

# ---- sitemap.xml ----
# Indexable pages only (the /examples/* demos are noindex and stay out; /pay is unlisted).
# lastmod = date (ET) of the last git commit that touched the page (or its blog source),
# or today if the page has uncommitted changes.
import datetime
SITEMAP = [
 ('/', 'index.html', 'weekly', '1.0'),
 ('/websites', 'websites/index.html', 'monthly', '0.9'),
 ('/tune-ups', 'tune-ups/index.html', 'monthly', '0.8'),
 ('/care-plans', 'care-plans/index.html', 'monthly', '0.8'),
 ('/care-add-ons', 'care-add-ons/index.html', 'monthly', '0.6'),
 ('/local-search', 'local-search/index.html', 'monthly', '0.6'),
 ('/ai-services', 'ai-services/index.html', 'monthly', '0.8'),
 ('/work', 'work/index.html', 'monthly', '0.8'),
 ('/contact', 'contact/index.html', 'monthly', '0.8'),
 ('/tech-help', 'tech-help/index.html', 'monthly', '0.5'),
 ('/plans/which-plan', 'plans/which-plan.html', 'yearly', '0.4'),
 ('/privacy', 'privacy/index.html', 'yearly', '0.3'),
 ('/apps/milemark', 'apps/milemark/index.html', 'monthly', '0.4'),
 ('/apps/milemark/privacy', 'apps/milemark/privacy/index.html', 'yearly', '0.2'),
 ('/google-business-profile-help-chillicothe', 'google-business-profile-help-chillicothe/index.html', 'monthly', '0.7'),
 ('/contractor-websites-chillicothe', 'contractor-websites-chillicothe/index.html', 'monthly', '0.7'),
 ('/blog', 'blog/index.html', 'weekly', '0.6'),
] + [(p['url'], 'blog/%s.html' % p['slug'], 'monthly', '0.6') for p in B.POSTS] + [
 ('/google-profile-check', 'google-profile-check/index.html', 'monthly', '0.6'),
]
REPO = os.path.abspath(os.path.join(ROOT, '..'))
BLOG_SRC = {'blog/%s.html' % p['slug']: os.path.relpath(os.path.abspath(p['src']), REPO) for p in B.POSTS}

def lastmod(rel):
    files = ['site/' + rel] + ([BLOG_SRC[rel]] if rel in BLOG_SRC else [])
    dirty = subprocess.run(['git', 'status', '--porcelain', '--'] + files, cwd=REPO, capture_output=True, text=True).stdout.strip()
    if dirty:
        return datetime.date.today().isoformat()
    d = subprocess.run(['git', 'log', '-1', '--format=%cd', '--date=format-local:%Y-%m-%d', '--'] + files,
                       cwd=REPO, capture_output=True, text=True, env=dict(os.environ, TZ='America/New_York')).stdout.strip()
    return d or datetime.date.today().isoformat()

URL_XML = '  <url>\n    <loc>%s%s</loc>\n    <lastmod>%s</lastmod>\n    <changefreq>%s</changefreq>\n    <priority>%s</priority>\n  </url>\n'
rows = ''.join(URL_XML % (P.SITE, loc, lastmod(rel), cf, pr) for loc, rel, cf, pr in SITEMAP)
open(os.path.join(ROOT, 'sitemap.xml'), 'w', encoding='utf-8').write(
    '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + rows + '</urlset>\n')
print('built sitemap.xml (%d urls)' % len(SITEMAP))
