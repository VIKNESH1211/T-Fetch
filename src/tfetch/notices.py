"""Text shown on the app's home screen: how it works, privacy, legal, and a note for TCD staff.

Keep this in step with the matching sections of README.md.
"""

CONTACT_EMAIL = "viknesh.datasci@gmail.com"

TAGLINE = "Every past paper for your module, from every year, in one click."
UNOFFICIAL = "An unofficial app made by a student. Works for any course."

STEPS = [  # (emoji, title, body) shown as three cards on the home screen
    ("🔑", "Log in once", "Your TCD username and password. Tick “Remember me” to skip this next time."),
    ("🔎", "Pick a module", "Type the code (BU1001) or the name (financial accounting)."),
    ("⬇️", "Get every year", "All past papers land in one tidy folder on your laptop."),
]

PRIVACY = [
    "Your login stays on this computer. It is only ever sent to www.tcd.ie, over a secure "
    "(https) connection, the same way your browser logs you in.",
    "If you tick “Remember me”, the password is kept in your computer's own password "
    "store (Keychain on Mac, Credential Manager on Windows), never in a plain file. "
    "“Forget my login” removes it.",
    "No analytics, tracking, accounts or servers. The developer never receives your login, "
    "your downloads or anything else about you.",
    "The only things saved are the papers you download and, if you choose, your username "
    "and save folder.",
]

LEGAL = [
    "This is an unofficial, student-made tool. It is not affiliated with or endorsed by "
    "Trinity College Dublin.",
    "It only fetches papers your own TCD account can already open in a browser. "
    "It doesn't get round any access controls.",
    "Past papers are © Trinity College Dublin. Use them for your own study only: "
    "please don't re-upload or share them publicly.",
    "Use it in line with TCD's IT acceptable use policy. The app downloads one file at "
    "a time, with a pause between each, to stay gentle on college servers.",
    "Provided as-is, with no warranty.",
]

FACULTY_NOTE = (
    "This is a student project that saves time by doing what students already do by hand: "
    "log in and download past papers one by one. If you feel it's off track, or you'd like "
    "anything changed or taken down, please email {email}. "
    "I'll respond promptly and act on it."
).format(email=CONTACT_EMAIL)
