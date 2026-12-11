# T Fetch: developer guide 🛠️

For students and staff, the main [README](../README.md) is all you need. This page covers the command-line version, settings, how the code is laid out and how releases are built.

## Setup

Python 3.9+ for the command line. The desktop window needs Python 3.10+ with Tk 8.6 or newer: the Python that ships with macOS has an old Tk that hangs on current macOS, so use python.org, Homebrew or `uv`.

```bash
python3 -m venv .venv && source .venv/bin/activate
pip install -e ".[dev]"
cp .env.example .env    # put TCD_USERNAME and TCD_PASSWORD in here
```

`.env` lives only on your laptop and is git-ignored. Real environment variables override it. Use `--env-file path` or `TCD_ENV_FILE` to load another file.

## Command line

```bash
tfetch CS7IS1                    # one module
tfetch CS7IS1 CS7IS2 CS7CS4      # several
tfetch "machine learning"        # search by name
tfetch "CS7IS*"                  # every code with this prefix
tfetch CS7IS1 --list             # list matches, download nothing
tfetch CS7IS1 --out ~/papers -v  # custom folder, debug logging
tfetch-app                       # open the desktop window
```

Without installing: `python3 run.py CS7IS1` (from the project root).

Exit codes: `0` ok · `1` some downloads failed · `2` config error · `3` login rejected · `4` other error · `130` interrupted.

## Settings (`.env`, command line only)

| Setting             | What it does                                     | Default                                                         |
|---------------------|--------------------------------------------------|-----------------------------------------------------------------|
| `TCD_USERNAME`      | TCD login                                        | required                                                        |
| `TCD_PASSWORD`      | TCD password                                     | required                                                        |
| `TCD_INDEX_URL`     | Past papers index page (must be https)           | `https://www.tcd.ie/academicregistry/exams/past-papers/annual/` |
| `TCD_OUTPUT_DIR`    | Where papers get saved                           | `past_papers`                                                   |
| `TCD_REQUEST_DELAY` | Seconds between downloads                        | `1.0`                                                           |
| `TCD_TIMEOUT`       | Per-request timeout, seconds                     | `60`                                                            |
| `TCD_MAX_RETRIES`   | Retries on 429 / 5xx / connection errors         | `3`                                                             |
| `LOG_LEVEL`         | `DEBUG`, `INFO`, `WARNING`                       | `INFO`                                                          |

The desktop app doesn't read `.env`. It keeps the password in the OS password store (`keyring`) and the username and folder in `settings.json` in the app's config folder (`platformdirs`).

## How it's built

```
src/tfetch/
  config.py       settings from env / .env (CLI)
  credentials.py  app login in Keychain / Credential Manager, plus small prefs file
  client.py       HTTP client: only sends credentials to the TCD origin, retries
                  transient errors, never retries a 401
  parser.py       HTML → links and table rows
  catalog.py      finds year pages, module rows, matches queries to codes
  downloader.py   paced, PDF-checked, atomic downloads; skips existing files; cancellable
  service.py      one full run, shared by the CLI and the app
  cli.py          the tfetch command
  gui.py          the desktop window (Tkinter)
  theme.py        colours, fonts and widget styles for the window
  notices.py      home-screen text: steps, privacy, legal, staff contact
packaging/app_entry.py          PyInstaller entry point
.github/workflows/release.yml   builds the Mac and Windows apps
docs/tfetch.js                  the browser sidebar, loaded by the T Fetch bookmark on www.tcd.ie
docs/                           website (GitHub Pages): index.html with the bookmark button,
                                sitemap.xml, robots.txt and screenshots
```

When you change the privacy, legal or staff text, update both `notices.py` (the app) and the main `README.md`.

## The browser sidebar

`docs/tfetch.js` is plain JavaScript with no build step. The bookmark on the website is a tiny loader: on `www.tcd.ie` it loads the latest `tfetch.js` from GitHub Pages; anywhere else it opens TCD's public exams page first. The sidebar runs on TCD's own origin, so it can read the past papers pages by sending the student's login in an `Authorization` header, and saves the papers as one zip. It uses the same matching rules as the CLI (`catalog.py`).

To try it without the real site, serve a mock of the TCD pages on `localhost`, set `window.TFETCH_DEV = true` in the page, then load `tfetch.js`.

GitHub Pages must be on (Settings → Pages → `main`, `/docs`) for the bookmark to work.

## Building the app

Locally (macOS):

```bash
pip install -e ".[build]"
pyinstaller --windowed --name "T Fetch" --collect-submodules keyring.backends packaging/app_entry.py
open "dist/T Fetch.app"
```

## Releasing

1. Bump `__version__` in `src/tfetch/__init__.py`.
2. Commit, then `git tag v1.0.1 && git push && git push --tags`.
3. GitHub Actions builds the Apple-silicon Mac, Intel Mac and Windows apps and attaches them to the release.

The apps are unsigned, so users see a first-launch warning (the main README explains how to get past it). Signing needs an Apple Developer account and a Windows code-signing certificate, and can be added to the workflow later.
