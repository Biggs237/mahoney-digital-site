"""Build static blog pages from the Markdown posts in tools/blog-posts/.
Writes site/blog/<slug>.html and site/blog/index.html with md: region markers;
build.py then fills head/nav/footer/tail. Exposes POSTS for build.py."""
import re, os, json, html, datetime, glob
ROOT = os.path.join(os.path.dirname(__file__), '..', 'site')
SRC = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'blog-posts')
SITE = 'https://mahoneydigital.net'

# Internal links to matching service pages: (slug, phrase, href). First occurrence only.
LINKS = {
 'website-costing-you-calls-checklist': [
   ('a refresh rather than a patch', '/websites'),
   ('take a quick look at yours', '/tune-ups'),
 ],
 'website-refresh-vs-rebuild': [
   ('My website refreshes start at $499', '/websites'),
   ('New sites and rebuilds run $999', '/websites'),
   ('care retainers', '/care-plans'),
   ('If you send me your site', '/tune-ups'),
 ],
 'website-vs-facebook-page': [],
 'google-business-profile-costing-you-calls': [],
 'december-website-checklist-local-shops': [
   ('a Refresh starts at $499', '/websites'),
 ],
 'ai-answer-leads-faster-small-business': [
   ('missed-call text back', '/ai-services'),
   ('custom lead tool work for small businesses starts at $1,999', '/ai-services'),
   ('a better website', '/websites'),
 ],
}
RELATED = {
 'website-costing-you-calls-checklist': [('/tune-ups', 'Free site check', 'Send me your site and I will tell you what I would fix first.'),
                                         ('/websites', 'Website pricing', 'Refreshes $499. New sites $999.')],
 'website-refresh-vs-rebuild': [('/websites', 'Website pricing', 'See what a refresh, rebuild, or premium site includes.'),
                                ('/care-plans', 'Monthly care', 'Plans from $79 a month, month to month.')],
 'ai-answer-leads-faster-small-business': [('/ai-services', 'Lead tools', 'Missed-call text back, FAQ chat, and follow-up, built around how you work.'),
                                           ('/websites', 'Website pricing', 'Premium sites with extra lead tools start at $1,999.')],
 'website-vs-facebook-page': [('/websites', 'Website pricing', 'See what a refresh, rebuild, or premium site includes.'),
                              ('/care-plans', 'Monthly care', 'Plans from $79 a month, month to month.')],
 'google-business-profile-costing-you-calls': [('/websites', 'Website pricing', 'See what a refresh, rebuild, or premium site includes.'),
                                               ('/care-plans', 'Monthly care', 'Plans from $79 a month, month to month.')],
 'december-website-checklist-local-shops': [('/tune-ups', 'Free site check', 'Send me your site and I will tell you what I would fix first.'),
                                            ('/google-profile-check', 'Google Business Profile checklist', 'A free checklist for your Google listing. No signup.')],
 'furnace-repair-searches-chillicothe': [('/google-profile-check', 'Google Business Profile checklist', 'A free checklist for your Google listing. No signup.'),
                                         ('/tune-ups', 'Free site check', 'Send me your site and I will tell you what I would fix first.')],
}

def esc(s): return html.escape(s, quote=True)
def esc_text(s): return html.escape(s, quote=False)

def inline(t):
    t = esc_text(t)
    t = re.sub(r'\*\*(.+?)\*\*', r'<strong>\1</strong>', t)
    t = re.sub(r'\[([^\]]+)\]\(([^)]+)\)', lambda m: f'<a href="{m.group(2)}">{m.group(1)}</a>', t)
    return t

def md_to_html(body, multiline_lists=False):
    # multiline_lists: put each <li> on its own line (the Nov 2026 posts were published that way)
    out, para, lst, ltype = [], [], [], None
    def flush():
        nonlocal para, lst, ltype
        if para: out.append('<p>' + inline(' '.join(para)) + '</p>'); para = []
        if lst:
            sep = '\n' if multiline_lists else ''
            out.append(f'<{ltype}>' + sep + sep.join('<li>' + inline(i) + '</li>' for i in lst) + sep + f'</{ltype}>'); lst = []; ltype = None
    for line in body.splitlines():
        s = line.rstrip()
        if not s.strip(): flush(); continue
        m = re.match(r'^(#{2,3})\s+(.*)', s)
        if m:
            flush(); lvl = len(m.group(1)); out.append(f'<h{lvl}>{inline(m.group(2))}</h{lvl}>'); continue
        m = re.match(r'^(\d+)\.\s+(.*)', s) or re.match(r'^[-*]\s+(.*)', s)
        if m:
            if para: flush()
            t = 'ol' if s[0].isdigit() else 'ul'
            if ltype and ltype != t: flush()
            ltype = t; lst.append(m.groups()[-1]); continue
        if lst: lst[-1] += ' ' + s.strip()
        else: para.append(s.strip())
    flush()
    return '\n'.join(out)

def add_links(h, slug):
    for phrase, href in LINKS.get(slug, []):
        p = esc_text(phrase)
        i = h.find(p)
        if i < 0: raise SystemExit(f'link phrase not found in {slug}: {phrase}')
        h = h[:i] + f'<a href="{href}">{p}</a>' + h[i+len(p):]
    return h

def parse(fp):
    raw = open(fp, encoding='utf-8').read()
    m = re.match(r'^---\n(.*?)\n---\n(.*)$', raw, re.S)
    meta = {}
    for line in m.group(1).splitlines():
        k, v = line.split(':', 1); meta[k.strip()] = v.strip().strip('"')
    meta['body'] = m.group(2)
    return meta

def nice_date(d):
    dt = datetime.date.fromisoformat(d)
    return dt.strftime('%B ') + str(dt.day) + dt.strftime(', %Y')

PAGE_CSS = '''    <style>
        .post-body{color:#334155;font-size:1.0625rem;line-height:1.75}
        .post-body p{margin:0 0 1.15em}
        .post-body h2{font-family:'Space Grotesk','Inter',system-ui,sans-serif;font-weight:600;letter-spacing:-0.02em;color:#0b1120;font-size:1.5rem;line-height:1.25;margin:2.2em 0 .7em}
        .post-body h3{font-weight:600;color:#0b1120;font-size:1.15rem;margin:1.6em 0 .5em}
        .post-body ul,.post-body ol{margin:0 0 1.25em;padding-left:1.4em}
        .post-body ul{list-style:disc}.post-body ol{list-style:decimal}
        .post-body li{margin:.4em 0;padding-left:.2em}
        .post-body strong{color:#0b1120;font-weight:600}
        .post-body a{color:#0f766e;font-weight:500;text-decoration:underline;text-underline-offset:3px}
        .post-body a:hover{color:#0b1120}
        .crumbs a{color:#0f766e;text-decoration:underline;text-underline-offset:3px}.crumbs a:hover{color:#0b1120}
    </style>'''

def skeleton(main):
    return f'''<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <!-- md:head --><!-- /md:head -->
{PAGE_CSS}
</head>
<body class="bg-cream text-ink-muted min-h-screen flex flex-col has-mobile-cta">
    <!-- md:nav --><!-- /md:nav -->
{main}
    <!-- md:footer --><!-- /md:footer -->
    <!-- md:tail --><!-- /md:tail -->
</body>
</html>
'''

def crumbs_html(items):
    parts = []
    for i, (name, href) in enumerate(items):
        if href and i < len(items) - 1: parts.append(f'<a href="{href}">{esc(name)}</a>')
        else: parts.append(f'<span aria-current="page" class="text-slate-600">{esc(name)}</span>')
    sep = '<span class="mx-2 text-slate-400" aria-hidden="true">/</span>'
    return f'<nav aria-label="Breadcrumb" class="crumbs text-sm mb-6">{sep.join(parts)}</nav>'

def crumbs_ld(items):
    return {"@type": "BreadcrumbList", "itemListElement": [
        {"@type": "ListItem", "position": i + 1, "name": n, "item": SITE + (h if h != '/' else '/')} for i, (n, h) in enumerate(items)]}

def ld_script(obj):
    return '\n    <script type="application/ld+json">' + json.dumps(obj, ensure_ascii=False, indent=1) + '</script>'

POSTS = []
for fp in sorted(glob.glob(SRC + '/*.md')):
    m = parse(fp)
    slug = m['slug']
    body = add_links(md_to_html(m['body'], m.get('lists') == 'multiline'), slug)
    words = len(re.sub(r'<[^>]+>', ' ', body).split())
    mins = max(1, round(words / 220))
    first_p = html.unescape(re.sub(r'<[^>]+>', '', re.search(r'<p>(.*?)</p>', body, re.S).group(1)))
    m.update(src=fp, slug=slug, html=body, mins=mins, excerpt=m.get('excerpt') or first_p, url=f'/blog/{slug}')  # front matter excerpt overrides the first paragraph
    POSTS.append(m)

for i, m in enumerate(POSTS):
    path = m['url']
    items = [('Home', '/'), ('Blog', '/blog'), (m['title'], path)]
    rel = ''.join(f'''
                <a href="{h}" class="block rounded-2xl border border-cream-dark bg-white p-5 hover:border-brand transition-colors">
                    <p class="font-semibold text-ink mb-1">{esc(t)}</p>
                    <p class="text-sm text-slate-600">{esc(d)}</p>
                </a>''' for h, t, d in RELATED[m['slug']])
    others = [p for p in POSTS if p is not m]
    more = ''.join(f'<li><a href="{p["url"]}" class="text-brand-dark font-medium hover:underline">{esc(p["title"])}</a></li>' for p in others)
    main = f'''    <main id="main" class="flex-1 w-full">
        <article class="max-w-3xl mx-auto px-5 md:px-6 py-10 md:py-16">
            {crumbs_html(items)}
            <header class="mb-8">
                <h1 class="heading-font text-3xl md:text-[2.6rem] font-semibold text-ink tracking-tight leading-tight mb-4">{esc(m["title"])}</h1>
                <p class="text-sm text-slate-600">By {esc(m["author"])} · <time datetime="{m["date"]}">{nice_date(m["date"])}</time> · {m["mins"]} min read</p>
            </header>
            <div class="post-body">
{m["html"]}
            </div>
            <aside class="mt-12 pt-8 border-t border-cream-dark" aria-label="Related services">
                <p class="text-xs font-semibold tracking-[0.2em] uppercase text-brand-dark mb-4">Related services</p>
                <div class="grid sm:grid-cols-2 gap-4">{rel}
                </div>
            </aside>
            <div class="mt-10 rounded-3xl bg-ink text-white p-7 md:p-9">
                <h2 class="heading-font text-2xl font-semibold mb-2">Want a second opinion on your site?</h2>
                <p class="text-slate-300 mb-5">Call, text, or send a message. I usually reply within one business day.</p>
                <div class="flex flex-col sm:flex-row gap-3">
                    <a href="/contact" class="btn-primary inline-flex justify-center px-6 py-3 rounded-2xl text-white font-semibold text-sm">Start a conversation</a>
                    <a href="tel:+17405308790" class="inline-flex justify-center items-center gap-2 px-6 py-3 rounded-2xl border border-white/25 text-white font-semibold text-sm"><i class="fas fa-phone text-xs" aria-hidden="true"></i> (740) 530-8790</a>
                </div>
            </div>
            <div class="mt-10">
                <p class="font-semibold text-ink mb-3">More from the blog</p>
                <ul class="space-y-2 text-[15px]">{more}</ul>
            </div>
        </article>
    </main>'''
    open(os.path.join(ROOT, 'blog', m['slug'] + '.html'), 'w', encoding='utf-8').write(skeleton(main))
    ld = {"@context": "https://schema.org", "@graph": [
        {"@type": "BlogPosting", "headline": m['title'], "description": m['meta_description'],
         "datePublished": m['date'], "dateModified": m['date'],
         "author": {"@type": "Organization" if m['author'] == 'Mahoney Digital' else "Person", "name": m['author'], "url": SITE + "/"},
         "publisher": {"@type": "Organization", "name": "Mahoney Digital", "url": SITE + "/",
                       "logo": {"@type": "ImageObject", "url": SITE + "/assets/images/og-image.jpg"}},
         "image": SITE + "/assets/images/og-image.jpg",
         "mainEntityOfPage": {"@type": "WebPage", "@id": SITE + path},
         "url": SITE + path, "wordCount": len(re.sub(r'<[^>]+>', ' ', m['html']).split()), "inLanguage": "en-US"},
        crumbs_ld(items)]}
    m['extra'] = ld_script(ld) + f'\n    <meta property="article:published_time" content="{m["date"]}">\n    <meta property="article:author" content="{esc(m["author"])}">'

# index
cards = ''.join(f'''
            <article class="rounded-3xl border border-cream-dark bg-white p-6 md:p-7 flex flex-col">
                <p class="text-xs text-slate-600 mb-3"><time datetime="{p["date"]}">{nice_date(p["date"])}</time> · {p["mins"]} min read</p>
                <h2 class="heading-font text-xl font-semibold text-ink leading-snug mb-3"><a href="{p["url"]}" class="hover:text-brand-dark">{esc(p["title"])}</a></h2>
                <p class="text-[15px] text-slate-600 leading-relaxed mb-5 flex-1">{esc(p["excerpt"])}</p>
                <a href="{p["url"]}" class="text-sm font-semibold text-brand-dark hover:underline" aria-label="Read: {esc(p["title"])}">Read the post →</a>
            </article>''' for p in reversed(POSTS))
idx_items = [('Home', '/'), ('Blog', '/blog')]
idx_main = f'''    <main id="main" class="flex-1 w-full">
        <div class="max-w-6xl mx-auto px-5 md:px-6 py-10 md:py-16">
            {crumbs_html(idx_items)}
            <p class="text-xs font-semibold tracking-[0.2em] uppercase text-brand-dark mb-3">Blog</p>
            <h1 class="heading-font text-3xl md:text-4xl font-semibold text-ink tracking-tight mb-4">Website tips for Ohio service businesses.</h1>
            <p class="text-lg text-slate-600 max-w-2xl leading-relaxed mb-10">Plain-English notes from Chillicothe on websites, getting more calls, and what is worth paying for. Written for contractors, trades, and local shops.</p>
            <nav aria-label="Start here" class="mb-10 rounded-3xl border border-cream-dark bg-white p-6 md:p-7">
                <h2 class="heading-font text-xl font-semibold text-ink mb-3">Start here</h2>
                <ul class="space-y-2 text-[15px] leading-relaxed">
                    <li><a href="/blog/december-website-checklist-local-shops" class="font-semibold text-brand-dark hover:underline">What Local Shops and Trades Should Fix on Their Website This December</a></li>
                    <li><a href="/blog/website-vs-facebook-page" class="font-semibold text-brand-dark hover:underline">Do I Need a Website If I Have a Facebook Page?</a></li>
                </ul>
            </nav>
            <div class="grid md:grid-cols-2 lg:grid-cols-3 gap-6">{cards}
            </div>
            <section class="mt-14 rounded-3xl border border-cream-dark bg-white p-8 md:p-10 text-center max-w-2xl mx-auto">
                <h2 class="heading-font text-2xl font-semibold text-ink mb-3">Have a question about your own site?</h2>
                <p class="text-slate-600 mb-6">Send me the address and I will tell you what I would fix first. No pressure either way.</p>
                <a href="/contact" class="btn-primary inline-flex items-center gap-2 px-6 py-3 rounded-2xl text-white font-semibold text-sm">Start a conversation</a>
            </section>
        </div>
    </main>'''
open(os.path.join(ROOT, 'blog', 'index.html'), 'w', encoding='utf-8').write(skeleton(idx_main))
INDEX_EXTRA = ld_script({"@context": "https://schema.org", "@graph": [
    {"@type": "Blog", "name": "Mahoney Digital Blog", "url": SITE + "/blog",
     "publisher": {"@type": "Organization", "name": "Mahoney Digital", "url": SITE + "/"},
     "blogPost": [{"@type": "BlogPosting", "headline": p['title'], "url": SITE + p['url'], "datePublished": p['date']} for p in reversed(POSTS)]},
    crumbs_ld(idx_items)]})
if __name__ == '__main__':
    for p in POSTS: print(p['slug'], p['mins'], 'min')
