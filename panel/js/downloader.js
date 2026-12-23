/* DZRT - AJA 1.0.2 */
(function () {
  'use strict';
  var req = (window.cep_node && window.cep_node.require) || (typeof require !== 'undefined' ? require : null);
  if (!req) { window.AJDownloader = { available: false }; return; }
  var PL = window.AJPlat, cp = req('child_process'), fs = req('fs'), path = PL.path;
  var HOME = PL.home, APPDIR = PL.appDir, env = PL.env, exists = PL.exists, findBin = PL.findBin;
  function ytdlp(custom) { return findBin(['yt-dlp', 'yt-dlp_macos'], custom); }
  var ffmpeg = PL.ffmpeg;
  function version(bin, cb) {
    cp.execFile(bin, ['--version'], { env: env(), timeout: 60000, windowsHide: true }, function (err, out) {
      cb(err ? null : String(out).trim());
    });
  }
  function download(opts, onLine, cb) {
    var bin = ytdlp(opts.ytdlpPath);
    if (!bin) return cb(new Error('yt-dlp مش متسطب. شغّل ' + PL.installer + ' أو دوس "فحص yt-dlp" في الإعدادات.'));
    var ff = ffmpeg();
    try { fs.mkdirSync(opts.outDir, { recursive: true }); } catch (e) {}
    var prefix = ('0' + opts.index).slice(-2);
    var args = [
      '--no-playlist', '--newline', '--progress', '--no-warnings', '--restrict-filenames', '--no-mtime',
      '--print', 'after_move:filepath',
      '-o', path.join(opts.outDir, prefix + '_%(extractor_key)s_%(id).40s.%(ext)s')
    ];
    if (ff) {
      args.push('--ffmpeg-location', ff,
        '-f', 'bv*[vcodec^=avc1]+ba[acodec^=mp4a]/bv*[vcodec^=avc1]+ba/b[vcodec^=avc1]/bv*+ba/b',
        '--merge-output-format', 'mp4');
    } else {
      args.push('-f', 'b[ext=mp4]/b');
    }
    if (PL.win) args.push('--encoding', 'utf-8');
    if (opts.browser && !(PL.win && opts.browser === 'safari')) args.push('--cookies-from-browser', opts.browser);
    args.push(opts.url);
    var files = [], errBuf = '';
    var p = cp.spawn(bin, args, { env: env(), windowsHide: true });
    function handle(chunk, isErr) {
      String(chunk).split(/\r|\n/).forEach(function (l) {
        l = l.trim();
        if (!l) return;
        if (!isErr && PL.isAbs(l) && /\.\w{2,4}$/.test(l)) { files.push(l); return; }
        if (isErr) errBuf += l + '\n';
        onLine(l);
      });
    }
    p.stdout.on('data', function (d) { handle(d, false); });
    p.stderr.on('data', function (d) { handle(d, true); });
    p.on('error', function (e) { cb(e); });
    p.on('close', function (code) {
      files = files.filter(exists);
      if (code === 0 && files.length) return cb(null, files);
      if (opts.browser && /cookies?|dpapi|decrypt/i.test(errBuf)) {
        onLine('⚠️ كوكيز ' + opts.browser + ' مش متاحة، بجرب من غيرها...');
        var o2 = {}; for (var k in opts) o2[k] = opts[k]; o2.browser = '';
        var p2 = download(o2, onLine, cb);
        if (opts.onRetry) opts.onRetry(p2);
        return;
      }
      cb(new Error(lastError(errBuf) || ('yt-dlp خرج بكود ' + code)), files);
    });
    return p;
  }
  function lastError(s) {
    var lines = String(s).split('\n').filter(function (l) { return /ERROR/.test(l); });
    return lines.length ? lines[lines.length - 1].replace(/^ERROR:\s*/, '') : '';
  }
  function installYtdlp(cb) {
    try { fs.mkdirSync(APPDIR, { recursive: true }); } catch (e) {}
    var dest = PL.ytdlpFile;
    cp.execFile(PL.curl, ['-L', '--fail', '-o', dest, PL.ytdlpURL],
      { env: env(), timeout: 600000, windowsHide: true }, function (err) {
        if (err) return cb(err);
        try { fs.chmodSync(dest, 493); } catch (e) {}
        cb(null, dest);
      });
  }
  function openFolder(dir) { try { fs.mkdirSync(dir, { recursive: true }); } catch (e) {} PL.open(dir); }
  var EDITABLE = /^(h264|hevc|prores|mpeg4|mjpeg|dnxhd|mpeg2video)$/;
  function videoCodec(file, cb) {
    var ff = ffmpeg(); if (!ff) return cb(undefined);
    cp.execFile(ff, ['-hide_banner', '-i', file], { env: env(), timeout: 60000, windowsHide: true }, function (e, so, se) {
      var m = String(se || '').match(/Stream #[^\n]*Video:\s*(\w+)/);
      cb(m ? m[1] : null);
    });
  }
  function makeEditable(file, onLine, cb) {
    videoCodec(file, function (codec) {
      if (codec === undefined) return cb(null, file);
      if (codec === null) return cb(null, file, 'novideo');
      if (EDITABLE.test(codec)) return cb(null, file);
      var out = file.replace(/\.\w+$/, '') + '_h264.mp4', tmp = out + '.part.mp4';
      if (exists(out)) return cb(null, out);
      onLine('🔄 الفيديو ده ' + codec.toUpperCase() + ' وبريمير مش بيقراه، بحوّله H.264...');
      var ff = ffmpeg();
      function run(vargs, next) {
        cp.execFile(ff, ['-v', 'error', '-y', '-i', file].concat(vargs, ['-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', tmp]),
          { env: env(), timeout: 30 * 60 * 1000, maxBuffer: 16 * 1024 * 1024, windowsHide: true }, next);
      }
      function done() {
        try {
          fs.renameSync(tmp, out);
          var keep = path.join(path.dirname(file), '_originals'); fs.mkdirSync(keep, { recursive: true });
          fs.renameSync(file, path.join(keep, path.basename(file)));
        } catch (e) {}
        onLine('✅ اتحوّل: ' + path.basename(out));
        cb(null, out);
      }
      var x264 = ['-c:v', 'libx264', '-preset', 'veryfast', '-crf', '18'];
      run(PL.win ? x264 : ['-c:v', 'h264_videotoolbox', '-b:v', '12M'], function (e) {
        if (!e) return done();
        run(x264, function (e2) {
          if (e2) { try { fs.unlinkSync(tmp); } catch (x) {} return cb(new Error('مقدرتش أحوّل ' + path.basename(file) + ': ' + e2.message)); }
          done();
        });
      });
    });
  }
  function listVideos(dir) {
    try {
      return fs.readdirSync(dir).filter(function (f) { return /\.(mp4|mov|m4v|mkv|webm|mxf)$/i.test(f) && !/\.part$/.test(f); })
        .sort().map(function (f) { return path.join(dir, f); });
    } catch (e) { return []; }
  }
  function takeFromDownloads(match, idx, outDir, cb) {
    var f = match(listVideos(path.join(HOME, 'Downloads')));
    f = f.map(function (x) { return { f: x, t: fs.statSync(x).mtimeMs }; }).sort(function (a, b) { return b.t - a.t; })[0];
    if (!f) return cb(null, '');
    var to = path.join(outDir, ('0' + idx).slice(-2) + '_' + path.basename(f.f).replace(/[^\w.\-]+/g, '_'));
    try { fs.mkdirSync(outDir, { recursive: true }); } catch (e) {}
    fs.copyFile(f.f, to, function (e) { cb(e, to, f.f); });
  }
  function openInDownie(url, cb) {
    if (PL.win) return cb(new Error('Downie للماك بس. نزّل الفيديو بإيدك وبعدين "ضيف ملفات من الجهاز"'));
    var names = ['Downie', 'Downie 4', 'Downie 5'], i = 0;
    (function tryNext() {
      if (i >= names.length) return cb(new Error('Downie مش متسطب'));
      cp.execFile('/usr/bin/open', ['-a', names[i++], url], function (err) { if (err) tryNext(); else cb(null); });
    })();
  }
  var EXTDIR = path.dirname(PL.fromURL(window.location.pathname));
  var TGPY = PL.venvPy('tgenv');
  function tgReady() { return exists(TGPY) && exists(path.join(APPDIR, 'tg.json')) && exists(path.join(APPDIR, 'tg.session')); }
  function tgDownload(opts, onLine, cb) {
    try { fs.mkdirSync(opts.outDir, { recursive: true }); } catch (e) {}
    var prefix = ('0' + opts.index).slice(-2), files = [], errBuf = '';
    var p = cp.spawn(TGPY, [path.join(EXTDIR, 'tools', 'tg_dl.py'), opts.url, opts.outDir, prefix], { env: env(), windowsHide: true });
    function handle(chunk, isErr) {
      String(chunk).split(/\r|\n/).forEach(function (l) {
        l = l.trim(); if (!l) return;
        if (!isErr && PL.isAbs(l)) { files.push(l); return; }
        if (isErr) errBuf += l + '\n';
        onLine(l);
      });
    }
    p.stdout.on('data', function (d) { handle(d, false); });
    p.stderr.on('data', function (d) { handle(d, true); });
    p.on('error', function (e) { cb(e); });
    p.on('close', function (code) {
      files = files.filter(exists);
      if (code === 0 && files.length) cb(null, files);
      else cb(new Error(lastError(errBuf) || ('تيليجرام خرج بكود ' + code)), files);
    });
    return p;
  }
  function tgLogin() {
    if (PL.win) return PL.open(path.join(EXTDIR, 'tools', 'tg-login.bat'));
    cp.spawn('/usr/bin/open', ['-a', 'Terminal', path.join(EXTDIR, 'tools', 'tg-login.command')]);
  }
  function openInTelegram(url, cb) {
    var m = String(url).match(/t\.me\/(?:s\/)?([A-Za-z0-9_]+)\/(\d+)/);
    var tg = m ? 'tg://resolve?domain=' + m[1] + '&post=' + m[2] : url;
    PL.open(tg, cb);
  }
  function watchNewVideo(dir, since, onDone, timeoutMs) {
    var dirs = [].concat(dir);
    var sizes = {}, stopped = false, t0 = Date.now();
    var iv = setInterval(function () {
      if (stopped) return;
      if (Date.now() - t0 > (timeoutMs || 15 * 60000)) { stop(); return onDone(new Error('التنزيل خد وقت طويل')); }
      var files = [];
      dirs.forEach(function (d) { try { fs.readdirSync(d).forEach(function (f) { files.push(path.join(d, f)); }); } catch (e) {} });
      files.forEach(function (p) {
        var f = path.basename(p);
        if (!/\.(mp4|mov|m4v|mkv|webm)$/i.test(f)) return;
        var st;
        try { st = fs.statSync(p); } catch (e) { return; }
        if (st.birthtimeMs < since && st.mtimeMs < since) return;
        if (sizes[p] && sizes[p] === st.size && st.size > 0) { stop(); onDone(null, p); }
        sizes[p] = st.size;
      });
    }, 2000);
    function stop() { stopped = true; clearInterval(iv); }
    return stop;
  }
  var MEDIA_RE = /\.(mp4|mov|m4v|mkv|webm|mxf|avi|jpe?g|png|webp|heic|tiff?)$/i;
  function driveLink(url) {
    var u = String(url || ''), m;
    if (!/(drive|docs)\.google\.com|drive\.usercontent\.google\.com/.test(u)) return null;
    if ((m = u.match(/\/folders\/([\w-]{10,})/))) return { kind: 'folder', id: m[1] };
    if ((m = u.match(/\/file\/d\/([\w-]{10,})/)) || (m = u.match(/[?&]id=([\w-]{10,})/))) return { kind: 'file', id: m[1] };
    return null;
  }
  var NOT_PUBLIC = 'اللينك مش متاح للعامة (لازم "أي حد معاه اللينك")، نزّل الملف وحطه بإيدك من "ملف من الجهاز"';
  function curl(args, timeout, cb) {
    cp.execFile(PL.curl, ['-sS', '-L', '--retry', '2', '--connect-timeout', '15'].concat(args),
      { env: env(), timeout: timeout, maxBuffer: 32 << 20, windowsHide: true }, cb);
  }
  function safeName(n) { return String(n || '').replace(/[\/\\:*?"<>|]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 80); }
  function driveFile(id, name, outDir, prefix, onLine, cb) {
    var tmp = path.join(outDir, prefix + '_' + id + '.part'), hdr = tmp + '.h';
    var url = 'https://drive.usercontent.google.com/download?id=' + id + '&export=download&confirm=t';
    onLine('⬇️ Drive: ' + (name || id));
    curl(['-D', hdr, '-o', tmp, '-w', '%{http_code} %{content_type}', url], 30 * 60000, function (err, so) {
      var info = String(so || '').trim().split(' '), code = +info[0], ctype = info[1] || '', h = '';
      try { h = fs.readFileSync(hdr, 'utf8'); fs.unlinkSync(hdr); } catch (e) {}
      var bad = function (msg) { try { fs.unlinkSync(tmp); } catch (e) {} cb(new Error(msg)); };
      if (err && !code) return bad('Drive: ' + String(err.message).split('\n')[0]);
      if (code === 404 || code === 403 || code === 401 || /text\/html/i.test(ctype)) return bad(NOT_PUBLIC);
      if (code >= 400) return bad('Drive رد بـ ' + code);
      var dm = h.match(/filename\*=UTF-8''([^\r\n;]+)/i), dn = h.match(/filename="([^"]+)"/i);
      var nm = safeName(name || (dm ? decodeURIComponent(dm[1]) : dn ? dn[1] : id));
      if (!MEDIA_RE.test(nm)) nm += /video/.test(ctype) ? '.mp4' : /image\/png/.test(ctype) ? '.png' : /image/.test(ctype) ? '.jpg' : '';
      var dest = path.join(outDir, prefix + '_' + nm);
      try { fs.renameSync(tmp, dest); } catch (e) { return bad('مقدرتش أحفظ الملف: ' + e.message); }
      cb(null, dest);
    });
  }
  function gdrive(opts, onLine, cb) {
    var L = driveLink(opts.url);
    if (!L) return cb(new Error('ده مش لينك Google Drive'));
    try { fs.mkdirSync(opts.outDir, { recursive: true }); } catch (e) {}
    var prefix = ('0' + (opts.index || 1)).slice(-2);
    if (L.kind === 'file') return driveFile(L.id, '', opts.outDir, prefix, onLine, function (e, f) { cb(e, f ? [f] : []); });
    curl(['-w', '\n%{http_code}', 'https://drive.google.com/embeddedfolderview?id=' + L.id], 60000, function (err, so) {
      var txt = String(so || ''), code = +txt.slice(txt.lastIndexOf('\n') + 1);
      if (err && !code) return cb(new Error('Drive: ' + String(err.message).split('\n')[0]));
      if (code !== 200 || !/flip-entry|flip-empty/.test(txt)) return cb(new Error(NOT_PUBLIC));
      var items = [], re = /id="entry-([\w-]+)"[\s\S]*?href="([^"]+)"[\s\S]*?flip-entry-title">([^<]*)</g, m, sub = 0;
      while ((m = re.exec(txt))) {
        var nm = m[3].replace(/&amp;/g, '&').replace(/&#39;/g, "'").replace(/&quot;/g, '"');
        if (/\/folders\//.test(m[2])) { sub++; continue; }
        if (MEDIA_RE.test(nm)) items.push({ id: m[1], name: nm }); else onLine('↪️ Drive: سبت "' + nm + '" (مش صورة ولا فيديو)');
      }
      if (sub) onLine('↪️ Drive: في ' + sub + ' فولدر جوا الفولدر، مش بدخلهم');
      if (!items.length) return cb(new Error('فولدر Drive مفيهوش صور ولا فيديوهات'));
      onLine('📂 Drive: ' + items.length + ' ملف');
      var files = [], i = 0, lastErr = null;
      (function next() {
        if (i >= items.length) return files.length ? cb(null, files) : cb(lastErr || new Error('مفيش ملف نزل من Drive'), files);
        var it = items[i], pf = prefix + '_' + ('0' + (i + 1)).slice(-2); i++;
        driveFile(it.id, it.name, opts.outDir, pf, onLine, function (e, f) {
          if (e) { lastErr = e; onLine('❌ ' + it.name + ': ' + e.message); }
          else files.push(f);
          next();
        });
      })();
    });
  }
  window.AJDownloader = {
    gdrive: gdrive, driveLink: driveLink,
    openInDownie: openInDownie, openInTelegram: openInTelegram, tgReady: tgReady, tgDownload: tgDownload, tgLogin: tgLogin, watchNewVideo: watchNewVideo,
    available: true, download: download, ytdlp: ytdlp, ffmpeg: ffmpeg, version: version,
    installYtdlp: installYtdlp, openFolder: openFolder, listVideos: listVideos, takeFromDownloads: takeFromDownloads, makeEditable: makeEditable,
    join: path.join, dirname: path.dirname, home: HOME
  };
})();
