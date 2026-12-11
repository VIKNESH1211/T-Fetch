"""HTML parsing: every link on a page, and each table row with its links."""
from __future__ import annotations

from dataclasses import dataclass, field
from html.parser import HTMLParser
from typing import List, Optional


@dataclass
class Link:
    href: str
    text: str = ""


@dataclass
class Row:
    text: str
    links: List[Link] = field(default_factory=list)


@dataclass
class Page:
    url: str
    links: List[Link]
    rows: List[Row]


class _PageParser(HTMLParser):
    def __init__(self) -> None:
        super().__init__(convert_charrefs=True)
        self.links: List[Link] = []
        self.rows: List[Row] = []
        self._row_text: Optional[List[str]] = None
        self._row_links: List[Link] = []
        self._link: Optional[Link] = None

    def end_row(self) -> None:
        if self._row_text is not None:
            text = " ".join(" ".join(self._row_text).split())
            if text or self._row_links:
                self.rows.append(Row(text, self._row_links))
        self._row_text, self._row_links = None, []

    def handle_starttag(self, tag, attrs):
        if tag == "tr":
            self.end_row()
            self._row_text = []
        elif tag in ("td", "th") and self._row_text is not None:
            self._row_text.append(" ")
        elif tag == "a":
            href = dict(attrs).get("href")
            if href:
                self._link = Link(href)
                self.links.append(self._link)
                if self._row_text is not None:
                    self._row_links.append(self._link)

    def handle_endtag(self, tag):
        if tag in ("tr", "table"):
            self.end_row()
        elif tag == "a":
            self._link = None

    def handle_data(self, data):
        if self._link is not None:
            self._link.text += data
        if self._row_text is not None:
            self._row_text.append(data)


def parse_page(html: str, url: str) -> Page:
    parser = _PageParser()
    parser.feed(html)
    parser.close()
    parser.end_row()
    for link in parser.links:
        link.text = " ".join(link.text.split())
    return Page(url=url, links=parser.links, rows=parser.rows)
