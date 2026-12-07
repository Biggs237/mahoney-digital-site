# Shared head/nav/footer/bottom-bar partials for the Mahoney Digital refresh.
SITE = "https://mahoneydigital.net"
FONTS = "https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Space+Grotesk:wght@500;600;700&display=swap"
PHONE_TEL = "tel:+17405308790"
PHONE = "(740) 530-8790"
EMAIL = "hello@mahoneydigital.net"

LOGO = ('<svg width="36" height="36" viewBox="0 0 256 256" class="w-8 h-8 md:w-9 md:h-9 block shrink-0" aria-hidden="true">'
        '<rect x="16" y="16" width="224" height="224" rx="44" fill="#0b1120"/>'
        '<text x="128" y="168" font-family="Inter, system-ui, sans-serif" font-size="128" font-weight="700" fill="#ffffff" text-anchor="middle" letter-spacing="-0.06em">M</text></svg>')

NAV_ITEMS = [
    ("/websites", "Websites"),
    ("/tune-ups", "Tune-Ups"),
    ("/care-plans", "Monthly Care"),
    ("/local-search", "Local Search"),
    ("/ai-services", "Lead Tools"),
    ("/work", "Work"),
    ("/blog", "Blog"),
]

BASE_CSS = """:root{--ink:#0b1120;--brand:#0d9488;--brand-dark:#0f766e;--cream:#f8f6f1}
body{font-family:'Inter',system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;background-color:#f8f6f1}
.heading-font{font-family:'Space Grotesk','Inter',system-ui,sans-serif;font-weight:600;letter-spacing:-0.025em}
.nav-link{transition:color .2s ease}.nav-link:hover{color:#0d9488}
.btn-primary{background:linear-gradient(135deg,#0f766e 0%,#0d9488 100%)}
.btn-primary:hover{background:linear-gradient(135deg,#0b1120 0%,#0f766e 100%)}
.text-gradient{background:linear-gradient(135deg,#5eead4 0%,#2dd4bf 50%,#fbbf24 100%);-webkit-background-clip:text;-webkit-text-fill-color:transparent;background-clip:text}
.nav-xl{display:none}@media (min-width:1280px){.nav-xl{display:inline}}
@media (max-width:1023px){body.has-mobile-cta{padding-bottom:5.5rem}.safe-bottom{padding-bottom:max(10px,env(safe-area-inset-bottom))}}"""
ICON_CSS = ""  # filled in by build.py

# Meta Pixel for ad landing pages (PAGES option 'pixel'). Loads early so quick visitors still count.
META_PIXEL = """
    <!-- Meta Pixel loads early on the ad landing page so quick visitors still count as landing page views -->
    <script>window.META_PIXEL_ID='914276838392424';</script>
    <script async src="/assets/meta-pixel.js?v=914276838392424"></script>"""

def head(path, title, desc, og_title=None, og_desc=None, noindex=False, canonical=True, og_type="website", extra="", pixel=False):
    canon = SITE + (path if path != "/" else "/")
    canon_tag = f'\n    <link rel="canonical" href="{canon}">' if canonical else ''
    og_url = f'\n    <meta property="og:url" content="{canon}">' if canonical else ''
    og_title = og_title or title
    og_desc = og_desc or desc
    robots = '\n    <meta name="robots" content="noindex">' if noindex else ''
    pixel_tags = META_PIXEL if pixel else ''
    return f'''<!-- md:head -->
    <title>{title}</title>
    <meta name="description" content="{desc}">{robots}{canon_tag}
    <meta property="og:title" content="{og_title}">
    <meta property="og:description" content="{og_desc}">
    <meta property="og:type" content="{og_type}">{og_url}
    <meta property="og:site_name" content="Mahoney Digital">
    <meta property="og:image" content="{SITE}/assets/images/og-image.jpg">
    <meta name="twitter:card" content="summary_large_image">
    <link rel="icon" href="data:image/svg+xml,<svg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 100 100%22><rect width=%22100%22 height=%22100%22 rx=%2217%22 fill=%22%230b1120%22/><text x=%2250%22 y=%2265%22 font-size=%2258%22 font-family=%22Inter, system-ui, sans-serif%22 font-weight=%22700%22 fill=%22white%22 text-anchor=%22middle%22>M</text></svg>">{pixel_tags}
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link rel="preload" as="style" href="{FONTS}" onload="this.onload=null;this.rel='stylesheet'">
    <noscript><link rel="stylesheet" href="{FONTS}"></noscript>
    <link rel="stylesheet" href="/assets/site.css">
    <link rel="stylesheet" href="/assets/chatbot.css" media="print" onload="this.media='all'">
    <style>{BASE_CSS}
{ICON_CSS}</style>{extra}
    <!-- /md:head -->'''

def nav(active):
    links = []
    for href, label in NAV_ITEMS:
        if href == active:
            links.append(f'<a href="{href}" class="font-semibold text-brand-dark" aria-current="page">{label}</a>')
        else:
            xl = ' nav-xl' if href == '/local-search' else ''  # desktop header has room for it only at 1280px and up
            links.append(f'<a href="{href}" class="nav-link font-medium text-slate-600{xl}">{label}</a>')
    mlinks = []
    for href, label in NAV_ITEMS + [("/contact", "Contact")]:
        cur = ' aria-current="page"' if href == active else ''
        mlinks.append(f'<a href="{href}" class="mobile-nav-link py-3.5 px-2 font-medium text-slate-700 rounded-xl"{cur}>{label}</a>')
    nl = "\n                ".join(links)
    ml = "\n                ".join(mlinks)
    return f'''<!-- md:nav -->
    <a href="#main" class="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-[200] focus:bg-white focus:px-4 focus:py-2 focus:rounded-xl">Skip to content</a>
    <nav class="bg-white/95 backdrop-blur-md border-b border-cream-dark sticky top-0 z-50" aria-label="Main">
        <div class="max-w-6xl mx-auto px-5 md:px-6 h-16 md:h-20 flex justify-between items-center gap-4">
            <a href="/" class="flex items-center gap-x-3 leading-none">
                {LOGO}
                <span class="font-semibold text-xl md:text-2xl tracking-tighter text-ink whitespace-nowrap">Mahoney Digital</span>
            </a>
            <div class="hidden lg:flex items-center gap-x-4 xl:gap-x-6 text-sm whitespace-nowrap">
                {nl}
                <a href="{PHONE_TEL}" class="font-semibold text-ink hover:text-brand-dark whitespace-nowrap"><i class="fas fa-phone text-xs mr-1" aria-hidden="true"></i>{PHONE}</a>
                <a href="/contact" class="btn-primary inline-flex px-4 py-2 text-sm font-semibold rounded-2xl text-white shadow-md shadow-brand/20 whitespace-nowrap">Get a quote</a>
            </div>
            <button type="button" id="mobile-menu-button" class="lg:hidden w-10 h-10 flex items-center justify-center text-slate-700" aria-label="Open menu" aria-expanded="false" aria-controls="mobile-menu">
                <i class="fas fa-bars text-xl" id="menu-icon" aria-hidden="true"></i>
            </button>
        </div>
    </nav>
    <div id="mobile-menu" class="hidden lg:hidden fixed inset-0 z-[100]" role="dialog" aria-modal="true" aria-label="Menu">
        <button type="button" id="mobile-menu-backdrop" class="absolute inset-0 bg-black/40" aria-label="Close menu"></button>
        <div class="relative bg-white w-full shadow-xl border-b border-cream-dark mt-16">
            <div class="px-5 py-5 flex flex-col gap-1 text-[15px] max-w-6xl mx-auto">
                {ml}
                <a href="{PHONE_TEL}" class="mt-3 text-center py-3.5 rounded-2xl border border-slate-300 font-semibold text-ink">Call {PHONE}</a>
                <a href="/contact" class="btn-primary mt-2 text-center py-3.5 rounded-2xl text-white font-semibold">Get a quote</a>
            </div>
        </div>
    </div>
    <!-- /md:nav -->'''

FOOTER = f'''<!-- md:footer -->
    <footer class="bg-ink text-slate-300 text-sm pt-12 pb-10 mt-auto">
        <div class="max-w-6xl mx-auto px-5 md:px-6 grid gap-8 md:grid-cols-3">
            <div>
                <a href="/" class="text-white font-semibold text-lg">Mahoney Digital</a>
                <p class="mt-2 text-slate-400">Veteran-owned. Based in Chillicothe, Ohio.</p>
                <p class="mt-4 flex flex-col gap-1">
                    <a href="{PHONE_TEL}" class="text-white font-semibold hover:underline">{PHONE}</a>
                    <a href="mailto:{EMAIL}" class="hover:text-white">{EMAIL}</a>
                </p>
            </div>
            <div>
                <p class="text-white font-semibold mb-3">Services</p>
                <ul class="space-y-2">
                    <li><a href="/websites" class="hover:text-white">Websites &amp; pricing</a></li>
                    <li><a href="/tune-ups" class="hover:text-white">Free site check</a></li>
                    <li><a href="/care-plans" class="hover:text-white">Monthly care</a></li>
                    <li><a href="/local-search" class="hover:text-white">Local Search</a></li>
                    <li><a href="/ai-services" class="hover:text-white">Lead tools</a></li>
                    <li><a href="/work" class="hover:text-white">Sample builds</a></li>
                </ul>
            </div>
            <div>
                <p class="text-white font-semibold mb-3">More</p>
                <ul class="space-y-2">
                    <li><a href="/blog" class="hover:text-white">Blog</a></li>
                    <li><a href="/contact" class="hover:text-white">Contact</a></li>
                    <li><a href="/tech-help" class="hover:text-white">Home tech help</a></li>
                    <li><a href="/privacy" class="hover:text-white">Privacy policy</a></li>
                </ul>
            </div>
        </div>
    </footer>
    <!-- /md:footer -->'''

TAIL = f'''<!-- md:tail -->
    <div class="lg:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-slate-200 px-3 py-2.5 z-40 safe-bottom shadow-[0_-2px_10px_rgb(0,0,0,0.05)]">
        <div class="flex gap-2">
            <a href="{PHONE_TEL}" class="flex-1 py-3 min-h-[48px] flex items-center justify-center gap-2 text-sm font-semibold rounded-2xl border border-slate-300 text-ink"><i class="fas fa-phone text-xs" aria-hidden="true"></i> Call</a>
            <a href="/contact" class="btn-primary flex-1 py-3 min-h-[48px] flex items-center justify-center text-sm font-semibold rounded-2xl text-white">Get a quote</a>
            <button type="button" data-open-chat class="w-12 min-h-[48px] flex items-center justify-center rounded-2xl border border-slate-300 text-brand-dark" aria-label="Open chat"><i class="fas fa-comment-dots" aria-hidden="true"></i></button>
        </div>
    </div>
    <script>
        (function () {{
            var b = document.getElementById('mobile-menu-button'), m = document.getElementById('mobile-menu'), i = document.getElementById('menu-icon');
            if (!b || !m) return;
            function setOpen(open) {{
                m.classList.toggle('hidden', !open);
                b.setAttribute('aria-expanded', open ? 'true' : 'false');
                b.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
                i.classList.toggle('fa-bars', !open);
                i.classList.toggle('fa-xmark', open);
            }}
            b.addEventListener('click', function () {{ setOpen(m.classList.contains('hidden')); }});
            document.getElementById('mobile-menu-backdrop').addEventListener('click', function () {{ setOpen(false); }});
            document.addEventListener('keydown', function (e) {{ if (e.key === 'Escape') setOpen(false); }});
            document.querySelectorAll('[data-open-chat]').forEach(function (btn) {{
                btn.addEventListener('click', function () {{ var f = document.querySelector('.md-chat-fab'); if (f) f.click(); }});
            }});
        }})();
    </script>
    <script defer src="/assets/chatbot.js"></script>
    <script defer src="/assets/vercel-insights.js"></script>
    <!-- /md:tail -->'''
