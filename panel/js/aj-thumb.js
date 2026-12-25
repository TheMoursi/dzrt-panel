/* DZRT - AJA 1.0.5 */
(function (root) {
  'use strict';
  var MAX = 5e6, NODEF = { text: '', kash: true, plats: ['aj_now'], program: '' };
  function owns(card, r, manual) {
    if (card.id) return r.id === card.id ? '' : 'other';
    if (card.name) return r.name === card.name ? '' : 'other';
    if (manual && manual === r.id) return '';
    return card.filled ? 'wait' : 'empty';
  }
  function range(r) {
    if (!r.clips.length) return { err: 'مفيش فوتاج على V1، رص الفيديوهات الأول' };
    if (!(r.to - r.from > 0.5)) return { err: 'المحدد بين In و Out قصير جدا' };
    var cl = r.clips.slice().sort(function (x, y) { return x.a - y.a; }), fr = r.frame || 0.04, ts = function (t) { var m = Math.floor(t / 60), x = t - m * 60; return m + ':' + (x < 10 ? '0' : '') + x.toFixed(1); };
    if (cl[0].a > r.from + fr) return { err: 'أول الفيديو فاضي (أسود) لحد ' + ts(cl[0].a) };
    for (var q = 0; q < cl.length; q++) {
      if (q && cl[q].a - cl[q - 1].b > fr / 2 && cl[q].a > r.from && cl[q - 1].b < r.to) return { err: 'فيه فراغ أسود على V1 من ' + ts(cl[q - 1].b) + ' لـ ' + ts(cl[q].a) };
      var used = cl[q].at + (cl[q].b - cl[q].a) * (cl[q].k || 1);
      if (cl[q].md > 0 && used > cl[q].md + fr && cl[q].b - (used - cl[q].md) / (cl[q].k || 1) < r.to) return { err: 'الكليب ' + String(cl[q].file).split('/').pop() + ' أطول من الفيديو بتاعه، آخره أسود من ' + ts(cl[q].b - (used - cl[q].md) / (cl[q].k || 1)) + ': قصّه على طوله' };
    }
    var over = r.to - r.foot;
    if (over > r.frame * 1.5) return r.marked ? { warn: 'الـ Out بعد نهاية الفوتاج بـ ' + over.toFixed(1) + ' ثانية' } : { err: 'السيكونس أطول من الفوتاج بـ ' + over.toFixed(1) + ' ثانية: قص الزيادة أو حط Out على آخر الفيديو', over: over };
    return {};
  }
  function covered(a, b) { if (a.length !== b.length || !a.length) return -1; var n = 0; for (var i = 0; i < a.length; i++) if (Math.abs(a[i] - b[i]) > 25) n++; return n; }
  function srt(s) { return String(s).replace(/(^|\n)00:00:00[,.]0(?:[0-3]\d|4[01])(?=\s*-->)/g, '$100:00:00,042'); }
  function epr(xml, id) { if (!/<PresetID>[^<]+/.test(xml) || xml.indexOf('<ParamIdentifier>ADBECaptionExportOption</ParamIdentifier>') < 0) throw new Error('بريسيت التصدير ناقص'); return xml.replace(/<PresetID>[^<]+/, '<PresetID>' + id).replace(/<PresetName>[^<]*/, '<PresetName>DZRT AJ RAW'); }
  function samples(clips, n) {
    var tot = 0, o = []; clips.forEach(function (c) { tot += Math.max(0, c.b - c.a - 0.4); }); if (!(tot > 0)) return clips.length ? [(clips[0].a + clips[0].b) / 2] : [];
    for (var i = 0; i < n; i++) { var t = tot * (i + 0.5) / n; for (var j = 0; j < clips.length; j++) { var d = Math.max(0, clips[j].b - clips[j].a - 0.4); if (t < d) { o.push(clips[j].a + 0.2 + t); break; } t -= d; } }
    return o;
  }
  function srcSamples(files, n) {
    var tot = 0, o = []; files.forEach(function (f) { tot += Math.max(0, (f.secs || 0) - 1); }); if (!(tot > 0)) return [];
    for (var i = 0; i < n; i++) { var t = tot * (i + 0.5) / n; for (var j = 0; j < files.length; j++) { var d = Math.max(0, (files[j].secs || 0) - 1); if (t < d) { o.push({ file: files[j].file, st: 0.5 + t }); break; } t -= d; } }
    return o;
  }
  function rank(l) {
    var W = { face: 3, fire: 3, people: 2.4, salient: 1 }, m = Math.max.apply(null, l.map(function (x) { return x.size; }).concat(1));
    var laps = l.map(function (x) { return x.lap; }).filter(function (v) { return v > 0; }).sort(function (a, b) { return a - b; }), med = laps.length ? laps[Math.floor(laps.length / 2)] : 0;
    return l.map(function (x) {
      var k = med && x.lap > 0 ? Math.max(0.3, Math.min(1.25, x.lap / med)) : 1; if (med && x.lap > 0 && x.lap < med * 0.5) k *= 0.5;
      return { t: x.t, file: x.file, st: x.st, why: x.why, lap: x.lap, s: ((W[x.why] || 0) + x.size / m) * k };
    }).sort(function (a, b) { return b.s - a.s; });
  }
  function lapOf(g, n) { var sum = 0, sq = 0, k = 0, x, y, i, v; for (y = 1; y < n - 1; y++) for (x = 1; x < n - 1; x++) { i = y * n + x; v = 4 * g[i] - g[i - 1] - g[i + 1] - g[i - n] - g[i + n]; sum += v; sq += v * v; k++; } var mm = sum / k; return sq / k - mm * mm; }
  function tkey(l) { return (l || []).map(function (x) { return String(x || '').normalize('NFKD').replace(/[^\p{L}\p{N}]+|ـ+/gu, ''); }).join('|'); }
  function remember(list, d) { var k = tkey(d.titles), ok = k.replace(/\|/g, ''); if ((!d.thumb && !d.photo) || (!ok && !d.id)) return list; return list.filter(function (x) { return d.id ? x.id !== d.id : x.id || x.k !== k; }).concat({ id: d.id || '', k: ok ? k : '', thumb: d.thumb || '', photo: d.photo || '', glue: d.glue || null }).slice(-120); }
  function recall(list, id, titles, what) { var k = tkey(titles), l = list.slice().reverse(), hit = l.filter(function (x) { return x.id && x.id === id; })[0] || (k.replace(/\|/g, '') && l.filter(function (x) { return x.k === k; })[0]); return hit ? hit[what || 'thumb'] || '' : ''; }
  var api = { remember: remember, recall: recall, owns: owns, range: range, covered: covered, srt: srt, epr: epr, samples: samples, srcSamples: srcSamples, rank: rank, lapOf: lapOf };
  function xPhoto(u) { var m = /(?:x|twitter)\.com\/\w+\/status\/(\d+)(?:\/photo\/(\d))?/i.exec(String(u || '')); return m ? { id: m[1], n: +(m[2] || 1) } : null; }
  function xPick(j, n) { var p = (j && j.photos || []).map(function (x) { return x.url; }); if (!p.length) p = (j && j.mediaDetails || []).map(function (x) { return x.media_url_https; }).filter(Boolean); if (!p.length && j && j.video && j.video.poster) p = [j.video.poster]; return p[Math.min(n, p.length) - 1] || ''; }
  api.xPhoto = xPhoto; api.xPick = xPick;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  var req = root.cep_node && root.cep_node.require, H = root.AJHost, PL = root.AJPlat, P = root.AJTPlan, A = { place: function(w, h, o) {
    var s = Math.max(o.scale / 100, 1080 / w, 1920 / h), W = Math.ceil(w * s / 2) * 2, Hh = Math.ceil(h * s / 2) * 2;
    var x = Math.round(Math.max(0, Math.min(W - 1080, W / 2 - o.x * 1080))), y = Math.round(Math.max(0, Math.min(Hh - 1920, Hh / 2 - o.y * 1920)));
    return { w: W, h: Hh, x: x ? -x : 0, y: y ? -y : 0, s: 1 };
  }, gaps: function(p) {
    var f = function (v) { return v > 0.5 ? Math.ceil(v) : 0; }, g = { t: f(p.y), l: f(p.x), b: f(1920 - p.y - p.h * p.s), r: f(1080 - p.x - p.w * p.s) };
    return g.t || g.l || g.b || g.r ? g : null;
  } };
  if (typeof document === 'undefined') return;
  root.AJTh = api; if (!req || !H || !H.available || !document.getElementById('thApp')) return;
  var fs = req('fs'), path = req('path'), cp = req('child_process'), $ = function (id) { return document.getElementById(id); };
  var DIR = path.join(PL.appDir, 'aj'), KEY = 'dzrt.ajthumb', C = {};
  try { C = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) {}
  C.seqs = C.seqs || {}; C.docs = C.docs || []; C.psd = C.psd || ''; C.root = C.root || '';
  function save() { var k = Object.keys(C.seqs); while (k.length > 80) delete C.seqs[k.shift()]; localStorage.setItem(KEY, JSON.stringify(C)); }
  function log(s) { if (root.AJRaw && root.AJRaw.log) root.AJRaw.log(s); }
  function status(s, c) { if (root.AJRaw && root.AJRaw.status) root.AJRaw.status(s, c); }
  function has(f) { try { return f ? fs.statSync(f).size : 0; } catch (e) { return 0; } }
  function url(f) { return 'file://' + encodeURI(PL.win ? '/' + f.replace(/\\/g, '/') : f).replace(/#/g, '%23').replace(/\?/g, '%3F') + '?' + fs.statSync(f).mtimeMs; }
  function rm(f) { try { fs.unlinkSync(f); } catch (e) {} }
  function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function run(bin, args, opt) { return new Promise(function (res, rej) { cp.execFile(bin, args, opt || { maxBuffer: 64 << 20 }, function (e, so, se) { if (e) rej(new Error(String(se || e.message).trim().split('\n').pop())); else res(so); }); }); }
  function ff(args, opt) { return run(PL.ffmpeg(), ['-hide_banner', '-v', 'error', '-y'].concat(args), opt); }
  function gray(f, at0) { return ff(['-i', f].concat(at0 ? ['-frames:v', '1'] : [], ['-vf', 'scale=108:192,format=gray', '-f', 'rawvideo', '-']), { encoding: 'buffer', maxBuffer: 1 << 24 }); }
  function probe(f) { return new Promise(function (res) { cp.execFile(PL.ffmpeg(), ['-hide_banner', '-i', f], function (e, so, se) { var t = String(se), d = t.match(/Duration: (\d+):(\d+):([\d.]+)/), v = t.match(/Video:.*?(\d{2,5})x(\d{2,5})/), turn = /rotation of -?(90|270)/.test(t); res({ secs: d ? +d[1] * 3600 + +d[2] * 60 + +d[3] : 0, w: v ? +v[turn ? 2 : 1] : 0, h: v ? +v[turn ? 1 : 2] : 0 }); }); }); }
  var loaded = null;
  function call(fn, arg) {
    loaded = loaded || H.call('ajInfo').then(function () { return new Promise(function (res) { root.__adobe_cep__.evalScript('$.evalFile(' + JSON.stringify(PL.fromURL(root.__adobe_cep__.getSystemPath('extension')) + '/jsx/aj-thumb.jsx') + ')', function () { res(); }); }); });
    loaded.catch(function () { loaded = null; });
    return loaded.then(function () { return H.call(fn, arg); }).then(function (r) { if (!r.ok) throw new Error(r.error); return r; });
  }
  var o = null, s = null, why = 'empty', manual = '', busy = false, stop = null, armed = 0, armedFor = '', badPhoto = '', noPhoto = false, errName = '', picks = [], pickN = 0, late = false;
  function card() { return root.AJRaw && root.AJRaw.item ? root.AJRaw.item() : {}; }
  function title() { var c = card(); return (c.id || c.name) && c.title ? c.title : o.name.replace(/\s*\(\d+\)\s*$/, ''); }
  function lines() { return $('thText').value.split('\n').map(function (l) { return l.replace(/\s+/g, ' ').trim(); }).filter(Boolean); }
  function plain() { return lines().join(' ').replace(/ـ/g, ''); }
  function frame() { return s && s.dir ? path.join(s.dir, 'frame.png') : ''; }
  function key() { return JSON.stringify([lines(), s.kash, s.plats, s.program, s.pose, has(frame()), has(frame()) ? fs.statSync(frame()).mtimeMs : 0]); }
  function primary(l) { return l.indexOf('aj_now') >= 0 ? 'aj_now' : l[0]; }
  function jpgs() { return s && s.jpgs || {}; }
  function made() { return !!(s && s.made && s.plats.every(function (k) { return has(jpgs()[k]); })); }
  function fresh() { return made() && s.made === key(); }
  var curSig = null, sigBusy = false;
  function hash(t) { return req('crypto').createHash('md5').update(String(t)).digest('hex'); }
  function exported() { return !!(s && s.x && fresh() && s.x.k === key() && (curSig === null || curSig === s.x.sig)); }
  function seqSig() {
    if (sigBusy || !o) return Promise.resolve(); sigBusy = true; var id = o.id;
    return call('ajtSig').then(function (r) { sigBusy = false; if (o && r.id === id) { var h = hash(r.sig), was = curSig; curSig = h; if (was !== h) { xbtn(); btn(); } } return h; }, function () { sigBusy = false; });
  }
  function use(r) {
    if (!o || o.id !== r.id) curSig = null;
    var c = card(), x = C.seqs[r.id];
    if (!x) { x = JSON.parse(JSON.stringify(NODEF)); C.seqs[r.id] = x; }
    delete C.seqs[r.id]; C.seqs[r.id] = x;
    x.plats = x.plats.filter(P.platform);
    if (c.thumb && x.src !== c.thumb && (c.id || c.name || !x.text)) { x.src = c.thumb; x.text = c.thumb; }
    else if (!c.thumb && !x.text && !x.src) { x.text = recall(C.docs, r.id, c.titles); if (x.text) { x.src = x.text; log('📄 نص الثامب من الدوك بتاع المادة دي'); } }
    var gl = c.glue || recall(C.docs, r.id, c.titles, 'glue'); if (gl) x.glue = gl;
    var ph = c.id || c.name ? c.photo || (c.thumb ? '' : recall(C.docs, r.id, c.titles, 'photo')) : ''; if (ph) x.photo = ph;
    if (!o || o.id !== r.id) { armed = 0; picks = []; }
    o = r; s = x; if (document.activeElement !== $('thText')) $('thText').value = s.text; save();
  }
  function sync() {
    return call('ajtInfo').then(function (r) {
      var c = card(), no = owns({ id: c.id, name: c.name, filled: c.filled }, r, manual);
      if (no) { why = no; errName = r.name; if (o) { o = null; s = null; } ui(); throw new Error($('thName').textContent); }
      why = ''; use(r); ui(); return r;
    }, function (e) { why = 'err'; errName = e.message; o = null; s = null; ui(); throw e; });
  }
  function workDir() {
    if (s.dir && fs.existsSync(s.dir)) return s.dir;
    s.dir = path.join(path.dirname(o.project), 'AJ_Thumbs', P.ymd(new Date()), P.folderName(o.name).slice(0, 70).trim() + ' ' + o.id.slice(0, 6)); fs.mkdirSync(s.dir, { recursive: true }); save(); return s.dir;
  }
  function dest(day, ttl) {
    var p = P.plan(fs, path, { root: C.root, thumb: plain(), title: ttl || title(), plats: s.plats, date: day || new Date() });
    if (s.out === p.dir) (s.files || []).forEach(function (n) { if (p.old.indexOf(n) < 0 && has(path.join(p.dir, n))) p.old.push(n); });
    return p;
  }
  function ui() {
    var on = !!o, f = frame(), k = on && primary(s.plats), j = on && jpgs()[k], d = null, hint = '', c = card();
    $('thPre').classList.toggle('hidden', !on);
    if (!on) $('thText').value = c.thumb || '';
    $('thName').textContent = on ? o.name : why === 'other' ? 'المفتوحة في بريمير "' + errName + '" مش بتاعة المادة دي، افتح "' + (c.name || '') + '"' : why === 'wait' ? 'الخطوة دي بتشتغل بعد ما السيكونس تتعمل (الخطوة 3)' : why === 'err' ? errName : 'افتح سيكونس المادة في بريمير';
    $('thUse').classList.toggle('hidden', on || why === 'other' || why === 'err'); $('thUse').disabled = $('thNew').disabled = busy;
    $('thPrev').innerHTML = has(j) ? '<img src="' + url(j) + '">' : has(f) ? '<img src="' + url(f) + '">' : '<span>من غير ثامب</span>';
    ['thText', 'thKash', 'thProg', 'thSuggest', 'thFrame', 'thFile'].forEach(function (i) { $(i).disabled = busy || !on; });
    $('thAdj').disabled = busy || !on || !has(f); if (!on || !has(f)) $('thAdjBox').classList.add('hidden');
    $('thSuggest').textContent = on && photoReady() ? 'صورة المحرر' : on && has(f) ? 'اقترح فريم تاني' : 'اقترح فريم';
    Array.prototype.forEach.call(document.querySelectorAll('#thPlats input'), function (x) { x.disabled = busy || !on; x.checked = on ? s.plats.indexOf(x.value) >= 0 : x.value === 'aj_now'; });
    if (on) { $('thKash').checked = s.kash; $('thProg').value = s.program; }
    $('thOpen').disabled = !on || !(s.out && fs.existsSync(s.out));
    var dirty = on && made() && !fresh();
    if (on) {
      if (dirty) hint = 'في تعديل لسه متطبقش، دوس "حدّث الثامب"';
      else if (c.thumb && plain() && P.folderName(plain()) !== P.folderName(c.thumb)) hint = 'الكلام مختلف عن اللي في الدوك: ' + c.thumb;
      try { if (plain() && s.plats.length) d = dest(); } catch (e) { hint = hint || e.message; }
    }
    $('thHint').textContent = hint; $('thHint').classList.toggle('hidden', !hint);
    $('thDest').textContent = d ? path.relative(C.root, d.dir).split(path.sep).join(' / ') + '  ·  ' + d.files.length * 2 + ' ملفات' + (d.old.length ? ' (موجودين من قبل)' : '') : '';
    $('thArm').classList.toggle('hidden', !armed); drawAdj(); btn(); xbtn();
  }
  function btn() {
    if (!root.AJRaw || !root.AJRaw.step || root.AJRaw.step() !== 5) return;
    var t = $('btnNext').querySelector('.t');
    t.textContent = stop ? 'إلغاء التصدير' : busy ? 'شغال...' : exported() ? 'مادة جديدة' : !made() ? 'اعمل الثامب' : !fresh() ? 'حدّث الثامب' : 'الثامب جاهز';
  }
  var xArm = 0;
  function xbtn() {
    var b = $('thExport'); if (!b) return; var ok = !!stop || (!!s && made() && fresh() && !busy && !!root.AJRaw && !!root.AJRaw.step && root.AJRaw.step() === 5 && !exported());
    if (!ok) xArm = 0; b.classList.toggle('hidden', !ok);
    b.querySelector('.t').textContent = stop ? 'إلغاء التصدير' : armed ? 'أكّد الاستبدال' : xArm && Date.now() - xArm < 4000 ? 'دوس تاني للتأكيد' : 'صدّر';
  }
  function guard(fn) {
    return function () {
      if (busy || (root.AJRaw && root.AJRaw.busy && root.AJRaw.busy())) return status('استنى اللي شغال يخلص', 'warn');
      busy = true; noPhoto = false; ui();
      return Promise.resolve().then(fn).then(null, function (e) { armed = 0; log('❌ الثامب: ' + e.message); status(e.message, 'err'); }).then(function () { busy = false; stop = null; if (late) { late = false; api.reset(); } ui(); });
    };
  }
  var WHY = { fire: 'النار/الانفجار', face: 'الوش', people: 'الأشخاص', salient: 'العنصر الأوضح' };
  function subject(img, all) {
    var bin = path.join(PL.appDir, 'bin', 'aasubject'), src = path.join(PL.fromURL(root.__adobe_cep__.getSystemPath('extension')), 'tools', 'aasubject.swift'), ok = Promise.resolve();
    if (PL.win) return Promise.resolve({ why: 'none' });
    if (!has(bin)) return Promise.resolve({ why: 'none' });
    return ok.then(function () { return run(bin, all ? [img, '--all'] : [img], { timeout: 30000 }); }).then(function (t) { return JSON.parse(t); }).then(null, function () { return { why: 'none' }; });
  }
  function motionOf(src, args, pl) {
    var i = args.indexOf('-ss'); if (i < 0 || !/\.(mp4|mov|mkv|webm|m4v|avi|mxf)$/i.test(src)) return Promise.resolve(null);
    var t = +args[i + 1], gw = pl.w >= pl.h ? 64 : Math.max(8, Math.round(64 * pl.w / pl.h)), gh = pl.w >= pl.h ? Math.max(8, Math.round(64 * pl.h / pl.w)) : 64;
    var one = function (at) { return ff(['-ss', Math.max(0, at).toFixed(3), '-i', src, '-frames:v', '1', '-vf', 'scale=' + gw + ':' + gh + ',format=gray', '-f', 'rawvideo', '-'], { encoding: 'buffer', maxBuffer: 1 << 20 }); };
    return Promise.all([one(t), one(t + 1)]).then(function (b) { var a = b[0], c = b[1]; if (!a || !c || a.length < gw * gh || c.length < gw * gh) return null; var v = []; for (var k = 0; k < gw * gh; k++) v.push(Math.abs(a[k] - c[k])); return { gw: gw, gh: gh, v: v }; }, function () { return null; });
  }
  function count() { var n = lines().length; return n === 2 ? 2 : 3; }
  function unmark(f, covers) {
    if (!covers || !covers.length) return Promise.resolve();
    var mark = function (c) { return !c.label || /لوجو|لوغو|علام|مائي|مصدر|اسم|حساب|يوزر|logo|water|mark|user/i.test(c.label); };
    var soft = covers.filter(function (c) { return !mark(c); }); covers = covers.filter(mark);
    if (soft.length) return softBlur(f, soft).then(function () { log('🩸 بلور خفيف في الثامب على: ' + soft.map(function (c) { return c.label; }).join('، ')); return unmark(f, covers); });
    if (!covers.length) return Promise.resolve();
    var py = PL.venvPy('venv'), tool = path.join(PL.fromURL(root.__adobe_cep__.getSystemPath('extension')), 'tools', 'lama_remove.py'), o = f + '.clean.png';
    var R = covers.map(function (c) { return { cx: +c.cx, cy: +c.cy, w: +c.w, h: +c.h }; });
    var blur = function (why) {
      log('⚠️ مقدرتش أشيل العلامة (' + why + ')، فعملت عليها بلور خفيف');
      var g = R.map(function (c, i) { return '[a' + i + ']split[k' + i + '][b' + i + '];[b' + i + ']gblur=sigma=24,format=rgba,geq=r=\'r(X,Y)\':g=\'g(X,Y)\':b=\'b(X,Y)\':a=\'255*clip((1.25-hypot((X/W-' + c.cx.toFixed(4) + ')/' + (c.w / 2 + 0.01).toFixed(4) + ',(Y/H-' + c.cy.toFixed(4) + ')/' + (c.h / 2 + 0.01).toFixed(4) + '))/0.35,0,1)\'[m' + i + '];[k' + i + '][m' + i + ']overlay[a' + (i + 1) + ']'; }).join(';');
      return ff(['-i', f, '-filter_complex', '[0]null[a0];' + g, '-map', '[a' + R.length + ']', '-frames:v', '1', o]).then(function () { fs.renameSync(o, f); });
    };
    var lama = function (why) {
      if (!has(py) || !has(tool)) return blur('LaMa مش متسطب');
      status('Generative Fill مش شغال (' + why + ')، بشيل العلامة بـ LaMa...', 'run');
      return run(py, [tool, f, o, JSON.stringify(R)], { timeout: 180000 }).then(function () { if (!has(o)) throw new Error('مفيش ناتج'); fs.renameSync(o, f); log('🧽 شلت ' + R.length + ' علامة/لوجو من صورة الثامب بـ LaMa، لأن Generative Fill مش شغال: ' + why); }, function (e) { rm(o); return blur(String(e.message || e).split('\n')[0]); });
    };
    status('بشيل العلامة المائية بـ Generative Fill في الفوتوشوب...', 'run');
    return genFill(f, R).then(function (n) { log('🧽 شلت ' + n + ' علامة/لوجو من صورة الثامب (Generative Fill)'); }, function (e) { return lama(String(e.message || e).split('\n')[0]); });
  }
  function genFill(f, R, timeout) {
    var o = f + '.gf.png', done = path.join(DIR, 'unmark-' + Date.now() + '.txt'), end = function () { rm(done); rm(done + '.part'); };
    return call('ajtUnmark', { file: f, out: o, covers: R, done: done }).then(function () {
      var t0 = Date.now(); return (function poll() { if (fs.existsSync(done)) return; if (Date.now() - t0 > (timeout || 180000)) throw new Error('الفوتوشوب مردش'); return wait(400).then(poll); })();
    }).then(function () {
      var r = JSON.parse(fs.readFileSync(done, 'utf8').replace(/^\uFEFF/, '')); end();
      if (!r.ok) throw new Error(r.error || 'Generative Fill فشل');
      if (!has(o)) throw new Error('مفيش ناتج'); fs.renameSync(o, f); return r.n;
    }, function (e) { end(); rm(o); throw e; });
  }
  function softBlur(f, list) {
    var o = f + '.soft.png', g = list.map(function (c, i) { return '[a' + i + ']split[k' + i + '][b' + i + '];[b' + i + ']gblur=sigma=18,format=rgba,geq=r=\'r(X,Y)\':g=\'g(X,Y)\':b=\'b(X,Y)\':a=\'255*clip((1.2-hypot((X/W-' + (+c.cx).toFixed(4) + ')/' + (c.w / 2 + 0.01).toFixed(4) + ',(Y/H-' + (+c.cy).toFixed(4) + ')/' + (c.h / 2 + 0.01).toFixed(4) + '))/0.4,0,1)\'[m' + i + '];[k' + i + '][m' + i + ']overlay[a' + (i + 1) + ']'; }).join(';');
    return ff(['-i', f, '-filter_complex', '[0]null[a0];' + g, '-map', '[a' + list.length + ']', '-frames:v', '1', o]).then(function () { fs.renameSync(o, f); });
  }
  function debar(tmp, pl) {
    var F = root.AJTFrame; if (!F || !F.bars) return Promise.resolve(pl);
    var w = pl.w >= pl.h ? 480 : Math.max(40, Math.round(480 * pl.w / pl.h)), h = pl.w >= pl.h ? Math.max(40, Math.round(480 * pl.h / pl.w)) : 480;
    return ff(['-i', tmp, '-frames:v', '1', '-vf', 'scale=' + w + ':' + h + ',format=gray', '-f', 'rawvideo', '-'], { encoding: 'buffer', maxBuffer: 1 << 24 }).then(function (g) {
      var b = F.bars(g, w, h); if (!b) return pl;
      var R = F.barCrop(b, w, h, pl), cut = tmp.replace(/\.png$/, '-cut.png');
      status('بشيل البارات المبلورة اللي في الفيديو...', 'run');
      return ff(['-i', tmp, '-frames:v', '1', '-vf', 'crop=' + R.w + ':' + R.h + ':' + R.x + ':' + R.y, cut]).then(function () {
        if (!has(cut)) return pl;
        fs.renameSync(cut, tmp);
        log('✂️ شلت البارات المبلورة اللي في الفيديو' + (R.fill ? '، والناقص هيتكمل بالـ Generative Fill' : ''));
        return R.pose;
      });
    }).catch(function (e) { log('⚠️ مقدرتش أشوف البارات المبلورة: ' + e.message); return pl; });
  }
  function setFrame(src, args, pl, whole, covers) {
    var d = workDir(), out = path.join(d, 'frame.png'), tmp = path.join(d, 'frame-new.png'), eye = path.join(d, 'eye.png'), cut = false;
    status('بجهز الصورة...', 'run');
    return ff(args.concat(['-i', src, '-frames:v', '1', '-vf', 'scale=' + pl.w + ':' + pl.h + ':flags=lanczos', tmp])).then(function () {
      if (!has(tmp)) throw new Error('مقدرتش أطلع الفريم من الفيديو');
      return unmark(tmp, covers);
    }).then(function () {
      return debar(tmp, pl).then(function (np) { if (np !== pl) { pl = np; cut = true; } });
    }).then(function () {
      return ff(['-i', tmp, '-vf', whole || cut ? 'null' : 'crop=1080:1920:' + -pl.x + ':' + -pl.y, '-frames:v', '1', eye]);
    }).then(function () {
      var F = root.AJTFrame; if (!F) return null;
      return Promise.all([subject(tmp, true), cut ? null : motionOf(src, args, pl)]).then(function (x) { var d = x[0]; return d && d.faces ? F.pick(d, x[1], pl, count(), !!s.program) : null; }, function () { return null; });
    }).then(function (best) {
      if (best) { rm(eye); fs.renameSync(tmp, out); rm(path.join(d, 'bg.png')); s.pose = best.pose; s.bg = ''; save(); log('🎯 ' + (WHY[best.why] || 'العنصر المهم') + ' فوق السطور' + (best.pose.s > (pl.s || 1) * 1.01 ? ' (قرّبت ' + Math.round(best.pose.s / (pl.s || 1) * 100) + '%)' : '')); return 'done'; }
      return subject(eye);
    }).then(function (r) {
      if (r === 'done') return;
      rm(eye); var b = r.box && { x: r.box.x + (whole || cut ? pl.x : 0), y: r.box.y + (whole || cut ? pl.y : 0), w: r.box.w, h: r.box.h }, q = P.toZone(pl, b, r.why, count(), !!s.program);
      fs.renameSync(tmp, out); rm(path.join(d, 'bg.png')); s.pose = q || pl; s.bg = ''; save();
      log(q ? '🎯 ' + WHY[r.why] + ' بقى فوق السطور' : r.why === 'none' ? '⚠️ مش متأكد من العنصر المهم، لو محتاج حركه من "ظبط الكادر"' : '🎯 العنصر المهم فوق السطور أصلا');
    });
  }
  function keepMarks(file, cv) {
    if (!s) return cv || []; s.cov = s.cov || {};
    if (cv && cv.length) { s.cov[file] = cv.map(function (c) { return { cx: c.cx, cy: c.cy, w: c.w, h: c.h, label: c.label || '' }; }); save(); return cv; }
    var k = s.cov[file] || []; if (k.length) log('🧽 مفيش تغطية لوجو على التايم لاين دلوقتي، فبشيل نفس العلامة اللي اتشالت قبل كده من الملف ده'); return k;
  }
  function fromSrc(p) {
    return call('ajtCovers').then(function (r) { return r.covers || []; }, function () { return []; }).then(function (cv) {
      var mine = cv.filter(function (c) { return c.file === p.file; }), here = mine.filter(function (c) { return p.st >= c.from - 0.05 && p.st <= c.to + 0.05; });
      return probe(p.file).then(function (x) { if (!x.w) throw new Error('مقدرتش أقرا الفيديو'); return setFrame(p.file, ['-ss', p.st.toFixed(3)], A.place(x.w, x.h, { scale: 1, x: 0.5, y: 0.5 }), false, keepMarks(p.file, here.length ? here : mine)); });
    });
  }
  function fromSeq(at) {
    var d = workDir(), shot = path.join(d, 'shot-' + Date.now() + '.png'), a = { id: o.id, name: o.name, out: shot }; if (at !== undefined) a.at = at;
    return call('ajtFrame', a).then(function (r) {
      if (r.mode === 'file' && r.why && r.why.length) log('🖼️ الفريم من السورس (اللي فوقه مش داخل في الصورة: ' + r.why.join('، ') + ')');
      if (r.mode === 'file') return probe(r.file).then(function (p) { if (!p.w) throw new Error('مقدرتش أقرا الفيديو'); return setFrame(r.file, ['-ss', Math.max(0, r.at - o.frame / 2).toFixed(4)], A.place(p.w, p.h, r), false, keepMarks(r.file, r.covers)); });
      var f = has(shot) ? shot : shot + '.png'; log('🖼️ فوق اللقطة تغطية أو إيفكت أو لاير زيادة، فخدتها من السيكونس زي ما هي باينة' + (r.why && r.why.length ? ': ' + r.why.join('، ') : ''));
      return setFrame(f, [], { w: 1080, h: 1920, x: 0, y: 0, s: 1 }).then(function () { rm(f); }, function (e) { rm(f); throw e; });
    });
  }
  function suggest() {
    if (picks.length > 1) { pickN = (pickN + 1) % picks.length; return Promise.resolve(picks[pickN]); }
    var d = workDir(), out = [], files = [], ts = [];
    o.clips.forEach(function (c) { if (files.indexOf(c.file) < 0) files.push(c.file); });
    if (!files.length) return Promise.reject(new Error('مفيش فوتاج على V1 آخد منه فريم'));
    status('بختار فريم من الفوتاج...', 'run');
    return Promise.all(files.map(probe)).then(function (ps) {
      ts = srcSamples(files.map(function (f, i) { return { file: f, secs: ps[i].secs }; }), 15);
      if (!ts.length) ts = samples(o.clips, 9).map(function (t) { return { t: t }; });
      function one(i) {
        if (i >= ts.length) return Promise.resolve();
        var x = ts[i], c = x.file ? null : o.clips.filter(function (y) { return y.a <= x.t && y.b > x.t; })[0], f = path.join(d, 'pick-' + i + '.jpg'); if (!x.file && !c) return one(i + 3);
        var file = x.file || c.file, at = x.file ? x.st : c.at + (x.t - c.a) * c.k;
        return ff(['-ss', at.toFixed(3), '-i', file, '-frames:v', '1', '-vf', 'scale=-2:720', '-q:v', '4', f]).then(function () { return subject(f); }).then(function (r) { return lapAt(file, at).then(function (lp) { out.push({ t: x.t, file: x.file, st: x.st, why: r.why, size: has(f), lap: lp }); }); }, function () {}).then(function () { rm(f); return one(i + 3); });
      }
      return Promise.all([one(0), one(1), one(2)]);
    }).then(function () { if (!out.length) throw new Error('مقدرتش أقرا الفوتاج'); picks = rank(out); pickN = 0; return sharpen(picks[0]); });
  }
  function lapAt(file, at) {
    return new Promise(function (res) {
      cp.execFile(PL.ffmpeg(), ['-hide_banner', '-v', 'error', '-ss', Math.max(0, at).toFixed(3), '-i', file, '-frames:v', '1', '-vf', 'scale=256:256,format=gray', '-f', 'rawvideo', '-'], { encoding: 'buffer', maxBuffer: 1 << 20 }, function (e, b) { res(e || !b || b.length < 65536 ? 0 : lapOf(b, 256)); });
    });
  }
  function sharpen(p) {
    if (!p || !p.file || !(p.st >= 0)) return Promise.resolve(p);
    var T = [-0.6, -0.4, -0.2, 0, 0.2, 0.4, 0.6].map(function (d) { return Math.max(0, p.st + d); }), best = { t: p.st, l: -1 };
    return T.reduce(function (q, t) { return q.then(function () { return lapAt(p.file, t).then(function (l) { if (l > best.l * 1.03 || (t === p.st && l >= best.l)) best = { t: t, l: l }; }); }); }, Promise.resolve())
      .then(function () { if (best.t !== p.st && best.l > 0) { log('🔍 الثامب: أوضح فريم جنبه (' + best.t.toFixed(2) + 's)'); p.st = best.t; } return p; });
  }
  function xFetch(X, dir) {
    var https = req('https');
    function get(url, bin) { return new Promise(function (res, rej) { var r = https.get(url, { headers: { 'User-Agent': 'Mozilla/5.0' } }, function (o) { if (o.statusCode >= 300 && o.statusCode < 400 && o.headers.location) { o.resume(); return get(o.headers.location, bin).then(res, rej); } if (o.statusCode !== 200) { o.resume(); return rej(new Error('X رد ' + o.statusCode)); } var b = []; o.on('data', function (c) { b.push(c); }); o.on('end', function () { res(Buffer.concat(b)); }); }); r.on('error', rej); r.setTimeout(30000, function () { r.destroy(new Error('X مردش')); }); }); }
    return get('https://cdn.syndication.twimg.com/tweet-result?id=' + X.id + '&token=a').then(function (b) {
      var j; try { j = JSON.parse(b.toString('utf8')); } catch (e) { throw new Error('التويتة مش متاحة'); }
      var url = xPick(j, X.n); if (!url) throw new Error('التويتة مفيهاش صورة');
      return get(url.replace(/(\.(?:jpe?g|png|webp))(\?.*)?$/i, '$1?name=orig')).then(function (img) { if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true }); var f = path.join(dir, 'x-' + X.id + '-' + X.n + (/\.png/i.test(url) ? '.png' : '.jpg')); fs.writeFileSync(f, img); return f; });
    });
  }
  function photoReady() { return !!(s && s.photo && s.photoUsed !== s.photo && badPhoto !== s.photo); }
  function photo() {
    var D = root.AJDownloader, d = workDir(), u = s.photo, out = path.join(d, 'photo'); status('بنزّل صورة المحرر...', 'run');
    var L = D && D.driveLink && D.driveLink(u);
    var X = xPhoto(u); if (X) return xFetch(X, out).then(function (f) { return probe(f).then(function (x) { if (!x.w) throw new Error('مقدرتش أقرا الصورة'); return setFrame(f, [], A.place(x.w, x.h, { scale: 1, x: 0.5, y: 0.5 }), true); }); }).then(function () { s.photoUsed = u; save(); log('🖼️ خلفية الثامب: صورة التويتة من الدوك'); });
    return new Promise(function (res, rej) { if (!L) return rej(new Error('اللينك مش Google Drive، نزّل الصورة واختارها من "صورة من الجهاز"')); if (L.kind !== 'file') return rej(new Error('اللينك فولدر، نزّل الصورة واختارها من "صورة من الجهاز"')); setTimeout(function () { rej(new Error('التنزيل طوّل أكتر من دقيقتين')); }, 120000); D.gdrive({ url: u, index: 1, outDir: out }, log, function (e, files) { if (e && !(files && files.length)) return rej(e); var f = (files || []).filter(function (x) { return /\.(jpe?g|png|webp|tiff?)$/i.test(x); })[0]; return f ? res(f) : rej(new Error('اللينك مفيهوش صورة')); }); })
      .then(function (f) { return probe(f).then(function (x) { if (!x.w) throw new Error('مقدرتش أقرا الصورة'); return setFrame(f, [], A.place(x.w, x.h, { scale: 1, x: 0.5, y: 0.5 }), true); }); })
      .then(function () { s.photoUsed = u; save(); log('🖼️ خلفية الثامب: صورة المحرر من الدوك'); });
  }
  function background() {
    var frameOf = function () { return suggest().then(function (p) { return p.file ? fromSrc(p) : fromSeq(p.t); }); };
    if (!photoReady()) return frameOf();
    var u = s.photo; return photo().then(null, function (e) { badPhoto = u; noPhoto = true; log('⚠️ صورة المحرر منزلتش (' + e.message + ')، فخدت فريم من الفوتاج'); return frameOf(); });
  }
  function template() {
    var mine = path.join(DIR, 'Thumbnail 01.psd'), a = has(C.psd) && fs.statSync(C.psd); fs.mkdirSync(DIR, { recursive: true });
    if (a && (!has(mine) || fs.statSync(mine).size !== a.size || fs.statSync(mine).mtimeMs < a.mtimeMs)) { fs.copyFileSync(C.psd, mine, fs.constants.COPYFILE_FICLONE); fs.utimesSync(mine, a.atime, new Date(a.mtimeMs + 1000)); }
    if (!has(mine)) throw new Error('قالب ثامب الخام مش متحدد، اختاره من الإعدادات');
    return mine;
  }
  function photoshop(a) {
    a.done = path.join(DIR, 'thumb-' + Date.now() + '.txt'); a.psd = path.join(DIR, 'work-' + Date.now() + '.psd'); fs.copyFileSync(template(), a.psd, fs.constants.COPYFILE_FICLONE);
    var end = function () { rm(a.psd); rm(a.done); rm(a.done + '.part'); };
    return call('ajtThumb', a).then(function () { var t0 = Date.now(); return (function poll() { if (fs.existsSync(a.done)) return; if (Date.now() - t0 > 240000) throw new Error('الفوتوشوب مردش في 4 دقايق، شوف لو فاتح رسالة'); return wait(400).then(poll); })(); })
      .then(function () { return JSON.parse(fs.readFileSync(a.done, 'utf8').replace(/^﻿/, '')); }).then(function (r) { end(); return r; }, function (e) { end(); throw e; });
  }
  function make() {
    var L = lines(), d = workDir(), f = frame(), bg = path.join(d, 'bg.png'), pk = JSON.stringify([s.pose, has(f), has(f) ? fs.statSync(f).mtimeMs : 0]), v = (s.v || 0) + 1;
    if (!L.length) throw new Error('اكتب نص الثامب'); if (L.length > 3) throw new Error('الثامب سطرين أو تلاتة بالكتير'); if (!s.plats.length) throw new Error('اختار منصة واحدة على الأقل');
    if (!has(f)) throw new Error('اختار صورة الأول: "اقترح فريم" أو "من الفريم ده"');
    var keep = s.bg === pk && has(bg) > 0, g = keep ? null : A.gaps(s.pose), many = s.plats.length > 1, day = P.ymd(new Date());
    var out = s.plats.map(function (k) { var p = P.platform(k); return { key: k, label: p.label, color: p.color, logo: p.logo, ripple: p.ripple, banner: p.banner, palette: P.PALETTES[p.color], jpg: path.join(d, 'AJ Thumb — ' + day + (many ? ' - ' + p.label : '') + ' v' + v + '.jpg') }; });
    var a = { layout: path.join(PL.fromURL(root.__adobe_cep__.getSystemPath('extension')), 'js', 'aj-thumb-layout.js'), frame: keep ? bg : f, pose: keep ? { x: 0, y: 0, s: 1 } : s.pose, gaps: g, bgOut: keep ? '' : bg, title: L.length === 1 ? L[0] : '', lines: L.length > 1 ? L : null, glue: s.glue || null, kash: s.kash, plats: out, program: s.program, max: MAX };
    status(g ? 'الفوتوشوب بيكمل الصورة وبيعمل الثامب...' : 'الفوتوشوب بيعمل الثامب...', 'run');
    return photoshop(a).then(function (r) {
      if (r.ok || String(r.error).indexOf('NOFILL') !== 0) { if (r.ok && g) log('🖼️ الناقص من الصورة اتكمل بالـ Generative Fill'); return r; }
      log('⚠️ الـ Generative Fill مشتغلش (' + r.error.slice(7) + ')، بكمل بـ LaMa');
      var pad = { t: 0, r: 0, b: 0, l: 0 }, z = s.pose.s, lama = path.join(d, 'frame-lama.png'); Object.keys(g).forEach(function (x) { if (g[x]) pad[x] = Math.ceil(g[x] / z) + 4; });
      return new Promise(function (res, rej) { root.AJHeadFit.extend(f, lama, pad, log, function (e, how) { if (e) rej(e); else res(how); }); }).then(function (how) { log('🖼️ الناقص اتكمل بـ ' + how + '، راجعه'); a.frame = lama; a.gaps = null; a.pose = { s: z, x: s.pose.x - pad.l * z, y: s.pose.y - pad.t * z }; return photoshop(a); });
    }).then(function (r) {
      if (!r.ok) { if (r.code) throw new Error(r.error); throw new Error('الفوتوشوب: ' + r.error); }
      s.v = v; s.bg = pk; s.jpgs = {}; out.forEach(function (x) { s.jpgs[x.key] = x.jpg; }); s.text = r.plain.join('\n'); $('thText').value = s.text; s.made = key(); save();
      r.files.forEach(function (x) { if (x.q < 12) log('↪️ جودة الصورة نزلت لـ ' + x.q + ' عشان متعديش 5 ميجا'); });
      if (r.loose) log('⚠️ السطور متقسمة بطريقة الكشيدة متعرفش توازنها، سبتها زي ما كتبتها');
      log('✅ الثامب: ' + r.lines.join(' / ')); ui();
      return put(primary(s.plats)).then(function () { return clean(); }).then(function () { if (noPhoto) { noPhoto = false; return status('الثامب جاهز بفريم من الفوتاج، صورة المحرر منزلتش', 'warn'); } status('الثامب جاهز وفي أول فريم', 'ok'); });
    });
  }
  function identK(k) {
    if (k !== 'aj_logo' && k !== 'aj_now') return Promise.resolve();
    var id = k === 'aj_logo' ? 'main' : 'now';
    return (window.AJIdent ? window.AJIdent.set(id, true) : Promise.resolve()).then(function () { return s && s.jpgs && has(s.jpgs[k]) ? put(k) : null; });
  }
  function put(k) { return call('ajtPut', { id: o.id, name: o.name, project: o.project, file: s.jpgs[k] }).then(function (r) { if (r.log) log('➕ ' + r.log); if (!r.quiet) log('🎞️ ' + (r.swapped ? 'بدلت الثامب في مكانه' : 'الثامب أول فريم') + ' على V' + r.track); return r; }); }
  function clean() {
    var sh = path.join(s.dir, 'first-' + Date.now() + '.png');
    return call('ajtShot', { id: o.id, name: o.name, out: sh }).then(function () { var f = has(sh) ? sh : sh + '.png'; return Promise.all([gray(f), gray(s.jpgs[primary(s.plats)])]).then(function (x) { rm(f); return covered(x[0], x[1]); }, function () { rm(f); return -1; }); })
      .then(function (n) { if (n < 0) log('⚠️ مقدرتش أتأكد من أول فريم، بص عليه'); if (n > 2) throw new Error('في كابشن أو لاير ظاهر فوق الثامب في أول فريم. لو كابشن: قص فريم واحد من بدايته (بريمير مبيسمحش للبانل يقصه) ودوس تاني'); });
  }
  function encode(k, tmp, ep) {
    return identK(k).then(function () { return call('ajtExport', { id: o.id, name: o.name, project: o.project, out: tmp, preset: ep }); }).then(function (x) {
      var t0 = Date.now(), last = -1, lim = Math.max(15, x.secs / 60 * 12) * 60000;
      return (function poll() {
        if (stop && stop.on) throw new Error('التصدير اتلغى. لو Media Encoder لسه شغال وقفه من عنده');
        if (Date.now() - t0 > lim) throw new Error('التصدير طوّل، شوف Media Encoder');
        return wait(1500).then(function () { var n = has(tmp); if (!n || n !== last) { last = n; return poll(); } return probe(tmp).then(function (p) { return p.secs && Math.abs(p.secs - x.secs) < 0.5 ? p : poll(); }); });
      })();
    }).then(function (p) {
      if (p.w !== 1080 || p.h !== 1920) throw new Error('مقاس الفيديو طلع ' + p.w + '×' + p.h);
      return Promise.all([gray(tmp, true), gray(s.jpgs[k])]).then(function (x) { var n = covered(x[0], x[1]); if (n < 0 || n > 40) throw new Error('أول فريم في الفيديو مش مطابق للثامب (' + P.platform(k).label + ')، مرفعتش حاجة لفولدر التصدير'); });
    });
  }
  function copy(from, to) { var t = to + '.part'; try { fs.copyFileSync(from, t); if (has(t) !== has(from)) throw new Error('النسخة في فولدر التصدير مش كاملة'); if (fs.existsSync(to)) throw new Error('ظهر ملف بنفس الاسم في فولدر التصدير: ' + path.basename(to)); fs.renameSync(t, to); } catch (e) { rm(t); throw e; } }
  function deliver(p, vids) {
    var old = path.join(s.dir, 'old-' + Date.now()), moved = [], made0 = [], isNew = !fs.existsSync(p.dir); fs.mkdirSync(p.dir, { recursive: true });
    try {
      if (p.old.length) { fs.mkdirSync(old, { recursive: true }); p.old.forEach(function (n) { var src = path.join(p.dir, n), b = path.join(old, n); fs.copyFileSync(src, b); if (has(b) !== has(src)) throw new Error('مقدرتش أحفظ نسخة من القديم'); moved.push([b, src]); }); moved.forEach(function (m) { fs.unlinkSync(m[1]); }); }
      p.files.forEach(function (x) { [[s.jpgs[x.key], x.jpg], [vids[x.key], x.mp4]].forEach(function (c) { var to = path.join(p.dir, c[1]); copy(c[0], to); made0.push(to); }); });
    } catch (e) { made0.forEach(rm); moved.forEach(function (m) { try { if (!has(m[1])) fs.copyFileSync(m[0], m[1]); } catch (e2) {} }); if (isNew) try { fs.rmdirSync(p.dir); } catch (e3) {} throw e; }
    if (moved.length) log('📦 النسخة القديمة محفوظة في: ' + old);
  }
  function exportAll() {
    var id = o.id;
    function fit(r) {
      var g = range(r); if (!g.over) return r;
      if (r.marked) return call('ajtOutToFoot', { id: r.id }).then(function (x) { if (x && x.foot) log('✂️ الـ Out كان بعد آخر الفوتاج، اتحط على ' + x.foot.toFixed(2) + 'ث'); return sync(); });
      return call('ajtTrimTail', { id: r.id }).then(function (x) { (x.log || []).forEach(function (l) { log(l); }); return sync(); });
    }
    return sync().then(fit).then(function (r) {
      if (r.id !== id) throw new Error('السيكونس المفتوحة اتغيرت، راجع ودوس تاني');
      var g = range(r); if (g.err) throw new Error(g.err); if (g.warn) log('⚠️ ' + g.warn);
      if (/^\s*(فيديو خام)?\s*(\(\d+\))?\s*$/.test(title())) throw new Error('مفيش عنوان مثبت، وده اسم الفيديو');
      var day = new Date(), ttl = title(), p = dest(day, ttl), sig = p.dir + '|' + p.old.join('|');
      if (p.old.length && !(armed && armedFor === sig && Date.now() - armed > 900 && Date.now() - armed < 120000)) { armed = Date.now(); armedFor = sig; $('thArm').textContent = 'هيتبدل: ' + p.old.join(' · ') + '. دوس تاني للتأكيد (القديم بيتحفظ جنب البروجكت)'; status('في ملفات بنفس الاسم، دوس تاني للتأكيد', 'warn'); return; }
      armed = 0; var main = primary(s.plats), order = s.plats.filter(function (k) { return k !== main; }).concat(main), vids = {}, ep = path.join(DIR, 'export-' + Date.now() + '.epr'), tmps = [];
      fs.writeFileSync(ep, epr(fs.readFileSync(path.join(PL.fromURL(root.__adobe_cep__.getSystemPath('extension')), 'assets/aj/export.epr'), 'utf8'), req('crypto').randomUUID ? req('crypto').randomUUID() : 'a' + Date.now().toString(16).slice(-7) + '-1111-4111-8111-' + String(Date.now()).slice(-12)));
      var back = function () { rm(ep); tmps.forEach(rm); };
      return put(main).then(clean).then(function () {
        stop = { on: false }; btn(); var i = 0;
        return (function next() {
          if (stop && stop.on) throw new Error('التصدير اتلغى، مفيش حاجة اتنقلت لفولدر التصدير'); if (i >= order.length) return; var k = order[i++], t = path.join(s.dir, 'export-' + Date.now() + '-' + k + '.mp4'); tmps.push(t); vids[k] = t;
          status('Media Encoder بيصدر' + (order.length > 1 ? ' ' + i + ' من ' + order.length + ' (' + P.platform(k).label + ')' : '') + '...', 'run'); return encode(k, t, ep).then(next);
        })();
      }).then(function (v) { return window.AJIdent ? identK(s.plats.indexOf('aj_now') >= 0 ? 'aj_now' : 'aj_logo').then(function () { return v; }) : v; }, function (e) { return identK(s.plats.indexOf('aj_now') >= 0 ? 'aj_now' : 'aj_logo').then(function () { throw e; }); })
      .then(null, function (e) { return (order.length > 1 ? put(main).then(null, function (x) { log('⚠️ مرجعتش ثامب ' + P.platform(main).label + ' في التايم لاين: ' + x.message); }) : Promise.resolve()).then(function () { throw e; }); })
        .then(function () {
          stop = null; btn(); status('بنقل لفولدر التصدير...', 'run');
          var now = dest(day, ttl);
          if (now.dir !== p.dir || now.old.some(function (n) { return p.old.indexOf(n) < 0; })) throw new Error('فولدر التصدير اتغير والتصدير شغال، راجعه ودوس تصدير تاني');
          deliver(now, vids);
          if (s.out && s.out !== p.dir && fs.existsSync(s.out)) log('⚠️ في تصدير قديم للمادة دي في فولدر تاني: ' + s.out);
          s.x = { k: key(), at: Date.now() }; s.out = p.dir; s.files = []; p.files.forEach(function (x) { s.files.push(x.jpg, x.mp4); }); save(); p.files.forEach(function (x) { log('✅ ' + x.mp4 + ' (' + (has(path.join(p.dir, x.mp4)) / 1e6).toFixed(1) + ' ميجا) + ' + x.jpg); }); log('📁 ' + p.dir); status('اتصدر لفولدر التصدير', 'ok'); if (root.AJRaw.did && !late) root.AJRaw.did(5);
        }).then(function () { curSig = null; return seqSig().then(function (h) { if (s && s.x && h) { s.x.sig = h; save(); } ui(); }); }).then(back, function (e) { back(); throw e; });
    });
  }
  var K = 0.1875, st = $('thAdjS'), zoom = $('thAdjZ');
  function drawAdj() {
    if ($('thAdjBox').classList.contains('hidden') || !s || !s.pose || !has(frame())) return;
    var im = st.querySelector('img'), p = s.pose, u = url(frame()), n = count(), top = 1380 - n * 126 - (n - 1) * 14; if (im.getAttribute('src') !== u) im.setAttribute('src', u);
    im.style.width = p.w * p.s * K + 'px'; im.style.height = p.h * p.s * K + 'px'; im.style.left = p.x * K + 'px'; im.style.top = p.y * K + 'px';
    var b = st.querySelector('.b'); b.style.top = top * K + 'px'; b.style.height = (1380 - top) * K + 'px'; var z = st.querySelector('.z'); z.style.height = (top - 416) * K + 'px';
    zoom.value = Math.round(p.s * 100); $('thAdjN').textContent = A.gaps(p) ? 'المخطط هيتكمل بالـ Generative Fill' : 'الصورة مالية الكادر';
  }
  function moved(x, y, z) { var p = s.pose; s.pose = { w: p.w, h: p.h, s: z, x: Math.round(Math.max(200 - p.w * z, Math.min(880, x))), y: Math.round(Math.max(200 - p.h * z, Math.min(1720, y))) }; drawAdj(); }
  st.onmousedown = function (e) {
    if (busy || !s || !s.pose) return; e.preventDefault(); var p = s.pose, X = e.clientX, Y = e.clientY;
    function mv(v) { if (s) moved(p.x + (v.clientX - X) / K, p.y + (v.clientY - Y) / K, p.s); }
    function up() { document.removeEventListener('mousemove', mv); document.removeEventListener('mouseup', up); save(); ui(); }
    document.addEventListener('mousemove', mv); document.addEventListener('mouseup', up);
  };
  zoom.oninput = function () { if (busy || !s || !s.pose) return; var p = s.pose, z = zoom.value / 100, k = z / p.s; moved(540 - (540 - p.x) * k, 700 - (700 - p.y) * k, z); };
  zoom.onchange = function () { if (s) { save(); ui(); } };
  $('thPlats').innerHTML = P.PLATFORMS.map(function (p, i) { return (i === 1 ? '<details><summary>منصات تانية</summary><div class="thMore">' : '') + '<label class="thP"><input type="checkbox" value="' + p.key + '"><i style="background:' + p.color + '"></i>' + p.label + '</label>'; }).join('') + '</div></details>';
  $('thProg').innerHTML = P.PROGRAMS.map(function (p) { return '<option value="' + p.key + '">' + p.label + '</option>'; }).join('');
  function edit(fn) { return function (e) { if (!s) return; fn(e); armed = 0; save(); ui(); }; }
  $('thPlats').addEventListener('change', edit(function () { s.plats = Array.prototype.map.call(document.querySelectorAll('#thPlats input:checked'), function (x) { return x.value; }); identK(s.plats.indexOf('aj_now') >= 0 ? 'aj_now' : 'aj_logo');  }));
  $('thText').addEventListener('input', edit(function () { s.text = $('thText').value; }));
  $('thKash').addEventListener('change', edit(function () { s.kash = $('thKash').checked; })); $('thProg').addEventListener('change', edit(function () { s.program = $('thProg').value; }));
  $('thUse').onclick = function () { call('ajtInfo').then(function (r) { manual = r.id; return sync(); }).catch(function (e) { status(e.message, 'err'); }); };
  $('thSuggest').onclick = guard(function () { return sync().then(background).then(make); });
  $('thFrame').onclick = guard(function () { return sync().then(function () { return fromSeq(); }).then(make); });
  $('thFile').onclick = guard(function () {
    var r = root.cep.fs.showOpenDialogEx(false, false, 'اختار صورة', null, ['jpg', 'jpeg', 'png', 'webp', 'tif']), p = r && r.data && r.data[0]; if (!p) return; p = PL.native(PL.fromURL(p));
    return sync().then(function () { return probe(p); }).then(function (x) { if (!x.w) throw new Error('مقدرتش أقرا الصورة'); return setFrame(p, [], A.place(x.w, x.h, { scale: 1, x: 0.5, y: 0.5 }), true); }).then(make);
  });
  $('thAdj').onclick = function () { $('thAdjBox').classList.toggle('hidden'); drawAdj(); };
  $('thOpen').onclick = function () { if (s && s.out) root.AJDownloader.openFolder(s.out); };
  $('thNew').onclick = function () { $('btnNewVideo').click(); };
  $('btnToThumb').onclick = function () { root.AJRaw.go(5); };
  [['thPsd', 'psd'], ['thRoot', 'root']].forEach(function (x) { $(x[0]).value = C[x[1]]; $(x[0]).onchange = function () { if (this.value.trim()) C[x[1]] = this.value.trim(); this.value = C[x[1]]; save(); ui(); }; });
  $('thApp').addEventListener('mouseenter', function () { if (!busy) sync().catch(function () {}); });
  var mainGo = guard(function () {
    return sync().then(function () { if (!has(frame())) return background().then(make); if (fresh()) return status('الثامب جاهز. للتصدير دوس «صدّر» الأحمر', 'ok'); return make(); });
  });
  var exportGo = guard(function () { return exportAll(); });
  $('thExport').onclick = function () {
    if (stop) { stop.on = true; return; }
    if (armed) { xArm = 0; return exportGo(); }
    if (!(xArm && Date.now() - xArm < 4000)) { xArm = Date.now(); xbtn(); setTimeout(function () { if (xArm && Date.now() - xArm >= 4000) { xArm = 0; xbtn(); } }, 4100); return; }
    xArm = 0; return exportGo();
  };
  api.make = function () { return mainGo(); };
  api.xbtn = xbtn;
  api.next = function () { if (stop) { stop.on = true; return; } if (!busy && exported()) return $('btnNewVideo').click(); return mainGo(); };
  api.show = function () { ui(); if (!busy) sync().then(seqSig).catch(function () {}); };
  setInterval(function () { if (!busy && s && s.x && root.AJRaw && root.AJRaw.step && root.AJRaw.step() === 5 && !document.hidden) seqSig(); }, 5000);
  api.exported = exported;
  api.reset = function () { if (busy) { late = true; return; } o = null; s = null; manual = ''; why = 'empty'; armed = 0; picks = []; $('thText').value = ''; ui(); };
  api.busy = function () { return busy; };
  api.doc = function (d) { try { C.docs = remember(C.docs, d); save(); } catch (e) {} };
  ui();
})(typeof window !== 'undefined' ? window : globalThis);
