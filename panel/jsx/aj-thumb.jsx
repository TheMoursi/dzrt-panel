/* DZRT - AJA 1.0.6 */
var AT = {};
AT.psWork = function (enc) {
  var a = eval('(' + decodeURIComponent(enc) + ')'), res = { ok: false, error: '' }, keep = app.documents.length ? app.activeDocument : null, u = app.preferences.rulerUnits, dlg = app.displayDialogs, d = null, pic = null, step = 'open', sq = null;
  try { sq = app.preferences.smartQuotes; app.preferences.smartQuotes = false; } catch (eq) { sq = null; }
  function S(s) { return stringIDToTypeID(s); }
  function q(s) { var o = '"', t = String(s); for (var i = 0; i < t.length; i++) { var c = t.charAt(i), k = t.charCodeAt(i); if (k < 32) o += ' '; else if (c === '"' || k === 92) o += String.fromCharCode(92) + c; else o += c; } return o + '"'; }
  function js(v) { var i, p = []; if (v === null || v === undefined) return 'null'; if (typeof v === 'number' || typeof v === 'boolean') return String(v); if (v instanceof Array) { for (i = 0; i < v.length; i++) p.push(js(v[i])); return '[' + p.join(',') + ']'; } if (typeof v === 'object') { for (i in v) if (v.hasOwnProperty(i)) p.push(q(i) + ':' + js(v[i])); return '{' + p.join(',') + '}'; } return q(v); }
  function trim(s) { return String(s).replace(/^[ ]+|[ ]+$/g, ''); }
  function plainQ(s) { var o = ''; for (var i = 0; i < s.length; i++) { var k = s.charCodeAt(i); if (k === 0x201C || k === 0x201D) o += '"'; else if (k === 0x2018 || k === 0x2019) o += "'"; else o += s.charAt(i); } return o; }
  function kid(p, n) { for (var i = 0; i < p.layers.length; i++) if (trim(p.layers[i].name) === n) return p.layers[i]; return null; }
  function leaf(p, n) { for (var i = 0; i < p.layers.length; i++) { var l = p.layers[i]; if (l.typename === 'LayerSet') { var r = leaf(l, n); if (r) return r; } else if (trim(l.name) === n) return l; } return null; }
  function need(l, n) { if (!l) throw new Error('القالب ناقصه: ' + n); return l; }
  function box(l) { var b = l.boundsNoEffects, v = []; for (var i = 0; i < 4; i++) v.push(b[i].as('px')); return { l: v[0], t: v[1], r: v[2], b: v[3], w: v[2] - v[0], h: v[3] - v[1] }; }
  function at(l, x, y) { var b = box(l); l.translate(x - (b.l + b.r) / 2, y - (b.t + b.b) / 2); }
  function unit(o, k, t, v) { o.putUnitDouble(S(k), S(t), v); }
  function rgb(hex) { var c = new ActionDescriptor(), n = parseInt(hex.slice(1), 16); c.putDouble(S('red'), (n >> 16) & 255); c.putDouble(S('grain'), (n >> 8) & 255); c.putDouble(S('blue'), n & 255); return c; }
  function bar(grp, top, w, hex, name) {
    d.activeLayer = grp;
    var m = new ActionDescriptor(), r = new ActionReference(), c = new ActionDescriptor(), t = new ActionDescriptor(), g = new ActionDescriptor(), cl = new ActionList(), tl = new ActionList(), s = new ActionDescriptor(), i, x;
    r.putClass(S('contentLayer')); m.putReference(S('null'), r);
    unit(t, 'angle', 'angleUnit', 100); t.putEnumerated(S('type'), S('gradientType'), S('linear')); t.putBoolean(S('dither'), true);
    g.putString(S('name'), 'AJ Title'); g.putEnumerated(S('gradientForm'), S('gradientForm'), S('customStops')); g.putDouble(S('interfaceIconFrameDimmed'), 4096);
    for (i = 0; i < 2; i++) { x = new ActionDescriptor(); x.putObject(S('color'), S('RGBColor'), rgb(hex)); x.putEnumerated(S('type'), S('colorStopType'), S('userStop')); x.putInteger(S('location'), i * 4096); x.putInteger(S('midpoint'), 50); cl.putObject(S('colorStop'), x); }
    for (i = 0; i < 2; i++) { x = new ActionDescriptor(); unit(x, 'opacity', 'percentUnit', i ? 78.0392156863 : 100); x.putInteger(S('location'), i * 4096); x.putInteger(S('midpoint'), 50 + i); tl.putObject(S('transferSpec'), x); }
    g.putList(S('colors'), cl); g.putList(S('transparency'), tl); t.putObject(S('gradient'), S('gradientClassEvent'), g); c.putObject(S('type'), S('gradientLayer'), t);
    s.putInteger(S('unitValueQuadVersion'), 1); unit(s, 'top', 'pixelsUnit', top); unit(s, 'left', 'pixelsUnit', 540 - w / 2); unit(s, 'bottom', 'pixelsUnit', top + 126); unit(s, 'right', 'pixelsUnit', 540 + w / 2);
    var cs = ['topLeft', 'topRight', 'bottomLeft', 'bottomRight']; for (i = 0; i < 4; i++) unit(s, cs[i], 'pixelsUnit', 63);
    c.putObject(S('shape'), S('rectangle'), s);
    var st = new ActionDescriptor(); st.putInteger(S('strokeStyleVersion'), 2); st.putBoolean(S('strokeEnabled'), false); st.putBoolean(S('fillEnabled'), true); c.putObject(S('strokeStyle'), S('strokeStyle'), st);
    m.putObject(S('using'), S('contentLayer'), c); executeAction(S('make'), m, DialogModes.NO);
    var l = d.activeLayer; l.name = name; if (l.parent !== grp) l.move(grp, ElementPlacement.INSIDE); return l;
  }
  function key(l) { var r = new ActionReference(); r.putIdentifier(S('layer'), l.id); return executeActionGet(r).getObjectValue(S('textKey')); }
  var base = null;
  function style(size, sc) { var s = new ActionDescriptor(); s.fromStream(base); unit(s, 'size', 'pointsUnit', size); unit(s, 'impliedFontSize', 'pointsUnit', size); s.putDouble(S('horizontalScale'), sc); s.putDouble(S('verticalScale'), 100); s.putInteger(S('tracking'), 0); return s; }
  function setLine(l, text, sc) {
    var m = new ActionDescriptor(), r = new ActionReference(), t = new ActionDescriptor(), L = new ActionList(), from = 0;
    function add(f, e, k) { if (e <= f) return; var o = new ActionDescriptor(); o.putInteger(S('from'), f); o.putInteger(S('to'), e); o.putObject(S('textStyle'), S('textStyle'), style(80, k)); L.putObject(S('textStyleRange'), o); }
    for (var i = 0; i < sc.length; i++) { add(from, sc[i].index, 100); add(sc[i].index, sc[i].index + 1, sc[i].scale); from = sc[i].index + 1; }
    add(from, text.length + 1, 100);
    r.putIdentifier(S('textLayer'), l.id); m.putReference(S('null'), r); t.putString(S('textKey'), text); t.putList(S('textStyleRange'), L);
    m.putObject(S('to'), S('textLayer'), t); executeAction(S('set'), m, DialogModes.NO);
  }
  function genFill(L, g) {
    var m = 10, D = new ActionDescriptor(), R = new ActionReference(), c = new ActionDescriptor(), l = new ActionDescriptor();
    d.activeLayer = L; d.selection.selectAll();
    var x0 = g.l ? g.l + m : 0, y0 = g.t ? g.t + m : 0, x1 = g.r ? 1080 - g.r - m : 1080, y1 = g.b ? 1920 - g.b - m : 1920;
    d.selection.select([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], SelectionType.DIMINISH);
    R.putEnumerated(S('document'), S('ordinal'), S('targetEnum')); D.putReference(S('null'), R);
    D.putString(S('prompt'), ''); D.putString(S('serviceID'), 'clio'); D.putEnumerated(S('workflowType'), S('genWorkflow'), S('in_painting'));
    c.putString(S('gi_PROMPT'), ''); c.putString(S('gi_MODE'), 'ginp'); c.putInteger(S('gi_SEED'), -1); c.putInteger(S('gi_NUM_STEPS'), -1); c.putInteger(S('gi_GUIDANCE'), 6); c.putInteger(S('gi_SIMILARITY'), 0);
    c.putBoolean(S('gi_CROP'), false); c.putBoolean(S('gi_DILATE'), false); c.putInteger(S('gi_CONTENT_PRESERVE'), 0); c.putBoolean(S('gi_ENABLE_PROMPT_FILTER'), true); c.putBoolean(S('dualCrop'), true); c.putString(S('gentechWorkflowName'), 'gen_fill');
    l.putObject(S('clio'), S('clio'), c); D.putObject(S('serviceOptionsList'), S('target'), l);
    var n0 = d.layers.length; executeAction(S('syntheticFill'), D, DialogModes.NO);
    if (d.layers.length !== n0 + 1) throw new Error('no fill layer');
    d.activeLayer.name = 'تكملة الصورة'; try { d.selection.deselect(); } catch (e) {}
  }
  function jpeg(file, max) { for (var k = 12; k >= 5; k--) { var o = new JPEGSaveOptions(); o.quality = k; o.embedColorProfile = true; d.saveAs(new File(file), o, true); var n = new File(file).length; if (n && n <= max) return { q: k, size: n }; } throw new Error('حجم الثامب أكبر من المسموح'); }
  try {
    app.displayDialogs = DialogModes.NO; app.preferences.rulerUnits = Units.PIXELS;
    $.evalFile(new File(a.layout)); var TL = typeof AJTL !== 'undefined' ? AJTL : $.global.AJTL; if (!TL) throw new Error('layout engine not loaded');
    for (var od = 0; od < app.documents.length; od++) { var fn = ''; try { fn = app.documents[od].fullName.fsName; } catch (eo) {} if (fn && (fn === new File(a.psd).fsName || fn === new File(a.frame).fsName)) throw new Error('الصورة أو القالب مفتوح في الفوتوشوب، اقفله ودوس تاني'); }
    d = app.open(new File(a.psd)); step = 'template';
    if (Math.round(d.width.as('px')) !== 1080 || Math.round(d.height.as('px')) !== 1920 || Math.abs(d.resolution - 72) > 0.1) throw new Error('القالب لازم يكون 1080×1920 و 72');
    var two = need(kid(d, '2line'), '2line'), three = need(kid(d, '3 line'), '3 line'), ripple = need(kid(d, 'ripple'), 'ripple'), logos = need(kid(d, 'logos'), 'logos'), photo = need(kid(d, 'photo here'), 'photo here'), src = null, i, p, k;
    for (i = 0; i < two.layers.length; i++) if (two.layers[i].kind === LayerKind.TEXT) { src = two.layers[i]; break; } need(src, 'نص 2line');
    var prog = a.program ? need(leaf(need(kid(two, 'شعارات الفقرات'), 'شعارات الفقرات'), a.program), 'شعار ' + a.program) : null, font = false;
    try { font = !!app.fonts.getByName('AlJazeeraNew-Bold'); } catch (e0) {} if (!font) throw new Error('خط AlJazeeraNew-Bold مش متثبت');
    step = 'text'; var M = src.duplicate(d.layers[0], ElementPlacement.PLACEBEFORE), lay = null; M.visible = true; d.activeLayer = M; if (M.allLocked) M.allLocked = false;
    M.textItem.kind = TextType.POINTTEXT; M.textItem.contents = 'قياس'; M.textItem.font = 'AlJazeeraNew-Bold'; M.textItem.size = new UnitValue(80, 'px');
    base = key(M).getList(S('textStyleRange')).getObjectValue(0).getObjectValue(S('textStyle')).toStream();
    var measure = function (t, s) { setLine(M, t, s || []); var z = box(M); return { width: z.w, height: z.h }; };
    lay = a.lines ? TL.fixed(a.lines, measure, a.kash) : TL.auto(a.title, measure, 0, a.kash, a.glue);
    step = 'photo'; pic = app.open(new File(a.frame));
    var L = pic.artLayers[0].duplicate(d, ElementPlacement.PLACEATBEGINNING); pic.close(SaveOptions.DONOTSAVECHANGES); pic = null; app.activeDocument = d;
    L.name = 'الصورة'; L.move(photo, ElementPlacement.PLACEBEFORE);
    if (a.pose.s !== 1) L.resize(a.pose.s * 100, a.pose.s * 100, AnchorPosition.TOPLEFT);
    var b = box(L); L.translate(a.pose.x - b.l, a.pose.y - b.t); photo.visible = false;
    if (a.gaps || a.bgOut) {
      var vis = []; for (i = 0; i < d.layers.length; i++) { vis.push([d.layers[i], d.layers[i].visible]); d.layers[i].visible = d.layers[i].id === L.id; }
      if (a.gaps) try { genFill(L, a.gaps); } catch (ef) { throw new Error('NOFILL ' + ef.message); }
      if (a.bgOut) { var po = new PNGSaveOptions(); po.compression = 1; d.saveAs(new File(a.bgOut), po, true); }
      for (i = 0; i < vis.length; i++) vis[i][0].visible = vis[i][1];
    }
    two.visible = false; three.visible = false; var grid = kid(d, 'grid'), banner = kid(d, 'banner'); if (grid) grid.visible = false;
    M.visible = false; var out = null; res.files = [];
    for (p = 0; p < a.plats.length; p++) {
      var P = a.plats[p]; step = 'platform ' + P.label;
      if (out) out.remove();
      out = d.layerSets.add(); out.name = 'DZRT ثامب'; out.move(d.layers[0], ElementPlacement.PLACEBEFORE);
      var m0 = M.duplicate(out, ElementPlacement.INSIDE); m0.visible = true;
      var rows = TL.rows(lay.lines.length);
      for (i = 0; i < rows.length; i++) {
        var B = bar(out, rows[i].top, Math.max(126, Math.ceil(lay.bars[i] + 120)), i ? P.color : '#FFFFFF', 'خلفية السطر ' + (i + 1)), T = m0.duplicate(B, ElementPlacement.PLACEBEFORE);
        T.name = 'العنوان ' + (i + 1); setLine(T, lay.lines[i], lay.scales[i]); d.activeLayer = T; var c = new SolidColor(); c.rgb.hexValue = i ? 'FFFFFF' : '000000'; T.textItem.color = c; at(T, 540, rows[i].top + 63);
        if (plainQ(T.textItem.contents) !== plainQ(lay.lines[i])) throw new Error('النص اتغير في الفوتوشوب: ' + lay.lines[i]);
      }
      m0.remove();
      if (prog) { var pl = prog.duplicate(out, ElementPlacement.INSIDE); if (pl.allLocked) pl.allLocked = false; pl.visible = true; var pb = box(pl); pl.translate(540 - (pb.l + pb.r) / 2, rows[0].top - 33 - pb.b); }
      var logo = need(kid(logos, P.logo), 'شعار ' + P.label), rn = kid(d, 'ripple Now'), ra = kid(d, 'ripple AJ');
      if (rn) rn.visible = false; if (ra) ra.visible = false;
      if (P.ripple) { ripple.visible = false; need(kid(d, P.ripple), P.ripple).visible = true; }
      else {
        ripple.visible = true; var hit = null;
        for (i = 0; i < ripple.layers.length; i++) { var nm = trim(ripple.layers[i].name); if (nm === 'ripple' || nm === 'shadow') continue; var on = !hit && nm.indexOf(P.palette) === 0; ripple.layers[i].visible = on; if (on) hit = 1; }
        need(hit, 'لون ' + P.label);
      }
      if (banner) banner.visible = !!P.banner;
      logos.visible = true; for (i = 0; i < logos.layers.length; i++) logos.layers[i].visible = logos.layers[i].id === logo.id;
      var J = jpeg(P.jpg, a.max); res.files.push({ key: P.key, q: J.q, size: J.size });
    }
    res.ok = true; res.plain = lay.plain; res.lines = lay.lines; res.loose = !!lay.loose; res.kash = lay.n; res.bars = lay.bars;
  } catch (e) { res.ok = false; res.code = e.code || ''; res.error = e.message; if (!e.code && String(e.message).indexOf('NOFILL') !== 0) res.error += ' (' + step + (e.line ? ' ' + e.line : '') + ')'; }
  try { if (pic) pic.close(SaveOptions.DONOTSAVECHANGES); if (d) d.close(SaveOptions.DONOTSAVECHANGES); } catch (e2) {}
  try { if (keep) app.activeDocument = keep; } catch (e3) {}
  app.preferences.rulerUnits = u; app.displayDialogs = dlg;
  try { if (sq !== null) app.preferences.smartQuotes = sq; } catch (eq2) {}
  var f = new File(a.done + '.part'); f.encoding = 'UTF-8'; f.open('w'); f.write(js(res)); f.close(); f.rename(new File(a.done).name);
  return 'x';
};
AT.psUnmark = function (enc) {
  var a = eval('(' + decodeURIComponent(enc) + ')'), res = { ok: false, error: '' }, d = null, dlg = app.displayDialogs, u = app.preferences.rulerUnits;
  function S(s) { return stringIDToTypeID(s); }
  function q(s) { var o = '"', t = String(s); for (var i = 0; i < t.length; i++) { var c = t.charAt(i), k = t.charCodeAt(i); if (k < 32) o += ' '; else if (c === '"' || k === 92) o += String.fromCharCode(92) + c; else o += c; } return o + '"'; }
  try {
    app.displayDialogs = DialogModes.NO; app.preferences.rulerUnits = Units.PIXELS;
    d = app.open(new File(a.file)); var W = d.width.as('px'), H = d.height.as('px'), i;
    for (i = 0; i < a.covers.length; i++) {
      var c = a.covers[i], pw = c.w * 0.15, ph = c.h * 0.25;
      var x0 = Math.max(0, (c.cx - c.w / 2 - pw) * W), x1 = Math.min(W, (c.cx + c.w / 2 + pw) * W), y0 = Math.max(0, (c.cy - c.h / 2 - ph) * H), y1 = Math.min(H, (c.cy + c.h / 2 + ph) * H);
      d.selection.select([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], i ? SelectionType.EXTEND : SelectionType.REPLACE);
    }
    var D = new ActionDescriptor(), R = new ActionReference(), o = new ActionDescriptor(), l = new ActionDescriptor();
    R.putEnumerated(S('document'), S('ordinal'), S('targetEnum')); D.putReference(S('null'), R);
    D.putString(S('prompt'), ''); D.putString(S('serviceID'), 'clio'); D.putEnumerated(S('workflowType'), S('genWorkflow'), S('in_painting'));
    o.putString(S('gi_PROMPT'), ''); o.putString(S('gi_MODE'), 'ginp'); o.putInteger(S('gi_SEED'), -1); o.putInteger(S('gi_NUM_STEPS'), -1); o.putInteger(S('gi_GUIDANCE'), 6); o.putInteger(S('gi_SIMILARITY'), 0);
    o.putBoolean(S('gi_CROP'), false); o.putBoolean(S('gi_DILATE'), false); o.putInteger(S('gi_CONTENT_PRESERVE'), 0); o.putBoolean(S('gi_ENABLE_PROMPT_FILTER'), true); o.putBoolean(S('dualCrop'), true); o.putString(S('gentechWorkflowName'), 'gen_fill');
    l.putObject(S('clio'), S('clio'), o); D.putObject(S('serviceOptionsList'), S('target'), l);
    var n0 = d.layers.length; executeAction(S('syntheticFill'), D, DialogModes.NO);
    if (d.layers.length !== n0 + 1) throw new Error('Generative Fill مطلعش طبقة (كريدت؟ نت؟)');
    d.flatten(); var po = new PNGSaveOptions(); d.saveAs(new File(a.out), po, true); res = { ok: true, n: a.covers.length };
  } catch (e) { res = { ok: false, error: String(e.message || e) }; }
  try { if (d) d.close(SaveOptions.DONOTSAVECHANGES); } catch (e2) {}
  try { app.displayDialogs = dlg; app.preferences.rulerUnits = u; } catch (e3) {}
  var f = new File(a.done + '.part'); f.encoding = 'UTF-8'; f.open('w'); f.write('{"ok":' + res.ok + ',"n":' + (res.n || 0) + ',"error":' + q(res.error || '') + '}'); f.close(); f.rename(new File(a.done).name);
  return 'x';
};
function ajtUnmark(enc) {
  try {
    if (typeof BridgeTalk === 'undefined') throw new Error('مش عارف أوصل للفوتوشوب');
    var bt = new BridgeTalk(); bt.target = BridgeTalk.getSpecifier('photoshop') || 'photoshop';
    bt.body = '(' + AT.psUnmark.toString() + ')("' + enc + '")';
    if (!bt.send()) throw new Error('الفوتوشوب مش بيرد');
    return AJ.str({ ok: true });
  } catch (e) { return AJ.str({ ok: false, error: String(e.message || e) }); }
}
function ajtThumb(enc) {
  try {
    if (typeof BridgeTalk === 'undefined') throw new Error('مش عارف أوصل للفوتوشوب');
    var bt = new BridgeTalk(); bt.target = BridgeTalk.getSpecifier('photoshop') || 'photoshop';
    bt.body = '(' + AT.psWork.toString() + ')("' + enc + '")';
    if (!bt.send()) throw new Error('الفوتوشوب مش بيرد');
    return AJ.str({ ok: true });
  } catch (e) { return AJ.str({ ok: false, error: String(e.message || e) }); }
}
AT.RE = /^AJ Thumb/i;
AT.frame = function (seq) { return Number(seq.timebase) / 254016000000; };
AT.file = function (c) { try { return String(c.projectItem.getMediaPath() || ''); } catch (e) { return ''; } };
AT.same = function (a) { var s = a.id ? AJ.anySeq() : AJ.seq(); if (a.id && s.sequenceID !== a.id) throw new Error('السيكونس المفتوحة اتغيرت، افتح "' + (a.name || 'سيكونس المادة') + '"'); return s; };
AT.where = function (a) {
  for (var p = 0; p < app.projects.numProjects; p++) { var l = app.projects[p].sequences; for (var i = 0; i < l.numSequences; i++) if (l[i].sequenceID === a.id && (!a.project || app.projects[p].path === a.project)) return { p: app.projects[p], s: l[i] }; }
  throw new Error('مش لاقي سيكونس "' + (a.name || '') + '"، هي مقفولة أو اتمسحت؟');
};
AT.active = function (s) { try { return app.project.activeSequence.sequenceID === s.sequenceID; } catch (e) { return false; } };
AT.span = function (seq) {
  var i = Number(seq.getInPoint()), o = Number(seq.getOutPoint()), end = Number(seq.end) / 254016000000, hi = i > -1000 && i > 0.0001, ho = o > -1000 && o > 0.0001 && o < end - 0.0001;
  return { from: hi ? i : 0, to: ho ? o : end, marked: hi || ho, end: end };
};
AT.isVideo = function (f) { return /[.](mp4|mov|mxf|m4v|avi|mkv|webm|mts|ts|mpg|mpeg)$/i.test(f); };
AT.enabledAt = function (track, t) { var c = AJ.clips(track); for (var i = 0; i < c.length; i++) if (!c[i].disabled && c[i].start.seconds <= t + 0.001 && c[i].end.seconds > t + 0.001) return c[i]; return null; };
AT.mine = function (c) { return AT.RE.test(c.name) || AT.RE.test(AT.file(c).split('/').pop()); };
AT.find = function (seq, t0, f) {
  var o = [];
  for (var t = 0; t < seq.videoTracks.numTracks; t++) { var c = AJ.clips(seq.videoTracks[t]); for (var i = 0; i < c.length; i++) if (AT.mine(c[i]) && c[i].start.seconds < t0 + f / 2 && c[i].end.seconds > t0 + f / 2) o.push({ c: c[i], t: t }); }
  return o;
};
AT.print = function (seq) { var o = []; for (var t = 0; t < seq.videoTracks.numTracks; t++) { var c = AJ.clips(seq.videoTracks[t]); for (var i = 0; i < c.length; i++) if (!AT.mine(c[i])) o.push([t, c[i].name, c[i].start.ticks, c[i].end.ticks, c[i].inPoint.ticks].join('|')); } for (var a = 0; a < seq.audioTracks.numTracks; a++) { var d = AJ.clips(seq.audioTracks[a]); for (var j = 0; j < d.length; j++) o.push(['a' + a, d[j].name, d[j].start.ticks, d[j].end.ticks].join('|')); } return o.join('#'); };
function ajtInfo(enc) {
  try {
    var seq = AJ.seq(), sp = AT.span(seq), f = AT.frame(seq), old = AT.find(seq, sp.from, f), v = [], foot = 0, c = AJ.clips(seq.videoTracks[0]);
    for (var i = 0; i < c.length; i++) { if (c[i].disabled || AT.mine(c[i])) continue; var m = AT.file(c[i]), k = 1; try { k = c[i].getSpeed() || 1; } catch (e0) {} if (c[i].end.seconds > foot) foot = c[i].end.seconds; if (AT.isVideo(m)) var md = 0; try { var pi = c[i].projectItem; if (AT.isVideo(m)) { pi.clearInPoint(); pi.clearOutPoint(); }  md = pi.getOutPoint(1).seconds; if (!(md > 0)) md = pi.getOutPoint().seconds; } catch (e1) { md = 0; } v.push({ file: m, at: c[i].inPoint.seconds, a: c[i].start.seconds, b: c[i].end.seconds, k: k, md: md }); }
    return AJ.str({ ok: true, id: seq.sequenceID, name: seq.name, project: app.project.path, w: seq.frameSizeHorizontal, h: seq.frameSizeVertical, frame: f, from: sp.from, to: sp.to, marked: sp.marked, end: sp.end, foot: foot, clips: v, play: seq.getPlayerPosition().seconds, thumb: old.length ? { track: old[0].t + 1, name: old[0].c.name, file: AT.file(old[0].c) } : null });
  } catch (e) { return AJ.str({ ok: false, error: String(e.message || e) }); }
}
function ajtSig() {
  try {
    var seq = AJ.seq(), o = [seq.sequenceID, seq.end], T = [seq.videoTracks, seq.audioTracks], a, t, c, j, k, q, cp, pr, v;
    for (a = 0; a < 2; a++) for (t = 0; t < T[a].numTracks; t++) { c = T[a][t].clips; o.push('#' + a + t + ':' + c.numItems);
      for (j = 0; j < c.numItems; j++) { o.push(c[j].name + '|' + c[j].start.ticks + '|' + c[j].end.ticks + '|' + c[j].inPoint.ticks + '|' + (c[j].disabled ? 1 : 0));
        try { for (k = 0; k < c[j].components.numItems; k++) { cp = c[j].components[k]; o.push(cp.matchName);
          for (q = 0; q < cp.properties.numItems; q++) { pr = cp.properties[q]; try { v = pr.isTimeVarying() ? 'K' + pr.getKeys().length : pr.getValue(); } catch (e1) { v = '?'; } o.push(String(v)); } } } catch (e2) {} } }
    return AJ.str({ ok: true, id: seq.sequenceID, sig: o.join('\n') });
  } catch (e) { return AJ.str({ ok: false, error: String(e.message || e) }); }
}
AT.prop = function (c, match, i) { for (var k = 0; k < c.components.numItems; k++) if (String(c.components[k].matchName) === match) { var p = c.components[k].properties[i]; return p.isTimeVarying() ? null : p.getValue(); } return null; };
AT.ours = function (seq, c, f, st, v) {
  var i, t, m, n = String(c.name), extra = [];
  if (AT.mine(c)) return true; if (v === 0 && AT.isVideo(AT.file(c))) return false;
  if (/^(AJ *-|AJ_|AJA Now|Logo AJA)/i.test(n)) return true;
  for (i = 0; i < c.components.numItems; i++) { m = String(c.components[i].matchName); if (!/^AE[.]ADBE (Motion|Opacity)$/.test(m)) extra.push(m); }
  if (/^black[.]png$/i.test(n)) { var p = AT.prop(c, 'AE.ADBE Motion', 0), s = AT.prop(c, 'AE.ADBE Motion', 1); return !extra.length && !!p && Math.abs(p[0] - 0.5) < 0.001 && Math.abs(p[1] - 0.5) < 0.001 && Number(s) === 100; }
  if (/^Adjustment Layer/i.test(n)) {
    extra.sort(); if (st.adj || extra.join() !== 'AE.ADBE Gaussian Blur 2,AE.ADBE Lumetri' || Number(AT.prop(c, 'AE.ADBE Gaussian Blur 2', 0)) !== 30) return false;
    for (t = 0; t < seq.videoTracks.numTracks; t++) { var l = AJ.clips(seq.videoTracks[t]); for (i = 0; i < l.length; i++) if (/^black[.]png$/i.test(l[i].name) && Math.abs(l[i].start.seconds - c.start.seconds) < f / 2 && Math.abs(l[i].end.seconds - c.end.seconds) < f / 2) { st.adj = true; return true; } }
    return false;
  }
  if (extra.join() === 'AE.ADBE Capsule') { var k = 0; for (t = 0; t < seq.videoTracks.numTracks; t++) { var g = AJ.clips(seq.videoTracks[t]); for (i = 0; i < g.length; i++) if (g[i].name === n) k++; } return k >= 3; }
  return false;
};
AT.valAt = function (pr, mt) { try { if (pr.isTimeVarying()) return pr.getValueAtTime(mt); } catch (e) {} return pr.getValue(); };
AT.coverRect = function (c, t) {
  try {
    var C = AJ.compOf(c, 'AE.Impact_Crop_FX'); if (!C) return null;
    var mt = new Time(); mt.seconds = c.inPoint.seconds + (t - c.start.seconds);
    var W = 1 - Number(AT.valAt(C.properties[1], mt)) / 50, H = 1 - Number(AT.valAt(C.properties[3], mt)) / 50, ct = AT.valAt(C.properties[13], mt), k = Number(AT.valAt(C.properties[15], mt)) / 100 || 1;
    return { cx: ct[0] + 0.5, cy: ct[1] + 0.5, w: Math.min(1, W * k), h: Math.min(1, H * k), feather: Number(AT.valAt(C.properties[6], mt)) || 0, label: String(c.name).slice(AJ.COVER.length).replace(/^\s*-\s*/, '') };
  } catch (e) { return null; }
};
function ajtCovers(enc) {
  try {
    var seq = AJ.seq(), o = [];
    for (var i = 1; i < seq.videoTracks.numTracks; i++) { var c = AJ.clips(seq.videoTracks[i]); for (var j = 0; j < c.length; j++) if (String(c[j].name).indexOf(AJ.COVER) === 0) { var r = AT.coverRect(c[j], (c[j].start.seconds + c[j].end.seconds) / 2); if (r) { r.file = AT.file(c[j]); r.from = c[j].inPoint.seconds; r.to = c[j].outPoint.seconds; o.push(r); } } }
    return AJ.str({ ok: true, covers: o });
  } catch (e) { return AJ.str({ ok: false, error: String(e.message || e) }); }
}
function ajtFrame(enc) {
  var off = [];
  try {
    var why = [], a = AJ.arg(enc), seq = AT.same(a), i, c, hit = null, f = AT.frame(seq), hide = [], more = false, st = {};
    if (a.at !== undefined) { var tm = new Time(); tm.seconds = a.at; seq.setPlayerPosition(tm.ticks); }
    var t = seq.getPlayerPosition().seconds;
    var covers = [];
    for (i = 0; i < seq.videoTracks.numTracks; i++) { c = AT.enabledAt(seq.videoTracks[i], t); if (!c || seq.videoTracks[i].isMuted()) continue; if (String(c.name).indexOf(AJ.COVER) === 0) { var cr = AT.coverRect(c, t); if (cr) { covers.push(cr); continue; } } if (AT.ours(seq, c, f, st, i)) hide.push(i); else if (!hit) hit = { c: c, i: i }; else { more = true; why.push('V' + (i + 1) + ' ' + c.name); } }
    if (!hit) throw new Error('مفيش فوتاج عند المؤشر، حرّك المؤشر على لقطة');
    var m = AJ.compOf(hit.c, 'AE.ADBE Motion'), plain = !more && hit.i === 0 && AT.isVideo(AT.file(hit.c));
    for (i = 0; plain && i < hit.c.components.numItems; i++) if (!/^AE[.]ADBE (Motion|Opacity)$/.test(String(hit.c.components[i].matchName))) { plain = false; why.push('V1: ' + hit.c.components[i].displayName); }
    if (rot) why.push('V1: Rotation'); if (hit.i !== 0) why.push('الفوتاج مش على V1');
    var rot = m.properties[4] ? Number(m.properties[4].getValue()) : 0, still = !m.properties[0].isTimeVarying() && !m.properties[1].isTimeVarying(), k = 1; try { k = hit.c.getSpeed() || 1; } catch (e0) {}
    var src = hit.i === 0 && AT.isVideo(AT.file(hit.c)) && !rot && k > 0;
    if (src) { var mt = new Time(); mt.seconds = hit.c.inPoint.seconds + (t - hit.c.start.seconds) * k; var pv = AT.valAt(m.properties[0], mt), sv = AT.valAt(m.properties[1], mt);
      return AJ.str({ ok: true, mode: 'file', file: AT.file(hit.c), at: mt.seconds, t: t, scale: Number(sv), x: pv[0], y: pv[1], covers: covers, why: why }); }
    app.enableQE(); var q = qe.project.getActiveSequence();
    var at = Number(q.CTI.secs); if (at === at && Math.abs(at - t) > f) throw new Error('المؤشر اتحرك، دوس تاني');
    for (i = 0; i < hide.length; i++) { off.push(hide[i]); seq.videoTracks[hide[i]].setMute(1); }
    q.exportFramePNG(q.CTI.timecode, AJ.native(a.out));
    return AJ.str({ ok: true, mode: 'seq', file: a.out, t: t, why: why });
  } catch (e) { return AJ.str({ ok: false, error: String(e.message || e) }); }
  finally { for (var z = 0; z < off.length; z++) try { seq.videoTracks[off[z]].setMute(0); } catch (e9) {} }
}
function ajtPut(enc) {
  var it = null;
  try {
    var a = AJ.arg(enc), w = AT.where(a), seq = w.s, root = w.p.rootItem, f = AT.frame(seq), sp = AT.span(seq), old = AT.find(seq, sp.from, f), n = seq.videoTracks.numTracks, i, t = -1, s0 = sp.from, s1 = sp.from + f, log = '', was = AT.print(seq);
    if (seq.frameSizeHorizontal !== 1080 || seq.frameSizeVertical !== 1920) throw new Error('السيكونس مش 1080×1920');
    var j; function clear(k) { for (var j = k + 1; j < seq.videoTracks.numTracks; j++) { var c = AT.enabledAt(seq.videoTracks[j], s0); if (c && !AT.mine(c)) return false; } return true; }
    if (old.length) { var o = old[old.length - 1]; if (clear(o.t) && !seq.videoTracks[o.t].isLocked() && !seq.videoTracks[o.t].isMuted()) { t = o.t; if (o.c.end.seconds - s0 <= 0.5) { s0 = o.c.start.seconds; s1 = o.c.end.seconds; } else log = 'الثامب القديم كان طويل، بقى فريم واحد'; } }
    if (t < 0) {
      var hi = -1; for (i = 0; i < n; i++) { var cs = AJ.clips(seq.videoTracks[i]); for (j = 0; j < cs.length; j++) if (!AT.mine(cs[j])) hi = i; }
      for (i = hi + 1; i < n && t < 0; i++) if (!seq.videoTracks[i].isLocked() && !seq.videoTracks[i].isMuted()) t = i;
      if (t < 0) { if (!AT.active(seq)) throw new Error('افتح السيكونس "' + seq.name + '" الأول'); app.enableQE(); qe.project.getActiveSequence().addTracks(1, n, 0); if (seq.videoTracks.numTracks !== n + 1) throw new Error('مقدرتش أضيف تراك للثامب'); t = n; log = 'ضفت تراك V' + (n + 1) + ' للثامب'; }
    }
    for (i = 0; i < n; i++) { var lg = AJ.clips(seq.videoTracks[i]); for (j = 0; j < lg.length; j++) if (AT.mine(lg[j]) && lg[j].start.seconds > sp.from + f / 2 && lg[j].start.seconds < sp.to && lg[j].end.seconds - lg[j].start.seconds > 2.5 * f) throw new Error('في ثامب تاني جوا المادة على V' + (i + 1) + ' عند الثانية ' + lg[j].start.seconds.toFixed(1) + '، امسحه ودوس تاني'); }
    it = AJ.findItemByPath(root, a.file);
    if (!it) { w.p.importFiles([AJ.native(a.file)], true, AJ.findBin(root, 'AJ Thumbs') || root.createBin('AJ Thumbs'), false); it = AJ.findItemByPath(root, a.file); }
    if (!it) throw new Error('بريمير مستوردش صورة الثامب');
    it.setInPoint(0, 4); it.setOutPoint(s1 - s0, 4);
    var len = s1 - s0; try { len = it.getOutPoint().seconds; } catch (e1) {}
    if (len > s1 - s0 + f / 2) { var cl = AJ.clips(seq.videoTracks[t]); for (i = 0; i < cl.length; i++) if (!AT.mine(cl[i]) && cl[i].end.seconds > s0 && cl[i].start.seconds < s0 + len) throw new Error('بريمير مقبلش مدة الفريم الواحد، ومحطتش الثامب عشان ميمسحش اللي بعده على V' + (t + 1)); }
    for (i = old.length - 1; i >= 0; i--) old[i].c.remove(false, false);
    for (i = 0; i < seq.videoTracks.numTracks; i++) { var sc = AJ.clips(seq.videoTracks[i]); for (j = sc.length - 1; j >= 0; j--) if (AT.mine(sc[j]) && sc[j].start.seconds > sp.from + f / 2 && sc[j].start.seconds < sp.to) { sc[j].remove(false, false); log = 'شلت ثامب قديم كان جوا المادة'; } }
    seq.videoTracks[t].overwriteClip(it, s0);
    var got = AT.find(seq, sp.from, f), c1 = got.length === 1 ? got[0].c : null;
    if (c1 && Math.abs(c1.end.seconds - s1) > f / 4) { var e = new Time(); e.seconds = s1; c1.end = e; }
    if (!c1 || got[0].t !== t || Math.abs(c1.start.seconds - s0) > f / 4 || Math.abs(c1.end.seconds - s1) > f / 4) throw new Error('الثامب متحطش في مكانه بالظبط على V' + (t + 1) + '، راجع التايم لاين');
    if (AT.print(seq) !== was) throw new Error('حاجة في التايم لاين اتحركت مع الثامب، اعمل Undo (Cmd+Z) وكلمني');
    return AJ.str({ ok: true, track: t + 1, frames: Math.round((s1 - s0) / f), swapped: old.length > 0, log: log });
  } catch (e) { return AJ.str({ ok: false, error: String(e.message || e) }); }
  finally { try { if (it) { it.clearInPoint(); it.clearOutPoint(); } } catch (e9) {} }
}
function ajtTrimTail(enc) {
  try {
    var a = AJ.arg(enc), seq = AJ.seq(), log = [];
    if (a.id && seq.sequenceID !== a.id) throw new Error('السيكونس المفتوحة اتغيرت');
    var foot = AJ.footEnd(seq); if (!(foot > 0)) throw new Error('مفيش فوتاج على V1');
    var r = AJ.trimTail(seq, foot, log);
    return AJ.str({ ok: true, log: log, foot: foot, end: Number(seq.end) / 254016000000 });
  } catch (e) { return AJ.str({ ok: false, error: String(e.message || e) }); }
}
function ajtOutToFoot(enc) {
  try {
    var a = AJ.arg(enc), seq = AJ.seq();
    if (a.id && seq.sequenceID !== a.id) throw new Error('السيكونس المفتوحة اتغيرت');
    var foot = AJ.footEnd(seq); if (!(foot > 0)) throw new Error('مفيش فوتاج على V1');
    seq.setOutPoint(foot);
    return AJ.str({ ok: true, foot: foot });
  } catch (e) { return AJ.str({ ok: false, error: String(e.message || e) }); }
}
function ajtExport(enc) {
  try {
    var a = AJ.arg(enc), seq = AT.where(a).s, sp = AT.span(seq);
    app.encoder.launchEncoder();
    var job = app.encoder.encodeSequence(seq, AJ.native(a.out), AJ.native(a.preset), sp.marked ? 1 : 0, 1);
    if (!job) throw new Error('Media Encoder مقبلش المهمة');
    app.encoder.startBatch();
    return AJ.str({ ok: true, job: String(job), secs: sp.to - sp.from, marked: sp.marked });
  } catch (e) { return AJ.str({ ok: false, error: String(e.message || e) }); }
}
function ajtShot(enc) {
  try {
    var a = AJ.arg(enc), seq = AT.same(a), sp = AT.span(seq), was = seq.getPlayerPosition().ticks, tm = new Time(); tm.seconds = sp.from + AT.frame(seq) / 4; app.enableQE();
    seq.setPlayerPosition(tm.ticks); var q = qe.project.getActiveSequence(); q.exportFramePNG(q.CTI.timecode, AJ.native(a.out)); seq.setPlayerPosition(was);
    return AJ.str({ ok: true });
  } catch (e) { return AJ.str({ ok: false, error: String(e.message || e) }); }
}
