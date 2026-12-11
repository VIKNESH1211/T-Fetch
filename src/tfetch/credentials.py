"""Remembers the app user's login on this computer only.

The password goes in the operating system's own password store (macOS Keychain, Windows
Credential Manager) and never in a plain file. The username and chosen folder go in a small
JSON file in the app's settings folder.
"""
from __future__ import annotations

import json
import logging
from dataclasses import asdict, dataclass
from pathlib import Path
from typing import Optional

import keyring
from keyring.errors import KeyringError
from platformdirs import user_config_dir

log = logging.getLogger(__name__)

APP_NAME = "T Fetch"
SERVICE = "tfetch"


@dataclass
class Prefs:
    username: str = ""
    output_dir: str = ""
    remember: bool = False
    skip_home: bool = False


def _prefs_file() -> Path:
    return Path(user_config_dir(APP_NAME, appauthor=False)) / "settings.json"


def load_prefs() -> Prefs:
    try:
        data = json.loads(_prefs_file().read_text(encoding="utf-8"))
        return Prefs(**{k: data[k] for k in asdict(Prefs()) if k in data})
    except (OSError, ValueError, TypeError):
        return Prefs()


def save_prefs(prefs: Prefs) -> None:
    path = _prefs_file()
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(asdict(prefs), indent=2), encoding="utf-8")


def load_password(username: str) -> Optional[str]:
    if not username:
        return None
    try:
        return keyring.get_password(SERVICE, username)
    except KeyringError as exc:
        log.debug("Could not read the password store: %s", exc)
        return None


def save_password(username: str, password: str) -> bool:
    """Returns False if this computer has no usable password store."""
    try:
        keyring.set_password(SERVICE, username, password)
        return True
    except KeyringError as exc:
        log.warning("Could not save to the password store: %s", exc)
        return False


def forget(username: str) -> None:
    if username:
        try:
            keyring.delete_password(SERVICE, username)
        except KeyringError:
            pass  # nothing stored
    prefs = load_prefs()
    save_prefs(Prefs(output_dir=prefs.output_dir, skip_home=prefs.skip_home))
