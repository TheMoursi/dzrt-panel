/* DZRT - AJA 1.0.5 */
var AJTL = (function () {
  var TAT = 'ـ', TOL = 1;
  var G = { width: 1080, height: 1920, cx: 540, bottom: 1380, maxBar: 826, bar: 126, gap: 14, inX: 60, inY: 6, logoGap: 33, font: 80 };
  var MAXW = G.maxBar - 2 * G.inX, MAXH = G.bar - 2 * G.inY;
  var SAFE_BAR = 1000, WIDE_W = SAFE_BAR - 2 * G.inX;
  function wide(fn) { var o = MAXW; MAXW = WIDE_W; try { var r = fn(); r.wide = true; return r; } finally { MAXW = o; } }
  var NOJOIN = 'اأإآدذرزوؤءةى', ALEF = 'اأإآ';
  function err(code, msg) { var e = new Error(msg); e.code = code; return e; }
  function hidden(k) { return (k >= 0x200B && k <= 0x200F) || (k >= 0x202A && k <= 0x202E) || (k >= 0x2066 && k <= 0x2069) || k === 0xFEFF; }
  function clean(s) { var o = '', i, k; s = String(s); for (i = 0; i < s.length; i++) { k = s.charCodeAt(i); if (k === 0xA0) o += ' '; else if (!hidden(k)) o += s.charAt(i); } return o.replace(/\s+/g, ' ').replace(/^ | $/g, ''); }
  function noTat(s) { return String(s).replace(/ـ/g, ''); }
  function isMark(c) { return /[ً-ٰٟ]/.test(c); }
  function maxOf(a) { var m = a[0]; for (var i = 1; i < a.length; i++) if (a[i] > m) m = a[i]; return m; }
  function minOf(a) { var m = a[0]; for (var i = 1; i < a.length; i++) if (a[i] < m) m = a[i]; return m; }
  function spot(w) {
    if (/[0-9A-Za-z٠-٩]/.test(w)) return -1;
    var L = [], i;
    for (i = 0; i < w.length; i++) if (/[ء-ي]/.test(w.charAt(i)) && w.charAt(i) !== TAT) L.push(i);
    var bare = ''; for (i = 0; i < L.length; i++) bare += w.charAt(L[i]);
    if (bare.indexOf('الله') >= 0 || /لله$/.test(bare)) return -1;
    for (i = L.length - 1; i >= 2; i--) {
      var a = w.charAt(L[i - 1]), b = w.charAt(L[i]), k = L[i - 1] + 1;
      while (k < L[i] && isMark(w.charAt(k))) k++;
      if (k !== L[i]) continue;
      if (NOJOIN.indexOf(a) >= 0 || b === 'ء' || (a === 'ل' && ALEF.indexOf(b) >= 0)) continue;
      return L[i];
    }
    return -1;
  }
  function spots(line) {
    var out = [], w = line.split(' '), at = 0;
    for (var i = 0; i < w.length; i++) { var s = spot(w[i]); if (s > 0) out.push({ offset: at + s, word: i, len: w[i].length, n: 0 }); at += w[i].length + 1; }
    return out;
  }
  function compose(text, sites, last) {
    var r = '', c = 0, sc = [];
    for (var i = 0; i < sites.length; i++) {
      var s = sites[i]; r += text.slice(c, s.offset);
      for (var k = 0; k < s.n; k++) { if (last && last.word === s.word && k === s.n - 1) sc.push({ index: r.length, scale: last.scale }); r += TAT; }
      c = s.offset;
    }
    return { text: r + text.slice(c), scales: sc };
  }
  function extend(text, m0, target, measure, floor, maxPer) {
    if (floor === undefined) floor = target - TOL;
    function fits(m) { return m.width >= floor && m.width <= target && target - m.width <= TOL; }
    if (fits(m0)) return { text: text, scales: [], m: m0, n: 0 };
    var sites = spots(text), cur = m0, n = 0, i;
    function cap(s) { return s.len <= 3 ? Math.min(2, maxPer) : maxPer; }
    for (var step = 0; step < 80 && !fits(cur); step++) {
      var pick = null;
      for (i = 0; i < sites.length; i++) { var s = sites[i]; if (s.block || s.n >= cap(s)) continue; if (!pick || s.n < pick.n || (s.n === pick.n && s.len > pick.len)) pick = s; }
      if (!pick) return null;
      pick.n++;
      var t = compose(text, sites), m = measure(t.text, t.scales);
      if (m.height > MAXH || m.width < cur.width + 1) { pick.n--; pick.block = true; continue; }
      if (m.width <= target) { cur = m; n++; continue; }
      var lo = 1, hi = 100, best = null;
      for (i = 0; i < 9; i++) {
        var sc = (lo + hi) / 2, t2 = compose(text, sites, { word: pick.word, scale: sc }), m2 = measure(t2.text, t2.scales);
        if (m2.height <= MAXH && m2.width > cur.width && fits(m2) && (!best || m2.width > best.m.width)) best = { text: t2.text, scales: t2.scales, m: m2, n: n + 1 };
        if (m2.width < target) lo = sc; else hi = sc;
        if (best && target - best.m.width < 0.51) break;
      }
      if (best) return best;
      pick.n--; pick.block = true;
    }
    if (!fits(cur)) return null;
    var z = compose(text, sites); return { text: z.text, scales: [], m: cur, n: n };
  }
  var WEAK = /(^| )(في|من|إلى|على|عن|مع|أن|إن)$/;
  function IDAFA(a, b) { var x = a.split(' ').pop(), y = b.split(' ')[0]; return /^ال/.test(y) && !/^ال/.test(x) && x.length > 2 && !/^(في|من|إلى|على|عن|مع|أن|إن|و|أو|ثم)$/.test(x); }
  function bareW(x) { return noTat(String(x)).replace(/["'«»“”‘’:،,.!?؟]/g, ''); }
  function gluePairs(sets) {
    var g = {}, n = 0, i, j, w;
    for (i = 0; sets && i < sets.length; i++) { if (!sets[i] || sets[i].length < 2) continue; for (j = 0; j < sets[i].length; j++) { w = clean(sets[i][j]).split(' '); for (var k = 0; k + 1 < w.length; k++) if (!/^(في|من|إلى|الى|على|عن|مع)$/.test(bareW(w[k + 1]))) { g[bareW(w[k]) + ' ' + bareW(w[k + 1])] = 1; n++; } } }
    return n ? g : null;
  }
  var GLUE = null;
  function cut(a, b) { var x = bareW(a.split(' ').pop()), y = bareW(b.split(' ')[0]); return (GLUE && GLUE[x + ' ' + y]) || (!GLUE && IDAFA(a, b)); }
  var PLACE = /^(بيت|بني|دير|كفر|عين|تل|جبل|خان|رأس|راس|بنت|بئر|بير|وادي|مجدل|عيتا|مرج|برج|قصر|حي|مخيم|شارع|ساحة|جسر|سوق|معبر|قرية|بلدة|مدينة|محافظة|ولاية|جزيرة)$/;
  function nbBare(x) { return String(x || '').replace(/ـ/g, '').replace(/["'«»“”‘’:،,.!?؟()]/g, '').replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه'); }
  var NB_STOP = /^(في|من|الي|علي|عن|مع|و|او|ثم|ان|لا|ما|شمال|جنوب|شرق|غرب|شمالي|جنوبي|شرقي|غربي|وسط|قرب|بعد|قبل|بين|منذ|حتي|خلال)$/;
  var NB_FIRST = /^(بيت|بني|دير|كفر|عين|تل|جبل|خان|راس|بنت|بير|بئر|وادي|مجدل|عيتا|مرج|برج|قصر|حي|مخيم|شارع|ساحه|جسر|سوق|معبر|قريه|بلده|مدينه|محافظه|ولايه|جزيره|عبد|ابو|ابي|ابن|بن|ال|ذو|ذي|حزب|سيدي|مار|سان|سانت|نيو|لوس|سيدي|ام)$/;
  var NB_PAIRS = {}, NB_PL = ['رياض الصلح', 'الامم المتحده', 'قطاع غزه', 'الضفه الغربيه', 'الشرق الاوسط', 'البيت الابيض', 'مجلس الامن', 'الولايات المتحده', 'الامم المتحده', 'المملكه المتحده', 'الامارات العربيه',
    'الجامعه العربيه', 'الاتحاد الاوروبي', 'الصليب الاحمر', 'الهلال الاحمر', 'البحر الاحمر', 'البحر المتوسط', 'البحر الاسود', 'البحر الميت', 'الجولان المحتل', 'القدس المحتله',
    'وادي عربه', 'شرم الشيخ', 'دار السلام', 'تل ابيب', 'سان فرانسيسكو', 'نيو يورك', 'لوس انجلوس', 'هونغ كونغ', 'كوريا الشماليه', 'كوريا الجنوبيه', 'جنوب افريقيا', 'السعوديه العربيه',
    'حزب الله', 'حركه حماس', 'الجهاد الاسلامي', 'الحرس الثوري', 'الدعم السريع', 'قوات الدعم', 'الامن العام', 'اليونيفيل الدوليه',
    'اسيا الوسطي', 'وسط اسيا', 'القوقاز الجنوبي']; for (var pi = 0; pi < NB_PL.length; pi++) NB_PAIRS[NB_PL[pi]] = 1;
  function noBreak(a, b) {
    var x = nbBare(String(a).split(/\s+/).pop()), y = nbBare(String(b).split(/\s+/)[0]);
    if (!x || !y || NB_STOP.test(y) || NB_STOP.test(x)) return false;
    if (NB_PAIRS[x + ' ' + y] || (/^و./.test(x) && NB_PAIRS[x.slice(1) + ' ' + y])) return true;
    if (/^(ال|وال)?(سيد|سيده)$/.test(x)) return true;
    if (y === 'الله' || y === 'اللة') return true;
    return NB_FIRST.test(x);
  }
  function hard(a, b) { if (noBreak(a, b)) return true; var x = bareW(a.split(' ').pop()); return PLACE.test(x) && !/^(في|من|إلى|على|عن|مع|و|شمال|جنوب|شرق|غرب|شمالي|جنوبي|شرقي|غربي|وسط|قرب|بعد|قبل)$/.test(bareW(b.split(' ')[0])); }
  function score(w, lines) {
    var n = w.length, max = maxOf(w), min = minOf(w), req = n === 2 ? Math.max(0, w[1] - w[0]) * 2 : Math.abs(w[0] - w[1]) + Math.max(0, w[2] - Math.min(w[0], w[1])) * 2;
    var total = 0, last = 0, broken = false;
    var bound = 0;
    for (var i = 0; i < n; i++) { last = lines[i].split(' ').length; total += last; if (i < n - 1 && WEAK.test(lines[i])) broken = true; if (i < n - 1 && cut(lines[i], lines[i + 1])) bound++; if (i < n - 1 && hard(lines[i], lines[i + 1])) bound += 8; }
    return max + req * 0.7 + (max - min) * 0.08 + (last === 1 && total >= n * 2 ? max * 0.12 : 0) + (broken ? max * 0.16 : 0) + bound * max * 0.12;
  }
  function balance(lines, ms, measure, maxPer) {
    var n = lines.length, w = [], i, out = { lines: [], scales: [], m: [], n: 0 };
    for (i = 0; i < n; i++) { w.push(ms[i].width); out.lines.push(lines[i]); out.scales.push([]); out.m.push(ms[i]); }
    var target = Math.min(MAXW, n === 2 ? Math.ceil(w[1]) + 1 : Math.ceil(maxOf(w)) + 1);
    for (i = 0; i < n - 1; i++) {
      if (n === 2 && w[0] >= w[1]) continue;
      var want = n === 3 && Math.abs(w[0] - w[1]) <= TOL && w[2] <= Math.min(w[0], w[1]) ? w[i] : target;
      var x = extend(lines[i], ms[i], want, measure, Math.max(w[n - 1], want - TOL), maxPer);
      if (!x) return null;
      out.lines[i] = x.text; out.scales[i] = x.scales; out.m[i] = x.m; out.n += x.n;
    }
    var f = []; for (i = 0; i < n; i++) f.push(out.m[i].width);
    if (f[n - 1] > minOf(f.slice(0, n - 1)) || (n === 3 && Math.abs(f[0] - f[1]) > TOL) || maxOf(f) > MAXW) return null;
    var top = n === 3 ? Math.max(f[0], f[1]) : f[0];
    out.bars = n === 3 ? [top, top, f[2]] : f;
    return out;
  }
  function cache(measure) {
    var c = {};
    return function (t, s) {
      var k = t + '|', i; for (i = 0; s && i < s.length; i++) k += s[i].index + ':' + s[i].scale + ';';
      if (!c[k]) { c[k] = measure(t, s || []); if (!(c[k].width > 0) || !(c[k].height > 0)) throw err('MEASURE', 'مقدرتش أقيس النص'); }
      return c[k];
    };
  }
  function fitAll(ms) { for (var i = 0; i < ms.length; i++) if (ms[i].width > MAXW || ms[i].height > MAXH) return false; return true; }
  function measureAll(lines, measure) { var o = []; for (var i = 0; i < lines.length; i++) o.push(measure(lines[i])); return o; }
  function loose(L, ms) {
    var w = [], s = [], i; for (i = 0; i < L.length; i++) { w.push(ms[i].width); s.push([]); }
    if (L.length === 3) w[0] = w[1] = Math.max(w[0], w[1]);
    return { lines: L, plain: L, scales: s, m: ms, bars: w, n: 0, loose: false };
  }
  var STRICT = 0;
  function strict(fn, lv) { STRICT = lv || 2; try { return fn(); } finally { STRICT = 0; } }
  function auto(title, measure, count, kash, glue) {
    try { return strict(function () { return auto0(title, measure, count, kash, glue); }, 1); } catch (s3) { if (s3.code !== 'NO_FIT') throw s3; }
    try { return strict(function () { return wide(function () { return auto0(title, measure, count, kash, glue); }); }, 1); } catch (s4) { if (s4.code !== 'NO_FIT') throw s4; }
    try { return auto0(title, measure, count, kash, glue); } catch (e) {
      if (e.code !== 'NO_FIT') throw e;
      try { return wide(function () { return auto0(title, measure, count, kash, glue); }); } catch (e2) {
        if (e2.code !== 'NO_FIT') throw e2;
        throw err('NO_FIT', 'النص مش راكب في 3 سطور حتى بأعرض بار (' + SAFE_BAR + ' بكسل): أطول سطر زيادة ' + over(title, measure) + ' بكسل. مشيلتش ولا كلمة، قسّمه بإيدك');
      }
    }
  }
  function over(title, measure) {
    var w = clean(noTat(title)).split(' '), N = w.length, best = Infinity, a, b;
    for (a = 1; a < N; a++) for (b = a + 1; b < N; b++) {
      var m = Math.max(measure(w.slice(0, a).join(' ')).width, measure(w.slice(a, b).join(' ')).width, measure(w.slice(b).join(' ')).width);
      if (m < best) best = m;
    }
    return best === Infinity ? '?' : Math.ceil(best - WIDE_W);
  }
  function auto0(title, measure, count, kash, glue) {
    GLUE = gluePairs(glue);
    title = clean(noTat(title)); if (!title) throw err('EMPTY', 'اكتب نص الثامب');
    var words = title.split(' '), N = words.length; if (N < 2) throw err('ONE_WORD', 'نص الثامب كلمة واحدة، لازم كلمتين على الأقل');
    measure = cache(measure);
    var pre = [0], i, any = null, all = []; for (i = 0; i < N; i++) pre.push(pre[i] + measure(words[i]).width);
    var gap = Math.max(0, (measure(title).width - pre[N]) / (N - 1));
    for (var n = count || 2; n <= Math.min(count || 3, N); n++) {
      var c = [], a, b;
      var add = function (cuts) {
        var e = [0].concat(cuts, [N]), l = [], w = [];
        for (var q = 0; q < n; q++) { l.push(words.slice(e[q], e[q + 1]).join(' ')); w.push(pre[e[q + 1]] - pre[e[q]] + (e[q + 1] - e[q] - 1) * gap); }
        if (STRICT) for (var hq = 0; hq < n - 1; hq++) if (hard(l[hq], l[hq + 1]) || (STRICT > 1 && WEAK.test(l[hq]))) return;
        c.push({ l: l, s: score(w, l) });
      };
      for (a = 1; a < N; a++) { if (n === 2) add([a]); else for (b = a + 1; b < N; b++) add([a, b]); }
      c.sort(function (x, y) { return x.s - y.s; });
      var ok = [];
      for (i = 0; i < c.length && i < 16; i++) {
        var ms = measureAll(c[i].l, measure); if (!fitAll(ms)) continue;
        var ww = []; for (a = 0; a < n; a++) ww.push(ms[a].width);
        ok.push({ l: c[i].l, ms: ms, s: score(ww, c[i].l) });
      }
      ok.sort(function (x, y) { return x.s - y.s; });
      if (ok.length && !any) any = ok[0];
      if (any && kash === false) return loose(any.l, any.ms);
      all = all.concat(ok.slice(0, 8));
    }
    for (var per = 8; per <= 24; per += 16)
      for (i = 0; i < all.length; i++) { var r = balance(all[i].l, all[i].ms, measure, per); if (r) { r.plain = all[i].l; return r; } }
    if (any) { var z = loose(any.l, any.ms); z.loose = true; return z; }
    throw err('NO_FIT', 'النص أطول من 3 سطور بحجم 80 (مبصغرش الخط ومبشيلش كلام)');
  }
  function fixed(lines, measure, kash) {
    var L = [], i, own = false; measure = cache(measure);
    for (i = 0; i < lines.length; i++) { var x = clean(lines[i]); if (x) { L.push(x); if (x.indexOf(TAT) >= 0) own = true; } }
    if (L.length !== 2 && L.length !== 3) throw err('COUNT', 'قسّم النص سطرين أو تلاتة');
    var ms = measureAll(L, measure), big = 0;
    for (i = 0; i < L.length; i++) { if (ms[i].height > MAXH) throw err('WIDE', 'السطر أعلى من البار: ' + L[i]); if (ms[i].width > big) big = ms[i].width; }
    if (big > WIDE_W) throw err('WIDE', 'السطر أطول من أعرض بار (' + SAFE_BAR + ') بـ ' + Math.ceil(big - WIDE_W) + ' بكسل. مشيلتش ولا كلمة، قسّمه تاني');
    if (big > MAXW) return wide(function () { return fixed0(L, ms, measure, kash, own); });
    return fixed0(L, ms, measure, kash, own);
  }
  function fixed0(L, ms, measure, kash, own) {
    var r = null; if (kash && !own) { r = balance(L, ms, measure, 8) || balance(L, ms, measure, 24); if (r) { r.plain = L; return r; } }
    r = loose(L, ms); r.loose = !!kash && !own; return r;
  }
  function rows(n) { var o = [], t = G.bottom - n * G.bar - (n - 1) * G.gap; for (var i = 0; i < n; i++) o.push({ top: t + i * (G.bar + G.gap), bottom: t + i * (G.bar + G.gap) + G.bar }); return o; }
  return { G: G, MAXW: MAXW, WIDE_W: WIDE_W, SAFE_BAR: SAFE_BAR, MAXH: MAXH, spot: spot, extend: extend, balance: balance, auto: auto, fixed: fixed, rows: rows, clean: clean, noTat: noTat };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = AJTL;
