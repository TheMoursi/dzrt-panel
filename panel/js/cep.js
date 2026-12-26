/* DZRT - AJA 1.0.7 */
(function () {
  'use strict';
  var cep = window.__adobe_cep__;
  var ready = new Promise(function (res) {
    if (!cep) return res();
    try {
      var ext = (window.AJPlat ? window.AJPlat.fromURL(cep.getSystemPath('extension')) : decodeURIComponent(String(cep.getSystemPath('extension')).replace(/^file:\/\//, '')));
      cep.evalScript('$.evalFile(' + JSON.stringify(ext + '/jsx/host.jsx') + ')', function () { res(); });
    } catch (e) { res(); }
  });
  var KEYS = (function () {
    function mac(full) {
      var keys = [], nav = [123, 124, 125, 126, 115, 119, 116, 121], edit = [51, 117, 48, 36, 76, 53], cmd = [0, 8, 9, 7, 6, 16, 4], i;
      var M = [{}, { shiftKey: true }, { altKey: true }, { altKey: true, shiftKey: true }, { metaKey: true }, { metaKey: true, shiftKey: true }, { metaKey: true, altKey: true }];
      function add(k, mods) { mods.forEach(function (m) { var o = { keyCode: k }; for (var q in m) o[q] = m[q]; keys.push(o); }); }
      nav.forEach(function (k) { add(k, M); });
      edit.forEach(function (k) { add(k, [M[0], M[1], M[2], M[4]]); });
      cmd.forEach(function (k) { add(k, [M[4], M[5]]); });
      if (full) {
        for (i = 0; i <= 50; i++) if (nav.indexOf(i) < 0 && edit.indexOf(i) < 0) add(i, [M[0], M[1], M[2], M[3]]);
        [49].forEach(function (k) { add(k, [M[4]]); });
        for (i = 65; i <= 92; i++) add(i, [M[0], M[1]]);
        for (i = 0; i <= 50; i++) if (cmd.indexOf(i) < 0) add(i, [M[4]]);
      }
      return keys;
    }
    function win(full) {
      var keys = [], i, base = [37, 38, 39, 40, 36, 35, 33, 34, 8, 46, 13, 9];
      function add(k, mods) { mods.forEach(function (m) { var o = { keyCode: k }; for (var q in m) o[q] = m[q]; keys.push(o); }); }
      var M = [{}, { shiftKey: true }, { ctrlKey: true }, { ctrlKey: true, shiftKey: true }, { altKey: true }];
      base.forEach(function (k) { add(k, M); });
      [65, 67, 86, 88, 90, 89, 72].forEach(function (k) { add(k, [M[2], M[3]]); });
      if (full) { add(32, M); for (i = 48; i <= 90; i++) add(i, [M[0], M[1], M[4]]); for (i = 96; i <= 111; i++) add(i, [M[0]]); for (i = 186; i <= 222; i++) add(i, [M[0], M[1]]); }
      return keys;
    }
    return { mac: mac, win: win };
  })();
  function editable(el) {
    if (!el) return false;
    if (el.isContentEditable) return true;
    if (el.tagName === 'TEXTAREA') return !el.readOnly && !el.disabled;
    if (el.tagName !== 'INPUT') return false;
    return !el.readOnly && !el.disabled && !/^(checkbox|radio|button|submit|reset|range|color|file|image)$/i.test(el.type || 'text');
  }
  var claimed = null;
  function claim(full, force) {
    if (!cep || !cep.registerKeyEventsInterest || (claimed === full && !force)) return;
    try { cep.registerKeyEventsInterest(JSON.stringify(window.AJPlat && window.AJPlat.win ? KEYS.win(full) : KEYS.mac(full))); claimed = full; } catch (e) {}
  }
  if (cep) {
    claim(false, true);
    document.addEventListener('focusin', function (e) { claim(editable(e.target), true); }, true);
    document.addEventListener('focusout', function () { setTimeout(function () { claim(editable(document.activeElement)); }, 0); }, true);
    window.addEventListener('focus', function () { claim(editable(document.activeElement), true); });
    document.addEventListener('mousedown', function (e) { if (editable(e.target)) claim(true, true); }, true);
  }
  var ARROWS = { 37: 'L', 39: 'R', 38: 'U', 40: 'D' }, down = {}, play = null;
  function rtl(el) { try { return getComputedStyle(el).direction === 'rtl'; } catch (e) { return false; } }
  function wordStep(v, i, dir) {
    var re = /[\s.,،:؛;!?؟"'()\-]/;
    if (dir > 0) { while (i < v.length && re.test(v[i])) i++; while (i < v.length && !re.test(v[i])) i++; }
    else { while (i > 0 && re.test(v[i - 1])) i--; while (i > 0 && !re.test(v[i - 1])) i--; }
    return i;
  }
  function moveCaret(el, k, e) {
    var v = el.value || '', a = el.selectionStart, b = el.selectionEnd, back = el.selectionDirection === 'backward', head = back ? a : b, anchor = back ? b : a, i = head;
    if (k === 'L' || k === 'R') {
      var fwd = (k === 'L') === rtl(el) ? 1 : -1;
      if (!e.shiftKey && a !== b && !e.altKey && !e.metaKey) i = fwd > 0 ? b : a;
      else if (e.metaKey) { var ls = v.lastIndexOf('\n', head - 1) + 1, le = v.indexOf('\n', head); if (le < 0) le = v.length; i = fwd > 0 ? le : ls; }
      else if (e.altKey) i = wordStep(v, head, fwd);
      else i = Math.max(0, Math.min(v.length, head + fwd));
    } else {
      var up = k === 'U';
      if (el.tagName !== 'TEXTAREA' || e.metaKey) i = up ? 0 : v.length;
      else {
        var s0 = v.lastIndexOf('\n', head - 1) + 1, col = head - s0;
        if (up) { if (s0 === 0) i = 0; else { var p0 = v.lastIndexOf('\n', s0 - 2) + 1; i = Math.min(p0 + col, s0 - 1); } }
        else { var e0 = v.indexOf('\n', head); if (e0 < 0) i = v.length; else { var n0 = e0 + 1, n1 = v.indexOf('\n', n0); if (n1 < 0) n1 = v.length; i = Math.min(n0 + col, n1); } }
      }
    }
    if (e.shiftKey) { if (i < anchor) el.setSelectionRange(i, anchor, 'backward'); else el.setSelectionRange(anchor, i, 'forward'); }
    else el.setSelectionRange(i, i);
  }
  function host(code, cb) { try { cep.evalScript(code, function (r) { if (cb) cb(r); }); } catch (e) {} }
  function savePlay() { host('(function(){try{var s=app.project.activeSequence;return s?String(s.getPlayerPosition().ticks):"";}catch(e){return "";}})()', function (r) { if (/^\d+$/.test(String(r))) play = String(r); }); }
  function restorePlay() {
    if (!play) return;
    host('(function(){try{var s=app.project.activeSequence;if(s)s.setPlayerPosition("' + play + '");return "ok";}catch(e){return "";}})()');
  }
  function macArrowFix() {
    if (!cep || (window.AJPlat && window.AJPlat.win)) return false;
    document.addEventListener('focusin', function (e) { if (editable(e.target)) savePlay(); }, true);
    document.addEventListener('keydown', function (e) { if (ARROWS[e.keyCode]) down[e.keyCode] = Date.now(); }, true);
    document.addEventListener('keyup', function (e) {
      var k = ARROWS[e.keyCode], el = document.activeElement;
      if (!k || !editable(el) || el.isContentEditable || typeof el.selectionStart !== 'number') return;
      if (down[e.keyCode] && Date.now() - down[e.keyCode] < 2000) { down[e.keyCode] = 0; return; }
      moveCaret(el, k, e); restorePlay();
    }, true);
    return true;
  }
  var arrowFix = macArrowFix();
  window.AJKeys = { mac: KEYS.mac, win: KEYS.win, editable: editable, claimed: function () { return claimed; }, moveCaret: moveCaret, arrowFix: function () { return arrowFix; } };
  window.AJHost = {
    available: !!cep,
    call: function (fn, arg) {
      return ready.then(function () { return new Promise(function (resolve, reject) {
        if (!cep) return reject(new Error('البانل مش شغال جوا بريمير'));
        var script = arg === undefined ? fn + '()' : fn + '("' + encodeURIComponent(JSON.stringify(arg)) + '")';
        cep.evalScript(script, function (res) {
          if (res === 'EvalScript error.') return reject(new Error('خطأ في سكريبت بريمير'));
          try { resolve(JSON.parse(res)); } catch (e) { reject(new Error('رد غير متوقع: ' + res)); }
        });
      }); });
    },
    openURL: function (url) {
      try { if (window.cep && window.cep.util) return window.cep.util.openURLInDefaultBrowser(url); } catch (e) {}
      try { window.AJPlat.open(url); } catch (e) {}
    },
    chooseFiles: function () {
      if (!(window.cep && window.cep.fs)) return [];
      var r = window.cep.fs.showOpenDialogEx ? window.cep.fs.showOpenDialogEx(true, false, 'اختار الفيديوهات', '', ['mp4', 'mov', 'mxf', 'm4v', 'mkv', 'webm'])
        : window.cep.fs.showOpenDialog(true, false, 'اختار الفيديوهات', '', ['mp4', 'mov', 'mxf', 'm4v', 'mkv', 'webm']);
      return ((r && r.data) || []).map(function (f) { return window.AJPlat ? window.AJPlat.native(f) : f; });
    }
  };
})();
