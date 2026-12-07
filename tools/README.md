# Site build tools

These scripts regenerate the shared parts of the Mahoney Digital site and the static blog. Vercel serves the `site/` folder as is (no build step runs on Vercel), so after any change you run the build locally and commit the updated files in `site/`.

## Rebuild

From the repo root:

```
python3 tools/build.py
```

Python 3.9 or newer, standard library only. The build edits files in `site/` in place and is safe to run again: with no source changes, it produces zero diff.

## What it regenerates

1. Blog pages. `tools/blog.py` (run automatically by `build.py`) turns each Markdown file in `tools/blog-posts/` into `site/blog/<slug>.html` and rebuilds the index at `site/blog/index.html`. That includes the excerpts, reading time, breadcrumbs, BlogPosting and BreadcrumbList JSON-LD, internal links to service pages, and the related services box.
2. Shared regions on every page listed in `PAGES` in `build.py`: the `<head>` block (title, meta description, canonical, Open Graph, robots noindex where set, fonts, icon CSS), the nav, the footer, and the mobile bottom bar plus scripts. These live between `<!-- md:head -->`, `<!-- md:nav -->`, `<!-- md:footer -->`, and `<!-- md:tail -->` markers. Anything outside the markers is page content and is left alone, apart from link cleanup (internal links lose trailing slashes, external links get rel="noopener").

The shared markup itself lives in `tools/partials.py` (nav items, footer, phone, email). Page titles and meta descriptions live in `PAGES` in `tools/build.py`.

Not covered by the build: the demo sites under `site/examples/`, the apps, `sitemap.xml`, `vercel.json`, and `site/assets/site.css` (Tailwind, built separately from `site/assets/tailwind-input.css` with `tailwind.config.js`).

## Blog posts

Posts live in `tools/blog-posts/`, one Markdown file each, with front matter like this:

```
---
title: "Post title"
slug: url-slug
date: 2026-10-13
meta_description: "One or two sentences for search results."
author: Mahoney Digital
status: published
---
```

Optional front matter: `excerpt: "..."` replaces the first paragraph as the blog index teaser, and `lists: multiline` puts each list item on its own line. Posts sort by file name, so the name sets the order on the blog index (newest last in the folder, shown first on the page). Keep the owner's name out of posts; the byline and author schema use Mahoney Digital.

Page options in `PAGES` (`build.py`): `noindex`, `canonical`, `og_type`, `og_title`, `extra`, and `pixel` (adds the Meta Pixel tags to the head; used on /contact).

The post is published at `/blog/<slug>`. For a new post you also need to:

- add a short SEO title for the slug to `SEO_TITLES` in `build.py`
- add its internal links to `LINKS` and its related services to `RELATED` in `blog.py` (an empty list works for `LINKS`)
- add the URL to `sitemap.xml`

Supported Markdown: paragraphs, `##` and `###` headings, bullet and numbered lists, `**bold**`, and `[links](/path)`. House rule: no em dashes.

## Icons

Pages embed a tiny icon font with only the Font Awesome icons in use. If you add or remove an icon (`fa-...` class), the build stops and asks for Font Awesome so it can rebuild the font:

```
npm install --prefix tools @fortawesome/fontawesome-free@6.5.1
pip install fonttools brotli
python3 tools/build.py --regen-icons
```

`tools/node_modules/` is ignored by git. You can also point `FA_DIR` at an unpacked fontawesome-free 6.5.1 folder.

## Not served publicly

Vercel's output directory is `site/` (see `vercel.json`), so nothing in `tools/` is deployed or reachable on the website.
