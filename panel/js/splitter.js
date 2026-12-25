/* DZRT - AJA 1.0.3 */
(function (root) {
  'use strict';
  var WEAK_END = ['في', 'من', 'على', 'علي', 'إلى', 'الى', 'إلي', 'عن', 'مع', 'بعد', 'قبل', 'حول', 'ضد', 'منذ',
    'خلال', 'عبر', 'بين', 'و', 'أو', 'او', 'ثم', 'التي', 'الذي', 'الذين', 'اللذين', 'اللتين', 'أن', 'ان', 'إن',
    'لا', 'لم', 'لن', 'قد', 'عند', 'لدى', 'حتى', 'دون', 'تحت', 'فوق', 'أمام', 'وسط', 'إثر', 'اثر', 'رغم', 'بسبب',
    'نحو', 'لدي', 'كما', 'بل', 'لكن', 'ما', 'هل', 'كيف', 'لماذا', 'أي', 'كل', 'بعض', 'غير', 'شمال', 'جنوب', 'شرق', 'غرب',
    'شمالي', 'جنوبي', 'شرقي', 'غربي', 'مدينة', 'بلدة', 'قرية', 'مخيم', 'قطاع', 'ولاية', 'منطقة'];
  var WEAK = {};
  WEAK_END.forEach(function (w) { WEAK[w] = 1; });
  var FIRST_MIN = 0.75;
  var measurer = null;
  function setMeasurer(fn) { measurer = fn; }
  function width(s) {
    if (measurer) { try { var w = measurer(s); if (w > 0) return w; } catch (e) {} }
    var w2 = 0;
    for (var i = 0; i < s.length; i++) {
      var c = s.charAt(i);
      w2 += c === ' ' ? 0.5 : (c === 'ـ' ? 0.8 : 1);
    }
    return w2;
  }
  function lineCost(widths, cap) {
    var k = widths.length;
    var max = Math.max.apply(null, widths), min = Math.min.apply(null, widths);
    var cost = 0, bad = 0;
    widths.forEach(function (w) { if (cap && w > cap) bad += 1000 + (w - cap) * 50; });
    if (k === 1) return { cost: bad, bad: bad > 0 };
    var ratio = min / max;
    if (k === 2) {
      if (ratio < 0.45) bad += 60;
      cost += (1 - ratio) * 10;
    } else if (k === 3) {
      var w1 = widths[0], w2 = widths[1], w3 = widths[2];
      var tol = 0.1 * max;
      var pair = Math.min(w1, w2) >= 0.75 * Math.max(w1, w2) && w3 < Math.min(w1, w2) && w3 >= 0.35 * max;
      if (w2 < Math.max(w1, w3) - tol) { if (pair) cost += 3; else bad += 100; }
      if (Math.min(w1, w3) < 0.45 * w2 && !pair) bad += 60;
      cost += (1 - ratio) * 10;
      if (w1 > w3 + tol) cost += 1;
    }
    return { cost: cost + bad, bad: bad > 0 };
  }
  function weakPenalty(lines) {
    var p = 0;
    for (var i = 0; i < lines.length - 1; i++) {
      var words = lines[i].split(' ');
      var lastW = words[words.length - 1].replace(/[ـً-ْ]/g, '');
      if (WEAK[lastW]) p += 8;
    }
    return p;
  }
  function bare(w) { return w.replace(/[ـً-ْ]/g, ''); }
  function gluePairs(lineSets) {
    var g = {};
    (lineSets || []).forEach(function (lines) {
      if (!lines || lines.length < 2) return;
      lines.forEach(function (l) {
        var w = l.split(/\s+/).filter(Boolean).map(bare);
        for (var i = 0; i + 1 < w.length; i++) if (!WEAK[w[i + 1]]) g[w[i] + ' ' + w[i + 1]] = 1;
      });
    });
    return g;
  }
  var NB = root.AJNoBreak || (function () { try { return typeof require === 'function' ? require('./nobreak.js') : null; } catch (e) { return null; } })();
  function nbPenalty(lines) {
    var p = 0; if (!NB) return 0;
    for (var i = 0; i < lines.length - 1; i++) if (NB.noBreak(lines[i], lines[i + 1])) p += 30;
    return p;
  }
  function gluePenalty(lines, glue) {
    if (!glue) return 0;
    var p = 0;
    for (var i = 0; i < lines.length - 1; i++)
      if (glue[bare(lines[i].split(' ').pop()) + ' ' + bare(lines[i + 1].split(' ')[0])]) p += 8;
    return p;
  }
  function splits(words, k) {
    var n = words.length, res = [];
    if (k === 1) return [[words.join(' ')]];
    if (n < k) return [];
    if (k === 2) {
      for (var i = 1; i < n; i++) res.push([words.slice(0, i).join(' '), words.slice(i).join(' ')]);
    } else if (k === 3) {
      for (var a = 1; a < n - 1; a++)
        for (var b = a + 1; b < n; b++)
          res.push([words.slice(0, a).join(' '), words.slice(a, b).join(' '), words.slice(b).join(' ')]);
    }
    return res;
  }
  function suggest(text, k, cap, glue) {
    var words = String(text || '').replace(/\s+/g, ' ').trim().split(' ').filter(Boolean);
    if (!words.length) return [];
    return splits(words, k).map(function (lines) {
      var ws = lines.map(width);
      var c = lineCost(ws, cap);
      if (lines.length > 1 && ws[0] < FIRST_MIN * ws[1]) {
        var kl = addKashida(lines);
        if (width(kl[0]) < FIRST_MIN * width(kl[1])) c = { cost: c.cost + 100, bad: true };
      }
      return { lines: lines, widths: ws, cost: c.cost + weakPenalty(lines) + gluePenalty(lines, glue) + nbPenalty(lines), bad: c.bad };
    }).sort(function (x, y) { return x.cost - y.cost; });
  }
  function auto(text, allowed, cap, glue) {
    var best = null;
    for (var i = 0; i < allowed.length; i++) {
      var s = suggest(text, allowed[i], cap, glue);
      if (!s.length) continue;
      if (!s[0].bad && !gluePenalty(s[0].lines, glue) && !nbPenalty(s[0].lines)) return { k: allowed[i], options: s };
      if (!best || s[0].cost < best.options[0].cost) best = { k: allowed[i], options: s };
    }
    return best || { k: allowed[0], options: [] };
  }
  function balanced(res, text, ks, cap, glue) {
    var all = [];
    ks.forEach(function (n) { if (n > 1) all = all.concat(suggest(text, n, cap, glue)); });
    all = all.filter(function (o) { return !cap || Math.max.apply(null, o.widths) <= cap; });
    if (!all.length) return res;
    function score(o) {
      var w = o.widths, max = Math.max.apply(null, w), sc = (1 - Math.min.apply(null, w) / max) * 100 + weakPenalty(o.lines) * 2 + gluePenalty(o.lines, glue);
      return w.length === 3 && w[1] < Math.min(w[0], w[2]) - 0.1 * max ? sc + 30 : sc;
    }
    all.sort(function (a, b) { return score(a) - score(b); });
    var n = all[0].lines.length;
    return { k: n, options: all.filter(function (o) { return o.lines.length === n; }) };
  }
  function fromDoc(text, k, allowed, cap, docSets) {
    var glue = gluePairs(docSets);
    var res = k ? { k: k, options: suggest(text, k, cap, glue) } : auto(text, allowed, cap, glue);
    return res.options.length && res.options[0].bad ? balanced(res, text, k ? [k] : allowed, cap, glue) : res;
  }
  var BOX = { temp: { px: 657, font: 60 }, fixed: { px: 473.9, font: 40 } }, SAFE = 0.98;
  function boxCap(kind, cap, pxPerUnit) {
    var b = BOX[kind];
    return b && pxPerUnit > 0 ? Math.min(cap, b.px * SAFE / (b.font * pxPerUnit)) : cap;
  }
  function fitDoc(text, k, allowed, cap, docSets) {
    var first = null, R = [1, 0.967, 0.933, 0.9];
    for (var i = 0; i < R.length; i++) {
      var c = cap / R[i], res = fromDoc(text, k, allowed, c, docSets), o = res.options[0];
      if (!first) first = { res: res, cap: cap };
      if (o && Math.max.apply(null, o.widths) <= c) return { res: res, cap: c };
    }
    return first;
  }
  function sizeRatio(lines, cap, base) {
    var w = Math.max.apply(null, lines.map(width));
    if (w <= cap) return 1;
    var size = Math.floor(base * cap / w);
    return size >= base * 0.9 ? size / base : 0;
  }
  function kashidaFit(lines, cap) {
    return addKashida(lines).map(function (l, i) { return width(l) > cap ? lines[i].replace(/ـ/g, '') : l; });
  }
  var NO_JOIN_AFTER = 'اأإآدذرزوؤءةى';
  var TATWEEL = 'ـ';
  function isAr(c) { return /[ء-ي]/.test(c); }
  function kashidaSpots(word) {
    var w = word.replace(/ـ/g, '');
    var spots = [], n = w.length;
    function ok(i) {
      return i > 0 && i < n && isAr(w.charAt(i - 1)) && isAr(w.charAt(i)) &&
        NO_JOIN_AFTER.indexOf(w.charAt(i - 1)) < 0 && w.charAt(i) !== 'ء' &&
        !(w.charAt(i - 1) === 'ل' && 'اأإآ'.indexOf(w.charAt(i)) > -1);
    }
    if (/[0-9A-Za-z٠-٩]/.test(w)) return { clean: w, spots: [] };
    for (var i = n - 1; i >= 2; i--) if (ok(i)) { spots.push(i); break; }
    return { clean: w, spots: spots };
  }
  function fillLine(line, target, meas, opts) {
    meas = meas || width; opts = opts || {};
    var maxPer = opts.maxPerWord || 8;
    var words = String(line).replace(/ـ/g, '').split(' ');
    var info = words.map(kashidaSpots), counts = words.map(function () { return 0; });
    function render() {
      return words.map(function (w, i) {
        if (!counts[i]) return w;
        var c = info[i].clean, at = info[i].spots[0];
        return c.slice(0, at) + new Array(counts[i] + 1).join(TATWEEL) + c.slice(at);
      }).join(' ');
    }
    var tol = (meas(TATWEEL) || 1) * 0.5, cur = meas(render());
    if (cur >= target - tol) return render();
    var idx = words.map(function (w, i) { return i; }).filter(function (i) { return info[i].spots.length; });
    if (!idx.length) return render();
    function cap(i) { return info[i].clean.length <= 3 ? Math.min(2, maxPer) : maxPer; }
    for (var g = 0; g < 400; g++) {
      var pick = -1;
      for (var k = 0; k < idx.length; k++) {
        var i = idx[k]; if (counts[i] >= cap(i)) continue;
        if (pick < 0 || counts[i] < counts[pick] || (counts[i] === counts[pick] && info[i].clean.length > info[pick].clean.length)) pick = i;
      }
      if (pick < 0) break;
      counts[pick]++;
      var w = meas(render());
      if (w > target + tol) { if (w - target > target - cur) counts[pick]--; break; }
      cur = w;
      if (cur >= target - tol) break;
    }
    return render();
  }
  function addKashida(lines, opts) {
    opts = opts || {};
    var minRatio = opts.minRatio || 0.75, meas = opts.measure || width;
    var clean = lines.map(function (l) { return l.replace(/ـ/g, ''); });
    var ws = clean.map(function (l) { return meas(l); }), max = Math.max.apply(null, ws);
    var tw = meas(TATWEEL) || 0.8;
    var out = clean.map(function (line, li) {
      var mid = ws.length === 3 && li === 1 && ws[1] < Math.min(ws[0], ws[2]);
      if (max - ws[li] < tw * 0.5 || ws[li] < max * (mid ? Math.min(minRatio, 0.65) : minRatio)) return line;
      return fillLine(line, max, meas, { maxPerWord: opts.maxPerWord || 8 });
    });
    if (out.length > 1 && meas(out[0]) < FIRST_MIN * meas(out[1])) {
      var w2 = meas(out[1]), f = fillLine(clean[0], w2, meas, { maxPerWord: 4 });
      out[0] = meas(f) >= FIRST_MIN * w2 ? f : fillLine(clean[0], FIRST_MIN * w2 + tw, meas, { maxPerWord: opts.maxPerWord || 8 });
    }
    return out;
  }
  var api = { suggest: suggest, auto: auto, fromDoc: fromDoc, boxCap: boxCap, BOX: BOX, fitDoc: fitDoc, sizeRatio: sizeRatio, kashidaFit: kashidaFit, width: width, setMeasurer: setMeasurer, addKashida: addKashida, fillLine: fillLine, kashidaSpots: kashidaSpots };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.AJSplitter = api;
})(typeof window !== 'undefined' ? window : this);
