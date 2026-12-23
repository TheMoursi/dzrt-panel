/* DZRT - AJA 1.0.2 */
var BK = {};
function ajBrkPhoto(enc) {
  var off = [], seq = null, was = null;
  try {
    var a = AJ.arg(enc), i;
    for (i = 0; i < app.project.sequences.numSequences; i++) if (app.project.sequences[i].sequenceID === a.id) seq = app.project.sequences[i];
    if (!seq) throw new Error('مش لاقي سيكونس العاجل');
    if (!app.project.activeSequence || app.project.activeSequence.sequenceID !== seq.sequenceID) app.project.openSequence(seq.sequenceID);
    if (!AJ.clips(seq.videoTracks[0]).length) throw new Error('V1 فاضي: مفيش صورة للثامب');
    was = seq.getPlayerPosition().ticks;
    var tm = new Time(); tm.seconds = a.at || 1; seq.setPlayerPosition(tm.ticks);
    for (i = 1; i < seq.videoTracks.numTracks; i++) if (!seq.videoTracks[i].isMuted()) { seq.videoTracks[i].setMute(1); off.push(i); }
    app.enableQE(); var q = qe.project.getActiveSequence();
    q.exportFramePNG(q.CTI.timecode, AJ.native(String(a.out).replace(/[.]png$/i, '')));
    return AJ.str({ ok: true });
  } catch (e) { return AJ.str({ ok: false, error: String(e.message || e) }); }
  finally { for (var z = 0; z < off.length; z++) try { seq.videoTracks[off[z]].setMute(0); } catch (e9) {} try { if (was !== null) seq.setPlayerPosition(was); } catch (e8) {} }
}
function ajBrkSrc(enc) {
  try {
    var a = AJ.arg(enc), seq = null, i;
    for (i = 0; i < app.project.sequences.numSequences; i++) if (app.project.sequences[i].sequenceID === a.id) seq = app.project.sequences[i];
    if (!seq) throw new Error('مش لاقي سيكونس العاجل');
    var c = AJ.clips(seq.videoTracks[0])[0]; if (!c || !c.projectItem) throw new Error('V1 فاضي: مفيش صورة للثامب');
    var t = c.inPoint.seconds + Math.min(a.at || 1, Math.max(0, c.end.seconds - c.start.seconds - 0.1));
    return AJ.str({ ok: true, path: c.projectItem.getMediaPath(), t: t, inp: c.inPoint.seconds, dur: c.end.seconds - c.start.seconds });
  } catch (e) { return AJ.str({ ok: false, error: String(e.message || e) }); }
}
BK.psWork = function (enc) {
  var a = eval('(' + decodeURIComponent(enc) + ')'), res = { ok: false, error: '' }, keep = app.documents.length ? app.activeDocument : null, u = app.preferences.rulerUnits, dlg = app.displayDialogs, d = null, pic = null, step = 'open', sq = null, CR = String.fromCharCode(13);
  try { sq = app.preferences.smartQuotes; app.preferences.smartQuotes = false; } catch (eq) { sq = null; }
  function q(s) { var o = '"', t = String(s); for (var i = 0; i < t.length; i++) { var c = t.charAt(i), k = t.charCodeAt(i); if (k < 32) o += ' '; else if (c === '"' || k === 92) o += String.fromCharCode(92) + c; else o += c; } return o + '"'; }
  function trim(s) { return String(s).replace(/^[ ]+|[ ]+$/g, ''); }
  function plainQ(s) { var o = ''; for (var i = 0; i < s.length; i++) { var k = s.charCodeAt(i); if (k === 0x201C || k === 0x201D) o += '"'; else if (k === 0x2018 || k === 0x2019) o += "'"; else if (k !== 13 && k !== 10 && k !== 3) o += s.charAt(i); } return o; }
  function kid(p, n) { for (var i = 0; i < p.layers.length; i++) if (trim(p.layers[i].name) === trim(n)) return p.layers[i]; return null; }
  function need(l, n) { if (!l) throw new Error('القالب ناقصه: ' + n); return l; }
  function box(l) { var b = l.boundsNoEffects, v = []; for (var i = 0; i < 4; i++) v.push(b[i].as('px')); return { l: v[0], t: v[1], r: v[2], b: v[3], w: v[2] - v[0], h: v[3] - v[1] }; }
  function texts(g) { var o = []; for (var i = 0; i < g.layers.length; i++) { var l = g.layers[i]; if (l.typename === 'LayerSet') { var r = texts(l); for (var k = 0; k < r.length; k++) o.push(r[k]); } else if (l.kind === LayerKind.TEXT) o.push(l); } return o; }
  function rects(g) { var o = []; for (var i = 0; i < g.layers.length; i++) { var l = g.layers[i]; if (l.typename !== 'LayerSet' && l.kind !== LayerKind.TEXT && /^Rectangle/i.test(trim(l.name))) o.push(l); } return o; }
  function pick(l, V, size, maxW) {
    var t = l.textItem, W = Math.min(t.width.as('px'), maxW || 1e9) - 3, sz = size || t.size.as('px'), f = t.font, out = [], ws = [];
    var tmp = d.artLayers.add(); tmp.kind = LayerKind.TEXT; var tt = tmp.textItem; tt.kind = TextType.POINTTEXT; tt.font = f; tt.size = new UnitValue(sz, 'px');
    try {
      for (var i = 0; i < V.length; i++) {
        var best = V[i][0], bw = 0;
        for (var k = 0; k < V[i].length; k++) { tt.contents = V[i][k]; var b = tmp.boundsNoEffects, w = b[2].as('px') - b[0].as('px'); if (w <= W && w >= bw) { best = V[i][k]; bw = w; } if (w > W) break; }
        out.push(best); ws.push(Math.round(bw));
      }
    } finally { tmp.remove(); }
    res.box = Math.round(W + 3); res.widths = ws.join('/');
    return out;
  }
  function genFill(L, p) {
    var S = function (x) { return stringIDToTypeID(x); }, m = 10, NH = p.NH || 1000, D = new ActionDescriptor(), R = new ActionReference(), c = new ActionDescriptor(), l = new ActionDescriptor();
    d.activeLayer = L;
    var x0 = Math.max(0, p.x) + (p.x > 0 ? m : 0), y0 = Math.max(0, p.y) + (p.y > 0 ? m : 0), x1 = Math.min(1080, p.x + p.w) - (p.x + p.w < 1080 ? m : 0), y1 = Math.min(NH, p.y + p.h) - (p.y + p.h < NH ? m : 0);
    d.selection.select([[0, 0], [1080, 0], [1080, NH], [0, NH]]);
    d.selection.select([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], SelectionType.DIMINISH);
    R.putEnumerated(S('document'), S('ordinal'), S('targetEnum')); D.putReference(S('null'), R);
    D.putString(S('prompt'), ''); D.putString(S('serviceID'), 'clio'); D.putEnumerated(S('workflowType'), S('genWorkflow'), S('in_painting'));
    c.putString(S('gi_PROMPT'), ''); c.putString(S('gi_MODE'), 'ginp'); c.putInteger(S('gi_SEED'), -1); c.putInteger(S('gi_NUM_STEPS'), -1); c.putInteger(S('gi_GUIDANCE'), 6); c.putInteger(S('gi_SIMILARITY'), 0);
    c.putBoolean(S('gi_CROP'), false); c.putBoolean(S('gi_DILATE'), false); c.putInteger(S('gi_CONTENT_PRESERVE'), 0); c.putBoolean(S('gi_ENABLE_PROMPT_FILTER'), true); c.putBoolean(S('dualCrop'), true); c.putString(S('gentechWorkflowName'), 'gen_fill');
    l.putObject(S('clio'), S('clio'), c); D.putObject(S('serviceOptionsList'), S('target'), l);
    var n0 = d.layers.length + L.parent.layers.length; executeAction(S('syntheticFill'), D, DialogModes.NO);
    if (d.activeLayer === L) throw new Error('no fill layer');
    d.activeLayer.name = 'تكملة الصورة'; try { d.selection.deselect(); } catch (e) {}
  }
  function setText(l, lines, size, lead) {
    var t = l.textItem, tx = lines.join(CR);
    if (l.allLocked) l.allLocked = false;
    l.visible = true; t.contents = tx;
    if (size) { t.size = new UnitValue(size, 'px'); if (lead) { t.useAutoLeading = false; t.leading = new UnitValue(lead, 'px'); } }
    if (t.kind === TextType.PARAGRAPHTEXT) { var need2 = lines.length * (lead || size * 1.5) + size; if (t.height.as('px') < need2) t.height = new UnitValue(need2, 'px'); }
    if (plainQ(t.contents) !== plainQ(tx)) throw new Error('النص اتغير في الفوتوشوب: ' + lines.join(' '));
    var hb = box(l), ld = lead || (t.useAutoLeading ? size * 1.2 : t.leading.as('px')), got = Math.round((hb.h - t.size.as('px') * 0.8) / ld) + 1;
    if (got > lines.length) res.wrap = (res.wrap || 0) + got - lines.length;
  }
  function jpeg(file, max) { for (var k = 12; k >= 8; k--) { var o = new JPEGSaveOptions(); o.quality = k; o.embedColorProfile = true; d.saveAs(new File(file), o, true); var n = new File(file).length; if (n && n <= max) return { q: k, size: n }; } throw new Error('حجم الثامب أكبر من 5 ميجا'); }
  try {
    app.displayDialogs = DialogModes.NO; app.preferences.rulerUnits = Units.PIXELS;
    var font = false; try { font = !!app.fonts.getByName('AlJazeeraNew-Bold'); } catch (e0) {} if (!font) throw new Error('خط AlJazeeraNew-Bold مش متثبت');
    d = app.open(new File(a.psd)); step = 'template';
    if (Math.round(d.width.as('px')) !== 1080 || Math.round(d.height.as('px')) !== 1920) throw new Error('THUMB Break.psd لازم يكون 1080×1920');
    var P = a.plan, G = need(kid(d, P.group), P.group), i;
    for (i = 0; i < P.groups.length; i++) { var o = kid(d, P.groups[i]); if (o) o.visible = trim(P.groups[i]) === trim(P.group); }
    var grid = kid(d, 'Grid safe zone'); if (grid) grid.visible = false;
    step = 'text'; var host = G;
    if (P.sub) {
      var tE = kid(G, 'Text Edit'); if (tE) host = tE;
      var on = need(kid(host, P.sub), P.sub), off = kid(host, P.off); on.visible = true; if (off) off.visible = false; host = on;
    }
    var T = texts(host), bodyL = null, jihaL = null;
    for (i = 0; i < T.length; i++) { var f = String(T[i].textItem.font); if (/Bold/.test(f) && !bodyL) bodyL = T[i]; else if (/Medium/.test(f) && !jihaL) jihaL = T[i]; }
    need(bodyL, 'نص الخبر');
    setText(bodyL, P.body.variants ? pick(bodyL, P.body.variants, P.body.size !== P.spec.body.size ? P.body.size : 0) : P.body.lines, P.body.size !== P.spec.body.size ? P.body.size : 0, P.body.size !== P.spec.body.size ? P.body.lead : 0);
    if (P.jiha) {
      need(jihaL, 'نص الجهة');
      var bb = box(bodyL), R = rects(host), tw = bodyL.textItem.width.as('px'), rr = bb.r;
      try { rr = bodyL.textItem.position[0].as('px') + tw; } catch (eP) {}
      var jb = res.box, jw = res.widths;
      setText(jihaL, P.jiha.variants ? pick(jihaL, P.jiha.variants, P.jiha.size !== P.spec.jiha.size ? P.jiha.size : 0, tw) : P.jiha.lines, P.jiha.size !== P.spec.jiha.size ? P.jiha.size : 0, 0);
      res.jbox = res.box; res.jwidths = res.widths; res.box = jb; res.widths = jw;
      R.sort(function (x, y) { return box(x).t - box(y).t; });
      for (i = 0; i < R.length; i++) {
        if (P.jiha.lines.length < 2 && i > 0) break;
        var rb = box(R[i]); R[i].visible = true;
        if (Math.abs(rb.w - tw) > 2) R[i].resize(tw / rb.w * 100, 100, AnchorPosition.MIDDLERIGHT);
        rb = box(R[i]); if (Math.abs(rb.r - rr) > 1) R[i].translate(rr - rb.r, 0);
      }
    }
    if (a.photo) {
      step = 'photo';
      var slot = need(kid(G, 'Replace the image'), 'Replace the image');
      pic = app.open(new File(a.photo));
      var L = pic.artLayers[0].duplicate(d, ElementPlacement.PLACEATBEGINNING); pic.close(SaveOptions.DONOTSAVECHANGES); pic = null; app.activeDocument = d;
      L.name = 'صورة العاجل'; L.move(slot, ElementPlacement.PLACEBEFORE);
      var b = box(L), TH = a.top || 900, k;
      if (a.place) {
        L.resize(a.place.w / b.w * 100, a.place.h / b.h * 100, AnchorPosition.TOPLEFT); b = box(L); L.translate(a.place.x - b.l, a.place.y - b.t);
      } else if (b.w > b.h) {
        k = Math.max(1080 / b.w, TH / b.h) * 100; L.resize(k, k, AnchorPosition.TOPLEFT); b = box(L); L.translate(-b.l - (b.w - 1080) / 2, -b.t - Math.max(0, (b.h - TH) / 2));
      } else { k = Math.max(1080 / b.w, 1920 / b.h) * 100; L.resize(k, k, AnchorPosition.TOPLEFT); b = box(L); L.translate(-b.l - (b.w - 1080) / 2, -b.t - (b.h - 1920) / 2); }
      slot.visible = false;
      if (a.place && a.place.gaps) {
        step = 'genfill';
        var vis = [], k2; for (k2 = 0; k2 < d.layers.length; k2++) { vis.push([d.layers[k2], d.layers[k2].visible]); d.layers[k2].visible = false; }
        var par = L.parent, pv = []; while (par && par.typename === 'LayerSet') { pv.push([par, par.visible]); par.visible = true; par = par.parent; }
        var sib = L.parent.layers; for (k2 = 0; k2 < sib.length; k2++) if (sib[k2] !== L) { vis.push([sib[k2], sib[k2].visible]); sib[k2].visible = false; }
        L.visible = true;
        try { genFill(L, a.place); } catch (ef) { throw new Error('NOFILL ' + ef.message); }
        var fl = d.activeLayer; fl.move(L, ElementPlacement.PLACEBEFORE);
        for (k2 = 0; k2 < pv.length; k2++) pv[k2][0].visible = pv[k2][1];
        for (k2 = 0; k2 < vis.length; k2++) vis[k2][0].visible = vis[k2][1];
        L.visible = true; fl.visible = true; slot.visible = false;
      }
    }
    step = 'jpg'; var J = jpeg(a.jpg, a.max); res.ok = true; res.q = J.q; res.size = J.size;
  } catch (e) { res.ok = false; res.error = e.message + ' (' + step + (e.line ? ' ' + e.line : '') + ')'; }
  try { if (pic) pic.close(SaveOptions.DONOTSAVECHANGES); if (d) d.close(SaveOptions.DONOTSAVECHANGES); } catch (e2) {}
  try { if (keep) app.activeDocument = keep; } catch (e3) {}
  app.preferences.rulerUnits = u; app.displayDialogs = dlg;
  try { if (sq !== null) app.preferences.smartQuotes = sq; } catch (eq2) {}
  var fo = new File(a.done + '.part'); fo.encoding = 'UTF-8'; fo.open('w'); fo.write('{"ok":' + res.ok + ',"q":' + (res.q || 0) + ',"size":' + (res.size || 0) + ',"wrap":' + (res.wrap || 0) + ',"box":' + (res.box || 0) + ',"widths":"' + (res.widths || '') + '","jbox":' + (res.jbox || 0) + ',"jwidths":"' + (res.jwidths || '') + '","error":' + q(res.error || '') + '}'); fo.close(); fo.rename(new File(a.done).name);
  return 'x';
};
function ajBrkThumbPS(enc) {
  try {
    if (typeof BridgeTalk === 'undefined') throw new Error('مش عارف أوصل للفوتوشوب');
    var bt = new BridgeTalk(); bt.target = BridgeTalk.getSpecifier('photoshop') || 'photoshop';
    bt.body = '(' + BK.psWork.toString() + ')("' + enc + '")';
    if (!bt.send()) throw new Error('الفوتوشوب مش بيرد');
    return AJ.str({ ok: true });
  } catch (e) { return AJ.str({ ok: false, error: String(e.message || e) }); }
}
BK.psMeasure = function (enc) {
  var a = eval('(' + decodeURIComponent(enc) + ')'), out = [], d = null, u = app.preferences.rulerUnits, dlg = app.displayDialogs, keep = app.documents.length ? app.activeDocument : null, err = '';
  try {
    app.displayDialogs = DialogModes.NO; app.preferences.rulerUnits = Units.PIXELS;
    d = app.documents.add(4000, 400, 72, 'dzrt-measure', NewDocumentMode.RGB);
    var l = d.artLayers.add(); l.kind = LayerKind.TEXT; var t = l.textItem; t.kind = TextType.POINTTEXT;
    for (var i = 0; i < a.items.length; i++) { var it = a.items[i]; t.font = it.font; t.size = new UnitValue(it.size, 'px'); t.contents = it.text; var b = l.boundsNoEffects; out.push(b[2].as('px') - b[0].as('px')); }
  } catch (e) { err = String(e.message || e); }
  try { if (d) d.close(SaveOptions.DONOTSAVECHANGES); } catch (e2) {}
  try { if (keep) app.activeDocument = keep; } catch (e3) {}
  app.preferences.rulerUnits = u; app.displayDialogs = dlg;
  var f = new File(a.done + '.part'); f.encoding = 'UTF-8'; f.open('w'); f.write('{"ok":' + (err ? 'false' : 'true') + ',"w":[' + out.join(',') + '],"error":"' + err.replace(/"/g, "'") + '"}'); f.close(); f.rename(new File(a.done).name);
  return 'x';
};
function ajBrkMeasurePS(enc) {
  try {
    if (typeof BridgeTalk === 'undefined') throw new Error('مش عارف أوصل للفوتوشوب');
    var bt = new BridgeTalk(); bt.target = BridgeTalk.getSpecifier('photoshop') || 'photoshop';
    bt.body = '(' + BK.psMeasure.toString() + ')("' + enc + '")';
    if (!bt.send()) throw new Error('الفوتوشوب مش بيرد');
    return AJ.str({ ok: true });
  } catch (e) { return AJ.str({ ok: false, error: String(e.message || e) }); }
}
function ajBrkActive() {
  try {
    var q = app.project.activeSequence, pic = false;
    if (q) { var c = AJ.clips(q.videoTracks[0]); for (var i = 0; i < c.length; i++) { var m = ''; try { m = c[i].projectItem.getMediaPath(); } catch (e1) {} if (/[.](jpe?g|png|tiff?|psd|webp|heic|mp4|mov|m4v|mkv|webm|avi|mxf)$/i.test(m)) pic = true; } }
    return AJ.str({ ok: true, id: q ? q.sequenceID : '', name: q ? q.name : '', pic: pic });
  }
  catch (e) { return AJ.str({ ok: false, error: String(e.message || e) }); }
}
BK.psExtend = function (enc) {
  var a = eval('(' + decodeURIComponent(enc) + ')'), res = { ok: false, error: '' }, d = null, keep = app.documents.length ? app.activeDocument : null, u = app.preferences.rulerUnits, dlg = app.displayDialogs, step = 'open';
  function S(x) { return stringIDToTypeID(x); }
  try {
    app.displayDialogs = DialogModes.NO; app.preferences.rulerUnits = Units.PIXELS;
    d = app.open(new File(a.src));
    if (d.mode !== DocumentMode.RGB) d.changeMode(ChangeMode.RGB);
    if (d.layers.length > 1) d.flatten();
    try { d.activeLayer.isBackgroundLayer = false; } catch (e0) {}
    var W = d.width.as('px'), H = d.height.as('px'), p = a.pad, NW = W + p.l + p.r, NH = H + p.b, m = 8;
    step = 'canvas';
    d.resizeCanvas(new UnitValue(W + p.l + p.r, 'px'), new UnitValue(H, 'px'), p.l === p.r ? AnchorPosition.TOPCENTER : (p.l > p.r ? AnchorPosition.TOPRIGHT : AnchorPosition.TOPLEFT));
    d.resizeCanvas(new UnitValue(NW, 'px'), new UnitValue(NH, 'px'), AnchorPosition.TOPCENTER);
    step = 'genfill';
    d.selection.select([[0, 0], [NW, 0], [NW, NH], [0, NH]]);
    var x0 = p.l ? p.l + m : 0, x1 = p.r ? NW - p.r - m : NW, y1 = p.b ? H - m : H;
    d.selection.select([[x0, 0], [x1, 0], [x1, y1], [x0, y1]], SelectionType.DIMINISH);
    var D = new ActionDescriptor(), R = new ActionReference(), c = new ActionDescriptor(), l = new ActionDescriptor();
    R.putEnumerated(S('document'), S('ordinal'), S('targetEnum')); D.putReference(S('null'), R);
    D.putString(S('prompt'), ''); D.putString(S('serviceID'), 'clio'); D.putEnumerated(S('workflowType'), S('genWorkflow'), S('in_painting'));
    c.putString(S('gi_PROMPT'), ''); c.putString(S('gi_MODE'), 'ginp'); c.putInteger(S('gi_SEED'), -1); c.putInteger(S('gi_NUM_STEPS'), -1); c.putInteger(S('gi_GUIDANCE'), 6); c.putInteger(S('gi_SIMILARITY'), 0);
    c.putBoolean(S('gi_CROP'), false); c.putBoolean(S('gi_DILATE'), false); c.putInteger(S('gi_CONTENT_PRESERVE'), 0); c.putBoolean(S('gi_ENABLE_PROMPT_FILTER'), true); c.putBoolean(S('dualCrop'), true); c.putString(S('gentechWorkflowName'), 'gen_fill');
    l.putObject(S('clio'), S('clio'), c); D.putObject(S('serviceOptionsList'), S('target'), l);
    var n0 = d.layers.length; executeAction(S('syntheticFill'), D, DialogModes.NO);
    if (d.layers.length !== n0 + 1) throw new Error('NOFILL no fill layer');
    try { d.selection.deselect(); } catch (e1) {}
    step = 'save'; d.flatten();
    var po = new PNGSaveOptions(); po.compression = 3; d.saveAs(new File(a.out), po, true);
    res.ok = true; res.w = NW; res.h = NH;
  } catch (e) { res.ok = false; res.error = (step === 'genfill' && String(e.message).indexOf('NOFILL') !== 0 ? 'NOFILL ' : '') + e.message + ' (' + step + ')'; }
  try { if (d) d.close(SaveOptions.DONOTSAVECHANGES); } catch (e2) {}
  try { if (keep) app.activeDocument = keep; } catch (e3) {}
  app.preferences.rulerUnits = u; app.displayDialogs = dlg;
  var f = new File(a.done + '.part'); f.encoding = 'UTF-8'; f.open('w'); f.write('{"ok":' + res.ok + ',"w":' + (res.w || 0) + ',"h":' + (res.h || 0) + ',"error":"' + String(res.error).replace(/"/g, "'") + '"}'); f.close(); f.rename(new File(a.done).name);
  return 'x';
};
function ajBrkExtendPS(enc) {
  try {
    if (typeof BridgeTalk === 'undefined') throw new Error('مش عارف أوصل للفوتوشوب');
    var bt = new BridgeTalk(); bt.target = BridgeTalk.getSpecifier('photoshop') || 'photoshop';
    bt.body = '(' + BK.psExtend.toString() + ')("' + enc + '")';
    if (!bt.send()) throw new Error('الفوتوشوب مش بيرد');
    return AJ.str({ ok: true });
  } catch (e) { return AJ.str({ ok: false, error: String(e.message || e) }); }
}
function ajBrkSig(enc) {
  try {
    var a = AJ.arg(enc), seq = AT.where(a).s, o = [seq.sequenceID, seq.end], T = [seq.videoTracks, seq.audioTracks], x, t, c, j, k, q, cp, pr, v;
    for (x = 0; x < 2; x++) for (t = 0; t < T[x].numTracks; t++) { c = T[x][t].clips; o.push('#' + x + t + ':' + c.numItems);
      for (j = 0; j < c.numItems; j++) { o.push(c[j].name + '|' + c[j].start.ticks + '|' + c[j].end.ticks + '|' + c[j].inPoint.ticks + '|' + (c[j].disabled ? 1 : 0));
        try { for (k = 0; k < c[j].components.numItems; k++) { cp = c[j].components[k]; o.push(cp.matchName);
          for (q = 0; q < cp.properties.numItems; q++) { pr = cp.properties[q]; try { v = pr.isTimeVarying() ? 'K' + pr.getKeys().length : pr.getValue(); } catch (e1) { v = '?'; } o.push(String(v)); } } } catch (e2) {} } }
    return AJ.str({ ok: true, id: seq.sequenceID, sig: o.join('\n') });
  } catch (e) { return AJ.str({ ok: false, error: String(e.message || e) }); }
}
function ajBrkPre(enc) {
  try {
    var a = AJ.arg(enc), seq = AT.where(a).s, c = AJ.clips(seq.videoTracks[0]), cur = 0, holes = [], i;
    for (i = 0; i < c.length; i++) { if (c[i].disabled) continue; if (c[i].start.seconds > cur + 0.05) holes.push([cur, c[i].start.seconds]); if (c[i].end.seconds > cur) cur = c[i].end.seconds; }
    var want = a.want > 0 ? a.want : cur, end = Number(seq.end) / 254016000000, bad = [];
    for (i = 0; i < holes.length; i++) if (holes[i][0] < want - 0.05) bad.push(holes[i][0].toFixed(1) + '–' + Math.min(holes[i][1], want).toFixed(1) + 'ث');
    if (cur < want - 0.05) bad.push(cur.toFixed(1) + '–' + want.toFixed(1) + 'ث');
    if (bad.length) throw new Error('في أسود على V1 (' + bad.join('، ') + ')، مصدرتش حاجة. كمّل الصورة/الفيديو لحد ' + want.toFixed(0) + 'ث');
    if (want > end + 0.05) throw new Error('السيكونس أقصر من ' + want.toFixed(0) + 'ث');
    seq.setInPoint(0); seq.setOutPoint(want);
    return AJ.str({ ok: true, want: want, foot: cur, end: end });
  } catch (e) { return AJ.str({ ok: false, error: String(e.message || e) }); }
}
