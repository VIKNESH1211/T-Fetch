/*!
 * T Fetch: Trinity College Dublin past papers, in one click.
 * Unofficial, student-made. https://github.com/VIKNESH1211/T-Fetch (GPL-3.0)
 *
 * Loaded by the "T Fetch" bookmark while on a www.tcd.ie page. It opens a sidebar,
 * logs in to the TCD past papers pages with the details typed into it, and saves
 * every paper for the chosen modules as one zip. Your login is only ever sent to
 * www.tcd.ie, and is never stored by T Fetch.
 */
(function () {
  "use strict";

  var VERSION = "2.0.0";
  var INDEX_PATH = "/academicregistry/exams/past-papers/annual/";
  var REQUEST_DELAY_MS = 1000;
  var PREFS_KEY = "tfetch:prefs";
  var CONTACT = "viknesh.datasci@gmail.com";
  var REPO = "https://github.com/VIKNESH1211/T-Fetch";
  var YEAR_PATH = /\/past-papers\/(\d{4}|annual-\d[\d-]*)\/?$/;
  var CODE = /^[A-Z]{2,}[A-Z0-9]*\d[A-Z0-9]*$/;

  var allowed = location.hostname === "www.tcd.ie" || window.TFETCH_DEV === true;
  if (!allowed) {
    location.href = "https://www.tcd.ie/academicregistry/exams/#t-fetch";
    return;
  }
  if (window.TFetch && window.TFetch.toggle) { window.TFetch.toggle(); return; }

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
    try { return JSON.parse(localStorage.getItem(PREFS_KEY)) || {}; } catch (e) { return {}; }
  }
  function savePrefs(p) {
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
    ".panel{position:fixed;top:0;right:0;width:420px;max-width:100vw;height:100vh;z-index:2147483647;display:flex;flex-direction:column;",
    "background:#F4F6FB;color:#1F2433;font:14px/1.5 -apple-system,BlinkMacSystemFont,'Segoe UI','Helvetica Neue',Arial,sans-serif;",
    "box-shadow:-12px 0 40px rgba(31,36,51,.22);transform:translateX(0);transition:transform .25s ease}",
    ".panel.hidden{transform:translateX(105%)}",
    ".view{display:flex;flex-direction:column;min-height:0;flex:1}",
    ".head{background:#5B5BD6;color:#fff;padding:22px 22px 20px;position:relative;flex:none}",
    ".head h1{margin:0;font-size:22px;line-height:1.2;font-weight:700}",
    ".head p{margin:6px 0 0;color:#D9DAFB;font-size:13px}",
    ".x{position:absolute;top:12px;right:12px;width:30px;height:30px;border-radius:8px;border:0;background:rgba(255,255,255,.14);color:#fff;font-size:16px;cursor:pointer}",
    ".x:hover{background:rgba(255,255,255,.26)}",
    ".body{flex:1;overflow:auto;padding:16px 18px;min-height:0}",
    ".card{background:#fff;border:1px solid #E3E7F0;border-radius:12px;padding:16px;margin-bottom:12px}",
    ".card h2{margin:0 0 10px;font-size:15px}",
    ".card h3{margin:14px 0 6px;font-size:14px}",
    ".card h3:first-child{margin-top:0}",
    ".steps{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin-bottom:12px}",
    ".step{background:#fff;border:1px solid #E3E7F0;border-radius:12px;padding:12px}",
    ".step .e{font-size:22px}.step b{display:block;margin:4px 0 2px;font-size:13px}.step span{color:#6B7285;font-size:12px;line-height:1.35;display:block}",
    "ul{margin:0;padding-left:18px}li{margin-bottom:6px;font-size:13px}",
    ".staff{background:#ECECFD;border-radius:10px;padding:12px;font-size:13px}",
    "a{color:#5B5BD6}",
    "label{display:block;font-weight:600;margin:10px 0 4px;font-size:13px}",
    "label:first-of-type{margin-top:0}",
    "input[type=text],input[type=password]{width:100%;padding:10px 12px;border:1px solid #D7DCE8;border-radius:9px;font:inherit;color:#1F2433;background:#fff;outline:none}",
    "input:focus{border-color:#5B5BD6;box-shadow:0 0 0 3px #ECECFD}",
    ".hint{color:#6B7285;font-size:12px;margin-top:5px}",
    ".foot{flex:none;padding:12px 18px;display:flex;align-items:center;justify-content:space-between;gap:8px;border-top:1px solid #E3E7F0;background:#F4F6FB}",
    ".check{display:flex;align-items:center;gap:6px;font-size:12px;color:#1F2433;font-weight:400;margin:0}",
    ".btn{border:0;border-radius:10px;padding:11px 16px;font:600 14px/1 inherit;font-family:inherit;cursor:pointer}",
    ".primary{background:#5B5BD6;color:#fff}.primary:hover{background:#4646B8}",
    ".ghost{background:#fff;color:#5B5BD6;border:1px solid #E3E7F0}.ghost:hover{background:#ECECFD;border-color:#5B5BD6}",
    ".btn:disabled{opacity:.5;cursor:default}",
    ".row{display:flex;gap:8px;flex-wrap:wrap;margin:4px 0 12px}",
    ".row .primary{flex:1}",
    ".bar{height:6px;border-radius:6px;background:#ECECFD;overflow:hidden;margin-bottom:8px}",
    ".bar i{display:block;height:100%;width:0;background:#5B5BD6;transition:width .3s}",
    ".status{font-weight:600;margin-bottom:8px;min-height:20px}",
    ".status.ok{color:#178A5B}.status.err{color:#C9372C}",
    ".log{background:#F8F9FC;border:1px solid #E3E7F0;border-radius:10px;padding:10px 12px;font-size:12px;min-height:90px;max-height:220px;overflow:auto;white-space:pre-wrap;color:#3A4052}",
    ".link{background:none;border:0;color:#5B5BD6;font:inherit;font-size:12px;cursor:pointer;padding:0}",
    ".muted{color:#6B7285;font-size:12px}",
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
  var skip = el("input", { type: "checkbox" });
  skip.checked = !!prefs.skipHome;
  var home = el("div", { class: "view" }, [
    el("div", { class: "head" }, [
      closeBtn(),
      el("h1", { text: "Hey Trinity folks 👋" }),
      el("p", { text: "T Fetch · every past paper for your module, from every year, in one click. Unofficial and student-made, for any course." })
    ]),
    el("div", { class: "body" }, [
      el("div", { class: "steps" }, STEPS.map(function (s) {
        return el("div", { class: "step" }, [el("div", { class: "e", text: s[0] }), el("b", { text: s[1] }), el("span", { text: s[2] })]);
      })),
      el("div", { class: "card" }, [
        el("h3", { text: "🔐 Your privacy" }), list(PRIVACY),
        el("h3", { text: "⚖️ Legal and fair use" }), list(LEGAL),
        el("h3", { text: "🎓 A note for Trinity staff" }),
        el("div", { class: "staff" }, [STAFF_BEFORE, el("a", { href: "mailto:" + CONTACT + "?subject=T%20Fetch", text: CONTACT }), STAFF_AFTER])
      ])
    ]),
    el("div", { class: "foot" }, [
      el("label", { class: "check" }, [skip, "Skip this screen next time"]),
      el("button", { class: "btn primary", text: "Get started →", onclick: function () {
        prefs.skipHome = skip.checked; savePrefs(prefs); show("main");
      } })
    ])
  ]);

  // main view
  var user = el("input", { type: "text", name: "username", autocomplete: "username", spellcheck: "false", autocapitalize: "off" });
  user.value = prefs.username || "";
  var pass = el("input", { type: "password", name: "password", autocomplete: "current-password" });
  var modules = el("input", { type: "text", placeholder: "BU1001, financial accounting", spellcheck: "false" });
  var bar = el("i"), status = el("div", { class: "status", text: "Enter your login and a module, then press Download." });
  var log = el("div", { class: "log", "aria-live": "polite" });
  var downloadBtn = el("button", { class: "btn primary", type: "submit", text: "⬇  Download papers" });
  var listBtn = el("button", { class: "btn ghost", type: "button", text: "👀 Just show" });
  var cancelBtn = el("button", { class: "btn ghost", type: "button", text: "Cancel", disabled: "" });
  var form = el("form", { autocomplete: "on" }, [
    el("div", { class: "card" }, [
      el("h2", { text: "1  Your TCD login" }),
      el("label", { text: "Username" }), user,
      el("label", { text: "Password" }), pass,
      el("div", { class: "hint", text: "Your TCD username and local web access password, the same ones TCD's past papers page asks for." })
    ]),
    el("div", { class: "card" }, [
      el("h2", { text: "2  Which module?" }),
      el("label", { text: "Code or name" }), modules,
      el("div", { class: "hint", text: "e.g. BU1001 or financial accounting. Several? Use commas." })
    ]),
    el("div", { class: "row" }, [downloadBtn, listBtn, cancelBtn])
  ]);
  var main = el("div", { class: "view" }, [
    el("div", { class: "head" }, [
      closeBtn(),
      el("h1", { text: "📚 T Fetch" }),
      el("p", { text: "🔒 Your password stays in this browser and only goes to tcd.ie." })
    ]),
    el("div", { class: "body" }, [form, el("div", { class: "bar" }, [bar]), status, log]),
    el("div", { class: "foot" }, [
      el("button", { class: "link", type: "button", text: "← Home · privacy & legal", onclick: function () { show("home"); } }),
      el("span", { class: "muted" }, [el("a", { href: REPO, target: "_blank", rel: "noopener", text: "v" + VERSION })])
    ])
  ]);
  panel.appendChild(home);
  panel.appendChild(main);

  function show(which) {
    home.style.display = which === "home" ? "" : "none";
    main.style.display = which === "main" ? "" : "none";
    Array.prototype.forEach.call(panel.querySelectorAll(".body"), function (b) { b.scrollTop = 0; });
    if (which === "main") setTimeout(function () { (user.value ? (pass.value ? modules : pass) : user).focus(); }, 50);
  }
  function hide() { panel.classList.add("hidden"); }
  function open() { panel.classList.remove("hidden"); }
  function toggle() { panel.classList.contains("hidden") ? open() : hide(); }

  function write(line) { log.textContent += line + "\n"; log.scrollTop = log.scrollHeight; }
  function setStatus(text, kind) { status.textContent = text; status.className = "status" + (kind ? " " + kind : ""); }
  function setProgress(frac) { bar.style.width = Math.round(Math.max(0, Math.min(1, frac)) * 100) + "%"; }
  function busy(on) {
    downloadBtn.disabled = listBtn.disabled = on;
    cancelBtn.disabled = !on;
    [user, pass, modules].forEach(function (i) { i.disabled = on; });
  }

  // ---------------------------------------------------------------- run
  var cancelled = false;
  cancelBtn.addEventListener("click", function () { cancelled = true; setStatus("Stopping after the current file…"); });
  listBtn.addEventListener("click", function () { run(true); });
  form.addEventListener("submit", function (ev) { ev.preventDefault(); run(false); });

  function friendly(err) {
    if (err instanceof AuthError) return "Your username or password wasn't accepted. Check them and try again.";
    if (err instanceof TypeError) return "Couldn't reach tcd.ie. Check your internet connection and try again.";
    return err && err.message ? err.message : "Something went wrong.";
  }

  function run(listOnly) {
    var u = user.value.trim(), p = pass.value;
    var queries = modules.value.split(",").map(function (q) { return q.trim(); }).filter(Boolean);
    if (!u || !p) { setStatus("Enter your TCD username and password first.", "err"); (u ? pass : user).focus(); return; }
    if (!queries.length) { setStatus("Type a module code (like BU1001) or a module name.", "err"); modules.focus(); return; }

    prefs.username = u; savePrefs(prefs);
    cancelled = false; log.textContent = ""; setProgress(0.02); busy(true);
    setStatus("Logging in and looking through every year's papers… ☕");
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
          finish("No papers found. Try the module name instead of the code, or just part of it.", "err");
          return;
        }
        if (listOnly) {
          papers.forEach(function (pp) { write(pp.code + "  " + pp.year + "  " + decodeURIComponent(pp.url.split("/").pop())); });
          finish("Found " + papers.length + " paper(s). Press Download to save them.", "ok");
          return;
        }
        return downloadAll(get, papers, Object.keys(codes));
      })
      .catch(function (err) { finish(friendly(err), "err"); });
  }

  function downloadAll(get, papers, codes) {
    var files = [], names = {}, failures = 0, done = 0;
    return papers.reduce(function (chain, pp) {
      return chain.then(function () {
        if (cancelled) return;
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
      if (failures) msg += " " + failures + " couldn't be downloaded.";
      if (cancelled) msg += " Stopped early.";
      finish(msg, failures ? "err" : "ok");
    });
  }

  function finish(text, kind) { setStatus(text, kind); setProgress(kind === "ok" ? 1 : 0); busy(false); }

  // ---------------------------------------------------------------- start
  (document.body || document.documentElement).appendChild(host);
  show(prefs.skipHome ? "main" : "home");
  requestAnimationFrame(function () { requestAnimationFrame(open); });
  window.TFetch = { toggle: toggle, version: VERSION };
})();
