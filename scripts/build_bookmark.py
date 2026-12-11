"""Build the T Fetch bookmark from docs/bookmarklet.src.js into the button in docs/index.html.

Run from the repo root: python3 scripts/build_bookmark.py
The source must use semicolons and only // comments on their own lines.
"""
import re
import urllib.parse
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
src = (ROOT / "docs" / "bookmarklet.src.js").read_text(encoding="utf-8")

lines = [ln.strip() for ln in src.splitlines()]
code = " ".join(ln for ln in lines if ln and not ln.startswith("//"))

href = "javascript:" + urllib.parse.quote(code, safe="(){}[];,=.:'!+-*/?_$|~@^")
page = ROOT / "docs" / "index.html"
html = page.read_text(encoding="utf-8")
new, n = re.subn(r'(<a class="bm" id="bookmarklet" href=")[^"]*(")', lambda m: m.group(1) + href + m.group(2), html)
if n != 1:
    raise SystemExit("bookmark button not found in docs/index.html")
page.write_text(new, encoding="utf-8")
print(f"bookmark updated: {len(href)} characters")
