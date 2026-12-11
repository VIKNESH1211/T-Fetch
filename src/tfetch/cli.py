"""Download TCD annual past papers for any module, across every year.

Examples:
  tfetch CS7IS1                      # one module code
  tfetch CS7IS1 CS7IS2 CS7CS4        # several
  tfetch "machine learning"          # by module name
  tfetch "CS7IS*"                    # every code with this prefix
  tfetch CS7IS1 --list               # show matches only, download nothing

Credentials come from TCD_USERNAME / TCD_PASSWORD in the environment or a .env file.
"""
from __future__ import annotations

import argparse
import logging
import sys
from pathlib import Path
from typing import List, Optional

from tfetch import __version__
from tfetch.config import Settings
from tfetch.exceptions import AuthenticationError, ConfigError, TCDError
from tfetch.service import fetch_papers

log = logging.getLogger("tfetch")

EXIT_OK, EXIT_PARTIAL, EXIT_CONFIG, EXIT_AUTH, EXIT_ERROR, EXIT_INTERRUPTED = 0, 1, 2, 3, 4, 130


def build_parser() -> argparse.ArgumentParser:
    ap = argparse.ArgumentParser(
        prog="tfetch", description=__doc__,
        formatter_class=argparse.RawDescriptionHelpFormatter,
    )
    ap.add_argument("modules", nargs="+", help="module code, PREFIX* or module name")
    ap.add_argument("--out", type=Path, help="output directory (overrides TCD_OUTPUT_DIR)")
    ap.add_argument("--list", action="store_true", help="list matching papers, download nothing")
    ap.add_argument("--env-file", type=Path, help="path to a .env file (default: ./.env)")
    ap.add_argument("-v", "--verbose", action="store_true", help="debug logging")
    ap.add_argument("-q", "--quiet", action="store_true", help="warnings and errors only")
    ap.add_argument("--version", action="version", version=f"%(prog)s {__version__}")
    return ap


def configure_logging(level: str) -> None:
    logging.basicConfig(
        level=level, stream=sys.stderr,
        format="%(asctime)s %(levelname)-7s %(message)s", datefmt="%H:%M:%S",
    )
    logging.getLogger("urllib3").setLevel(logging.WARNING)


def run(args: argparse.Namespace) -> int:
    settings = Settings.load(env_file=args.env_file)
    level = "DEBUG" if args.verbose else "WARNING" if args.quiet else settings.log_level
    configure_logging(level)
    result = fetch_papers(settings, args.modules, out_dir=args.out, list_only=args.list)

    for query, hit in result.matches.items():
        print(f"{query}: {', '.join(sorted(hit)) or 'no module found'}")
    if args.list:
        for p in result.papers:
            print(f"{p.code} {p.year}: {p.url}")
    elif result.papers:
        print(f"Saved {len(result.report.saved)}, already had {len(result.report.skipped)}.")

    print(f"{len(result.papers)} paper(s) matched across {result.year_count} year page(s).")
    if result.failures:
        print("Failed:\n  " + "\n  ".join(result.failures), file=sys.stderr)
        return EXIT_PARTIAL
    return EXIT_OK


def main(argv: Optional[List[str]] = None) -> int:
    args = build_parser().parse_args(argv)
    try:
        return run(args)
    except AuthenticationError as exc:
        print(f"error: {exc}", file=sys.stderr)
        return EXIT_AUTH
    except ConfigError as exc:
        print(f"config error: {exc}", file=sys.stderr)
        return EXIT_CONFIG
    except TCDError as exc:
        print(f"error: {exc}", file=sys.stderr)
        return EXIT_ERROR
    except KeyboardInterrupt:
        print("interrupted", file=sys.stderr)
        return EXIT_INTERRUPTED
    except Exception as exc:  # network failures on the index page, etc.
        log.debug("Unhandled error", exc_info=True)
        print(f"error: {exc}", file=sys.stderr)
        return EXIT_ERROR


if __name__ == "__main__":
    sys.exit(main())
