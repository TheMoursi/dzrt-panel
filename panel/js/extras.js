/* DZRT - AJA 1.0.6 */
(function (root) {
  'use strict';
  var P = root.AJParser || (typeof require !== 'undefined' ? require('./parser.js') : null);
  var norm = P ? P.norm : function (s) { return String(s || ''); };
  var TYPES = [
    { key: 'text-dark', label: 'أخبار / أمن / اقتحام / حرب' },
    { key: 'grief', label: 'حزن / شهداء / ضحايا' },
    { key: 'tension', label: 'توتر هادي من غير إيقاع' },
    { key: 'text-light', label: 'خفيف / اجتماعي / منوعات' },
    { key: 'hopeful', label: 'خبر حلو / إنجاز / إنقاذ' },
    { key: 'celebration', label: 'احتفال / رياضة / عيد وطني' },
    { key: 'wonder', label: 'طبيعة / طقس / مشاهد' },
    { key: 'explainer', label: 'اقتصاد / أسعار' }
  ];
  var RULES = [
    ['grief', /(استشهاد|شهيد|شهداء|جنازه|تشييع|نعي|قتلي|ضحايا|مقتل|وفاه|حداد|جثامين|جثمان|ماساه|فاجعه)/],
    ['celebration', /(احتفال|يحتفل|احتفالات|عيد وطني|اليوم الوطني|فوز|يفوز|تتويج|بطوله|كاس|منتخب|مهرجان|استعراض|عرض عسكري)/],
    ['wonder', /(ثلوج|الثلج|امطار|عاصفه|طقس|منخفض|غروب|شلال|طبيعه|حيوان|طيور|بحر|سماء|كسوف|خسوف|شفق|نيزك)/],
    ['hopeful', /(انقاذ|انتشال حيا|نجاه|ينجو|عوده|يعود|افتتاح|انجاز|تكريم|فرحه|لم شمل|تبرع)/],
    ['explainer', /(اسعار|الاسعار|اقتصاد|البورصه|الدولار|العمله|التضخم|الميزانيه|رواتب|ضرائب)/],
    ['text-light', /(طريف|غريب|فيديو متداول لطفل|يغني|اغنيه|يرقص|مطعم|طبخ|سياحه|سائح|موضه|لاعب يمازح|يمازح)/]
  ];
  function storyType(d) {
    var t = norm([d.temp, d.fixed, d.thumb, d.caption].filter(Boolean).join(' '));
    for (var i = 0; i < RULES.length; i++) if (RULES[i][1].test(t)) return RULES[i][0];
    return 'text-dark';
  }
  var NO_MUSIC = /(بدون|من غير|بلاش|لا|دون|شيل|الغاء|الغ|مش عايزين)\s*(ال)?(موسيقي|مزيكا|ميوزك)/;
  var ASK_MUSIC = /(موسيقي|مزيكا|ميوزك)/;
  var MUTE = /((بدون|من غير|بلاش|اكتم|كتم|شيل|الغاء|الغ|نلغي|اخفاء)\s*((اظهار|ظهور|طلوع|سماع)\s*)?(ال)?صوت)|(الصوت\s*(الاصلي)?\s*(مكتوم|مقفول))/;
  var POLITICAL = /(رييس|وزير|نايب|سفير|متحدث باسم|المتحدث|زعيم|امين عام|الامين العام|ملك|امير|ولي العهد|مستشار|عضو الكنيست|عضو الكونغرس|برلماني|نايب في|حاكم|محافظ|قايد|رييسه|وزيره)/;
  function notesOf(d) { return norm(d.notes || ''); }
  function wantsMute(d) { return MUTE.test(notesOf(d)); }
  var WARN = /((مشاهد|محتوي|صور|لقطات)\s*(حساس|صادم|قاسي|مولم|مؤلم))|تحذير|(تغطيه|تغطي)\s*(ال)?مشاهد/, WARN_LEAD = 0.73;
  function wantsWarning(d) { return WARN.test(notesOf(d)); }
  function warnPlan(dur) { var d = +dur > 0 ? +dur : 4; return { warn: [0, d], title1: Math.max(0, Math.round((d - WARN_LEAD) * 100) / 100) }; }
  var SOUND = /(?:خلي|سيب|ابقاء|الابقاء علي|الحفاظ علي|مع|خلو)\s+(?:ال)?صوت(?:\s+(?:ال)?(?:طالع|عالي|واضح|طبيعي|اصلي|شغال|زي ما هو|الاصلي))?|(?:ال)?صوت\s+(?:ال)?(?:طالع|عالي|واضح)/;
  function wantsSound(d) { var n = notesOf(d); return !wantsMute(d) && SOUND.test(n); }
  var VOICE_SRC = /(?:ال)?صوت\s+(?:من\s+)?(?:ال)?مصدر|(?:ال)?صوت\s+(?:ال)?اصلي\s+(?:من\s+)?(?:ال)?مصدر/, VOICE_AT = 2.2;
  function wantsVoiceSrc(d) { return !wantsMute(d) && VOICE_SRC.test(notesOf(d)); }
  function musicDecision(d, mode, setting) {
    var n = notesOf(d), spk = (d.speakers && d.speakers.length ? d.speakers : d.name ? [{ name: d.name, title: d.nameTitle }] : []);
    if (setting === 'off') return { on: false, why: 'المزيكا مقفولة من الإعدادات' };
    if (NO_MUSIC.test(n)) return { on: false, why: 'البريف طالب من غير مزيكا' };
    if (mode === 'quote' && spk.some(function (s) { return POLITICAL.test(norm(s.title + ' ' + s.name)); })) return { on: false, why: 'تصريحات مسؤول سياسي: من غير مزيكا' };
    if (setting === 'asked' && !ASK_MUSIC.test(n) && !wantsMute(d)) return { on: false, why: 'البريف مطلبش مزيكا' };
    return { on: true, why: ASK_MUSIC.test(n) ? 'البريف طالب مزيكا' : 'مزيكا على كل فيديو' };
  }
  var DAY = 24 * 3600 * 1000;
  function pickTrack(catalog, type, used, now, need) {
    now = now || Date.now();
    var recent = {}, last = {};
    (used || []).forEach(function (u) { var k = base(u.path || u.file || u.music || ''); if (!k) return; var t = +u.t || 0; if (t < 1e12) t *= 1000; if (now - t < DAY) recent[k] = 1; last[k] = Math.max(last[k] || 0, t); });
    var all = (catalog && catalog.tracks || []).filter(function (x) { return x.fit && x.fit[type] !== undefined && (x.dur || 0) >= 20; });
    var aff = FOLDERS[type] || [], sc = function (x) { var f = String(x.folder || '').toUpperCase(); return x.fit[type] + (aff.indexOf(f) > -1 ? 0.15 : 0) - (/SAD/.test(f) && type !== 'grief' ? 0.5 : 0); };
    var ok = all.filter(function (x) { return !recent[base(x.path)]; });
    if (!ok.length) ok = all;
    ok.sort(function (a, b) {
      var s = sc(b) - sc(a); if (Math.abs(s) > 1e-9) return s;
      var ln = (need && a.dur < need ? 1 : 0) - (need && b.dur < need ? 1 : 0); if (ln) return ln;
      return (last[base(a.path)] || 0) - (last[base(b.path)] || 0);
    });
    return ok.length ? { track: ok[0], alts: ok.slice(1, 3), fit: ok[0].fit[type] } : null;
  }
  var FOLDERS = { 'grief': ['SAD', 'NEW SAD'], 'text-dark': ['SUSPENSE', 'URGENCY', 'ACTION', 'DRAMA'], 'tension': ['SUSPENSE', 'DRAMA'], 'text-light': ['MUSIC'], 'hopeful': ['MUSIC'], 'celebration': ['MUSIC', 'ACTION'], 'wonder': ['MUSIC', 'DRAMA'], 'explainer': ['SUSPENSE', 'MUSIC'] };
  function base(p) { return String(p || '').split(/[\\\/]/).pop().toLowerCase(); }
  function musicDb(lufs, muted, sound) {
    if (muted || lufs === null || lufs === undefined || isNaN(lufs) || lufs < -40) return 0;
    var db = lufs <= -28 ? -7 : lufs >= -16 ? -12 : Math.round((-7 - (lufs + 28) / 12 * 5) * 10) / 10;
    return sound ? Math.round((db - 6) * 10) / 10 : db;
  }
  function levelValue(db) { return Math.pow(10, (db - 15) / 20); }
  var POS = ['top_right', 'right'];
  var TYPES_REF = {
    now: { label: 'شاهد البث الحي - الآن', box: 'AJ_Now_Box شاهد البث الحي.mogrt', vert: 'AJ_Now_Vertical شاهد البث الحي.mogrt' },
    main: { label: 'شاهد البث الحي - الرئيسية', box: 'AJ_Box شاهد البث الحي.mogrt', vert: 'AJ_Vertical شاهد البث الحي.mogrt' },
    net: { label: 'للمزيد عبر الجزيرة نت', box: 'AJ_NET_Box للمزيد.mogrt', vert: 'AJ_NET_Vertical للمزيد .mogrt' }
  };
  var USE = ['now'];
  function placeItem(p, ident) { return ident === 'main' ? PLACE[p].item.replace(/^RED_/, 'BLUE_') : PLACE[p].item; }
  var PLACE = { top_right: { k: 'box', item: 'RED_Box_Top Right', name: 'فوق يمين (Box)' }, right: { k: 'vert', item: 'RED_Vertical Right', name: 'يمين (Vertical)' }, left: { k: 'vert', item: 'RED_Vertical Left', name: 'شمال (Vertical)' } };
  var REF = { top_right: { mogrt: TYPES_REF.now.box, item: PLACE.top_right.item, name: PLACE.top_right.name }, right: { mogrt: TYPES_REF.now.vert, item: PLACE.right.item, name: PLACE.right.name } };
  function referralWithName(mode, sp) { return mode === 'raw' && sp && sp.name ? 'top_right' : ''; }
  function pickReferral(rows, mode, force, opt) {
    opt = opt || {};
    rows = (rows || []).map(function (r) { return { type: r.type || r.ref || 'now', pos: r.pos, t: +r.t || 0 }; }).sort(function (a, b) { return a.t - b.t; });
    var prev = rows.length ? rows[rows.length - 1] : null;
    var last = function (f) { var m = 0; rows.forEach(function (r) { if (f(r)) m = Math.max(m, r.t); }); return m; };
    var places = POS.concat(opt.noSource ? ['left'] : []);
    if (force && PLACE[force]) places = [force];
    var cands = [];
    (opt.ident === 'main' ? ['main'] : USE).forEach(function (ty) { places.forEach(function (p) {
      var m = TYPES_REF[ty][PLACE[p].k], it = placeItem(p, opt.ident);
      if (opt.has && !opt.has(m, it)) return;
      cands.push({ type: ty, pos: p, mogrt: m, item: it });
    }); });
    if (!cands.length) { var fp = places[0] === 'left' ? 'right' : places[0]; cands = opt.ident === 'main' ? [{ type: 'main', pos: fp, mogrt: TYPES_REF.main[PLACE[fp].k], item: placeItem(fp, 'main') }] : [{ type: 'now', pos: fp, mogrt: REF[fp].mogrt, item: PLACE[fp].item }]; }
    var order = opt.ident === 'main' ? ['main'] : USE;
    cands.sort(function (a, b) {
      var sa = (prev && a.type === prev.type ? 2 : 0) + (prev && a.pos === prev.pos ? 1 : 0), sb = (prev && b.type === prev.type ? 2 : 0) + (prev && b.pos === prev.pos ? 1 : 0);
      if (sa !== sb) return sa - sb;
      var ta = last(function (r) { return r.type === a.type; }), tb = last(function (r) { return r.type === b.type; });
      if (ta !== tb) return ta - tb;
      var pa = last(function (r) { return r.pos === a.pos; }), pb = last(function (r) { return r.pos === b.pos; });
      if (pa !== pb) return pa - pb;
      return order.indexOf(a.type) - order.indexOf(b.type) || places.indexOf(a.pos) - places.indexOf(b.pos);
    });
    var c = cands[0];
    return { type: c.type, pos: c.pos, mogrt: c.mogrt, item: c.item, name: TYPES_REF[c.type].label + ' · ' + PLACE[c.pos].name, start: mode === 'quote' ? 5 : 3, prev: prev ? prev.pos : '', prevType: prev ? prev.type : '' };
  }
  var ZOOM = 1.2, EMPTY = 0.35;
  function vband(frames, w, h) {
    if (!frames || !frames.length || !w || !h) return null;
    var row = [], y, x, k, e;
    for (y = 0; y < h; y++) {
      e = 0;
      for (k = 0; k < frames.length; k++) { var f = frames[k], o = y * w; for (x = 1; x < w; x++) e += Math.abs(f[o + x] - f[o + x - 1]); if (k) for (x = 0; x < w; x++) e += 2 * Math.abs(f[o + x] - frames[k - 1][o + x]); }
      row.push(e / frames.length / w);
    }
    var q = Math.max(1, Math.round(h / 4)), sum = function (a, b) { var t = 0; for (var i = a; i < b; i++) t += row[i]; return t / (b - a); };
    var top = sum(0, q), bot = sum(h - q, h), mid = sum(q, h - q), r = { top: top, bottom: bot, mid: mid, anchor: '', zoom: 1 };
    if (top < EMPTY * bot && bot > 12) r.anchor = 'bottom'; else if (bot < EMPTY * top && top > 12) r.anchor = 'top';
    if (!r.anchor) { var hz = skyline(frames, w, h); if (hz) { r.anchor = 'bottom'; r.why = 'title'; r.horizon = hz.y; } }
    if (!r.anchor) { var ac = actionLow(frames, w, h); if (ac) { r.anchor = 'bottom'; r.why = 'action'; r.act = ac; } }
    if (r.anchor) r.zoom = ZOOM;
    return r;
  }
  var TITLE = [0.42, 0.75];
  function skyline(frames, w, h) {
    var m = [], y, x, k;
    for (y = 0; y < h; y++) { var t = 0; for (x = 0; x < w; x++) for (k = 0; k < frames.length; k++) t += frames[k][y * w + x]; m.push(t / w / frames.length); }
    var g = Math.max(2, Math.round(h / 16)), best = 0, at = -1;
    for (y = g; y < h - g; y++) { var d = m[y - g] - m[y + g]; if (d > best && m[y - g] > 140) { best = d; at = y; } }
    if (at < 0 || best < 35) return null;
    var hy = at / h; return hy >= TITLE[0] && hy <= TITLE[1] ? { y: hy, drop: best } : null;
  }
  var ACT = 1.55;
  function actionLow(frames, w, h) {
    if (!frames || frames.length < 2) return null;
    var row = [], y, x, k;
    for (y = 0; y < h; y++) { var e = 0; for (k = 1; k < frames.length; k++) for (x = 0; x < w; x++) e += Math.abs(frames[k][y * w + x] - frames[k - 1][y * w + x]); row.push(e / (frames.length - 1) / w); }
    var avg = function (a, b) { var t = 0, n = 0; for (var i = Math.round(a * h); i < Math.round(b * h); i++) { t += row[i]; n++; } return t / Math.max(1, n); };
    var top = avg(0, 0.33), band = avg(0.5, 0.83);
    return band >= 20 && band >= ACT * Math.max(top, 1) ? Math.round(band / Math.max(top, 1) * 100) / 100 : null;
  }
  function topOk(j, kind) {
    if (!(j && j.box && j.h > 0)) return false; var y = j.box.y / j.h;
    if (kind === 'action') return j.why === 'face' ? y >= 0.4 : j.why === 'salient' || j.why === 'none' || y >= 0.2;
    return y >= 0.4;
  }
  function menuIndex(items, want) {
    var w = String(want).replace(/[_\s]+/g, ' ').trim().toLowerCase();
    for (var i = 0; i < items.length; i++) if (String(items[i]).replace(/[_\s]+/g, ' ').trim().toLowerCase() === w) return i;
    return -1;
  }
  function mergeCovers(list) {
    var L = (list || []).slice().sort(function (a, b) { return String(a.file).localeCompare(String(b.file)) || (a.from || 0) - (b.from || 0); }), out = [], g = null;
    function span(c) { return [c.from === undefined ? 0 : c.from, c.to === undefined ? 1e9 : c.to]; }
    function boxAt(c, t) {
      var ks = c.keys && c.keys.length ? c.keys : [[span(c)[0], c.cx, c.cy, c.w, c.h]], k = ks[0];
      for (var i = 0; i < ks.length; i++) if (ks[i][0] <= t + 1e-6) k = ks[i];
      return k;
    }
    function flush() {
      if (!g) return;
      if (g.length === 1) { out.push(g[0]); g = null; return; }
      var from = Math.min.apply(null, g.map(function (c) { return span(c)[0]; })), to = Math.max.apply(null, g.map(function (c) { return span(c)[1]; })), T = [];
      g.forEach(function (c) { T.push(span(c)[0]); (c.keys || []).forEach(function (k) { T.push(k[0]); }); });
      T = T.filter(function (t, i) { return T.indexOf(t) === i; }).sort(function (a, b) { return a - b; });
      var keys = T.map(function (t) {
        var x0 = 1, y0 = 1, x1 = 0, y1 = 0, any = false;
        g.forEach(function (c) { var s = span(c); if (t < s[0] - 1e-6 || t > s[1] + 1e-6) return; var k = boxAt(c, t); any = true; x0 = Math.min(x0, k[1] - k[3] / 2); x1 = Math.max(x1, k[1] + k[3] / 2); y0 = Math.min(y0, k[2] - k[4] / 2); y1 = Math.max(y1, k[2] + k[4] / 2); });
        return any ? [t, (x0 + x1) / 2, (y0 + y1) / 2, x1 - x0, y1 - y0] : null;
      }).filter(Boolean);
      var m = { file: g[0].file, from: from, to: to, cx: keys[0][1], cy: keys[0][2], w: keys[0][3], h: keys[0][4], feather: Math.max.apply(null, g.map(function (c) { return c.feather || 0; })), round: 100,
        label: g.map(function (c) { return c.label || 'لوجو'; }).filter(function (x, i, a) { return a.indexOf(x) === i; }).join(' + '), merged: g.length };
      if (keys.length > 1) m.keys = keys;
      out.push(m); g = null;
    }
    L.forEach(function (c) {
      if (g && g[0].file === c.file && span(c)[0] < Math.max.apply(null, g.map(function (x) { return span(x)[1]; })) - 0.05) g.push(c);
      else { flush(); g = [c]; }
    });
    flush();
    return out;
  }
  var api = { referralWithName: referralWithName, mergeCovers: mergeCovers, TYPES: TYPES, storyType: storyType, musicDecision: musicDecision, wantsMute: wantsMute, wantsSound: wantsSound, wantsVoiceSrc: wantsVoiceSrc, VOICE_AT: VOICE_AT, pickTrack: pickTrack, musicDb: musicDb, levelValue: levelValue, pickReferral: pickReferral, placeItem: placeItem, TYPES_REF: TYPES_REF, actionLow: actionLow, wantsWarning: wantsWarning, warnPlan: warnPlan, menuIndex: menuIndex, REF: REF, vband: vband, skyline: skyline, topOk: topOk, ZOOM: ZOOM };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.AJExtras = api;
})(typeof window !== 'undefined' ? window : this);
