/* DZRT - AJA 1.0.4 */
(function (root) {
  'use strict';
  function normW(w) {
    return String(w || '')
      .replace(/[ً-ْٰـ]/g, '')
      .replace(/[إأآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي')
      .replace(/[^؀-ۿa-z0-9]/gi, '')
      .toLowerCase();
  }
  function stem(w) { return w.replace(/^(وال|بال|فال|كال|لل|ال|و|ف|ب)(?=.{3,})/, ''); }
  function lev(a, b) {
    var m = a.length, n = b.length, d = [], i, j;
    for (i = 0; i <= m; i++) d[i] = [i];
    for (j = 1; j <= n; j++) d[0][j] = j;
    for (i = 1; i <= m; i++) for (j = 1; j <= n; j++)
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    return d[m][n];
  }
  function sim(a, b) {
    if (!a || !b) return 0;
    if (a === b) return 1;
    var x = stem(a), y = stem(b);
    if (x === y) return 0.95;
    return 1 - lev(x, y) / Math.max(x.length, y.length);
  }
  function align(A, B) {
    var n = A.length, m = B.length, GAP = -0.25, i, j;
    var S = [], P = [];
    for (i = 0; i <= n; i++) { S[i] = new Float64Array(m + 1); P[i] = new Int8Array(m + 1); }
    for (i = 1; i <= n; i++) { S[i][0] = S[i - 1][0] + GAP; P[i][0] = 1; }
    for (j = 1; j <= m; j++) { S[0][j] = S[0][j - 1] + GAP * 0.4; P[0][j] = 2; }
    for (i = 1; i <= n; i++) for (j = 1; j <= m; j++) {
      var s = sim(A[i - 1], B[j - 1]), d = S[i - 1][j - 1] + (s >= 0.5 ? s : -0.6);
      var u = S[i - 1][j] + GAP, l = S[i][j - 1] + GAP * 0.4;
      if (d >= u && d >= l) { S[i][j] = d; P[i][j] = 0; } else if (u >= l) { S[i][j] = u; P[i][j] = 1; } else { S[i][j] = l; P[i][j] = 2; }
    }
    var map = new Array(n); for (i = 0; i < n; i++) map[i] = -1;
    i = n; j = m;
    while (i > 0 || j > 0) {
      var p = i > 0 && j > 0 ? P[i][j] : (i > 0 ? 1 : 2);
      if (p === 0) { if (sim(A[i - 1], B[j - 1]) >= 0.5) map[i - 1] = j - 1; i--; j--; }
      else if (p === 1) i--; else j--;
    }
    return map;
  }
  function retime(caps, segs, wordsBySeg, lang, opt) {
    opt = opt || {};
    var minDur = opt.minDur || 0.7, out = caps.map(function (c) { return { start: c.start, end: c.end }; });
    segs.forEach(function (sg, k) {
      var idx = []; caps.forEach(function (c, i) { var mid = (c.start + c.end) / 2; if (mid >= sg.tl0 - 0.01 && mid < sg.tl1 + 0.01) idx.push(i); });
      if (!idx.length) return;
      var W = (wordsBySeg[k] || []).map(function (x) { return { w: normW(x.w), raw: x.w, a: x.a - sg.src0 + sg.tl0, b: x.b - sg.src0 + sg.tl0 }; })
        .filter(function (x) { return x.w && x.b > sg.tl0 - 0.2 && x.a < sg.tl1 + 0.2; });
      if (!W.length) return;
      var groups = {}; idx.forEach(function (i) { var b = caps[i].block; (groups[b] = groups[b] || []).push(i); });
      Object.keys(groups).forEach(function (bk) {
        var g = groups[bk], b0 = caps[g[0]].start, b1 = caps[g[g.length - 1]].end;
        var Wb = W.filter(function (x) { return x.b > b0 - 0.3 && x.a < b1 + 0.3; });
        if (!Wb.length) return;
        var times = lang === 'ar' ? byWords(g, Wb) : bySpeech(g, Wb, b0, b1);
        if (times) g.forEach(function (ci, t) { out[ci] = times[t]; });
      });
    });
    function byWords(g, Wb) {
      var A = [], owner = [];
      g.forEach(function (ci, t) { String(caps[ci].text).split(/\s+/).map(normW).filter(Boolean).forEach(function (w) { A.push(w); owner.push(t); }); });
      var map = align(A, Wb.map(function (x) { return x.w; }));
      var hit = map.filter(function (x) { return x >= 0; }).length;
      if (hit < A.length * 0.35) return null;
      var res = g.map(function () { return { start: null, end: null }; });
      map.forEach(function (j, wi) {
        if (j < 0) return; var t = owner[wi], r = res[t];
        if (r.start === null || Wb[j].a < r.start) r.start = Wb[j].a;
        if (r.end === null || Wb[j].b > r.end) r.end = Wb[j].b;
      });
      for (var t = 0; t < res.length; t++) {
        if (res[t].start !== null) continue;
        var p = t - 1; while (p >= 0 && res[p].end === null) p--;
        var q = t + 1; while (q < res.length && res[q].start === null) q++;
        var a = p >= 0 ? res[p].end : caps[g[0]].start, b = q < res.length ? res[q].start : caps[g[g.length - 1]].end;
        var k0 = t - p, kn = q - p;
        res[t].start = a + (b - a) * (k0 - 1) / (kn - 1 || 1);
        res[t].end = a + (b - a) * k0 / (kn - 1 || 1);
      }
      return res;
    }
    function bySpeech(g, Wb, b0, b1) {
      var sp = [];
      Wb.slice().sort(function (x, y) { return x.a - y.a; }).forEach(function (x) {
        var a = Math.max(x.a, b0 - 0.3), b = Math.min(x.b, b1 + 0.3); if (b <= a) return;
        if ((x.a + x.b) / 2 < b0 || (x.a + x.b) / 2 > b1) return;
        var l = sp[sp.length - 1];
        if (l && a - l[1] < 0.35) l[1] = Math.max(l[1], b); else sp.push([a, b]);
      });
      var total = sp.reduce(function (s, x) { return s + x[1] - x[0]; }, 0);
      if (total < 0.5) return null;
      var lens = g.map(function (ci) { return Math.max(1, String(caps[ci].text).replace(/\s+/g, '').length); });
      var sum = lens.reduce(function (s, x) { return s + x; }, 0);
      function at(pos) {
        for (var i = 0; i < sp.length; i++) { var d = sp[i][1] - sp[i][0]; if (pos <= d) return sp[i][0] + pos; pos -= d; }
        return sp[sp.length - 1][1];
      }
      function snap(t) {
        var best = t, bd = 0.45;
        for (var i = 0; i + 1 < sp.length; i++) { var gp = (sp[i][1] + sp[i + 1][0]) / 2, dd = Math.abs(gp - t); if (dd < bd) { bd = dd; best = gp; } }
        return best;
      }
      var ws = Wb.slice().sort(function (x, y) { return x.a - y.a; }), onsets = ws.map(function (x) { return x.a; });
      var cand = sp.slice(1).map(function (x) { return x[0]; });
      ws.forEach(function (x, i) { if (i && /[,.;:!?،؛…]$/.test(String(ws[i - 1].raw || ''))) cand.push(x.a); });
      var used = [];
      function onset(t) {
        var best = null, bd = 1.6;
        cand.forEach(function (c) { var dd = Math.abs(c - t); if (dd < bd && used.indexOf(c) < 0 && (!used.length || c > used[used.length - 1] + 0.3)) { bd = dd; best = c; } });
        if (best !== null) { used.push(best); return best; }
        bd = 0.4; best = t;
        onsets.forEach(function (a) { var dd = Math.abs(a - t); if (dd < bd) { bd = dd; best = a; } });
        return best;
      }
      var acc = 0, res = [];
      g.forEach(function (ci, t) {
        var s = at(total * acc / sum); acc += lens[t];
        res.push({ start: t ? onset(s) : sp[0][0], end: 0 });
      });
      for (var r = 0; r < res.length; r++) res[r].end = r < res.length - 1 ? Math.max(res[r].start + 0.3, res[r + 1].start) : sp[sp.length - 1][1];
      for (r = 1; r < res.length; r++) if (res[r].start < res[r - 1].start + 0.3) { res[r].start = res[r - 1].start + 0.3; res[r - 1].end = res[r].start; }
      return res;
    }
    var order = caps.map(function (c, i) { return i; });
    order.forEach(function (i) {
      var c = caps[i], o = out[i], sg = segs.filter(function (s) { var mid = (c.start + c.end) / 2; return mid >= s.tl0 - 0.01 && mid < s.tl1 + 0.01; })[0];
      if (sg) { o.start = Math.max(sg.tl0, Math.min(o.start, sg.tl1)); o.end = Math.max(sg.tl0, Math.min(o.end, sg.tl1)); }
    });
    for (var i = 0; i < out.length; i++) {
      if (i && out[i].start < out[i - 1].end) out[i].start = out[i - 1].end;
      if (out[i].end - out[i].start < minDur) out[i].end = out[i].start + minDur;
      if (i + 1 < out.length && caps[i + 1].block === caps[i].block) {
        var gap = out[i + 1].start - out[i].end;
        if (gap > 0 && gap < 0.6) out[i].end = out[i + 1].start;
      }
    }
    for (var z = out.length - 1; z >= 0; z--) {
      var cz = caps[z], sz = segs.filter(function (s) { var mid = (cz.start + cz.end) / 2; return mid >= s.tl0 - 0.01 && mid < s.tl1 + 0.01; })[0];
      if (!sz) continue;
      var lim = z + 1 < out.length ? Math.min(sz.tl1, out[z + 1].start) : sz.tl1;
      if (out[z].end > lim) { out[z].end = lim; if (out[z].end - out[z].start < minDur) out[z].start = Math.max(sz.tl0, out[z].end - minDur); }
    }
    for (var k = 1; k < out.length; k++) if (out[k].start < out[k - 1].end) out[k - 1].end = out[k].start;
    return out.map(function (o) { return { start: Math.round(o.start * 1000) / 1000, end: Math.round(o.end * 1000) / 1000 }; });
  }
  function clean(out, total, minDur) {
    minDur = minDur || 0.7;
    for (var i = 0; i < out.length; i++) {
      out[i].start = Math.max(0, Math.min(out[i].start, total)); out[i].end = Math.max(0, Math.min(out[i].end, total));
      if (i && out[i].start < out[i - 1].end) out[i].start = out[i - 1].end;
      if (out[i].end - out[i].start < minDur) out[i].end = Math.min(total, out[i].start + minDur);
      if (i + 1 < out.length) { var gap = (out[i + 1].start || 0) - out[i].end; if (gap > 0 && gap < 0.6) out[i].end = out[i + 1].start; }
    }
    for (var k = 1; k < out.length; k++) if (out[k].start < out[k - 1].end) out[k - 1].end = out[k].start;
    return out.map(function (o) { return { start: Math.round(o.start * 1000) / 1000, end: Math.round(o.end * 1000) / 1000 }; });
  }
  function alignLines(lines, words, total) {
    var A = [], owner = [];
    lines.forEach(function (l, t) { String(l).split(/\s+/).map(normW).filter(Boolean).forEach(function (w) { A.push(w); owner.push(t); }); });
    var W = words.map(function (x) { return { w: normW(x.w), a: x.a, b: x.b }; }).filter(function (x) { return x.w; });
    var map = A.length && W.length ? align(A, W.map(function (x) { return x.w; })) : [];
    var hit = map.filter(function (x) { return x >= 0; }).length;
    var res = lines.map(function () { return { start: null, end: null }; });
    map.forEach(function (j, wi) {
      if (j < 0) return; var r = res[owner[wi]];
      if (r.start === null || W[j].a < r.start) r.start = W[j].a;
      if (r.end === null || W[j].b > r.end) r.end = W[j].b;
    });
    for (var t = 0; t < res.length; t++) {
      if (res[t].start !== null) continue;
      var p = t - 1; while (p >= 0 && res[p].end === null) p--;
      var q = t + 1; while (q < res.length && res[q].start === null) q++;
      var a0 = p >= 0 ? res[p].end : 0, b0 = q < res.length ? res[q].start : total, kn = q - p;
      res[t].start = a0 + (b0 - a0) * (t - p - 1) / kn; res[t].end = a0 + (b0 - a0) * (t - p) / kn;
    }
    return { times: clean(res, total), ratio: A.length ? hit / A.length : 0 };
  }
  function spreadOnSpeech(lines, words, total, a0, b0) {
    a0 = a0 || 0; b0 = b0 === undefined ? total : b0;
    var sp = [];
    words.slice().sort(function (x, y) { return x.a - y.a; }).forEach(function (x) {
      var a = Math.max(x.a, a0), b = Math.min(x.b, b0); if (b <= a) return;
      var l = sp[sp.length - 1]; if (l && a - l[1] < 0.35) l[1] = Math.max(l[1], b); else sp.push([a, b]);
    });
    var speech = sp.reduce(function (s, x) { return s + x[1] - x[0]; }, 0);
    if (speech < 0.5) sp = [[a0, b0]], speech = b0 - a0;
    var lens = lines.map(function (l) { return Math.max(1, String(l).replace(/\s+/g, '').length); }), sum = lens.reduce(function (s, x) { return s + x; }, 0);
    function at(pos) { for (var i = 0; i < sp.length; i++) { var d = sp[i][1] - sp[i][0]; if (pos <= d) return sp[i][0] + pos; pos -= d; } return sp[sp.length - 1][1]; }
    function snap(t) { var best = t, bd = 0.45; for (var i = 0; i + 1 < sp.length; i++) { var g = (sp[i][1] + sp[i + 1][0]) / 2, d = Math.abs(g - t); if (d < bd) { bd = d; best = g; } } return best; }
    var acc = 0, res = [];
    lines.forEach(function (l, t) { var s = at(speech * acc / sum); acc += lens[t]; var e = at(speech * acc / sum); res.push({ start: t ? snap(s) : s, end: t < lines.length - 1 ? snap(e) : e }); });
    return res;
  }
  function runner(req) {
    var PL = root.AJPlat || require('./platform.js').plat, cp = req('child_process'), fs = req('fs'), path = PL.path;
    var APP = PL.appDir;
    var BIN = PL.whisper, MODEL = path.join(APP, 'models', 'ggml-large-v3-turbo-q5_0.bin'), FF = PL.ffmpeg();
    var TMP = path.join(APP, 'sync-tmp');
    function ready() { FF = PL.ffmpeg(); return fs.existsSync(BIN) && fs.existsSync(MODEL) && !!FF; }
    var live = [];
    function run(bin, args, cb) {
      FF = FF || PL.ffmpeg(); bin = bin || FF;
      if (!bin) return cb(new Error('ffmpeg مش متسطب. شغّل ' + PL.installer), '', '');
      if (PL.win && bin === BIN) args = args.map(function (a) { return String(a).indexOf(APP) === 0 ? path.relative(APP, a) : a; });
      var ch = cp.execFile(bin, args, { cwd: PL.win && bin === BIN ? APP : undefined, windowsHide: true, maxBuffer: 64 * 1024 * 1024, timeout: (PL.win ? 60 : 15) * 60 * 1000 }, function (e, so, se) { var i = live.indexOf(ch); if (i > -1) live.splice(i, 1); cb(e, String(so || ''), String(se || '')); });
      live.push(ch);
    }
    function cancel() { var n = live.length; live.slice().forEach(function (c) { try { c.kill('SIGTERM'); } catch (e) {} }); return n; }
    function cut(file, a, b, out, cb) { run(FF, ['-v', 'error', '-y', '-ss', String(Math.max(0, a)), '-to', String(b), '-i', file, '-ar', '16000', '-ac', '1', out], cb); }
    function detect(file, ranges, cb) {
      var r = ranges[0], mid = (r.in + r.out) / 2, w = path.join(TMP, 'detect.wav');
      cut(file, mid - 15, mid + 15, w, function (e) {
        if (e) return cb(e);
        run(BIN, ['-m', MODEL, '-f', w, '-l', 'auto', '-dl'], function (e2, so, se) {
          var m = (so + se).match(/auto-detected language:\s*([a-z]{2})/);
          cb(null, m ? m[1] : 'ar');
        });
      });
    }
    function words(file, r, lang, k, cb) {
      var pad = 1.5, a = Math.max(0, r.in - pad), w = path.join(TMP, 'r' + k + '.wav'), base = path.join(TMP, 'r' + k);
      cut(file, a, r.out + pad, w, function (e) {
        if (e) return cb(e);
        run(BIN, ['-m', MODEL, '-f', w, '-l', lang, '-ml', '1', '-sow', '-oj', '-of', base, '-np'], function (e2) {
          if (e2) return cb(e2);
          try {
            var j = JSON.parse(fs.readFileSync(base + '.json', 'utf8'));
            cb(null, (j.transcription || []).map(function (s) { return { w: String(s.text).trim(), a: a + s.offsets.from / 1000, b: a + s.offsets.to / 1000 }; })
              .filter(function (x) { return x.w && !/^[\s\.,،؟?!]+$/.test(x.w); }));
          } catch (x) { cb(x); }
        });
      });
    }
    function transcribe(file, ranges, onLog, cb) {
      try { fs.mkdirSync(TMP, { recursive: true }); } catch (e) {}
      onLog('🎧 بحدد لغة الكلام...');
      detect(file, ranges, function (e, lang) {
        if (e) return cb(e);
        onLog('🎧 اللغة: ' + lang + ' · بسمع ' + ranges.length + ' قطعة...');
        var res = [], k = 0;
        (function next() {
          if (k >= ranges.length) return cb(null, { lang: lang, words: res });
          words(file, ranges[k], lang, k, function (e2, w) {
            if (e2) return cb(e2);
            res.push(w); onLog('🎧 قطعة ' + (k + 1) + ': ' + w.length + ' كلمة'); k++; next();
          });
        })();
      });
    }
    function duration(file, cb) { run(FF, ['-i', file], function (e, so, se) { var m = se.match(/Duration:\s*(\d+):(\d+):([\d.]+)/); cb(m ? (+m[1]) * 3600 + (+m[2]) * 60 + (+m[3]) : 0); }); }
    function detectWav(wav, dur, cb) {
      var mid = Math.max(0, dur / 2 - 15), w = path.join(TMP, 'detect.wav');
      cut(wav, mid, mid + 30, w, function (e) {
        if (e) return cb('ar');
        run(BIN, ['-m', MODEL, '-f', w, '-l', 'auto', '-dl'], function (e2, so, se) { var m = (so + se).match(/auto-detected language:\s*([a-z]{2})/); cb(m ? m[1] : 'ar'); });
      });
    }
    function transcribeWav(wav, lang, onLog, cb) {
      try { fs.mkdirSync(TMP, { recursive: true }); } catch (e) {}
      duration(wav, function (dur) {
        function go(lg) {
          onLog('🎧 بفرّغ الكلام (' + lg + ')... ده بياخد حوالي ' + Math.max(5, Math.round(dur / 20)) + ' ثانية');
          var base = path.join(TMP, 'full');
          run(BIN, ['-m', MODEL, '-f', wav, '-l', lg, '-ojf', '-of', base, '-np'], function (e) {
            if (e) return cb(e);
            try {
              var j = JSON.parse(fs.readFileSync(base + '.json', 'utf8')), segs = [];
              (j.transcription || []).forEach(function (s) {
                var words = [], cur = null;
                (s.tokens || []).forEach(function (t) {
                  var tx = String(t.text || ''); if (/^\[_/.test(tx) || !tx.trim()) return;
                  var a = t.offsets.from / 1000, b = t.offsets.to / 1000;
                  if (!cur || /^\s/.test(tx)) { cur = { w: tx.trim(), a: a, b: b }; words.push(cur); } else { cur.w += tx; cur.b = b; }
                });
                words = words.filter(function (x) { return x.w && !/^[\s\.,،؟?!:;"'«»\-]+$/.test(x.w); });
                var text = String(s.text || '').trim();
                if (text && !/^\[.*\]$|^\(.*\)$/.test(text)) segs.push({ text: text, a: s.offsets.from / 1000, b: s.offsets.to / 1000, words: words });
              });
              var fake = /نانسي\s*قنقر|اشتركوا\s*في\s*القناة|لا\s*تنسوا\s*الاشتراك|شكرا\s*للمشاهدة|المترجم\s*للقناة|ترجمة\s*وتدقيق|amara\.org|subtitles\s*by|thanks\s*for\s*watching|please\s*subscribe/i, dropped = [];
              segs = segs.filter(function (s) { if (fake.test(s.text)) { dropped.push(s.text); return false; } return true; });
              if (dropped.length) onLog('⚠️ Whisper طلّع ' + dropped.length + ' جملة وهمية («' + dropped[0] + '») وشلتها: الصوت غالبًا هتافات أو مزيكا أو دوشة. جرّب Gemini، بيفهم الهتافات أحسن');
              cb(null, { lang: lg, dur: dur, segs: segs, fake: dropped.length });
            } catch (x) { cb(x); }
          });
        }
        if (lang && lang !== 'auto') return go(lang);
        onLog('🎧 بحدد لغة الكلام...'); detectWav(wav, dur, go);
      });
    }
    function toOgg(wav, cb) { var o = path.join(TMP, 'gem.ogg'); run(FF, ['-v', 'error', '-y', '-i', wav, '-ac', '1', '-ar', '16000', '-c:a', 'libopus', '-b:a', '24k', o], function (e) { cb(e, o); }); }
    function toWav(src, cb) { try { fs.mkdirSync(TMP, { recursive: true }); } catch (e) {} var o = path.join(TMP, 'file.wav'); run(FF, ['-v', 'error', '-y', '-i', src, '-vn', '-ac', '1', '-ar', '16000', o], function (e) { cb(e, o); }); }
    return { ready: ready, transcribe: transcribe, duration: duration, transcribeWav: transcribeWav, toOgg: toOgg, toWav: toWav, cancel: cancel, tmp: TMP };
  }
  function polish(caps, o) {
    o = o || {}; var fps = o.fps || 30, minD = o.minDur || 1.0, cuts = o.cuts || [], end = o.end, F = function (t) { return Math.round(t * fps) / fps; };
    var c = caps.map(function (x) { var y = {}; for (var k in x) y[k] = x[k]; return y; });
    cuts.forEach(function (q, n) {
      var nxt = n + 1 < cuts.length ? cuts[n + 1] : Infinity, seg = c.filter(function (x) { return x.start >= q - 0.001 && x.start < nxt - 0.001; });
      if (!seg.length) return; var d = seg[0].start - q; if (!(d > 0.001 && d <= 0.45)) return;
      var pv = c[c.indexOf(seg[0]) - 1]; if (!pv || Math.abs(pv.end - seg[0].start) >= 0.05) return; pv.end = q;
      seg.forEach(function (x) { x.start -= d; x.end -= d; });
    });
    for (var i = 0; i + 1 < c.length; i++) {
      var b = c[i + 1].start; if (Math.abs(c[i].end - b) > 0.05) continue;
      cuts.forEach(function (q) { if (Math.abs(b - q) <= 0.45 && Math.abs(b - q) > 0.001) b = q; });
      c[i].end = c[i + 1].start = b;
    }
    for (var j = 0; j < c.length; j++) {
      var need = minD - (c[j].end - c[j].start); if (need <= 0) continue;
      var pv = j > 0 && Math.abs(c[j - 1].end - c[j].start) < 0.05 ? c[j - 1] : null, nx = j + 1 < c.length && Math.abs(c[j + 1].start - c[j].end) < 0.05 ? c[j + 1] : null;
      var isCut = function (t) { return cuts.some(function (q) { return Math.abs(q - t) < 0.01; }); };
      if (pv && !isCut(c[j].start)) { var take = Math.min(need, Math.max(0, pv.end - pv.start - 1.5)); pv.end -= take; c[j].start -= take; need -= take; }
      if (need > 0 && nx && !isCut(c[j].end)) { var t2 = Math.min(need, Math.max(0, nx.end - nx.start - minD)); nx.start += t2; c[j].end += t2; need -= t2; }
    }
    if (end && c.length) c[c.length - 1].end = Math.min(c[c.length - 1].end, end - 8 / fps);
    c.forEach(function (x) { x.start = F(x.start); x.end = F(x.end); });
    return c;
  }
  var api = { polish: polish, retime: retime, align: align, normW: normW, alignLines: alignLines, spreadOnSpeech: spreadOnSpeech };
  var req = (root.cep_node && root.cep_node.require) || (typeof require !== 'undefined' ? require : null);
  if (req) { try { api.runner = runner(req); } catch (e) {} }
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.AJSync = api;
})(typeof window !== 'undefined' ? window : this);
