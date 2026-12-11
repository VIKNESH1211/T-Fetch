# T Fetch 📚

*Every past paper for your module, fetched in one click. An unofficial, student-made app.*

Hey Trinity folks 👋

Tired of logging in over and over and clicking through every year's page just to find past papers for one module? Same.

**T Fetch** does it for you. Type your login and the module, press **Download**, and every past paper from every year lands in one tidy folder. **Any course**, not just Computer Science.

🔐 **Your login stays on your laptop.** It only ever goes to Trinity's own website, never to anyone else.

<p>
  <img src="docs/home.png" alt="The app's home screen" width="49%">
  <img src="docs/screenshot.png" alt="The app's download screen" width="49%">
</p>

> 🎓 **Trinity staff:** this is an unofficial student project. If you feel it's off track, please email **[viknesh.datasci@gmail.com](mailto:viknesh.datasci@gmail.com)**. [More below](#-a-note-for-trinity-staff).

---

## How to use it

### 1. Download the app

Go to the **[latest release](../../releases/latest)** and pick the file for your computer:

| Your computer                         | Download                                |
|---------------------------------------|-----------------------------------------|
| Mac with Apple chip (M1, M2, M3, M4…) | `T-Fetch-mac-apple-silicon.zip` |
| Older Mac with Intel chip             | `T-Fetch-mac-intel.zip`         |
| Windows                               | `T-Fetch-windows.exe`           |

Not sure which Mac? Apple menu  → **About This Mac**. "Chip: Apple M…" means Apple chip.

### 2. Open it

- **Mac:** double-click the zip, drag **T Fetch** into Applications, and open it.
- **Windows:** double-click the `.exe`.

The first time, your computer will warn you because the app isn't from the App Store. That's normal for small free apps:

- **Mac:** go to **System Settings → Privacy & Security**, scroll down, press **Open Anyway**.
- **Windows:** on the blue "Windows protected your PC" box, press **More info → Run anyway**.

You only do this once.

### 3. Get your papers

1. Read the welcome screen and press **Get started**.
2. Type your **TCD username and password**. Tick **Remember me** so you don't have to type it again.
3. Type your **module**: the code (`BU1001`) or the name (`financial accounting`). Several? Separate them with commas.
4. Press **Download papers** ☕. It takes a minute to look through every year, then your folder opens by itself.

Papers are saved in **Documents → T Fetch**, one folder per module. Run it again next year: papers you already have are skipped.

**Stuck?** If no papers are found, try the module's name instead of its code, or just part of it (`accounting`). If your login isn't accepted, double-check it: the app stops after one try, so it won't lock your account.

---

## Privacy and legal ⚖️

**Your privacy**

- Your login is only ever sent to `www.tcd.ie` over a secure (https) connection, the same way your browser logs you in. The app refuses to send it anywhere else.
- If you tick **Remember me**, your password is kept in your computer's own password store (**Keychain** on Mac, **Credential Manager** on Windows), never in a plain file. **Forget my login** removes it.
- No analytics, tracking, accounts or servers. The developer never receives your login, your downloads or anything else about you, so no personal data is processed on our side. Your Trinity login itself is covered by [Trinity's privacy policy](https://www.tcd.ie/privacy/).

**Fair use**

- **Unofficial.** This is a student-made tool, not affiliated with or endorsed by Trinity College Dublin.
- **No special access.** It only fetches papers your own TCD account can already open in a browser. It doesn't get round any access controls.
- **Copyright.** Past papers are © Trinity College Dublin. Use them for your own study only, and please don't re-upload or share them publicly.
- **Be gentle.** Use it in line with TCD's IT acceptable use policy. The app downloads one file at a time, with a pause between each, so it doesn't strain college servers.
- **No warranty.** Provided as-is. If the TCD website changes, the app may stop working.

---

## 🎓 A note for Trinity staff

This is a student project that saves time by doing what students already do by hand: log in and download past papers one by one. It uses each student's own login, accesses nothing they couldn't already open, and paces its requests.

If you feel it's off track, or you'd like anything changed or taken down, please email **[viknesh.datasci@gmail.com](mailto:viknesh.datasci@gmail.com)**. I'll respond promptly and act on it.

---

🛠️ Developer? See the **[developer guide](src/README.md)** for the command-line version, settings and how it's built.

Good luck with exams 🍀
