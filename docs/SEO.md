# SEO checklist for T Fetch

Goal: when a student searches for **"Trinity past papers"**, **"TCD past papers"** or **"Trinity College Dublin exam papers"**, they find T Fetch.

What's already in the repository:

| File | What it does |
|---|---|
| `README.md` | Keyword-rich title, intro and headings. Shown on the GitHub repository page. |
| `docs/index.html` | The website. Title and description tags, social-sharing previews (Open Graph / Twitter), structured data (`SoftwareApplication` and `FAQPage`) and an FAQ written around real search questions. |
| `docs/sitemap.xml` | Tells search engines which page to index. |
| `docs/robots.txt` | Allows crawling and points to the sitemap. |
| `docs/.nojekyll` | Makes GitHub Pages serve the files exactly as they are. |

## One-time setup on GitHub (only you can do these)

1. **Turn on the website.** Repository → **Settings → Pages** → Source: **Deploy from a branch** → Branch: `main`, folder: `/docs` → **Save**.
   After a minute it's live at **https://viknesh1211.github.io/T-Fetch/**.
2. **About box** (the ⚙️ next to "About" on the repository page):
   - **Description:** `Download every Trinity College Dublin (TCD) past paper for your module in one click. Free, unofficial app for Mac & Windows.`
   - **Website:** `https://viknesh1211.github.io/T-Fetch/`
   - **Topics:** `trinity-college-dublin`, `tcd`, `past-papers`, `exam-papers`, `students`, `ireland`, `desktop-app`, `python`
3. **Social preview image:** Settings → General → **Social preview** → upload `docs/screenshot.png`. This is the picture shown when the link is shared on WhatsApp, Discord, Reddit and similar.

## Get indexed by Google and Bing

1. **Google Search Console** (search.google.com/search-console):
   - Add a **URL prefix** property: `https://viknesh1211.github.io/T-Fetch/`.
   - Verify it by uploading the HTML file Google gives you into `docs/` and pushing it.
   - Under **Sitemaps**, submit `sitemap.xml`.
   - Under **URL inspection**, request indexing.
2. **Bing Webmaster Tools** (bing.com/webmasters): import the site from Google Search Console. This also covers DuckDuckGo and Ecosia.

## What moves rankings most

Links from places students already visit matter far more than anything in the HTML:

- A post in the TCD student subreddit or Discord explaining what it does, and that it's unofficial and keeps logins local.
- Class or society group chats, and the Students' Union, if they're happy to share it.
- A short write-up on your own blog, LinkedIn or portfolio that links to the website.

Keep it honest: always say "unofficial", never use Trinity's crest or logo, and don't upload any past papers anywhere.

## Keywords to keep using

Use these naturally in release notes, posts and future README edits:

- Trinity College Dublin past papers
- TCD past papers
- TCD exam papers / TCD past exam papers
- Trinity past papers
- TCD annual examinations past papers
- How to download TCD past papers

## When you change things

- Update `<lastmod>` in `docs/sitemap.xml` when the website changes.
- Keep the FAQ answers in `docs/index.html` matching the page text. Google checks that structured data matches what's visible.
- Retake `docs/home.png` and `docs/screenshot.png` if the app's look changes. They're used by the README, the website and social previews.
