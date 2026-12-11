"""Saves papers to disk: polite pacing, PDF validation, atomic writes, skip-if-present."""
from __future__ import annotations

import logging
import os
import re
import tempfile
import threading
import time
from dataclasses import dataclass, field
from pathlib import Path
from typing import List, Optional
from urllib.parse import unquote, urlsplit

import requests

from tfetch.catalog import Paper
from tfetch.client import TCDClient
from tfetch.exceptions import NotAPDFError

log = logging.getLogger(__name__)

PDF_MAGIC = b"%PDF"
CHUNK = 64 * 1024


@dataclass
class DownloadReport:
    saved: List[Path] = field(default_factory=list)
    skipped: List[Path] = field(default_factory=list)
    failures: List[str] = field(default_factory=list)
    cancelled: bool = False


def target_path(out_dir: Path, paper: Paper) -> Path:
    filename = unquote(Path(urlsplit(paper.url).path).name)
    safe = re.sub(r"[^\w .-]", "_", f"{paper.year} {filename}").strip(" .") or "paper.pdf"
    return out_dir / re.sub(r"[^\w.-]", "_", paper.code) / safe


class Downloader:
    def __init__(self, client: TCDClient, out_dir: Path, delay: float) -> None:
        self._client = client
        self._out_dir = out_dir
        self._delay = delay
        self._last_request = 0.0

    def _short(self, path: Path) -> Path:
        return path.relative_to(self._out_dir)

    def _pace(self) -> None:
        wait = self._delay - (time.monotonic() - self._last_request)
        if wait > 0:
            time.sleep(wait)
        self._last_request = time.monotonic()

    def download_all(self, papers: List[Paper],
                     stop: Optional[threading.Event] = None) -> DownloadReport:
        report = DownloadReport()
        for paper in papers:
            if stop is not None and stop.is_set():
                log.info("Cancelled")
                report.cancelled = True
                break
            path = target_path(self._out_dir, paper)
            if path.exists():
                log.info("%s %s: already have %s", paper.code, paper.year, self._short(path))
                report.skipped.append(path)
                continue
            self._pace()
            try:
                self._fetch(paper.url, path)
            except (requests.RequestException, NotAPDFError, OSError) as exc:
                log.error("%s %s: %s", paper.code, paper.year, exc)
                report.failures.append(f"{paper.code} {paper.year} {paper.url}: {exc}")
                continue
            log.info("%s %s: saved %s", paper.code, paper.year, self._short(path))
            report.saved.append(path)
        return report

    def _fetch(self, url: str, path: Path) -> None:
        path.parent.mkdir(parents=True, exist_ok=True)
        with self._client.get(url, stream=True) as response:
            chunks = response.iter_content(CHUNK)
            first = next(chunks, b"")
            if not first.startswith(PDF_MAGIC):
                raise NotAPDFError("response is not a PDF")
            # Write to a temp file then rename, so an interrupted run never leaves a half file.
            fd, tmp = tempfile.mkstemp(dir=path.parent, suffix=".part")
            try:
                with os.fdopen(fd, "wb") as fh:
                    fh.write(first)
                    for chunk in chunks:
                        fh.write(chunk)
                os.replace(tmp, path)
            except BaseException:
                Path(tmp).unlink(missing_ok=True)
                raise
