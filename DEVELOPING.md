# T Fetch: developer guide 🛠️

For students and staff, the main [README](README.md) is all you need. This page explains how T Fetch is built and how to change it.

## How it works

T Fetch is a bookmarklet plus one script, hosted on GitHub Pages. There's no server and no build step.

```
docs/
  index.html         website, with the drag-to-bookmarks button (the loader)
  tfetch.js          the sidebar: UI, TCD login, module search, zip download
  sidebar-*.png      screenshots used by the README and website
  og-image.png       social share preview (1200×630)
  favicon.svg, apple-touch-icon.png, site.webmanifest
  404.html           not-found page
  sitemap.xml        for search engines
  robots.txt
  .nojekyll          serve files as-is on GitHub Pages
```

1. **The loader** is the `href` of the T Fetch button in `docs/index.html`, a `javascript:` URL. It loads the latest `tfetch.js` from `https://viknesh1211.github.io/T-Fetch/` on whatever page you're on. If that site blocks outside scripts, it opens TCD's public exams page instead.
   - **Off TCD**, the sidebar only asks for the module, because the browser won't let it read TCD's pages from another site. **Continue on TCD** opens `https://www.tcd.ie/academicregistry/exams/#t-fetch?m=<modules>`. The address carries only the module, never login details, and T Fetch writes nothing to the other site's storage.
   - **On TCD**, the next click reads the module from the address, clears it, and asks for the login.
   - To test off-site mode on the mock, also set `window.TFETCH_OFFSITE = true`.
2. **`tfetch.js`** opens a sidebar inside a shadow DOM, so TCD's styles don't affect it. Because it runs on TCD's own origin, it can request the past papers pages with the student's login in an `Authorization: Basic` header. It never sends the login to any other origin.
3. It reads the annual index page, visits each year page, matches module codes and names, downloads the PDFs one at a time with a 1-second pause, and saves them as one zip (built in the browser, no compression).

## Run it locally

You can't use the real site without a TCD login, so test against a mock:

1. Serve pages on `localhost` that copy the TCD layout:
   - a public page
   - `/academicregistry/exams/past-papers/annual/`, protected with Basic auth and linking to year pages
   - year pages with a table of module rows and PDF links
2. Open the public page, run `window.TFETCH_DEV = true` in the console, then load `tfetch.js` with a `<script>` tag.

Without `TFETCH_DEV`, the script only runs on `www.tcd.ie`.

## Deploy

GitHub Pages serves `docs/` from `main` (Settings → Pages → Deploy from a branch → `main`, `/docs`). Pushing to `main` updates it within a minute, and every student's bookmark picks up the new `tfetch.js` the next time they click it.

When you change the loader in `docs/index.html`, students only get it if they drag the button again, so keep the loader small and stable and put changes in `tfetch.js`.

## Keep in step

- The privacy, legal and staff text appears in three places: `docs/tfetch.js` (sidebar), `docs/index.html` (website) and `README.md`. Update all three together.
- Bump `VERSION` in `docs/tfetch.js` when you change behaviour. It's shown in the sidebar footer.
- Update `<lastmod>` in `docs/sitemap.xml` when the website changes.
