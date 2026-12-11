"""The app's look: colours, fonts and widget styles, in one place (Tk's version of a stylesheet)."""
from __future__ import annotations

import sys
import tkinter as tk
from tkinter import ttk

# ---- palette ----
BG = "#F4F6FB"            # window background
CARD = "#FFFFFF"          # cards
BORDER = "#E3E7F0"
TEXT = "#1F2433"
MUTED = "#6B7285"
PRIMARY = "#5B5BD6"       # friendly indigo
PRIMARY_DARK = "#4646B8"
PRIMARY_SOFT = "#ECECFD"  # tints, hover backgrounds
ON_PRIMARY = "#FFFFFF"
HEADER_SUB = "#D9DAFB"
SUCCESS = "#178A5B"
ERROR = "#C9372C"
LOG_BG = "#F8F9FC"

# ---- fonts ----
if sys.platform == "darwin":
    FAMILY = "Helvetica Neue"
elif sys.platform.startswith("win"):
    FAMILY = "Segoe UI"
else:
    FAMILY = "DejaVu Sans"

F_BODY = (FAMILY, 13)
F_SMALL = (FAMILY, 11)
F_LABEL = (FAMILY, 13, "bold")
F_CARD_TITLE = (FAMILY, 15, "bold")
F_TITLE = (FAMILY, 24, "bold")
F_SUBTITLE = (FAMILY, 13)
F_BUTTON = (FAMILY, 13, "bold")
F_STEP_EMOJI = (FAMILY, 26)

if sys.platform.startswith("win"):  # Windows renders the same point sizes larger
    F_BODY, F_SMALL, F_LABEL = (FAMILY, 10), (FAMILY, 9), (FAMILY, 10, "bold")
    F_CARD_TITLE, F_TITLE, F_SUBTITLE = (FAMILY, 12, "bold"), (FAMILY, 19, "bold"), (FAMILY, 10)
    F_BUTTON, F_STEP_EMOJI = (FAMILY, 10, "bold"), (FAMILY, 20)


def apply(root: tk.Tk) -> ttk.Style:
    root.configure(background=BG)
    style = ttk.Style(root)
    style.theme_use("clam")  # the one built-in theme that honours custom colours everywhere

    style.configure(".", background=BG, foreground=TEXT, font=F_BODY,
                    bordercolor=BORDER, focuscolor=PRIMARY)
    style.configure("TFrame", background=BG)
    style.configure("Card.TFrame", background=CARD)

    style.configure("TLabel", background=BG, foreground=TEXT)
    style.configure("Muted.TLabel", foreground=MUTED, font=F_SMALL)
    style.configure("Card.TLabel", background=CARD, font=F_LABEL)
    style.configure("CardTitle.TLabel", background=CARD, font=F_CARD_TITLE)
    style.configure("CardMuted.TLabel", background=CARD, foreground=MUTED, font=F_SMALL)
    style.configure("CardBody.TLabel", background=CARD, foreground=TEXT, font=F_BODY)
    style.configure("Link.TLabel", foreground=PRIMARY, font=F_SMALL)
    style.configure("CardLink.TLabel", background=CARD, foreground=PRIMARY, font=F_SMALL)
    style.configure("Status.TLabel", font=F_LABEL)
    style.configure("Success.Status.TLabel", foreground=SUCCESS, font=F_LABEL)
    style.configure("Error.Status.TLabel", foreground=ERROR, font=F_LABEL)

    style.configure("TEntry", fieldbackground=CARD, foreground=TEXT, padding=(10, 8),
                    bordercolor=BORDER, lightcolor=BORDER, darkcolor=BORDER,
                    insertcolor=TEXT)
    style.map("TEntry", bordercolor=[("focus", PRIMARY)], lightcolor=[("focus", PRIMARY)],
              darkcolor=[("focus", PRIMARY)])

    style.configure("TCheckbutton", background=BG, foreground=TEXT, font=F_SMALL,
                    indicatorbackground=CARD, indicatorforeground=PRIMARY)
    style.map("TCheckbutton", background=[("active", BG)],
              indicatorbackground=[("selected", PRIMARY_SOFT)])
    style.configure("Card.TCheckbutton", background=CARD)
    style.map("Card.TCheckbutton", background=[("active", CARD)])

    style.configure("Accent.TButton", background=PRIMARY, foreground=ON_PRIMARY,
                    font=F_BUTTON, padding=(20, 10), borderwidth=0,
                    lightcolor=PRIMARY, darkcolor=PRIMARY, bordercolor=PRIMARY)
    style.map("Accent.TButton",
              background=[("disabled", "#B9B9EE"), ("pressed", PRIMARY_DARK),
                          ("active", PRIMARY_DARK)],
              lightcolor=[("active", PRIMARY_DARK)], darkcolor=[("active", PRIMARY_DARK)],
              foreground=[("disabled", ON_PRIMARY)])

    style.configure("Ghost.TButton", background=CARD, foreground=PRIMARY, font=F_BUTTON,
                    padding=(16, 10), bordercolor=BORDER, lightcolor=CARD, darkcolor=CARD)
    style.map("Ghost.TButton",
              background=[("disabled", BG), ("pressed", PRIMARY_SOFT), ("active", PRIMARY_SOFT)],
              foreground=[("disabled", "#A7ACBB")],
              bordercolor=[("active", PRIMARY)])

    style.configure("Small.Ghost.TButton", padding=(10, 6), font=F_SMALL)
    style.configure("Accent.Horizontal.TProgressbar", background=PRIMARY, troughcolor=PRIMARY_SOFT,
                    bordercolor=BG, lightcolor=PRIMARY, darkcolor=PRIMARY, thickness=6)
    style.configure("Vertical.TScrollbar", background=BG, troughcolor=CARD, bordercolor=CARD,
                    arrowcolor=MUTED, lightcolor=BG, darkcolor=BG)
    return style


def card(parent: tk.Misc, padding: int = 18) -> tk.Frame:
    """A white panel with a thin border. Put widgets inside the returned .body frame."""
    outer = tk.Frame(parent, background=CARD, highlightthickness=1,
                     highlightbackground=BORDER, highlightcolor=BORDER, bd=0)
    body = ttk.Frame(outer, style="Card.TFrame", padding=padding)
    body.pack(fill="both", expand=True)
    outer.body = body  # type: ignore[attr-defined]
    return outer


def header(parent: tk.Misc, title: str, subtitle: str) -> tk.Frame:
    band = tk.Frame(parent, background=PRIMARY, padx=24, pady=20)
    tk.Label(band, text=title, font=F_TITLE, background=PRIMARY, foreground=ON_PRIMARY,
             anchor="w").pack(fill="x")
    tk.Label(band, text=subtitle, font=F_SUBTITLE, background=PRIMARY, foreground=HEADER_SUB,
             anchor="w", justify="left").pack(fill="x", pady=(4, 0))
    return band
