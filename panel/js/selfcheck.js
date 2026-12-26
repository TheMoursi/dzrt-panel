/* DZRT - AJA 1.0.7 */
(function (root) {
  'use strict';
  var P = typeof window === 'undefined' ? require('./parser.js') : root.AJParser;
  var SH = typeof window === 'undefined' ? require('./shapes.js') : root.AJShapes;
  var NAMES = { temp: 'العنوان المؤقت', fixed: 'العنوان المثبت', location: 'الموقع', date: 'التاريخ', source: 'المصدر', links: 'اللينكات', timing: 'التوقيت', notes: 'الملاحظات' };
  var URL1 = /https?:\/\/\S+/i, LABEL_WORD = /(^|\s)(ال)?(مصدر|رابط|روابط|لينك|موقع|تاريخ|عنوان|ثامبنيل|كابشن|ملاحظات)(\s|:|$)/;
  var VHEAD = /^\s*#?\s*(?:ال)?(?:فيديو|مقطع)\s*(?:رقم\s*)?[0-9٠-٩]+\b/;
  var HANDLE_RE = /(?:x|twitter)\.com\/(\w+)\/status|instagram\.com\/(?!p\/|reel\/|reels\/|stories\/)([\w.]+)|tiktok\.com\/@([\w.]+)|t\.me\/(?!c\/|s\/)(\w+)/i;
  function arabicDigits(s) { return String(s).replace(/[٠-٩]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(d); }); }
  function tcs(line) { var m = arabicDigits(line).match(P.TC_RE) || []; return m.map(P.tcToSec).filter(function (x) { return isFinite(x); }); }
  function words(s) { return String(s || '').replace(/[-–—|،,]/g, ' ').trim().split(/\s+/).filter(Boolean).length; }
  function handleOf(u) { var m = HANDLE_RE.exec(u || ''); return m ? (m[1] || m[2] || m[3] || m[4] || '').toLowerCase() : ''; }
  function key(s) { return P.cleanHandle ? String(P.cleanHandle(s || '') || '').toLowerCase().replace(/[\s_.@-]/g, '') : String(s || '').toLowerCase(); }
  function usedTimes(d) {
    var t = [];
    (d.clips || []).forEach(function (c) { (c.ranges || []).forEach(function (r) { t.push(r.in, r.out); }); });
    (d.subs || []).forEach(function (s) { t.push(s.in, s.out); });
    (d.speakers || []).forEach(function (s) { if (s.in !== undefined) t.push(s.in, s.out); });
    return t.filter(function (x) { return isFinite(x); });
  }
  function shapeOf(text) {
    var out = [], last = '';
    P.docLines(text).forEach(function (l) {
      var b = P.labelOf(l), t = b ? 'L:' + b.key : URL1.test(l) ? 'U' : VHEAD.test(l) ? 'V' : tcs(l).length ? 'T' : /^@\w/.test(l) ? 'H' : 'X';
      if (t !== last) out.push(t); last = t;
    });
    return out;
  }
  function grams(s) { var g = {}; for (var i = 0; i < s.length; i++) { g[s[i]] = 1; if (i) g[s[i - 1] + '>' + s[i]] = 1; } return g; }
  function dist(a, b) { var A = grams(a), B = grams(b), U = {}, n = 0; Object.keys(A).forEach(function (k) { U[k] = 1; if (B[k]) n++; }); Object.keys(B).forEach(function (k) { U[k] = 1; }); return 1 - n / Math.max(1, Object.keys(U).length); }
  function nearest(text) {
    var s = shapeOf(text), best = 1, name = '';
    ((SH && SH.shapes) || []).forEach(function (x) { var d = dist(s, x.s); if (d < best) { best = d; name = x.name; } });
    return { d: Math.round(best * 100) / 100, name: name };
  }
  function check(text, d, opts) {
    opts = opts || {};
    var lines = P.docLines(text), F = {}, flags = [];
    function set(f, state, why) {
      var o = F[f] || (F[f] = { state: 'sure', why: [] });
      if (state === 'unsure' && o.state !== 'missing') o.state = 'unsure';
      if (state === 'missing') o.state = 'missing';
      if (why && o.why.indexOf(why) < 0) o.why.push(why);
      if (state === 'unsure') flags.push({ field: f, why: why });
    }
    Object.keys(NAMES).forEach(function (f) { F[f] = { state: 'sure', why: [] }; });
    var quote = opts.quote || !!(d.subs && d.subs.length);
    if (!d.fixed && lines.some(function (l) { return /^\s*(ال)?(عنوان|أستون|استون)\s+(ال)?ثابت\s*[:：]?\s*$/.test(P.norm(l)); })) set('fixed', 'unsure', 'خانة العنوان الثابت موجودة والعنوان طلع فاضي');
    if (d.subs && d.subs.length && d.subs.every(function (x) { return (x.lines || [x.text]).join(' ').replace(/['"«»\s]/g, '').match(/^(\/|~\/).*\.(mp4|mov|m4v|mkv|webm|mxf|avi)$/i); })) set('timing', 'unsure', 'الترجمة طلعت مسارات ملفات: دي توقيتات القص');
    if (!d.temp) set('temp', quote ? 'sure' : 'missing', quote ? '' : 'مفيش عنوان مؤقت');
    if (!d.fixed && !quote) set('fixed', 'missing', 'مفيش عنوان مثبت');
    if (!d.location) set('location', 'missing', 'الموقع فاضي في البريف');
    if (!d.date) set('date', 'missing', 'التاريخ فاضي');
    ['temp', 'fixed'].forEach(function (f) {
      var v = String(d[f] || '');
      if (v.length > 140) set(f, 'unsure', 'طويل زيادة، يمكن دخل فيه كلام خانة تانية');
      if (URL1.test(v) || LABEL_WORD.test(P.norm(v).replace(/[:：]/g, ' :'))) { if (URL1.test(v) || /[:：]\s*$|^\s*(ال)?(مصدر|رابط|موقع|تاريخ)\s*[:：]/.test(v)) set(f, 'unsure', 'فيه اسم خانة أو لينك'); }
    });
    if (String(d.location || '').length > 40) set('location', 'unsure', 'الموقع طويل، يمكن دخل فيه سطر تاني');
    if (URL1.test(d.location || '') || tcs(d.location || '').length) set('location', 'unsure', 'الموقع فيه لينك أو توقيت');
    if (d.location && /\d{1,2}\s*(يناير|فبراير|مارس|أبريل|ابريل|مايو|يونيو|يوليو|أغسطس|اغسطس|سبتمبر|أكتوبر|اكتوبر|نوفمبر|ديسمبر)\s*\d{0,4}\s*$/.test(String(d.location).trim()) && !String(d.location).replace(/\d{1,2}\s*\S+\s*\d{0,4}/, '').trim()) set('location', 'unsure', 'الموقع فيه تاريخ بس، ده التاريخ مش مكان');
    (d.subs || []).forEach(function (x) { if (/(?:^|\s)(?:ال)?(?:بداي[ةه]|نهاي[ةه])\s*[:：\-–]?\s*(?:\d{1,2}:)?\d{1,2}:\d{2}/.test(x.text || (x.lines || []).join(' '))) set('subs', 'unsure', 'سطر «البداية/النهاية» دخل في نص الترجمة: ' + (x.text || '').slice(-40)); });
    if (d.clips && d.clips.length === 1 && d.subs && d.subs.length) {
      var nt = tcs(d.notes || ''), rr = d.clips[0].ranges || [];
      if (nt.length === 2 && rr.length && (rr.length > 1 || Math.abs(rr[0]['in'] - nt[0]) > 0.05 || Math.abs(rr[rr.length - 1].out - nt[1]) > 0.05)) set('timing', 'unsure', 'الملاحظات فيها القصة من ' + nt[0] + 'ث لـ ' + nt[1] + 'ث والقص متقريش كده');
    }
    if (d.numWarn) set(d.numWarn, 'unsure', d.numWarn === 'source' ? 'عدد المصادر المرقمة مش زي عدد الفيديوهات' : 'عدد المواقع المرقمة مش زي عدد الفيديوهات');
    var clips = d.clips || [];
    if (!clips.length && !(d.links || []).length) set('links', 'missing', 'مفيش لينك');
    var heads = lines.filter(function (l) { return VHEAD.test(l) && !P.labelOf(l) && words(l.replace(P.TC_RE, '')) <= 5; }).length;
    if (heads >= 2 && heads !== clips.length) set('links', 'unsure', 'البريف فيه ' + heads + ' فيديو والبانل لقى ' + clips.length + ' لينك');
    var srcs = clips.map(function (c) { return c.source || ''; }), any = srcs.filter(Boolean);
    [d.source].concat(srcs).forEach(function (s) {
      if (!s) return;
      if (URL1.test(s)) set('source', 'unsure', 'اسم المصدر فيه لينك');
      else if (tcs(s).length) set('source', 'unsure', 'اسم المصدر فيه توقيت');
      else if (VHEAD.test(s) || /(^|\s)(ال)?(فيديو|مقطع)\s*[0-9٠-٩]/.test(s)) set('source', 'unsure', 'اسم المصدر فيه «فيديو N»');
      else if (/(^|\s)(ال)?(مزيكا|موسيقى|موسيقي|كاملا?|كاملاً)(\s|$)/.test(P.norm(s)) || /(^|\s)(ال)?صوت(\s*$|\s+(من|الاصلي|اصلي|طالع|عالي|واطي|مكتوم|مقفول|شغال)(\s|$))/.test(P.norm(s))) set('source', 'unsure', 'اسم المصدر فيه تعليمات للمونتاج');
      else if (/\s(?:طول|طوال|كل|كامل|مدة|مده)\s+(?:ال)?(?:فيديو|فيديوهات|مقطع)(?=\s|$)/.test(s)) set('source', 'unsure', 'اسم المصدر فيه «طول الفيديو» (تعليمة مش اسم)');
      else if (/\s(على|علي|في|ع|من|الى|إلى)$/.test(s.trim())) set('source', 'unsure', 'اسم المصدر آخره حرف جر، يمكن اتقطع من تعليمة');
      else if (/\n/.test(s) || words(s) > 6) set('source', 'unsure', 'اسم المصدر طويل، يمكن اتلزق فيه سطر تاني');
      else if (/^\s*(ال)?(مصدر|رابط|موقع|تاريخ|عنوان)\s*[:：]?\s*$/.test(P.norm(s))) set('source', 'unsure', 'المصدر اسم خانة');
    });
    if (clips.length > 1 && any.length && any.length + clips.filter(function (c) { return !c.source && c.srcOff; }).length < clips.length) set('source', 'unsure', 'في لينك من غير مصدر');
    if (clips.length > 1 && !any.length && d.source) {
      var hs = clips.map(function (c) { return handleOf(c.url); }), k = key(d.source);
      if (hs.some(function (h) { return h && key(h) !== k; }) && hs.some(function (h) { return !h || key(h) === k; })) set('source', 'unsure', 'مصدر واحد للينكات كلها، بس لينك منهم من حساب تاني');
    }
    var used = usedTimes(d), lost = [];
    lines.forEach(function (l) {
      if (URL1.test(l) && !tcs(l.replace(/https?:\/\/\S+/gi, '')).length) return;
      var t = tcs(l.replace(/https?:\/\/\S+/gi, ''));
      if (!t.length) return;
      if (t.some(function (x) { return used.every(function (u) { return Math.abs(u - x) > 0.6; }); })) lost.push(l);
    });
    if (lost.length) set('timing', 'unsure', lost.length === 1 ? 'توقيت مكتوب ومش متربط بلينك: ' + lost[0] : lost.length + ' توقيتات مكتوبة ومش متربطة بلينك');
    clips.forEach(function (c) { (c.ranges || []).forEach(function (r) { if (!(r.out > r.in)) set('timing', 'unsure', 'توقيت نهايته قبل بدايته'); }); });
    var left = (root.AJReview || (typeof window === 'undefined' ? require('./review.js') : null)).unclassified(text, d).filter(function (l) { return !(VHEAD.test(l) && words(l.replace(P.TC_RE, '').replace(/[-–—من]/g, ' ')) <= 2); });
    left.forEach(function (l) {
      if (/(^|\s)(ال)?(صوت|مزيكا|موسيقى|موسيقي)(\s|$)/.test(P.norm(l))) {
        var nn = P.norm(d.notes || ''), parts = l.split(/\s+و(?=\S)|\s*[،,]\s*|\s+(?=مع\s)/).filter(function (x) { return /صوت|مزيك|موسيق/.test(x); });
        if (parts.some(function (x) { return nn.indexOf(P.norm(x).trim()) < 0; })) set('notes', 'unsure', 'تعليمات مونتاج مدخلتش الملاحظات: ' + l);
      }
      var sp = /^(.*?)\s+(?:على|علي|في|ع)\s+(?:طول|طوال|كل|كامل|مدة|مده)\s+(?:ال)?(?:فيديو|فيديوهات|مقطع|تقرير)(?=\s|$)/.exec(l);
      if (sp && d.source && sp[1].trim() === String(d.source).trim()) return;
      if (/(يمين|يسار|شمال)\s+(ثم|وبعد|وبعدين|بعدين|و)/.test(P.norm(l))) set('timing', 'unsure', 'ترتيب فيديوهات البوست مكتوب ومتقريش: ' + l);
      if (/(^|\s)@\w{3,}/.test(l)) set('source', 'unsure', 'سطر فيه حساب محدش أخده: ' + l);
    });
    if (d.nameFromNotes && !d.nameSeen) set('notes', 'unsure', 'الاسم اتاخد من الملاحظات: ' + d.name + '، راجعه');
    var near = nearest(text), fresh = near.d > ((SH && SH.limit) || 1);
    if (fresh) flags.push({ field: 'shape', why: 'شكل البريف جديد' });
    var unsure = Object.keys(F).filter(function (f) { return F[f].state === 'unsure'; });
    return { fields: F, flags: flags, unsure: unsure, missing: Object.keys(F).filter(function (f) { return F[f].state === 'missing'; }), left: left, shape: near, newShape: fresh, line: unsure.length || fresh ? 'البانل مش متأكد من: ' + unsure.map(function (f) { return NAMES[f]; }).concat(fresh ? ['شكل البريف'] : []).join('، ') : '' };
  }
  var api = { NAMES: NAMES, check: check, shapeOf: shapeOf, dist: dist, nearest: nearest, handleOf: handleOf };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.AJSelfCheck = api;
})(typeof window !== 'undefined' ? window : this);
