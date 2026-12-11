"""HTTP client: authenticates against TCD only, retries transient failures, never retries a bad login."""
from __future__ import annotations

import logging
from typing import Optional
from urllib.parse import urlsplit

import requests
from requests.adapters import HTTPAdapter
from requests.auth import HTTPBasicAuth, HTTPDigestAuth
from urllib3.util.retry import Retry

from tfetch import __version__
from tfetch.config import Settings
from tfetch.exceptions import AuthenticationError, UnsafeURLError
from tfetch.parser import Page, parse_page

log = logging.getLogger(__name__)


class TCDClient:
    def __init__(self, settings: Settings, session: Optional[requests.Session] = None) -> None:
        self._settings = settings
        origin = urlsplit(settings.index_url)
        self._origin = (origin.scheme, origin.netloc)
        self.session = session or self._build_session(settings.max_retries)

    @staticmethod
    def _build_session(max_retries: int) -> requests.Session:
        session = requests.Session()
        session.headers["User-Agent"] = f"tfetch/{__version__}"
        retry = Retry(
            total=max_retries,
            backoff_factor=1.0,
            status_forcelist=(429, 500, 502, 503, 504),  # 401 is deliberately absent
            allowed_methods=frozenset({"GET"}),
            respect_retry_after_header=True,
            raise_on_status=False,
        )
        session.mount("https://", HTTPAdapter(max_retries=retry))
        return session

    def _check_origin(self, url: str) -> None:
        parts = urlsplit(url)
        if (parts.scheme, parts.netloc) != self._origin:
            raise UnsafeURLError(f"Refusing to send credentials to {url}")

    def get(self, url: str, *, stream: bool = False) -> requests.Response:
        self._check_origin(url)
        response = self.session.get(url, timeout=self._settings.timeout, stream=stream)
        if response.status_code == 401 and self.session.auth is None:
            response.close()
            challenge = response.headers.get("WWW-Authenticate", "").lower()
            auth_cls = HTTPDigestAuth if challenge.startswith("digest") else HTTPBasicAuth
            log.debug("Server asked for %s auth", auth_cls.__name__)
            self.session.auth = auth_cls(self._settings.username, self._settings.password)
            response = self.session.get(url, timeout=self._settings.timeout, stream=stream)
        if response.status_code == 401:
            response.close()
            # Stop at once: repeated bad logins could lock the college account.
            raise AuthenticationError(
                f"Login rejected for {url}. Check TCD_USERNAME / TCD_PASSWORD."
            )
        if response.url:
            self._check_origin(response.url)  # redirected off-site: don't trust the body
        response.raise_for_status()
        return response

    def page(self, url: str) -> Page:
        response = self.get(url)
        return parse_page(response.text, response.url)

    def close(self) -> None:
        self.session.close()

    def __enter__(self) -> "TCDClient":
        return self

    def __exit__(self, *exc) -> None:
        self.close()
