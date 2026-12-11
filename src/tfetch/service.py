"""One end-to-end run (find modules, then list or download papers), shared by the CLI and the app."""
from __future__ import annotations

import threading
from dataclasses import dataclass, field
from pathlib import Path
from typing import Dict, Iterable, List, Optional, Set

from tfetch.catalog import Paper, build_catalog, matching_codes, select_papers
from tfetch.client import TCDClient
from tfetch.config import Settings
from tfetch.downloader import DownloadReport, Downloader


@dataclass
class Result:
    matches: Dict[str, Set[str]]  # query -> module codes it matched
    papers: List[Paper]
    year_count: int
    report: DownloadReport = field(default_factory=DownloadReport)
    failures: List[str] = field(default_factory=list)
    cancelled: bool = False


def fetch_papers(settings: Settings, queries: Iterable[str], out_dir: Optional[Path] = None,
                 list_only: bool = False, stop: Optional[threading.Event] = None) -> Result:
    out_dir = out_dir or settings.output_dir
    with TCDClient(settings) as client:
        catalog = build_catalog(client, settings.index_url)
        matches = {q: matching_codes(q, catalog.entries) for q in queries}
        codes = set().union(*matches.values()) if matches else set()
        papers = select_papers(catalog.entries, codes)
        result = Result(matches, papers, catalog.year_count, failures=list(catalog.failures))

        if not list_only and papers:
            report = Downloader(client, out_dir, settings.request_delay).download_all(papers, stop)
            result.report = report
            result.failures += report.failures
            result.cancelled = report.cancelled
    return result
