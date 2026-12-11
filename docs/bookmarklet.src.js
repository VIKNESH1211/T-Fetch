// T Fetch bookmark. Readable source of the button's href in docs/index.html.
// Rebuild with: python3 scripts/build_bookmark.py
// Off TCD it opens the first step of the sidebar, docked to the right like Chrome's
// side panel, built only with DOM APIs so it works even on sites whose security
// policy blocks outside scripts. It sits in its own blank frame, so the site's
// keyboard shortcuts (YouTube, GitHub, ...) never see what you type.
// On TCD it loads the full sidebar (docs/tfetch.js) from GitHub Pages.
(function () {
  if (window.TFetch) { window.TFetch.toggle(); return; }
  var TCD = 'https://www.tcd.ie/academicregistry/exams/';
  var SITE = 'https://viknesh1211.github.io/T-Fetch/';
  var W = 400;
  if (location.hostname === 'www.tcd.ie') {
    var s = document.createElement('script');
    s.src = SITE + 'tfetch.js?v=' + Date.now();
    s.onerror = function () { alert('T Fetch could not load. Check your internet connection and try again.'); };
    document.documentElement.appendChild(s);
    return;
  }
  var FONT = '-apple-system,BlinkMacSystemFont,Segoe UI,Inter,Roboto,Arial,sans-serif';
  var css = 'html,body{margin:0;padding:0;height:100%;background:transparent;overflow:hidden}*{box-sizing:border-box}'
    + '.p{height:100%;display:flex;flex-direction:column;color:#F5EEF8;font:14px/1.5 ' + FONT + ';text-align:left;'
    + 'background:radial-gradient(120% 50% at 100% 0%,rgba(196,120,196,.42),transparent 60%),radial-gradient(90% 40% at 0% 30%,rgba(122,90,248,.30),transparent 60%),#1B1222;'
    + 'border-left:1px solid rgba(255,255,255,.12);box-shadow:-20px 0 60px rgba(10,4,16,.45)}'
    + '.tb{display:flex;align-items:center;justify-content:space-between;padding:12px 14px 12px 18px;border-bottom:1px solid rgba(255,255,255,.08)}'
    + '.b{display:inline-flex;align-items:center;gap:8px;font-size:13px;font-weight:650}'
    + '.d{width:22px;height:22px;border-radius:50%;display:inline-grid;place-items:center;background:linear-gradient(135deg,#E9C8FF,#9C7BFF);color:#1B1222;font-size:12px;font-weight:800}'
    + '.x{width:32px;height:32px;border-radius:50%;border:1px solid rgba(255,255,255,.14);background:rgba(255,255,255,.08);color:#F5EEF8;font-size:13px;cursor:pointer}'
    + '.x:hover{background:rgba(255,255,255,.16)}'
    + '.bd{flex:1;overflow:auto;padding:22px 20px}'
    + 'h1{margin:0 0 4px;font-size:26px;line-height:1.15;font-weight:700;letter-spacing:-.4px}'
    + '.s{margin:0 0 20px;color:rgba(245,238,248,.66);font-size:13px}'
    + '.card{background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.10);border-radius:22px;padding:18px;margin-bottom:14px}'
    + 'label{display:block;font-weight:650;font-size:15px;margin:0 0 10px}'
    + 'input{width:100%;padding:12px 16px;border:1px solid rgba(255,255,255,.12);border-radius:14px;font:inherit;color:#F5EEF8;background:rgba(10,6,14,.5);outline:none}'
    + 'input:focus{border-color:#C9A8F5;box-shadow:0 0 0 4px rgba(201,168,245,.18)}'
    + 'input.e{border-color:#FF9DB0}.m{color:#FF9DB0;font-weight:600}'
    + '.h{color:rgba(245,238,248,.55);font-size:12px;margin-top:8px}'
    + '.go{display:block;width:100%;margin:0 0 20px;border:0;border-radius:999px;padding:15px;font:650 15px/1 ' + FONT + ';color:#1B1222;cursor:pointer;background:linear-gradient(135deg,#F1D9FF,#B79CFF);box-shadow:0 10px 30px rgba(183,156,255,.35)}'
    + '.go:hover{filter:brightness(1.06)}'
    + '.w{display:flex;gap:10px;margin:0 0 14px;padding:12px 14px;border-radius:16px;background:rgba(216,242,106,.10);border:1px solid rgba(216,242,106,.30);font-size:13px;line-height:1.45}'
    + '.w b{color:#D8F26A}'
    + 'ol{list-style:none;margin:0;padding:0}'
    + 'li{display:flex;gap:12px;align-items:flex-start;padding:8px 0;font-size:13px;color:rgba(245,238,248,.62)}'
    + 'li b{display:block;color:#F5EEF8;font-size:13px}'
    + '.n{flex:none;width:26px;height:26px;border-radius:50%;display:grid;place-items:center;font-size:12px;font-weight:700;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.14);color:#F5EEF8}'
    + 'li.on .n{background:#D8F26A;border-color:#D8F26A;color:#1B1222}'
    + '.t{font-size:12px;font-weight:650;letter-spacing:1.5px;text-transform:uppercase;color:#C9A8F5;margin:0 0 6px}'
    + '.f{padding:14px 20px;border-top:1px solid rgba(255,255,255,.08);color:rgba(245,238,248,.55);font-size:12px}'
    + 'a{color:#E2C7FF}'
    + 'button:focus-visible{outline:2px solid #D8F26A;outline-offset:2px}';

  // the frame, docked to the right edge for the full height of the window
  var frame = document.createElement('iframe');
  frame.title = 'T Fetch';
  frame.setAttribute('allowtransparency', 'true');
  var fs = frame.style;
  fs.position = 'fixed'; fs.top = '0'; fs.right = '0'; fs.bottom = '0'; fs.height = '100vh';
  fs.width = W + 'px'; fs.maxWidth = '100vw'; fs.border = '0'; fs.margin = '0'; fs.padding = '0';
  fs.background = 'transparent'; fs.colorScheme = 'normal'; fs.zIndex = '2147483647'; fs.display = 'block';
  fs.transform = 'translateX(100%)'; fs.transition = 'transform .3s cubic-bezier(.2,.8,.2,1)';
  (document.body || document.documentElement).appendChild(frame);
  var win = frame.contentWindow, doc = win.document;
  var root = doc.body || doc.documentElement.appendChild(doc.createElement('body'));
  try { var sheet = new win.CSSStyleSheet(); sheet.replaceSync(css); doc.adoptedStyleSheets = [sheet]; }
  catch (e) { var st = doc.createElement('style'); st.textContent = css; doc.head.appendChild(st); }
  function el(tag, cls, text, kids) {
    var n = doc.createElement(tag);
    if (cls) n.className = cls;
    if (text) n.textContent = text;
    if (kids) n.append.apply(n, kids);
    return n;
  }

  // make room for the sidebar, like Chrome's side panel, on wide windows
  var html = document.documentElement, oldMargin = html.style.marginRight, pushed = false;
  function push(on) {
    if (on && window.innerWidth >= 1000) { html.style.marginRight = W + 'px'; pushed = true; }
    else if (pushed) { html.style.marginRight = oldMargin; pushed = false; }
  }

  var close = el('button', 'x', '✕');
  close.type = 'button';
  close.setAttribute('aria-label', 'Close T Fetch');
  var input = el('input');
  input.id = 'tf-m';
  input.placeholder = 'BU1001 or financial accounting';
  input.autocomplete = 'off';
  input.spellcheck = false;
  var label = el('label', '', 'Which module?');
  label.htmlFor = 'tf-m';
  var HINT = 'A module code or name. Several? Separate them with commas.';
  var hint = el('div', 'h', HINT);
  var go = el('button', 'go', 'Continue on TCD →');
  go.type = 'submit';
  var heads = el('div', 'w', '', [el('span', '', '\uD83D\uDC49'), el('div', '', '', [el('b', '', 'Two clicks, that\u2019s normal. '),
    'This sidebar closes when TCD\u2019s page opens. Then click T Fetch in your bookmarks bar again to finish.'])]);
  var form = el('form', '', '', [el('div', 'card', '', [label, input, hint]), heads, go]);
  function step(num, title, text, on) {
    return el('li', on ? 'on' : '', '', [el('span', 'n', String(num)), el('div', '', '', [el('b', '', title), text])]);
  }
  var more = el('a', '', 'Privacy and legal');
  more.href = SITE + '#privacy';
  more.target = '_blank';
  more.rel = 'noopener';
  var panel = el('div', 'p', '', [
    el('div', 'tb', '', [el('span', 'b', '', [el('span', 'd', 'T'), 'T Fetch']), close]),
    el('div', 'bd', '', [
      el('h1', '', 'Hey Trinity folks 👋'),
      el('p', 's', 'Every past paper for your module, from every year, in one zip.'),
      form,
      el('p', 't', 'How it works'),
      el('ol', '', '', [
        step(1, 'Pick your module', 'Right here, then press Continue on TCD.', true),
        step(2, 'Click T Fetch again on TCD', 'TCD\u2019s exams page opens and this sidebar closes. Click T Fetch in your bookmarks bar once more.', false),
        step(3, 'Log in and download', 'The sidebar reopens with your module filled in. Type your TCD password. Every paper arrives as one zip.', false)
      ])
    ]),
    el('div', 'f', '', ['🔒 Your password is only ever typed on tcd.ie. Unofficial and student-made. ', more])
  ]);
  panel.setAttribute('role', 'complementary');
  panel.setAttribute('aria-label', 'T Fetch');
  root.appendChild(panel);

  var open = false;
  function show(on) {
    open = on;
    fs.transform = on ? 'translateX(0)' : 'translateX(100%)';
    fs.visibility = on ? 'visible' : 'hidden';
    push(on);
    if (on) input.focus();
  }
  function toggle() { show(!open); }
  close.onclick = toggle;
  panel.onkeydown = function (e) { if (e.key === 'Escape') toggle(); };
  input.oninput = function () { input.classList.remove('e'); hint.className = 'h'; hint.textContent = HINT; };
  form.onsubmit = function (e) {
    e.preventDefault();
    var q = input.value.split(',').map(function (t) { return t.trim(); }).filter(Boolean).join(', ');
    if (!q) {
      input.classList.add('e');
      hint.className = 'h m';
      hint.textContent = 'Enter a module code like BU1001, or a module name.';
      input.focus();
      return;
    }
    window.location.href = TCD + '#t-fetch=' + encodeURIComponent(q);
  };
  window.TFetch = { toggle: toggle };
  requestAnimationFrame(function () { requestAnimationFrame(function () { frame.focus(); show(true); }); });
})();
