/* DZRT - AJA 1.0.7 */
var AJ = AJ || {};
AJ.str = function (v) {
  if (typeof JSON !== 'undefined' && JSON.stringify) return JSON.stringify(v);
  var t = typeof v;
  if (v === null || v === undefined) return 'null';
  if (t === 'number' || t === 'boolean') return String(v);
  if (t === 'string') {
    return '"' + v.replace(/[\\"\u0000-\u001f]/g, function (c) {
      var m = { '"': '\\"', '\\': '\\\\', '\n': '\\n', '\r': '\\r', '\t': '\\t' };
      return m[c] || ('\\u' + ('0000' + c.charCodeAt(0).toString(16)).slice(-4));
    }) + '"';
  }
  if (v instanceof Array) {
    var a = [];
    for (var i = 0; i < v.length; i++) a.push(AJ.str(v[i]));
    return '[' + a.join(',') + ']';
  }
  var o = [];
  for (var k in v) if (v.hasOwnProperty(k)) o.push(AJ.str(String(k)) + ':' + AJ.str(v[k]));
  return '{' + o.join(',') + '}';
};
AJ.parse = function (s) {
  if (typeof JSON !== 'undefined' && JSON.parse) return JSON.parse(s);
  return eval('(' + s + ')');
};
AJ.arg = function (enc) { return AJ.parse(decodeURIComponent(enc)); };
AJ.secs = function (s) { var t = new Time(); t.seconds = s; return t; };
AJ.LOCK = null;
AJ.seq = function () {
  var s = app.project.activeSequence, L = AJ.LOCK;
  if (L) {
    if (String(app.project.path) !== L.proj) throw new Error('🔒 البروجكت المفتوح دلوقتي «' + app.project.name + '» مش «' + L.projName + '». مش هلمس بروجكت تاني: رجّع «' + L.projName + '» وافتح «' + L.name + '» وكمّل');
    if (!s || s.sequenceID !== L.id) throw new Error('🔒 السيكونس المفتوحة مش «' + L.name + '». مش هلمس سيكونس تانية: افتح «' + L.name + '» وكمّل');
  }
  if (!s) throw new Error('مفيش سيكونس مفتوحة. افتح سيكونس الفيديو الخام الأول.');
  return s;
};
AJ.anySeq = function () { var s = app.project.activeSequence; if (!s) throw new Error('مفيش سيكونس مفتوحة'); return s; };
function ajLock(enc) {
  try {
    var a = AJ.arg(enc) || {};
    if (!a.id) { AJ.LOCK = null; return AJ.str({ ok: true, locked: false }); }
    var s = app.project.activeSequence;
    if (!s || s.sequenceID !== a.id) throw new Error('السيكونس المفتوحة مش «' + (a.name || '') + '»، مقفلتش عليها');
    AJ.LOCK = { proj: String(app.project.path), projName: String(app.project.name), id: a.id, name: String(a.name || s.name) };
    return AJ.str({ ok: true, locked: true, project: AJ.LOCK.projName });
  } catch (e) { return AJ.str({ ok: false, error: String(e.message || e) }); }
}
AJ.clips = function (track) {
  var a = [];
  if (!track) return a;
  for (var i = 0; i < track.clips.numItems; i++) a.push(track.clips[i]);
  a.sort(function (x, y) { return x.start.seconds - y.start.seconds; });
  return a;
};
AJ.range = function (seq, useInOut) {
  var r = { a: 0, b: 1e9, inout: false };
  if (!useInOut) return r;
  var i = 0, o = 0;
  try { i = seq.getInPointAsTime().seconds; o = seq.getOutPointAsTime().seconds; }
  catch (e) { try { i = Number(seq.getInPoint()); o = Number(seq.getOutPoint()); } catch (e2) {} }
  if (o > i + 0.01) { r.a = i; r.b = o; r.inout = true; }
  return r;
};
AJ.inRange = function (clips, r) {
  var out = [];
  for (var i = 0; i < clips.length; i++)
    if (clips[i].start.seconds < r.b - 0.01 && clips[i].end.seconds > r.a + 0.01) out.push(clips[i]);
  return out;
};
AJ.byName = function (seq, R, re) {
  var out = [];
  for (var t = 0; t < seq.videoTracks.numTracks; t++) {
    var cl = AJ.inRange(AJ.clips(seq.videoTracks[t]), R);
    for (var i = 0; i < cl.length; i++) if (re.test(String(cl[i].name))) out.push(cl[i]);
  }
  out.sort(function (x, y) { return x.start.seconds - y.start.seconds; });
  return out;
};
AJ.vtrack = function (seq, n) { return n >= 1 && n <= seq.videoTracks.numTracks ? seq.videoTracks[n - 1] : null; };
AJ.params = function (clip) {
  var comp = null;
  try { comp = clip.getMGTComponent(); } catch (e) {}
  if (!comp) return null;
  var out = [];
  for (var i = 0; i < comp.properties.numItems; i++) {
    var p = comp.properties[i], v = null, kind = 'other';
    try { v = p.getValue(); } catch (e) {}
    if (typeof v === 'string' && v.indexOf('{') === 0 && v.indexOf('textEditValue') > -1) kind = 'text';
    else if (typeof v === 'boolean') kind = 'check';
    else if (typeof v === 'number') kind = 'number';
    out.push({ p: p, name: p.displayName, kind: kind, value: v });
  }
  return out;
};
AJ.trimName = function (s) { return String(s || '').replace(/^\s+|\s+$/g, ''); };
AJ.find = function (params, kind, names) {
  for (var n = 0; n < names.length; n++)
    for (var i = 0; i < params.length; i++)
      if (params[i].kind === kind && AJ.trimName(params[i].name) === names[n]) return params[i];
  return null;
};
AJ.ofKind = function (params, kind) {
  var a = [];
  for (var i = 0; i < params.length; i++) if (params[i].kind === kind) a.push(params[i]);
  return a;
};
AJ.setText = function (pp, text, size) {
  var d = AJ.parse(pp.p.getValue());
  d.textEditValue = text;
  if (size && d.fontSizeEditValue && d.fontSizeEditValue[0] !== size) { d.fontSizeEditValue = [size]; d.capPropFontSizeEdit = true; }
  if (d.fontTextRunLength) d.fontTextRunLength = [text.length];
  pp.p.setValue(AJ.str(d), true);
};
AJ.textOf = function (pp) {
  try { return AJ.parse(pp.p.getValue()).textEditValue; } catch (e) { return ''; }
};
function ajInfo() {
  try {
    var seq = app.project.activeSequence;
    var info = { ok: true, project: app.project.path, seq: seq ? seq.name : null, tracks: [] };
    if (seq) {
      for (var t = 0; t < seq.videoTracks.numTracks; t++) {
        var cl = AJ.clips(seq.videoTracks[t]), names = [];
        for (var i = 0; i < cl.length; i++) names.push(cl[i].name);
        info.tracks.push({ n: t + 1, clips: names });
      }
    }
    return AJ.str(info);
  } catch (e) { return AJ.str({ ok: false, error: String(e.message || e) }); }
}
function ajInspect(enc) {
  try {
    var a = AJ.arg(enc), seq = AJ.seq(), res = [];
    for (var k = 0; k < a.tracks.length; k++) {
      var cl = AJ.clips(AJ.vtrack(seq, a.tracks[k]));
      for (var i = 0; i < cl.length; i++) {
        var ps = AJ.params(cl[i]), list = [];
        if (ps) for (var j = 0; j < ps.length; j++) {
          var v = ps[j].kind === 'text' ? AJ.textOf(ps[j]) : ps[j].value;
          list.push({ name: ps[j].name, kind: ps[j].kind, value: v });
        }
        res.push({ track: a.tracks[k], clip: cl[i].name, disabled: cl[i].disabled, params: list });
      }
    }
    return AJ.str({ ok: true, items: res });
  } catch (e) { return AJ.str({ ok: false, error: String(e.message || e) }); }
}
AJ.NO_TITLE_START = 1.8;
AJ.startEarly = function (titleClip, name, infos, log) {
  var to = titleClip.start.seconds + AJ.NO_TITLE_START, gap = titleClip.end.seconds;
  function waiting(c) { return c && !c.disabled && c.start.seconds > to + 0.02 && Math.abs(c.start.seconds - gap) < 0.5; }
  function at(c) { return Math.abs(c.start.seconds - to) < 0.02; }
  function say(c) { log.push(at(c) ? '⏱ ' + c.name + ': بيبدأ من ' + AJ.NO_TITLE_START + 's (مفيش عنوان)' : '⚠️ ' + c.name + ': مقدرتش أقدّمه، ابدأه بإيدك من ' + to.toFixed(1) + 's'); }
  if (waiting(name)) {
    try { for (var k = 0; k < 2 && !at(name); k++) name.move(AJ.secs(to - name.start.seconds)); } catch (e) {}
    say(name);
  }
  for (var i = 0; i < infos.length; i++) if (waiting(infos[i])) {
    var end = infos[i].end.seconds;
    try { infos[i].start = AJ.secs(to); if (Math.abs(infos[i].end.seconds - end) > 0.02) infos[i].end = AJ.secs(end); } catch (e2) {}
    say(infos[i]);
  }
};
function ajApply(enc) {
  var log = [];
  try {
    var a = AJ.arg(enc), seq = AJ.seq(), cfg = a.cfg, base = cfg.dropdownBase || 0, R = AJ.range(seq, a.useInOut);
    if (a.useInOut && !R.inout) log.push('⚠️ مفيش In/Out متحدد، هشتغل على السيكونس كلها');
    function setLines(clip, lines, isFixed, location, size) {
      var ps = AJ.params(clip);
      if (!ps) { log.push('⚠️ ' + clip.name + ': مش موجرت'); return; }
      var texts = AJ.ofKind(ps, 'text');
      var lineParams = [];
      for (var i = 1; i <= 3; i++) lineParams.push(AJ.find(ps, 'text', ['سطر ' + i, 'سطر' + i]));
      if (!lineParams[0]) {
        var off = isFixed ? texts.length - 3 : 0;
        for (var j = 0; j < 3; j++) lineParams[j] = texts[off + j] || null;
      }
      for (var l = 0; l < 3; l++) {
        if (lineParams[l] && lines[l] !== undefined && lines[l] !== '') AJ.setText(lineParams[l], lines[l], size);
      }
      var cnt = AJ.find(ps, 'number', ['عدد الأسطر', 'عدد الاسطر']);
      if (cnt) cnt.p.setValue(lines.length - 1 + base, true);
      else log.push('⚠️ ' + clip.name + ': مش لاقي "عدد الأسطر"');
      if (isFixed && location !== null) {
        var locP = null;
        for (var t = 0; t < texts.length; t++) {
          var isLine = false;
          for (var q = 0; q < 3; q++) if (lineParams[q] === texts[t]) isLine = true;
          if (!isLine) { locP = texts[t]; break; }
        }
        var locChk = AJ.find(ps, 'check', ['الموقع', 'اللوكيشن']);
        if (location) {
          if (locP) AJ.setText(locP, location); else log.push('⚠️ مش لاقي خانة الموقع');
          if (locChk) locChk.p.setValue(true, true);
        } else if (locChk) {
          locChk.p.setValue(false, true);
        }
      }
      log.push('✅ ' + clip.name + ': ' + lines.length + ' أسطر');
    }
    var tempClip = AJ.byName(seq, R, /RAW\s*Title\s*1|Title\s*1/i)[0] || null;
    var fixedClip = AJ.byName(seq, R, /Title\s*2/i)[0] || null;
    if (!tempClip || !fixedClip) {
      var v6 = AJ.inRange(AJ.clips(AJ.vtrack(seq, cfg.titleTrack)), R);
      if (!tempClip && v6.length) tempClip = v6[0];
      if (!fixedClip && v6.length > 1) fixedClip = v6[v6.length - 1];
    }
    if (a.temp && tempClip) { tempClip.disabled = false; setLines(tempClip, a.temp.lines, false, '', Math.round(60 * (a.temp.ratio || 1))); if (a.temp.ratio) log.push('🔡 العنوان المؤقت طويل: خطه اتصغّر من 60 لـ ' + Math.round(60 * a.temp.ratio) + ' عشان يدخل الصندوق كامل'); }
    else if (a.temp) log.push('⚠️ مش لاقي موجرت العنوان المؤقت');
    else if (tempClip && a.disableEmptyTitle) { tempClip.disabled = true; log.push('⛔ ' + tempClip.name + ': اتعمله Disable (مفيش عنوان)'); }
    if (a.fixed && fixedClip) {
      setLines(fixedClip, a.fixed.lines, true, a.fixed.location);
      var restT2 = AJ.byName(seq, R, /Title\s*2/i), endT2 = fixedClip.end.seconds;
      for (var rt = 0; rt < restT2.length; rt++) if (restT2[rt].name === fixedClip.name && Math.abs(restT2[rt].start.seconds - endT2) < 0.02) { setLines(restT2[rt], a.fixed.lines, true, null); endT2 = restT2[rt].end.seconds; }
    }
    else if (a.fixed) log.push('⚠️ مش لاقي موجرت العنوان المثبت');
    var nm = a.mode === 'quote' ? AJ.byName(seq, R, /AJ\s*-\s*Name/i) : [];
    for (var ni = 0; ni < nm.length; ni++) {
      if (!a.speaker || !a.speaker.name) { nm[ni].disabled = true; log.push('⛔ ' + nm[ni].name + ': اتعمله Disable (مفيش اسم)'); continue; }
      nm[ni].disabled = false;
      var pn = AJ.params(nm[ni]);
      if (!pn) continue;
      var tx = AJ.ofKind(pn, 'text');
      var pName = AJ.find(pn, 'text', ['الإسم', 'الاسم', 'اسم']) || tx[0];
      var pTitle = AJ.find(pn, 'text', ['الصفة', 'الصفه', 'التايتل', 'المنصب']) || (tx[1] !== pName ? tx[1] : null);
      var who = a.speaker.all && a.speaker.all[ni] ? a.speaker.all[ni] : a.speaker;
      if (pName) AJ.setText(pName, who.name);
      if (pTitle) AJ.setText(pTitle, who.title || '');
      log.push('✅ ' + nm[ni].name + ': ' + who.name + (who.title ? ' / ' + who.title : ''));
    }
    var src = AJ.byName(seq, R, /AJ\s*-\s*Source/i);
    if (!src.length) src = AJ.inRange(AJ.clips(AJ.vtrack(seq, cfg.sourceTrack)), R);
    for (var s = 0; s < src.length; s++) {
      if (!a.source) { src[s].disabled = true; log.push('⛔ ' + src[s].name + ': اتعمله Disable (مفيش مصدر)'); continue; }
      src[s].disabled = false;
      var ps = AJ.params(src[s]);
      if (!ps) continue;
      var icon = AJ.find(ps, 'number', ['الأيقونة', 'الايقونة', 'ايقونة', 'أيقونة']) || AJ.ofKind(ps, 'number')[0];
      if (icon && a.source.iconIndex >= 0) icon.p.setValue(a.source.iconIndex + base, true);
      var txt = AJ.find(ps, 'text', ['المصدر', 'مصدر']) || AJ.ofKind(ps, 'text')[0];
      if (txt) AJ.setText(txt, a.source.handle);
      log.push('✅ ' + src[s].name + ': ' + a.source.icon + ' / ' + a.source.handle);
    }
    var dt = AJ.byName(seq, R, /Location\s*Date/i);
    if (!dt.length) dt = AJ.inRange(AJ.clips(AJ.vtrack(seq, cfg.dateTrack)), R);
    var locInDate = a.mode === 'quote' && !a.date && !!a.location;
    for (var d = 0; d < dt.length; d++) {
      if (locInDate) {
        dt[d].disabled = false;
        var pl = AJ.params(dt[d]);
        if (!pl) continue;
        var li = AJ.find(pl, 'number', ['الأيقونة', 'الايقونة', 'أيقونة', 'ايقونة', 'النوع']);
        if (li) li.p.setValue((cfg.infoLocIdx === undefined ? 0 : cfg.infoLocIdx) + base, true);
        var lt = AJ.find(pl, 'text', ['نص', 'التاريخ']) || AJ.ofKind(pl, 'text')[0];
        if (lt) AJ.setText(lt, a.location);
        log.push('✅ ' + dt[d].name + ': 📍 ' + a.location + ' (مكان التاريخ)');
        continue;
      }
      if (!a.date) { dt[d].disabled = true; log.push('⛔ ' + dt[d].name + ': اتعمله Disable (مفيش تاريخ)'); continue; }
      dt[d].disabled = false;
      var pd = AJ.params(dt[d]);
      if (!pd) continue;
      var di = AJ.find(pd, 'number', ['الأيقونة', 'الايقونة', 'أيقونة', 'ايقونة', 'النوع']);
      if (di) di.p.setValue((cfg.dateIconIdx === undefined ? 1 : cfg.dateIconIdx) + base, true);
      var tp = AJ.find(pd, 'text', ['نص', 'التاريخ']) || AJ.ofKind(pd, 'text')[0];
      if (tp) AJ.setText(tp, a.date);
      log.push('✅ ' + dt[d].name + ': ' + a.date);
    }
    if (a.mode === 'quote') {
      var inf = AJ.byName(seq, R, /Info\s*Date/i);
      if (!inf.length) log.push('⚠️ مش لاقي موجرت AJ - Info Date للموقع');
      for (var f = 0; f < inf.length; f++) {
        if (!a.location) { inf[f].disabled = true; log.push('⛔ ' + inf[f].name + ': اتعمله Disable (مفيش موقع)'); continue; }
        if (locInDate) { inf[f].disabled = true; log.push('⛔ ' + inf[f].name + ': اتعمله Disable (الموقع راح مكان التاريخ)'); continue; }
        inf[f].disabled = false;
        var pi = AJ.params(inf[f]);
        if (!pi) continue;
        var dd = AJ.find(pi, 'number', ['الأيقونة', 'الايقونة', 'أيقونة', 'ايقونة', 'النوع']) || AJ.ofKind(pi, 'number')[0];
        if (dd) dd.p.setValue((cfg.infoLocIdx === undefined ? 0 : cfg.infoLocIdx) + base, true);
        else log.push('⚠️ ' + inf[f].name + ': مش لاقي الدروب داون');
        var ti = AJ.find(pi, 'text', ['النص', 'نص', 'الموقع']) || AJ.ofKind(pi, 'text')[0];
        if (ti) AJ.setText(ti, a.location);
        log.push('✅ ' + inf[f].name + ': 📍 ' + a.location);
      }
    }
    if (a.mode === 'quote' && !a.temp && a.disableEmptyTitle && tempClip) AJ.startEarly(tempClip, nm[0], dt.slice(0, 1).concat((inf || []).slice(0, 1)), log);
    return AJ.str({ ok: true, log: log });
  } catch (e) {
    log.push('❌ ' + String(e.message || e) + (e.line ? ' (سطر ' + e.line + ')' : ''));
    return AJ.str({ ok: false, log: log });
  }
}
function ajAddNames(enc) {
  var log = [];
  try {
    var a = AJ.arg(enc), seq = AJ.seq(), ti = -1, src = null;
    for (var t = 0; t < seq.videoTracks.numTracks && !src; t++) {
      var cl = AJ.clips(seq.videoTracks[t]);
      for (var i = 0; i < cl.length; i++) if (/AJ\s*-\s*Name/i.test(String(cl[i].name))) { src = cl[i]; ti = t; break; }
    }
    if (!src || !src.projectItem) throw new Error('مش لاقي موجرت AJ - Name');
    var tr = seq.videoTracks[ti], dur = src.end.seconds - src.start.seconds, seqEnd = 0, v1 = AJ.clips(seq.videoTracks[0]);
    for (var v = 0; v < v1.length; v++) seqEnd = Math.max(seqEnd, v1[v].end.seconds);
    for (var k = 0; k < a.items.length; k++) {
      var it = a.items[k], busy = AJ.inRange(AJ.clips(tr), { a: it.start, b: it.start + dur }), same = null;
      for (var b = 0; b < busy.length; b++) if (Math.abs(busy[b].start.seconds - it.start) < 0.05 && busy[b].nodeId !== src.nodeId) same = busy[b];
      if (!same && busy.length) { log.push('⚠️ ' + it.name + ': مكان الاسم مشغول على V' + (ti + 1) + '، حطه بإيدك عند ' + it.start.toFixed(1) + 's'); continue; }
      var c = same;
      if (!c) {
        tr.overwriteClip(src.projectItem, it.start);
        var now = AJ.clips(tr);
        for (var n = 0; n < now.length; n++) if (Math.abs(now[n].start.seconds - it.start) < 0.05) c = now[n];
      }
      var ps = c && AJ.params(c);
      if (!ps) { log.push('⚠️ ' + it.name + ': موجرت الاسم منزلش'); continue; }
      var en = it.start + dur; if (seqEnd && en > seqEnd) en = seqEnd;
      if (Math.abs(c.end.seconds - en) > 0.02) c.end = AJ.secs(en);
      var tx = AJ.ofKind(ps, 'text'), pn = AJ.find(ps, 'text', ['الإسم', 'الاسم', 'اسم']) || tx[0], pt = AJ.find(ps, 'text', ['الصفة', 'الصفه', 'التايتل', 'المنصب']) || (tx[1] !== pn ? tx[1] : null);
      var c0 = AJ.find(AJ.params(src), 'number', ['اللون']), c1 = AJ.find(ps, 'number', ['اللون']);
      if (c0 && c1) c1.p.setValue(c0.value, true);
      if (pn) AJ.setText(pn, it.name);
      if (pt) AJ.setText(pt, it.title || '');
      log.push('✅ AJ - Name @ ' + it.start.toFixed(2) + 's: ' + it.name + (it.title ? ' / ' + it.title : ''));
    }
    return AJ.str({ ok: true, log: log });
  } catch (e) { log.push('⚠️ اسم المتحدث التاني: ' + String(e.message || e)); return AJ.str({ ok: false, log: log }); }
}
function ajProjectDir() {
  try {
    var p = String(app.project.path).replace(/^\\\\\?\\/, '');
    return AJ.str({ ok: true, path: p });
  } catch (e) { return AJ.str({ ok: false, error: String(e) }); }
}
AJ.win = /windows/i.test(String($.os));
AJ.np = function (p) { p = String(p); return AJ.win ? p.replace(/^\\\\\?\\/, '').replace(/\//g, '\\').toLowerCase() : p; };
AJ.native = function (p) { p = String(p); return AJ.win ? p.replace(/\//g, '\\') : p; };
AJ.findItemByPath = function (root, path) {
  for (var i = 0; i < root.children.numItems; i++) {
    var it = root.children[i];
    if (it.type === ProjectItemType.BIN) {
      var r = AJ.findItemByPath(it, path);
      if (r) return r;
    } else {
      try { if (AJ.np(it.getMediaPath()) === AJ.np(path)) return it; } catch (e) {}
    }
  }
  return null;
};
AJ.fitGraphics = function (seq, R, newEnd, log) {
  var groups = [[seq.videoTracks, 1], [seq.audioTracks, 1]];
  var maxEnd = 0, all = [];
  for (var g = 0; g < groups.length; g++) {
    var tr = groups[g][0];
    for (var t = groups[g][1]; t < tr.numTracks; t++) {
      var cl = AJ.inRange(AJ.clips(tr[t]), R);
      for (var i = 0; i < cl.length; i++) { all.push(cl[i]); if (cl[i].end.seconds > maxEnd) maxEnd = cl[i].end.seconds; }
    }
  }
  var cut = 0, ext = 0, rem = 0, fail = 0;
  for (var k = 0; k < all.length; k++) {
    var c = all[k];
    try {
      if (c.start.seconds >= newEnd - 0.01) { c.remove(false, false); rem++; }
      else if (c.end.seconds > newEnd + 0.01) { c.end = AJ.secs(newEnd); cut++; }
      else if (newEnd > maxEnd && Math.abs(c.end.seconds - maxEnd) < 0.5) { c.end = AJ.secs(newEnd); ext++; }
    } catch (e) { fail++; }
  }
  for (var g2 = 0; g2 < 2; g2++) for (var t2 = 1; t2 < groups[g2][0].numTracks; t2++) {
    var trs = groups[g2][0][t2].transitions;
    for (var x = (trs ? trs.numItems : 0) - 1; x >= 0; x--)
      try {
        var ta = trs[x].start.seconds, tb = trs[x].end.seconds, cl = groups[g2][0][t2].clips, edge = false;
        for (var q = 0; q < cl.numItems; q++) { var ea = cl[q].start.seconds, eb = cl[q].end.seconds; if ((ea > ta - 0.05 && ea < tb + 0.05) || (eb > ta - 0.05 && eb < tb + 0.05)) edge = true; }
        if ((!edge || tb > newEnd + 0.05) && ta >= R.a && ta < R.b) trs[x].remove(false, false);
      } catch (e3) { fail++; }
  }
  log.push('↔️ الجرافيكس اتظبطت على ' + newEnd.toFixed(1) + 's (قص ' + cut + '، مد ' + ext + '، شيل ' + rem + ')');
  if (fail) log.push('⚠️ ' + fail + ' كليب مقدرتش أظبط طوله، ظبطه يدوي');
};
AJ.splitSource = function (seq, R, segs, list, base, log) {
  var src = AJ.byName(seq, R, /AJ\s*-\s*Source/i)[0];
  if (!src || !segs.length) return;
  var ti = -1;
  for (var t = 0; t < seq.videoTracks.numTracks && ti < 0; t++) { var cl = AJ.clips(seq.videoTracks[t]); for (var i = 0; i < cl.length; i++) if (cl[i].nodeId === src.nodeId) { ti = t; break; } }
  if (ti < 0) return;
  var fps = Math.round(1 / seq.getSettings().videoFrameRate.seconds), cuts = [];
  for (var k = 1; k < segs.length; k++) if (segs[k].file !== segs[k - 1].file) cuts.push(segs[k].start);
  function tc(x) { var f = Math.round(x * fps), h = Math.floor(f / (3600 * fps)), m = Math.floor(f / (60 * fps)) % 60, sc = Math.floor(f / fps) % 60, fr = f % fps; function z(n) { return (n < 10 ? '0' : '') + n; } return z(h) + ':' + z(m) + ':' + z(sc) + ':' + z(fr); }
  var s0 = src.start.seconds, e0 = src.end.seconds;
  try { app.enableQE(); var qt = qe.project.getActiveSequence().getVideoTrackAt(ti); for (var c = 0; c < cuts.length; c++) if (cuts[c] > s0 + 0.05 && cuts[c] < e0 - 0.05) qt.razor(tc(cuts[c])); }
  catch (e) { log.push('⚠️ مقدرتش أقسم المصدر: ' + e); return; }
  var parts = AJ.inRange(AJ.clips(seq.videoTracks[ti]), R), done = [];
  for (var j = 0; j < parts.length; j++) {
    if (!/AJ\s*-\s*Source/i.test(String(parts[j].name))) continue;
    var at = parts[j].start.seconds + 0.02, who = null;
    for (var q = 0; q < segs.length; q++) if (at >= segs[q].start - 0.03 && at < segs[q].end) who = list[segs[q].file];
    if (who && (who.off || !who.handle)) { parts[j].disabled = true; done.push(parts[j].start.seconds.toFixed(1) + 's Disable'); continue; }
    if (!who) continue;
    var ps = AJ.params(parts[j]); if (!ps) continue;
    parts[j].disabled = false;
    var icon = AJ.find(ps, 'number', ['الأيقونة', 'الايقونة', 'ايقونة', 'أيقونة']) || AJ.ofKind(ps, 'number')[0];
    if (icon && who.iconIndex >= 0) icon.p.setValue(who.iconIndex + base, true);
    var txt = AJ.find(ps, 'text', ['المصدر', 'مصدر']) || AJ.ofKind(ps, 'text')[0];
    if (txt) AJ.setText(txt, who.handle);
    done.push(parts[j].start.seconds.toFixed(1) + 's ' + who.icon + ' / ' + who.handle);
  }
  if (done.length) log.push('✅ المصدر لكل لينك: ' + done.join(' | '));
};
AJ.splitLocation = function (seq, R, segs, list, log) {
  var T2 = /Title\s*2/i, src = AJ.byName(seq, R, T2)[0], ti = -1, t, k, cuts = [];
  if (!src || !segs.length) return;
  for (t = 0; t < seq.videoTracks.numTracks && ti < 0; t++) { var cl = AJ.clips(seq.videoTracks[t]); for (var i = 0; i < cl.length; i++) if (cl[i].nodeId === src.nodeId) { ti = t; break; } }
  if (ti < 0) return;
  for (k = 1; k < segs.length; k++) if (list[segs[k].file] !== list[segs[k - 1].file]) cuts.push(segs[k].start);
  if (!cuts.length) return;
  var fps = Math.round(1 / seq.getSettings().videoFrameRate.seconds), s0 = src.start.seconds, e0 = src.end.seconds;
  function tc(x) { var f = Math.round(x * fps), h = Math.floor(f / (3600 * fps)), m = Math.floor(f / (60 * fps)) % 60, sc = Math.floor(f / fps) % 60, fr = f % fps; function z(n) { return (n < 10 ? '0' : '') + n; } return z(h) + ':' + z(m) + ':' + z(sc) + ':' + z(fr); }
  try { app.enableQE(); var qt = qe.project.getActiveSequence().getVideoTrackAt(ti); for (var c = 0; c < cuts.length; c++) if (cuts[c] > s0 + 0.05 && cuts[c] < e0 - 0.05) qt.razor(tc(cuts[c])); }
  catch (e) { log.push('⚠️ مقدرتش أقسم الموقع: ' + e); return; }
  var parts = AJ.inRange(AJ.clips(seq.videoTracks[ti]), R), done = [];
  for (var j = 0; j < parts.length; j++) {
    if (!T2.test(String(parts[j].name)) || parts[j].start.seconds < s0 - 0.05 || parts[j].end.seconds > e0 + 0.05) continue;
    var at = parts[j].start.seconds + 0.02, loc;
    loc = undefined; for (var q = 0; q < segs.length; q++) if (at >= segs[q].start - 0.03 && at < segs[q].end) loc = list[segs[q].file];
    if (loc === undefined) continue;
    var ps = AJ.params(parts[j]); if (!ps) continue;
    var tx = AJ.ofKind(ps, 'text'), lp = null, chk = AJ.find(ps, 'check', ['الموقع', 'اللوكيشن']), ln = [AJ.find(ps, 'text', ['سطر 1', 'سطر1']), AJ.find(ps, 'text', ['سطر 2', 'سطر2']), AJ.find(ps, 'text', ['سطر 3', 'سطر3'])];
    if (!ln[0]) ln = tx.slice(tx.length - 3);
    for (t = 0; t < tx.length && !lp; t++) if (tx[t] !== ln[0] && tx[t] !== ln[1] && tx[t] !== ln[2]) lp = tx[t];
    if (loc && lp) AJ.setText(lp, loc);
    if (chk) chk.p.setValue(!!loc, true);
    if (loc && !lp) { log.push('⚠️ مش لاقي خانة الموقع'); continue; }
    done.push(parts[j].start.seconds.toFixed(1) + 's ' + (loc || 'من غير موقع'));
  }
  if (done.length) log.push('✅ الموقع لكل فيديو: ' + done.join(' | '));
};
AJ.trimTail = function (seq, foot, log) {
  var cut = 0, rem = 0, fx = 0, fail = 0, groups = [[seq.videoTracks, 1], [seq.audioTracks, 0]];
  for (var g = 0; g < 2; g++) for (var t = groups[g][1]; t < groups[g][0].numTracks; t++) {
    var cl = AJ.clips(groups[g][0][t]);
    for (var i = cl.length - 1; i >= 0; i--) try {
      if (cl[i].start.seconds >= foot - 0.01) { cl[i].remove(false, false); rem++; }
      else if (cl[i].end.seconds > foot + 0.01) { cl[i].end = AJ.secs(foot); cut++; }
    } catch (e) { fail++; }
    var trs = groups[g][0][t].transitions;
    for (var x = (trs ? trs.numItems : 0) - 1; x >= 0; x--) try { if (trs[x].end.seconds > foot + 0.02) { trs[x].remove(false, false); fx++; } } catch (e2) { fail++; }
  }
  if (log && (cut || rem || fx)) log.push('✂️ السيكونس اتقصت على آخر الفوتاج ' + foot.toFixed(2) + 's (قص ' + cut + '، شيل ' + rem + '، فيد ' + fx + ')');
  if (log && fail) log.push('⚠️ ' + fail + ' حاجة بعد آخر الفوتاج مقدرتش أقصها، قصها يدوي');
  return { cut: cut, rem: rem, fx: fx, fail: fail };
};
AJ.footEnd = function (seq) { var c = AJ.clips(seq.videoTracks[0]), e = 0; for (var i = 0; i < c.length; i++) if (!c[i].disabled && c[i].end.seconds > e) e = c[i].end.seconds; return e; };
AJ.stereo = function (item, log) {
  try {
    var m = item.getAudioChannelMapping ? item.getAudioChannelMapping() : null;
    if (!m || m.audioChannelsType !== 0) return;
    m.audioChannelsType = 1; m.audioClipsNumber = 1; m.setMappingForChannel(0, 0); m.setMappingForChannel(1, 0);
    item.setAudioChannelMapping(m); log.push('🔈 صوت ' + item.name + ' Mono، خليته Stereo عشان ينزل على A1');
  } catch (e) { if (!/is not a function/.test(String(e))) log.push('⚠️ مقدرتش أحوّل صوت ' + item.name + ' لـ Stereo: ' + e); }
};
AJ.footAudio = function (seq, item, tt, endT, log) {
  if (!seq.audioTracks.numTracks) return;
  var a1 = seq.audioTracks[0], on = -1, k, c, i, mus = 0;
  c = AJ.inRange(AJ.clips(a1), { a: tt, b: endT });
  for (i = c.length - 1; i >= 0; i--) if (c[i].projectItem && AJ.isAudioFile(c[i].projectItem)) { c[i].remove(false, false); mus++; }
  if (mus) log.push('🗑️ مزيكا القالب كانت على A1 مكان صوت الفوتاج، شلتها (المزيكا بتتحط على A2)');
  for (k = 0; k < seq.audioTracks.numTracks && on < 0; k++) { c = AJ.clips(seq.audioTracks[k]); for (i = 0; i < c.length; i++) if (c[i].projectItem && c[i].projectItem.nodeId === item.nodeId && Math.abs(c[i].start.seconds - tt) < 0.05) { on = k; c[i].disabled = false; break; } }
  if (on > 0) log.push('⚠️ صوت ' + item.name + ' نزل على A' + (on + 1) + ' مش A1، راجعه');
  else if (on < 0) { var has = true; try { var m = item.getAudioChannelMapping ? item.getAudioChannelMapping() : null; if (m && !m.audioClipsNumber) has = false; } catch (e) {} if (has) log.push('⚠️ صوت ' + item.name + ' منزلش على التايملاين، لو الفيديو فيه صوت حطه على A1 يدوي'); }
};
AJ.footTracks = function (seq) {
  var ids = {}, v = AJ.clips(seq.videoTracks[0]), o = [], k, c, i;
  for (i = 0; i < v.length; i++) if (v[i].projectItem) ids[v[i].projectItem.nodeId] = 1;
  for (k = 0; k < seq.audioTracks.numTracks; k++) { c = AJ.clips(seq.audioTracks[k]); for (i = 0; i < c.length; i++) if (c[i].projectItem && ids[c[i].projectItem.nodeId]) { o.push(k); break; } }
  return o.length ? o : [0];
};
AJ.isAudioFile = function (item) { try { return /\.(mp3|wav|aiff?|m4a|aac)$/i.test(String(item.getMediaPath())); } catch (e) { return false; } };
AJ.freeAt = function (track, a, b) { var c = AJ.clips(track); for (var i = 0; i < c.length; i++) if (c[i].start.seconds < b - 0.01 && c[i].end.seconds > a + 0.01) return false; return true; };
function ajMusic(enc) {
  var log = [];
  try {
    var a = AJ.arg(enc), seq = AJ.seq(), from = a.from || 0, to = a.to || AJ.footEnd(seq);
    if (a.seqId && seq.sequenceID !== a.seqId) throw new Error('السيكونس المفتوحة اتغيرت');
    if (!(to > from)) throw new Error('مفيش فوتاج على V1');
    if (a.mute && seq.audioTracks.numTracks) { var mt = AJ.footTracks(seq), mn = []; for (var mi = 0; mi < mt.length; mi++) { seq.audioTracks[mt[mi]].setMute(1); mn.push('A' + (mt[mi] + 1)); } log.push('🔇 الصوت الأصلي (' + mn.join('، ') + ') اتكتم زي ما البريف طالب'); }
    if (!a.file) return AJ.str({ ok: true, log: log });
    var old = 0;
    for (var t = 0; t < seq.audioTracks.numTracks; t++) { var cl = AJ.inRange(AJ.clips(seq.audioTracks[t]), { a: from, b: to }); for (var i = cl.length - 1; i >= 0; i--) if (cl[i].projectItem && AJ.isAudioFile(cl[i].projectItem)) { cl[i].remove(false, false); old++; } }
    if (old) log.push('🗑️ مزيكا القالب القديمة اتشالت (' + old + ')');
    var bin = AJ.getBin('DZRT Music'), item = AJ.findItemByPath(app.project.rootItem, a.file);
    if (!item) { app.project.importFiles([a.file], true, bin, false); item = AJ.findItemByPath(bin, a.file); }
    if (!item) throw new Error('مقدرتش أعمل import للمزيكا: ' + a.file);
    var ti = seq.audioTracks.numTracks > 1 ? 1 : 0;
    for (var k = 1; k < seq.audioTracks.numTracks; k++) if (AJ.freeAt(seq.audioTracks[k], from, to)) { ti = k; break; }
    var tr = seq.audioTracks[ti]; tr.overwriteClip(item, from);
    var m = null, cs = AJ.clips(tr); for (var q = 0; q < cs.length; q++) if (Math.abs(cs[q].start.seconds - from) < 0.02) m = cs[q];
    if (!m) throw new Error('المزيكا متحطتش');
    if (m.end.seconds > to + 0.01) m.end = AJ.secs(to);
    try { tr.setMute(0); } catch (e0) {}
    m.disabled = false;
    var lv = null; for (var c = 0; c < m.components.numItems && !lv; c++) if (/volume/i.test(m.components[c].matchName) || m.components[c].displayName === 'Volume') for (var pi = 0; pi < m.components[c].properties.numItems; pi++) if (/level/i.test(m.components[c].properties[pi].displayName)) lv = m.components[c].properties[pi];
    var v = Math.pow(10, ((a.db || 0) - 15) / 20);
    if (lv) {
      lv.setValue(v, true);
      var fd = a.fade || 1, endM = m.inPoint.seconds + (m.end.seconds - m.start.seconds);
      if (endM - fd > m.inPoint.seconds) { lv.setTimeVarying(true); lv.addKey(endM - fd); lv.setValueAtKey(endM - fd, v, true); lv.addKey(endM); lv.setValueAtKey(endM, 0, true); }
    } else log.push('⚠️ مقدرتش أظبط مستوى المزيكا، ظبطه يدوي');
    log.push('🎵 المزيكا على A' + (ti + 1) + ': ' + item.name + ' · ' + (a.db || 0) + ' dB · فيد ' + (a.fade || 1) + 's في الآخر');
    return AJ.str({ ok: true, log: log, track: ti + 1 });
  } catch (e) { log.push('❌ المزيكا: ' + String(e.message || e)); return AJ.str({ ok: false, log: log, error: String(e.message || e) }); }
}
function ajReframe(enc) {
  var log = [];
  try {
    var a = AJ.arg(enc), seq = AJ.seq();
    if (a.seqId && seq.sequenceID !== a.seqId) throw new Error('السيكونس المفتوحة اتغيرت');
    if (AJ.frameArea(seq, a.cfg)) return AJ.str({ ok: true, log: log, skipped: 'frame' });
    var v = AJ.clips(seq.videoTracks[0]), n = 0;
    for (var i = 0; i < a.items.length; i++) {
      var it = a.items[i], y = it.anchor === 'top' ? 0 : 1;
      for (var j = 0; j < v.length; j++) {
        var c = v[j]; if (!c.projectItem || AJ.np(c.projectItem.getMediaPath()) !== AJ.np(it.file)) continue;
        var m = AJ.compOf(c, 'AE.ADBE Motion'); if (!m) continue;
        var pos = null, scl = null, anc = null;
        for (var p = 0; p < m.properties.numItems; p++) { var pr = m.properties[p]; if (pr.displayName === 'Position') pos = pr; else if (pr.displayName === 'Scale') scl = pr; else if (pr.displayName === 'Anchor Point') anc = pr; }
        if (!pos || !scl || !anc || pos.isTimeVarying() || scl.isTimeVarying()) { log.push('⚠️ مقدرتش أثبت ' + c.name + ' (عليه Keyframes)'); continue; }
        var S = AJ.seqSize(seq), V = AJ.srcSize(c.projectItem), cp = pos.getValue(), ca = anc.getValue();
        var pn = !(cp && cp.length && (cp[0] > 1.5 || cp[1] > 1.5)), an = !(ca && ca.length && (ca[0] > 1.5 || ca[1] > 1.5));
        anc.setValue(an ? [0.5, y] : [V ? V.w / 2 : ca[0], V ? V.h * y : ca[1] * 2 * y], true);
        pos.setValue(pn ? [cp[0], y] : [cp[0], S ? S.h * y : cp[1] * 2 * y], true);
        var sc = scl.getValue() * (it.zoom || 1.2); scl.setValue(sc, true); n++;
        log.push('⬇️ ' + c.name + ': الأكشن ' + (y ? 'تحت' : 'فوق') + '، ثبّته على الحافة ' + (y ? 'اللي تحت' : 'اللي فوق') + ' وكبّرته لـ ' + Math.round(sc) + '%');
      }
    }
    return AJ.str({ ok: true, log: log, n: n });
  } catch (e) { return AJ.str({ ok: false, log: log, error: String(e.message || e) }); }
}
function ajRawName(enc) {
  var log = [];
  try {
    var a = AJ.arg(enc), seq = AJ.seq(), R = { a: 0, b: 1e9 };
    if (a.seqId && seq.sequenceID !== a.seqId) throw new Error('السيكونس المفتوحة اتغيرت');
    if (AJ.byName(seq, R, /AJ\s*-\s*Name/i).length) { log.push('ℹ️ موجرت الاسم موجود في السيكونس، مش هحط تاني'); return AJ.str({ ok: true, log: log, skipped: true }); }
    var item = null, all = AJ.allItems(app.project.rootItem, []);
    for (var i = 0; i < all.length && !item; i++) if (String(all[i].name) === 'AJ - Name') item = all[i];
    if (!item) { log.push('⚠️ مش لاقي موجرت «AJ - Name» في البروجكت، حط الاسم بإيدك: ' + a.name); return AJ.str({ ok: false, log: log }); }
    var temp = AJ.byName(seq, R, /RAW\s*Title\s*1/i)[0], st = temp && !temp.disabled ? Math.round((temp.end.seconds + 0.07) * 100) / 100 : 1.8;
    var en = st + (a.secs || 5.03), foot = AJ.footEnd(seq); if (foot && en > foot) en = foot;
    if (en - st < 1.5) { log.push('⚠️ الفيديو أقصر من إن الاسم يظهر بعد العنوان، حطه بإيدك'); return AJ.str({ ok: false, log: log }); }
    var vi = -1; if (seq.videoTracks.numTracks > 11 && AJ.freeAt(seq.videoTracks[11], st, en)) vi = 11;
    for (var t = seq.videoTracks.numTracks - 1; t >= 9 && vi < 0; t--) if (AJ.freeAt(seq.videoTracks[t], st, en)) vi = t;
    if (vi < 0) throw new Error('مفيش تراك فاضي للاسم');
    var tr = seq.videoTracks[vi]; tr.overwriteClip(item, AJ.secs(st).ticks);
    var c = null, cl = AJ.clips(tr); for (var k = 0; k < cl.length; k++) if (Math.abs(cl[k].start.seconds - st) < 0.05) c = cl[k];
    if (!c) throw new Error('بريمير محطش موجرت الاسم');
    c.end = AJ.secs(en);
    var ps = AJ.params(c), tx = AJ.ofKind(ps, 'text'), pn = AJ.find(ps, 'text', ['الإسم', 'الاسم', 'اسم']) || tx[0], pt = AJ.find(ps, 'text', ['الصفة', 'الصفه', 'التايتل', 'المنصب']) || (tx[1] !== pn ? tx[1] : null), col = AJ.find(ps, 'number', ['اللون']);
    if (pn) AJ.setText(pn, a.name); if (pt) AJ.setText(pt, a.title || '');
    if (col) col.p.setValue(a.color || 0, true);
    if (a.lift) try {
      var mo = AJ.compOf(c, 'AE.ADBE Motion'), po = null;
      for (var q = 0; mo && q < mo.properties.numItems; q++) if (mo.properties[q].displayName === 'Position') po = mo.properties[q];
      var v0 = po && po.getValue(), px = v0 && (v0[0] > 1.5 || v0[1] > 1.5), SZ = AJ.seqSize(seq);
      if (po && !po.isTimeVarying()) po.setValue([v0[0], v0[1] - (px ? a.lift * (SZ ? SZ.h : 1920) : a.lift)], true); else log.push('⚠️ مقدرتش أرفع الاسم فوق الموقع، ارفعه بإيدك');
    } catch (e9) { log.push('⚠️ مقدرتش أرفع الاسم فوق الموقع، ارفعه بإيدك'); }
    log.push('🪪 الاسم: ' + a.name + (a.title ? ' / ' + a.title : '') + ' على V' + (vi + 1) + ' من ' + st.toFixed(2) + ' لـ ' + en.toFixed(2) + 'ث');
    return AJ.str({ ok: true, log: log, v: vi + 1, start: st, end: en });
  } catch (e) { log.push('❌ الاسم: ' + String(e.message || e)); return AJ.str({ ok: false, log: log }); }
}
function ajShots(enc) {
  var log = [];
  try {
    var a = AJ.arg(enc), seq = AJ.seq();
    if (a.seqId && seq.sequenceID !== a.seqId) throw new Error('السيكونس المفتوحة اتغيرت');
    if (a.cfg && AJ.frameArea(seq, a.cfg)) return AJ.str({ ok: true, log: log, skipped: 'frame' });
    var fps = Math.round(1 / seq.getSettings().videoFrameRate.seconds);
    function tc(x) { var f = Math.round(x * fps), h = Math.floor(f / (3600 * fps)), m = Math.floor(f / (60 * fps)) % 60, sc = Math.floor(f / fps) % 60, fr = f % fps; function z(n) { return (n < 10 ? '0' : '') + n; } return z(h) + ':' + z(m) + ':' + z(sc) + ':' + z(fr); }
    function mine(c) { return c.projectItem && AJ.np(c.projectItem.getMediaPath()) === AJ.np(a.file); }
    var v = AJ.clips(seq.videoTracks[0]), cuts = [];
    for (var i = 0; i < v.length; i++) { if (!mine(v[i])) continue; var ip = v[i].inPoint.seconds, s0 = v[i].start.seconds, e0 = v[i].end.seconds;
      for (var k = 1; k < a.shots.length; k++) { var t = s0 + (a.shots[k].a - ip); if (t > s0 + 0.05 && t < e0 - 0.05) cuts.push(t); } }
    app.enableQE(); var q = qe.project.getActiveSequence(), qv = q.getVideoTrackAt(0), qa = null; try { qa = q.getAudioTrackAt(0); } catch (e1) {}
    for (var c = 0; c < cuts.length; c++) { qv.razor(tc(cuts[c])); if (qa) try { qa.razor(tc(cuts[c])); } catch (e2) {} }
    v = AJ.clips(seq.videoTracks[0]); var n = 0, S = AJ.seqSize(seq);
    for (var j = 0; j < v.length; j++) { var cl = v[j]; if (!mine(cl)) continue;
      var mid = cl.inPoint.seconds + (cl.end.seconds - cl.start.seconds) / 2, sh = null;
      for (var s = 0; s < a.shots.length; s++) if (mid >= a.shots[s].a - 0.02 && mid < a.shots[s].b + 0.02) { sh = a.shots[s]; break; }
      if (!sh || sh.x === null || sh.x === undefined) continue;
      var m = AJ.compOf(cl, 'AE.ADBE Motion'); if (!m) continue; var pos = null;
      for (var p = 0; p < m.properties.numItems; p++) if (m.properties[p].displayName === 'Position') pos = m.properties[p];
      if (!pos || pos.isTimeVarying()) continue;
      var cp = pos.getValue(), pn = !(cp && cp.length && (cp[0] > 1.5 || cp[1] > 1.5));
      pos.setValue([pn ? sh.x : sh.x * (S ? S.w : 1080), cp[1]], true); n++;
    }
    log.push('🎬 ' + (cuts.length + 1) + ' لقطة، وكل لقطة الكادر بتاعها على الحدث (' + n + ' كليب)');
    return AJ.str({ ok: true, log: log, cuts: cuts.length, n: n });
  } catch (e) { log.push('⚠️ اللقطات: ' + String(e.message || e)); return AJ.str({ ok: false, log: log, error: String(e.message || e) }); }
}
function ajReferral(enc) {
  var log = [];
  try {
    var a = AJ.arg(enc), seq = AJ.seq(), st = a.start || 3, en = st + (a.secs || 8), foot = AJ.footEnd(seq);
    if (a.seqId && seq.sequenceID !== a.seqId) throw new Error('السيكونس المفتوحة اتغيرت');
    if (AJ.byName(seq, { a: 0, b: 1e9 }, /شاهد البث|AJ_NOW_.*(Vertical|Box)|AJ_Now_(Vertical|Box)/i).length) { log.push('ℹ️ الإحالة موجودة في السيكونس (من القالب)، مش هحط تانية'); return AJ.str({ ok: true, log: log, skipped: true }); }
    if (foot < st + 1) { log.push('⚠️ الفيديو أقصر من إن الإحالة تدخل عند ' + st + 's'); return AJ.str({ ok: true, log: log, skipped: true }); }
    var vi = -1, ai = -1;
    for (var t = seq.videoTracks.numTracks - 1; t >= 1; t--) { if (AJ.freeAt(seq.videoTracks[t], st, en)) { vi = t; break; } }
    for (var k = 2; k < seq.audioTracks.numTracks; k++) if (AJ.freeAt(seq.audioTracks[k], st, en)) { ai = k; break; }
    if (vi < 0) throw new Error('مفيش تراك فيديو فاضي للإحالة');
    if (ai < 0) ai = Math.max(0, seq.audioTracks.numTracks - 1);
    var ti = seq.importMGT(AJ.native(a.mogrt), AJ.secs(st).ticks, vi, ai);
    if (!ti) throw new Error('بريمير محطش الموجرت');
    if (a.index >= 0) { var ps = AJ.params(ti), dd = ps && (AJ.find(ps, 'number', ['Dropdown Menu Control']) || AJ.ofKind(ps, 'number')[0]); if (dd) dd.p.setValue(a.index, true); else log.push('⚠️ مقدرتش أختار لون/مكان الإحالة، اختاره يدوي'); }
    log.push('📺 الإحالة: ' + (a.label || '') + ' عند ' + st + 's على V' + (vi + 1) + ' (الصوت A' + (ai + 1) + ')');
    return AJ.str({ ok: true, log: log, v: vi + 1, a: ai + 1 });
  } catch (e) { log.push('❌ الإحالة: ' + String(e.message || e)); return AJ.str({ ok: false, log: log, error: String(e.message || e) }); }
}
AJ.voiceMogrt = function () { try { var f = new File(app.project.path).parent.parent.fsName + '/GRAPHIC/AJNOW_voice Source.mogrt'; return f; } catch (e) { return ''; } };
function ajVoiceSrc(enc) {
  var log = [];
  try {
    var a = AJ.arg(enc), seq = AJ.seq(), st = a.start >= 0 ? +a.start : 2.2, en = AJ.footEnd(seq), file = a.mogrt || AJ.voiceMogrt();
    if (a.seqId && seq.sequenceID !== a.seqId) throw new Error('السيكونس المفتوحة اتغيرت');
    if (AJ.byName(seq, { a: 0, b: 1e9 }, /voice Source/i).length) { log.push('ℹ️ «الصوت من المصدر» موجود في السيكونس'); return AJ.str({ ok: true, log: log, skipped: true }); }
    if (!file || !new File(file).exists) { log.push('⚠️ موجرت «الصوت من المصدر» مش موجود: ' + file + ' (حطه بإيدك من GRAPHIC)'); return AJ.str({ ok: false, log: log, missing: true }); }
    if (en < st + 0.5) { log.push('⚠️ الفيديو أقصر من إن «الصوت من المصدر» يدخل عند ' + st + 's'); return AJ.str({ ok: true, log: log, skipped: true }); }
    var vi = -1;
    for (var t = seq.videoTracks.numTracks - 1; t >= 1; t--) { if (AJ.freeAt(seq.videoTracks[t], st, en)) { vi = t; break; } }
    if (vi < 0) throw new Error('مفيش تراك فيديو فاضي لـ «الصوت من المصدر»');
    var c = seq.importMGT(AJ.native(file), AJ.secs(st).ticks, vi, Math.max(0, seq.audioTracks.numTracks - 1));
    if (!c) throw new Error('بريمير محطش الموجرت');
    if (c.end.seconds > en + 0.01 || c.end.seconds < en - 0.01) c.end = AJ.secs(en);
    log.push('🔊 «الصوت من المصدر» على V' + (vi + 1) + ' من ' + st.toFixed(2) + ' لـ ' + en.toFixed(2) + 'ث، ومن غير مزيكا');
    return AJ.str({ ok: true, log: log, v: vi + 1, start: st, end: en });
  } catch (e) { log.push('❌ «الصوت من المصدر»: ' + String(e.message || e)); return AJ.str({ ok: false, log: log, error: String(e.message || e) }); }
}
function ajWarning(enc) {
  var log = [];
  try {
    var a = AJ.arg(enc), seq = AJ.seq(), t1 = +a.title1 || 3.27, i, t, c;
    if (a.seqId && seq.sequenceID !== a.seqId) throw new Error('السيكونس المفتوحة اتغيرت');
    var all = function (tracks) { var r = []; for (var k = 0; k < tracks.numTracks; k++) { var cl = AJ.clips(tracks[k]); for (var j = 0; j < cl.length; j++) r.push({ c: cl[j], t: k }); } return r; };
    var V = all(seq.videoTracks), Au = all(seq.audioTracks), nm = function (x) { return String(x.c.name); };
    for (i = 0; i < V.length; i++) if (/Warning|تحذير/i.test(nm(V[i]))) { log.push('ℹ️ التحذير موجود في السيكونس'); return AJ.str({ ok: true, log: log, skipped: true }); }
    var T1 = null; for (i = 0; i < V.length; i++) if (/RAW Title 1|^AJ - Title 1/i.test(nm(V[i])) && V[i].c.start.seconds < 0.5) T1 = V[i].c;
    var off = T1 ? t1 - T1.start.seconds : 0, e1 = T1 ? T1.end.seconds + off : t1;
    if (T1 && off > 0.01) T1.move(AJ.secs(off));
    var REF = /شاهد البث|للمزيد|AJ_Now_(Box|Vertical)|AJ_(Box|Vertical)|AJ_NET/i, n = 0;
    for (i = 0; i < V.length; i++) {
      c = V[i].c; var s = c.start.seconds, x = nm(V[i]);
      if (c === T1 || x.indexOf(AJ.COVER) === 0 || V[i].t === 0) continue;
      if (REF.test(x)) { if (s < e1 - 0.01) { var d = e1 - s; c.move(AJ.secs(d)); for (var q = 0; q < Au.length; q++) if (String(Au[q].c.name) === x && Math.abs(Au[q].c.start.seconds - s) < 0.05) Au[q].c.move(AJ.secs(d)); n++; } continue; }
      var to = /Source|المصدر/i.test(x) ? t1 : /Title 2|Location|Date|الموقع|التاريخ/i.test(x) ? e1 : -1;
      if (to > 0 && s < to - 0.01 && c.end.seconds > to + 0.1) { c.start = AJ.secs(to); n++; }
    }
    var vi = -1, ai = -1, wd = 4;
    for (t = seq.videoTracks.numTracks - 1; t >= 1; t--) { if (AJ.freeAt(seq.videoTracks[t], 0, wd)) { vi = t; break; } }
    for (t = 2; t < seq.audioTracks.numTracks; t++) if (AJ.freeAt(seq.audioTracks[t], 0, wd)) { ai = t; break; }
    if (vi < 0) throw new Error('مفيش تراك فيديو فاضي للتحذير');
    if (ai < 0) ai = Math.max(0, seq.audioTracks.numTracks - 1);
    var w = seq.importMGT(AJ.native(a.mogrt), AJ.secs(0).ticks, vi, ai);
    if (!w) throw new Error('بريمير محطش موجرت التحذير');
    log.push('⚠️ تحذير مشاهد حساسة 0 → ' + w.end.seconds.toFixed(2) + 's على V' + (vi + 1) + '، العنوان الأول من ' + t1 + 's، والثابت والموقع من ' + e1.toFixed(2) + 's (اتنقل ' + n + ' جرافيك)');
    return AJ.str({ ok: true, log: log, v: vi + 1, title1: t1, fixed: e1 });
  } catch (e) { log.push('❌ التحذير: ' + String(e.message || e)); return AJ.str({ ok: false, log: log, error: String(e.message || e) }); }
}
AJ.dateBin = function (parentName, sub) {
  var root = app.project.rootItem;
  var p = AJ.findBin(root, parentName) || root.createBin(parentName);
  if (!sub) return p;
  return AJ.findBin(p, sub) || p.createBin(sub);
};
AJ.getBin = function (name) {
  var root = app.project.rootItem;
  for (var i = 0; i < root.children.numItems; i++)
    if (root.children[i].type === ProjectItemType.BIN && root.children[i].name === name) return root.children[i];
  return root.createBin(name);
};
AJ.srcSize = function (item) {
  try {
    var md = item.getProjectMetadata();
    var m = md.match(/VideoInfo>\s*(\d+)\s*x\s*(\d+)\s*\(([\d.]+)\)/) || md.match(/(\d{3,5})\s*x\s*(\d{3,5})/);
    if (m) return { w: parseFloat(m[1]) * (m[3] ? parseFloat(m[3]) : 1), h: parseFloat(m[2]) };
  } catch (e) {}
  try {
    var cols = JSON.parse(item.getProjectColumnsMetadata());
    for (var i = 0; i < cols.length; i++) {
      var n = /(\d{3,5})\s*x\s*(\d{3,5})/.exec(String(cols[i].ColumnValue || ''));
      if (n && /Video Info|VideoInfo/i.test(cols[i].ColumnName + cols[i].ColumnID)) return { w: +n[1], h: +n[2] };
    }
  } catch (e) {}
  return null;
};
AJ.seqSize = function (seq) {
  try { if (seq.frameSizeHorizontal) return { w: seq.frameSizeHorizontal, h: seq.frameSizeVertical }; } catch (e) {}
  try { var st = seq.getSettings(); return { w: st.videoFrameWidth, h: st.videoFrameHeight }; } catch (e) {}
  return null;
};
AJ.FRAME_AREA = { x: 0.5, y: 0.25, w: 1, h: 0.5 };
AJ.frameArea = function (seq, cfg) {
  if (cfg && cfg.frameArea === false) return null;
  for (var t = 1; t < seq.videoTracks.numTracks; t++) { var c = AJ.clips(seq.videoTracks[t]); for (var i = 0; i < c.length; i++) if (/^Video Frame/i.test(String(c[i].name))) return (cfg && cfg.frameArea) || AJ.FRAME_AREA; }
  return null;
};
AJ.frameScale = function (S, V, A) { return Math.max(S.w * A.w / V.w, S.h * A.h / V.h) * 100; };
AJ.frameFit = function (clip, item, seq, A, log) {
  var S = AJ.seqSize(seq), V = AJ.srcSize(item);
  if (!S || !V || !V.w || !V.h) { log.push('⚠️ مقدرتش أعرف مقاس ' + item.name + ' عشان أحطه في الإطار'); return; }
  var m = AJ.compOf(clip, 'AE.ADBE Motion'); if (!m) { log.push('⚠️ الإطار: مش لاقي Motion'); return; }
  var pos = null, scl = null;
  for (var p = 0; p < m.properties.numItems; p++) { var pr = m.properties[p]; if (pr.displayName === 'Position') pos = pr; else if (pr.displayName === 'Scale') scl = pr; }
  if (!pos) pos = m.properties[0]; if (!scl) scl = m.properties[1];
  var sc = AJ.frameScale(S, V, A);
  try {
    if (scl.isTimeVarying()) scl.setTimeVarying(false); scl.setValue(sc, true);
    if (pos.isTimeVarying()) pos.setTimeVarying(false);
    var cur = pos.getValue(), nrm = !(cur && cur.length && (cur[0] > 1.5 || cur[1] > 1.5));
    pos.setValue(nrm ? [A.x, A.y] : [A.x * S.w, A.y * S.h], true);
    log.push('🖼️ جوا الإطار: Scale ' + Math.round(sc * 10) / 10 + '% · Position ' + A.x + ',' + A.y + ': ' + item.name);
  } catch (e) { log.push('⚠️ الإطار فشل: ' + e); }
};
AJ.fillFrame = function (clip, item, seq, log) {
  var S = AJ.seqSize(seq), V = AJ.srcSize(item);
  if (!S || !V || !V.w || !V.h) { log.push('⚠️ مقدرتش أعرف مقاس ' + item.name + ' عشان أعمله Fill'); return; }
  var sc = Math.max(S.w / V.w, S.h / V.h) * 100;
  for (var c = 0; c < clip.components.numItems; c++) {
    var comp = clip.components[c];
    if (comp.matchName !== 'AE.ADBE Motion' && comp.displayName !== 'Motion') continue;
    for (var p = 0; p < comp.properties.numItems; p++) {
      var pr = comp.properties[p];
      if (pr.displayName === 'Scale' || p === 1) {
        try { if (pr.isTimeVarying()) pr.setTimeVarying(false); pr.setValue(sc, true); log.push('↔️ Fill ' + Math.round(sc) + '%: ' + item.name); } catch (e) { log.push('⚠️ Fill فشل: ' + e); }
        return;
      }
    }
  }
};
AJ.BRK_TOP = { h: 1050, top: -14, pan: 44 };
AJ.brkTop = function (clip, item, seq, log, ext) {
  var S = AJ.seqSize(seq), V = AJ.srcSize(item), R = AJ.BRK_TOP;
  if (!S || !V || !V.w || !V.h || (!ext && V.w / V.h < 0.8)) return false;
  var s = ext ? ext.s : Math.max(S.w / V.w, R.h / V.h), sc = s * 100, h = V.h * s, cy = (ext ? ext.top : R.top) + h / 2, motion = null, tf = null, c, p;
  for (c = 0; c < clip.components.numItems; c++) { var comp = clip.components[c]; if (comp.matchName === 'AE.ADBE Motion' || comp.displayName === 'Motion') motion = comp; }
  if (!motion) return false;
  var pos = null, scl = null;
  for (p = 0; p < motion.properties.numItems; p++) { var pr = motion.properties[p]; if (pr.displayName === 'Position') pos = pr; else if (pr.displayName === 'Scale') scl = pr; }
  try {
    if (scl.isTimeVarying()) scl.setTimeVarying(false); scl.setValue(sc, true);
    if (pos.isTimeVarying()) pos.setTimeVarying(false);
    var cur = pos.getValue(), norm = !(cur && cur.length && (cur[0] > 1.5 || cur[1] > 1.5));
    pos.setValue(norm ? [0.5, cy / S.h] : [S.w / 2, cy], true);
    log.push('🖼️ الصورة فوق الكارت زي تعز: Scale ' + sc.toFixed(1) + '% · فوق ' + R.top + ' · تحت ' + Math.round(R.top + h));
  } catch (e) { log.push('⚠️ ظبط الصورة فوق الكارت: ' + e); return false; }
  try {
    app.enableQE(); var qs = qe.project.getActiveSequence(), qc = null, v = qs.getVideoTrackAt(0);
    for (c = 0; c < v.numItems; c++) { var it = v.getItemAt(c); if (it && it.type !== 'Empty' && Math.abs(it.start.secs - clip.start.seconds) < 0.05) { qc = it; break; } }
    var fx = qe.project.getVideoEffectByName('Transform');
    if (qc && fx) qc.addVideoEffect(fx);
    for (c = 0; c < clip.components.numItems; c++) if (clip.components[c].displayName === 'Transform') tf = clip.components[c];
    if (!tf) throw new Error('Transform متضافش');
    var tp = null; for (p = 0; p < tf.properties.numItems; p++) if (tf.properties[p].displayName === 'Position') { tp = tf.properties[p]; break; }
    var t0 = clip.inPoint.seconds, t1 = t0 + (clip.end.seconds - clip.start.seconds), a0 = new Time(), a1 = new Time(); a0.seconds = t0; a1.seconds = t1;
    tp.setTimeVarying(true); tp.addKey(a0); tp.addKey(a1);
    tp.setValueAtKey(a0, [0.5, 0.5], true); tp.setValueAtKey(a1, [0.5 - R.pan / S.w, 0.5], true);
    log.push('↔️ حركة خفيفة: ' + R.pan + ' بكسل شمال على ' + (t1 - t0).toFixed(1) + 's');
  } catch (e2) { log.push('⚠️ حركة الصورة متعملتش: ' + e2.message); }
  return true;
};
AJ.applyFit = function (clip, item, seq, fit, log) {
  var S = AJ.seqSize(seq) || { w: fit.w, h: fit.h }, V = AJ.srcSize(item);
  var k = 1;
  if (V && V.w && fit.sw && Math.abs(V.w - fit.sw) > 2) k = fit.sw / V.w;
  var sx = S.w / fit.w, sy = S.h / fit.h;
  var sc = fit.scale * k * Math.min(sx, sy), px = fit.px * sx, py = fit.py * sy;
  var motion = null;
  for (var c = 0; c < clip.components.numItems; c++) {
    var comp = clip.components[c];
    if (comp.matchName === 'AE.ADBE Motion' || comp.displayName === 'Motion') { motion = comp; break; }
  }
  if (!motion) { log.push('⚠️ ظبط الراس: مش لاقي Motion'); return false; }
  var pos = null, scl = null;
  for (var p = 0; p < motion.properties.numItems; p++) {
    var pr = motion.properties[p];
    if (pr.displayName === 'Position') pos = pr; else if (pr.displayName === 'Scale') scl = pr;
  }
  if (!pos) pos = motion.properties[0];
  if (!scl) scl = motion.properties[1];
  try {
    if (scl.isTimeVarying()) scl.setTimeVarying(false);
    scl.setValue(sc, true);
    if (pos.isTimeVarying()) pos.setTimeVarying(false);
    var cur = pos.getValue(), norm = !(cur && cur.length && (cur[0] > 1.5 || cur[1] > 1.5));
    pos.setValue(norm ? [px / S.w, py / S.h] : [px, py], true);
    log.push('👤 الراس: Scale ' + Math.round(sc) + '% · Position ' + Math.round(px) + ',' + Math.round(py));
    return true;
  } catch (e) { log.push('⚠️ ظبط الراس فشل: ' + e); return false; }
};
function ajBrkSeqSize(enc) {
  try { var a = AJ.arg(enc), s = AJ.brkSeq(a.seq), z = s ? AJ.seqSize(s) : null; return AJ.str(z ? { ok: true, w: z.w, h: z.h } : { ok: false }); }
  catch (e) { return AJ.str({ ok: false, error: String(e) }); }
}
function ajPlace(enc) {
  var log = [];
  try {
    var a = AJ.arg(enc), seq = AJ.seq(), cfg = a.cfg, R = AJ.range(seq, a.useInOut);
    var bin = AJ.getBin(a.binName || 'Raw Downloads');
    app.project.importFiles(a.files, true, bin, false);
    var v1 = seq.videoTracks[0];
    var a1 = seq.audioTracks.numTracks ? seq.audioTracks[0] : null;
    var allV1 = AJ.clips(v1);
    var oldClips = AJ.inRange(allV1, R);
    var oldEnd = oldClips.length ? oldClips[oldClips.length - 1].end.seconds : (R.inout ? R.b : 0);
    var t0 = 0;
    if (a.replace) {
      t0 = R.inout ? R.a : (oldClips.length ? oldClips[0].start.seconds : 0);
      for (var i = oldClips.length - 1; i >= 0; i--) oldClips[i].remove(false, false);
      if (a1) { var ac = AJ.inRange(AJ.clips(a1), R); for (var j = ac.length - 1; j >= 0; j--) ac[j].remove(false, false); }
    } else {
      t0 = oldEnd;
    }
    var nextStart = 1e9;
    for (var q = 0; q < allV1.length; q++) if (R.inout && allV1[q].start.seconds >= R.b - 0.01) { nextStart = allV1[q].start.seconds; break; }
    var t = t0;
    var ranges = a.ranges || {}, noVideo = false, segs = [], curFile = '', frame = AJ.frameArea(seq, cfg);
    function placeAt(item, tt, label) {
      AJ.stereo(item, log);
      v1.overwriteClip(item, tt);
      var placed = AJ.clips(v1), endT = tt, pc = null;
      for (var k = 0; k < placed.length; k++) if (Math.abs(placed[k].start.seconds - tt) < 0.02) { endT = placed[k].end.seconds; pc = placed[k]; }
      if (pc && !(cfg && cfg.noFill)) { if (frame) AJ.frameFit(pc, item, seq, frame, log); else AJ.fillFrame(pc, item, seq, log); }
      if (!pc) { log.push('❌ ' + item.name + ': بريمير محطش فيديو على V1 (غالبًا الكوديك مش مدعوم). مش هغيّر طول الجرافيكس'); noVideo = true; return tt; }
      if (endT <= tt) { log.push('⚠️ مقدرتش أحدد طول: ' + item.name); endT = tt + 5; }
      log.push('✅ V1 @ ' + tt.toFixed(2) + 's: ' + label);
      segs.push({ file: curFile, start: tt, end: endT });
      AJ.footAudio(seq, item, tt, endT, log);
      return endT;
    }
    for (var f = 0; f < a.files.length; f++) {
      var item = AJ.findItemByPath(bin, a.files[f]) || AJ.findItemByPath(app.project.rootItem, a.files[f]);
      if (!item) { log.push('⚠️ مش لاقي في البروجكت: ' + a.files[f]); continue; }
      var rs = ranges[a.files[f]]; curFile = a.files[f];
      if (rs && rs.length) {
        for (var ri = 0; ri < rs.length; ri++) {
          try {
            item.setInPoint(rs[ri]['in'], 4);
            item.setOutPoint(rs[ri].out, 4);
            t = placeAt(item, t, item.name + ' [' + rs[ri]['in'] + 's → ' + rs[ri].out + 's]');
          } catch (e) { log.push('⚠️ مقدرتش أقص ' + item.name + ': ' + e); }
        }
        try { item.clearInPoint(); item.clearOutPoint(); } catch (e) {}
      } else {
        t = placeAt(item, t, item.name);
      }
    }
    var newEnd = t;
    if (R.inout && newEnd > nextStart + 0.01) log.push('⚠️ الفوتاج الجديد أطول من المساحة وغطّى على أول الفيديو اللي بعده بـ ' + (newEnd - nextStart).toFixed(1) + ' ثانية');
    if (R.inout) { try { seq.setOutPoint(newEnd); log.push('✅ الـ Out اتنقل لآخر الفوتاج'); } catch (e) {} }
    if (a.extend && newEnd > t0 && !noVideo) AJ.fitGraphics(seq, R, newEnd, log);
    if (a.srcSplit && !noVideo) AJ.splitSource(seq, R, segs, a.srcSplit, (cfg && cfg.dropdownBase) || 0, log);
    if (a.locSplit && !noVideo) AJ.splitLocation(seq, R, segs, a.locSplit, log);
    if (!R.inout && !noVideo && a.extend) { var fe = AJ.footEnd(seq); if (fe > 0 && Number(seq.end) / 254016000000 > fe + 0.02) AJ.trimTail(seq, fe, log); }
    return AJ.str({ ok: !noVideo, log: log, end: newEnd, start: t0 });
  } catch (e) {
    log.push('❌ ' + String(e.message || e) + (e.line ? ' (سطر ' + e.line + ')' : ''));
    return AJ.str({ ok: false, log: log });
  }
}
AJ.findSeq = function (name) {
  for (var i = 0; i < app.project.sequences.numSequences; i++)
    if (app.project.sequences[i].name === name) return app.project.sequences[i];
  return null;
};
AJ.findBin = function (root, name) {
  for (var i = 0; i < root.children.numItems; i++)
    if (root.children[i].type === ProjectItemType.BIN && root.children[i].name === name) return root.children[i];
  return null;
};
AJ.normName = function (s) { return String(s || '').replace(/[\s_\-]+/g, '').toLowerCase(); };
AJ.findBinDeep = function (item, names) {
  for (var i = 0; i < item.children.numItems; i++) {
    var c = item.children[i];
    if (c.type !== ProjectItemType.BIN) continue;
    for (var k = 0; k < names.length; k++) if (AJ.normName(c.name) === AJ.normName(names[k])) return c;
  }
  for (var j = 0; j < item.children.numItems; j++) {
    var d = item.children[j];
    if (d.type === ProjectItemType.BIN) { var r = AJ.findBinDeep(d, names); if (r) return r; }
  }
  return null;
};
AJ.seqIdsIn = function (bin, out) {
  for (var i = 0; i < bin.children.numItems; i++) {
    var c = bin.children[i];
    if (c.type === ProjectItemType.BIN) AJ.seqIdsIn(c, out);
    else { try { if (c.isSequence && c.isSequence()) out[c.nodeId] = 1; } catch (e) {} }
  }
  return out;
};
AJ.inRawBin = function (seq) {
  try {
    var p = seq.projectItem, root = app.project.rootItem, raw = AJ.findBinDeep(root, ['Raw Videos']);
    if (!raw) return false;
    return !!AJ.seqIdsIn(raw, {})[p.nodeId];
  } catch (e) { return false; }
};
function ajSequences(enc) {
  try {
    var a = enc ? AJ.arg(enc) : {};
    var names = [a.bin || 'سيكونس', 'سيكونس', 'سيكوانس', 'قوالب', 'Templates', 'Sequences'], bin = null;
    for (var nn = 0; nn < names.length && !bin; nn++) bin = AJ.findBinDeep(app.project.rootItem, [names[nn]]);
    var ids = bin ? AJ.seqIdsIn(bin, {}) : null;
    var raw = AJ.findBinDeep(app.project.rootItem, ['Raw Videos']);
    var rawIds = raw ? AJ.seqIdsIn(raw, {}) : {};
    var list = [];
    for (var i = 0; i < app.project.sequences.numSequences; i++) {
      var sq = app.project.sequences[i], id = null;
      try { id = sq.projectItem.nodeId; } catch (e) {}
      if (id && rawIds[id]) continue;
      if (ids && !(id && ids[id])) continue;
      list.push(sq.name);
    }
    var act = app.project.activeSequence;
    return AJ.str({ ok: true, list: list, active: act ? act.name : null, bin: bin ? bin.name : null });
  } catch (e) { return AJ.str({ ok: false, error: String(e.message || e) }); }
}
AJ.allItems = function (root, out) {
  out = out || [];
  for (var i = 0; i < root.children.numItems; i++) {
    var c = root.children[i];
    if (c.type === ProjectItemType.BIN) AJ.allItems(c, out); else out.push(c);
  }
  return out;
};
AJ.itemKey = function (it) { try { return it.nodeId; } catch (e) { return it.name; } };
function ajCaptions(enc) {
  var log = [];
  try {
    var a = AJ.arg(enc), seq = AJ.seq();
    var dir = AJ.win ? new Folder(Folder.userData.fsName + '/DZRT/subs') : new Folder(Folder('~').fsName + '/Library/Application Support/DZRT/subs');
    if (!dir.exists) dir.create();
    var stamp = (new Date()).getTime();
    var f = new File(dir.fsName + '/subs_' + stamp + '.srt');
    f.encoding = 'UTF-8'; f.lineFeed = 'Unix';
    if (!f.open('w')) throw new Error('مقدرتش أكتب ملف الترجمة');
    f.write('﻿' + String(a.srt).replace(/\r\n?/g, '\n')); f.close();
    var before = {}, list0 = AJ.allItems(app.project.rootItem);
    for (var b0 = 0; b0 < list0.length; b0++) before[AJ.itemKey(list0[b0])] = 1;
    var bin = AJ.getBin(a.binName || 'Raw Subtitles');
    app.project.importFiles([f.fsName], true, bin, false);
    var base = 'subs_' + stamp, item = null, list1 = AJ.allItems(app.project.rootItem), fresh = [];
    for (var k = 0; k < list1.length; k++) if (!before[AJ.itemKey(list1[k])]) fresh.push(list1[k]);
    for (var m = fresh.length - 1; m >= 0 && !item; m--) {
      var n = String(fresh[m].name);
      if (n.indexOf(base) === 0) item = fresh[m];
    }
    if (!item) for (var q = list1.length - 1; q >= 0 && !item; q--) if (String(list1[q].name).indexOf(base) === 0) item = list1[q];
    if (!item && fresh.length === 1) item = fresh[0];
    if (!item) throw new Error('ملف الترجمة اتعمله import بس مش لاقيه في البروجكت (' + fresh.length + ' عنصر جديد)');
    var fmt = (typeof Sequence !== 'undefined' && Sequence.CAPTION_FORMAT_SUBTITLE !== undefined) ? Sequence.CAPTION_FORMAT_SUBTITLE : 'Subtitle';
    var ok = seq.createCaptionTrack(item, a.start || 0, fmt);
    if (ok === false) throw new Error('البريمير رفض يعمل تراك الترجمة');
    log.push('✅ الترجمة: ' + a.count + ' سطر على تراك Captions جديد');
    log.push('✋ خطوة واحدة: حدّد كل الكابشنز في تراك الترجمة الجديد (' + (AJ.win ? 'Ctrl' : 'Cmd') + '+A وانت واقف عليه) ← Essential Graphics ← Track Style ← "' + (a.style || 'AJ_30 White') + '"');
    if (a.oldHint) log.push('✋ لو القالب فيه كابشنز قديمة، امسح تراك الترجمة القديم من النسخة دي (أو فضّيه في القالب مرة واحدة)');
    return AJ.str({ ok: true, log: log, srt: f.fsName });
  } catch (e) {
    log.push('❌ الترجمة: ' + String(e.message || e) + (e.line ? ' (سطر ' + e.line + ')' : ''));
    return AJ.str({ ok: false, log: log });
  }
}
AJ.blocks = function (seq) {
  var iv = [];
  for (var t = 0; t < seq.videoTracks.numTracks; t++) {
    var cl = AJ.clips(seq.videoTracks[t]);
    for (var i = 0; i < cl.length; i++) iv.push([cl[i].start.seconds, cl[i].end.seconds]);
  }
  iv.sort(function (x, y) { return x[0] - y[0]; });
  var out = [];
  for (var k = 0; k < iv.length; k++) {
    var last = out[out.length - 1];
    if (last && iv[k][0] <= last[1] + 1.0) { if (iv[k][1] > last[1]) last[1] = iv[k][1]; }
    else out.push([iv[k][0], iv[k][1]]);
  }
  return out;
};
AJ.keepFirstBlock = function (seq) {
  var b = AJ.blocks(seq);
  if (b.length <= 1) return { blocks: b.length, end: b.length ? b[0][1] : 0 };
  var cut = b[0][1] + 0.01;
  var groups = [seq.videoTracks, seq.audioTracks];
  for (var g = 0; g < groups.length; g++)
    for (var t = 0; t < groups[g].numTracks; t++) {
      var cl = AJ.clips(groups[g][t]);
      for (var i = cl.length - 1; i >= 0; i--) if (cl[i].start.seconds >= cut) { try { cl[i].remove(false, false); } catch (e) {} }
    }
  return { blocks: b.length, end: b[0][1] };
};
function ajNewFromTemplate(enc) {
  try {
    var a = AJ.arg(enc);
    var tmpl = AJ.findSeq(a.template);
    if (!tmpl) throw new Error('مش لاقي سيكونس القالب "' + a.template + '"');
    var before = {};
    for (var i = 0; i < app.project.sequences.numSequences; i++) before[app.project.sequences[i].sequenceID] = 1;
    if (!tmpl.clone()) throw new Error('مقدرتش أعمل نسخة من القالب');
    var ns = null;
    for (var j = 0; j < app.project.sequences.numSequences; j++) {
      var s = app.project.sequences[j];
      if (!before[s.sequenceID]) { ns = s; break; }
    }
    if (!ns) throw new Error('النسخة اتعملت بس مش لاقيها');
    var name = a.name || 'Raw', n = name, k = 2;
    while (AJ.findSeq(n) && AJ.findSeq(n) !== ns) n = name + ' (' + (k++) + ')';
    ns.name = n;
    try {
      var bin = AJ.dateBin(a.bin || 'Raw Videos', a.day);
      ns.projectItem.moveBin(bin);
    } catch (e) {}
    app.project.openSequence(ns.sequenceID);
    var kept = AJ.keepFirstBlock(ns);
    return AJ.str({ ok: true, name: n, id: ns.sequenceID, blocks: kept.blocks, end: kept.end });
  } catch (e) { return AJ.str({ ok: false, error: String(e.message || e) }); }
}
function ajExport(enc) {
  try {
    var a = AJ.arg(enc), seq = AJ.seq();
    var f = new File(a.preset);
    if (!f.exists) throw new Error('ملف البريسيت مش موجود: ' + a.preset);
    var folder = new Folder(a.outDir);
    if (!folder.exists) folder.create();
    var out = AJ.native(a.outDir + '/' + a.fileName + '.' + (a.ext || 'mp4'));
    app.encoder.launchEncoder();
    var job = app.encoder.encodeSequence(seq, out, AJ.native(a.preset), a.inOut ? 1 : 0, 1);
    if (a.start) app.encoder.startBatch();
    return AJ.str({ ok: true, job: String(job), out: out });
  } catch (e) { return AJ.str({ ok: false, error: String(e.message || e) }); }
}
function ajReadBack(enc) {
  try {
    var a = AJ.arg(enc), cfg = a.cfg || {}, base = cfg.dropdownBase || 0, seq = AJ.seq(), R = AJ.range(seq, false), out = { ok: true, id: seq.sequenceID, name: seq.name };
    function num(ps) { var n = AJ.find(ps, 'number', ['الأيقونة', 'الايقونة', 'أيقونة', 'ايقونة', 'النوع']) || AJ.ofKind(ps, 'number')[0]; return n ? Math.round(Number(n.p.getValue())) - base : -1; }
    function lines(clip) {
      var ps = AJ.params(clip); if (!ps) return [];
      var cnt = AJ.find(ps, 'number', ['عدد الأسطر', 'عدد الاسطر']), k = cnt ? Math.round(Number(cnt.p.getValue())) - base + 1 : 3, r = [];
      for (var i = 1; i <= Math.min(3, k); i++) { var lp = AJ.find(ps, 'text', ['سطر ' + i, 'سطر' + i]); if (lp) r.push(AJ.textOf(lp)); }
      return r;
    }
    var t1 = AJ.byName(seq, R, /RAW\s*Title\s*1|Title\s*1/i)[0], t2 = AJ.byName(seq, R, /Title\s*2/i)[0];
    if (t1 && !t1.disabled) out.temp = lines(t1);
    if (t2 && !t2.disabled) {
      out.fixed = lines(t2);
      var p2 = AJ.params(t2), chk = p2 && AJ.find(p2, 'check', ['الموقع', 'اللوكيشن']);
      if (chk && chk.p.getValue()) { var tx = AJ.ofKind(p2, 'text'); for (var q = 0; q < tx.length; q++) if (!/سطر/.test(tx[q].name)) { out.fixedLoc = AJ.textOf(tx[q]); break; } }
    }
    var src = AJ.byName(seq, R, /AJ\s*-\s*Source/i)[0];
    if (src && !src.disabled) { var ps = AJ.params(src); if (ps) { var st = AJ.find(ps, 'text', ['المصدر', 'مصدر']) || AJ.ofKind(ps, 'text')[0]; out.source = { handle: st ? AJ.textOf(st) : '', icon: num(ps) }; } }
    var ld = AJ.byName(seq, R, /Location\s*Date/i)[0];
    if (ld && !ld.disabled) { var pl = AJ.params(ld); if (pl) { var lt = AJ.find(pl, 'text', ['نص', 'التاريخ']) || AJ.ofKind(pl, 'text')[0]; out.right = { text: lt ? AJ.textOf(lt) : '', icon: num(pl) }; } }
    var inf = AJ.byName(seq, R, /Info\s*Date/i)[0];
    out.hasInfo = !!inf;
    if (inf && !inf.disabled) { var pi = AJ.params(inf); if (pi) { var it = AJ.find(pi, 'text', ['النص', 'نص', 'الموقع']) || AJ.ofKind(pi, 'text')[0]; out.left = { text: it ? AJ.textOf(it) : '', icon: num(pi) }; } }
    var nm = AJ.byName(seq, R, /AJ\s*-\s*Name/i)[0];
    if (nm && !nm.disabled) { var pn = AJ.params(nm); if (pn) { var tx2 = AJ.ofKind(pn, 'text'), a1 = AJ.find(pn, 'text', ['الإسم', 'الاسم', 'اسم']) || tx2[0], a2 = AJ.find(pn, 'text', ['الصفة', 'الصفه', 'التايتل', 'المنصب']) || (tx2[1] !== a1 ? tx2[1] : null); out.speaker = { name: a1 ? AJ.textOf(a1) : '', title: a2 ? AJ.textOf(a2) : '' }; } }
    return AJ.str(out);
  } catch (e) { return AJ.str({ ok: false, error: String(e.message || e) }); }
}
AJ.ioOf = function (s) {
  var end = Number(s.end) / 254016000000, a = 0, b = end;
  try { a = s.getInPointAsTime().seconds; } catch (e) { try { a = Number(s.getInPoint()); } catch (e2) {} }
  try { b = s.getOutPointAsTime().seconds; } catch (e) { try { b = Number(s.getOutPoint()); } catch (e2) {} }
  if (!(a >= 0) || a > end) a = 0;
  if (!(b > a) || b > end + 0.01) b = end;
  return { a: a, b: b, end: end, has: a > 0.01 || b < end - 0.05 };
};
function ajSubInfo() {
  try {
    var s = app.project.activeSequence;
    if (!s) return AJ.str({ ok: false, error: 'مفيش سيكونس مفتوحة' });
    var io = AJ.ioOf(s);
    return AJ.str({ ok: true, name: s.name, id: s.sequenceID, a: io.a, b: io.b, end: io.end, hasIO: io.has });
  } catch (e) { return AJ.str({ ok: false, error: String(e.message || e) }); }
}
function ajSubAudio(enc) {
  try {
    var a = AJ.arg(enc), s = AJ.seq();
    var preset = new File(app.path + (AJ.win ? '/' : 'Contents/') + 'Settings/EncoderPresets/WAV_Mono_16bit_16kHz.epr');
    if (!preset.exists) throw new Error('مش لاقي بريسيت الصوت في بريمير');
    var out = new File(a.path); if (out.exists) out.remove();
    var r = s.exportAsMediaDirect(out.fsName, preset.fsName, a.io ? 1 : 0);
    if (!new File(a.path).exists) throw new Error('الإكسبورت مطلعش ملف: ' + r);
    var io = AJ.ioOf(s);
    return AJ.str({ ok: true, path: a.path, a: a.io ? io.a : 0, b: a.io ? io.b : io.end, name: s.name });
  } catch (e) { return AJ.str({ ok: false, error: String(e.message || e) }); }
}
function ajSubPlayhead() {
  try { var s = app.project.activeSequence; if (!s) return AJ.str({ ok: false });
    return AJ.str({ ok: true, t: s.getPlayerPosition().seconds, id: s.sequenceID }); } catch (e) { return AJ.str({ ok: false }); }
}
function ajSubSeek(enc) {
  try { var a = AJ.arg(enc), s = app.project.activeSequence; if (!s) return AJ.str({ ok: false });
    var t = AJ.secs(Math.max(0, a.t)); s.setPlayerPosition(t.ticks); return AJ.str({ ok: true }); } catch (e) { return AJ.str({ ok: false, error: String(e) }); }
}
AJ.textParam = function (clip) {
  var pp = AJ.params(clip); if (!pp) return null;
  var t = AJ.ofKind(pp, 'text'); return t.length ? t[0] : null;
};
AJ.itemByNode = function (nodeId, name) {
  var all = AJ.allItems(app.project.rootItem), byName = null;
  for (var i = 0; i < all.length; i++) {
    try { if (nodeId && all[i].nodeId === nodeId) return all[i]; } catch (e) {}
    if (!byName && name && all[i].name === name && all[i].type !== 2) byName = all[i];
  }
  return byName;
};
function ajSubDetectMogrt() {
  try {
    var s = app.project.activeSequence; if (!s) throw new Error('مفيش سيكونس مفتوحة');
    var sel = s.getSelection(), pick = null, tIdx = -1;
    for (var i = 0; i < sel.length && !pick; i++) if (AJ.textParam(sel[i])) pick = sel[i];
    if (!pick) throw new Error('حدّد كليب موجرت فيه نص على التايم لاين الأول');
    for (var t = 0; t < s.videoTracks.numTracks && tIdx < 0; t++) {
      var tr = s.videoTracks[t];
      for (var c = 0; c < tr.clips.numItems; c++) if (tr.clips[c].nodeId === pick.nodeId) { tIdx = t; break; }
    }
    var pi = pick.projectItem;
    return AJ.str({ ok: true, name: pi ? pi.name : pick.name, nodeId: pi ? pi.nodeId : '', track: tIdx + 1, dur: pick.end.seconds - pick.start.seconds });
  } catch (e) { return AJ.str({ ok: false, error: String(e.message || e) }); }
}
function ajSubPlaceMogrt(enc) {
  var log = [];
  try {
    var a = AJ.arg(enc), s = AJ.seq();
    var pi = AJ.itemByNode(a.nodeId, a.name); if (!pi) throw new Error('مش لاقي الموجرت "' + a.name + '" في البروجكت');
    var n = Math.max(1, a.track || 2); while (s.videoTracks.numTracks < n) { try { app.enableQE(); qe.project.getActiveSequence().addTracks(1, s.videoTracks.numTracks, 0); } catch (e) { break; } }
    var tr = AJ.vtrack(s, n); if (!tr) throw new Error('مفيش تراك V' + n);
    if (a.replace) { var old = AJ.clips(AJ.vtrack(s, a.replace.track) || tr), rm = 0; for (var o = old.length - 1; o >= 0; o--) if (old[o].name === a.replace.name) { old[o].remove(false, false); rm++; } if (rm) log.push('🗑 شلت ' + rm + ' سطر قديم من V' + a.replace.track); }
    var done = 0, stretched = 0, qeOk = false;
    if (a.mode === 'stretch') { try { app.enableQE(); qeOk = !!qe.project.getActiveSequence(); } catch (e) {} }
    for (var i = 0; i < a.items.length; i++) {
      var it = a.items[i], st = a.start + it.start, en = a.start + it.end;
      tr.overwriteClip(pi, st);
      var cl = null, list = AJ.clips(tr);
      for (var k = 0; k < list.length; k++) if (Math.abs(list[k].start.seconds - st) < 0.02) { cl = list[k]; break; }
      if (!cl) { log.push('⚠️ سطر ' + (i + 1) + ': الموجرت منزلش'); continue; }
      var tp = AJ.textParam(cl); if (tp) AJ.setText(tp, it.text);
      var nat = cl.end.seconds - cl.start.seconds;
      if (a.mode === 'trim') cl.end = AJ.secs(en);
      else if (a.mode === 'stretch') {
        var ok = false;
        if (qeOk) try {
          var qt = qe.project.getActiveSequence().getVideoTrackAt(n - 1);
          for (var q = 0; q < qt.numItems; q++) { var qi = qt.getItemAt(q); if (qi && qi.type !== 'Empty' && Math.abs(Number(qi.start.secs) - st) < 0.03) { qi.setSpeed(nat / Math.max(0.2, en - st), '', false, false, false); ok = true; break; } }
        } catch (e) {}
        if (ok) stretched++; else cl.end = AJ.secs(en);
      }
      done++;
    }
    log.push('✅ ' + done + ' سطر نزلوا كموجرت "' + pi.name + '" على V' + n + (a.mode === 'stretch' ? ' (اتمطوا ' + stretched + (stretched < done ? '، والباقي اتقصوا' : '') + ')' : ''));
    return AJ.str({ ok: done > 0, log: log });
  } catch (e) { log.push('❌ ' + String(e.message || e)); return AJ.str({ ok: false, log: log }); }
}
function ajSubReadBack() {
  try {
    var s = app.project.activeSequence; if (!s) throw new Error('مفيش سيكونس مفتوحة');
    var groups = [];
    for (var t = 0; t < s.videoTracks.numTracks; t++) {
      var byName = {}, tr = s.videoTracks[t];
      for (var c = 0; c < tr.clips.numItems; c++) {
        var cl = tr.clips[c], tp = null; try { tp = AJ.textParam(cl); } catch (e) {}
        if (!tp) continue; var tx = AJ.trimName(AJ.textOf(tp)); if (!tx) continue;
        var k = cl.name; (byName[k] = byName[k] || []).push({ start: cl.start.seconds, end: cl.end.seconds, text: tx });
      }
      for (var nm in byName) if (byName[nm].length >= 3) groups.push({ kind: 'mogrt', label: nm + ' · V' + (t + 1), track: t + 1, name: nm, caps: byName[nm] });
    }
    var srts = [], all = AJ.allItems(app.project.rootItem);
    for (var i = 0; i < all.length; i++) { var it = all[i], p = ''; if (!/\.srt$/i.test(it.name)) continue; try { p = it.getMediaPath(); } catch (e) {} if (p) srts.push({ kind: 'srt', label: it.name, path: p }); }
    return AJ.str({ ok: true, groups: groups, srts: srts, id: s.sequenceID });
  } catch (e) { return AJ.str({ ok: false, error: String(e.message || e) }); }
}
AJ.bn = function (s) { return String(s || '').replace(/[ـ\s_\-]+/g, '').toLowerCase(); };
AJ.brkSet = function (pp, text) {
  var d = AJ.parse(pp.p.getValue());
  d.textEditValue = text;
  if (d.fontTextRunLength && text.length) d.fontTextRunLength = [text.length];
  pp.p.setValue(AJ.str(d), true);
};
AJ.brkSeq = function (name) {
  var n = AJ.bn(name);
  for (var i = 0; i < app.project.sequences.numSequences; i++)
    if (AJ.bn(app.project.sequences[i].name) === n) return app.project.sequences[i];
  return null;
};
AJ.brkMain = function (seq, mog) {
  var n = AJ.bn(mog), best = null;
  for (var t = 0; t < seq.videoTracks.numTracks; t++) {
    var cl = AJ.clips(seq.videoTracks[t]), mine = [];
    for (var i = 0; i < cl.length; i++) if (AJ.bn(cl[i].name) === n) mine.push(cl[i]);
    if (!mine.length) continue;
    if (!best || mine[0].start.seconds < best.clips[0].start.seconds - 0.01 || (Math.abs(mine[0].start.seconds - best.clips[0].start.seconds) < 0.01 && mine.length > best.clips.length)) best = { track: t, clips: mine };
  }
  return best;
};
AJ.brkFirstClip = function (seq, nameNorm) {
  for (var t = 0; t < seq.videoTracks.numTracks; t++) {
    var cl = AJ.clips(seq.videoTracks[t]);
    for (var i = 0; i < cl.length; i++) if (AJ.bn(cl[i].name) === nameNorm) return cl[i];
  }
  return null;
};
AJ.brkSlider = function (ps) {
  var nums = AJ.ofKind(ps, 'number'), pick = null;
  for (var i = 0; i < nums.length; i++) { var nm = AJ.trimName(nums[i].name); if (!nm || /size|slider|حجم|خط/i.test(nm)) { pick = nums[i]; break; } }
  return pick;
};
AJ.brkFields = function (ps) {
  var out = [];
  for (var i = 0; i < ps.length; i++) if (ps[i].kind === 'text') {
    var d = {}; try { d = AJ.parse(ps[i].p.getValue()); } catch (e) {}
    out.push({ name: AJ.trimName(ps[i].name), font: d.fontEditValue ? d.fontEditValue[0] : '', size: d.fontSizeEditValue ? d.fontSizeEditValue[0] : 0, text: d.textEditValue || '' });
  }
  return out;
};
function ajBrkInfo(enc) {
  try {
    var a = AJ.arg(enc), res = {};
    for (var i = 0; i < a.types.length; i++) {
      var ty = a.types[i], seq = AJ.brkSeq(ty.seq), r = { found: !!seq };
      if (seq) {
        var m = AJ.brkMain(seq, ty.mog);
        r.cards = m ? m.clips.length : 0;
        if (m) {
          var ps = AJ.params(m.clips[0]) || [];
          r.fields = AJ.brkFields(ps);
          var sl = AJ.brkSlider(ps); r.size = sl ? Number(sl.value) : null;
          r.track = m.track + 1;
        }
      }
      res[ty.id] = r;
    }
    return AJ.str({ ok: true, types: res, project: app.project.name });
  } catch (e) { return AJ.str({ ok: false, error: String(e.message || e) }); }
}
function ajBrkBuild(enc) {
  var log = [];
  try {
    var a = AJ.arg(enc), N = a.cards.length, T = N * 10;
    if (!N) throw new Error('مفيش أخبار');
    var tmpl = AJ.brkSeq(a.seq);
    if (!tmpl) throw new Error('مش لاقي سيكونس القالب "' + a.seq + '" في البروجكت المفتوح');
    var before = {};
    for (var i = 0; i < app.project.sequences.numSequences; i++) before[app.project.sequences[i].sequenceID] = 1;
    if (!tmpl.clone()) throw new Error('مقدرتش أعمل نسخة من القالب');
    var seq = null;
    for (var j = 0; j < app.project.sequences.numSequences; j++) if (!before[app.project.sequences[j].sequenceID]) { seq = app.project.sequences[j]; break; }
    if (!seq) throw new Error('النسخة اتعملت بس مش لاقيها');
    var name = a.name || 'عاجل', nn = name, k2 = 2;
    while (AJ.findSeq(nn) && AJ.findSeq(nn) !== seq) nn = name + ' (' + (k2++) + ')';
    seq.name = nn;
    try { seq.projectItem.moveBin(AJ.dateBin(a.bin || 'عواجل', a.day)); } catch (e) {}
    app.project.openSequence(seq.sequenceID);
    log.push('✅ سيكونس جديدة من "' + tmpl.name + '": ' + nn);
    var m = AJ.brkMain(seq, a.mog);
    if (!m) throw new Error('مش لاقي موجرت "' + a.mog + '" في القالب');
    var mtr = seq.videoTracks[m.track], mogItem = m.clips[0].projectItem, mogN = AJ.bn(a.mog);
    for (var t = 0; t < seq.videoTracks.numTracks; t++) {
      if (t === m.track) continue;
      var oc = AJ.clips(seq.videoTracks[t]);
      for (var q = oc.length - 1; q >= 0; q--) if (AJ.bn(oc[q].name) === mogN) { try { oc[q].remove(false, false); } catch (e) {} }
    }
    var mains = m.clips;
    for (var r = mains.length - 1; r >= N; r--) { try { mains[r].remove(false, false); } catch (e) {} }
    var cards = [];
    for (var c = 0; c < N; c++) {
      var cl = null, st = c * 10;
      if (c < mains.length) cl = mains[c];
      else {
        mtr.overwriteClip(mogItem, st);
        var lst = AJ.clips(mtr);
        for (var z = 0; z < lst.length; z++) if (Math.abs(lst[z].start.seconds - st) < 0.02) { cl = lst[z]; break; }
      }
      if (!cl) { log.push('❌ كارت ' + (c + 1) + ': الموجرت منزلش'); continue; }
      try { if (Math.abs(cl.start.seconds - st) > 0.02) log.push('⚠️ كارت ' + (c + 1) + ' بيبدأ عند ' + cl.start.seconds.toFixed(2) + 's'); } catch (e) {}
      try { if (Math.abs(cl.end.seconds - (st + 10)) > 0.02) cl.end = AJ.secs(st + 10); } catch (e) {}
      cards.push(cl);
    }
    for (var ci = 0; ci < cards.length; ci++) {
      var cd = a.cards[ci], ps = AJ.params(cards[ci]);
      if (!ps) { log.push('⚠️ كارت ' + (ci + 1) + ': مش موجرت'); continue; }
      var set = [];
      for (var fname in cd.texts) if (cd.texts.hasOwnProperty(fname)) {
        var pp = AJ.find(ps, 'text', [fname]);
        if (pp) { AJ.brkSet(pp, cd.texts[fname]); set.push(fname); } else log.push('⚠️ كارت ' + (ci + 1) + ': مش لاقي خانة "' + fname + '"');
      }
      var smallSrc = AJ.find(ps, 'text', ['المصدر']);
      if (smallSrc && a.clearSmall && AJ.textOf(smallSrc)) AJ.brkSet(smallSrc, '');
      if (cd.count !== undefined && cd.count !== null) { var dd = AJ.find(ps, 'number', ['عدد الأخبار']); if (dd) dd.p.setValue(cd.count, true); }
      if (cd.size) { var sl = AJ.brkSlider(ps); if (sl) { try { sl.p.setValue(cd.size, true); } catch (e) { log.push('⚠️ حجم الخط: ' + e); } } }
      log.push('✅ كارت ' + (ci + 1) + ' (' + (ci * 10) + '–' + (ci * 10 + 10) + 's): ' + set.join(' + ') + (cd.size ? ' · خط ' + cd.size : ''));
    }
    var picTrack = 0, keepV1 = (m.track === 0);
    for (var vt = 0; vt < seq.videoTracks.numTracks; vt++) {
      if (vt === m.track || (vt === picTrack && !keepV1)) continue;
      var vc = AJ.clips(seq.videoTracks[vt]);
      for (var x = vc.length - 1; x >= 0; x--) {
        try {
          if (vc[x].start.seconds >= T - 0.01) vc[x].remove(false, false);
          else if (vc[x].end.seconds > T + 0.01) vc[x].end = AJ.secs(T);
        } catch (e) {}
      }
    }
    var tl = AJ.brkFirstClip(seq, AJ.bn('Time Line'));
    if (tl) { var tps = AJ.params(tl), tdd = tps ? AJ.find(tps, 'number', ['عدد الأخبار']) : null; if (tdd) { tdd.p.setValue(a.timeline, true); log.push('✅ Time Line: ' + N + ' أخبار'); } else log.push('⚠️ Time Line: مش لاقي "عدد الأخبار"'); }
    else log.push('⚠️ مفيش Time Line في القالب');
    var lg = AJ.brkFirstClip(seq, AJ.bn('Logo AJA'));
    if (lg && !keepV1) { var lps = AJ.params(lg), lck = lps ? AJ.find(lps, 'check', ['أبيض/أسود']) : null; if (lck && !lck.value) { lck.p.setValue(true, true); log.push('✅ اللوجو: أبيض عشان يبان على الصورة'); } }
    var ar = AJ.brkFirstClip(seq, AJ.bn('أرشيف'));
    if (ar) {
      if (a.archive === null || a.archive === undefined || a.archive < 0) { ar.disabled = true; log.push('⛔ أرشيف: Disable'); }
      else { ar.disabled = false; var aps = AJ.params(ar), adp = aps ? AJ.find(aps, 'number', ['Archive']) : null; if (adp) adp.p.setValue(a.archive, true); log.push('✅ أرشيف: ' + (a.archive === 0 ? 'صورة أرشيفية' : 'فيديو أرشيفي')); }
    }
    var so = AJ.brkFirstClip(seq, AJ.bn('Source Breaking News'));
    if (so) {
      if (!a.source || !a.source.text) { so.disabled = true; log.push('⛔ المصدر: Disable'); }
      else {
        so.disabled = false; var sps = AJ.params(so);
        if (sps) { var stx = AJ.find(sps, 'text', ['TEXT Video Source']); if (stx) AJ.brkSet(stx, a.source.text); var sdd = AJ.find(sps, 'number', ['Video Source']); if (sdd && a.source.icon >= 0) sdd.p.setValue(a.source.icon, true); }
        log.push('✅ المصدر: ' + a.source.text);
      }
    }
    if (!keepV1) {
      var v1 = seq.videoTracks[0], old = AJ.clips(v1);
      for (var o = old.length - 1; o >= 0; o--) { try { old[o].remove(false, false); } catch (e) {} }
      var medias = a.medias || (a.media ? [a.media] : []), fits = a.fits || (a.fit ? [a.fit] : []);
      if (medias.length) {
        var bin = AJ.getBin('Breaking Downloads'), M = medias.length;
        app.project.importFiles(medias, true, bin, false);
        for (var mi = 0; mi < M; mi++) {
          var st0 = mi * 10, en0 = (mi === M - 1) ? T : (mi + 1) * 10;
          var item = AJ.findItemByPath(bin, medias[mi]) || AJ.findItemByPath(app.project.rootItem, medias[mi]);
          if (!item) { log.push('⚠️ مش لاقي الملف في البروجكت: ' + medias[mi]); continue; }
          v1.overwriteClip(item, st0);
          var pc = null, pl = AJ.clips(v1);
          for (var y = 0; y < pl.length; y++) if (Math.abs(pl[y].start.seconds - st0) < 0.02) { pc = pl[y]; break; }
          if (!pc) { log.push('❌ بريمير محطش ' + item.name + ' على V1 (غالبًا الكوديك)'); continue; }
          AJ.fillFrame(pc, item, seq, log);
          if (fits[mi]) AJ.applyFit(pc, item, seq, fits[mi], log);
          var vEnd = pc.end.seconds;
          if (vEnd > en0 + 0.01) pc.end = AJ.secs(en0);
          else if (vEnd < en0 - 0.5) { try { pc.end = AJ.secs(en0); } catch (e) {} if (pc.end.seconds < en0 - 0.5) log.push('⚠️ ' + item.name + ' أقصر من مكانه (' + (vEnd - st0).toFixed(1) + 's من ' + (en0 - st0) + 's)'); }
          if (!fits[mi] && /[.](jpe?g|png|webp|heic|tiff?|bmp|gif)$/i.test(medias[mi])) AJ.brkTop(pc, item, seq, log, (a.tops || [])[mi] || null);
          var a1 = seq.audioTracks.numTracks ? AJ.clips(seq.audioTracks[0]) : [];
          for (var u = a1.length - 1; u >= 0; u--) if (Math.abs(a1[u].start.seconds - st0) < 0.02 && a1[u].name === pc.name) { try { a1[u].remove(false, false); } catch (e) {} }
          log.push('✅ V1: ' + item.name + ' (' + st0 + '–' + pc.end.seconds.toFixed(1) + 's)');
        }
      } else log.push('✋ V1 فاضي: حط الصورة أو الفيديو تحت');
    }
    var loopItem = null, endItem = null, endDur = 0;
    for (var at = 0; at < seq.audioTracks.numTracks; at++) {
      var acl = AJ.clips(seq.audioTracks[at]);
      for (var w = acl.length - 1; w >= 0; w--) {
        var pi = null; try { pi = acl[w].projectItem; } catch (e) {}
        var nm = String(acl[w].name);
        if (/loop_?end/i.test(nm)) { if (!endItem) { endItem = pi; try { endDur = acl[w].end.seconds - acl[w].start.seconds; } catch (e) {} } else { try { var dd2 = acl[w].end.seconds - acl[w].start.seconds; if (dd2 < endDur) endDur = dd2; } catch (e) {} } }
        else if (/breaking.*loop|loop/i.test(nm)) { if (!loopItem) loopItem = pi; }
        try { acl[w].remove(false, false); } catch (e) {}
      }
    }
    if (!loopItem || !endItem) {
      var all = AJ.allItems(app.project.rootItem);
      for (var ai = 0; ai < all.length; ai++) {
        var an = String(all[ai].name);
        if (!endItem && /Breaking_News_Loop_End/i.test(an)) endItem = all[ai];
        if (!loopItem && /Breaking_News_Loop\.wav$/i.test(an)) loopItem = all[ai];
      }
    }
    var atr = seq.audioTracks.numTracks > 1 ? seq.audioTracks[1] : seq.audioTracks[0];
    var music = { loops: 0 };
    if (!loopItem || !endItem) log.push('⚠️ مش لاقي ملفات المزيكا (Loop / Loop_End)');
    else {
      var endLen = endDur > 0.5 ? endDur : 0;
      if (!endLen) {
        atr.overwriteClip(endItem, T + 30);
        var ec = null, el = AJ.clips(atr);
        for (var e1 = 0; e1 < el.length; e1++) if (Math.abs(el[e1].start.seconds - (T + 30)) < 0.05) ec = el[e1];
        endLen = ec ? ec.end.seconds - ec.start.seconds : 3.12;
        if (ec) ec.remove(false, false);
      }
      if (endLen > T) endLen = T;
      var cut = T - endLen, tt = 0, guard = 0;
      while (tt < cut - 0.04 && guard++ < 20) {
        atr.overwriteClip(loopItem, tt);
        var lc = null, ll = AJ.clips(atr);
        for (var l1 = 0; l1 < ll.length; l1++) if (Math.abs(ll[l1].start.seconds - tt) < 0.05) lc = ll[l1];
        if (!lc) break;
        if (lc.end.seconds > cut) lc.end = AJ.secs(cut);
        tt = lc.end.seconds; music.loops++;
      }
      atr.overwriteClip(endItem, cut);
      var lastC = AJ.clips(atr);
      for (var e2 = 0; e2 < lastC.length; e2++) if (Math.abs(lastC[e2].start.seconds - cut) < 0.05 && lastC[e2].end.seconds > T + 0.01) lastC[e2].end = AJ.secs(T);
      music.endStart = cut; music.endLen = endLen;
      log.push('🎵 Loop ×' + music.loops + ' لحد ' + cut.toFixed(2) + 's، والقفلة ' + cut.toFixed(2) + '→' + T.toFixed(2) + 's');
    }
    try { seq.setOutPoint(T); seq.setInPoint(0); } catch (e) {}
    return AJ.str({ ok: true, log: log, name: nn, id: seq.sequenceID, total: T, music: music });
  } catch (e) {
    log.push('❌ ' + String(e.message || e) + (e.line ? ' (سطر ' + e.line + ')' : ''));
    return AJ.str({ ok: false, log: log });
  }
}
function ajBrkReadBack(enc) {
  try {
    var a = enc ? AJ.arg(enc) : {}, seq = AJ.seq(), out = { ok: true, name: seq.name, video: [], audio: [] };
    for (var t = 0; t < seq.videoTracks.numTracks; t++) {
      var cl = AJ.clips(seq.videoTracks[t]);
      for (var i = 0; i < cl.length; i++) {
        var o = { v: t + 1, name: cl[i].name, a: +cl[i].start.seconds.toFixed(2), b: +cl[i].end.seconds.toFixed(2), off: !!cl[i].disabled };
        var ps = AJ.params(cl[i]);
        if (ps) { o.p = {}; for (var j = 0; j < ps.length; j++) { var k = AJ.trimName(ps[j].name) || ('#' + j); o.p[k] = ps[j].kind === 'text' ? AJ.textOf(ps[j]) : ps[j].value; } }
        out.video.push(o);
      }
    }
    for (var at = 0; at < seq.audioTracks.numTracks; at++) {
      var ac = AJ.clips(seq.audioTracks[at]);
      for (var x = 0; x < ac.length; x++) out.audio.push({ a: at + 1, name: ac[x].name, s: +ac[x].start.seconds.toFixed(2), e: +ac[x].end.seconds.toFixed(2) });
    }
    return AJ.str(out);
  } catch (e) { return AJ.str({ ok: false, error: String(e.message || e) }); }
}
AJ.qeClipAt = function (trackIndex, start) {
  var tr = qe.project.getActiveSequence().getVideoTrackAt(trackIndex);
  for (var i = 0; i < tr.numItems; i++) { var z = tr.getItemAt(i); if (String(z.type) !== 'Empty' && Math.abs(z.start.secs - start) < 0.02) return z; }
  return null;
};
AJ.trackFree = function (track, a, b) {
  var c = AJ.clips(track);
  for (var i = 0; i < c.length; i++) if (c[i].start.seconds < b - 0.01 && c[i].end.seconds > a + 0.01) return false;
  return true;
};
AJ.compOf = function (clip, match) {
  for (var i = 0; i < clip.components.numItems; i++) if (String(clip.components[i].matchName) === match) return clip.components[i];
  return null;
};
AJ.COVER = 'DZRT تغطية';
AJ.onlyCovers = function (track) { var c = AJ.clips(track); for (var i = 0; i < c.length; i++) if (String(c[i].name).indexOf(AJ.COVER) !== 0) return false; return true; };
AJ.hasGraphics = function (track) { return !AJ.onlyCovers(track); };
AJ.projByPath = function (path) {
  var want = AJ.np(path);
  for (var i = 0; i < app.projects.numProjects; i++) if (AJ.np(app.projects[i].path) === want) return app.projects[i];
  return null;
};
function ajBlurClose(enc) {
  try {
    var a = AJ.arg(enc), p = a.path ? AJ.projByPath(a.path) : app.project;
    if (!p) throw new Error('البروجكت مش مفتوح');
    if (a.seqId) { var ok = false; for (var i = 0; i < p.sequences.numSequences; i++) if (p.sequences[i].sequenceID === a.seqId) ok = true; if (!ok) throw new Error('السيكونس مش في البروجكت ده'); }
    var path = String(p.path), name = String(p.name);
    p.save();
    if (app.projects.numProjects === 1 && a.hold) {
      var hf = new File(a.hold);
      if (!hf.parent.exists) hf.parent.create();
      if (!AJ.projByPath(a.hold)) { if (hf.exists) app.openDocument(AJ.native(a.hold), true, true, true); else app.newProject(AJ.native(a.hold)); }
      if (!AJ.projByPath(a.hold) || app.projects.numProjects < 2) throw new Error('مقدرتش أفتح بروجكت على الجنب، مش هقفل ' + name + ' عشان البانل ما يتقفلش');
    }
    if (app.projects.numProjects < 2) throw new Error(name + ' هو البروجكت الوحيد المفتوح، ولو اتقفل البانل هيتقفل. افتح أي بروجكت تاني ودوس تاني');
    if (!p.closeDocument(1, 0)) throw new Error('بريمير مقفلش البروجكت');
    return AJ.str({ ok: true, path: path, name: name });
  } catch (e) { return AJ.str({ ok: false, error: String(e.message || e) }); }
}
function ajBlurOpen(enc) {
  try {
    var a = AJ.arg(enc), p = AJ.projByPath(a.path);
    if (!p) { app.openDocument(AJ.native(a.path), true, true, true); p = AJ.projByPath(a.path); }
    if (!p) throw new Error('مقدرتش أفتح ' + a.path);
    var seq = null;
    for (var i = 0; i < p.sequences.numSequences; i++) if (p.sequences[i].sequenceID === a.seqId) seq = p.sequences[i];
    if (!seq) throw new Error('السيكونس مش موجودة بعد الفتح');
    p.openSequence(seq.sequenceID);
    if (a.hold) { var hp = AJ.projByPath(a.hold); if (hp && hp !== p) try { hp.closeDocument(0, 0); } catch (eh) {} }
    var n = 0, v1 = AJ.clips(seq.videoTracks[0]);
    for (var j = 0; j < v1.length; j++) for (var k = 0; k < v1[j].components.numItems; k++) if (v1[j].components[k].matchName === 'AE.Impact_Blur_FX') n++;
    return AJ.str({ ok: true, blurs: n, seq: String(seq.name) });
  } catch (e) { return AJ.str({ ok: false, error: String(e.message || e) }); }
}
function ajCover(enc) {
  var log = [], done = 0;
  try {
    var a = AJ.arg(enc), seq = AJ.seq(); app.enableQE();
    var v1 = AJ.clips(seq.videoTracks[0]);
    var fxB = qe.project.getVideoEffectByName('Gaussian Blur'), fxC = qe.project.getVideoEffectByName('Rounded Crop');
    if (!fxB || !fxC) throw new Error('مش لاقي إيفكت Gaussian Blur أو Rounded Crop في بريمير');
    if (a.replace) for (var rt = 1; rt < seq.videoTracks.numTracks; rt++) { var rc = AJ.clips(seq.videoTracks[rt]); for (var ri = rc.length - 1; ri >= 0; ri--) if (String(rc[ri].name).indexOf(AJ.COVER) === 0 && rc[ri].start.seconds >= (a.a || 0) - 0.02 && rc[ri].start.seconds < (a.b || 1e9)) rc[ri].remove(false, false); }
    for (var i = 0; i < a.covers.length; i++) {
      var c = a.covers[i];
      for (var j = 0; j < v1.length; j++) {
        var o = v1[j], it = o.projectItem;
        if (!it || o.disabled || (c.file && AJ.np(it.getMediaPath()) !== AJ.np(c.file))) continue;
        var s0 = Math.max(o.inPoint.seconds, c.from === undefined ? 0 : c.from), s1 = Math.min(o.outPoint.seconds, c.to === undefined ? 1e9 : c.to);
        if (s1 - s0 < 0.1) continue;
        var t0 = o.start.seconds + s0 - o.inPoint.seconds, t1 = t0 + s1 - s0;
        var vi = 1;
        if (a.oneTrack) {
          if (a._vi === undefined) {
            if (!(AJ.onlyCovers(seq.videoTracks[1]) && !AJ.hasGraphics(seq.videoTracks[1]))) {
              var nt1 = seq.videoTracks.numTracks; qe.project.getActiveSequence().addTracks(1, 1, 0);
              if (seq.videoTracks.numTracks !== nt1 + 1 || seq.videoTracks[1].clips.numItems) { log.push('⚠️ مقدرتش أضيف تراك البلور'); break; }
              log.push('➕ تراك V2 للبلور، والجرافيكس طلعت تراك لفوق');
            }
            a._vi = 1;
          }
          vi = a._vi;
          if (!AJ.trackFree(seq.videoTracks[vi], t0, t1)) { log.push('⚠️ في بلور تاني في نفس الوقت (' + t0.toFixed(1) + 's)، مش هزود تراك: راجعه'); continue; }
        }
        else while (vi < seq.videoTracks.numTracks && !AJ.trackFree(seq.videoTracks[vi], t0, t1) && AJ.onlyCovers(seq.videoTracks[vi])) vi++;
        if (!a.oneTrack && (vi >= seq.videoTracks.numTracks || !AJ.trackFree(seq.videoTracks[vi], t0, t1) || AJ.hasGraphics(seq.videoTracks[vi]))) {
          var nt = seq.videoTracks.numTracks;
          qe.project.getActiveSequence().addTracks(1, vi, 0);
          if (seq.videoTracks.numTracks !== nt + 1 || seq.videoTracks[vi].clips.numItems) { log.push('⚠️ مقدرتش أضيف تراك، محتاج تغطية يدوي لـ ' + (c.label || 'لوجو')); continue; }
          log.push('➕ ضفت تراك V' + (vi + 1) + ' للتغطية، والجرافيكس طلعت تراك لفوق');
        }
        var at = -1;
        for (var q = seq.audioTracks.numTracks - 1; q > 0; q--) if (!seq.audioTracks[q].clips.numItems) { at = q; break; }
        if (at < 0) { log.push('⚠️ مفيش تراك صوت فاضي، معملتش التغطية عشان ممسحش صوت'); break; }
        it.setInPoint(s0, 4); it.setOutPoint(s1, 4);
        try { seq.overwriteClip(it, t0, vi, at); }
        catch (eo) { try { it.clearInPoint(); it.clearOutPoint(); } catch (e00) {} log.push('⚠️ التغطية متحطتش عند ' + t0.toFixed(1) + 's: ' + eo); continue; }
        try { it.clearInPoint(); it.clearOutPoint(); } catch (e0) {}
        var au = AJ.clips(seq.audioTracks[at]); for (var u = au.length - 1; u >= 0; u--) au[u].remove(false, false);
        var n = null, v2 = AJ.clips(seq.videoTracks[vi]);
        for (var k = 0; k < v2.length; k++) if (Math.abs(v2[k].start.seconds - t0) < 0.02) n = v2[k];
        var z = AJ.qeClipAt(vi, t0);
        if (!n || !z) { log.push('⚠️ التغطية متحطتش عند ' + t0.toFixed(1) + 's'); continue; }
        var m0 = AJ.compOf(o, 'AE.ADBE Motion'), m1 = AJ.compOf(n, 'AE.ADBE Motion');
        for (var p = 0; p < 6; p++) { try { m1.properties[p].setValue(m0.properties[p].getValue(), true); } catch (e1) {} }
        if (m0.properties[0].isTimeVarying() || m0.properties[1].isTimeVarying()) log.push('⚠️ الكليب الأصلي عليه حركة (Keyframes): راجع مكان التغطية');
        z.addVideoEffect(fxC); z.addVideoEffect(fxB);
        var B = AJ.compOf(n, 'AE.Impact_Blur_FX'), C = AJ.compOf(n, 'AE.Impact_Crop_FX');
        B.properties[3].setValue(a.amount || 3, true);
        var ks = c.keys && c.keys.length ? c.keys : [[s0, c.cx, c.cy, c.w, c.h]], W = ks[0][3], H = ks[0][4];
        C.properties[1].setValue((1 - W) * 50, true); C.properties[2].setValue((1 - W) * 50, true);
        C.properties[3].setValue((1 - H) * 50, true); C.properties[4].setValue((1 - H) * 50, true);
        C.properties[6].setValue(c.feather, true); C.properties[7].setValue(c.round === undefined ? 100 : c.round, true);
        C.properties[13].setValue([ks[0][1] - 0.5, ks[0][2] - 0.5], true);
        if (ks.length > 1) {
          C.properties[13].setTimeVarying(true); C.properties[15].setTimeVarying(true);
          for (var g = 0; g < ks.length; g++) {
            var tm = new Time(); tm.seconds = ks[g][0];
            C.properties[13].addKey(tm); C.properties[13].setValueAtKey(tm, [ks[g][1] - 0.5, ks[g][2] - 0.5], true);
            C.properties[15].addKey(tm); C.properties[15].setValueAtKey(tm, 100 * Math.sqrt(ks[g][3] * ks[g][4] / (W * H)), true);
          }
        }
        n.name = AJ.COVER + ' - ' + (c.label || 'لوجو'); done++;
        log.push('✅ تغطية ' + (c.label || 'لوجو') + ' على V' + (vi + 1) + ' (' + t0.toFixed(1) + ' → ' + t1.toFixed(1) + 's)');
      }
    }
    return AJ.str({ ok: true, log: log, done: done });
  } catch (e) { log.push('❌ التغطية: ' + String(e.message || e) + (e.line ? ' (سطر ' + e.line + ')' : '')); return AJ.str({ ok: false, log: log, done: done }); }
}
function ajHook(enc) {
  var log = [];
  try {
    var a = AJ.arg(enc), seq = AJ.seq(), H = a.out - a['in'];
    if (a.seqId && seq.sequenceID !== a.seqId) throw new Error('السيكونس المفتوحة اتغيرت');
    if (!(H > 0.5)) throw new Error('الهوك أقصر من نص ثانية');
    var v1 = seq.videoTracks[0].clips; if (!v1.numItems || v1[0].start.seconds > 0.05) throw new Error('مفيش فيديو على V1 من الأول');
    var body = v1[0], pi = body.projectItem, E = v1[v1.numItems - 1].end.seconds;
    for (var t = seq.videoTracks.numTracks - 1; t >= 0; t--) { var cs = seq.videoTracks[t].clips; for (var k = cs.numItems - 1; k >= 0; k--) { var c = cs[k];
      if (t > 0 && c.start.seconds < 0.05 && c.end.seconds > E - 0.1 && !/Title/i.test(c.name)) c.end = AJ.secs(c.end.seconds + H); else c.move(AJ.secs(H)); } }
    for (var t2 = seq.audioTracks.numTracks - 1; t2 >= 0; t2--) { var ca = seq.audioTracks[t2].clips; for (var k2 = ca.numItems - 1; k2 >= 0; k2--) { var d = ca[k2];
      if (t2 > 0 && d.start.seconds < 0.05 && d.end.seconds > E - 0.1) d.end = AJ.secs(d.end.seconds + H); else d.move(AJ.secs(H)); } }
    pi.setInPoint(a['in'], 4); pi.setOutPoint(a.out, 4);
    try { seq.videoTracks[0].overwriteClip(pi, 0); } finally { try { pi.clearInPoint(); pi.clearOutPoint(); } catch (e0) {} }
    var hk = seq.videoTracks[0].clips[0], m0 = AJ.compOf(body, 'AE.ADBE Motion'), m1 = AJ.compOf(hk, 'AE.ADBE Motion');
    if (m0 && m1) for (var p = 0; p < m0.properties.numItems; p++) { try { m1.properties[p].setValue(m0.properties[p].getValue(), true); } catch (e1) {} }
    log.push('🪝 الهوك ' + a['in'] + '–' + a.out + 'ث في الأول (' + H.toFixed(2) + 'ث)، والباقي اتزق بطوله');
    var A = 6 / 30, adj = null, vi = -1;
    for (var t3 = 1; t3 < seq.videoTracks.numTracks && !adj; t3++) { var cv = seq.videoTracks[t3].clips; for (var k3 = 0; k3 < cv.numItems; k3++) if (/Adjustment/i.test(cv[k3].name)) { adj = cv[k3].projectItem; break; } }
    for (var t4 = 1; t4 < seq.videoTracks.numTracks; t4++) if (AJ.freeAt(seq.videoTracks[t4], H - A - 0.1, H + A + 0.1) && seq.videoTracks[t4].clips.numItems === 0) { vi = t4; break; }
    if (adj && vi > 0) {
      seq.videoTracks[vi].overwriteClip(adj, AJ.secs(H - A).seconds); var x = null, cx = seq.videoTracks[vi].clips;
      for (var k4 = 0; k4 < cx.numItems; k4++) if (Math.abs(cx[k4].start.seconds - (H - A)) < 0.02) x = cx[k4];
      x.end = AJ.secs(H + A);
      app.enableQE(); var q = qe.project.getActiveSequence(), vt = q.getVideoTrackAt(vi), z = null;
      for (var i = 0; i < vt.numItems; i++) { var y = vt.getItemAt(i); if (y && y.type === 'Clip' && Math.abs(y.start.secs - (H - A)) < 0.05) z = y; }
      var names = ['Impact Blur', 'Gaussian Blur'], B = null;
      for (var n = 0; n < names.length && !B; n++) { var ef = qe.project.getVideoEffectByName(names[n]); if (ef && z) z.addVideoEffect(ef);
        for (var j = 0; j < x.components.numItems; j++) if (/Blur/i.test(x.components[j].matchName)) B = x.components[j]; }
      var P = null; if (B) for (var j2 = 0; j2 < B.properties.numItems; j2++) if (/^(Amount|Blurriness)$/.test(B.properties[j2].displayName)) { P = B.properties[j2]; break; }
      if (P) { P.setTimeVarying(true); var off = x.inPoint.seconds, ks = [[0, 0], [A, 60], [2 * A, 0]];
        for (var g = 0; g < 3; g++) { var tt = AJ.secs(off + ks[g][0]); P.addKey(tt); P.setValueAtKey(tt, ks[g][1], true); }
        log.push('🌫️ ترانزيشن بلور على V' + (vi + 1) + ' عند ' + H.toFixed(2) + 'ث'); }
      else log.push('⚠️ البلور ماتحطش على الـ Adjustment، حطه بإيدك');
    } else log.push('⚠️ مفيش Adjustment Layer أو تراك فاضي للترانزيشن');
    if (a.shutter) {
      var si = AJ.findItemByPath(app.project.rootItem, a.shutter);
      if (!si) { app.project.importFiles([a.shutter], true, app.project.rootItem, false); si = AJ.findItemByPath(app.project.rootItem, a.shutter); }
      var at = -1; for (var t5 = seq.audioTracks.numTracks - 1; t5 > 1; t5--) if (AJ.freeAt(seq.audioTracks[t5], H - 0.4, H + 0.3)) at = t5;
      if (si && at > 0) { si.setInPoint(0, 4); si.setOutPoint(0.2, 4); try { seq.audioTracks[at].overwriteClip(si, H - 4 / 30); } finally { try { si.clearInPoint(); si.clearOutPoint(); } catch (e2) {} }
        log.push('📸 صوت الشاتر على A' + (at + 1)); }
    }
    return AJ.str({ ok: true, log: log, H: H });
  } catch (e) { log.push('❌ الهوك: ' + e); return AJ.str({ ok: false, log: log }); }
}
function ajIdent(enc) {
  var log = [];
  try {
    var a = AJ.arg(enc), seq = AJ.seq(), main = a.ident === 'main', n = 0;
    if (a.seqId && seq.sequenceID !== a.seqId) throw new Error('السيكونس المفتوحة اتغيرت');
    var refs = [];
    for (var t = 0; t < seq.videoTracks.numTracks; t++) { var cs = seq.videoTracks[t].clips; for (var k = 0; k < cs.numItems; k++) { var c = cs[k], g = null; try { g = c.getMGTComponent(); } catch (e0) {} if (!g) continue;
      if (/شاهد البث الحي/.test(c.name)) { refs.push({ c: c, t: t }); continue; }
      for (var j = 0; j < g.properties.numItems; j++) { var p = g.properties[j], nm = String(p.displayName).replace(/\s+$/, '');
        if (/^Logo/i.test(c.name) && nm === 'Menu Control') { p.setValue(main ? 0 : 1, true); n++; }
        else if (/Title|AJ\s*-\s*Name/i.test(c.name) && (nm === 'اللون العام' || nm === 'اللون')) { p.setValue(main ? 1 : 0, true); n++; } } } }
    log.push((main ? '🔵 الرئيسية: لوجو AJA وعناوين زرقا' : '🔴 الآن: لوجو الآن وعناوين حمرا') + ' (' + n + ' خانة)');
    for (var r = 0; r < refs.length; r++) {
      var c2 = refs[r].c, isNow = /AJ_Now_/i.test(c2.name); if (isNow !== main) continue;
      var g2 = c2.getMGTComponent(), idx = 0; for (var j2 = 0; j2 < g2.properties.numItems; j2++) if (/Dropdown|Menu/i.test(g2.properties[j2].displayName)) idx = g2.properties[j2].getValue();
      var vert = /Vertical/i.test(c2.name), file = a.refDir + '/' + (main ? (vert ? 'AJ_Vertical' : 'AJ_Box') : (vert ? 'AJ_Now_Vertical' : 'AJ_Now_Box')) + ' شاهد البث الحي.mogrt';
      if (!new File(file).exists) { log.push('⚠️ موجرت الإحالة مش موجود: ' + file); continue; }
      var st = c2.start.seconds, en = c2.end.seconds, vi = refs[r].t, ai = -1;
      for (var at = 0; at < seq.audioTracks.numTracks; at++) { var ac = seq.audioTracks[at].clips; for (var k3 = ac.numItems - 1; k3 >= 0; k3--) if (ac[k3].name === c2.name && Math.abs(ac[k3].start.seconds - st) < 0.05) { ai = at; ac[k3].remove(false, false); } }
      c2.remove(false, false);
      var ti = seq.importMGT(AJ.native(file), AJ.secs(st).ticks, vi, ai < 0 ? Math.max(0, seq.audioTracks.numTracks - 1) : ai);
      if (ti) { ti.end = AJ.secs(en); var g3 = ti.getMGTComponent(); for (var j3 = 0; j3 < g3.properties.numItems; j3++) if (/Dropdown|Menu/i.test(g3.properties[j3].displayName)) g3.properties[j3].setValue(idx, true);
        log.push('📺 الإحالة اتبدلت ' + (main ? 'لإحالة الرئيسية الزرقا' : 'لإحالة الآن الحمرا') + ' (نفس المكان ' + st.toFixed(2) + 'ث، V' + (vi + 1) + ')'); }
    }
    return AJ.str({ ok: true, log: log });
  } catch (e) { log.push('❌ الهوية: ' + e); return AJ.str({ ok: false, log: log }); }
}
