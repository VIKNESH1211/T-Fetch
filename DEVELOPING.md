# T Fetch: developer guide 🛠️

For students and staff, the main [README](README.md) is all you need. This page explains how T Fetch is built and how to change it.

## How it works

T Fetch is a bookmarklet plus one script, hosted on GitHub Pages. There's no server and no build step.

```
docs/
  index.html         website, with the drag-to-bookmarks button
  bookmarklet.src.js readable source of that button's bookmark
  tfetch.js          the sidebar: UI, TCD login, module search, zip download
  sidebar-*.png      screenshots used by the README and website
  demo.mp4, demo.gif, demo-poster.jpg   30-second demo (website video, README GIF)
  og-image.png       social share preview (1200×630)
  favicon.svg, apple-touch-icon.png, site.webmanifest
  404.html           not-found page
  sitemap.xml        for search engines
  robots.txt
  .nojekyll          serve files as-is on GitHub Pages
```

1. **The bookmark** is the `href` of the T Fetch button in `docs/index.html`, a `javascript:` URL built from `docs/bookmarklet.src.js` by `python3 scripts/build_bookmark.py`.
   - **Off TCD**, it opens a small "Which module?" panel made only with DOM calls and a constructed stylesheet. That keeps it working on sites whose security policy blocks outside scripts, such as GitHub, Wikipedia and YouTube. **Continue on TCD** opens `https://www.tcd.ie/academicregistry/exams/#t-fetch=<modules>`. The address carries only the module, never login details. TCD's site breaks on a `?` after the `#`, so keep that format.
   - **On TCD**, it loads the latest `tfetch.js` from `https://viknesh1211.github.io/T-Fetch/`. The sidebar reads the module from the address, clears it, and asks for the login.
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

When you change `docs/bookmarklet.src.js`, rebuild the button with `python3 scripts/build_bookmark.py`. Students only get the change when they drag the button again, so keep the bookmark small and stable and put changes in `tfetch.js`.

## Keep in step

- The privacy, legal and staff text appears in three places: `docs/tfetch.js` (sidebar), `docs/index.html` (website) and `README.md`. Update all three together.
- Bump `VERSION` in `docs/tfetch.js` when you change behaviour. It's shown in the sidebar footer.
- Update `<lastmod>` in `docs/sitemap.xml` when the website changes.
