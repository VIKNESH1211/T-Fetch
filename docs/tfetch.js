/*!
 * T Fetch: Trinity College Dublin past papers, in one click.
 * Unofficial, student-made. https://github.com/VIKNESH1211/T-Fetch (GPL-3.0)
 *
 * Loaded by the "T Fetch" bookmark. On any other site it opens a sidebar that asks
 * which module you want, then continues on www.tcd.ie. There it logs in to the TCD
 * past papers pages with the details typed into it, and saves every paper for the
 * chosen modules as one zip. Your login is only ever typed and sent on www.tcd.ie,
 * and is never stored by T Fetch.
 */
(function () {
  "use strict";

  var VERSION = "2.3.0";
  var INDEX_PATH = "/academicregistry/exams/past-papers/annual/";
  var REQUEST_DELAY_MS = 1000;
  var PREFS_KEY = "tfetch:prefs";
  var CONTACT = "viknesh.datasci@gmail.com";
  var REPO = "https://github.com/VIKNESH1211/T-Fetch";
  var YEAR_PATH = /\/past-papers\/(\d{4}|annual-\d[\d-]*)\/?$/;
  var CODE = /^[A-Z]{2,}[A-Z0-9]*\d[A-Z0-9]*$/;

  var TCD_START = "https://www.tcd.ie/academicregistry/exams/";
  var HASH_KEY = "#t-fetch";
  // On TCD the sidebar can log in and download. Anywhere else it can only ask which
  // module you want, because browsers don't let one site read another's pages.
  var onTCD = location.hostname === "www.tcd.ie" || (window.TFETCH_DEV === true && !window.TFETCH_OFFSITE);
  if (window.TFetch && window.TFetch.toggle) { window.TFetch.toggle(); return; }

  // Module carried over from another site, as #t-fetch?m=BU1001,accounting (never any login details).
  function carriedModules() {
    var h = location.hash;
    if (h.indexOf(HASH_KEY) !== 0) return "";
    var m = /[?&]m=([^&]*)/.exec(h);
    try { return m ? decodeURIComponent(m[1]) : ""; } catch (e) { return ""; }
  }

  // ---------------------------------------------------------------- text
  var STEPS = [
    ["🔑", "Log in", "Your TCD username and web access password, typed right here."],
    ["🔎", "Pick a module", "The code (BU1001) or the name (financial accounting)."],
    ["⬇️", "Get every year", "Every past paper, from every year, in one zip."]
  ];
  var PRIVACY = [
    "Your username and password go straight from this browser to www.tcd.ie over HTTPS, the same as TCD's own login box. They are never sent anywhere else.",
    "T Fetch never stores your password. Your browser may offer to save it in its own password manager, and that's your choice.",
    "T Fetch has no server, analytics or tracking. The developer never receives your login, your downloads or anything about you.",
    "The T Fetch code itself is loaded from GitHub Pages when you open it. GitHub sees that like any website visit, but never your login.",
    "The only things remembered, in this browser, are your username and whether to skip this screen."
  ];
  var LEGAL = [
    "Unofficial, student-made tool. Not affiliated with or endorsed by Trinity College Dublin.",
    "It only fetches papers your own TCD account can already open, and doesn't get round any access controls.",
    "Past papers are © Trinity College Dublin. For your own study only: please don't re-upload or share them publicly.",
    "Use it in line with TCD's IT acceptable use policy. It downloads one file at a time, with a pause between each.",
    "Provided as-is under the GPL-3.0 licence, with no warranty."
  ];
  var STAFF_BEFORE = "This is a student project that does what students already do by hand: log in and download past papers one by one. If you feel it's off track, or you'd like anything changed or taken down, please email ";
  var STAFF_AFTER = ". I'll respond promptly and act on it.";

  // ---------------------------------------------------------------- prefs
  function loadPrefs() {
    if (!onTCD) return {};
    try { return JSON.parse(localStorage.getItem(PREFS_KEY)) || {}; } catch (e) { return {}; }
  }
  function savePrefs(p) {
    if (!onTCD) return; // never write to another site's storage
    try { localStorage.setItem(PREFS_KEY, JSON.stringify(p)); } catch (e) { /* private mode */ }
  }

  // ---------------------------------------------------------------- matching: code, PREFIX* or words from the module name
  function normalise(s) {
    return (s.toLowerCase().replace(/&/g, " and ").match(/[a-z0-9]+/g) || []).join(" ");
  }
  function rowCode(text) {
    var first = (text.split(/\s+/).filter(Boolean)[0] || "").toUpperCase();
    return CODE.test(first) ? first : null;
  }
  function yearLabel(text, url) {
    var m = /(20\d\d)\s*\/\s*(?:20)?(\d\d)/.exec(text);
    if (m) return m[1] + "-" + m[2];
    return url.replace(/\/+$/, "").split("/").pop();
  }
  function matchingCodes(query, entries) {
    var q = query.trim(), out = {};
    if (!q) return [];
    if (q.slice(-1) === "*") {
      var prefix = q.slice(0, -1).toUpperCase();
      entries.forEach(function (e) { if (e.code.indexOf(prefix) === 0) out[e.code] = 1; });
    } else if (q.indexOf(" ") < 0 && /\d/.test(q)) {
      entries.forEach(function (e) { if (e.code === q.toUpperCase()) out[e.code] = 1; });
    } else {
      var words = normalise(q);
      if (!words) return [];
      var needle = " " + words + " ";
      entries.forEach(function (e) { if ((" " + normalise(e.text) + " ").indexOf(needle) >= 0) out[e.code] = 1; });
    }
    return Object.keys(out).sort();
  }

  // ---------------------------------------------------------------- network
  function AuthError() { this.message = "auth"; }

  function sameOrigin(url) {
    try { return new URL(url).origin === location.origin; } catch (e) { return false; }
  }

  function makeClient(username, password) {
    var header = "Basic " + btoa(unescape(encodeURIComponent(username + ":" + password)));
    return function get(url) {
      if (!sameOrigin(url)) return Promise.reject(new Error("Refused to send your login outside tcd.ie: " + url));
      return fetch(url, { headers: { Authorization: header }, credentials: "omit", cache: "no-store", redirect: "follow" })
        .then(function (r) {
          if (r.status === 401) throw new AuthError();
          if (!sameOrigin(r.url || url)) throw new Error("The page redirected outside tcd.ie, so T Fetch stopped.");
          if (!r.ok) throw new Error("tcd.ie returned an error (" + r.status + ").");
          return r;
        });
    };
  }

  function parse(html) { return new DOMParser().parseFromString(html, "text/html"); }

  function findYearPages(doc, base) {
    var years = {};
    Array.prototype.forEach.call(doc.querySelectorAll("a[href]"), function (a) {
      var url;
      try { url = new URL(a.getAttribute("href"), base).href; } catch (e) { return; }
      if (YEAR_PATH.test(new URL(url).pathname) && !years[url]) years[url] = yearLabel(a.textContent, url);
    });
    return years;
  }

  function entriesFromPage(doc, pageUrl, year) {
    var entries = [];
    Array.prototype.forEach.call(doc.querySelectorAll("tr"), function (tr) {
      var text = Array.prototype.map.call(tr.children, function (c) { return c.textContent; })
        .join(" ").replace(/\s+/g, " ").trim();
      var code = rowCode(text);
      if (!code) return;
      var pdfs = [];
      Array.prototype.forEach.call(tr.querySelectorAll("a[href]"), function (a) {
        var href = a.getAttribute("href"), u;
        try { u = new URL(href, pageUrl); } catch (e) { return; }
        if (u.pathname.toLowerCase().slice(-4) === ".pdf") pdfs.push(u.href);
      });
      if (pdfs.length) entries.push({ year: year, code: code, text: text, pdfs: pdfs });
    });
    return entries;
  }

  function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }

  // ---------------------------------------------------------------- zip (stored, no compression: PDFs are already compressed)
  var CRC_TABLE = (function () {
    var t = new Uint32Array(256);
    for (var n = 0; n < 256; n++) {
      var c = n;
      for (var k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1;
      t[n] = c >>> 0;
    }
    return t;
  })();
  function crc32(bytes) {
    var c = 0xFFFFFFFF;
    for (var i = 0; i < bytes.length; i++) c = CRC_TABLE[(c ^ bytes[i]) & 0xFF] ^ (c >>> 8);
    return (c ^ 0xFFFFFFFF) >>> 0;
  }
  function makeZip(files) {
    var enc = new TextEncoder(), parts = [], central = [], offset = 0;
    var d = new Date();
    var time = (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1);
    var date = ((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate();
    files.forEach(function (f) {
      var name = enc.encode(f.name), crc = crc32(f.data), size = f.data.length;
      var lh = new DataView(new ArrayBuffer(30));
      lh.setUint32(0, 0x04034b50, true); lh.setUint16(4, 20, true); lh.setUint16(6, 0x0800, true);
      lh.setUint16(8, 0, true); lh.setUint16(10, time, true); lh.setUint16(12, date, true);
      lh.setUint32(14, crc, true); lh.setUint32(18, size, true); lh.setUint32(22, size, true);
      lh.setUint16(26, name.length, true); lh.setUint16(28, 0, true);
      parts.push(lh.buffer, name, f.data);
      var ch = new DataView(new ArrayBuffer(46));
      ch.setUint32(0, 0x02014b50, true); ch.setUint16(4, 20, true); ch.setUint16(6, 20, true);
      ch.setUint16(8, 0x0800, true); ch.setUint16(10, 0, true); ch.setUint16(12, time, true);
      ch.setUint16(14, date, true); ch.setUint32(16, crc, true); ch.setUint32(20, size, true);
      ch.setUint32(24, size, true); ch.setUint16(28, name.length, true);
      ch.setUint32(42, offset, true);
      central.push(ch.buffer, name);
      offset += 30 + name.length + size;
    });
    var cdSize = central.reduce(function (n, p) { return n + (p.byteLength || p.length); }, 0);
    var end = new DataView(new ArrayBuffer(22));
    end.setUint32(0, 0x06054b50, true); end.setUint16(8, files.length, true);
    end.setUint16(10, files.length, true); end.setUint32(12, cdSize, true); end.setUint32(16, offset, true);
    return new Blob(parts.concat(central, [end.buffer]), { type: "application/zip" });
  }
  function saveBlob(blob, filename) {
    var url = URL.createObjectURL(blob), a = document.createElement("a");
    a.href = url; a.download = filename; a.style.display = "none";
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 60000);
  }
  function safeName(s) { return s.replace(/[^\w .()-]/g, "_").replace(/^[ .]+|[ .]+$/g, "") || "paper"; }

  // ---------------------------------------------------------------- styles
  var CSS = [
    ":host{all:initial}",
    "*{box-sizing:border-box}",
    ".panel{position:fixed;top:12px;right:12px;bottom:12px;width:420px;max-width:calc(100vw - 24px);z-index:2147483647;display:flex;flex-direction:column;overflow:hidden;",
    "border-radius:28px;color:#F5EEF8;font:14px/1.5 -apple-system,BlinkMacSystemFont,'SF Pro Text','Segoe UI',Inter,Roboto,Helvetica,Arial,sans-serif;-webkit-font-smoothing:antialiased;",
    "background:radial-gradient(120% 60% at 100% 0%,rgba(196,120,196,.45),transparent 60%),radial-gradient(90% 50% at 0% 25%,rgba(122,90,248,.35),transparent 60%),radial-gradient(80% 40% at 50% 110%,rgba(216,242,106,.10),transparent 70%),rgba(22,15,28,.94);",
    "backdrop-filter:blur(28px) saturate(150%);-webkit-backdrop-filter:blur(28px) saturate(150%);",
    "border:1px solid rgba(255,255,255,.12);box-shadow:0 30px 80px rgba(10,4,16,.55),inset 0 1px 0 rgba(255,255,255,.08);",
    "transform:translateX(0);opacity:1;transition:transform .35s cubic-bezier(.2,.8,.2,1),opacity .25s}",
    ".panel.hidden{transform:translateX(calc(100% + 24px));opacity:0}",
    "@media (prefers-reduced-motion:reduce){.panel{transition:none}}",
    ".view{display:flex;flex-direction:column;min-height:0;flex:1}",
    ".head{padding:24px 24px 14px;position:relative;flex:none}",
    ".brand{display:inline-flex;align-items:center;gap:8px;padding:6px 12px 6px 8px;border-radius:999px;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.12);font-size:12px;font-weight:600;letter-spacing:.2px;color:#EBDDF3}",
    ".dot{width:18px;height:18px;border-radius:50%;background:linear-gradient(135deg,#E9C8FF,#9C7BFF);display:inline-grid;place-items:center;color:#1B1222;font-size:11px;font-weight:800}",
    ".head h1{margin:14px 0 0;font-size:26px;line-height:1.15;font-weight:700;letter-spacing:-.4px}",
    ".head p{margin:8px 0 0;color:rgba(245,238,248,.66);font-size:13px}",
    ".x{position:absolute;top:18px;right:18px;width:36px;height:36px;border-radius:50%;border:1px solid rgba(255,255,255,.14);background:rgba(255,255,255,.08);color:#F5EEF8;font-size:15px;cursor:pointer;display:grid;place-items:center}",
    ".x:hover{background:rgba(255,255,255,.16)}",
    ".body{flex:1;overflow:auto;padding:8px 18px 16px;min-height:0;scrollbar-width:thin;scrollbar-color:rgba(255,255,255,.2) transparent}",
    ".card{background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.10);border-radius:22px;padding:18px;margin-bottom:12px;box-shadow:inset 0 1px 0 rgba(255,255,255,.05)}",
    ".card h2{margin:0 0 12px;font-size:15px;font-weight:650;display:flex;align-items:center;gap:10px}",
    ".n{width:24px;height:24px;border-radius:50%;display:inline-grid;place-items:center;font-size:12px;font-weight:700;color:#1B1222;background:#D8F26A}",
    ".card h3{margin:16px 0 8px;font-size:14px;font-weight:650}",
    ".card h3:first-child{margin-top:0}",
    ".steps{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin-bottom:12px}",
    ".step{background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.10);border-radius:20px;padding:12px}",
    ".step .e{width:34px;height:34px;border-radius:50%;display:grid;place-items:center;font-size:16px;background:rgba(255,255,255,.10);border:1px solid rgba(255,255,255,.14)}",
    ".step b{display:block;margin:10px 0 2px;font-size:13px}.step span{color:rgba(245,238,248,.62);font-size:12px;line-height:1.35;display:block}",
    "ul{margin:0;padding-left:18px}li{margin-bottom:7px;font-size:13px;color:rgba(245,238,248,.82)}",
    "li::marker{color:#C9A8F5}",
    ".staff{background:linear-gradient(135deg,rgba(201,168,245,.16),rgba(216,242,106,.08));border:1px solid rgba(255,255,255,.12);border-radius:16px;padding:12px 14px;font-size:13px;color:rgba(245,238,248,.86)}",
    "a{color:#E2C7FF}",
    "label{display:block;font-weight:600;margin:0 0 6px;font-size:12px;color:rgba(245,238,248,.72);letter-spacing:.2px}",
    "input[type=text],input[type=password]{width:100%;padding:12px 16px;border:1px solid rgba(255,255,255,.12);border-radius:14px;font:inherit;font-size:14px;color:#F5EEF8;background:rgba(10,6,14,.45);outline:none;transition:border-color .15s,box-shadow .15s}",
    "input::placeholder{color:rgba(245,238,248,.38)}",
    "input:focus{border-color:#C9A8F5;box-shadow:0 0 0 4px rgba(201,168,245,.18)}",
    "input:disabled{opacity:.6}",
    ".hint{color:rgba(245,238,248,.5);font-size:12px;margin-top:7px}",
    ".foot{flex:none;padding:14px 18px 18px;display:flex;align-items:center;justify-content:space-between;gap:8px}",
    ".check{display:flex;align-items:center;gap:8px;font-size:12px;color:rgba(245,238,248,.72);font-weight:500;margin:0}",
    ".check input{accent-color:#C9A8F5;width:16px;height:16px}",
    ".btn{border:0;border-radius:999px;padding:13px 15px;white-space:nowrap;font:650 14px/1 -apple-system,BlinkMacSystemFont,'Segoe UI',Inter,Roboto,Arial,sans-serif;cursor:pointer;transition:transform .12s,filter .15s,background .15s}",
    ".btn:active{transform:scale(.98)}",
    ".primary{background:linear-gradient(135deg,#F1D9FF,#B79CFF);color:#1B1222;box-shadow:0 10px 30px rgba(183,156,255,.35)}.primary:hover{filter:brightness(1.06)}",
    ".ghost{background:rgba(255,255,255,.08);color:#F5EEF8;border:1px solid rgba(255,255,255,.14)}.ghost:hover{background:rgba(255,255,255,.14)}",
    ".btn:disabled{opacity:.45;cursor:default;transform:none}",
    ".btn:focus-visible,.x:focus-visible,.link:focus-visible{outline:2px solid #D8F26A;outline-offset:2px}",
    ".row{display:flex;gap:8px;flex-wrap:wrap;margin:4px 0 14px}",
    ".row .primary{flex:1}",
    ".bar{height:6px;border-radius:6px;background:rgba(255,255,255,.08);overflow:hidden;margin-bottom:10px}",
    ".bar i{display:block;height:100%;width:0;border-radius:6px;background:linear-gradient(90deg,#C9A8F5,#D8F26A);transition:width .3s}",
    ".status{font-weight:600;margin-bottom:10px;min-height:20px;color:#F5EEF8}",
    ".status.ok{color:#D8F26A}.status.err{color:#FF9DB0}",
    ".log{background:rgba(10,6,14,.45);border:1px solid rgba(255,255,255,.08);border-radius:16px;padding:12px 14px;font:12px/1.6 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;min-height:96px;max-height:220px;overflow:auto;white-space:pre-wrap;color:rgba(245,238,248,.78)}",
    ".link{background:none;border:0;color:#E2C7FF;font:inherit;font-size:12px;cursor:pointer;padding:0}",
    ".muted{color:rgba(245,238,248,.5);font-size:12px}",
    ".muted a{color:rgba(245,238,248,.6)}",
    "[hidden]{display:none!important}",
    ".trust{display:grid;gap:14px}",
    ".tr{display:flex;gap:12px;align-items:flex-start}",
    ".tr .e{flex:none;width:34px;height:34px;border-radius:50%;display:grid;place-items:center;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.12)}",
    ".tr b{display:block;font-size:13px}.tr span{display:block;font-size:12px;color:rgba(245,238,248,.62);line-height:1.4}",
    "summary{cursor:pointer;font-weight:600;font-size:13px;color:#E2C7FF;list-style:none;display:flex;justify-content:space-between;gap:8px}",
    "summary::-webkit-details-marker{display:none}",
    "summary::after{content:'+';font-size:16px;line-height:1}details[open]>summary::after{content:'−'}",
    ".more[open] summary{margin-bottom:14px}",
    ".field+.field{margin-top:14px}",
    ".pw{position:relative}.pw input{padding-right:72px}",
    ".eye{position:absolute;right:8px;top:50%;transform:translateY(-50%);border:0;border-radius:999px;padding:7px 11px;background:rgba(255,255,255,.10);color:#E2C7FF;font-size:12px;font-weight:600;font-family:inherit;cursor:pointer}",
    ".eye:hover{background:rgba(255,255,255,.16)}.eye:focus-visible{outline:2px solid #D8F26A;outline-offset:2px}",
    "input[aria-invalid=true]{border-color:#FF9DB0;box-shadow:0 0 0 4px rgba(255,157,176,.14)}",
    ".ferr{color:#FF9DB0;font-size:12px;font-weight:600;margin-top:7px}.ferr:empty{display:none}",
    ".center{text-align:center;max-width:320px}",
    ".notice{margin-bottom:12px;padding:12px 14px;border-radius:16px;background:rgba(216,242,106,.10);border:1px solid rgba(216,242,106,.28);font-size:13px;font-weight:600}",
    ".actions{display:grid;gap:12px;justify-items:center;margin:4px 0 16px}",
    ".wide{width:100%;padding:15px 18px;font-size:15px}",
    ".progress{margin-bottom:12px}",
    ".logwrap{margin-top:4px}.logwrap .log{margin-top:10px}",
    "@media (max-width:460px){.steps{grid-template-columns:minmax(0,1fr)}}"
  ].join("");

  // ---------------------------------------------------------------- DOM helpers
  function el(tag, attrs, children) {
    var n = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) {
      if (k === "text") n.textContent = attrs[k];
      else if (k === "class") n.className = attrs[k];
      else if (k.slice(0, 2) === "on") n.addEventListener(k.slice(2), attrs[k]);
      else n.setAttribute(k, attrs[k]);
    });
    (children || []).forEach(function (c) { if (c) n.appendChild(typeof c === "string" ? document.createTextNode(c) : c); });
    return n;
  }
  function list(items) { return el("ul", null, items.map(function (t) { return el("li", { text: t }); })); }

  // ---------------------------------------------------------------- UI
  var prefs = loadPrefs();
  var host = el("div", { id: "t-fetch-root" });
  var shadow = host.attachShadow({ mode: "open" });
  shadow.appendChild(el("style", { text: CSS }));
  var panel = el("div", { class: "panel hidden", role: "complementary", "aria-label": "T Fetch" });
  shadow.appendChild(panel);

  function closeBtn() { return el("button", { class: "x", title: "Close T Fetch", "aria-label": "Close", text: "✕", onclick: hide }); }

  // home view
  function head(title, sub) {
    return el("div", { class: "head" }, [
      closeBtn(),
      el("span", { class: "brand" }, [el("span", { class: "dot", text: "T" }), "T Fetch"]),
      el("h1", { text: title }),
      el("p", { text: sub })
    ]);
  }
  var TRUST = [
    ["🔒", "Your password stays in this browser", "It only goes to www.tcd.ie, and T Fetch never saves it."],
    ["🙈", "No tracking", "No servers, accounts or analytics. Nothing is sent to the developer."],
    ["🎓", "Unofficial", "Student-made. Not affiliated with Trinity College Dublin."]
  ];
  var skip = el("input", { type: "checkbox" });
  skip.checked = !!prefs.skipHome;
  var home = el("div", { class: "view" }, [
    head("Hey Trinity folks 👋", "Every past paper for your module, from every year, in one zip. For any course."),
    el("div", { class: "body" }, [
      el("div", { class: "steps" }, STEPS.map(function (s) {
        return el("div", { class: "step" }, [el("div", { class: "e", text: s[0] }), el("b", { text: s[1] }), el("span", { text: s[2] })]);
      })),
      el("div", { class: "card trust" }, TRUST.map(function (t) {
        return el("div", { class: "tr" }, [el("span", { class: "e", "aria-hidden": "true", text: t[0] }), el("div", null, [el("b", { text: t[1] }), el("span", { text: t[2] })])]);
      })),
      el("details", { class: "card more" }, [
        el("summary", { text: "Read the full privacy, legal and staff notes" }),
        el("h3", { text: "🔐 Your privacy" }), list(PRIVACY),
        el("h3", { text: "⚖️ Legal and fair use" }), list(LEGAL),
        el("h3", { text: "🎓 A note for Trinity staff" }),
        el("div", { class: "staff" }, [STAFF_BEFORE, el("a", { href: "mailto:" + CONTACT + "?subject=T%20Fetch", text: CONTACT }), STAFF_AFTER])
      ])
    ]),
    el("div", { class: "foot" }, [
      el("label", { class: "check" }, [skip, "Skip this next time"]),
      el("button", { class: "btn primary", text: "Get started →", onclick: function () {
        prefs.skipHome = skip.checked; savePrefs(prefs); show("main");
      } })
    ])
  ]);

  // main view
  var fid = 0;
  function field(labelText, input, hintText, extra) {
    var id = "tf-" + (++fid), err = el("div", { class: "ferr", id: id + "-e", "aria-live": "polite" });
    input.id = id;
    input.setAttribute("aria-describedby", id + "-e" + (hintText ? " " + id + "-h" : ""));
    input._err = err;
    input.addEventListener("input", function () { clearError(input); });
    return el("div", { class: "field" }, [
      el("label", { for: id, text: labelText }),
      extra ? el("div", { class: "pw" }, [input, extra]) : input,
      err,
      hintText ? el("div", { class: "hint", id: id + "-h", text: hintText }) : null
    ]);
  }
  function fieldError(input, msg) { input.setAttribute("aria-invalid", "true"); input._err.textContent = msg; input.focus(); }
  function clearError(input) { input.removeAttribute("aria-invalid"); input._err.textContent = ""; }

  var user = el("input", { type: "text", name: "username", autocomplete: "username", spellcheck: "false", autocapitalize: "off", placeholder: "e.g. jbloggs" });
  user.value = prefs.username || "";
  var pass = el("input", { type: "password", name: "password", autocomplete: "current-password" });
  var eye = el("button", { class: "eye", type: "button", text: "Show", "aria-label": "Show password", "aria-pressed": "false", onclick: function () {
    var showing = pass.type === "text";
    pass.type = showing ? "password" : "text";
    eye.textContent = showing ? "Show" : "Hide";
    eye.setAttribute("aria-pressed", String(!showing));
    eye.setAttribute("aria-label", showing ? "Show password" : "Hide password");
  } });
  var modules = el("input", { type: "text", placeholder: "BU1001 or financial accounting", spellcheck: "false", autocomplete: "off" });

  var downloadBtn = el("button", { class: "btn primary wide", type: "submit", text: "⬇  Download papers" });
  var listBtn = el("button", { class: "link", type: "button", text: "Or preview the list first" });
  var cancelBtn = el("button", { class: "btn ghost wide", type: "button", text: "Cancel", hidden: "" });
  var againBtn = el("button", { class: "btn ghost wide", type: "button", text: "Get another module", hidden: "" });

  var bar = el("i");
  var status = el("div", { class: "status", role: "status", "aria-live": "polite" });
  var log = el("div", { class: "log" });
  var logBox = el("details", { class: "logwrap" }, [el("summary", { text: "Show details" }), log]);
  var progress = el("div", { class: "progress", hidden: "" }, [el("div", { class: "bar" }, [bar]), status, logBox]);

  var notice = el("div", { class: "notice", role: "status", hidden: "" });
  var form = el("form", { autocomplete: "on", novalidate: "" }, [
    el("div", { class: "card" }, [
      el("h2", null, [el("span", { class: "n", text: "1" }), "Your TCD login"]),
      field("Username", user),
      field("Password", pass, "Your local web access password, the one TCD's past papers page asks for.", eye)
    ]),
    el("div", { class: "card" }, [
      el("h2", null, [el("span", { class: "n", text: "2" }), "Which module?"]),
      field("Module code or name", modules, "Several modules? Separate them with commas.")
    ]),
    el("div", { class: "actions" }, [downloadBtn, cancelBtn, listBtn])
  ]);
  var main = el("div", { class: "view" }, [
    head("Get your past papers", "🔒 Your password stays in this browser and only goes to tcd.ie."),
    el("div", { class: "body" }, [notice, form, progress, againBtn]),
    el("div", { class: "foot" }, [
      el("button", { class: "link", type: "button", text: "← Privacy & help", onclick: function () { show("home"); } }),
      el("span", { class: "muted" }, [el("a", { href: REPO, target: "_blank", rel: "noopener", text: "v" + VERSION })])
    ])
  ]);
  // view used on any site other than TCD
  var offModules = el("input", { type: "text", placeholder: "BU1001 or financial accounting", spellcheck: "false", autocomplete: "off" });
  var offForm = el("form", { novalidate: "" }, [
    el("div", { class: "card" }, [
      el("h2", null, [el("span", { class: "n", text: "1" }), "Which module?"]),
      field("Module code or name", offModules, "Several modules? Separate them with commas.")
    ]),
    el("div", { class: "actions" }, [
      el("button", { class: "btn primary wide", type: "submit", text: "Continue on TCD →" }),
      el("div", { class: "hint center", text: "TCD's exams page opens. Click T Fetch in your bookmarks bar once more, enter your password, and your papers download." })
    ])
  ]);
  offForm.addEventListener("submit", function (ev) {
    ev.preventDefault();
    var q = offModules.value.split(",").map(function (x) { return x.trim(); }).filter(Boolean).join(", ");
    if (!q) { fieldError(offModules, "Enter a module code like BU1001, or a module name."); return; }
    location.href = TCD_START + HASH_KEY + "?m=" + encodeURIComponent(q);
  });
  var away = el("div", { class: "view" }, [
    head("Hey Trinity folks 👋", "Every past paper for your module, from every year, in one zip. For any course."),
    el("div", { class: "body" }, [
      offForm,
      el("div", { class: "card trust" }, TRUST.map(function (t) {
        return el("div", { class: "tr" }, [el("span", { class: "e", "aria-hidden": "true", text: t[0] }), el("div", null, [el("b", { text: t[1] }), el("span", { text: t[2] })])]);
      })),
      el("details", { class: "card more" }, [
        el("summary", { text: "Read the full privacy, legal and staff notes" }),
        el("h3", { text: "🔐 Your privacy" }), list(PRIVACY),
        el("h3", { text: "⚖️ Legal and fair use" }), list(LEGAL),
        el("h3", { text: "🎓 A note for Trinity staff" }),
        el("div", { class: "staff" }, [STAFF_BEFORE, el("a", { href: "mailto:" + CONTACT + "?subject=T%20Fetch", text: CONTACT }), STAFF_AFTER])
      ])
    ]),
    el("div", { class: "foot" }, [
      el("span", { class: "muted", text: "Your login is only ever typed on tcd.ie." }),
      el("span", { class: "muted" }, [el("a", { href: REPO, target: "_blank", rel: "noopener", text: "v" + VERSION })])
    ])
  ]);

  panel.appendChild(home);
  panel.appendChild(main);
  panel.appendChild(away);
  panel.addEventListener("keydown", function (e) { if (e.key === "Escape" && !running) hide(); });

  function show(which) {
    home.style.display = which === "home" ? "" : "none";
    main.style.display = which === "main" ? "" : "none";
    away.style.display = which === "away" ? "" : "none";
    Array.prototype.forEach.call(panel.querySelectorAll(".body"), function (b) { b.scrollTop = 0; });
    if (which === "main") setTimeout(function () { (user.value ? (pass.value ? modules : pass) : user).focus(); }, 50);
    if (which === "away") setTimeout(function () { offModules.focus(); }, 50);
  }
  function hide() { panel.classList.add("hidden"); }
  function open() { panel.classList.remove("hidden"); }
  function toggle() { panel.classList.contains("hidden") ? open() : hide(); }

  function write(line) { log.textContent += line + "\n"; log.scrollTop = log.scrollHeight; }
  function setStatus(text, kind) { status.textContent = text; status.className = "status" + (kind ? " " + kind : ""); }
  function setProgress(frac) { bar.style.width = Math.round(Math.max(0, Math.min(1, frac)) * 100) + "%"; }
  var running = false;
  function busy(on) {
    running = on; notice.hidden = true;
    downloadBtn.hidden = listBtn.hidden = on;
    cancelBtn.hidden = !on; cancelBtn.disabled = false;
    [user, pass, modules, eye].forEach(function (i) { i.disabled = on; });
    if (on) { progress.hidden = false; againBtn.hidden = true; }
  }

  // ---------------------------------------------------------------- run
  var cancelled = false;
  cancelBtn.addEventListener("click", function () { cancelled = true; cancelBtn.disabled = true; setStatus("Stopping after the current file…"); });
  listBtn.addEventListener("click", function () { run(true); });
  form.addEventListener("submit", function (ev) { ev.preventDefault(); run(false); });
  againBtn.addEventListener("click", function () {
    modules.value = ""; progress.hidden = true; againBtn.hidden = true; setProgress(0);
    modules.focus();
  });

  function friendly(err) {
    if (err instanceof AuthError) return "Your username or password wasn't accepted.";
    if (err instanceof TypeError) return "Couldn't reach tcd.ie. Check your internet connection and try again.";
    return err && err.message ? err.message : "Something went wrong.";
  }

  function run(listOnly) {
    var u = user.value.trim(), p = pass.value;
    var queries = modules.value.split(",").map(function (q) { return q.trim(); }).filter(Boolean);
    [user, pass, modules].forEach(clearError);
    if (!u) { fieldError(user, "Enter your TCD username."); return; }
    if (!p) { fieldError(pass, "Enter your password."); return; }
    if (!queries.length) { fieldError(modules, "Enter a module code like BU1001, or a module name."); return; }

    prefs.username = u; savePrefs(prefs);
    cancelled = false; log.textContent = ""; logBox.open = false; setProgress(0.02); busy(true);
    setStatus("Logging in…");
    var get = makeClient(u, p), indexUrl = location.origin + INDEX_PATH;

    get(indexUrl)
      .then(function (r) { return r.text().then(function (html) { return findYearPages(parse(html), r.url || indexUrl); }); })
      .then(function (years) {
        var urls = Object.keys(years);
        if (!urls.length) throw new Error("The TCD past papers page has changed, so T Fetch can't read it right now.");
        write("Found " + urls.length + " year pages.");
        var entries = [], i = 0;
        return urls.reduce(function (chain, url) {
          return chain.then(function () {
            if (cancelled) return;
            setStatus("Checking " + years[url] + " (" + (i + 1) + " of " + urls.length + ")…");
            return get(url).then(function (r) { return r.text(); }).then(function (html) {
              entries = entries.concat(entriesFromPage(parse(html), url, years[url]));
            }).catch(function (e) {
              if (e instanceof AuthError) throw e;
              write("Couldn't read " + years[url] + ": " + friendly(e));
            }).then(function () { i++; setProgress(0.05 + 0.35 * i / urls.length); });
          });
        }, Promise.resolve()).then(function () { return entries; });
      })
      .then(function (entries) {
        if (cancelled) { finish("Stopped.", ""); return; }
        var codes = {};
        queries.forEach(function (q) {
          var hit = matchingCodes(q, entries);
          write("“" + q + "” → " + (hit.join(", ") || "no module found"));
          hit.forEach(function (c) { codes[c] = 1; });
        });
        var seen = {}, papers = [];
        entries.forEach(function (e) {
          if (codes[e.code]) e.pdfs.forEach(function (url) {
            if (!seen[url]) { seen[url] = 1; papers.push({ code: e.code, year: e.year, url: url }); }
          });
        });
        papers.sort(function (a, b) { return (a.code + a.year + a.url).localeCompare(b.code + b.year + b.url); });

        if (!papers.length) {
          finish("No papers found.", "err");
          fieldError(modules, "No module matched. Try the module name, or just part of it.");
          return;
        }
        if (listOnly) {
          papers.forEach(function (pp) { write(pp.code + "  " + pp.year + "  " + decodeURIComponent(pp.url.split("/").pop())); });
          logBox.open = true;
          finish("Found " + papers.length + " paper(s). Press Download to save them.", "ok");
          return;
        }
        return downloadAll(get, papers, Object.keys(codes));
      })
      .catch(function (err) {
        finish(friendly(err), "err");
        if (err instanceof AuthError) { fieldError(pass, "Not accepted. Check your username and password."); pass.select(); }
      });
  }

  function downloadAll(get, papers, codes) {
    var files = [], names = {}, failures = 0, done = 0;
    return papers.reduce(function (chain, pp) {
      return chain.then(function () {
        if (cancelled) return;
        setStatus("Downloading " + (done + 1) + " of " + papers.length + "…");
        return sleep(done ? REQUEST_DELAY_MS : 0)
          .then(function () { return get(pp.url); })
          .then(function (r) { return r.arrayBuffer(); })
          .then(function (buf) {
            var bytes = new Uint8Array(buf);
            if (!(bytes[0] === 0x25 && bytes[1] === 0x50 && bytes[2] === 0x44 && bytes[3] === 0x46)) throw new Error("response is not a PDF");
            var base = safeName(pp.year + " " + decodeURIComponent(pp.url.split("/").pop()));
            var name = pp.code + "/" + base, n = 2;
            while (names[name]) name = pp.code + "/" + base.replace(/(\.pdf)?$/i, " (" + n++ + ")$1");
            names[name] = 1;
            files.push({ name: name, data: bytes });
            write("✓ " + pp.code + " " + pp.year);
          })
          .catch(function (e) {
            if (e instanceof AuthError) throw e;
            failures++; write("✗ " + pp.code + " " + pp.year + ": " + friendly(e));
          })
          .then(function () { done++; setProgress(0.4 + 0.6 * done / papers.length); });
      });
    }, Promise.resolve()).then(function () {
      if (!files.length) { finish(cancelled ? "Stopped before anything was saved." : "Couldn't download any papers. Try again in a few minutes.", "err"); return; }
      var zipName = safeName("T Fetch - " + (codes.length <= 3 ? codes.join(" ") : codes.length + " modules")) + ".zip";
      saveBlob(makeZip(files), zipName);
      var msg = "🎉 Saved " + files.length + " paper(s) to “" + zipName + "” in your Downloads.";
      if (failures) msg += " " + failures + " couldn't be downloaded; see details.";
      if (cancelled) msg += " Stopped early.";
      finish(msg, failures ? "err" : "ok");
      againBtn.hidden = false;
    });
  }

  function finish(text, kind) {
    setStatus(text, kind); setProgress(kind === "ok" ? 1 : 0); busy(false);
    setTimeout(function () { (againBtn.hidden ? progress : againBtn).scrollIntoView({ block: "nearest", behavior: "smooth" }); }, 0);
  }

  // ---------------------------------------------------------------- start
  (document.body || document.documentElement).appendChild(host);
  var carried = onTCD ? carriedModules() : "";
  if (!onTCD) {
    show("away");
  } else if (carried) {
    modules.value = carried;
    try { history.replaceState(null, "", location.pathname + location.search); } catch (e) { /* ignore */ }
    show("main");
    notice.textContent = "👋 You're on TCD now. " + (user.value ? "Enter your password" : "Enter your TCD login") + " and press Download.";
    notice.hidden = false;
  } else {
    show(prefs.skipHome ? "main" : "home");
  }
  requestAnimationFrame(function () { requestAnimationFrame(open); });
  window.TFetch = { toggle: toggle, version: VERSION };
})();
