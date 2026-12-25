/* DZRT - AJA 1.0.4 */
(function (root) {
  'use strict';
  var MIN = 1.5;
  function plan(a, b, cuts, min) {
    min = min || MIN;
    var c = (cuts || []).filter(function (t) { return t > a + 0.05 && t < b - 0.05; }).sort(function (x, y) { return x - y; }), keep = [], last = a;
    c.forEach(function (t) { if (t - last >= min) { keep.push(t); last = t; } });
    while (keep.length && b - keep[keep.length - 1] < min) keep.pop();
    var pts = [a].concat(keep, [b]), out = [];
    for (var i = 0; i < pts.length - 1; i++) out.push({ a: Math.round(pts[i] * 1000) / 1000, b: Math.round(pts[i + 1] * 1000) / 1000 });
    return out;
  }
  function wide(w, h) { return !!(w && h && w / h > 0.75); }
  function fillScale(w, h, W, H) { return Math.max((W || 1080) / w, (H || 1920) / h) * 100; }
  function posX(fx, w, h, W, H) {
    W = W || 1080; var sw = w * fillScale(w, h, W, H) / 100, half = W / (2 * sw);
    var f = Math.min(1 - half, Math.max(half, fx == null ? 0.5 : fx));
    return Math.round((0.5 + (0.5 - f) * sw / W) * 1000) / 1000;
  }
  function centre(rs) {
    var xs = (rs || []).filter(function (r) { return r && r.box && r.w && r.why && r.why !== 'none' && !(r.why === 'salient' && r.box.w / r.w > 0.8); })
      .map(function (r) { return (r.box.x + r.box.w / 2) / r.w; }).sort(function (x, y) { return x - y; });
    return xs.length ? Math.round(xs[(xs.length - 1) >> 1] * 1000) / 1000 : null;
  }
  var api = { plan: plan, wide: wide, fillScale: fillScale, posX: posX, centre: centre, MIN: MIN };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.AJShots = api;
})(typeof window !== 'undefined' ? window : this);
