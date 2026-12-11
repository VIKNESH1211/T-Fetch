// T Fetch bookmark. Readable source of the button's href in docs/index.html.
// Rebuild with: python3 scripts/build_bookmark.py
// Off TCD it opens a small "which module?" panel built only with DOM APIs, so it
// works even on sites whose security policy blocks outside scripts. The panel sits
// in its own blank frame, so the site's keyboard shortcuts (YouTube, GitHub, ...)
// never see what you type. On TCD it loads the full sidebar (docs/tfetch.js).
(function () {
  if (window.TFetch) { window.TFetch.toggle(); return; }
  var TCD = 'https://www.tcd.ie/academicregistry/exams/';
  var SITE = 'https://viknesh1211.github.io/T-Fetch/';
  if (location.hostname === 'www.tcd.ie') {
    var s = document.createElement('script');
    s.src = SITE + 'tfetch.js?v=' + Date.now();
    s.onerror = function () { alert('T Fetch could not load. Check your internet connection and try again.'); };
    document.documentElement.appendChild(s);
    return;
  }
  var css = 'html,body{margin:0;padding:0;background:transparent;overflow:hidden}*{box-sizing:border-box}'
    + '.p{position:relative;margin:12px;padding:22px;border-radius:28px;color:#F5EEF8;'
    + 'font:14px/1.5 -apple-system,BlinkMacSystemFont,Segoe UI,Inter,Roboto,Arial,sans-serif;text-align:left;'
    + 'background:radial-gradient(120% 60% at 100% 0%,rgba(196,120,196,.45),transparent 60%),radial-gradient(90% 50% at 0% 25%,rgba(122,90,248,.35),transparent 60%),#1B1222;'
    + 'border:1px solid rgba(255,255,255,.12);box-shadow:0 30px 80px rgba(10,4,16,.55)}'
    + '.b{display:inline-block;padding:5px 12px;border-radius:999px;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.12);font-size:12px;font-weight:600}'
    + 'h1{margin:12px 0 4px;font-size:24px;line-height:1.15;font-weight:700;letter-spacing:-.3px}'
    + '.s{margin:0 0 16px;color:rgba(245,238,248,.66);font-size:13px}'
    + '.x{position:absolute;top:16px;right:16px;width:34px;height:34px;border-radius:50%;border:1px solid rgba(255,255,255,.14);background:rgba(255,255,255,.08);color:#F5EEF8;font-size:14px;cursor:pointer}'
    + 'label{display:block;font-weight:600;font-size:13px;margin:0 0 6px}'
    + 'input{width:100%;padding:12px 16px;border:1px solid rgba(255,255,255,.12);border-radius:14px;font:inherit;color:#F5EEF8;background:rgba(10,6,14,.5);outline:none}'
    + 'input:focus{border-color:#C9A8F5;box-shadow:0 0 0 4px rgba(201,168,245,.18)}'
    + 'input.e{border-color:#FF9DB0}.m{color:#FF9DB0;font-weight:600}'
    + '.h{color:rgba(245,238,248,.55);font-size:12px;margin-top:7px}.c{text-align:center}'
    + '.go{display:block;width:100%;margin:16px 0 4px;border:0;border-radius:999px;padding:15px;font:650 15px/1 -apple-system,BlinkMacSystemFont,Segoe UI,Arial,sans-serif;color:#1B1222;cursor:pointer;background:linear-gradient(135deg,#F1D9FF,#B79CFF);box-shadow:0 10px 30px rgba(183,156,255,.35)}'
    + 'a{color:#E2C7FF}'
    + 'button:focus-visible{outline:2px solid #D8F26A;outline-offset:2px}';
  var frame = document.createElement('iframe');
  frame.title = 'T Fetch';
  frame.setAttribute('allowtransparency', 'true');
  var fs = frame.style;
  fs.position = 'fixed'; fs.top = '0'; fs.right = '0'; fs.width = '404px'; fs.maxWidth = '100vw'; fs.height = '0';
  fs.border = '0'; fs.margin = '0'; fs.padding = '0'; fs.background = 'transparent'; fs.colorScheme = 'normal';
  fs.zIndex = '2147483647'; fs.display = 'block';
  (document.body || document.documentElement).appendChild(frame);
  var win = frame.contentWindow, doc = win.document;
  var root = doc.body || doc.documentElement.appendChild(doc.createElement('body'));
  try { var sheet = new win.CSSStyleSheet(); sheet.replaceSync(css); doc.adoptedStyleSheets = [sheet]; }
  catch (e) { var st = doc.createElement('style'); st.textContent = css; doc.head.appendChild(st); }
  function el(tag, cls, text) {
    var n = doc.createElement(tag);
    if (cls) n.className = cls;
    if (text) n.textContent = text;
    return n;
  }
  var panel = el('div', 'p');
  panel.setAttribute('role', 'dialog');
  panel.setAttribute('aria-label', 'T Fetch');
  var close = el('button', 'x', '✕');
  close.type = 'button';
  close.setAttribute('aria-label', 'Close');
  var form = el('form');
  var label = el('label', '', 'Which module?');
  var input = el('input');
  input.id = 'tf-m';
  label.htmlFor = 'tf-m';
  input.placeholder = 'BU1001 or financial accounting';
  input.autocomplete = 'off';
  input.spellcheck = false;
  var hint = el('div', 'h', 'A module code or name. Several? Separate them with commas.');
  var go = el('button', 'go', 'Continue on TCD →');
  go.type = 'submit';
  var next = el('div', 'h c', 'TCD’s exams page opens. Click T Fetch once more there, enter your password, and your papers download.');
  var privacy = el('div', 'h c', '🔒 Your password is only ever typed on tcd.ie. Unofficial and student-made. ');
  var more = el('a', '', 'Privacy');
  more.href = SITE + '#privacy';
  more.target = '_blank';
  more.rel = 'noopener';
  privacy.appendChild(more);
  form.append(label, input, hint, go, next);
  panel.append(close, el('span', 'b', 'T Fetch'), el('h1', '', 'Hey Trinity folks 👋'),
    el('p', 's', 'Every past paper for your module, from every year, in one zip.'), form, privacy);
  root.appendChild(panel);
  function fit() { fs.height = (panel.offsetHeight + 36) + 'px'; }
  if (win.ResizeObserver) new win.ResizeObserver(fit).observe(panel);
  fit();
  function toggle() {
    var hidden = fs.display === 'none';
    fs.display = hidden ? 'block' : 'none';
    if (hidden) { fit(); input.focus(); }
  }
  close.onclick = toggle;
  panel.onkeydown = function (e) { if (e.key === 'Escape') toggle(); };
  input.oninput = function () {
    input.classList.remove('e');
    hint.className = 'h';
    hint.textContent = 'A module code or name. Several? Separate them with commas.';
  };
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
  frame.focus();
  input.focus();
})();
