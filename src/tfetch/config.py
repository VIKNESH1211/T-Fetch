"""Settings loaded from the environment, with a .env file as a fallback.

Real environment variables always win over values in .env.
"""
from __future__ import annotations

import os
from dataclasses import dataclass, field
from pathlib import Path
from typing import Mapping, Optional

from dotenv import dotenv_values

from tfetch.exceptions import ConfigError

DEFAULT_INDEX_URL = "https://www.tcd.ie/academicregistry/exams/past-papers/annual/"


@dataclass(frozen=True)
class Settings:
    username: str
    password: str = field(repr=False)  # keep the password out of logs and tracebacks
    index_url: str = DEFAULT_INDEX_URL
    output_dir: Path = Path("past_papers")
    request_delay: float = 1.0
    timeout: float = 60.0
    max_retries: int = 3
    log_level: str = "INFO"

    @classmethod
    def load(cls, env_file: Optional[Path] = None,
             environ: Optional[Mapping[str, str]] = None) -> "Settings":
        env = _merged_env(env_file, os.environ if environ is None else environ)

        username, password = env.get("TCD_USERNAME", "").strip(), env.get("TCD_PASSWORD", "")
        missing = [k for k, v in (("TCD_USERNAME", username), ("TCD_PASSWORD", password)) if not v]
        if missing:
            raise ConfigError(
                f"Missing {', '.join(missing)}. Copy .env.example to .env and fill it in, "
                "or export the variables."
            )

        index_url = env.get("TCD_INDEX_URL") or DEFAULT_INDEX_URL
        if not index_url.startswith("https://"):
            raise ConfigError("TCD_INDEX_URL must use https:// (credentials are sent to it).")

        return cls(
            username=username,
            password=password,
            index_url=index_url,
            output_dir=Path(env.get("TCD_OUTPUT_DIR") or "past_papers").expanduser(),
            request_delay=_number(env, "TCD_REQUEST_DELAY", 1.0, float, minimum=0),
            timeout=_number(env, "TCD_TIMEOUT", 60.0, float, minimum=1),
            max_retries=_number(env, "TCD_MAX_RETRIES", 3, int, minimum=0),
            log_level=(env.get("LOG_LEVEL") or "INFO").upper(),
        )


def _merged_env(env_file: Optional[Path], environ: Mapping[str, str]) -> dict:
    path = env_file if env_file is not None else Path(environ.get("TCD_ENV_FILE", ".env"))
    if env_file is not None and not path.is_file():
        raise ConfigError(f"Env file not found: {path}")
    values = {k: v for k, v in dotenv_values(path).items() if v is not None} if path.is_file() else {}
    values.update({k: v for k, v in environ.items() if v})
    return values


def _number(env: Mapping[str, str], key: str, default, kind, minimum):
    raw = env.get(key)
    if raw in (None, ""):
        return default
    try:
        value = kind(raw)
    except ValueError:
        raise ConfigError(f"{key} must be a {kind.__name__}, got {raw!r}") from None
    if value < minimum:
        raise ConfigError(f"{key} must be >= {minimum}, got {value}")
    return value
