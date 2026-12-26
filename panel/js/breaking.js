/* DZRT - AJA 1.0.6 */
(function (root) {
  'use strict';
  var TATWEEL = 'ـ';
  var NO_JOIN_AFTER = 'اأإآدذرزوؤءةى';
  var WEAK = {};
  ['في', 'من', 'على', 'علي', 'إلى', 'الى', 'عن', 'مع', 'بعد', 'قبل', 'حول', 'ضد', 'منذ', 'خلال', 'عبر', 'بين', 'و', 'أو', 'او', 'ثم',
    'التي', 'الذي', 'الذين', 'أن', 'ان', 'إن', 'لا', 'لم', 'لن', 'قد', 'عند', 'لدى', 'حتى', 'دون', 'تحت', 'فوق', 'أمام', 'وسط', 'إثر',
    'رغم', 'بسبب', 'نحو', 'كما', 'بل', 'لكن', 'ما', 'هل', 'أي', 'كل', 'بعض', 'غير', 'أنه', 'انه', 'إنه', 'ألا', 'الا', 'إلا', 'لـ', 'الـ']
    .forEach(function (w) { WEAK[w] = 1; });
  function clean(s) { return String(s || '').replace(/ـ/g, '').replace(/\s+/g, ' ').trim(); }
  function isAr(c) { return /[ء-ي]/.test(c); }
  function spot(word) {
    var w = word, n = w.length;
    if (/[0-9A-Za-z٠-٩]/.test(w)) return -1;
    function ok(i) {
      return i > 0 && i < n && isAr(w.charAt(i - 1)) && isAr(w.charAt(i)) &&
        NO_JOIN_AFTER.indexOf(w.charAt(i - 1)) < 0 && w.charAt(i) !== 'ء' &&
        !(w.charAt(i - 1) === 'ل' && 'اأإآ'.indexOf(w.charAt(i)) > -1);
    }
    for (var i = n - 1; i >= 2; i--) if (ok(i)) return i;
    return -1;
  }
  function render(words, counts) {
    return words.map(function (w, i) {
      if (!counts[i]) return w;
      var at = spot(w);
      return w.slice(0, at) + new Array(counts[i] + 1).join(TATWEEL) + w.slice(at);
    }).join(' ');
  }
  function fill(line, measure, target, opts) {
    opts = opts || {};
    var maxPer = opts.maxPerWord || 8;
    var words = clean(line).split(' ');
    var counts = words.map(function () { return 0; });
    var idx = words.map(function (w, i) { return i; }).filter(function (i) { return spot(words[i]) > 0; });
    var tol = (measure(TATWEEL) || 1) * 0.5, cur = measure(words.join(' '));
    if (!idx.length || cur >= target - tol) return words.join(' ');
    function cap(i) { return words[i].length <= 3 ? Math.min(2, maxPer) : maxPer; }
    for (var g = 0; g < 400; g++) {
      var pick = -1;
      for (var k = 0; k < idx.length; k++) {
        var i = idx[k]; if (counts[i] >= cap(i)) continue;
        if (pick < 0 || counts[i] < counts[pick] || (counts[i] === counts[pick] && words[i].length > words[pick].length)) pick = i;
      }
      if (pick < 0) break;
      counts[pick]++;
      var w = measure(render(words, counts));
      if (w > target + tol) { if (w - target > target - cur) counts[pick]--; break; }
      cur = w;
      if (cur >= target - tol) break;
    }
    return render(words, counts);
  }
  function spots(word) {
    var r = [], main = spot(word), n = word.length;
    if (/[0-9A-Za-z٠-٩]/.test(word)) return r;
    for (var i = n - 1; i >= 1; i--) {
      var a = word.charAt(i - 1), b = word.charAt(i);
      if (isAr(a) && isAr(b) && NO_JOIN_AFTER.indexOf(a) < 0 && b !== 'ء' && !(a === 'ل' && 'اأإآل'.indexOf(b) > -1)) r.push(i);
    }
    return main > 0 && r[0] !== main ? [main].concat(r.filter(function (x) { return x !== main; })) : r;
  }
  function complete(line, measure, target, max) {
    var words = clean(line).split(' '), S = [];
    words.forEach(function (w, k) {
      var sp = spots(w); if (!sp.length) return;
      S.push({ k: k, i: sp[0], n: 0, t: WEAK[w] ? 1 : 0, c: WEAK[w] ? 3 : 0 });
      var far = sp.filter(function (i) { return Math.abs(sp[0] - i) >= 2; });
      if (far.length) S.push({ k: k, i: far[0], n: 0, t: 1, c: 5 });
    });
    function out() {
      return words.map(function (w, k) {
        S.filter(function (x) { return x.k === k && x.n; }).sort(function (a, b) { return b.i - a.i; })
          .forEach(function (x) { w = w.slice(0, x.i) + new Array(x.n + 1).join(TATWEEL) + w.slice(x.i); });
        return w;
      }).join(' ');
    }
    for (var g = 0; g < 200 && measure(out()) < target; g++) {
      var c = S.filter(function (x) { return x.n < (x.t ? 4 : 9); }).sort(function (a, b) { return (a.n + a.c) - (b.n + b.c) || words[b.k].length - words[a.k].length || a.k - b.k; })[0];
      if (!c) break;
      c.n++;
      if (measure(out()) > max) { c.n--; break; }
    }
    return out();
  }
  function flow(lines, measure, W) {
    return lines.reduce(function (t, l, i) {
      if (!i) return l;
      return t + (measure(lines[i - 1] + ' ' + l.split(' ')[0]) > W ? ' ' : '\r') + l;
    }, '');
  }
  function wrap(text, measure, W, tail) {
    var words = clean(text).split(' ').filter(Boolean);
    if (!words.length) return [];
    var n = words.length, wcache = {};
    function lw(a, b) { var k = a + ':' + b; if (!(k in wcache)) wcache[k] = measure(words.slice(a, b).join(' ')); return wcache[k]; }
    var total = lw(0, n);
    if (total <= W) return [words.join(' ')];
    var minK = Math.max(2, Math.ceil(total / W));
    for (var k = minK; k <= Math.min(n, minK + 3); k++) {
      var INF = 1e18, best = [], from = [];
      for (var i = 0; i <= n; i++) { best.push([]); from.push([]); for (var j = 0; j <= k; j++) { best[i].push(INF); from[i].push(-1); } }
      best[0][0] = 0;
      for (var jj = 1; jj <= k; jj++) {
        for (var e = 1; e <= n; e++) {
          for (var s = jj - 1; s < e; s++) {
            if (best[s][jj - 1] >= INF) continue;
            var w = lw(s, e);
            if (w > W) continue;
            var last = jj === k && e === n, c;
            if (last) c = w < 0.12 * W ? 60 : tail && w < 0.35 * W ? 40 : 0;
            else { var gap = (W - w) / W; c = gap * gap * 100; if (WEAK[words[e - 1]]) c += 12; }
            if (e - s === 1 && !last) c += 6;
            if (best[s][jj - 1] + c < best[e][jj]) { best[e][jj] = best[s][jj - 1] + c; from[e][jj] = s; }
          }
        }
      }
      if (best[n][k] < INF) {
        var lines = [], end = n;
        for (var q = k; q >= 1; q--) { var st = from[end][q]; lines.unshift(words.slice(st, end).join(' ')); end = st; }
        return lines;
      }
    }
    return [words.join(' ')];
  }
  function layout(text, measure, W, opts) {
    opts = opts || {};
    var safe = W * (opts.safe || 0.97);
    var lines = wrap(text, measure, safe, opts.box && opts.tail !== false);
    if (opts.kash !== false && lines.length > 1) {
      var ws = lines.map(measure), max = opts.box ? safe : Math.max.apply(null, ws);
      lines = lines.map(function (l, i) {
        if (i === lines.length - 1 && (opts.lastPlain || ws[i] < max * 0.75)) return l;
        return opts.box ? complete(l, measure, W * 0.98, W * 0.995) : fill(l, measure, max);
      });
    }
    return { lines: lines, text: opts.box ? flow(lines, measure, W) : null, widths: lines.map(measure), over: lines.some(function (l) { return measure(l) > W; }) };
  }
  var URL_RE = /(https?:\/\/[^\s]+)/i;
  function splitSource(line) {
    var m = String(line).match(/^([^:：]{2,70}?)\s*[:：]\s*(.+)$/);
    if (!m) return null;
    var src = clean(m[1]), body = clean(m[2]);
    if (!body || src.split(' ').length > 9 || /https?/i.test(src)) return null;
    return { src: src, body: body };
  }
  function isShortSource(src) { var c = clean(src); return c.split(' ').length <= 1 || c.length < 12; }
  function parse(raw) {
    raw = String(raw || '').normalize('NFC');
    var out = { link: '', items: [], warn: [] };
    String(raw || '').split(/\r?\n/).forEach(function (l) {
      l = l.replace(/^[\s\-–—•·*▪●◦\d]+[.)\-–]?\s+(?=\S)/, function (m) { return /\d/.test(m) && !/[.)\-–]\s*$/.test(m) ? m : ''; }).trim();
      if (!l) return;
      var u = l.match(URL_RE);
      if (u && clean(l.replace(URL_RE, '')).length < 3) { if (!out.link) out.link = u[1]; return; }
      if (/^[^:：]{2,70}[:：]\s*$/.test(l)) { out.header = clean(l.replace(/[:：]\s*$/, '')); out.warn.push('شلت سطر "' + out.header + ':" (جهة من غير خبر)'); return; }
      out.items.push(l);
    });
    var srcs = out.items.map(splitSource);
    out.withSrc = srcs.filter(Boolean).length;
    out.parts = out.items.map(function (l, i) { return srcs[i] || { src: '', body: clean(l) }; });
    var first = srcs[0];
    out.auto = first ? (isShortSource(first.src) ? 'plain' : 'src') : 'plain';
    out.autoWhy = first ? (isShortSource(first.src) ? 'الجهة قصيرة ("' + first.src + '") فبقى عادي والجهة جوه الخبر' : 'فيه جهة: ' + first.src) : 'مفيش جهة';
    if (first && out.withSrc < out.items.length) out.warn.push((out.items.length - out.withSrc) + ' سطر من غير جهة');
    return out;
  }
  function cards(parsed, type) {
    var p = parsed.parts;
    if (type === 'bayan') {
      var items = p.map(function (x) { return x.src ? x.src + ': ' + x.body : x.body; });
      var nCards = Math.ceil(items.length / 3), res = [], at = 0;
      for (var c = 0; c < nCards; c++) {
        var left = items.length - at, take = Math.ceil(left / (nCards - c));
        res.push({ items: items.slice(at, at + take) }); at += take;
      }
      return res;
    }
    if (type === 'src') return p.map(function (x) { return { src: x.src ? x.src.replace(/[:：]\s*$/, '') + ':' : '', body: x.body }; });
    return p.map(function (x) { return { body: x.src ? x.src + ': ' + x.body : x.body }; });
  }
  var api = { clean: clean, spot: spot, fill: fill, spots: spots, complete: complete, flow: flow, wrap: wrap, layout: layout, parse: parse, cards: cards, splitSource: splitSource, isShortSource: isShortSource };
  if (typeof window === 'undefined') { module.exports = api; return; }
  root.AJBreaking = api;
  var $ = function (id) { return document.getElementById(id); };
  var qa = function (sel, r) { return Array.prototype.slice.call((r || document).querySelectorAll(sel)); };
  if (!$('brkApp')) return;
  var H = window.AJHost, D = window.AJDownloader;
  function esc(x) { return String(x).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function rawCfg() { try { return JSON.parse(localStorage.getItem('ajraw.cfg')) || {}; } catch (e) { return {}; } }
  var TYPES = {
    plain_img: { label: 'عاجل صورة', seq: 'عاجل صورة', mog: 'عاجل', fields: { body: 'الخبر' }, font: { body: 'AlJazeeraNew-Bold' }, size: 60, min: 50, max: 100, boxH: { body: 366.7 } },
    plain_full: { label: 'عاجل كامل', seq: 'عاجل كامـل', mog: 'عاجل 2', fields: { body: 'نص الخبر' }, font: { body: 'AlJazeeraNew-SemiBold' }, size: 80, min: 60, max: 120, boxH: { body: 595.7 } },
    src_img: { label: 'عاجل جهة', seq: 'عاجل جهة', mog: 'عاجل جهة', fields: { src: 'الجهة', body: 'نص الخبر' }, font: { src: 'AlJazeeraNew-Medium', body: 'AlJazeeraNew-SemiBold' }, size: 60, srcSize: 60, min: 50, max: 100, boxH: { body: 215.57, src: 136.6 } },
    src_full: { label: 'عاجل جهة كامل', seq: 'عاجل جهة كامل', mog: 'عاجل جهة 2', fields: { src: 'الجهة', body: 'نص الخبر' }, font: { src: 'AlJazeeraNew-Medium', body: 'AlJazeeraNew-SemiBold' }, size: 60, srcSize: 60, min: 60, max: 100, boxH: { body: 471.76, src: 140 } },
    bayan: { label: 'عاجل بيان', seq: 'عاجل بيــان', mog: 'عاجل بيان', fields: { items: ['خبر 1', 'خبر 2', 'خبر 3'] }, font: { items: 'AlJazeeraNew-SemiBold' }, size: 60, max: 60, noSlider: true }
  };
  var SRC_ICONS = ['xAi', 'Video', 'Truth Social', 'Threads', 'FaceBook', 'Twitter X', 'Instagram', 'Youtube', 'TikTok', 'Spotify', 'google podcast', 'Apple', 'Telegram', 'Whatsapp'];
  var KEY = 'dzrt.brk';
  var C = Object.assign({ names: {}, W: 720, kash: true, grow: true, pic: true, head: true, headLine: 220, faceBottom: 800 }, (function () { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } })());
  function save() { try { localStorage.setItem(KEY, JSON.stringify(C)); } catch (e) {} }
  function seqName(id) { return (C.names && C.names[id]) || TYPES[id].seq; }
  var st = { parsed: null, type: 'plain', manual: false, pic: !!C.pic, cards: [], info: null, busy: false, media: null, archive: -1 };
  var ctx = document.createElement('canvas').getContext('2d');
  function weightOf(font) {
    var f = String(font || '');
    return /ExtraBold/i.test(f) ? 800 : /SemiBold/i.test(f) ? 600 : /Black|Heavy/i.test(f) ? 900 : /Bold/i.test(f) ? 700 : /Medium/i.test(f) ? 500 : /Light/i.test(f) ? 300 : 400;
  }
  function measurer(font, px) {
    var cache = {};
    return function (s) {
      if (s in cache) return cache[s];
      ctx.font = weightOf(font) + ' ' + px + 'px "Al Jazeera New"';
      return (cache[s] = ctx.measureText(s).width);
    };
  }
  var badgeN = 0;
  function log(s) {
    var d = document.createElement('div'); d.textContent = s;
    if (/^✅/.test(s)) d.className = 'ok'; else if (/^(⚠️|✋|⛔)/.test(s)) d.className = 'warn'; else if (/^❌/.test(s)) d.className = 'err';
    $('bkLog').appendChild(d); $('bkLog').scrollTop = 1e6;
    if (/warn|err/.test(d.className) && !$('bkLogWrap').open) { badgeN++; $('bkBadge').textContent = badgeN; $('bkBadge').classList.remove('hidden'); }
  }
  $('bkLogWrap').addEventListener('toggle', function () { if (this.open) { badgeN = 0; $('bkBadge').classList.add('hidden'); } });
  function status(t, c) { var s = $('bkStatus'); s.textContent = t; s.className = 'status ' + (c || ''); }
  function settingsUI() {
    $('bkNames').innerHTML = Object.keys(TYPES).map(function (id) {
      var inf = st.info && st.info[id];
      var mark = !st.info ? '' : (inf && inf.found ? '<span class="ok">✓</span>' : '<span class="bad">مش موجودة</span>');
      return '<div class="field"><label>' + esc(TYPES[id].label) + ' ' + mark + '</label><input data-id="' + id + '" value="' + esc(seqName(id)) + '"></div>';
    }).join('');
    qa('#bkNames input').forEach(function (i) {
      i.onchange = function () { var v = i.value.trim(); C.names[i.getAttribute('data-id')] = v && v !== TYPES[i.getAttribute('data-id')].seq ? v : undefined; save(); checkTemplates(); };
    });
    $('bkW').value = C.W; $('bkKash').checked = C.kash !== false; $('bkGrow').checked = C.grow !== false;
    $('bkHead').checked = C.head !== false; $('bkHeadLine').value = C.headLine; $('bkFaceBottom').value = C.faceBottom || 800;
  }
  $('bkHead').onchange = function () { C.head = this.checked; save(); };
  $('bkHeadLine').onchange = function () { C.headLine = Math.max(0, Math.min(1200, Math.round(+this.value || 220))); this.value = C.headLine; save(); };
  $('bkFaceBottom').onchange = function () { C.faceBottom = Math.max(300, Math.min(1900, Math.round(+this.value || 800))); this.value = C.faceBottom; save(); };
  $('bkW').onchange = function () { C.W = Math.max(300, Math.min(2000, +this.value || 720)); this.value = C.W; save(); rebuild(); };
  if ($('bkThumb')) { $('bkThumb').checked = C.thumb !== false; $('bkThumb').onchange = function () { C.thumb = this.checked; save(); }; }
  $('bkKash').onchange = function () { C.kash = this.checked; save(); rebuild(); };
  $('bkGrow').onchange = function () { C.grow = this.checked; save(); rebuild(); };
  $('bkCheck').onclick = checkTemplates;
  function checkTemplates() {
    if (!H.available) { settingsUI(); return Promise.resolve(); }
    var types = Object.keys(TYPES).map(function (id) { return { id: id, seq: seqName(id), mog: TYPES[id].mog }; });
    return H.call('ajBrkInfo', { types: types }).then(function (r) {
      if (!r.ok) { log('⚠️ ' + r.error); return; }
      st.info = r.types;
      var miss = Object.keys(r.types).filter(function (k) { return !r.types[k].found; });
      $('bkTmplHint').textContent = miss.length ? 'قوالب مش موجودة في البروجكت المفتوح: ' + miss.map(function (k) { return TYPES[k].label; }).join('، ') : 'القوالب الخمسة موجودة في البروجكت';
      $('bkTmplHint').className = 'hint ' + (miss.length ? '' : 'dim');
      settingsUI(); rebuild();
    }).catch(function (e) { log('⚠️ ' + e.message); });
  }
  function typeId() { return st.type === 'bayan' ? 'bayan' : st.type + (st.pic ? '_img' : '_full'); }
  function segUI() {
    qa('#bkType button').forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-v') === st.type); });
    qa('#bkPic button').forEach(function (b) { b.classList.toggle('on', (b.getAttribute('data-v') === '1') === st.pic); b.disabled = st.type === 'bayan'; });
    $('bkPicRow').classList.toggle('hidden', st.type === 'bayan' || !st.pic);
    $('bkHeadRow').classList.toggle('hidden', st.type === 'bayan' || !st.pic);
    $('bkExtra').classList.toggle('hidden', st.type === 'bayan' || !st.pic);
  }
  qa('#bkType button').forEach(function (b) { b.onclick = function () { st.type = b.getAttribute('data-v'); st.manual = true; $('bkTypeHint').textContent = 'يدوي'; segUI(); rebuild(); }; });
  qa('#bkPic button').forEach(function (b) { b.onclick = function () { st.pic = b.getAttribute('data-v') === '1'; C.pic = st.pic; save(); segUI(); rebuild(); }; });
  $('bkArchive').onchange = function () { st.archive = +this.value; };
  $('bkSrcIcon').innerHTML = SRC_ICONS.map(function (n, i) { return '<option value="' + i + '"' + (n === 'Video' ? ' selected' : '') + '>' + esc(n) + '</option>'; }).join('');
  $('bkPickFile').onclick = function () {
    var r = null;
    try { r = window.cep.fs.showOpenDialogEx(false, false, 'اختار صورة أو فيديو', null, ['mp4', 'mov', 'm4v', 'mkv', 'webm', 'jpg', 'jpeg', 'png', 'webp']); } catch (e) {}
    var p = r && r.data && r.data[0]; if (!p) return;
    st.media = window.AJPlat.native(window.AJPlat.fromURL(p));
    $('bkFileName').textContent = AJBase(st.media);
  };
  function parseNow() {
    var raw = $('bkText').value;
    st.parsed = parse(raw);
    var p = st.parsed;
    if (!st.manual) { st.type = p.auto; $('bkTypeHint').textContent = p.items.length ? 'اتختار لوحده: ' + p.autoWhy : ''; }
    if (p.link) { st.pic = true; }
    var chips = [];
    if (p.link) chips.push(['ok', 'link', 'لينك: هينزل ويترص تحت']);
    if (p.items.length) chips.push([p.items.length > 6 ? 'err' : 'ok', 'layers', p.items.length + (p.items.length === 1 ? ' خبر' : ' أخبار') + (p.items.length > 6 ? ' (الماكس 6)' : '')]);
    p.warn.forEach(function (w) { chips.push(['warn', 'triangle-alert', w]); });
    $('bkChips').innerHTML = chips.map(function (c) { return '<span class="chip ' + c[0] + '"><svg class="ic"><use href="#i-' + c[1] + '"/></svg>' + esc(c[2]) + '</span>'; }).join('');
    segUI(); rebuild();
  }
  $('bkText').addEventListener('input', function () { clearTimeout(parseNow.t); parseNow.t = setTimeout(parseNow, 250); });
  $('bkPaste').onclick = function () { $('bkText').focus(); try { document.execCommand('paste'); } catch (e) {} setTimeout(parseNow, 60); };
  $('bkClear').onclick = function () { $('bkText').value = ''; st.manual = false; st.media = null; $('bkFileName').textContent = ''; $('bkSrcText').value = ''; $('bkArchive').value = '-1'; st.archive = -1; parseNow(); $('bkText').focus(); };
  function spec() {
    var id = typeId(), t = TYPES[id], inf = st.info && st.info[id], fonts = {}, size = t.size;
    if (inf && inf.fields) {
      inf.fields.forEach(function (f) {
        Object.keys(t.fields).forEach(function (k) { var fn = t.fields[k]; if ((fn instanceof Array ? fn.indexOf(f.name) > -1 : fn === f.name) && f.font) fonts[k] = f.font; });
      });
    }
    return { id: id, t: t, size: size, font: function (k) { return fonts[k] || t.font[k]; } };
  }
  function lay(text, font, size, box) { return layout(text, measurer(font, size), C.W, { kash: C.kash !== false, box: box }); }
  var PITCH = 86.2 / 60;
  function maxLines(boxH, size) { return boxH ? Math.max(1, Math.floor((boxH - 0.5 * size) / (PITCH * size)) + 1) : 99; }
  function fitCard(c, sp) {
    var t = sp.t, base = sp.size, bh = t.boxH || {}, W = C.W, kash = C.kash !== false;
    function at(size) {
      var mb = measurer(sp.font('body'), size), safe = W * 0.97;
      var bl = wrap(c.body, mb, safe, true), r = { size: size, bl: bl, mb: mb };
      r.ok = bl.length <= maxLines(bh.body, size) && bl.every(function (l) { return mb(l) <= safe + 0.5; });
      if (c.src !== undefined) {
        var zs = size > base ? size : t.srcSize || size;
        var ms = measurer(sp.font('src'), zs), sl = wrap(c.src, ms, safe), sn = maxLines(bh.src, zs);
        r.srcOver = sl.length > sn ? sl.slice(sn).join(' ') : '';
        r.ok = r.ok && sl.length <= sn && sl.every(function (l) { return ms(l) <= safe + 0.5; });
      }
      var full = bl.length > 1 ? bl.slice(0, -1) : bl;
      r.fill = full.reduce(function (a, l) { return a + mb(l); }, 0) / (full.length * safe);
      return r;
    }
    var pick = null, d = at(base);
    if (C.grow !== false && !t.noSlider) {
      var good = null, any = null;
      for (var s = base; s <= t.max; s += 1) {
        var r = at(s); if (!r.ok) continue;
        any = r;
        var lastOk = r.bl.length === 1 || r.mb(r.bl[r.bl.length - 1]) >= 0.5 * W;
        if (lastOk && (r.fill >= 0.82 || r.bl.length === 1)) good = r;
      }
      pick = good || any;
    }
    if (!pick && d.ok) pick = d;
    var warn = '';
    if (!pick) {
      for (var s2 = base - 1; s2 >= Math.max(t.min || 0, Math.round(base * 0.7)); s2--) { var r2 = at(s2); if (r2.ok) { pick = r2; break; } }
      warn = pick ? 'النص طويل على البوكس، صغّرت الخط لـ ' + pick.size : 'الخبر طويل أوي على البوكس حتى بعد التصغير: اختصره أو قسّمه على كارتين';
      if (!pick) { pick = d; if (d.srcOver) warn = 'الجهة أطول من البوكس على خط ' + base + ': «' + d.srcOver + '» مش هتبان'; }
    }
    var f = { body: layout(c.body, measurer(sp.font('body'), pick.size), W, { kash: kash, box: true, full: true }) };
    if (c.src !== undefined) f.src = layout(c.src, measurer(sp.font('src'), t.srcSize || pick.size), W, { kash: kash, box: true, tail: false, lastPlain: true });
    return { size: pick.size, f: f, warn: warn };
  }
  function rebuild() {
    var p = st.parsed;
    if (!p || !p.items.length) { st.cards = []; renderCards(); return; }
    var sp = spec(), raw = cards(p, st.type);
    st.cards = raw.slice(0, 6).map(function (c) {
      var size = sp.size, out = { size: sp.t.noSlider ? null : size, f: {} };
      if (st.type === 'bayan') {
        out.items = c.items.map(function (x) { return lay(x, sp.font('items'), size, true); });
        return out;
      }
      var fit = fitCard(c, sp);
      out.size = sp.t.noSlider ? null : fit.size;
      out.f = fit.f;
      if (fit.warn) out.warn = fit.warn;
      return out;
    });
    renderCards();
  }
  var B = api;
  function fieldHTML(ci, key, label, L) {
    return '<div class="bkF"><span class="bkL">' + esc(label) + '</span><div class="bkLines">' + L.lines.map(function (l, i) {
      return '<span class="bkLine' + (L.widths[i] > C.W ? ' over' : '') + '" style="--w:' + Math.min(100, L.widths[i] / C.W * 100).toFixed(1) + '%">' + esc(l) + '</span>';
    }).join('') + '</div><textarea class="bkEd" data-c="' + ci + '" data-k="' + key + '" rows="' + Math.max(1, L.lines.length) + '" spellcheck="false">' + esc(L.lines.join('\n')) + '</textarea></div>';
  }
  function renderCards() {
    var box = $('bkCards'), sp = st.parsed && st.parsed.items.length ? spec() : null;
    $('bkGo').disabled = !st.cards.length || st.busy || (st.parsed && st.parsed.items.length > 6);
    if (!st.cards.length) { box.innerHTML = '<div class="empty-stage">الصق العاجل من أسانا فوق</div>'; $('sumB2').textContent = ''; return; }
    var t = sp.t;
    $('sumB2').textContent = t.label + ' · ' + st.cards.length + ' كارت · ' + st.cards.length * 10 + 's';
    box.innerHTML = st.cards.map(function (c, ci) {
      var h = '<div class="bkCard"><div class="bkHead"><span class="badge">' + (ci + 1) + '</span><b>' + (ci * 10) + '–' + (ci * 10 + 10) + 's</b>' + (c.size ? '<span class="dimTx">خط ' + c.size + (c.size > sp.size ? ' ↑' : c.size < sp.size ? ' ↓' : '') + '</span>' : '') + (c.warn ? '<span class="dimTx" style="color:#e8a33d">⚠️ ' + esc(c.warn) + '</span>' : '') + '</div>';
      if (c.items) h += c.items.map(function (L, k) { return fieldHTML(ci, 'i' + k, 'خبر ' + (k + 1), L); }).join('');
      else { if (c.f.src) h += fieldHTML(ci, 'src', 'الجهة', c.f.src); h += fieldHTML(ci, 'body', t.fields.body, c.f.body); }
      return h + '</div>';
    }).join('');
    qa('#bkCards .bkLines').forEach(function (d) { d.onclick = function () { var f = d.parentNode; f.classList.add('edit'); var ta = f.querySelector('.bkEd'); ta.focus(); ta.onblur = function () { f.classList.remove('edit'); }; }; });
    qa('#bkCards .bkEd').forEach(function (ta) {
      ta.oninput = function () {
        var c = st.cards[+ta.getAttribute('data-c')], k = ta.getAttribute('data-k');
        var L = k.charAt(0) === 'i' ? c.items[+k.slice(1)] : c.f[k];
        var font = k.charAt(0) === 'i' ? sp.font('items') : sp.font(k), m = measurer(font, k === 'src' && sp.t.srcSize || c.size || sp.size);
        L.lines = ta.value.split('\n'); L.widths = L.lines.map(m); L.edited = true;
        var spans = ta.previousSibling.children;
        L.lines.forEach(function (l, i) { if (spans[i]) { spans[i].textContent = l; spans[i].classList.toggle('over', L.widths[i] > C.W); spans[i].style.setProperty('--w', Math.min(100, L.widths[i] / C.W * 100).toFixed(1) + '%'); } });
      };
      ta.onchange = function () { renderCards(); };
    });
  }
  function today() { var d = new Date(), p2 = function (x) { return ('0' + x).slice(-2); }; return d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate()); }
  function payload(medias, fits) {
    var sp = spec(), t = sp.t, joined = function (L) { return !L.edited && L.text ? L.text : L.lines.map(function (l) { return l.trim(); }).filter(Boolean).join('\r'); };
    var cardsOut = st.cards.map(function (c) {
      var o = { texts: {}, size: c.size };
      if (c.items) {
        t.fields.items.forEach(function (fname, k) { o.texts[fname] = c.items[k] ? joined(c.items[k]) : ''; });
        o.count = c.items.length - 1; o.size = null;
      } else {
        o.texts[t.fields.body] = joined(c.f.body);
        if (c.f.src) o.texts[t.fields.src] = joined(c.f.src);
      }
      return o;
    });
    var srcTx = $('bkSrcText').value.trim();
    return {
      seq: seqName(sp.id), mog: t.mog, cards: cardsOut, timeline: cardsOut.length - 1, clearSmall: true,
      name: ('عاجل - ' + B.clean(st.parsed.items[0] || '')).replace(/[\/:*?"<>|]+/g, ' ').replace(/\s+/g, ' ').slice(0, 60).trim(),
      bin: 'عواجل', day: today(), medias: medias || [], fits: fits || [],
      archive: st.pic && st.type !== 'bayan' ? st.archive : -1,
      source: st.pic && st.type !== 'bayan' && srcTx ? { text: srcTx, icon: +$('bkSrcIcon').value } : null
    };
  }
  function mediaFail(msg) { st.mediaFail = true; log('❌ ' + msg); $('bkLogWrap').open = true; }
  function editable(files) {
    if (!D || !D.makeEditable) return Promise.resolve(files);
    return files.reduce(function (pr, f, i) {
      return pr.then(function (acc) {
        if (/\.(jpe?g|png|webp|heic|tiff?)$/i.test(f)) return acc.concat([f]);
        return new Promise(function (res) { D.makeEditable(f, function (l) { log(l); }, function (e2, nf) { if (e2) log('⚠️ ' + e2.message); res(acc.concat([e2 ? f : (nf || f)])); }); });
      });
    }, Promise.resolve([]));
  }
  function getMedia() {
    st.mediaFail = false;
    if (!st.pic || st.type === 'bayan') return Promise.resolve([]);
    if (st.media) return Promise.resolve([st.media]);
    var link = st.parsed.link;
    if (!link) return Promise.resolve([]);
    if (!D || !D.available) { mediaFail('الداونلودر مش شغال، نزّل الفيديو يدوي واختاره من "ملف من الجهاز"'); return Promise.resolve([]); }
    var c = rawCfg(), drive = D.driveLink && D.driveLink(link);
    return H.call('ajProjectDir').then(function (r) { return r.path; }).catch(function () { return ''; }).then(function (proj) {
      var d = new Date(), p2 = function (x) { return ('0' + x).slice(-2); };
      var out = D.join(proj ? D.dirname(proj) : D.join(D.home, 'Downloads'), 'Breaking_Downloads', today() + '_' + p2(d.getHours()) + p2(d.getMinutes()));
      status(drive ? 'بنزّل من Google Drive...' : 'بنزّل الفيديو...', 'run'); log('📁 ' + out);
      return new Promise(function (res) {
        var done = function (err, files) {
          if (err || !files || !files.length) { mediaFail('التنزيل: ' + (err ? err.message : 'مفيش ملف') + (drive ? '' : ' · نزّله يدوي واختاره من "ملف من الجهاز"')); return res([]); }
          files.forEach(function (f) { log('✅ نزل: ' + AJBase(f)); });
          res(editable(files));
        };
        if (drive) D.gdrive({ url: link, index: 1, outDir: out }, function (line) { log(line); }, done);
        else D.download({ url: link, index: 1, outDir: out, browser: c.browser, ytdlpPath: c.ytdlp }, function (line) {
          var m = line.match(/(\d{1,3}\.\d)%/); if (m) status('بنزّل الفيديو ' + m[1] + '%', 'run');
        }, done);
      });
    });
  }
  $('bkGo').onclick = function () {
    if (xs.th && xs.done && xs.done.sig === xs.th.sig) { xs.th = null; xs.done = null; xui(); $('bkThPrev').textContent = 'لسه مفيش ثامب'; $('bkThGo').querySelector('.t').textContent = 'اعمل الثامب'; thSt(''); st.lastSeq = null; return $('bkClear').click(); }
    xs.th = null; xs.done = null; xs.arm = 0; xui();
    if (!H.available) return status('افتح البانل جوا بريمير', 'err');
    if (!st.cards.length) return;
    if (st.parsed.items.length > 6) return status('الماكس 6 أخبار', 'err');
    st.busy = true; $('bkGo').disabled = true; $('bkLog').innerHTML = '';
    var over = st.cards.some(function (c) { return (c.items || [c.f.src, c.f.body]).some(function (L) { return L && L.widths.some(function (w) { return w > C.W; }); }); });
    st.cards.forEach(function (c, i) { if (c.warn) log('⚠️ كارت ' + (i + 1) + ': ' + c.warn); });
    if (over) log('⚠️ في سطر أطول من البوكس (متعلّم بالأحمر): الموجرت هيلفّه لوحده');
    (info0() ).then(getMedia).then(pickMedia).then(headFitAll).then(extendAll).then(function (r) {
      status('بعمل السيكونس...', 'run');
      var pl = payload(r.files, r.fits); pl.tops = r.tops || [];
      return H.call('ajBrkBuild', pl).then(function (r) {
        (r.log || []).forEach(log);
        if (r.ok && st.mediaFail) { status('العاجل اتعمل من غير صورة: التنزيل فشل، افتح التفاصيل', 'err'); $('bkLogWrap').open = true; }
        else if (r.ok) { status('العاجل جاهز: ' + r.name, 'ok'); $('bkLogWrap').open = true; }
        else status('حصل خطأ، افتح التفاصيل', 'err');
        if (r.ok && r.id) return thumb(r);
      });
    }).catch(function (e) { log('❌ ' + e.message); status(e.message, 'err'); })
      .then(function () { st.busy = false; renderCards(); });
  };
  function thSt(t, cls) { var e = $('bkThSt'); if (e) { e.textContent = t; e.className = 'dimTx' + (cls ? ' ' + cls : ''); } var m = $('sumB4'); if (m) m.textContent = cls === 'ok' ? '✓' : ''; }
  function thShow(file) {
    var b = $('bkThPrev'); if (!b) return;
    b.innerHTML = ''; var im = document.createElement('img'); im.src = 'file://' + encodeURI(file).replace(/#/g, '%23') + '?t=' + Date.now(); b.appendChild(im);
    $('bkThGo').querySelector('.t').textContent = 'حدّث الثامب';
  }
  function thumbCard() {
    var raw = cards(st.parsed, st.type)[0] || {}, c0 = st.cards[0] || {}, card = {};
    var txt = function (L, dflt) { return L && L.edited ? L.lines.join(' ') : dflt; };
    if (raw.items) card.items = raw.items.map(function (x, k) { return txt(c0.items && c0.items[k], x); });
    else { card.body = txt(c0.f && c0.f.body, raw.body); card.src = c0.f && c0.f.src ? txt(c0.f.src, raw.src) : raw.src || ''; }
    return card;
  }
  function thumb(r, force) {
    if ((C.thumb === false && !force) || !root.DZBrkThumb) return;
    st.lastSeq = { id: r.id, name: r.name };
    if (fr.id && fr.id !== r.id) { fr = { id: null, w: 0, h: 0, adj: null }; $('bkFr').classList.add('hidden'); }
    status('بعمل الثامب...', 'run'); thSt('الفوتوشوب شغال على الثامب...', 'run'); $('bkThGo').disabled = true;
    var kind = typeId();
    if (r.pic !== undefined && kind !== 'bayan') { kind = kind.replace(/_(img|full)$/, r.pic ? '_img' : '_full'); if (kind !== typeId()) log('🖼️ ' + (r.pic ? 'في صورة على V1: القالب بصورة' : 'مفيش صورة على V1: القالب كامل')); }
    return root.DZBrkThumb.make({ kind: kind, card: thumbCard(), id: r.id, name: r.name, log: log }).then(function (t) {
      status('العاجل والثامب جاهزين: ' + r.name, 'ok'); thSt('✅ اتحط أول فريم على V' + t.track + ' · ' + AJBase(t.file), 'ok'); thShow(t.file);
      xs.th = { id: r.id, name: r.name, file: t.file, news: newsText(), cards: st.cards.length || 1, sig: null }; xs.done = null; xs.arm = 0;
      return XP.sig(r.id).then(function (g) { if (xs.th && xs.th.id === r.id) xs.th.sig = g; xui(); }, function () { xui(); });
    }, function (e) { log('❌ الثامب: ' + e.message); thSt('❌ ' + e.message, 'err'); status('العاجل جاهز، بس الثامب متعملش: افتح التفاصيل', 'err'); $('bkLogWrap').open = true; })
      .then(function () { $('bkThGo').disabled = false; });
  }
  var fr = { id: null, w: 0, h: 0, adj: null }, SC = 135 / 1080;
  function seqPick() {
    if (st.lastSeq) return Promise.resolve(st.lastSeq);
    return root.DZBrkThumb.call('ajBrkActive').then(function (a) {
      if (!a.ok || !a.id) throw new Error('افتح سيكونس العاجل الأول');
      if (!/عاجل|Breaking/i.test(a.name)) throw new Error('السيكونس المفتوحة «' + a.name + '» مش عاجل، افتح سيكونس العاجل');
      return a;
    });
  }
  function frDraw() {
    if (!fr.id) return;
    var T = root.AJBrkThumbCore, p = T.place(fr.w, fr.h, fr.adj), im = $('bkFrS').querySelector('img');
    fr.adj = { z: p.z, dx: p.dx, dy: p.dy };
    im.style.width = p.w * SC + 'px'; im.style.height = p.h * SC + 'px'; im.style.left = p.x * SC + 'px'; im.style.top = p.y * SC + 'px';
    $('bkFrZ').value = Math.round(p.z * 100); $('bkFrZv').textContent = Math.round(p.z * 100) + '%';
    var D = root.DZBrkThumb.cfg.frames, auto = p.z === 1 && Math.abs(p.dx) < 0.5 && Math.abs(p.dy) < 0.5;
    if (auto) delete D[fr.id]; else D[fr.id] = fr.adj;
    root.DZBrkThumb.save();
    $('bkFrN').textContent = (auto ? 'أوتوماتيك: الصورة مالية المكان لحد تحت الكارت' : 'متسجل للسيكونس دي، و«حدّث الثامب» هيستعمله') + (p.gaps ? ' · الفراغ هيتكمل بالـ Generative Fill' : '');
  }
  function frMove(dx, dy) { if (!fr.adj) return; fr.adj.dx += dx; fr.adj.dy += dy; frDraw(); }
  if ($('bkFrGo')) {
    $('bkFrGo').onclick = function () {
      if (!H.available) return thSt('افتح البانل جوا بريمير', 'err');
      var box = $('bkFr');
      if (!box.classList.contains('hidden')) { box.classList.add('hidden'); return; }
      thSt('بجيب الصورة من V1...', 'run');
      var r0;
      seqPick().then(function (r) {
        r0 = r;
        if (r.pic === false) throw new Error('مفيش صورة على V1 في السيكونس دي: الثامب كامل من غير صورة');
        var tmp = require2('os').tmpdir() + '/dzrt-frame-' + Date.now() + '.png';
        return root.DZBrkThumb.photoFor(r.id, tmp);
      }).then(function (ph) {
        return root.DZBrkThumb.dims(ph.file).then(function (dm) {
          fr = { id: r0.id, w: dm.w, h: dm.h, adj: root.DZBrkThumb.cfg.frames[r0.id] || null, seq: r0 };
          $('bkFrS').querySelector('img').src = 'file://' + encodeURI(ph.file).replace(/#/g, '%23') + '?t=' + Date.now();
          box.classList.remove('hidden'); frDraw(); thSt('ظبّط الصورة ودوس «حدّث الثامب»');
        });
      }).catch(function (e) { thSt(e.message, 'err'); });
    };
    var drag = null, S = $('bkFrS');
    S.addEventListener('pointerdown', function (e) { if (!fr.adj) return; drag = { x: e.clientX, y: e.clientY }; S.setPointerCapture(e.pointerId); });
    S.addEventListener('pointermove', function (e) { if (!drag) return; var dx = (e.clientX - drag.x) / SC, dy = (e.clientY - drag.y) / SC; drag = { x: e.clientX, y: e.clientY }; frMove(dx, dy); });
    S.addEventListener('pointerup', function () { drag = null; });
    S.addEventListener('wheel', function (e) { if (!fr.adj) return; e.preventDefault(); fr.adj.z = Math.max(0.4, Math.min(3, fr.adj.z * (e.deltaY < 0 ? 1.04 : 1 / 1.04))); frDraw(); }, { passive: false });
    $('bkFrZ').oninput = function () { if (!fr.adj) return; fr.adj.z = this.value / 100; frDraw(); };
    [].forEach.call(document.querySelectorAll('.bkNudge button'), function (b) { b.onclick = function () { var d = b.dataset.d.split(','); frMove(+d[0], +d[1]); }; });
    $('bkFrReset').onclick = function () { if (!fr.id) return; fr.adj = null; frDraw(); };
    $('bkFrApply').onclick = function () { $('bkThGo').click(); };
  }
  function require2(m) { return root.cep_node.require(m); }
  var xs = { th: null, done: null, arm: 0, armFor: '', tap: 0, busy: false, stop: null };
  function newsText() { var it = st.parsed && st.parsed.items[0]; if (!it) return ''; return B.clean(it); }
  var XP = (function () {
    var fs = require2('fs'), path = require2('path'), cp = require2('child_process'), PL = window.AJPlat;
    function rootDir() { var c = {}; try { c = JSON.parse(localStorage.getItem('dzrt.ajthumb')) || {}; } catch (e) {} return c.root || ''; }
    function call(fn, a) { return root.DZBrkThumb.call(fn, a); }
    function sig(id) { return call('ajBrkSig', { id: id }).then(function (r) { return r.sig; }); }
    function size(f) { try { return fs.statSync(f).size; } catch (e) { return 0; } }
    function rm(f) { try { fs.unlinkSync(f); } catch (e) {} }
    function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
    function probe(f) { return new Promise(function (res) { cp.execFile(PL.ffmpeg(), ['-hide_banner', '-i', f], function (e, so, se) { var t = String(se), d = t.match(/Duration: (\d+):(\d+):([\d.]+)/), v = t.match(/Video:.*?(\d{2,5})x(\d{2,5})/); res({ secs: d ? +d[1] * 3600 + +d[2] * 60 + +d[3] : 0, w: v ? +v[1] : 0, h: v ? +v[2] : 0 }); }); }); }
    function gray(f, first) { return new Promise(function (res, rej) { cp.execFile(PL.ffmpeg(), ['-v', 'error', '-i', f].concat(first ? ['-frames:v', '1'] : [], ['-vf', 'scale=108:192,format=gray', '-f', 'rawvideo', '-']), { encoding: 'buffer', maxBuffer: 1 << 24 }, function (e, out) { if (e) rej(e); else res(out); }); }); }
    function covered(a, b) { if (a.length !== b.length || !a.length) return -1; var n = 0; for (var i = 0; i < a.length; i++) if (Math.abs(a[i] - b[i]) > 25) n++; return n; }
    function plan(news, day) { return root.AJBrkThumbCore.drivePlan(fs, path, { root: rootDir(), news: news, date: day }); }
    function preset() {
      var ext = PL.fromURL(root.__adobe_cep__.getSystemPath('extension')), xml = fs.readFileSync(path.join(ext, 'assets/aj/export.epr'), 'utf8'), id = require2('crypto').randomUUID();
      if (!/<PresetID>[^<]+/.test(xml) || xml.indexOf('<ParamIdentifier>ADBECaptionExportOption</ParamIdentifier>') < 0) throw new Error('بريسيت التصدير ناقص');
      var ep = path.join(require2('os').tmpdir(), 'dzrt-brk-' + Date.now() + '.epr');
      fs.writeFileSync(ep, xml.replace(/<PresetID>[^<]+/, '<PresetID>' + id).replace(/<PresetName>[^<]*/, '<PresetName>DZRT AJ Breaking')); return ep;
    }
    function copy(from, to) { var t = to + '.part'; try { fs.copyFileSync(from, t); if (size(t) !== size(from)) throw new Error('النسخة في فولدر التصدير مش كاملة'); if (fs.existsSync(to)) throw new Error('ظهر ملف بنفس الاسم في فولدر التصدير: ' + path.basename(to)); fs.renameSync(t, to); } catch (e) { rm(t); throw e; } }
    function deliver(p, jpg, mp4, keep) {
      var old = path.join(keep, 'old-' + Date.now()), moved = [], made = [], isNew = !fs.existsSync(p.dir); fs.mkdirSync(p.dir, { recursive: true });
      try {
        if (p.old.length) { fs.mkdirSync(old, { recursive: true }); p.old.forEach(function (n) { var src = path.join(p.dir, n), b = path.join(old, n); fs.copyFileSync(src, b); if (size(b) !== size(src)) throw new Error('مقدرتش أحفظ نسخة من القديم'); moved.push([b, src]); }); moved.forEach(function (m) { fs.unlinkSync(m[1]); }); }
        [[jpg, p.files.jpg], [mp4, p.files.mp4]].forEach(function (c) { var to = path.join(p.dir, c[1]); copy(c[0], to); made.push(to); });
      } catch (e) { made.forEach(rm); moved.forEach(function (m) { try { if (!fs.existsSync(m[1])) fs.copyFileSync(m[0], m[1]); } catch (e2) {} }); if (isNew) try { fs.rmdirSync(p.dir); } catch (e3) {} throw e; }
      return moved.length ? old : '';
    }
    function run() {
      var th = xs.th, day = new Date(), p, ep, tmp, secs;
      return sig(th.id).then(function (g) {
        if (!th.sig || g !== th.sig) throw new Error('السيكونس اتغيرت بعد الثامب، دوس «حدّث الثامب» الأول');
        if (!fs.existsSync(th.file)) throw new Error('ملف الثامب مش موجود، اعمله تاني');
        p = plan(th.news, day); var key = p.dir + '|' + p.old.join('|');
        if (p.old.length && !(xs.arm && xs.armFor === key && Date.now() - xs.arm > 900 && Date.now() - xs.arm < 120000)) {
          xs.arm = Date.now(); xs.armFor = key; $('bkXArm').textContent = 'هيتبدل: ' + p.old.join(' · ') + '. دوس «أكّد الاستبدال» (القديم بيتحفظ جنب البروجكت)'; $('bkXArm').classList.remove('hidden');
          status('في ملفات بنفس الاسم في فولدر التصدير، دوس تاني للتأكيد', 'warn'); return 'armed';
        }
        xs.arm = 0; $('bkXArm').classList.add('hidden');
        status('بتأكد من السيكونس قبل التصدير...', 'run');
        return call('ajBrkPre', { id: th.id, want: th.cards * 10 }).then(function (r) {
          secs = r.want; log('✂️ الـ In على 0 والـ Out على ' + r.want.toFixed(1) + 'ث (' + th.cards + ' كارت × 10)');
          return sig(th.id);
        }).then(function (g2) {
          th.sig = g2; ep = preset(); tmp = path.join(path.dirname(th.file), 'export-' + Date.now() + '.mp4');
          xs.stop = { on: false }; xui(); status('Media Encoder بيصدر العاجل...', 'run');
          return call('ajtExport', { id: th.id, name: th.name, project: '', out: tmp, preset: ep });
        }).then(function (x) {
          var t0 = Date.now(), last = -1, lim = Math.max(15, (x.secs || secs) / 60 * 12) * 60000;
          return (function poll() {
            if (xs.stop && xs.stop.on) throw new Error('التصدير اتلغى. لو Media Encoder لسه شغال وقفه من عنده');
            if (Date.now() - t0 > lim) throw new Error('التصدير طوّل، شوف Media Encoder');
            return wait(1500).then(function () { var n = size(tmp); if (!n || n !== last) { last = n; return poll(); } return probe(tmp).then(function (q) { return q.secs && Math.abs(q.secs - (x.secs || secs)) < 0.5 ? q : poll(); }); });
          })();
        }).then(function (q) {
          if (q.w !== 1080 || q.h !== 1920) throw new Error('مقاس الفيديو طلع ' + q.w + '×' + q.h);
          return Promise.all([gray(tmp, true), gray(th.file)]).then(function (g) { var n = covered(g[0], g[1]); if (n < 0 || n > 40) throw new Error('أول فريم في الفيديو مش مطابق للثامب، مرفعتش حاجة لفولدر التصدير'); });
        }).then(function () {
          xs.stop = null; xui(); status('بنقل لفولدر التصدير...', 'run');
          var now = plan(th.news, day);
          if (now.dir !== p.dir || now.old.some(function (n) { return p.old.indexOf(n) < 0; })) throw new Error('فولدر التصدير اتغير والتصدير شغال، راجعه ودوس تصدير تاني');
          var old = deliver(now, th.file, tmp, path.dirname(th.file));
          if (old) log('📦 النسخة القديمة محفوظة في: ' + old);
          log('✅ ' + now.files.mp4 + ' (' + (size(path.join(now.dir, now.files.mp4)) / 1e6).toFixed(1) + ' ميجا) + ' + now.files.jpg); log('📁 ' + now.dir);
          xs.done = { sig: th.sig, dir: now.dir }; status('العاجل اتصدر لفولدر التصدير', 'ok');
        }).then(function () { rm(ep); rm(tmp); }, function (e) { rm(ep); rm(tmp); throw e; });
      });
    }
    return { sig: sig, run: run, plan: plan };
  })();
  function xui() {
    var b = $('bkX'); if (!b) return;
    var done = !!(xs.th && xs.done && xs.done.sig === xs.th.sig), ok = !!xs.stop || (!!xs.th && !!xs.th.sig && !xs.busy && !st.busy && !done);
    if (!ok) xs.tap = 0;
    b.classList.toggle('hidden', !ok);
    b.querySelector('.t').textContent = xs.stop ? 'إلغاء التصدير' : xs.arm ? 'أكّد الاستبدال' : xs.tap && Date.now() - xs.tap < 4000 ? 'دوس تاني للتأكيد' : 'صدّر';
    $('bkGo').querySelector('.t').textContent = done ? 'مادة جديدة' : 'اعمل العاجل';
    if (done) $('bkGo').disabled = false;
    var d = ''; if (xs.th) try { var pl = XP.plan(xs.th.news, new Date()); d = '⬆️ ' + pl.folder + ' / ' + pl.files.mp4 + (pl.old.length ? ' (موجود قبل كده)' : ''); } catch (e) { d = e.message; }
    $('bkXDest').textContent = d;
  }
  var xGo = function () {
    if (xs.busy) return; xs.busy = true; st.busy = true; xui();
    XP.run().then(null, function (e) { xs.arm = 0; $('bkXArm').classList.add('hidden'); log('❌ التصدير: ' + e.message); status(e.message, 'err'); $('bkLogWrap').open = true; })
      .then(function () { xs.busy = false; st.busy = false; xs.stop = null; xui(); });
  };
  if ($('bkX')) $('bkX').onclick = function () {
    if (xs.stop) { xs.stop.on = true; return; }
    if (xs.busy) return;
    if (xs.arm) { xs.tap = 0; return xGo(); }
    if (!(xs.tap && Date.now() - xs.tap < 4000)) { xs.tap = Date.now(); xui(); setTimeout(function () { if (xs.tap && Date.now() - xs.tap >= 4000) { xs.tap = 0; xui(); } }, 4100); return; }
    xs.tap = 0; xGo();
  };
  if ($('brkApp')) $('brkApp').addEventListener('mouseenter', function () {
    if (!xs.th || !xs.th.sig || xs.busy || st.busy) return;
    XP.sig(xs.th.id).then(function (g) { if (xs.done && g !== xs.done.sig) { xs.done = null; log('✏️ السيكونس اتعدلت بعد التصدير: حدّث الثامب وصدّر تاني'); } if (g !== xs.th.sig) { xs.th.sig = null; thSt('السيكونس اتغيرت بعد الثامب: دوس «حدّث الثامب» قبل التصدير', 'warn'); } xui(); }, function () {});
  });
  if ($('bkThGo')) $('bkThGo').onclick = function () {
    if (!H.available) return thSt('افتح البانل جوا بريمير', 'err');
    if (st.busy) return;
    if (!st.parsed || !st.parsed.items.length) return thSt('الصق خبر العاجل في خطوة 1 الأول', 'err');
    var pick = fr.seq && fr.id ? Promise.resolve(fr.seq) : seqPick();
    st.busy = true;
    pick.then(function (r) { log('🖼️ ثامب لسيكونس: ' + r.name); return thumb(r, true); }, function (e) { thSt(e.message, 'err'); })
      .then(function () { st.busy = false; });
  };
  function pickMedia(files) {
    var n = st.cards.length || 1;
    if (files.length > n) { log('↪️ في ' + files.length + ' ملفات و' + n + ' كروت: هستخدم أول ' + n); files = files.slice(0, n); }
    if (files.length > 1) files.forEach(function (f, i) { log('🎞️ كارت ' + (i + 1) + ': ' + AJBase(f)); });
    if (files.length > 1 && files.length < n) log('↪️ آخر ملف هيكمل لحد آخر العاجل');
    return files;
  }
  function extendAll(r) {
    r.tops = r.files.map(function () { return null; });
    if (!st.pic || st.type === 'bayan' || !root.DZBrkThumb || !root.DZBrkThumb.extendStill) return r;
    return H.call('ajProjectDir').then(function (p) { return p.path; }).catch(function () { return ''; }).then(function (proj) {
      var dir = D.join(proj ? D.dirname(proj) : D.join(D.home, 'Downloads'), 'Breaking_Downloads', 'extended');
      return r.files.reduce(function (pr, f, i) {
        return pr.then(function () {
          if (r.fits[i] || !/[.](jpe?g|png|webp|tiff?)$/i.test(f)) return;
          status('بكمل الصورة لتحت...', 'run');
          return root.DZBrkThumb.extendStill(f, dir, log).then(function (x) { if (x) { r.files[i] = x.file; r.tops[i] = x.meta; } }, function (e) { log('⚠️ الصورة ماتكملتش لتحت (' + e.message + '): هحطها زي ما هي'); });
        });
      }, Promise.resolve()).then(function () { return r; });
    });
  }
  function headFitAll(files) {
    return files.reduce(function (pr, f) {
      return pr.then(function (acc) { return headFit(f).then(function (r) { acc.files.push(r.file); acc.fits.push(r.fit || null); return acc; }); });
    }, Promise.resolve({ files: [], fits: [] }));
  }
  function headFit(media) {
    var HF = root.AJHeadFit;
    if (!media || !C.head || !st.pic || st.type === 'bayan') return Promise.resolve({ file: media, fit: null });
    if (!HF || !HF.available) { log('⚠️ ظبط الراس مش متاح هنا'); return Promise.resolve({ file: media, fit: null }); }
    status('بظبط مستوى الراس...', 'run');
    return H.call('ajBrkSeqSize', { seq: seqName(typeId()) }).catch(function () { return {}; }).then(function (r) {
      var S = r && r.w ? { w: r.w, h: r.h } : { w: 1080, h: 1920 };
      return new Promise(function (res) {
        HF.fit(media, S, { line: C.headLine || 220, bottom: C.faceBottom || 800 }, log, function (e, out) { res(out || { file: media, fit: null }); });
      });
    });
  }
  function info0() { return st.info ? Promise.resolve() : checkTemplates(); }
  qa('#brkApp .stpHead').forEach(function (h) { h.onclick = function () { h.parentNode.classList.toggle('closed'); }; });
  root.DZBreaking = { show: function () { checkTemplates(); setTimeout(function () { if (!$('bkText').value) $('bkText').focus(); }, 60); } };
  settingsUI(); segUI(); renderCards();
  try { Promise.all([400, 500, 600, 700].map(function (w) { return document.fonts.load(w + ' 60px "Al Jazeera New"', 'عاجل'); })).then(function () { if (st.parsed) rebuild(); }); } catch (e) {}
})(typeof window !== 'undefined' ? window : this);
