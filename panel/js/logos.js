/* DZRT - AJA 1.0.4 */
(function (root) {
  'use strict';
  var W = 270, FPS = 4, WIN = 10;
  function edges(f, w, h) {
    var gx = new Int16Array(w * h), gy = new Int16Array(w * h);
    for (var y = 1; y < h - 1; y++) for (var x = 1; x < w - 1; x++) { var i = y * w + x; gx[i] = f[i + 1] - f[i - 1]; gy[i] = f[i + w] - f[i - w]; }
    return { x: gx, y: gy };
  }
  function staticMask(frames, w, h) {
    var E = frames.map(function (f) { return edges(f, w, h); }), n = frames.length, m = new Uint8Array(w * h), moving = 0, total = 0;
    for (var i = w + 1; i < w * h - w - 1; i++) {
      var sx = 0, sy = 0, sm = 0, lo = 1e9, s = 0, q = 0;
      for (var k = 0; k < n; k++) {
        var a = E[k].x[i], b = E[k].y[i], g = Math.sqrt(a * a + b * b);
        sx += a; sy += b; sm += g; if (g < lo) lo = g; s += frames[k][i]; q += frames[k][i] * frames[k][i];
      }
      var sd = Math.sqrt(Math.max(0, q / n - (s / n) * (s / n))); total++; if (sd > 9) moving++;
      var mean = Math.sqrt(sx * sx + sy * sy) / n;
      if (mean > 22 && lo > 10 && mean > 0.88 * sm / n) m[i] = 1;
    }
    return { mask: m, moving: moving / total };
  }
  function boxes(m, w, h) {
    var gx = 7, gy = 3, d = new Uint8Array(w * h), x, y, i;
    for (y = 0; y < h; y++) for (x = 0; x < w; x++) if (m[y * w + x])
      for (var yy = Math.max(0, y - gy); yy <= Math.min(h - 1, y + gy); yy++) for (var xx = Math.max(0, x - gx); xx <= Math.min(w - 1, x + gx); xx++) d[yy * w + xx] = 1;
    var out = [], st = [];
    for (i = 0; i < w * h; i++) {
      if (d[i] !== 1) continue;
      var b = { x0: w, y0: h, x1: 0, y1: 0, n: 0 }; st.push(i); d[i] = 2;
      while (st.length) {
        var c = st.pop(), cx = c % w, cy = (c - cx) / w;
        if (m[c]) { b.n++; if (cx < b.x0) b.x0 = cx; if (cx > b.x1) b.x1 = cx; if (cy < b.y0) b.y0 = cy; if (cy > b.y1) b.y1 = cy; }
        if (cx && d[c - 1] === 1) { d[c - 1] = 2; st.push(c - 1); } if (cx < w - 1 && d[c + 1] === 1) { d[c + 1] = 2; st.push(c + 1); }
        if (cy && d[c - w] === 1) { d[c - w] = 2; st.push(c - w); } if (cy < h - 1 && d[c + w] === 1) { d[c + w] = 2; st.push(c + w); }
      }
      var bw = b.x1 - b.x0 + 1, bh = b.y1 - b.y0 + 1;
      if (b.n < 25 || bw < 8 || bh < 4 || bh > h * 0.2 || b.n / (bw * bh) < 0.08) continue;
      out.push({ x: b.x0 / w, y: b.y0 / h, w: bw / w, h: bh / h, n: b.n });
    }
    return out;
  }
  function iou(a, b) {
    var x = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x), y = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
    return x <= 0 || y <= 0 ? 0 : x * y / (a.w * a.h + b.w * b.h - x * y);
  }
  function detect(frames, w, h, t0, win) {
    win = win || WIN; var found = [], wins = 0, still = 0;
    for (var s = 0; s + win <= frames.length; s += win / 2) {
      var r = staticMask(frames.slice(s, s + win), w, h);
      if (r.moving < 0.45) { still++; continue; }
      wins++;
      boxes(r.mask, w, h).forEach(function (b) {
        var hit = found.filter(function (f) { return iou(f.last, b) > 0.35; })[0], a = t0 + s / FPS, e = t0 + (s + win) / FPS;
        if (!hit) { found.push({ x: b.x, y: b.y, w: b.w, h: b.h, from: a, to: e, seen: 1, last: b, all: [b], w0: wins }); return; }
        hit.last = b; hit.all.push(b); hit.to = e; hit.seen++; hit.w1 = wins;
      });
    }
    var logos = found.filter(function (f) { var span = (f.w1 || f.w0) - f.w0 + 1; return f.seen >= 3 && f.seen / span >= 0.6 || f.seen >= wins * 0.4 && f.seen >= 2 || wins === 1; }).map(function (f) {
      function q(fn, p) { var v = f.all.map(fn).sort(function (x, y) { return x - y; }); return v[Math.min(v.length - 1, Math.floor(p * v.length))]; }
      var x0 = q(function (b) { return b.x; }, 0.15), y0 = q(function (b) { return b.y; }, 0.15), x1 = q(function (b) { return b.x + b.w; }, 0.85), y1 = q(function (b) { return b.y + b.h; }, 0.85);
      var b = { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
      var span = (f.w1 || f.w0) - f.w0 + 1, line = textLine(b) && (b.y + b.h > 0.8 || b.y < 0.2) && f.seen >= 3 && f.seen / span >= 0.75;
      return { x: x0, y: y0, w: b.w, h: b.h, from: f.from, to: f.to, seen: f.seen, overlay: overlay(b), sure: wins >= 3 && wins >= still && overlay(b) && (f.seen >= wins * 0.4 || line) };
    });
    return { logos: logos, windows: wins, still: still };
  }
  function overlay(b) { var edge = b.x < 0.15 || b.x + b.w > 0.85 || b.y < 0.15 || b.y + b.h > 0.85, text = b.h <= 0.065 && b.w / Math.max(b.h, 1e-6) >= 3; return edge || text; }
  function textLine(b) { return b.h <= 0.09 && b.w >= 0.25 && b.w / Math.max(b.h, 1e-6) >= 4; }
  function cover(b) {
    var w = b.w + 2 * Math.max(0.03, b.h * 0.5), h = b.h + 2 * Math.max(0.018, b.h * 0.35), sh = Math.min(w, h);
    var o = { cx: b.x + b.w / 2, cy: b.y + b.h / 2, w: Math.min(1.2, w), h: Math.min(1.2, h), feather: Math.round(5 + 15 * Math.min(1, Math.max(0, (sh - 0.1) / 0.4))), round: 100 };
    return o;
  }
  function scan(req, file, a, b, cb) {
    var PL = root.AJPlat || require('./platform.js').plat, cp = req('child_process'), FF = PL.ffmpeg();
    if (!FF) return cb(new Error('ffmpeg مش متسطب. شغّل ' + PL.installer));
    cp.execFile(FF, ['-i', file], { windowsHide: true }, function (e, so, se) {
      var m = String(se).match(/Video:(?!.*attached pic).*?(\d{2,5})x(\d{2,5})/);
      if (!m) return cb(new Error('مقدرتش أقرا مقاس الفيديو'));
      var H = Math.max(2, Math.round(W * m[2] / m[1] / 2) * 2), ch, buf = [];
      ch = cp.spawn(FF, ['-v', 'error', '-ss', String(a || 0), '-t', String(Math.min(180, (b || 1e9) - (a || 0))), '-i', file, '-map', '0:V:0', '-vf', 'fps=' + FPS + ',scale=' + W + ':' + H + ':flags=area,format=gray', '-f', 'rawvideo', '-'], { windowsHide: true });
      ch.stdout.on('data', function (d) { buf.push(d); });
      ch.on('error', cb);
      ch.on('close', function (code) {
        if (code) return cb(new Error('ffmpeg ' + code));
        var all = req('buffer').Buffer.concat(buf), fr = []; for (var o = 0; o + W * H <= all.length; o += W * H) fr.push(all.subarray(o, o + W * H));
        cb(null, detect(fr, W, H, a || 0));
      });
    });
  }
  var api = { W: W, FPS: FPS, staticMask: staticMask, boxes: boxes, detect: detect, cover: cover, scan: scan, overlay: overlay };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.AJLogos = api;
})(typeof window !== 'undefined' ? window : this);
