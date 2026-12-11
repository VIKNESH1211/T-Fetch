"""Desktop window for students who don't use the terminal."""
from __future__ import annotations

import logging
import os
import queue
import subprocess
import sys
import threading
import tkinter as tk
import webbrowser
from pathlib import Path
from tkinter import filedialog, messagebox, ttk
from typing import List, Optional

import requests

from tfetch import __version__, credentials, notices, theme
from tfetch.catalog import Paper
from tfetch.config import Settings
from tfetch.exceptions import AuthenticationError, LayoutChangedError, UnsafeURLError
from tfetch.service import Result, fetch_papers

DEFAULT_FOLDER = Path.home() / "Documents" / "T Fetch"
POLL_MS = 100


class _QueueHandler(logging.Handler):
    def __init__(self, q: "queue.Queue") -> None:
        super().__init__(logging.INFO)
        self._q = q

    def emit(self, record: logging.LogRecord) -> None:
        self._q.put(("log", self.format(record)))


def friendly_error(exc: BaseException) -> str:
    if isinstance(exc, AuthenticationError):
        return "Your username or password wasn't accepted. Check them and try again."
    if isinstance(exc, (requests.ConnectionError, requests.Timeout)):
        return "Couldn't reach tcd.ie. Check your internet connection and try again."
    if isinstance(exc, LayoutChangedError):
        return "The TCD past papers page has changed, so the app can't read it right now."
    if isinstance(exc, UnsafeURLError):
        return "Stopped: the page tried to send your login somewhere other than tcd.ie."
    if isinstance(exc, requests.HTTPError):
        return f"tcd.ie returned an error ({exc}). Try again in a few minutes."
    return f"Something went wrong: {exc}"


def open_folder(path: Path) -> None:
    path.mkdir(parents=True, exist_ok=True)
    if sys.platform == "darwin":
        subprocess.Popen(["open", str(path)])
    elif os.name == "nt":
        os.startfile(str(path))  # type: ignore[attr-defined]
    else:
        subprocess.Popen(["xdg-open", str(path)])


class App:
    def __init__(self, root: tk.Tk) -> None:
        self.root = root
        self.events: "queue.Queue" = queue.Queue()
        self.stop = threading.Event()
        self.worker: Optional[threading.Thread] = None

        prefs = credentials.load_prefs()
        self.username = tk.StringVar(value=prefs.username)
        saved_pw = credentials.load_password(prefs.username) if prefs.remember else None
        self.password = tk.StringVar(value=saved_pw or "")
        self.remember = tk.BooleanVar(value=prefs.remember)
        self.modules = tk.StringVar()
        self.folder = tk.StringVar(value=prefs.output_dir or str(DEFAULT_FOLDER))
        self.status = tk.StringVar(value="Enter your TCD login and a module, then press Download.")
        self.skip_home = tk.BooleanVar(value=prefs.skip_home)

        self._build()
        self._attach_logging()
        self.root.after(POLL_MS, self._poll)

    # ---------- layout ----------
    def _build(self) -> None:
        self.root.title("T Fetch")
        self.root.minsize(660, 720)
        theme.apply(self.root)
        self.root.columnconfigure(0, weight=1)
        self.root.rowconfigure(0, weight=1)
        self.home = self._build_home()
        self.main = self._build_main()
        self.root.bind("<Return>", self._on_return)
        if self.skip_home.get():
            self.show_main()
        else:
            self.show_home()

    def show_home(self) -> None:
        self.main.grid_remove()
        self.home.grid()
        self.notes.yview_moveto(0)
        self.start_btn.focus_set()

    def show_main(self) -> None:
        self.home.grid_remove()
        self.main.grid()
        self._first_field().focus_set()

    def _on_return(self, _event=None) -> None:
        if self.home.winfo_ismapped():
            self._leave_home()
        else:
            self._start(list_only=False)

    def _leave_home(self) -> None:
        prefs = credentials.load_prefs()
        if prefs.skip_home != self.skip_home.get():
            prefs.skip_home = self.skip_home.get()
            credentials.save_prefs(prefs)
        self.show_main()

    def _link(self, parent: tk.Misc, text: str, command, style: str = "Link.TLabel") -> ttk.Label:
        label = ttk.Label(parent, text=text, style=style, cursor="hand2")
        label.bind("<Button-1>", lambda _e: command())
        return label

    # ----- home screen -----
    def _build_home(self) -> ttk.Frame:
        screen = ttk.Frame(self.root)
        screen.grid(row=0, column=0, sticky="nsew")
        screen.columnconfigure(0, weight=1)
        screen.rowconfigure(2, weight=1)

        theme.header(screen, "Hey Trinity folks 👋",
                     "T Fetch  ·  " + notices.TAGLINE + "\n" + notices.UNOFFICIAL
                     ).grid(row=0, sticky="ew")

        steps = ttk.Frame(screen, padding=(20, 18, 20, 0))
        steps.grid(row=1, sticky="ew")
        for i, (emoji, title, body) in enumerate(notices.STEPS):
            steps.columnconfigure(i, weight=1, uniform="step")
            c = theme.card(steps, padding=14)
            c.grid(row=0, column=i, sticky="nsew", padx=(0 if i == 0 else 6, 0 if i == 2 else 6))
            ttk.Label(c.body, text=emoji, style="CardBody.TLabel",
                      font=theme.F_STEP_EMOJI).pack(anchor="w")
            ttk.Label(c.body, text=title, style="CardTitle.TLabel").pack(anchor="w", pady=(6, 2))
            ttk.Label(c.body, text=body, style="CardMuted.TLabel", wraplength=170,
                      justify="left").pack(anchor="w")

        notes_area = ttk.Frame(screen, padding=(20, 14, 20, 0))
        notes_area.grid(row=2, sticky="nsew")
        notes_area.columnconfigure(0, weight=1)
        notes_area.rowconfigure(0, weight=1)
        c = theme.card(notes_area, padding=0)
        c.grid(row=0, column=0, sticky="nsew")
        c.body.columnconfigure(0, weight=1)
        c.body.rowconfigure(0, weight=1)
        text = tk.Text(c.body, wrap="word", relief="flat", background=theme.CARD,
                       foreground=theme.TEXT, padx=20, pady=14, cursor="arrow", height=12,
                       width=60, font=theme.F_BODY, highlightthickness=0, borderwidth=0)
        text.grid(row=0, column=0, sticky="nsew")
        scroll = ttk.Scrollbar(c.body, command=text.yview)
        scroll.grid(row=0, column=1, sticky="ns")
        text["yscrollcommand"] = scroll.set
        self._fill_notices(text)
        self.notes = text

        bottom = ttk.Frame(screen, padding=20)
        bottom.grid(row=3, sticky="ew")
        ttk.Checkbutton(bottom, text="Skip this screen next time",
                        variable=self.skip_home).pack(side="left")
        self.start_btn = ttk.Button(bottom, text="Get started  →", style="Accent.TButton",
                                    command=self._leave_home)
        self.start_btn.pack(side="right")
        return screen

    def _fill_notices(self, text: tk.Text) -> None:
        text.tag_configure("h", font=theme.F_CARD_TITLE, spacing1=12, spacing3=6)
        text.tag_configure("p", lmargin1=4, lmargin2=22, spacing3=6, foreground=theme.TEXT)
        text.tag_configure("note", lmargin1=4, lmargin2=4, spacing3=6, foreground=theme.TEXT)
        text.tag_configure("staff", background=theme.PRIMARY_SOFT, lmargin1=4, lmargin2=4,
                           rmargin=4, spacing1=6, spacing3=10)
        text.tag_configure("link", foreground=theme.PRIMARY, underline=True)
        text.tag_bind("link", "<Button-1>", lambda _e: self._email())
        text.tag_bind("link", "<Enter>", lambda _e: text.configure(cursor="hand2"))
        text.tag_bind("link", "<Leave>", lambda _e: text.configure(cursor="arrow"))

        def section(title: str, items) -> None:
            text.insert("end", title + "\n", "h")
            for item in items:
                text.insert("end", "•  " + item + "\n", "p")

        section("🔐  Your privacy", notices.PRIVACY)
        section("⚖️  Legal and fair use", notices.LEGAL)
        text.insert("end", "🎓  A note for Trinity staff\n", "h")
        before, after = notices.FACULTY_NOTE.split(notices.CONTACT_EMAIL, 1)
        text.insert("end", before, ("note", "staff"))
        text.insert("end", notices.CONTACT_EMAIL, ("note", "staff", "link"))
        text.insert("end", after + "\n", ("note", "staff"))
        text.configure(state="disabled")
        text.yview_moveto(0)

    def _email(self) -> None:
        webbrowser.open(f"mailto:{notices.CONTACT_EMAIL}?subject=TCD%20Past%20Papers%20app")

    # ----- download screen -----
    def _build_main(self) -> ttk.Frame:
        screen = ttk.Frame(self.root)
        screen.grid(row=0, column=0, sticky="nsew")
        screen.columnconfigure(0, weight=1)
        screen.rowconfigure(2, weight=1)

        theme.header(screen, "📚  T Fetch",
                     "🔒  Your login stays on this laptop and is only sent to tcd.ie."
                     ).grid(row=0, sticky="ew")

        form = ttk.Frame(screen, padding=(20, 18, 20, 0))
        form.grid(row=1, sticky="ew")
        form.columnconfigure(0, weight=1)
        form.columnconfigure(1, weight=1)

        # card 1: login
        login = theme.card(form)
        login.grid(row=0, column=0, sticky="nsew", padx=(0, 7))
        b = login.body
        b.columnconfigure(0, weight=1)
        ttk.Label(b, text="1   Your TCD login", style="CardTitle.TLabel").grid(
            row=0, sticky="w", pady=(0, 10))
        ttk.Label(b, text="Username", style="Card.TLabel").grid(row=1, sticky="w")
        user_entry = ttk.Entry(b, textvariable=self.username)
        user_entry.grid(row=2, sticky="ew", pady=(3, 10))
        ttk.Label(b, text="Password", style="Card.TLabel").grid(row=3, sticky="w")
        ttk.Entry(b, textvariable=self.password, show="•").grid(row=4, sticky="ew", pady=(3, 10))
        ttk.Checkbutton(b, text="Remember me on this laptop", variable=self.remember,
                        style="Card.TCheckbutton").grid(row=5, sticky="w")
        self._link(b, "Forget my login", self._forget, "CardLink.TLabel").grid(
            row=6, sticky="w", pady=(4, 0))

        # card 2: module + folder
        what = theme.card(form)
        what.grid(row=0, column=1, sticky="nsew", padx=(7, 0))
        b = what.body
        b.columnconfigure(0, weight=1)
        ttk.Label(b, text="2   Which module?", style="CardTitle.TLabel").grid(
            row=0, column=0, columnspan=2, sticky="w", pady=(0, 10))
        ttk.Label(b, text="Code or name", style="Card.TLabel").grid(row=1, sticky="w")
        module_entry = ttk.Entry(b, textvariable=self.modules)
        module_entry.grid(row=2, column=0, columnspan=2, sticky="ew", pady=(3, 3))
        ttk.Label(b, text="e.g. BU1001 or financial accounting.\nSeveral? Use commas.",
                  style="CardMuted.TLabel", justify="left").grid(row=3, sticky="w", pady=(0, 10))
        ttk.Label(b, text="Save to", style="Card.TLabel").grid(row=4, sticky="w")
        ttk.Entry(b, textvariable=self.folder).grid(row=5, column=0, sticky="ew", pady=(3, 0))
        ttk.Button(b, text="Browse", style="Small.Ghost.TButton", command=self._browse).grid(
            row=5, column=1, padx=(6, 0), pady=(3, 0))

        # actions
        actions = ttk.Frame(form)
        actions.grid(row=1, column=0, columnspan=2, sticky="ew", pady=(16, 0))
        self.download_btn = ttk.Button(actions, text="⬇   Download papers", style="Accent.TButton",
                                       command=lambda: self._start(list_only=False))
        self.download_btn.pack(side="left")
        self.find_btn = ttk.Button(actions, text="👀  Just show what's there",
                                   style="Ghost.TButton",
                                   command=lambda: self._start(list_only=True))
        self.find_btn.pack(side="left", padx=8)
        self.cancel_btn = ttk.Button(actions, text="Cancel", style="Ghost.TButton",
                                     command=self._cancel, state="disabled")
        self.cancel_btn.pack(side="left")
        ttk.Button(actions, text="📂  Open folder", style="Ghost.TButton",
                   command=lambda: open_folder(Path(self.folder.get()).expanduser())
                   ).pack(side="right")

        # progress + log
        out = ttk.Frame(screen, padding=(20, 16, 20, 0))
        out.grid(row=2, sticky="nsew")
        out.columnconfigure(0, weight=1)
        out.rowconfigure(2, weight=1)
        self.progress = ttk.Progressbar(out, mode="determinate", value=0,
                                        style="Accent.Horizontal.TProgressbar")
        self.progress.grid(row=0, sticky="ew")
        self.status_label = ttk.Label(out, textvariable=self.status, style="Status.TLabel",
                                      wraplength=600, justify="left")
        self.status_label.grid(row=1, sticky="w", pady=(8, 8))
        c = theme.card(out, padding=0)
        c.grid(row=2, sticky="nsew")
        c.body.columnconfigure(0, weight=1)
        c.body.rowconfigure(0, weight=1)
        self.log = tk.Text(c.body, height=8, wrap="word", state="disabled", relief="flat",
                           background=theme.LOG_BG, foreground=theme.TEXT, font=theme.F_SMALL,
                           padx=14, pady=10, highlightthickness=0, borderwidth=0)
        self.log.grid(row=0, column=0, sticky="nsew")
        scroll = ttk.Scrollbar(c.body, command=self.log.yview)
        scroll.grid(row=0, column=1, sticky="ns")
        self.log["yscrollcommand"] = scroll.set

        footer = ttk.Frame(screen, padding=(20, 10, 20, 14))
        footer.grid(row=3, sticky="ew")
        self._link(footer, "← Home · privacy & legal", self.show_home).pack(side="left")
        ttk.Label(footer, text=f"v{__version__}", style="Muted.TLabel").pack(side="right")

        self._module_entry, self._user_entry = module_entry, user_entry
        return screen

    def _set_status(self, text: str, kind: str = "") -> None:
        self.status.set(text)
        style = {"ok": "Success.Status.TLabel", "error": "Error.Status.TLabel"}.get(
            kind, "Status.TLabel")
        self.status_label.configure(style=style)

    def _first_field(self) -> ttk.Entry:
        if not self.username.get() or not self.password.get():
            return self._user_entry
        return self._module_entry

    def _attach_logging(self) -> None:
        handler = _QueueHandler(self.events)
        handler.setFormatter(logging.Formatter("%(message)s"))
        pkg = logging.getLogger("tfetch")
        pkg.addHandler(handler)
        pkg.setLevel(logging.INFO)

    # ---------- actions ----------
    def _browse(self) -> None:
        chosen = filedialog.askdirectory(initialdir=self.folder.get() or str(Path.home()))
        if chosen:
            self.folder.set(chosen)

    def _forget(self) -> None:
        credentials.forget(self.username.get().strip())
        self.password.set("")
        self.remember.set(False)
        self._set_status("Login forgotten. Nothing about it is saved on this laptop now.", "ok")

    def _cancel(self) -> None:
        self.stop.set()
        self._set_status("Stopping after the current file…")

    def _write(self, line: str) -> None:
        self.log.configure(state="normal")
        self.log.insert("end", line + "\n")
        self.log.see("end")
        self.log.configure(state="disabled")

    def _start(self, list_only: bool) -> None:
        if self.worker and self.worker.is_alive():
            return
        user, pw = self.username.get().strip(), self.password.get()
        queries = [q.strip() for q in self.modules.get().split(",") if q.strip()]
        folder = Path(self.folder.get().strip() or DEFAULT_FOLDER).expanduser()
        if not user or not pw:
            messagebox.showinfo("T Fetch", "Enter your TCD username and password first.")
            return
        if not queries:
            messagebox.showinfo("T Fetch",
                                "Type a module code (like BU1001) or a module name.")
            return

        self._save_prefs(user, pw, folder)
        settings = Settings(username=user, password=pw, output_dir=folder)
        self.stop.clear()
        self.log.configure(state="normal")
        self.log.delete("1.0", "end")
        self.log.configure(state="disabled")
        self._busy(True)
        self._set_status("Logging in and looking through every year's papers… "
                         "this takes a minute ☕")
        self.worker = threading.Thread(
            target=self._run, args=(settings, queries, folder, list_only), daemon=True)
        self.worker.start()

    def _save_prefs(self, user: str, pw: str, folder: Path) -> None:
        remember = self.remember.get()
        if remember and not credentials.save_password(user, pw):
            remember = False
            self._write("Couldn't save your password on this computer; "
                        "you'll need to type it next time.")
        if not remember:
            credentials.forget(user)
        credentials.save_prefs(credentials.Prefs(
            username=user if remember else "", output_dir=str(folder), remember=remember,
            skip_home=self.skip_home.get()))

    def _run(self, settings: Settings, queries: List[str], folder: Path, list_only: bool) -> None:
        try:
            result = fetch_papers(settings, queries, out_dir=folder,
                                  list_only=list_only, stop=self.stop)
            self.events.put(("done", (result, list_only)))
        except Exception as exc:  # shown to the user, not raised
            logging.getLogger(__name__).debug("Run failed", exc_info=True)
            self.events.put(("error", exc))

    def _busy(self, busy: bool) -> None:
        state = "disabled" if busy else "normal"
        self.download_btn.configure(state=state)
        self.find_btn.configure(state=state)
        self.cancel_btn.configure(state="normal" if busy else "disabled")
        if busy:
            self.progress.configure(mode="indeterminate")
            self.progress.start(12)
        else:
            self.progress.stop()
            self.progress.configure(mode="determinate", value=0)

    def _poll(self) -> None:
        try:
            while True:
                kind, payload = self.events.get_nowait()
                if kind == "log":
                    self._write(payload)
                elif kind == "done":
                    self._busy(False)
                    self._finished(*payload)
                elif kind == "error":
                    self._busy(False)
                    message = friendly_error(payload)
                    self._set_status(message, "error")
                    messagebox.showerror("T Fetch", message)
        except queue.Empty:
            pass
        self.root.after(POLL_MS, self._poll)

    def _finished(self, result: Result, list_only: bool) -> None:
        for query, codes in result.matches.items():
            self._write(f"“{query}” → {', '.join(sorted(codes)) or 'no module found'}")
        missing = [q for q, codes in result.matches.items() if not codes]

        if not result.papers:
            hint = " Try the module name instead of the code, or check the spelling." \
                if missing else ""
            self._set_status(f"No papers found.{hint}", "error")
            return

        if list_only:
            self._list(result.papers)
            self._set_status(f"Found {len(result.papers)} paper(s). Press Download to save them.",
                             "ok")
            return

        saved, had = len(result.report.saved), len(result.report.skipped)
        parts = [f"Saved {saved} paper(s)"]
        if had:
            parts.append(f"{had} you already had")
        if result.cancelled:
            parts.append("stopped early")
        if result.failures:
            parts.append(f"{len(result.failures)} couldn't be downloaded (see below)")
            for failure in result.failures:
                self._write(f"Couldn't get: {failure}")
        done = ", ".join(parts) + "."
        self._set_status(("🎉 " + done) if saved and not result.failures else done,
                         "error" if result.failures else "ok")
        if saved:
            open_folder(Path(self.folder.get()).expanduser())

    def _list(self, papers: List[Paper]) -> None:
        for p in papers:
            self._write(f"{p.code}  {p.year}  {p.url.rsplit('/', 1)[-1]}")


def main() -> None:
    root = tk.Tk()
    App(root)
    root.mainloop()


if __name__ == "__main__":
    main()
