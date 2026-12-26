/* DZRT - AJA 1.0.6 */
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
  var GROUP = 0.5, ZPEN = 0.04, SMALL = 0.6;
  function group(ev, d) {
    var b = ev.filter(function (e) { return e.k !== 'motion'; }); if (!b.length) return null;
    var x0 = Math.max(0, Math.min.apply(null, b.map(function (e) { return e.x; }))), y0 = Math.max(0, Math.min.apply(null, b.map(function (e) { return e.y; })));
    var x1 = Math.min(d.w, Math.max.apply(null, b.map(function (e) { return e.x + e.w; }))), y1 = Math.min(d.h, Math.max.apply(null, b.map(function (e) { return e.y + e.h; })));
    return x1 > x0 && y1 > y0 ? { x: x0, y: y0, w: x1 - x0, h: y1 - y0 } : null;
  }
  function overlap(b, x0, y0, x1, y1) { var w = Math.max(0, Math.min(b.x + b.w, x1) - Math.max(b.x, x0)), h = Math.max(0, Math.min(b.y + b.h, y1) - Math.max(b.y, y0)); return w * h / Math.max(1, b.w * b.h); }
  function zoneOf(lines, logo) { return { l: 110, r: 970, t: 430, b: 1380 - lines * 126 - (lines - 1) * 14 - 20 - (logo ? 150 : 0), bars: 1400 }; }
  function pick(d, motion, pl, lines, logo, zooms) {
    var ev = evidence(d, motion), M = ev.reduce(function (a, e) { return a + e.m; }, 0); if (M < 0.5) return null;
    var Z = zoneOf(lines || 3, logo), best = null, base = pl.s || 1, G = group(ev, d);
    var Zs = (zooms || ZOOMS).filter(function (z) { return zooms || z <= 1.15 + 1e-9 || (G && G.w < SMALL * d.w); });
    if (G && !zooms) ev = ev.concat([{ x: G.x, y: G.y, w: G.w, h: G.h, m: M * GROUP, k: 'group' }]);
    Zs.forEach(function (z) {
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
        sc = sc / M + (G && G.w < SMALL * d.w ? 0.06 : -ZPEN) * (z - 1) / 0.5 - 0.02 * Math.abs(x - (1080 - iw) / 2) / 1080 - 0.02 * Math.abs(y - (1920 - ih) / 2) / 1920;
        if (!best || sc > best.score + 1e-9) best = { score: sc, pose: { w: pl.w, h: pl.h, s: s, x: Math.round(x), y: Math.round(y) } };
      }); });
    });
    if (!best) return null;
    var top = ev.slice().sort(function (a, b) { return b.m - a.m; })[0];
    best.why = top.k === 'obj' || top.k === 'att' ? 'salient' : top.k;
    return best;
  }
  function bars(g, w, h) {
    if (!g || g.length < w * h || w < 40 || h < 40) return null;
    function prof(horiz, k0, k1) {
      var n = horiz ? w : h, m = horiz ? h : w, j0 = Math.floor(m * k0), j1 = Math.max(j0 + 1, Math.floor(m * k1)), out = new Array(n), i, j, a, b, sum;
      for (i = 0; i < n; i++) { sum = 0; for (j = j0; j < j1; j++) { if (horiz) { a = g[j * w + i]; b = g[j * w + Math.min(w - 1, i + 1)]; } else { a = g[i * w + j]; b = g[Math.min(h - 1, i + 1) * w + j]; } sum += Math.abs(a - b); } out[i] = sum / (j1 - j0); }
      return out;
    }
    function spikeOf(p, i) { var n = p.length, nb = []; for (var d = 3; d <= 12; d++) { if (i - d >= 0) nb.push(p[i - d]); if (i + d < n) nb.push(p[i + d]); } nb.sort(function (x, y) { return x - y; }); var md = nb[Math.floor(nb.length / 2)] || 0; return Math.max(p[i], i + 1 < n ? p[i + 1] : 0) / Math.max(md, 0.05); }
    function edges(horiz) {
      var p = prof(horiz, 0, 1), n = p.length, i, best = null, B = [];
      for (var q = 0; q < 8; q++) B.push(prof(horiz, q / 8, (q + 1) / 8));
      var mean = function (a, b) { var s2 = 0, c = 0; for (var q = Math.max(0, a); q < Math.min(n, b); q++) { s2 += p[q]; c++; } return c ? s2 / c : 0; };
      var spike = function (i) { return spikeOf(p, i); };
      var along = function (i) { var c = 0; for (var q = 0; q < 8; q++) if (Math.max(spikeOf(B[q], i - 1), spikeOf(B[q], i), spikeOf(B[q], i + 1)) >= 1.8) c++; return c; };
      for (i = Math.ceil(n * 0.06); i < n * 0.42; i++) {
        if (spike(i) < 2.5) continue;
        for (var j = n - 1 - i - Math.ceil(n * 0.02); j <= n - 1 - i + Math.ceil(n * 0.02); j++) {
          if (j <= i || j >= n || j - i < n * 0.25 || spike(j) < 2.5) continue;
          var out = (mean(0, i - 2) + mean(j + 3, n)) / 2, inn = mean(i + 3, j - 2);
          if (out < inn * 0.6 && (!best || spike(i) + spike(j) > best.k) && along(i) >= 6 && along(j) >= 6) best = { a: i + 1, b: j + 1, k: spike(i) + spike(j) };
        }
      }
      return best ? { a: best.a, b: best.b } : { a: 0, b: n };
    }
    var H = edges(true), V = edges(false);
    var l = H.a, r = H.b, t = V.a, b = V.b;
    if (!l && r === w && !t && b === h) return null;
    if ((l || r < w) && (!l || r === w || Math.abs(l - (w - r)) > w * 0.12)) { l = 0; r = w; }
    if ((t || b < h) && (!t || b === h || Math.abs(t - (h - b)) > h * 0.12)) { t = 0; b = h; }
    if (!l && r === w && !t && b === h) return null;
    var m = Math.round(Math.min(w, h) * 0.006) + 4;
    return { l: l ? l + m : 0, r: r < w ? r - m : w, t: t ? t + m : 0, b: b < h ? b - m : h };
  }
  function barCrop(b, w, h, pl) {
    var kx = pl.w / w, ky = pl.h / h, ev = function (v) { return Math.floor(v / 2) * 2; };
    var x = ev(b.l * kx), y = ev(b.t * ky), W = ev(b.r * kx) - x, H = ev(b.b * ky) - y, s = pl.s || 1;
    var pose = { w: W, h: H, s: s, x: Math.round(pl.x + x * s), y: Math.round(pl.y + y * s) };
    var fill = pose.x > 0.5 || pose.y > 0.5 || pose.x + W * s < 1079.5 || pose.y + H * s < 1919.5;
    return { x: x, y: y, w: W, h: H, pose: pose, fill: fill };
  }
  var api = { bars: bars, barCrop: barCrop, pick: pick, evidence: evidence, motionBoxes: motionBoxes, posters: posters, W: W, ZOOMS: ZOOMS };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.AJTFrame = api;
})(typeof window !== 'undefined' ? window : globalThis);
