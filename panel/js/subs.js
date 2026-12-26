/* DZRT - AJA 1.0.7 */
(function (root) {
  'use strict';
  var WEAK_END = ['في', 'من', 'على', 'إلى', 'الى', 'عن', 'أن', 'ان', 'إن', 'لا', 'ما', 'و', 'أو', 'او', 'ثم', 'قد', 'لم', 'لن', 'مع', 'بين', 'حتى', 'هذا', 'هذه', 'ذلك', 'تلك', 'التي', 'الذي', 'الذين', 'أي', 'اي', 'كل', 'بعد', 'قبل', 'عند', 'إذا', 'اذا', 'لأن', 'لان', 'كما', 'أما', 'اما', 'فهي', 'فهو', 'هو', 'هي', 'نحن', 'لقد', 'يا', 'بأن', 'بان', 'لكن', 'بل', 'سوف', 'كان', 'كانت', 'بمن', 'لمن', 'بما', 'لما', 'مما', 'ممن', 'وله', 'ولها', 'وهو', 'وهي', 'إنه', 'انه', 'أنه', 'إنها', 'أنها', 'إحنا', 'احنا', 'ده', 'دي', 'اللي', 'بتاع', 'بتاعة', 'مش', 'ما', 'لو', 'عشان'];
  var GOOD_START = ['ثم', 'لكن', 'لكنّ', 'أي', 'لأن', 'لأننا', 'لأنه', 'حتى', 'بعد', 'إذا', 'اذا', 'أما', 'بل', 'كما', 'حيث', 'التي', 'الذي', 'الذين', 'عندما', 'بينما', 'لذلك', 'لهذا', 'إلا', 'فإن', 'فقد'];
  function plain(s) { return String(s || '').replace(/[ً-ْـ]/g, ''); }
  function len(s) { return plain(s).replace(/\s+/g, ' ').trim().length; }
  function strip(w) { return plain(w).replace(/[،,.:؛;!؟?«»"'()\-–—]/g, ''); }
  function isWeak(w) { return WEAK_END.indexOf(strip(w)) > -1; }
  function goodStart(w) {
    var s = strip(w);
    if (GOOD_START.indexOf(s) > -1) return true;
    return /^و(ال|قد|لن|لا|لم|في|من|على|هو|هي|به|بها|إن|أن|ي|ت|ن|أ)/.test(s) && s.length >= 3;
  }
  function endsPunct(w) { return /[،,.:؛;!؟?]$/.test(w); }
  function splitPiece(text, cap) {
    var w = String(text).replace(/\s+/g, ' ').trim().split(' ').filter(Boolean);
    if (!w.length) return [];
    if (len(text) <= cap) return [w.join(' ')];
    var n = w.length, best = [0], from = [0];
    for (var i = 1; i <= n; i++) { best[i] = Infinity; from[i] = 0; }
    for (var j = 1; j <= n; j++) {
      for (var k = j - 1; k >= 0; k--) {
        var line = w.slice(k, j).join(' '), L = len(line);
        if (L > cap && j - k > 1) break;
        var c = 10;
        var slack = Math.max(0, cap - L); c += slack * slack * 0.04;
        if (j - k === 1 && n > 1) c += 25;
        if (L < 10 && n > 3) c += 15;
        if (j < n) {
          if (isWeak(w[j - 1]) && !endsPunct(w[j - 1])) c += 60;
          if (/^ال/.test(strip(w[j])) && /^ال|ة$/.test(strip(w[j - 1]))) c += 30;
          if (endsPunct(w[j - 1])) c -= 18;
          if (goodStart(w[j])) c -= 12;
          var NB = root.AJNoBreak || (typeof require === 'function' ? (function () { try { return require('./nobreak.js'); } catch (e) { return null; } })() : null);
          if (NB && NB.noBreak(w[j - 1], w[j])) c += 200;
        }
        if (best[k] + c < best[j]) { best[j] = best[k] + c; from[j] = k; }
      }
    }
    var out = [], p = n;
    while (p > 0) { out.unshift(w.slice(from[p], p).join(' ')); p = from[p]; }
    return out;
  }
  function splitBlock(sub, cap) {
    var src = sub.lines && sub.lines.length ? sub.lines : [sub.text];
    var out = [];
    src.forEach(function (l) { splitPiece(l, cap).forEach(function (x) { out.push(x); }); });
    return out;
  }
  function timeLines(lines, a, b, minDur) {
    var total = 0, w = lines.map(function (l) { var x = Math.max(len(l), 4); total += x; return x; });
    var dur = b - a, out = [], t = a;
    var mins = Math.min(minDur, dur / lines.length);
    var extra = dur - mins * lines.length;
    lines.forEach(function (l, i) {
      var d = mins + extra * (w[i] / total);
      var e = i === lines.length - 1 ? b : t + d;
      out.push({ text: l, start: t, end: e });
      t = e;
    });
    return out;
  }
  function mapToTimeline(subs, ranges) {
    if (!ranges || !ranges.length) return subs.map(function (s) { return { sub: s, a: s.in, b: s.out }; });
    var out = [], off = 0;
    if (subs.length && subs.every(function (s) { return s.rangeIndex !== undefined && s.rangeIndex < ranges.length; })) {
      ranges.forEach(function (r, ri) {
        subs.forEach(function (s) {
          if (s.rangeIndex !== ri) return;
          var a = Math.max(s.in, r.in), b = Math.min(s.out, r.out);
          if (b - a >= 0.3) out.push({ sub: s, a: off + (a - r.in), b: off + (b - r.in), clipped: a > s.in || b < s.out });
        });
        off += r.out - r.in;
      });
      return out;
    }
    ranges.forEach(function (r) {
      subs.forEach(function (s) {
        var a = Math.max(s.in, r.in), b = Math.min(s.out, r.out);
        if (b - a >= 0.3) out.push({ sub: s, a: off + (a - r.in), b: off + (b - r.in), clipped: a > s.in || b < s.out });
      });
      off += r.out - r.in;
    });
    return out;
  }
  function build(subs, ranges, opt) {
    opt = opt || {};
    var cap = opt.cap || 32, minDur = opt.minDur || 0.8, res = [];
    mapToTimeline(subs, ranges).forEach(function (m, bi) {
      var lines = (opt.override && opt.override[bi]) || splitBlock(m.sub, cap);
      timeLines(lines, m.a, m.b, minDur).forEach(function (c, li) {
        c.block = bi; c.clipped = !!m.clipped; c.hook = !!m.sub.hook; if (m.sub.speaker !== undefined) c.speaker = m.sub.speaker; c.repeat = !!m.sub.repeat;
        if (!li && m.sub.notes && m.sub.notes.length) c.note = m.sub.notes.join(' · ');
        res.push(c);
      });
    });
    return res;
  }
  function blocks(subs, ranges) { return mapToTimeline(subs, ranges); }
  function srtTime(s) {
    var ms = Math.max(0, Math.round(s * 1000));
    var h = Math.floor(ms / 3600000), m = Math.floor(ms / 60000) % 60, x = Math.floor(ms / 1000) % 60, r = ms % 1000;
    function p(v, n) { v = String(v); while (v.length < n) v = '0' + v; return v; }
    return p(h, 2) + ':' + p(m, 2) + ':' + p(x, 2) + ',' + p(r, 3);
  }
  function toSRT(caps) {
    return caps.filter(function (c) { return String(c.text).trim(); }).map(function (c, i) {
      return (i + 1) + '\n' + srtTime(c.start) + ' --> ' + srtTime(c.end) + '\n' + String(c.text).replace(/\s*\n\s*/g, ' ').trim() + '\n';
    }).join('\n');
  }
  function validate(lines, original, cap) {
    if (!lines || !lines.length) return 'فاضي';
    for (var i = 0; i < lines.length; i++) {
      if (typeof lines[i] !== 'string' || /\n/.test(lines[i])) return 'سطر مش نص';
      if (len(lines[i]) > cap + 2) return 'سطر أطول من ' + cap;
    }
    var a = plain(lines.join(' ')).replace(/[^؀-ۿ\w]/g, ''), b = plain(original).replace(/[^؀-ۿ\w]/g, '');
    if (a !== b) return 'الكلام اتغير';
    return '';
  }
  var api = { splitPiece: splitPiece, splitBlock: splitBlock, build: build, blocks: blocks, toSRT: toSRT, len: len, validate: validate, isWeak: isWeak };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.AJSubs = api;
})(typeof window !== 'undefined' ? window : this);
