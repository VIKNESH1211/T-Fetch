#!/usr/bin/env python3
"""Backward-compatible launcher: `python3 run.py CS7IS1` still works.

Prefer `pip install -e .` and then `tfetch CS7IS1`.
"""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent / "src"))

from tfetch.cli import main  # noqa: E402

if __name__ == "__main__":
    sys.exit(main())
