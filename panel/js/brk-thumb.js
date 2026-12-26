/* DZRT - AJA 1.0.6 */
(function (root) {
  'use strict';
  var B = typeof window === 'undefined' ? require('./breaking.js') : root.AJBreaking;
  var TATWEEL = 'ـ', LIMIT = 1460, SAFE = 0.94;
  var SPEC = {
    photo: { group: 'Breaking photo', body: { font: 'AlJazeeraNew-Bold', size: 48, lead: 72, x0: 180, x1: 915, top: 1060, bot: 1328 } },
    photoSrc1: { group: 'Breaking photo Source', sub: '1 line title', off: '2line title', jiha: { font: 'AlJazeeraNew-Medium', size: 60, x0: 116, x1: 915 }, body: { font: 'AlJazeeraNew-Bold', size: 60, lead: 90, x0: 146, x1: 915, top: 1138, bot: 1475 } },
    photoSrc2: { group: 'Breaking photo Source', sub: '2line title', off: '1 line title', jiha: { font: 'AlJazeeraNew-Medium', size: 60, x0: 186, x1: 915 }, body: { font: 'AlJazeeraNew-Bold', size: 48, lead: 72, x0: 184, x1: 915, top: 1220, bot: 1427 } },
    full: { group: 'Breaking ', body: { font: 'AlJazeeraNew-Bold', size: 60, lead: 90, x0: 180, x1: 899, top: 742, bot: 1272 } },
    src1: { group: 'Breaking Source', sub: '1 line title', off: '2 line title', jiha: { font: 'AlJazeeraNew-Medium', size: 60, x0: 183, x1: 895 }, body: { font: 'AlJazeeraNew-Bold', size: 60, lead: 90, x0: 180, x1: 899, top: 859, bot: 1296 } },
    src2: { group: 'Breaking Source', sub: '2 line title', off: '1 line title', jiha: { font: 'AlJazeeraNew-Medium', size: 60, x0: 183, x1: 895 }, body: { font: 'AlJazeeraNew-Bold', size: 60, lead: 90, x0: 180, x1: 899, top: 949, bot: 1386 } }
  };
  var GROUPS = ['Breaking photo Source', 'Breaking photo', 'Breaking Source', 'Breaking '];
  function words(s) { return B.clean(s).split(' ').filter(Boolean); }
  var MINW = 0.45;
  function orphan(L) { return L.length > 1 && L[L.length - 1].split(' ').length < 2; }
  function split(text, measure, W, maxN) {
    var t = B.clean(text), best = null;
    for (var k = 1; k <= Math.max(maxN || 0, 1) || !best; k++) {
      var got = null, first = null;
      for (var f = 1; f >= MINW; f -= 0.01) {
        var L = B.wrap(t, measure, W * f);
        if (L.length > k) break;
        if (L.length === k && L.slice(0, -1).every(function (l) { return measure(l) >= W * MINW; })) { first = first || L; if (!orphan(L)) { got = L; break; } }
      }
      if (got) best = got; else if (!first) { if (best) break; } else if (!best) best = first;
      if (k > 60) break;
    }
    return best || B.wrap(t, measure, W);
  }
  function lines(text, measure, W, maxN) {
    var L = split(text, measure, W, maxN);
    if (L.length < 2) return L;
    return L.map(function (l, i) { return i === L.length - 1 ? l : B.fill(l, measure, W, { maxPerWord: 14 }); });
  }
  function variants(L, measure, W, all) {
    return L.map(function (l, i) {
      var base = l.split(TATWEEL).join('');
      if (i === L.length - 1 && !all) return [base];
      var out = [], seen = {};
      for (var f = 0.85; f <= 2.5; f += 0.005) { var v = B.fill(base, measure, W * f, { maxPerWord: 30 }); if (!seen[v]) { seen[v] = 1; out.push(v); } if (measure(v) > W * 1.12) break; }
      return out;
    });
  }
  function plan(kind, card, mf) {
    var photo = /_img$/.test(kind), src = /^src_/.test(kind) && card.src, key, warn = [];
    var body = kind === 'bayan' ? (card.items || [])[0] || '' : card.body || '';
    if (!src && card.src && kind !== 'bayan') body = B.clean(card.src).replace(/[:：]\s*$/, '') + ': ' + body;
    var jiha = null;
    if (src) {
      var sp1 = SPEC[photo ? 'photoSrc1' : 'src1'].jiha, jm = mf(sp1.font, sp1.size), jt = B.clean(card.src);
      if (!/[:：]$/.test(jt)) jt += ':';
      var bw1 = SPEC[photo ? 'photoSrc1' : 'src1'].body; if (jm(jt) <= (bw1.x1 - bw1.x0) * 1.0) { key = photo ? 'photoSrc1' : 'src1'; jiha = { lines: [jt], size: sp1.size }; }
      else {
        key = photo ? 'photoSrc2' : 'src2';
        var sp2 = SPEC[key].jiha, js = sp2.size, jl;
        for (; js >= 40; js -= 2) { jl = B.wrap(jt, mf(sp2.font, js), (sp2.x1 - sp2.x0) * SAFE); if (jl.length <= 2) break; }
        if (jl.length === 2) { var jw2 = mf(sp2.font, js), bal = split(jt, jw2, (sp2.x1 - sp2.x0) * SAFE, 2); if (bal.length === 2) jl = bal; }
        if (js < sp2.size) warn.push('الجهة طويلة: صغّرتها لـ ' + js);
        jiha = { lines: jl, size: js, widths: jl.map(mf(sp2.font, js)) };
      }
    } else key = photo ? 'photo' : 'full';
    var S = SPEC[key], b = S.body, size = b.size, out;
    for (; size >= 40; size -= 2) {
      var m = mf(b.font, size), lead = Math.round(size * b.lead / b.size);
      out = { lines: lines(body, m, (b.x1 - b.x0) * SAFE, Math.floor((b.bot - b.top - size * 0.75) / lead) + 1), size: size, lead: lead };
      out.bottom = b.top + (out.lines.length - 1) * lead + Math.round(size * 0.75);
      if (out.bottom <= LIMIT) break;
    }
    out.variants = variants(out.lines, mf(b.font, out.size), (b.x1 - b.x0) * SAFE);
    if (jiha) jiha.variants = variants(jiha.lines, mf(S.jiha.font, jiha.size), (b.x1 - b.x0) * SAFE, true);
    if (size < b.size) warn.push('الخبر طويل: الخط ' + out.size + ' بدل ' + b.size + ' عشان ميغطيش اللوجو');
    if (out.bottom > LIMIT) warn.push('الخبر طويل حتى بخط 40: هيقرب من اللوجو، راجعه');
    var a = words(body).join(' '), z = words(out.lines.join(' ').split(TATWEEL).join('')).join(' ');
    if (a !== z) throw new Error('نص الثامب اتغير: ' + a);
    return { key: key, group: S.group, sub: S.sub || '', off: S.off || '', photo: photo, jiha: jiha, body: out, spec: S, warn: warn };
  }
  var TOP = 900, FILL = 1000, HEADLINE = 220, CARD = 869, SAFE_X = 54, SAFE_T = 96;
  function place(iw, ih, adj) {
    adj = adj || {};
    var land = iw / ih >= 0.8, RH = land ? TOP : 1920, NH = 1920, NF = land ? FILL : 1920, z = Math.max(0.4, Math.min(4, +adj.z || 1)), s = Math.max(1080 / iw, (land ? 1050 : 1920) / ih) * z;
    var w = iw * s, h = ih * s, y0 = h >= NF ? (land ? Math.min(0, Math.max(NF - h, -14)) : Math.max(Math.min((RH - h) / 2, 0), NF - h)) : Math.max(0, (RH - h) / 2), x = (1080 - w) / 2 + (+adj.dx || 0), y = y0 + (+adj.dy || 0);
    x = Math.max(-w + 1080 * 0.5, Math.min(1080 * 0.5, x)); y = Math.max(-h + RH * 0.5, Math.min(RH * 0.5, y));
    var r2 = function (v) { return Math.round(v * 100) / 100; };
    var gaps = { l: Math.max(0, x), t: Math.max(0, y), r: Math.max(0, 1080 - (x + w)), b: Math.max(0, NH - (y + h)) };
    var fill = gaps.l > 0.5 || gaps.t > 0.5 || gaps.r > 0.5 || gaps.b > 0.5;
    return { w: r2(w), h: r2(h), x: r2(x), y: r2(y), s: s, RH: RH, NH: NH, z: z, dx: x - (1080 - w) / 2, dy: y - y0, gaps: fill ? { l: Math.ceil(gaps.l), t: Math.ceil(gaps.t), r: Math.ceil(gaps.r), b: Math.ceil(gaps.b) } : null };
  }
  function extendPad(iw, ih) {
    var s = Math.max(1080 / iw, 1050 / ih), w = iw * s, side = w < 1080 + 88 ? Math.ceil((1080 + 88 - w) / 2 / s) + 4 : 0;
    return { s: s, top: -14, l: side, r: side, b: Math.max(0, Math.ceil((1920 - (-14 + ih * s)) / s) + 4) };
  }
  function placeExt(meta, adj) {
    var p = place(meta.ow, meta.oh, adj), k = p.s, o = { w: p.w + (meta.l + meta.r) * k, h: p.h + meta.b * k, x: p.x - meta.l * k, y: p.y, s: k, RH: p.RH, NH: 1920, z: p.z, dx: p.dx, dy: p.dy };
    var g = { l: Math.max(0, o.x), t: Math.max(0, o.y), r: Math.max(0, 1080 - (o.x + o.w)), b: Math.max(0, 1920 - (o.y + o.h)) };
    o.gaps = g.l > 0.5 || g.t > 0.5 || g.r > 0.5 || g.b > 0.5 ? { l: Math.ceil(g.l), t: Math.ceil(g.t), r: Math.ceil(g.r), b: Math.ceil(g.b) } : null;
    return o;
  }
  function drivePlan(fs, path, a) {
    var P = root.AJTPlan || (typeof require === 'function' ? require('./aj-thumb-plan.js') : null);
    var ls = function (p) { try { return fs.readdirSync(p); } catch (e) { return []; } }, dirs = function (p) { return ls(p).filter(function (x) { try { return fs.statSync(path.join(p, x)).isDirectory(); } catch (e) { return false; } }); };
    var key = function (x) { return String(x).normalize ? String(x).normalize('NFC').toLowerCase() : String(x).toLowerCase(); };
    if (!fs.existsSync(a.root)) throw new Error(a.root ? 'مش لاقي فولدر التصدير: ' + a.root : 'اختار فولدر التصدير من الإعدادات');
    var news = String(a.news || '').replace(/\s+/g, ' ').trim(), f = P.folderName(news);
    if (!f) throw new Error('مفيش نص خبر للعاجل');
    var m = path.join(a.root, P.monthDir(dirs(a.root), a.date)), day = path.join(m, P.dayDir(dirs(m), a.date));
    var dir = path.join(day, dirs(day).filter(function (x) { return key(x) === key(f); })[0] || f), in0 = ls(dir).map(key);
    var files = { jpg: 'THUMB Break.jpg', mp4: P.videoName('عاجل - ' + news) + '.mp4' };
    return { dir: dir, files: files, old: [files.jpg, files.mp4].filter(function (n) { return in0.indexOf(key(n)) >= 0; }), folder: path.basename(dir) };
  }
  var api = { drivePlan: drivePlan, extendPad: extendPad, placeExt: placeExt, place: place, TOP: TOP, FILL: FILL, SAFE_X: SAFE_X, SAFE_T: SAFE_T, HEADLINE: HEADLINE, CARD: CARD, split: split, SPEC: SPEC, GROUPS: GROUPS, plan: plan, lines: lines, LIMIT: LIMIT };
  if (typeof window === 'undefined') { module.exports = api; return; }
  root.AJBrkThumbCore = api;
  var req = root.cep_node && root.cep_node.require, H = root.AJHost, PL = root.AJPlat;
  if (!req || !H || !PL) return;
  var fs = req('fs'), path = req('path');
  var KEY = 'dzrt.brkthumb', C = {};
  try { C = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) {}
  C.psd = C.psd || '';
  function save() { try { localStorage.setItem(KEY, JSON.stringify(C)); } catch (e) {} }
  function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function rm(f) { try { fs.unlinkSync(f); } catch (e) {} }
  var ext = PL.fromURL(root.__adobe_cep__.getSystemPath('extension')), loaded = null;
  function call(fn, arg) {
    loaded = loaded || new Promise(function (res) { root.__adobe_cep__.evalScript('$.evalFile(' + JSON.stringify(ext + '/jsx/aj-thumb.jsx') + ');$.evalFile(' + JSON.stringify(ext + '/jsx/brk-thumb.jsx') + ')', function () { res(); }); });
    return loaded.then(function () { return H.call(fn, arg); }).then(function (r) { if (!r.ok) throw new Error(r.error); return r; });
  }
  var ctx = document.createElement('canvas').getContext('2d');
  function weight(f) { return /Black/i.test(f) ? 900 : /SemiBold/i.test(f) ? 600 : /Bold/i.test(f) ? 700 : /Medium/i.test(f) ? 500 : 400; }
  function mf(font, px) { var c = {}; return function (s) { if (!(s in c)) { ctx.font = weight(font) + ' ' + px + 'px "Al Jazeera New"'; c[s] = ctx.measureText(s).width; } return c[s]; }; }
  function day() { var d = new Date(), p = function (x) { return ('0' + x).slice(-2); }; return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()); }
  function photoFor(id, png, log) {
    log = log || function () {};
    return call('ajBrkSrc', { id: id, at: 1 }).then(function (sr) {
      var ext2 = path.extname(sr.path).toLowerCase();
      if (/^[.](jpe?g|png|tiff?|psd)$/.test(ext2)) { log('🖼️ الثامب: الصورة الأصلية من V1 كاملة فوق الكارت'); return { file: sr.path, keep: true }; }
      return bestFrame(sr).then(function (bt) {
        return new Promise(function (res) {
          req('child_process').execFile(PL.ffmpeg(), ['-hide_banner', '-v', 'error', '-y', '-ss', String(bt.t), '-i', sr.path, '-frames:v', '1', png], function (e) { res(e ? null : bt); });
        });
      }).then(function (how) {
        if (how && fs.existsSync(png)) { log('🖼️ الثامب: أوضح فريم من فيديو V1 (ثانية ' + (how.t - (sr.inp || 0)).toFixed(1) + ' من الكليب' + (how.n ? '، من ' + how.n + ' فريم' : '') + ')'); return { file: png, keep: false }; }
        return null;
      });
    }, function () { return null; }).then(function (r) {
      if (r) return r;
      log('🖼️ الثامب: صورة من V1 زي ما هي في السيكونس');
      return call('ajBrkPhoto', { id: id, out: png, at: 1 }).then(function () { var t0 = Date.now(); return (function poll() { if (fs.existsSync(png) && fs.statSync(png).size > 0) return wait(400); if (Date.now() - t0 > 15000) return; return wait(300).then(poll); })(); })
        .then(function () { return { file: png, keep: false }; });
    });
  }
  function sharp(g, n) {
    var sum = 0, sq = 0, k = 0, br = 0, x, y, i, v;
    for (i = 0; i < g.length; i++) br += g[i];
    for (y = 1; y < n - 1; y++) for (x = 1; x < n - 1; x++) { i = y * n + x; v = 4 * g[i] - g[i - 1] - g[i + 1] - g[i - n] - g[i + n]; sum += v; sq += v * v; k++; }
    var m = sum / k; return { lap: sq / k - m * m, br: br / g.length };
  }
  function grab(file, t) {
    return new Promise(function (res) {
      req('child_process').execFile(PL.ffmpeg(), ['-hide_banner', '-v', 'error', '-ss', String(t), '-i', file, '-frames:v', '1', '-vf', 'scale=256:256,format=gray', '-f', 'rawvideo', '-'], { encoding: 'buffer', maxBuffer: 1 << 20 }, function (e, out) { res(e || !out || out.length < 65536 ? null : out); });
    });
  }
  function pickBest(F) {
    var best = null, i;
    for (i = 0; i < F.length; i++) {
      var f = F[i], dk = f.br < 40 ? 0.2 : f.br < 70 ? 0.6 : f.br > 235 ? 0.4 : 1, diff = 0;
      [F[i - 1], F[i + 1]].forEach(function (o) { if (!o) return; var d = 0; for (var j = 0; j < f.g.length; j += 7) d += Math.abs(f.g[j] - o.g[j]); diff = Math.max(diff, d / (f.g.length / 7)); });
      f.score = f.lap * dk * (diff > 60 ? 0.3 : 1);
      if (!best || f.score > best.score) best = f;
    }
    return best;
  }
  function bestFrame(sr) {
    var a = (sr.inp || 0) + 0.3, b = (sr.inp || 0) + Math.min(Math.max((sr.dur || 2) - 0.3, 0.6), 10), N = 10, T = [], i;
    for (i = 0; i < N; i++) T.push(a + (b - a) * i / (N - 1));
    var F = [];
    return T.reduce(function (p, t) { return p.then(function () { return grab(sr.path, t).then(function (g) { if (g) { var s = sharp(g, 256); F.push({ t: t, lap: s.lap, br: s.br, g: g }); } }); }); }, Promise.resolve())
      .then(function () { var bt = F.length ? pickBest(F) : null; return bt ? { t: bt.t, n: F.length } : { t: sr.t, n: 0 }; });
  }
  function dims(file) { return new Promise(function (res, rej) { var im = new Image(); im.onload = function () { res({ w: im.naturalWidth, h: im.naturalHeight }); }; im.onerror = function () { rej(new Error('مش قادر أقرا صورة الثامب')); }; im.src = 'file://' + encodeURI(file).replace(/#/g, '%23') + '?t=' + Date.now(); }); }
  C.frames = C.frames || {};
  function make(o) {
    var log = o.log || function () {}, P, dir, png, jpg, done, work, keepPng = false;
    try { P = plan(o.kind, o.card, mf); } catch (e) { return Promise.reject(e); }
    P.warn.forEach(function (w) { log('⚠️ الثامب: ' + w); });
    if (!fs.existsSync(C.psd)) return Promise.reject(new Error('قالب ثامب العاجل مش متحدد، اختاره من الإعدادات'));
    return H.call('ajProjectDir').then(function (r) {
      dir = path.join(r.path ? path.dirname(r.path) : path.join(PL.home, 'Downloads'), 'Breaking_Thumbs', day()); fs.mkdirSync(dir, { recursive: true });
      var nm = String(o.name || 'عاجل').replace(/[\/:*?"<>|\\]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 50), v = 1;
      while (fs.existsSync(path.join(dir, 'AJ Thumb — ' + nm + ' v' + v + '.jpg'))) v++;
      jpg = path.join(dir, 'AJ Thumb — ' + nm + ' v' + v + '.jpg'); png = path.join(dir, 'dzrt-photo-' + Date.now() + '.png');
      if (!P.photo) return null;
      return photoFor(o.id, png, log).then(function (ph) { png = ph.file; keepPng = ph.keep; });
    }).then(function () {
      if (P.photo && !fs.existsSync(png)) throw new Error('صورة الثامب متطلعتش من السيكونس');
      done = path.join(dir, 'dzrt-ps-' + Date.now() + '.txt'); work = path.join(dir, 'dzrt-work-' + Date.now() + '.psd');
      fs.copyFileSync(C.psd, work);
      var meta = null; try { meta = P.photo ? JSON.parse(fs.readFileSync(png + '.json', 'utf8')) : null; } catch (e) {}
      if (meta) log('🖼️ الصورة المتمدة لتحت من العاجل نفسه (من غير Generative Fill تاني)');
      return (P.photo ? (meta ? Promise.resolve(placeExt(meta, C.frames[o.id])) : dims(png).then(function (dm) { return place(dm.w, dm.h, C.frames[o.id]); })) : Promise.resolve(null));
    }).then(function (pl) {
      if (pl && C.frames[o.id]) log('🖼️ الصورة بالظبط بتاعك: زووم ' + Math.round(pl.z * 100) + '%');
      var a = { place: pl, psd: work, photo: P.photo ? png : '', plan: { group: P.group, sub: P.sub, off: P.off, groups: GROUPS, jiha: P.jiha, body: P.body, spec: P.spec }, jpg: jpg, max: 5 * 1024 * 1024, done: done };
      log('🎨 الفوتوشوب بيعمل ثامب العاجل (' + P.group.trim() + (P.sub ? ' · ' + P.sub : '') + ')' + (pl && pl.gaps ? ' وبيكمل الصورة لتحت بالـ Generative Fill (ممكن ياخد دقيقة)' : '') + '...');
      function ps(arg) {
        rm(done);
        return call('ajBrkThumbPS', arg).then(function () {
          var t0 = Date.now();
          return (function poll() { if (fs.existsSync(done)) return; if (Date.now() - t0 > 240000) throw new Error('الفوتوشوب مردش في 4 دقايق، شوف لو فاتح رسالة'); return wait(400).then(poll); })();
        }).then(function () { return JSON.parse(fs.readFileSync(done, 'utf8').replace(/^\uFEFF/, '')); });
      }
      return ps(a).then(function (r) {
        if (r.ok || String(r.error).indexOf('NOFILL') !== 0 || !root.AJHeadFit) { if (r.ok && pl && pl.gaps) log('🖼️ الفراغ اتكمل بالـ Generative Fill'); return r; }
        log('⚠️ الـ Generative Fill مشتغلش (' + String(r.error).slice(7) + ')، بكمل بـ LaMa');
        var g = pl.gaps, sc = pl.s, pad = { l: Math.ceil(g.l / sc) + 4, t: Math.ceil(g.t / sc) + 4, r: Math.ceil(g.r / sc) + 4, b: Math.ceil(g.b / sc) + 4 }, ext = path.join(dir, 'dzrt-lama-' + Date.now() + '.png');
        return new Promise(function (res, rej) { root.AJHeadFit.extend(a.photo, ext, pad, log, function (e, how) { if (e) rej(e); else res(how); }); }).then(function (how) {
          log('🖼️ الفراغ اتكمل بـ ' + how + '، راجعه');
          fs.copyFileSync(C.psd, work);
          a.photo = ext; a.place = { w: pl.w + (pad.l + pad.r) * sc, h: pl.h + (pad.t + pad.b) * sc, x: pl.x - pad.l * sc, y: pl.y - pad.t * sc, NH: pl.NH, gaps: null };
          return ps(a).then(function (r2) { rm(ext); return r2; });
        });
      });
    }).then(function (r) {
      rm(done); rm(work); if (!keepPng) rm(png);
      if (!r.ok) throw new Error('الفوتوشوب: ' + r.error);
      if (r.wrap) log('⚠️ الفوتوشوب لف ' + r.wrap + ' سطر زيادة في الثامب: راجع السطور');
      log('✅ الثامب: ' + path.basename(jpg) + ' (' + (r.size / 1048576).toFixed(1) + 'MB، جودة ' + r.q + ')');
      return call('ajtPut', { id: o.id, name: o.name, file: jpg });
    }).then(function (p) {
      log('✅ الثامب في أول فريم على V' + p.track + (p.log ? ' · ' + p.log : ''));
      return { file: jpg, track: p.track };
    }, function (e) { rm(done); rm(work); if (!keepPng) rm(png); throw e; });
  }
  function extendStill(file, dir, log) {
    log = log || function () {};
    return dims(file).then(function (dm) {
      if (dm.w / dm.h < 0.8) return null;
      var pad = extendPad(dm.w, dm.h); if (!pad.b && !pad.l) return null;
      var st0 = fs.statSync(file), key = require2('crypto').createHash('md5').update(file + '|' + st0.size + '|' + st0.mtimeMs).digest('hex').slice(0, 10);
      fs.mkdirSync(dir, { recursive: true });
      var out = path.join(dir, path.basename(file).replace(/[.][^.]+$/, '') + '-ext-' + key + '.png'), meta = { ow: dm.w, oh: dm.h, l: pad.l, r: pad.r, b: pad.b, s: pad.s, top: pad.top, src: file };
      if (fs.existsSync(out) && fs.existsSync(out + '.json')) { log('🖼️ الصورة متمدة لتحت قبل كده (كاش)'); return { file: out, meta: JSON.parse(fs.readFileSync(out + '.json', 'utf8')) }; }
      var done = path.join(dir, 'dzrt-ext-' + Date.now() + '.txt');
      log('🎨 الفوتوشوب بيكمل الصورة لتحت بالـ Generative Fill عشان الأحمر جرادينت (ممكن ياخد دقيقة)...');
      function fin() { fs.writeFileSync(out + '.json', JSON.stringify(meta)); return { file: out, meta: meta }; }
      return call('ajBrkExtendPS', { src: file, out: out, pad: pad, done: done }).then(function () {
        var t0 = Date.now();
        return (function poll() { if (fs.existsSync(done)) return; if (Date.now() - t0 > 240000) throw new Error('الفوتوشوب مردش في 4 دقايق'); return wait(400).then(poll); })();
      }).then(function () {
        var r = JSON.parse(fs.readFileSync(done, 'utf8')); rm(done);
        if (r.ok) { log('✅ الصورة اتكملت لتحت: ' + r.w + '×' + r.h); return fin(); }
        if (String(r.error).indexOf('NOFILL') !== 0 || !root.AJHeadFit) throw new Error(r.error);
        log('⚠️ الـ Generative Fill مشتغلش (' + String(r.error).slice(7) + ')، بكمل بـ LaMa');
        return new Promise(function (res, rej) { root.AJHeadFit.extend(file, out, { t: 0, r: pad.r, b: pad.b, l: pad.l }, log, function (e, how) { if (e) rej(e); else res(how); }); })
          .then(function (how) { log('🖼️ الصورة اتكملت لتحت بـ ' + how + '، راجعها'); return fin(); });
      });
    });
  }
  function require2(m) { return req(m); }
  root.DZBrkThumb = { extendStill: extendStill, make: make, call: call, cfg: C, save: save, photoFor: photoFor, dims: dims, place: place };
})(typeof window !== 'undefined' ? window : this);
