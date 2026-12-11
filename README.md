<h1 align="center">T Fetch: Trinity College Dublin Past Papers Downloader</h1>

<p align="center">
  <strong>Download every TCD past exam paper for your module, from every year, in one click.</strong><br>
  A free, unofficial desktop app for Trinity College Dublin students, for any course.
</p>

<p align="center">
  <a href="https://github.com/VIKNESH1211/T-Fetch/releases/latest">
    <img src="https://img.shields.io/badge/Download%20T%20Fetch-Mac%20%26%20Windows-5B5BD6?style=for-the-badge&logo=github&logoColor=white" alt="Download T Fetch for Mac and Windows" height="48">
  </a>
</p>

<p align="center">
  <a href="https://github.com/VIKNESH1211/T-Fetch/releases/latest"><img src="https://img.shields.io/github/v/release/VIKNESH1211/T-Fetch?label=latest%20version&color=5B5BD6" alt="Latest version"></a>
  <img src="https://img.shields.io/badge/platform-macOS%20%7C%20Windows-lightgrey" alt="Platforms: macOS and Windows">
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-GPL--3.0-blue" alt="License: GPL-3.0"></a>
</p>

<p align="center">
  <img src="docs/home.png" alt="T Fetch home screen" width="49%">
  <img src="docs/screenshot.png" alt="T Fetch downloading Trinity College Dublin past papers" width="49%">
</p>

---

## Overview

Finding **Trinity College Dublin past papers** usually means logging in to the TCD website again and again, opening each academic year's page and downloading every exam paper by hand.

**T Fetch** does this for you. Enter your TCD login and a module code or name, and it collects every **TCD annual past exam paper** for that module, across all available years, into one organised folder on your computer.

- **Any course:** Business, Law, Medicine, Engineering, Science, Arts and more
- **Search by code or name:** `BU1001` or `financial accounting`
- **Every year at once:** papers are named by year and grouped by module
- **Private by design:** your login stays on your laptop and is only sent to `tcd.ie`
- **Free and open source:** no accounts, ads or tracking

---

## Download and install

**[Download the latest version](https://github.com/VIKNESH1211/T-Fetch/releases/latest)** and choose the file for your computer:

| Computer                                | File                                    |
|-----------------------------------------|-----------------------------------------|
| Mac with Apple chip (M1, M2, M3, M4 …)  | `T-Fetch-mac-apple-silicon.zip`         |
| Mac with Intel chip                     | `T-Fetch-mac-intel.zip`                 |
| Windows 10 or 11                        | `T-Fetch-windows.exe`                   |

To check your Mac, open the Apple menu → **About This Mac**. "Chip: Apple M…" means Apple chip.

**Mac:** open the zip and drag **T Fetch** into Applications.
**Windows:** save the `.exe` anywhere, for example your Desktop.

**First launch.** T Fetch is not distributed through an app store, so your computer asks for confirmation the first time:

- **macOS:** open **System Settings → Privacy & Security**, scroll down and select **Open Anyway**.
- **Windows:** on the "Windows protected your PC" message, select **More info → Run anyway**.

This is only needed once.

---

## How to download Trinity past papers

1. Open T Fetch and select **Get started**.
2. Enter your **TCD username and password**. Select **Remember me** to skip this step next time.
3. Enter a **module code** (`BU1001`) or **module name** (`financial accounting`). Separate several modules with commas.
4. Select **Download papers**. The search across all years takes about a minute, and the folder opens when it finishes.

Papers are saved to **Documents → T Fetch**, in one folder per module:

```
T Fetch/
└── BU1001/
    ├── 2021-22 BU1001.pdf
    ├── 2022-23 BU1001.pdf
    └── 2023-24 BU1001.pdf
```

Running T Fetch again later downloads only new papers.

**Troubleshooting.** If no papers are found, try the module name, or part of it (`accounting`). If your login is not accepted, check it and try again; T Fetch stops after one attempt, so it cannot lock your account.

---

## Privacy

- Your login is sent only to `www.tcd.ie`, over a secure (HTTPS) connection, the same way a browser logs in. T Fetch refuses to send it anywhere else.
- With **Remember me**, your password is stored in your operating system's password manager (**Keychain** on macOS, **Credential Manager** on Windows), never in a plain file. **Forget my login** removes it.
- T Fetch has no analytics, tracking, accounts or servers. The developer never receives your login, your downloads or any other information about you, so no personal data is processed by the developer. Your TCD login is governed by [Trinity's privacy policy](https://www.tcd.ie/privacy/).

## Legal and fair use

- **Unofficial.** T Fetch is an independent, student-made tool. It is not affiliated with, endorsed by or supported by Trinity College Dublin.
- **No special access.** It downloads only papers that your own TCD account can already open in a browser, and does not bypass any access control.
- **Copyright.** Past exam papers are © Trinity College Dublin. Use them for personal study only, and do not re-upload or publicly share them.
- **Responsible use.** Use T Fetch in line with TCD's IT acceptable use policy. It downloads one file at a time, with a pause between requests, to avoid putting load on college servers.
- **No warranty.** T Fetch is provided as-is under the [GPL-3.0 licence](LICENSE). Changes to the TCD website may stop it working.

## A note for Trinity College Dublin staff

T Fetch is a student project. It automates what students already do by hand, logging in and downloading past papers one at a time, using each student's own credentials and with paced requests.

If you have any concerns, or would like anything changed or the project taken down, please contact **[viknesh.datasci@gmail.com](mailto:viknesh.datasci@gmail.com)**. Requests will be answered promptly and acted on.

---

<p align="center">
  <a href="https://github.com/VIKNESH1211/T-Fetch/releases/latest"><strong>Download T Fetch</strong></a> ·
  <a href="https://viknesh1211.github.io/T-Fetch/">Website</a> ·
  <a href="src/README.md">Developer guide</a> ·
  <a href="https://github.com/VIKNESH1211/T-Fetch/issues">Report a problem</a>
</p>

<sub>Keywords: Trinity College Dublin past papers, TCD past papers, TCD exam papers, Trinity past exam papers, TCD annual examinations, past papers downloader.</sub>
