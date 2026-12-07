"""JSON-LD for the pricing pages. One list of offers, used by build.py to fill the
<!-- md:schema --> region on the home, websites, care-plans and ai-services pages.
Prices here must match the prices shown on those pages."""
import json
SITE = "https://mahoneydigital.net"
BIZ_ID = SITE + "/#business"
BIZ_REF = {"@type": "ProfessionalService", "@id": BIZ_ID, "name": "Mahoney Digital", "url": SITE + "/"}
AREAS = [
    {"@type": "City", "name": "Chillicothe, Ohio"},
    {"@type": "AdministrativeArea", "name": "Ross County, Ohio"},
    {"@type": "City", "name": "Columbus, Ohio"},
    {"@type": "Place", "name": "Southern Ohio"},
]

# key: (offer name, service name, url, price, monthly, min_only)
OFFERS = {
    'refresh':  ("Website refresh or redesign", "Website refresh or redesign", "/websites", 499, False, False),
    'new':      ("New website or major rebuild", "New website or major rebuild", "/websites", 999, False, False),
    'premium':  ("Premium website with extra lead tools and custom features", "Premium website with extra lead tools and custom features", "/websites#premium", 1999, False, True),
    'basic':    ("Basic Care monthly website plan", "Basic Care", "/care-plans#basic", 79, True, False),
    'standard': ("Standard Care monthly website plan", "Standard Care", "/care-plans#standard", 149, True, False),
    'local':    ("Local Search monthly plan", "Local Search", "/care-plans#local-search", 349, True, False),
    'plus':     ("Care Plus monthly website plan", "Care Plus", "/care-plans#care-plus", 250, True, False),
    'nmd':      ("No Money Down: new website plus Standard Care, $0 up front, 12-month minimum", "No Money Down website plan", "/care-plans#no-money-down", 179, True, False),
    'gpc':      ("Google Profile Care monthly service", "Google Profile Care", "/care-add-ons#google-profile-care", 99, True, False),
    'reviews':  ("Review Requests monthly add-on", "Review Requests", "/care-add-ons#review-requests", 49, True, False),
}

def offer(key, url_override=None):
    name, svc, url, price, monthly, min_only = OFFERS[key]
    if url_override: url = url_override
    if monthly:
        spec = {"@type": "UnitPriceSpecification", "price": price, "priceCurrency": "USD", "unitText": "MONTH"}
    elif min_only:
        spec = {"@type": "PriceSpecification", "minPrice": price, "priceCurrency": "USD"}
    else:
        spec = {"@type": "PriceSpecification", "minPrice": price, "maxPrice": price, "priceCurrency": "USD"}
    return {"@type": "Offer", "name": name, "url": SITE + url, "price": price, "priceCurrency": "USD",
            "itemOffered": {"@type": "Service", "name": svc, "provider": {"@id": BIZ_ID}},
            "priceSpecification": spec}

def catalog(name, keys, urls=None):
    urls = urls or {}
    return {"@type": "OfferCatalog", "name": name, "itemListElement": [offer(k, urls.get(k)) for k in keys]}

HOME = {
    "@context": "https://schema.org",
    "@type": "ProfessionalService",
    "@id": BIZ_ID,
    "name": "Mahoney Digital",
    "description": "Web design, website refreshes, and monthly website care for service businesses in Chillicothe, Ross County, and Columbus, Ohio. Veteran-owned.",
    "url": SITE + "/",
    "image": SITE + "/assets/images/og-image.jpg",
    "email": "hello@mahoneydigital.net",
    "telephone": "+1-740-530-8790",
    "address": {"@type": "PostalAddress", "addressLocality": "Chillicothe", "addressRegion": "OH", "addressCountry": "US"},
    "areaServed": AREAS,
    "priceRange": "$79 to $1,999+",
    "hasOfferCatalog": catalog("Web design services", ['refresh', 'new', 'premium', 'basic', 'standard', 'local', 'plus', 'nmd', 'gpc', 'reviews'],
                               urls={'local': '/local-search'}),
}

WEBSITES = {
    "@context": "https://schema.org",
    "@type": "Service",
    "name": "Website design and builds",
    "serviceType": "Web design",
    "url": SITE + "/websites",
    "provider": BIZ_REF,
    "areaServed": AREAS,
    "hasOfferCatalog": catalog("Website pricing", ['refresh', 'new', 'premium', 'basic', 'standard', 'plus', 'nmd'],
                               urls={'refresh': '/websites#refresh', 'new': '/websites#new-site', 'premium': '/websites#premium'}),
}

CARE = {
    "@context": "https://schema.org",
    "@type": "Service",
    "name": "Monthly website care",
    "serviceType": "Website maintenance",
    "url": SITE + "/care-plans",
    "provider": BIZ_REF,
    "areaServed": AREAS,
    "hasOfferCatalog": catalog("Monthly care plans and add-ons", ['basic', 'standard', 'local', 'plus', 'nmd', 'gpc', 'reviews']),
}

AI_SERVICES = {
    "@context": "https://schema.org",
    "@type": "Service",
    "name": "Lead tools for local service businesses",
    "provider": BIZ_REF,
    "description": "Extra tools that catch more leads for local service businesses, part of Premium websites from $1,999: instant text replies, site chat, missed-call follow-up, and lead recovery.",
    "url": SITE + "/ai-services",
    "areaServed": ["Chillicothe, Ohio", "Ross County, Ohio", "Columbus, Ohio"],
    "offers": offer('premium', '/ai-services'),
}

def service(name, service_type, path, description, **extra):
    d = {"@context": "https://schema.org", "@type": "Service", "name": name, "serviceType": service_type,
         "description": description, "url": SITE + path, "provider": BIZ_REF, "areaServed": AREAS}
    d.update(extra)
    return d

FREE = lambda path: {"@type": "Offer", "price": 0, "priceCurrency": "USD", "url": SITE + path}

LOCAL_SEARCH = service("Local Search", "Local search and Google Business Profile management", "/local-search",
    "Monthly Local Search plan: everything in Standard Care, plus active work on your Google profile and local listings. $349 a month, no setup fee, month to month.",
    offers=offer('local', '/local-search'))
TUNE_UPS = service("Free website check", "Website review", "/tune-ups",
    "A free check of how a local business website loads on a phone, whether visitors can find the phone number, and what to fix first.",
    offers=FREE('/tune-ups'))
CARE_ADD_ONS = service("Google Profile Care and Review Requests", "Google Business Profile management", "/care-add-ons",
    "Month to month add-ons for local businesses: Google Profile Care $99 a month and Review Requests $49 a month.",
    hasOfferCatalog=catalog("Care add-ons", ['gpc', 'reviews']))
WORK = service("Website design and builds", "Web design", "/work",
    "Sample demo websites that show what a new site for a local service business could look like. Demos, not client work.")
CONTACT = service("Website quotes and free website checks", "Web design", "/contact",
    "Ask for a website quote or a free website check from Mahoney Digital in Chillicothe, Ohio. Call (740) 530-8790 or email hello@mahoneydigital.net.")
TECH_HELP = service("Home tech help", "Computer and device support", "/tech-help",
    "Patient tech setup and troubleshooting in Chillicothe and Ross County: computers, phones, WiFi, email, printers, and common apps.")
GPC_CHECK = service("Google Business Profile checklist", "Google Business Profile setup guidance", "/google-profile-check",
    "A free plain checklist for Chillicothe and Ross County service businesses setting up a Google Business Profile.",
    offers=FREE('/google-profile-check'))

GBP_HELP = service("Google Business Profile help", "Google Business Profile setup and management", "/google-business-profile-help-chillicothe",
    "Help for Chillicothe and Ross County businesses to set up, fix, and keep current their Google Business Profile. Google Profile Care $99 a month, Standard Care $149 a month, Local Search $349 a month. Month to month.",
    hasOfferCatalog=catalog("Google Business Profile help plans", ['gpc', 'standard', 'local', 'reviews'], urls={'gpc': '/care-add-ons#google-profile-care', 'local': '/local-search'}))
CONTRACTOR_SITES = service("Websites for contractors", "Web design", "/contractor-websites-chillicothe",
    "Websites for contractors and trades in Chillicothe and Ross County. Refresh from $499, new site $999, Premium from $1,999, or $179 a month with nothing up front.",
    hasOfferCatalog=catalog("Contractor website pricing", ['refresh', 'new', 'premium', 'nmd', 'standard', 'plus'],
                            urls={'refresh': '/websites#refresh', 'new': '/websites#new-site', 'premium': '/websites#premium'}))

BY_PAGE = {'index.html': HOME, 'websites/index.html': WEBSITES, 'care-plans/index.html': CARE, 'ai-services/index.html': AI_SERVICES,
           'local-search/index.html': LOCAL_SEARCH, 'tune-ups/index.html': TUNE_UPS, 'care-add-ons/index.html': CARE_ADD_ONS,
           'work/index.html': WORK, 'contact/index.html': CONTACT, 'tech-help/index.html': TECH_HELP,
           'google-profile-check/index.html': GPC_CHECK,
           'google-business-profile-help-chillicothe/index.html': GBP_HELP, 'contractor-websites-chillicothe/index.html': CONTRACTOR_SITES}

def region(rel):
    obj = BY_PAGE[rel]
    return ('<!-- md:schema -->\n    <script type="application/ld+json">\n'
            + json.dumps(obj, ensure_ascii=False, indent=1) + '\n    </script>\n    <!-- /md:schema -->')
