/* DZRT - AJA 1.0.5 */
(function (root) {
  'use strict';
  var REPO = 'TheMoursi/dzrt-panel', BASE = 'https://github.com/' + REPO + '/releases/latest/download/', ID = 'com.dzrt.panel';
  function newer(a, b) {
    var x = String(a).split('.'), y = String(b).split('.');
    for (var i = 0; i < 3; i++) { var d = (+x[i] || 0) - (+y[i] || 0); if (d) return d > 0; }
    return false;
  }
  function make(req, PL, o) {
    var fs = req('fs'), cp = req('child_process'), crypto = req('crypto'), os = req('os'), path = PL.path;
    var EXT = o.ext, base = o.base || BASE, PREV = path.join(PL.appDir, 'previous');
    function run(bin, args, ms) { return new Promise(function (res, rej) { cp.execFile(bin, args, { timeout: ms || 60000, windowsHide: true, maxBuffer: 8 << 20 }, function (e, so) { if (e) rej(e); else res(String(so)); }); }); }
    function get(name, to, ms) { return run(PL.curl, ['-fsSL', '--retry', '2', '--connect-timeout', '15', '-o', to, base + name], ms).then(null, function () { throw new Error('مقدرتش أوصل لصفحة التحديث. اتأكد من النت وجرب تاني'); }); }
    function manifest(dir) {
      var m = fs.readFileSync(path.join(dir, 'CSXS', 'manifest.xml'), 'utf8'), id = m.match(/ExtensionBundleId="([^"]+)"/), v = m.match(/ExtensionBundleVersion="([^"]+)"/);
      return { id: id && id[1], v: v && v[1] };
    }
    function files(dir, rel) {
      var out = []; rel = rel || '';
      fs.readdirSync(path.join(dir, rel)).forEach(function (n) {
        var r = rel ? path.join(rel, n) : n, st = fs.lstatSync(path.join(dir, r));
        if (st.isSymbolicLink()) throw new Error('ملف التحديث فيه اختصار غريب: ' + r);
        if (st.isDirectory()) out = out.concat(files(dir, r)); else out.push(r);
      });
      return out;
    }
    function put(from, to, list) { list.forEach(function (f) { var t = path.join(to, f); fs.mkdirSync(path.dirname(t), { recursive: true }); fs.copyFileSync(path.join(from, f), t); }); }
    function wipe(dir) { try { fs.rmSync(dir, { recursive: true, force: true }); } catch (e) {} }
    function swap(from, keep) {
      var fresh = files(from), old = files(EXT);
      try {
        put(from, EXT, fresh);
        old.forEach(function (f) { if (fresh.indexOf(f) < 0) fs.unlinkSync(path.join(EXT, f)); });
      } catch (e) {
        put(keep, EXT, files(keep));
        throw new Error('التحديث متكملش، ورجّعت النسخة اللي كانت شغالة: ' + e.message);
      }
    }
    function backup() {
      var v = manifest(EXT).v, tmp = PREV + '.new'; wipe(tmp); put(EXT, tmp, files(EXT)); wipe(PREV); fs.renameSync(tmp, PREV); return v;
    }
    function tmpDir() { return fs.mkdtempSync(path.join(os.tmpdir(), 'dzrt-up-')); }
    function current() { return manifest(EXT).v; }
    function check() {
      var d = tmpDir(), f = path.join(d, 'latest.json');
      return get('latest.json', f, 40000).then(function () {
        var j = JSON.parse(fs.readFileSync(f, 'utf8')); wipe(d);
        if (!/^\d+\.\d+\.\d+$/.test(j.version) || !/^[0-9a-f]{64}$/.test(j.sha256)) throw new Error('رد غريب من صفحة التحديث');
        return { version: j.version, sha256: j.sha256, notes: String(j.notes || '').slice(0, 400), current: current(), isNew: newer(j.version, current()) };
      }).then(null, function (e) { wipe(d); throw e; });
    }
    function install(info) {
      if (fs.lstatSync(EXT).isSymbolicLink()) return Promise.reject(new Error('فولدر البانل اختصار، مش هحدّث عليه'));
      if (manifest(EXT).id !== ID) return Promise.reject(new Error('ده مش فولدر نسخة الناس، مش هحدّث عليه'));
      var d = tmpDir(), zip = path.join(d, 'panel.zip'), un = path.join(d, 'x');
      return get('DZRT-panel.zip', zip, 300000).then(function () {
        if (crypto.createHash('sha256').update(fs.readFileSync(zip)).digest('hex') !== info.sha256) throw new Error('الملف نزل ناقص، محدّثتش حاجة. جرب تاني');
        fs.mkdirSync(un);
        return PL.win ? run(path.join((process.env.SystemRoot || 'C:\\Windows'), 'System32', 'tar.exe'), ['-xf', zip, '-C', un]) : run('/usr/bin/unzip', ['-q', zip, '-d', un]);
      }).then(function () {
        var src = path.join(un, 'DZRT'), m = manifest(src);
        if (m.id !== ID || m.v !== info.version) throw new Error('ملف التحديث مش مطابق، محدّثتش حاجة');
        backup(); swap(src, PREV); wipe(d); return m.v;
      }).then(null, function (e) { wipe(d); throw e; });
    }
    function previous() { try { var m = manifest(PREV); return m.id === ID ? m.v : ''; } catch (e) { return ''; } }
    function rollback() {
      var v = previous(); if (!v) throw new Error('مفيش نسخة قديمة محفوظة');
      var t = tmpDir(), a = path.join(t, 'prev'), b = path.join(t, 'now');
      try { put(PREV, a, files(PREV)); put(EXT, b, files(EXT)); swap(a, b); wipe(PREV); put(b, PREV, files(b)); } finally { wipe(t); }
      return v;
    }
    return { check: check, install: install, previous: previous, rollback: rollback, current: current };
  }
  if (typeof document === 'undefined') { module.exports = { make: make, newer: newer }; return; }
  var req = root.cep_node && root.cep_node.require, PL = root.AJPlat, H = root.AJHost, $ = function (id) { return document.getElementById(id); };
  if (!req || !PL || !H || !H.available || !$('upBox')) return;
  var U = make(req, PL, { ext: PL.path.normalize(PL.fromURL(root.__adobe_cep__.getSystemPath('extension'))) }), found = null, busy = false;
  function say(t, c) { $('upSt').textContent = t; $('upSt').className = 'hint ' + (c || 'dim'); }
  function ui() {
    $('upVer').textContent = U.current(); $('upBar').classList.toggle('hidden', !found);
    if (found) { $('upBarTx').textContent = 'فيه تحديث ' + found.version; $('upBarNote').textContent = found.notes; }
    $('upGo').classList.toggle('hidden', !found); var p = U.previous(); $('upBack').classList.toggle('hidden', !p); $('upBack').textContent = 'رجّع النسخة ' + p;
  }
  function check(quiet) {
    if (busy) return; if (!quiet) say('بشوف آخر نسخة...');
    U.check().then(function (i) { found = i.isNew ? i : null; say(found ? 'فيه نسخة جديدة: ' + i.version : 'انت على آخر نسخة', found ? '' : 'dim'); ui(); }, function (e) { if (!quiet) say(e.message, 'warnTx'); });
  }
  function lock(on) { busy = on; ['upGo', 'upBarGo', 'upCheck', 'upBack'].forEach(function (id) { $(id).disabled = on; }); }
  function reload(v) { say('تم، النسخة ' + v + '. بفتح البانل من جديد...'); $('upBarTx').textContent = 'تم، بفتح البانل من جديد...'; setTimeout(function () { location.reload(); }, 900); }
  function go() {
    if (busy || !found) return; lock(true); say('بنزّل التحديث...'); $('upBarTx').textContent = 'بنزّل التحديث...';
    U.install(found).then(reload, function (e) { lock(false); ui(); say(e.message, 'warnTx'); $('upBarTx').textContent = e.message; });
  }
  $('upGo').onclick = $('upBarGo').onclick = go;
  $('upCheck').onclick = function () { check(false); };
  $('upBack').onclick = function () { if (busy) return; lock(true); try { reload(U.rollback()); } catch (e) { lock(false); say(e.message, 'warnTx'); } };
  ui(); setTimeout(function () { check(true); }, 2500);
})(typeof window !== 'undefined' ? window : globalThis);
