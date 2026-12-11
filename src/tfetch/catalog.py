"""Builds the catalogue of papers from the index and year pages, and matches queries to module codes."""
from __future__ import annotations

import logging
import re
from dataclasses import dataclass
from typing import Dict, Iterable, List, Set, Tuple
from urllib.parse import urljoin, urlsplit

import requests

from tfetch.client import TCDClient
from tfetch.exceptions import LayoutChangedError
from tfetch.parser import Page

log = logging.getLogger(__name__)

YEAR_PATH = re.compile(r"/past-papers/(\d{4}|annual-\d[\d-]*)/?$")
CODE = re.compile(r"[A-Z]{2,}[A-Z0-9]*\d[A-Z0-9]*")


@dataclass(frozen=True)
class ModuleEntry:
    year: str
    code: str
    text: str
    pdf_urls: Tuple[str, ...]


@dataclass(frozen=True)
class Paper:
    code: str
    year: str
    url: str


@dataclass
class Catalog:
    entries: List[ModuleEntry]
    year_count: int
    failures: List[str]


def year_label(text: str, url: str) -> str:
    m = re.search(r"(20\d\d)\s*/\s*(?:20)?(\d\d)", text)
    return f"{m[1]}-{m[2]}" if m else url.rstrip("/").rsplit("/", 1)[-1]


def normalise(s: str) -> str:
    return " ".join(re.findall(r"[a-z0-9]+", s.lower().replace("&", " and ")))


def row_code(text: str) -> str | None:
    first = (text.split() or [""])[0].upper()
    return first if CODE.fullmatch(first) else None


def find_year_pages(index: Page) -> Dict[str, str]:
    """Map of year-page URL -> year label."""
    years: Dict[str, str] = {}
    for link in index.links:
        url = urljoin(index.url, link.href)
        if YEAR_PATH.search(urlsplit(url).path):
            years.setdefault(url, year_label(link.text, url))
    return years


def entries_from_page(page: Page, year: str) -> List[ModuleEntry]:
    entries = []
    for row in page.rows:
        code = row_code(row.text)
        pdfs = tuple(
            urljoin(page.url, link.href) for link in row.links
            if urlsplit(link.href).path.lower().endswith(".pdf")
        )
        if code and pdfs:
            entries.append(ModuleEntry(year, code, row.text, pdfs))
    return entries


def build_catalog(client: TCDClient, index_url: str) -> Catalog:
    index = client.page(index_url)
    years = find_year_pages(index)
    if not years:
        raise LayoutChangedError("No year pages found; the index page layout may have changed.")
    log.info("Found %d year page(s)", len(years))

    entries: List[ModuleEntry] = []
    failures: List[str] = []
    for url, year in years.items():
        try:
            page = client.page(url)
        except requests.RequestException as exc:
            log.warning("Could not read %s: %s", year, exc)
            failures.append(f"{year}: {exc}")
            continue
        found = entries_from_page(page, year)
        log.debug("%s: %d module row(s)", year, len(found))
        entries.extend(found)
    return Catalog(entries, len(years), failures)


def matching_codes(query: str, entries: Iterable[ModuleEntry]) -> Set[str]:
    """A query is an exact code, a PREFIX* wildcard, or words from the module name."""
    q = query.strip()
    if q.endswith("*"):
        prefix = q[:-1].upper()
        return {e.code for e in entries if e.code.startswith(prefix)}
    if " " not in q and any(ch.isdigit() for ch in q):
        return {e.code for e in entries if e.code == q.upper()}
    words = normalise(q)
    if not words:
        return set()
    needle = f" {words} "
    return {e.code for e in entries if needle in f" {normalise(e.text)} "}


def select_papers(entries: Iterable[ModuleEntry], codes: Set[str]) -> List[Paper]:
    seen: Dict[str, Paper] = {}
    for e in entries:
        if e.code in codes:
            for url in e.pdf_urls:
                seen[url] = Paper(e.code, e.year, url)
    return sorted(seen.values(), key=lambda p: (p.code, p.year, p.url))
