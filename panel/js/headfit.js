/* DZRT - AJA 1.0.3 */
(function (root) {
  'use strict';
  var isNode = typeof window === 'undefined' && typeof module !== 'undefined' && module.exports;
  var req = isNode ? require : ((root.cep_node && root.cep_node.require) || null);
  function plan(det, S, o) {
    o = o || {};
    var M = o.margin === undefined ? 10 : o.margin;
    var L = (o.line || 220) + M, B = (o.bottom || 800) - M;
    var COV = (o.card || 818) + 12;
    var maxZoom = o.maxZoom || 1.6, video = det.kind === 'video';
    var w = det.w, h = det.h, W = S.w, H = S.h;
    var s0 = Math.max(W / w, H / h);
    var base = { status: 'none', scale: s0 * 100, px: W / 2, py: H / 2, pads: null, s0: s0 };
    var faces = (det.faces || []).filter(function (f) { return f.h > 0; }).sort(function (a, b) { return b.h - a.h; });
    if (!faces.length) { base.msg = 'مفيش وش واضح، الصورة Fill زي ما هي'; return base; }
    var dTop = (H - s0 * h) / 2, seen = faces.filter(function (f) { return dTop + s0 * (f.y + f.h * 0.5) < (o.card || 818); });
    if (seen.length) faces = seen;
    var F = faces[0], main = faces.filter(function (f) {
      return f.h >= 0.75 * F.h && Math.abs((f.y + f.h / 2) - (F.y + F.h / 2)) < 0.6 * F.h;
    }).slice(0, 3);
    var hs = Math.min.apply(null, main.map(function (f) { return f.y - 0.5 * f.h; }));
    var cs = Math.max.apply(null, main.map(function (f) { return f.y + f.h; }));
    var x0 = Math.min.apply(null, main.map(function (f) { return f.x; }));
    var x1 = Math.max.apply(null, main.map(function (f) { return f.x + f.w; }));
    var cx = (x0 + x1) / 2, span = cs - hs;
    function horiz(s) {
      var iw = s * w, left = W / 2 - s * cx;
      return iw >= W ? Math.min(0, Math.max(W - iw, left)) : Math.max(0, Math.min(W - iw, left));
    }
    function noGap(s) {
      var lo = Math.max(L - s * hs, COV - s * h), hi = Math.min(B - s * cs, 0);
      if (lo > hi + 0.5) return null;
      return Math.max(lo, Math.min(hi, (H - s * h) / 2));
    }
    function result(status, s, top, left, pads, msg) {
      pads = pads || { t: 0, r: 0, b: 0, l: 0 };
      var ew = w + pads.l + pads.r, eh = h + pads.t + pads.b;
      return {
        status: status, scale: s * 100, s0: s0, faces: main.length, pads: (pads.t || pads.r || pads.b || pads.l) ? pads : null,
        px: left - s * pads.l + s * ew / 2, py: top - s * pads.t + s * eh / 2,
        headTop: top + s * hs, chin: top + s * cs, msg: msg
      };
    }
    function where(r) { return ' · الراس ' + Math.round(r.headTop) + ' والدقن ' + Math.round(r.chin); }
    var defTop = (H - s0 * h) / 2, t0 = noGap(s0);
    if (t0 !== null) {
      var moved = Math.round(t0 - defTop), r0 = result(moved ? 'shift' : 'ok', s0, t0, horiz(s0));
      r0.msg = (moved ? (moved > 0 ? 'نزّلت الصورة ' + moved + 'px' : 'طلّعت الصورة ' + (-moved) + 'px') : 'الوش مظبوط بين الخطين أصلًا') + where(r0);
      return r0;
    }
    if (video) {
      for (var z = 1.02; z <= maxZoom + 1e-6; z += 0.02) {
        var sz = s0 * z, tz = noGap(sz);
        if (tz !== null) { var rz = result('zoom', sz, tz, horiz(sz)); rz.msg = 'زووم ' + Math.round(z * 100) + '%' + where(rz); return rz; }
      }
      var best = null;
      [s0, s0 * maxZoom].forEach(function (sv) {
        var lo = COV - sv * h, hi = 0, want = Math.max(L - sv * hs, Math.min(B - sv * cs, (H - sv * h) / 2));
        var tv = Math.max(lo, Math.min(hi, want)), rv = result('clamp', sv, tv, horiz(sv));
        var bad = Math.max(0, L - rv.headTop) + Math.max(0, rv.chin - B);
        if (!best || bad < best.bad - 1) { best = rv; best.bad = bad; }
      });
      best.msg = 'الفيديو مش هيظبط بالكامل، أقرب حاجة' + where(best);
      return best;
    }
    var s = Math.min(s0, (B - L) / Math.max(1, span));
    var top = Math.max(L - s * hs, Math.min(B - s * cs, (H - s * h) / 2));
    var left = horiz(s), iw = s * w;
    var pads = {
      t: top > 0 ? Math.ceil(top / s) + 16 : 0,
      b: top + s * h < COV ? Math.ceil((COV - top - s * h) / s) + 16 : 0,
      l: left > 0 ? Math.ceil(left / s) + 16 : 0,
      r: left + iw < W ? Math.ceil((W - left - iw) / s) + 16 : 0
    };
    var r = result('extend', s, top, left, pads);
    var parts = [];
    if (s < s0 - 1e-6) parts.push('صغّرت الصورة ' + Math.round(s / s0 * 100) + '%');
    parts.push((top - defTop) >= 0 ? 'نزّلتها ' + Math.round(top - defTop) + 'px' : 'طلّعتها ' + Math.round(defTop - top) + 'px');
    var side = { t: 'فوق', b: 'تحت', l: 'شمال', r: 'يمين' }, ex = [];
    for (var k in side) if (pads[k]) ex.push(side[k] + ' ' + pads[k]);
    if (ex.length) parts.push('ومدّيتها (' + ex.join('، ') + ')');
    r.msg = parts.join(' ') + where(r);
    return r;
  }
  var api = { plan: plan, available: false };
  if (req) {
    var PL = root.AJPlat || require('./platform.js').plat, cp = req('child_process'), fs = req('fs'), path = PL.path;
    var APPDIR = PL.appDir;
    var BIN = path.join(APPDIR, 'bin', 'ajface');
    var PY = PL.venvPy('venv');
    var MODEL = path.join(APPDIR, 'lama_fp32.onnx');
    var EXTDIR = isNode ? path.join(__dirname, '..') : path.dirname(PL.fromURL(root.location.pathname));
    var SRC = path.join(EXTDIR, 'tools', 'ajface.swift');
    var LAMA = path.join(EXTDIR, 'tools', 'lama_extend.py');
    var VIDEO = /\.(mp4|mov|m4v|mkv|webm|avi|mts|mxf)$/i;
    function ensure(log, cb) {
      if (PL.win) return cb(new Error('ظبط مستوى الراس لوحده شغال على الماك بس. الصورة هتتحط مالية الكادر، وظبطها بإيدك'));
      cb(fs.existsSync(BIN) ? null : new Error('أداة كشف الوش مش متسطبة، شغّل سطر التثبيت تاني'));
    }
    function json(bin, args, timeout, cb) {
      cp.execFile(bin, args, { timeout: timeout || 30000, maxBuffer: 8 << 20 }, function (err, so, se) {
        if (err) return cb(new Error(String(se || err.message).trim().split('\n').pop()));
        try { cb(null, JSON.parse(String(so).trim().split('\n').pop())); } catch (e) { cb(new Error('رد غريب')); }
      });
    }
    function detect(file, cb) { json(BIN, ['detect', file], 30000, cb); }
    function lamaReady() { return fs.existsSync(PY) && fs.existsSync(MODEL) && fs.existsSync(LAMA); }
    function extend(inp, out, p, log, cb, noLama) {
      var a = [p.t, p.r, p.b, p.l].map(String), t0 = Date.now();
      var mirror = function (why) {
        if (why) log('⚠️ LaMa: ' + why + '، هملا بالتمطيط والبلر');
        json(BIN, ['pad', inp, out].concat(a), 60000, function (e) { cb(e, e ? null : 'بلر'); });
      };
      if (noLama) return mirror('');
      if (!lamaReady()) return mirror('مش متسطب');
      json(PY, [LAMA, inp, out].concat(a), 90000, function (e, r) {
        if (e || !r || !r.ok) return mirror(e ? e.message : 'فشل');
        cb(null, 'LaMa ' + ((Date.now() - t0) / 1000).toFixed(1) + 's');
      });
    }
    function fit(file, S, o, log, cb) {
      var t0 = Date.now();
      ensure(log, function (e) {
        if (e) { log('⚠️ ' + e.message); return cb(null, { file: file, fit: null }); }
        detect(file, function (e2, det) {
          if (e2) { log('⚠️ كشف الوش فشل: ' + e2.message); return cb(null, { file: file, fit: null }); }
          if (VIDEO.test(file)) det.kind = 'video';
          var p = plan(det, S, o);
          if (p.status === 'none') { log('👤 ' + p.msg); return cb(null, { file: file, fit: null, plan: p }); }
          var done = function (f2, how) {
            log('👤 ' + p.msg + (how ? ' · ' + how : '') + ' · ' + ((Date.now() - t0) / 1000).toFixed(1) + 's');
            var pd = p.pads || { t: 0, r: 0, b: 0, l: 0 };
            cb(null, { file: f2, fit: { scale: p.scale, px: p.px, py: p.py, w: S.w, h: S.h, sw: det.w + pd.l + pd.r, sh: det.h + pd.t + pd.b }, plan: p });
          };
          if (!p.pads) return done(file);
          var out = file.replace(/\.[^.\/]+$/, '') + '_head' + (o.line || 220) + '.png';
          extend(file, out, p.pads, log, function (e3, how) {
            if (e3) { log('⚠️ مد الصورة فشل (' + e3.message + ')، هحطها Fill عادي'); return cb(null, { file: file, fit: null, plan: p }); }
            done(out, how);
          }, o.noLama);
        });
      });
    }
    api = { plan: plan, available: true, ensure: ensure, detect: detect, extend: extend, fit: fit, BIN: BIN, lamaReady: lamaReady };
  }
  if (isNode) module.exports = api; else root.AJHeadFit = api;
})(typeof window !== 'undefined' ? window : this);
