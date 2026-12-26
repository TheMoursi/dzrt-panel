/* DZRT - AJA 1.0.7 */
(function (root) {
  'use strict';
  function make(req, o) {
    o = o || {};
    var os = req('os'), fs = req('fs'), cp = req('child_process');
    var win = (o.platform || (typeof process !== 'undefined' && process.platform) || os.platform()) === 'win32';
    var path = win ? req('path').win32 : req('path');
    var E = o.env || (typeof process !== 'undefined' ? process.env : {}), home = o.home || os.homedir();
    var APPDIR = win ? path.join(E.APPDATA || path.join(home, 'AppData', 'Roaming'), 'DZRT') : path.join(home, 'Library', 'Application Support', 'DZRT');
    var DIRS = win ? [APPDIR] : ['/opt/homebrew/bin', '/usr/local/bin', '/usr/bin', '/bin', APPDIR, path.join(home, 'bin'), path.join(home, '.local', 'bin')];
    var SYS = win ? path.join(E.SystemRoot || E.windir || 'C:\\Windows', 'System32') : '';
    function exists(p) { try { return !!p && fs.existsSync(p); } catch (e) { return false; } }
    function env() {
      var e = {}, p = '';
      Object.keys(E).forEach(function (k) { if (/^path$/i.test(k)) p = E[k]; else e[k] = E[k]; });
      e.PATH = DIRS.concat(String(p || '').split(win ? ';' : ':')).filter(Boolean).join(win ? ';' : ':');
      if (win) { e.PYTHONUTF8 = '1'; e.PYTHONIOENCODING = 'utf-8'; }
      return e;
    }
    function findBin(names, custom) {
      if (custom && exists(custom)) return custom;
      for (var i = 0; i < DIRS.length; i++) for (var j = 0; j < names.length; j++) {
        var p = path.join(DIRS[i], names[j] + (win ? '.exe' : ''));
        if (exists(p)) return p;
      }
      return null;
    }
    function ffmpeg() { var own = path.join(APPDIR, win ? 'ffmpeg.exe' : 'ffmpeg'); return exists(own) ? own : findBin(['ffmpeg'], null); }
    function fromURL(u) {
      var p = decodeURIComponent(String(u || '').replace(/^file:\/\//, ''));
      return win ? p.replace(/^\/+(?=[A-Za-z]:)/, '') : p;
    }
    function open(target, cb) {
      var isURL = /^[a-z][a-z0-9+.\-]{1,}:/i.test(target);
      if (win) cp.execFile(path.join(SYS, 'rundll32.exe'), ['url.dll,FileProtocolHandler', isURL ? target : path.normalize(target)], { windowsHide: true }, function (e) { if (cb) cb(e || null); });
      else cp.execFile('/usr/bin/open', [target], function (e) { if (cb) cb(e || null); });
    }
    return {
      win: win, path: path, home: home, appDir: APPDIR, env: env, findBin: findBin, ffmpeg: ffmpeg, fromURL: fromURL, open: open, exists: exists,
      curl: win ? path.join(SYS, 'curl.exe') : '/usr/bin/curl',
      ytdlpURL: 'https://github.com/yt-dlp/yt-dlp/releases/latest/download/' + (win ? 'yt-dlp.exe' : 'yt-dlp_macos'),
      ytdlpFile: path.join(APPDIR, win ? 'yt-dlp.exe' : 'yt-dlp'),
      whisper: win ? path.join(APPDIR, 'whisper', 'whisper-cli.exe') : path.join(APPDIR, 'whisper-cli'),
      venvPy: function (name) { return win ? path.join(APPDIR, name, 'Scripts', 'python.exe') : path.join(APPDIR, name, 'bin', 'python'); },
      isAbs: function (l) { return win ? /^([A-Za-z]:[\\\/]|\\\\)/.test(l) : l.charAt(0) === '/'; },
      native: function (p) { return win ? path.normalize(String(p)) : p; },
      installer: win ? 'install-windows.bat' : 'install.command'
    };
  }
  var req = (root.cep_node && root.cep_node.require) || (typeof require !== 'undefined' ? require : null);
  root.AJPlat = null;
  if (req) { try { root.AJPlat = make(req); } catch (e) {} }
  root.AJBase = function (p) { return String(p).split(/[\\\/]/).pop(); };
  if (typeof module !== 'undefined' && module.exports) module.exports = { make: make, plat: root.AJPlat };
})(typeof window !== 'undefined' ? window : globalThis);
