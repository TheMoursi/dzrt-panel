/* DZRT - AJA 1.0.4 */
(function (root) {
  var STEP = 0.05, WIN = 0.6;
  function snap(db, t0, t, kind) {
    if (!db || !db.length) return t;
    var at = function (x) { var i = Math.round((x - t0) / STEP); return i >= 0 && i < db.length ? db[i] : null; };
    var floor = Math.min.apply(null, db), cur = avg(at, t);
    if (cur === null || cur <= floor + 8) return t;
    var best = t, bestV = cur, d;
    for (d = STEP; d <= WIN + 1e-9; d += STEP) {
      var tries = kind === 'out' ? [t + d, t - d] : [t - d, t + d];
      for (var k = 0; k < 2; k++) { var v = avg(at, tries[k]); if (v !== null && v < bestV - 1e-9 && v <= floor + 8) { best = tries[k]; bestV = v; } }
      if (best !== t) break;
    }
    return Math.round(best * 100) / 100;
  }
  function avg(at, x) { var a = at(x - STEP), b = at(x), c = at(x + STEP); if (b === null) return null; var s = [a, b, c].filter(function (v) { return v !== null; }); return s.reduce(function (p, v) { return p + v; }, 0) / s.length; }
  function levels(pcm, sr) {
    var w = Math.round(sr * STEP), out = [];
    for (var i = 0; i + w <= pcm.length; i += w) { var s = 0; for (var j = i; j < i + w; j++) s += pcm[j] * pcm[j]; out.push(20 * Math.log(Math.max(Math.sqrt(s / w), 1) / 32768) / Math.LN10); }
    return out;
  }
  function capStarts(db, t0, step, starts, opt) {
    opt = opt || {};
    var lv = db.slice().sort(function (a, b) { return a - b; }), q = function (p) { return lv[Math.floor(p * (lv.length - 1))]; };
    var thr = opt.thr != null ? opt.thr : q(0.2) + (q(0.9) - q(0.2)) * (opt.k != null ? opt.k : 0.4);
    var at = function (t) { var i = Math.round((t - t0) / step); return i >= 0 && i < db.length ? db[i] : null; };
    var loud = function (t) { var a = at(t), b = at(t + step); return a !== null && a >= thr && (b === null || b >= thr); };
    var quiet = function (t) { var v = at(t); return v !== null && v < thr; };
    var LOOK = opt.look || 1.2, BACK = opt.back || 0.4;
    return starts.map(function (t, i) {
      var lim = Math.min(t + LOOK, i + 1 < starts.length ? starts[i + 1] - 0.3 : t + LOOK), u;
      if (!loud(t)) { var lim2 = Math.min(t + (opt.quietLook || 3), i + 1 < starts.length ? starts[i + 1] - 0.3 : t + (opt.quietLook || 3)); for (u = t; u <= lim2; u += step) if (loud(u)) return +u.toFixed(3); return t; }
      var NEAR = opt.near || 0.35, gap = false, b;
      for (u = t; u <= Math.min(t + NEAR, lim); u += step) { if (quiet(u)) gap = true; else if (gap && loud(u)) return +u.toFixed(3); }
      b = t; while (b > t - BACK - step && !quiet(b - step)) b -= step;
      if (b > t - BACK) return t;
      gap = false; for (u = t; u <= lim; u += step) { if (quiet(u) && quiet(u + step)) gap = true; else if (gap && loud(u)) return +u.toFixed(3); }
      return t;
    });
  }
  function levelsAt(pcm, sr, step) {
    var w = Math.round(sr * step), out = [];
    for (var i = 0; i + w <= pcm.length; i += w) { var s = 0; for (var j = i; j < i + w; j++) s += pcm[j] * pcm[j]; out.push(20 * Math.log(Math.max(Math.sqrt(s / w), 1) / 32768) / Math.LN10); }
    return out;
  }
  function tight(db, t0, step, t, kind, opt) {
    opt = opt || {};
    var lv = db.slice().sort(function (a, b) { return a - b; }), q = function (p) { return lv[Math.floor(p * (lv.length - 1))]; };
    var thr = q(0.2) + (q(0.9) - q(0.2)) * (opt.k != null ? opt.k : 0.4);
    var at = function (x) { var i = Math.round((x - t0) / step); return i >= 0 && i < db.length ? db[i] : null; };
    var loud = function (x) { var a = at(x), b = at(x + step); return a !== null && a >= thr && b !== null && b >= thr; };
    var quiet = function (x) { var v = at(x); return v !== null && v < thr; };
    var PRE = opt.pre != null ? opt.pre : 0.07, POST = opt.post != null ? opt.post : 0.13, u;
    if (kind === 'in') {
      if (!quiet(t)) return t;
      for (u = t; u <= t + (opt.look || 1.2); u += step) if (loud(u)) return Math.max(t, +(u - PRE).toFixed(2));
      return t;
    }
    var last = null, qrun = 0;
    for (u = t; u <= t + 0.6; u += step) { if (loud(u)) { last = u; qrun = 0; } else if (quiet(u)) { qrun += step; if (last !== null && qrun >= 0.25) break; } }
    if (last !== null && qrun >= 0.25) return +(last + step + POST).toFixed(2);
    if (last === null) { for (u = t; u >= t - 0.8; u -= step) if (loud(u)) return Math.min(t, +(u + step + POST).toFixed(2)); }
    return t;
  }
  var api = { tight: tight, snap: snap, levels: levels, levelsAt: levelsAt, capStarts: capStarts, STEP: STEP, WIN: WIN };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.AJSnap = api;
})(typeof window !== 'undefined' ? window : this);
