/* DZRT - AJA 1.0.2 */
(function (root) {
  'use strict';
  var W = { face: 2, people: 1.2, fire: 4, obj: 1.3, att: 1, motion: 1.5 }, ZOOMS = [1, 1.15, 1.3, 1.5];
  function inside(b, r) { var cx = b.x + b.w / 2, cy = b.y + b.h / 2; return cx > r.x && cx < r.x + r.w && cy > r.y && cy < r.y + r.h; }
  function posters(d) { var A = d.w * d.h; return (d.rects || []).filter(function (r) { return r.w * r.h > 0.04 * A; }); }
  function evidence(d, motion) {
    var ev = [], P = posters(d), H = d.h;
    (d.faces || []).forEach(function (f) { if (!P.some(function (r) { return inside(f, r); })) ev.push({ x: f.x, y: f.y - 0.3 * f.h, w: f.w, h: f.h * 1.6, m: W.face * (1 + 6 * f.h / H), k: 'face' }); });
    var ppl = (d.people || []).slice(0, 6); ppl.forEach(function (p) { ev.push({ x: p.x, y: p.y, w: p.w, h: Math.min(p.h, p.w * 2.2), m: W.people, k: 'people' }); });
    (d.fire || []).forEach(function (f) { ev.push({ x: f.x, y: f.y, w: f.w, h: f.h, m: W.fire, k: 'fire' }); });
    function core(o) { return { x: o.x + o.w / 4, y: o.y + o.h / 4, w: o.w / 2, h: o.h / 2 }; }
    (d.obj || []).forEach(function (o) { if (o.w * o.h < 0.6 * d.w * d.h) ev.push(Object.assign(core(o), { m: W.obj, k: 'obj' })); });
    (d.att || []).forEach(function (o) { ev.push(Object.assign(core(o), { m: W.att, k: 'att' })); });
    if (motion) motionBoxes(motion, d.w, d.h).forEach(function (b) { ev.push(b); });
    return ev;
  }
  function motionBoxes(m, w, h) {
    var v = Array.prototype.slice.call(m.v), s = v.slice().sort(function (a, b) { return a - b; }), med = s[Math.floor(s.length / 2)], p99 = s[Math.floor(s.length * 0.99)];
    var thr = Math.max(med * 4, med + 25), on = [], cw = w / m.gw, ch = h / m.gh;
    for (var i = 0; i < v.length; i++) if (v[i] > thr) on.push(i);
    if (med > 6 || on.length < 0.004 * v.length || on.length > 0.3 * v.length || p99 < 25) return [];
    var each = W.motion / on.length;
    return on.map(function (i) { return { x: (i % m.gw) * cw, y: Math.floor(i / m.gw) * ch, w: cw, h: ch, m: each, k: 'motion' }; });
  }
  function overlap(b, x0, y0, x1, y1) { var w = Math.max(0, Math.min(b.x + b.w, x1) - Math.max(b.x, x0)), h = Math.max(0, Math.min(b.y + b.h, y1) - Math.max(b.y, y0)); return w * h / Math.max(1, b.w * b.h); }
  function zoneOf(lines, logo) { return { l: 110, r: 970, t: 430, b: 1380 - lines * 126 - (lines - 1) * 14 - 20 - (logo ? 150 : 0), bars: 1400 }; }
  function pick(d, motion, pl, lines, logo, zooms) {
    var ev = evidence(d, motion), M = ev.reduce(function (a, e) { return a + e.m; }, 0); if (M < 0.5) return null;
    var Z = zoneOf(lines || 3, logo), best = null, base = pl.s || 1;
    (zooms || ZOOMS).forEach(function (z) {
      var s = base * z, iw = d.w * s, ih = d.h * s, xs = [], ys = [], x, y;
      if (iw < 1080 - 0.5 || ih < 1920 - 0.5) return;
      for (x = 0; x >= 1080 - iw; x -= 20) xs.push(x); if (xs[xs.length - 1] > 1080 - iw) xs.push(1080 - iw);
      for (y = 0; y >= 1920 - ih; y -= 20) ys.push(y); if (ys[ys.length - 1] > 1920 - ih) ys.push(1920 - ih);
      xs.forEach(function (x) { ys.forEach(function (y) {
        var c = function (cx) { return (cx - x) / s; }, r = function (cy) { return (cy - y) / s; }, sc = 0;
        for (var i = 0; i < ev.length; i++) {
          var e = ev[i], zin = overlap(e, c(Z.l), r(Z.t), c(Z.r), r(Z.b)), bar = overlap(e, c(0), r(Z.b), c(1080), r(Z.bars)), vis = overlap(e, c(0), r(0), c(1080), r(1920));
          sc += e.m * (zin - 0.7 * bar - 0.5 * (1 - vis));
        }
        sc = sc / M + 0.06 * (z - 1) / 0.5 - 0.02 * Math.abs(x - (1080 - iw) / 2) / 1080 - 0.02 * Math.abs(y - (1920 - ih) / 2) / 1920;
        if (!best || sc > best.score + 1e-9) best = { score: sc, pose: { w: pl.w, h: pl.h, s: s, x: Math.round(x), y: Math.round(y) } };
      }); });
    });
    if (!best) return null;
    var top = ev.slice().sort(function (a, b) { return b.m - a.m; })[0];
    best.why = top.k === 'obj' || top.k === 'att' ? 'salient' : top.k;
    return best;
  }
  var api = { pick: pick, evidence: evidence, motionBoxes: motionBoxes, posters: posters, W: W, ZOOMS: ZOOMS };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.AJTFrame = api;
})(typeof window !== 'undefined' ? window : globalThis);
