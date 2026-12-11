"""Exception hierarchy. Every error the app raises on purpose derives from TCDError."""


class TCDError(Exception):
    """Base class for expected, user-facing errors."""


class ConfigError(TCDError):
    """Missing or invalid configuration (environment / .env)."""


class AuthenticationError(TCDError):
    """The server rejected the credentials. Never retried: repeated bad logins can lock the account."""


class UnsafeURLError(TCDError):
    """Refused to send credentials to a URL outside the configured TCD origin."""


class LayoutChangedError(TCDError):
    """The index page no longer looks the way the scraper expects."""


class NotAPDFError(TCDError):
    """A download did not return a PDF (often a login or error page)."""
