/* DZRT - AJA 1.0.7 */
(function (root) {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var C = root.AJSelfCheck, P = root.AJParser, PL = root.AJPlat;
  var req = (root.cep_node && root.cep_node.require) || (typeof require !== 'undefined' ? require : null);
  var fs = req && req('fs'), path = req && req('path');
  var FIELD = { temp: 'fTemp', fixed: 'fFixed', location: 'fLoc', date: 'fDate', source: 'fSrc' };
  var KEYS = { temp: 'العنوان المؤقت', fixed: 'العنوان المثبت', source: 'المصدر', location: 'الموقع', date: 'التاريخ', links: 'الرابط', thumb: 'الثامبنيل', caption: 'الكابشن', notes: 'ملاحظات' };
  var last = null, ver = '';
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function dir() { var d = path.join(PL.appDir, 'learn'); if (!fs.existsSync(d)) fs.mkdirSync(d, { recursive: true }); return d; }
  function aliasFile() { return path.join(dir(), 'user-aliases.json'); }
  function aliases() { try { return JSON.parse(fs.readFileSync(aliasFile(), 'utf8')); } catch (e) { return []; } }
  function loadAliases() { try { P.setUserLabels(aliases()); } catch (e) {} }
  function version() {
    if (ver) return ver;
    try { var m = fs.readFileSync(path.join(PL.fromURL(root.__adobe_cep__.getSystemPath('extension')), 'CSXS', 'manifest.xml'), 'utf8').match(/ExtensionBundleVersion="([^"]+)"/); ver = m ? m[1] : ''; } catch (e) {}
    return ver;
  }
  function vals() { var o = {}; Object.keys(FIELD).forEach(function (f) { o[f] = $(FIELD[f]).value; }); o.icon = $('fIcon').value; return o; }
  function box() {
    var b = $('selfBox'); if (b) return b;
    b = document.createElement('div'); b.id = 'selfBox'; b.className = 'selfBox hidden';
    var m = $('missing'); m.parentNode.insertBefore(b, m); return b;
  }
  function clear() {
    last = null; var b = box(); b.innerHTML = ''; b.classList.add('hidden');
    Object.keys(FIELD).forEach(function (f) { var i = $(FIELD[f]); i.classList.remove('unsure'); i.removeAttribute('data-why'); });
    Array.prototype.forEach.call(document.querySelectorAll('.whyTx'), function (w) { w.remove(); });
  }
  function labelish(l) { return l.length <= 30 && !/https?:|@|\d|[٠-٩]/.test(l) && l.replace(/[:：]/g, '').trim().split(/\s+/).length <= 4; }
  function show(raw, d, quote) {
    clear(); if (!C || !raw) return null;
    var r; try { r = C.check(raw, d, { quote: quote }); } catch (e) { return null; }
    last = { raw: raw, d: JSON.parse(JSON.stringify(d)), r: r, at: new Date().toISOString(), logged: {} };
    var b = box(), h = '';
    if (r.line) h += '<div class="selfLine"><svg class="ic"><use href="#i-triangle-alert"/></svg><span>' + esc(r.line) + '</span></div>';
    var other = r.unsure.filter(function (f) { return !FIELD[f]; });
    if (other.length) h += '<ul class="selfWhy">' + other.map(function (f) { return '<li><b>' + esc(C.NAMES[f]) + ':</b> ' + esc(r.fields[f].why.join('، ')) + '</li>'; }).join('') + '</ul>';
    if (r.left.length) {
      h += '<details class="selfLeft"><summary>سطور ماتقريتش (' + r.left.length + ')</summary><ul>' + r.left.map(function (l, i) {
        return '<li><span>' + esc(l) + '</span>' + (labelish(l) ? '<select data-i="' + i + '"><option value="">ده اسم خانة؟</option>' + Object.keys(KEYS).map(function (k) { return '<option value="' + k + '">' + KEYS[k] + '</option>'; }).join('') + '</select>' : '') + '</li>';
      }).join('') + '</ul></details>';
    }
    b.innerHTML = h; b.classList.toggle('hidden', !h);
    r.unsure.forEach(function (f) {
      if (!FIELD[f]) return; var i = $(FIELD[f]), why = r.fields[f].why.join('، ');
      i.classList.add('unsure'); i.setAttribute('data-why', why);
      var w = document.createElement('div'); w.className = 'whyTx'; w.setAttribute('data-f', f); w.textContent = why; var g = i.closest('.grid2'); if (g) g.parentNode.insertBefore(w, g.nextSibling); else i.parentNode.appendChild(w);
    });
    Array.prototype.forEach.call(b.querySelectorAll('.selfLeft select'), function (s) {
      s.onchange = function () {
        if (!s.value) return; var line = r.left[+s.getAttribute('data-i')], list = aliases().filter(function (x) { return x.n !== line; });
        list.push({ n: line, key: s.value, at: new Date().toISOString() });
        try { fs.writeFileSync(aliasFile(), JSON.stringify(list, null, 1)); loadAliases(); } catch (e) { return root.AJRaw && root.AJRaw.status('مقدرتش أحفظ: ' + e.message, 'err'); }
        if (root.AJRaw) root.AJRaw.status('«' + line + '» = ' + KEYS[s.value] + '. البانل هيفتكرها، وبيقرا البريف تاني', 'ok');
        if (root.AJRaw && root.AJRaw.reparse) setTimeout(root.AJRaw.reparse, 50);
      };
    });
    return r;
  }
  function note(f) {
    if (!last || !fs) return;
    var now = vals(), was = f === 'source' ? (last.d.source || '') : (last.d[f] || '');
    var i = $(FIELD[f]); if (i) { i.classList.remove('unsure'); var w = document.querySelector('.whyTx[data-f="' + f + '"]'); if (w) w.remove(); }
    if (String(now[f]).trim() === String(was).trim() || last.logged[f] === now[f]) return;
    last.logged[f] = now[f];
    var row = { at: new Date().toISOString(), version: version(), field: f, parsed: was, final: now, flags: last.r.flags, unsure: last.r.unsure, shape: last.r.shape, brief: last.raw, parserOut: last.d };
    try { fs.appendFileSync(path.join(dir(), 'corrections.jsonl'), JSON.stringify(row) + '\n'); } catch (e) {}
  }
  function wire() {
    Object.keys(FIELD).forEach(function (f) { var i = $(FIELD[f]); if (i) i.addEventListener('change', function () { note(f); }); });
    var g = $('uGen'); if (g && !$('learnSet')) {
      var s = document.createElement('div'); s.id = 'learnSet'; s.className = 'field';
      s.innerHTML = '<label>التصحيحات <em>كل خانة بتعدلها بعد قراية البريف بتتسجل، عشان البانل يتعلم منها</em></label><div class="actions wrap"><button id="learnOpen" class="btn ghost sm">صدّر التصحيحات</button><button id="learnReset" class="btn ghost sm">انسى أسماء الخانات اللي اتعلمها</button></div>';
      g.appendChild(s);
      $('learnOpen').onclick = function () {
        var d = dir(), f = path.join(d, 'corrections.jsonl'), n = 0; try { n = fs.readFileSync(f, 'utf8').split('\n').filter(Boolean).length; } catch (e) {}
        try { req('child_process').execFile('/usr/bin/open', [d]); } catch (e) {}
        try { req('child_process').execFile('/bin/sh', ['-c', 'printf %s "$0" | pbcopy', f]); } catch (e) {}
        if (root.AJRaw) root.AJRaw.status(n + ' تصحيح. فتحت الفولدر ونسخت مسار الملف', 'ok');
      };
      $('learnReset').onclick = function () {
        var n = aliases().length; if (!n) return root.AJRaw && root.AJRaw.status('مفيش أسماء خانات متعلمة', 'ok');
        if (!this.classList.contains('confirm')) { var b = this; b.classList.add('confirm'); b.textContent = 'دوس تاني: هينسى ' + n + ' اسم'; setTimeout(function () { b.classList.remove('confirm'); b.textContent = 'انسى أسماء الخانات اللي اتعلمها'; }, 4000); return; }
        try { fs.renameSync(aliasFile(), aliasFile().replace(/\.json$/, '-' + Date.now() + '.bak.json')); } catch (e) {}
        loadAliases(); P.setUserLabels([]); this.classList.remove('confirm'); this.textContent = 'انسى أسماء الخانات اللي اتعلمها';
        if (root.AJRaw) root.AJRaw.status('البانل نسي الأسماء اللي اتعلمها (اتحفظت نسخة جنبها)', 'ok');
      };
    }
  }
  if (fs && PL) { loadAliases(); if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', wire); else wire(); }
  root.AJLearn = { show: show, clear: clear, note: note, last: function () { return last; } };
})(typeof window !== 'undefined' ? window : this);
