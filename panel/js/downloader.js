/* DZRT - AJA 1.0.3 */
(function () {
  'use strict';
  var req = (window.cep_node && window.cep_node.require) || (typeof require !== 'undefined' ? require : null);
  if (!req) { window.AJDownloader = { available: false }; return; }
  var PL = window.AJPlat, cp = req('child_process'), fs = req('fs'), path = PL.path;
  var HOME = PL.home, APPDIR = PL.appDir, env = PL.env, exists = PL.exists, findBin = PL.findBin;
  var LATEST = path.join(APPDIR, PL.win ? 'yt-dlp-latest.exe' : 'yt-dlp-latest');
  function mtime(f) { try { return fs.statSync(f).mtimeMs; } catch (e) { return 0; } }
  function ytdlp(custom) {
    var f = findBin(['yt-dlp', 'yt-dlp_macos'], custom);
    return !(custom && f === custom) && mtime(LATEST) > mtime(f) ? LATEST : f;
  }
  var ffmpeg = PL.ffmpeg;
  function version(bin, cb) {
    cp.execFile(bin, ['--version'], { env: env(), timeout: 60000, windowsHide: true }, function (err, out) {
      cb(err ? null : String(out).trim());
    });
  }
  function cleanUrl(u) {
    var s = String(u || '').replace(/[\u200b-\u200f\u202a-\u202e\u2060-\u2069\ufeff\s]/g, '').replace(/&amp;/g, '&').replace(/[.,،؛;)\]»"']+$/, ''), x;
    if (s && !/^[a-z][a-z0-9+.\-]*:\/\//i.test(s)) s = 'https://' + s;
    for (var i = 0; i < 3; i++) {
      try { x = new URL(s); } catch (e) { return s; }
      var to = /^(www\.)?google\.[a-z.]+$/.test(x.hostname) && x.pathname === '/url' ? x.searchParams.get('q') || x.searchParams.get('url')
        : /^lm?\.(facebook|instagram)\.com$/.test(x.hostname) ? x.searchParams.get('u') : '';
      if (!/^https?:\/\//.test(to || '')) break;
      s = to;
    }
    if (/^(www\.)?(fxtwitter|vxtwitter|fixupx|fixvx)\.com$/.test(x.hostname)) x.hostname = 'x.com';
    if (/(^|\.)(x|twitter|instagram)\.com$/.test(x.hostname)) x.search = '';
    else ['fbclid', 'mibextid', 'si', 'utm_source', 'utm_medium', 'utm_campaign', 'locale'].forEach(function (k) { if (x.searchParams.has(k)) x.searchParams.delete(k); });
    return x.href;
  }
  var WHY = [
    ['disk', /no space left|disk (is )?full/i, 'الهارد مليان، فضّي مساحة وجرب تاني'],
    ['other', /requested format|unable to extract|cannot parse/i, 'الموقع غيّر طريقته وبرنامج التنزيل مش عارف يقراه'],
    ['net', /timed? ?out|getaddrinfo|failed to resolve|name or service|nodename nor servname|connection (was )?(reset|aborted|refused|broken)|network is unreachable|temporary failure|remote end closed|incompleteread|\bssl\b|HTTP Error (429|5\d\d)/i, 'النت قطع أو الموقع مش بيرد، جرب تاني كمان شوية'],
    ['geo', /geo.?restrict|(your|this) (country|location|region)/i, 'الفيديو مقفول في البلد اللي إنت فيها'],
    ['login', /log.?in|sign in|registered users|age.?restrict|confirm your age|nsfw|empty media response|authentication/i, 'الموقع طالب تسجيل دخول عشان يفتح الفيديو ده'],
    ['private', /private|available to everyone|certain audiences|protected|not authorized|(friends|followers) only|members.only/i, 'الحساب أو البوست خاص، مش متاح للعامة'],
    ['gone', /HTTP Error (404|410)|removed|deleted|no longer available|does ?n.t exist|does not exist|unavailable|suspended|not available/i, 'البوست اتمسح أو اللينك غلط'],
    ['novideo', /no video|no media/i, 'البوست ده مفيهوش فيديو']
  ];
  function why(err) {
    for (var i = 0; i < WHY.length; i++) if (WHY[i][1].test(String(err || ''))) return { kind: WHY[i][0], text: WHY[i][2] };
    return { kind: 'other', text: 'الموقع رفض التنزيل' };
  }
  function nextTry(url, kind, a, used) {
    if (kind === 'disk') return null;
    if (kind === 'net') return used.net ? null : { how: 'net', browser: a.browser, api: a.api, js: a.js, wait: 2500, say: 'النت قطع، بجرب تاني...' };
    if (a.browser) return { how: 'plain', browser: '', say: 'بجرب من غير كوكيز المتصفح...' };
    if (/\/\/(www\.)?(t|telegram)\.(me|org)\//i.test(url)) return null;
    if (/\/\/([\w.]+\.)?(x|twitter)\.com\//i.test(url) && !used.api) return { how: 'api', browser: '', api: true, say: 'بجرب طريقة تانية لـ X...' };
    if (kind === 'other' && !used.update) return { how: 'update', browser: '', update: true, say: 'بشوف لو برنامج التنزيل محتاج تحديث...' };
    return null;
  }
  function download(opts, onLine, cb) {
    var bin = ytdlp(opts.ytdlpPath);
    if (!bin) return cb(new Error('yt-dlp مش متسطب. شغّل ' + PL.installer + ' أو دوس "فحص yt-dlp" في الإعدادات.'));
    var url = cleanUrl(opts.url), used = {}, sure = null, cur = null, timer = null, dead = false, over = false;
    try { fs.mkdirSync(opts.outDir, { recursive: true }); } catch (e) {}
    function end(e, files) { if (!over) { over = true; cb(e, files || []); } }
    function stop(w, raw, files) { end(new Error(w.text + ' (' + String(raw).slice(0, 200) + ')'), files); }
    function go(a) {
      cur = attempt(bin, url, opts, a, onLine, function (raw, files) {
        cur = null;
        if (!raw) return end(null, files);
        if (dead) return end(new Error('التنزيل اتوقف'), files);
        var w = why(raw), n;
        if (!sure && !/^(other|net|disk)$/.test(w.kind)) sure = { w: w, raw: raw };
        if (sure && w.kind === 'other') { w = sure.w; raw = sure.raw; }
        n = nextTry(url, w.kind, a, used);
        if (!n) return stop(w, raw, files);
        used[n.how] = true; onLine('⚠️ ' + n.say);
        if (!n.update) { timer = setTimeout(function () { timer = null; go(n); }, n.wait || 0); return; }
        updateYtdlp(bin, function (nb, ver) {
          if (dead) return end(new Error('التنزيل اتوقف'), files);
          var js = /youtu\.?be/.test(url) && ver >= '2025.11' && !!findBin(['node'], null);
          if (!nb && !js) return stop(w, raw, files);
          if (nb) { bin = nb; onLine('✅ برنامج التنزيل اتحدّث لـ ' + ver); }
          go({ how: 'update', browser: '', js: js });
        });
      });
    }
    go({ how: 'first', browser: opts.browser && !(PL.win && opts.browser === 'safari') ? opts.browser : '' });
    return { kill: function () {
      dead = true;
      if (timer) { clearTimeout(timer); timer = null; end(new Error('التنزيل اتوقف')); }
      if (cur) cur.kill();
    } };
  }
  function attempt(bin, url, opts, a, onLine, cb) {
    var ff = ffmpeg(), prefix = ('0' + opts.index).slice(-2);
    var args = [
      '--no-playlist', '--newline', '--progress', '--no-warnings', '--restrict-filenames', '--no-mtime', '--socket-timeout', '20',
      '--print', 'after_move:filepath',
      '-o', path.join(opts.outDir, prefix + '_%(extractor_key)s_%(id).40s.%(ext)s')
    ];
    var top = /youtu\.?be/i.test(url) ? 1080 : 2160;
    if (ff) args.push('--ffmpeg-location', ff, '-f', 'bv*+ba/b', '-S', 'res:' + top + ',vcodec:h264,acodec:aac', '--merge-output-format', 'mp4');
    else args.push('-f', 'b[ext=mp4]/b');
    if (PL.win) args.push('--encoding', 'utf-8');
    if (a.browser) args.push('--cookies-from-browser', a.browser);
    if (a.api) args.push('--extractor-args', 'twitter:api=syndication');
    if (a.js) args.push('--js-runtimes', 'node');
    args.push(url);
    var files = [], errBuf = '', done = false;
    function fin(e) { if (!done) { done = true; cb(e, files.filter(exists)); } }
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
    p.on('error', function (e) { fin(e.message); });
    p.on('close', function (code) { fin(code === 0 && files.some(exists) ? null : lastError(errBuf) || ('yt-dlp خرج بكود ' + code)); });
    return p;
  }
  function lastError(s) {
    var lines = String(s).split('\n').filter(function (l) { return /ERROR/.test(l); });
    return lines.length ? lines[lines.length - 1].replace(/^ERROR:\s*/, '') : '';
  }
  function updateYtdlp(bin, cb) {
    version(bin, function (have) {
      cp.execFile(PL.curl, ['-sS', '-o', PL.win ? 'NUL' : '/dev/null', '--connect-timeout', '15', '-w', '%{redirect_url}', 'https://github.com/yt-dlp/yt-dlp/releases/latest'],
        { env: env(), timeout: 30000, windowsHide: true }, function (e, so) {
          var tag = (String(so || '').match(/\/tag\/([\d.]+)/) || [])[1];
          if (e || !tag || (have && have >= tag)) return cb('', have || '');
          var tmp = LATEST.replace(/(\.exe)?$/, '.new$1');
          try { fs.mkdirSync(APPDIR, { recursive: true }); } catch (x) {}
          cp.execFile(PL.curl, ['-sSL', '--fail', '-o', tmp, PL.ytdlpURL], { env: env(), timeout: 300000, windowsHide: true }, function (e2) {
            function bad() { try { fs.unlinkSync(tmp); } catch (x) {} cb('', have || ''); }
            if (e2) return bad();
            try { fs.chmodSync(tmp, 493); } catch (x) {}
            version(tmp, function (v) {
              if (!v) return bad();
              try { fs.renameSync(tmp, LATEST); } catch (x) { return bad(); }
              cb(LATEST, v);
            });
          });
        });
    });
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
      var t = String(se || ''), m = t.match(/Stream #[^\n]*Video:\s*(\w+)/), a = t.match(/Stream #[^\n]*Audio:([^\n]*)/);
      cb(m ? m[1] : null, a ? /HE-AAC|^\s*(opus|vorbis)\b/i.test(a[1]) : false);
    });
  }
  function makeEditable(file, onLine, cb) {
    videoCodec(file, function (codec, badAudio) {
      if (codec === undefined) return cb(null, file);
      if (codec === null) return cb(null, file, 'novideo');
      if (EDITABLE.test(codec) && badAudio) return fixAudio(file, onLine, cb);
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
  function fixAudio(file, onLine, cb) {
    var out = file.replace(/\.\w+$/, '') + '_aac.mp4', tmp = out + '.part.mp4';
    if (exists(out)) return cb(null, out);
    onLine('🔄 صوت الفيديو ده HE-AAC وبريمير بيبوّظه، بحوّل الصوت بس (الصورة زي ما هي)...');
    cp.execFile(ffmpeg(), ['-v', 'error', '-y', '-i', file, '-map', '0:V:0', '-map', '0:a:0?', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-ac', '2', '-movflags', '+faststart', tmp],
      { env: env(), timeout: 10 * 60 * 1000, maxBuffer: 16 * 1024 * 1024, windowsHide: true }, function (e) {
        if (e) { try { fs.unlinkSync(tmp); } catch (x) {} onLine('⚠️ مقدرتش أحوّل الصوت، هحطه زي ما هو: ' + e.message); return cb(null, file); }
        try { fs.renameSync(tmp, out); } catch (x) { return cb(null, file); }
        onLine('✅ الصوت اتحوّل: ' + path.basename(out));
        cb(null, out);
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
    available: true, cleanUrl: cleanUrl, why: why, nextTry: nextTry, updateYtdlp: updateYtdlp, download: download, ytdlp: ytdlp, ffmpeg: ffmpeg, version: version,
    installYtdlp: installYtdlp, openFolder: openFolder, listVideos: listVideos, takeFromDownloads: takeFromDownloads, makeEditable: makeEditable,
    join: path.join, dirname: path.dirname, home: HOME
  };
})();
