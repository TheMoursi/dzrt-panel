/* DZRT - AJA 1.0.7 */
(function (root) {
  'use strict';
  var AUDIO = /\.(wav|mp3|m4a|aac|aif|aiff)$/i;
  function key(req, file) { return req('crypto').createHash('sha256').update(String(file).normalize('NFC').toLowerCase()).digest('hex').slice(0, 16); }
  function library(req, dir, ffmpeg, cacheFile, types, known) {
    var fs = req('fs'), path = req('path'), cp = req('child_process'), list = [], cache = {}, dirty = false;
    if (!dir || !fs.existsSync(dir)) return null;
    (function walk(d, depth) {
      fs.readdirSync(d, { withFileTypes: true }).forEach(function (e) {
        if (e.name.charAt(0) === '.' || list.length >= 300) return; var p = path.join(d, e.name);
        if (e.isDirectory()) { if (depth < 3) walk(p, depth + 1); } else if (AUDIO.test(e.name)) list.push(p);
      });
    })(dir, 0);
    try { cache = JSON.parse(fs.readFileSync(cacheFile, 'utf8')) || {}; } catch (e) {}
    var fit = {}; types.forEach(function (t) { fit[t] = 0.5; });
    function hit(p) { return known && (known.fit[key(req, path.basename(path.dirname(p)) + '/' + path.basename(p))] || known.fit[key(req, path.basename(p))]); }
    function rank(p) { var a = hit(p); return a ? a[known.types.length] : 1e9; }
    function fitOf(p) { var a = hit(p); if (!a) return fit; var o = {}; types.forEach(function (t) { var i = known.types.indexOf(t); o[t] = i < 0 ? 0.5 : a[i]; }); return o; }
    list.sort(function (a, b) { return rank(a) - rank(b); });
    var tracks = list.map(function (p) {
      var k = p + '|' + fs.statSync(p).size;
      if (!(k in cache)) {
        var r = ffmpeg ? cp.spawnSync(ffmpeg, ['-hide_banner', '-i', p], { timeout: 15000, windowsHide: true }) : null, m = String(r && r.stderr || '').match(/Duration: (\d+):(\d+):([\d.]+)/);
        cache[k] = m ? +m[1] * 3600 + +m[2] * 60 + +m[3] : 0; dirty = true;
      }
      return { path: p, file: path.basename(p), folder: path.basename(path.dirname(p)), dur: cache[k], fit: fitOf(p) };
    });
    if (dirty) try { fs.writeFileSync(cacheFile, JSON.stringify(cache)); } catch (e) {}
    return tracks.length ? { tracks: tracks } : null;
  }
  var REFS = ['AJ_Now_Box', 'AJ_Now_Vertical', 'AJ_Box', 'AJ_Vertical'].map(function (n) { return n + ' شاهد البث الحي.mogrt'; });
  function referrals(req, dir) {
    var fs = req('fs'), path = req('path'), level = dir ? [dir] : [];
    for (var d = 0; d < 4 && level.length; d++) {
      var next = [];
      for (var i = 0; i < level.length; i++) {
        if (REFS.some(function (n) { return fs.existsSync(path.join(level[i], n)); })) return level[i];
        try { fs.readdirSync(level[i], { withFileTypes: true }).forEach(function (e) { if (e.isDirectory() && e.name.charAt(0) !== '.') next.push(path.join(level[i], e.name)); }); } catch (e) {}
      }
      level = next.slice(0, 200);
    }
    return '';
  }
  root.DZLibrary = library;
  if (typeof document === 'undefined') { module.exports = { library: library, key: key, referrals: referrals }; return; }
  var $ = function (id) { return document.getElementById(id); }, PL = root.AJPlat, S = root.AJRawSettings, TH = root.DZBrkThumb, D = root.AJDownloader, SY = root.AJSync;
  if (!PL || !$('dzFiles')) return;
  var cfg = S.cfg;
  function viaInput(id) { return { get: function () { return $(id).value; }, set: function (v) { $(id).value = v; $(id).onchange(); } }; }
  function viaCfg(k) { return { get: function () { return cfg[k] || ''; }, set: function (v) { cfg[k] = v; S.store(); } }; }
  var nreq = root.cep_node && root.cep_node.require || (typeof require !== 'undefined' ? require : null);
  var ITEMS = [
    { name: 'فولدر التصدير', note: 'الفيديو والثامب بيتحطوا فيه بالشهر واليوم', folder: true, io: viaInput('thRoot') },
    { name: 'قالب ثامب الخام', note: 'ملف PSD', ext: ['psd'], io: viaInput('thPsd') },
    { name: 'قالب ثامب العاجل', note: 'ملف PSD', ext: ['psd'], io: { get: function () { return TH ? TH.cfg.psd : ''; }, set: function (v) { TH.cfg.psd = v; TH.save(); } } },
    { name: 'فولدر المزيكا', note: 'البانل بيختار منه، ومش بيكرر تراك في نفس اليوم', folder: true, io: viaCfg('musicDir') },
    { name: 'فولدر الإحالات', note: 'لو مش متحدد بياخدها من موجرتات بريمير', folder: true, soft: true, find: function (p) { return referrals(nreq, p); }, miss: 'مفيهوش موجرتات «شاهد البث الحي»', io: viaCfg('refDir') },
    { name: 'موجرت تحذير المشاهد الحساسة', note: 'اختياري', ext: ['mogrt'], soft: true, io: viaCfg('warning') },
    { name: 'صوت الشاتر للهوك', note: 'اختياري', ext: ['mp3', 'wav'], soft: true, io: viaCfg('shutterSfx') }
  ];
  function hasFont() {
    var c = document.createElement('canvas').getContext('2d'), w = function (f) { c.font = '700 80px ' + f; return c.measureText('عاجل من الجزيرة').width; };
    return w('"Al Jazeera New", monospace') !== w('monospace') || w('"Al Jazeera New", serif') !== w('serif');
  }
  function pick(it) {
    var r = null; try { r = root.cep.fs.showOpenDialogEx(false, !!it.folder, 'اختار ' + it.name, null, it.ext || []); } catch (e) {}
    var p = r && r.data && r.data[0]; if (!p) return; p = PL.native(PL.fromURL(p)); it.io.set(it.find && it.find(p) || p); draw();
  }
  function draw() {
    var box = $('dzFiles'), miss = 0; box.innerHTML = '';
    ITEMS.forEach(function (it) {
      var v = it.io.get(), there = v && PL.exists(v), ok = there && (!it.find || !!it.find(v)), row = document.createElement('div'), tx = document.createElement('div'), b = document.createElement('b'), s = document.createElement('span'), go = document.createElement('button');
      row.className = 'dzRow ' + (ok ? 'ok' : it.soft ? '' : 'bad'); b.textContent = it.name; s.className = 'dimTx'; s.textContent = ok ? PL.path.basename(v) : there ? it.miss : v ? 'مش موجود: ' + v : 'مش متحدد · ' + it.note; s.title = v || '';
      go.className = 'btn ghost sm'; go.textContent = ok ? 'غيّر' : 'اختار'; go.onclick = function () { pick(it); };
      tx.appendChild(b); tx.appendChild(s); row.appendChild(tx); row.appendChild(go); box.appendChild(row); if (!ok && !it.soft) miss++;
    });
    var L = [[hasFont(), 'خط Al Jazeera New'], [!!(D && D.available && D.ytdlp(cfg.ytdlp)), 'yt-dlp'], [!!PL.ffmpeg(), 'ffmpeg'], [!!(SY && SY.runner && SY.runner.ready()), 'Whisper'], [PL.win || !!(root.AJHeadFit && root.AJHeadFit.lamaReady && root.AJHeadFit.lamaReady()), 'مد الصورة بالـ AI']].filter(function (x) { return !x[0]; }).map(function (x) { return x[1]; });
    $('dzMiss').textContent = L.length ? 'مش متسطب على الجهاز: ' + L.join('، ') + '. شغّل سطر التثبيت تاني، والخط من شغلك.' : 'كل البرامج المساعدة موجودة';
    $('dzMiss').className = 'hint ' + (L.length ? 'warnTx' : 'dim');
    return miss;
  }
  $('btnGear').addEventListener('click', draw);
  (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(draw);
  root.DZFiles = { draw: draw, items: ITEMS };
})(typeof window !== 'undefined' ? window : globalThis);
