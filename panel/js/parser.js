/* DZRT - AJA 1.0.6 */
(function (root) {
  'use strict';
  var LABELS = [
    { key: 'thumbtemp', names: ['الثامبنيل والعنوان الرئيسي', 'الثامبنيل و العنوان الرئيسي', 'العنوان الرئيسي والثامبنيل', 'الثامب والعنوان الرئيسي', 'الثمبنيل والعنوان الرئيسي', 'الثامنيل والعنوان الرئيسي'] },
    { key: 'youtube',  names: ['عنوان يوتيوب', 'عنوان اليوتيوب', 'عنوان اليوتيوب / تايتل'] },
    { key: 'thumb',    names: ['ثامبنيل', 'ثمبنيل', 'الثامبنيل', 'ثامنيل', 'ثمنيل', 'الثمبنيل', 'الثامنيل', 'نص الثامبنيل', 'عنوان الثامبنيل', 'نص الثامنيل', 'عنوان الثامنيل', 'نص الثامب', 'عنوان الثامب', 'thumbnail'] },
    { key: 'links',    names: ['الرابط', 'الروابط', 'رابط', 'اللينك', 'اللينكات', 'رابط المحتوى البصري', 'روابط المحتوى البصري', 'رابط الفيديو', 'المحتوى البصري', 'المحتوى البصري / الترجمة', 'المحتوى البصري/الترجمة', 'المحتوى البصري والترجمة', 'الترجمة', 'المواد'] },
    { key: 'source',   names: ['المصدر', 'مصدر', 'مصدر الفيديو', 'مصدر الفيديوهات', 'مصدر المادة', 'الحساب'] },
    { key: 'locdate',  names: ['الموقع والتاريخ', 'الموقع و التاريخ', 'الموقع / التاريخ', 'التاريخ والموقع', 'التاريخ و الموقع', 'التاريخ / الموقع'] },
    { key: 'temp',     names: ['عنوان مؤقت', 'العنوان المؤقت', 'عنوان مبدئي', 'العنوان المبدئي', 'أستون افتتاحي', 'العنوان الأول', 'الأستون الافتتاحي', 'استون افتتاحي', 'الأستون المؤقت', 'العنوان الافتتاحي', 'الاستون الاول', 'الأستون الأول', 'العنوان الرئيسي'] },
    { key: 'location', names: ['الموقع', 'اللوكيشن', 'المكان'] },
    { key: 'fixed',    names: ['عنوان مثبت', 'العنوان المثبت', 'عنوان ثابت', 'العنوان الثابت', 'الأستون الثابت', 'استون ثابت', 'استون مثبت', 'العنوان الثاني', 'الأستون المثبت', 'الاستون الثاني', 'الأستون الثاني', 'العنوان الفرعي'] },
    { key: 'date',     names: ['التاريخ', 'تاريخ'] },
    { key: 'title',    names: ['تايتل', 'التايتل', 'التوصيف', 'توصيف'] },
    { key: 'caption',  names: ['الكابشن', 'كابشن', 'الوصف'] },
    { key: 'notes',    names: ['ملاحظات عامة', 'ملاحظة عامة', 'ملاحظات', 'ملاحظة'] },
    { key: 'name',     names: ['الاسم والتايتل', 'الاسم و التايتل', 'الاسم والصفة', 'الاسم والمنصب', 'الاسم', 'اسم المتحدث', 'المتحدث'] },
    { key: 'subs',     names: ['التايم كود', 'تايم كود', 'الترجمة العربية', 'التايم كود الترجمة العربية', 'التايم كود / الترجمة العربية', 'النص المترجم', 'سابتيتل', 'السابتيتل'] },
    { key: 'headline', names: ['العنوان'] },
    { key: '_header',  names: ['نص الترجمة'] },
    { key: '_skip',    names: ['تصريحات - ريلزات', 'تصريحات ريلزات', 'تصريحات / ريلزات', 'العناوين', 'فيديو خام عام', 'فيديو خام', 'فيديو الرصد الإخباري', 'فيديو الرصد الاخباري', 'الرصد الإخباري', 'فيديو رصد', 'فيديو رصد إخباري', 'فيديو اقتباس', 'فيديو مترجم'] }
  ];
  function norm(s) {
    return String(s || '')
      .replace(/ـ/g, '')
      .replace(/[\u064b-\u065f\u0670]/g, '')
      .replace(/[إأآٱ]/g, 'ا')
      .replace(/ؤ/g, 'و')
      .replace(/[ىیئ]/g, 'ي')
      .replace(/ک/g, 'ك')
      .replace(/ة/g, 'ه')
      .replace(/\s*\/\s*/g, ' / ')
      .replace(/[:：\-–]+\s*$/, '')
      .replace(/\s+/g, ' ')
      .trim()
      .toLowerCase();
  }
  var LABEL_INDEX = [], THUMB_SHORT = ['ثامب', 'الثامب', 'ثمب', 'الثمب', 'صورة مصغرة', 'الصورة المصغرة'].map(norm),
    THUMB_PHOTO = THUMB_SHORT.concat(['صورة الثامب', 'صورة ثامب', 'صورة الثامبنيل', 'صورة ثامبنيل', 'صورة الثامنيل', 'لينك الثامب', 'رابط الثامب', 'لينك الثامبنيل', 'رابط الثامبنيل', 'لينك صورة الثامب', 'رابط صورة الثامب'].map(norm)), PHOTO_RE = /https?:\/\/(?:(?:drive|docs)\.google\.com|drive\.usercontent\.google\.com|\S+\.(?:jpe?g|png|webp)(?:[?#]|$))/i;
  var XPHOTO_RE = /https?:\/\/(?:www\.|mobile\.)?(?:x|twitter)\.com\/\w+\/status\/\d+/i;
  LABELS.forEach(function (l) {
    l.names.forEach(function (n) { LABEL_INDEX.push({ key: l.key, n: norm(n) }); });
  });
  LABEL_INDEX.sort(function (a, b) { return b.n.length - a.n.length; });
  function labelOf(line) {
    var raw = String(line).trim().replace(/^(?:\d{1,2}\s*[.\-)]\s*(?=[^\d\s])|[•●▪◦*·\-–—]+\s*)/, '');
    var head = raw, rest = '';
    var ci = raw.search(COLON);
    if (ci > 0 && !/^\d/.test(raw)) { head = raw.slice(0, ci); rest = raw.slice(ci + 1).trim(); }
    var n = norm(head);
    if (!n) return null;
    var k = keyOf(n), m;
    if (!k && (m = head.match(/^([^()]+)\(([^()]*)\)\s*$/)) && (k = keyOf(norm(m[1])))) return { key: k, rest: rest, hint: m[2].trim() };
    if (!k && n.indexOf(' / ') > 0) { m = n.split(' / ').map(keyOf); if (m[0] && m.every(function (x) { return !x || x === m[0]; })) k = m[0]; }
    if (!k && (m = /^(?:ال)?(موقع|مكان|لوكيشن|مصدر|حساب)\s*(?:رقم\s*)?([0-9٠-٩]{1,2})$/.exec(n))) return { key: /مصدر|حساب/.test(m[1]) ? 'source' : 'location', rest: rest, num: true };
    return k ? { key: k, rest: rest } : null;
  }
  var TITLE_KEY = /^(?:ال)?(?:عنوان|استون|اسطون)\s+(?:ال)?(?:(موقت|مبديي|افتتاحي)|ثابت|مثبت)$/;
  function keyOf(n) {
    for (var i = 0; i < LABEL_INDEX.length; i++) if (n === LABEL_INDEX[i].n) return LABEL_INDEX[i].key;
    var tk = TITLE_KEY.exec(n); if (tk) return tk[1] ? 'temp' : 'fixed';
    for (i = 0; i < USER_LABELS.length; i++) if (n === USER_LABELS[i].n) return USER_LABELS[i].key;
    return null;
  }
  var USER_LABELS = [], USER_KEYS = ['temp', 'fixed', 'source', 'location', 'date', 'links', 'thumb', 'caption', 'notes'];
  function setUserLabels(list) {
    USER_LABELS = (list || []).filter(function (x) { return x && USER_KEYS.indexOf(x.key) > -1 && x.n; }).map(function (x) { return { n: norm(String(x.n).replace(/[:：]\s*$/, '')), key: x.key }; })
      .filter(function (x) { return x.n && !LABEL_INDEX.some(function (l) { return l.n === x.n; }); });
    return USER_LABELS.length;
  }
  var BLANK = '\u0000';
  var URL_RE = /https?:\/\/[^\s<>"'،]+/gi;
  var TC_RE = /(?:\d{1,2}:)?\d{1,2}:\d{2}(?:[\.:]\d{1,2})?/g;
  var COLON = /[:：﹕︓]/;
  var TC_ANY = /[\d٠-٩۰-۹]{1,2}(?:\s?[:：﹕︓][\d٠-٩۰-۹]{2}){1,2}/g;
  function tcText(l) {
    return String(l).split(/(https?:\/\/\S+)/i).map(function (part, i) {
      return i % 2 ? part : part.replace(TC_ANY, function (t) {
        return t.replace(/[٠-٩]/g, function (d) { return d.charCodeAt(0) - 0x660; }).replace(/[۰-۹]/g, function (d) { return d.charCodeAt(0) - 0x6f0; }).replace(/\s?[:：﹕︓]/g, ':');
      });
    }).join('');
  }
  function tcOnly(l) {
    return TC_TEST.test(l) && !l.replace(/^\s*\d{1,2}\s*[.)]\s+/, '').replace(TC_RE, ' ').replace(/(^|[\s(])(من|الى|إلى|حتى|لحد|لغاية|ل|و|ثم|to|until|and)(?=[\s)]|$)/gi, '$1').replace(/[\s\-–—>→←:،,()\[\].|\/+&]+/g, '');
  }
  var TC_TEST = /\d{1,2}:\d{2}/;
  var NOTE_LINES = [
    /^(?:(?:ن|ي|ت)?(?:خلي|خليه|خليها|ثبت|ثبته|سيب|سيبه|فضل|ظهر|كون|ستمر|ظل)|تثبيت|ظهور|اظهار|ابقاء|يتم تثبيت)(?:\s+\S+){0,4}\s+(?:طول|طوال|مده)\s+(?:مده\s+)?(?:كل\s+)?(?:ال)?فيديو$/,
    /^(?:طول|طوال)\s+(?:مده\s+)?(?:ال)?فيديو$/,
    /^(?:(?:ن|ي|ت)?(?:خلي|ثبت|سيب|فضل|ظهر|ستمر|ظل)(?:ه|ها|هم|هما)?|تثبيت|تثبيتها|تثبيته)(?:\s+\S+){0,2}\s+(?:ل|لل|الي |حتي |لحد |لغايه )(?:ال)?(?:نهايه|اخر)(?:\s+(?:ال)?(?:ماده|فيديو|مقطع))?$/,
    /^(?:(?:ن|ي|ت)?(?:خلي|سيب|علي|رفع|خفض|وطي|كتم)|ارفع|اخفض|اكتم|الحفاظ علي|الابقاء علي|من غير|بدون|مع)\s+(?:ال)?صوت(?:\s+(?:ال)?(?:طالع|عالي|واطي|طبيعي|اصلي|شغال|كامل|زي ما هو))?$/,
    /^(?:كلم(?:ه|تان|تين|ات)|\d+\s*كلم\S*)\s+(?:لكل|في|ف)\s*(?:ال)?سطر$/
  ];
  function isNote(l) { var n = norm(String(l).replace(/^[\s(\[]+|[\s)\].]+$/g, '')); return NOTE_LINES.some(function (r) { return r.test(n); }); }
  var STRAY_RE = /^(تثبيت\s+)?ظهور\s+المصدر\s+(طوال|طول)\s+(كل\s+)?(ال)?فيديو\s*\.?$/;
  function cleanLine(l) {
    return String(l).replace(/^\s*\d+[\.\-\)]\s+(?=\D)/, '').trim();
  }
  function tcToSec(tc) {
    var p = tc.split(':').map(Number);
    return p.length === 3 ? p[0] * 3600 + p[1] * 60 + p[2] : p[0] * 60 + p[1];
  }
  function parseClips(lines, above) {
    var clips = [], cur = null, lead = [], groups = [[]];
    lines.forEach(function (l) {
      var urls = l.match(URL_RE);
      if (urls) { urls.forEach(function (u) { cur = { url: u.replace(/[\.,؛;\)\]]+$/, ''), tcs: [] }; clips.push(cur); groups.push(cur.tcs); }); }
      else { var lf = localFile(l); if (lf && !clips.some(function (c) { return c.file && base(c.file) === base(lf); })) { cur = { url: '', file: lf, tcs: [] }; clips.push(cur); groups.push(cur.tcs); return; } }
      var rest = l.replace(URL_RE, '');
      var tcs = rest.match(TC_RE);
      if (!tcs) return;
      if (cur && tcs.length % 2 === 1 && TO_END.test(norm(rest))) { tcs.forEach(function (t) { cur.tcs.push(tcToSec(t)); }); cur.tcs.push(END); return; }
      if (cur) tcs.forEach(function (t) { cur.tcs.push(tcToSec(t)); });
      else if (above && tcOnly(rest)) tcs.forEach(function (t) { lead.push(tcToSec(t)); });
    });
    if (lead.length && clips.length) {
      groups[0] = lead;
      if (clips.length > 1 && !groups[clips.length].length) clips.forEach(function (c, i) { c.tcs = groups[i]; });
      else clips[0].tcs = lead.concat(clips[0].tcs);
    }
    clips.forEach(function (c) {
      c.ranges = pairRanges(c.tcs);
      if (c.tcs.length && c.ranges.length * 2 !== c.tcs.length) c.tcWarn = c.tcs.length % 2 ? 'عدد أرقام التايم كود فردي (' + c.tcs.length + ')، فيه رقم ناقص' : 'فيه تايم كود نهايته قبل بدايته';
      delete c.tcs;
    });
    return clips;
  }
  var WHOLE_RE = /^\s*(?:(?:ال)?فيديو\s+)?(?:كامل|كاملا|كاملاً|كله)\s*\.?\s*$|^\s*(?:كل|كامل)\s+(?:ال)?فيديو\s*\.?\s*$/;
  var VID_EXT = '(?:mp4|mov|m4v|mkv|webm|avi|mxf|mts)';
  var LOCAL_RE = new RegExp('(?:^|[\\s\'"«])((?:/|~/)[^\'"»\\n]*?\\.' + VID_EXT + ')(?=$|[\\s\'"»])', 'i'), NAME_RE = new RegExp('^[\\s\'"«]*([^/\\\\\'"«»]+?\\.' + VID_EXT + ')[\\s\'"»]*$', 'i');
  function localFile(l) { if (/https?:/i.test(l)) return ''; var m = LOCAL_RE.exec(l) || NAME_RE.exec(l); return m ? m[1].trim() : ''; }
  function base(f) { return String(f).split('/').pop(); }
  var END = 1e9, TO_END = /(ل|حتي|الي|إلى)\s*(نهايه|النهايه|اخر|الاخر)|لنهايه|للنهايه|للاخر|لاخر الفيديو|\bend\b/i;
  function pairRanges(t) {
    var r = [];
    for (var i = 0; i + 1 < t.length; i += 2) if (t[i + 1] > t[i]) r.push(t[i + 1] === END ? { in: t[i], out: END, toEnd: true } : { in: t[i], out: t[i + 1] });
    return r;
  }
  var ORD = ['اول', 'ثاني', 'ثالث', 'رابع', 'خامس', 'سادس', 'سابع', 'ثامن', 'تاسع', 'عاشر'];
  var LINKN_RE = /^(?:ال)?(?:رابط|لينك|فيديو)\s*(?:رقم\s*)?(?:(?:ال)?(اول|ثاني|تاني|ثالث|تالت|رابع|خامس|سادس|سابع|ثامن|تاسع|عاشر)|(\d{1,2}))(?=$|[\s:：\-–(])/;
  function notesPerLink(notes, count) {
    var cur = -1, tcs = {}, whole = {}, note = {};
    String(notes || '').split('\n').forEach(function (l) {
      var m = norm(l).match(LINKN_RE);
      if (m) {
        cur = m[2] ? +m[2] - 1 : ORD.indexOf(m[1].replace('تاني', 'ثاني').replace('تالت', 'ثالث'));
        l = l.replace(/^[^:：\d]*\d{0,2}\s*[:：]/, '');
        if (cur >= 0 && cur < count && !tcs[cur]) tcs[cur] = [];
      }
      if (cur < 0 || cur >= count) return;
      if (/(كل|كامل)\s+(ال)?فيديو|الفيديو\s+(كامل|كله)/.test(l)) whole[cur] = true;
      var t = l.match(TC_RE) || [], rest = l.replace(TC_RE, '').replace(/^[\s\-–—:]+|[\s\-–—:]+$/g, '');
      t.forEach(function (x) { tcs[cur].push(tcToSec(x)); });
      if (t.length && rest) note[cur] = (note[cur] ? note[cur] + ' · ' : '') + rest;
    });
    return Object.keys(tcs).map(function (k) { return { link: +k, ranges: whole[k] ? [] : pairRanges(tcs[k]), whole: !!whole[k], note: note[k] || '' }; });
  }
  function linkHead(l) { var n = norm(l), m = n.match(LINKN_RE); if (!m) return false; var rest = l.replace(/^[^:：\d]*\d{0,2}\s*[:：]?/, ''); return n.length === m[0].length || tcOnly(rest) || WHOLE_RE.test(rest); }
  function mergeRanges(r) {
    var o = [];
    r.slice().sort(function (a, b) { return a.in - b.in; }).forEach(function (x) {
      var l = o[o.length - 1];
      if (l && x.in <= l.out + 1) l.out = Math.max(l.out, x.out); else o.push({ in: x.in, out: x.out });
    });
    return o;
  }
  var NOTE_RE = /^\s*(هوك|hook|ملاحظة|ملحوظة|نوت|note)\b|بخط\s|^\s*[\(\[].*[\)\]]\s*$/i;
  function parseSubs(lines, allBlocks) {
    var subs = [], cur = null, pend = [];
    lines.forEach(function (l) {
      if (/https?:\/\//i.test(l)) return;
      var tcs = l.match(TC_RE) || [];
      if (linkHead(l)) { cur = null; pend = []; }
      else if (WHOLE_RE.test(l)) return;
      if (tcs.length && (tcOnly(l) || linkHead(l))) {
        tcs.forEach(function (t) { pend.push(tcToSec(t)); });
        while (pend.length >= 2) {
          var a = pend.shift(), b = pend.shift();
          cur = { in: a, out: b, lines: [], notes: [] }; subs.push(cur);
        }
        return;
      }
      if (!cur || pend.length) return;
      if (NOTE_RE.test(l) || isNote(l)) { cur.notes.push(l.trim()); (cur.seq = cur.seq || []).push({ n: l.trim() }); }
      else { cur.lines.push(l.trim()); (cur.seq = cur.seq || []).push({ l: l.trim() }); }
    });
    (function () {
      var n = subs.length, last = subs[n - 1];
      if (n < 3 || last.lines.length || last.notes.length) return;
      for (var r = 0; r < n - 1; r++) if (subs[r].in === last.in && subs[r].out === last.out) return;
      for (var q = 1; q < n - 1; q++) if (!subs[q].lines.length) return;
      var sq = subs[0].seq || [], cut = -1;
      for (var k = 1; k < sq.length - 1 && cut < 0; k++) if (sq[k].n && sq.slice(0, k).some(function (x) { return x.l; }) && sq.slice(k + 1).some(function (x) { return x.l; })) cut = k;
      if (cut < 0) return;
      var A = sq.slice(0, cut + 1), B = sq.slice(cut + 1), texts = [B].concat(subs.slice(1, n - 1).map(function (x) { return x.seq || []; }));
      function put(x, items) { x.lines = items.filter(function (i) { return i.l; }).map(function (i) { return i.l; }); x.notes = items.filter(function (i) { return i.n; }).map(function (i) { return i.n; }); }
      put(subs[0], A);
      for (var j = 1; j < n; j++) put(subs[j], texts[j - 1]);
      subs.below = true;
    })();
    subs.forEach(function (x) {
      var lat = function (l) { var a = (l.match(/[\u0600-\u06FF]/g) || []).length, e = (l.match(/[A-Za-z]/g) || []).length; return e >= 3 && !a; };
      if (x.lines.some(function (l) { return !lat(l) && /[\u0600-\u06FF]/.test(l); })) x.lines = x.lines.filter(function (l) { return !lat(l); });
    });
    subs.forEach(function (x, i) {
      if (x.lines.length) return;
      for (var j = 0; j < i; j++) if (subs[j].in === x.in && subs[j].out === x.out && subs[j].lines.length) { x.lines = subs[j].lines.slice(); x.repeat = true; break; }
    });
    var res = subs.map(function (x, i) {
      return { in: x.in, out: x.out, lines: x.lines, notes: x.notes, hook: x.notes.some(function (n) { return /هوك|hook/i.test(n); }), repeat: !!x.repeat, order: i,
        text: x.lines.join(' ').replace(/\s+/g, ' ').trim() };
    });
    return allBlocks ? res : res.filter(function (x) { return x.lines.length; });
  }
  var ROLE = /^(?:نايب|نايب|مساعد|وكيل|القايم|رييس|رييسه|وزير|وزيره|قايد|قايده|متحدث|متحدثه|ناطق|ناطقه|مدير|مديره|سفير|سفيره|محافظ|والي|حاكم|عضو|عضوه|امين|امينه|زعيم|زعيمه|مبعوث|مبعوثه|مندوب|مندوبه|مفوض|مفوضه|مستشار|مستشاره|باحث|باحثه|محلل|محلله|خبير|خبيره|كاتب|كاتبه|صحفي|صحفيه|صحافي|صحافيه|مراسل|مراسله|طبيب|طبيبه|ممرض|ممرضه|محام|محامي|محاميه|نازح|نازحه|مواطن|مواطنه|ناشط|ناشطه|شاهد عيان|شاهده عيان|عمده|ملك|ملكه|امير|اميره|مفتي|شيخ|بابا|مرشد|منسق|منسقه|مسوول|مسووله|مسيول|استاذ|استاذه|نقيب|ضابط|جندي|اسير|اسيره|والد|والده|شقيق|شقيقه|ابن|ابنه|زوج|زوجه|مرشح|مرشحه|سياسي|سياسيه|نايبه|سيناتور|دبلوماسي|دبلوماسيه)(?=\s|$)/;
  var NOT_NAME = /(?:^|\s)(?:[وبلف]?(?:ال)?(?:فيديو|فيديوهات|مقطع|مقاطع|صوت|موسيقي|موسيقي|مزيكا|بلور|تمويه|لقطه|لقطات|لقطه|مشهد|مشاهد|صوره|صوره|صور|مصدر|عنوان|ثامب|ثامبنيل|ترجمه|ترجمه|رابط|لوجو|زوم|هوك|تايتل|اسم|كابشن|تاريخ|موقع|ثانيه|ثانيه|دقيقه|دقيقه|كامل|كاملا|فقط|مناسبه|مناسبه|هنا|هذا|هذه|اول|اخر|خلفيه|خلفيه)|من|في|الي|عن|مع|كل|قبل|بعد|ثم|بدون|نضع|وضع|اضافه|اضافه|يرجي|برجاء|ناخد|ناخذ|نستخدم|استخدام|التركيز|تركيز|ظهور|عمل|حذف|قص|نخلي|لا|بلاش)(?=\s|$)/;
  var DOING = /(?:^|\s)(?:و?(?:يظهر|تظهر|يتحدث|تتحدث|يقول|تقول|يتكلم|نضع|نحط|نستخدم|ناخد|ناخذ|نخلي|يرجي|برجاء|نبدا|بلور|هوك|موسيقي|موسيقي)|(?:ال)?فيديو)(?=\s|$)/;
  var RANK = /^(?:اللواء|العميد|العقيد|الفريق|المقدم|الرايد|النقيب|الملازم|المشير|الجنرال|الدكتور|الدكتوره|المهندس|المهندسه|الاستاذ|الاستاذه|الشيخ|السيد|السيده|الحاج|الحاجه|الاب|القس|المطران|الامير|الاميره|البروفيسور|الملا)$/;
  function notesSpeaker(notes) {
    var L = String(notes || '').split('\n').map(function (l) { return l.trim(); });
    function flat(s) { return norm(s).replace(/\s+/g, ' ').trim(); }
    function odd(s) { return /[0-9٠-٩:/@#؟!]|https?/.test(s) || isNote(s); }
    function nameOk(s) { var n = flat(s), ww = n.split(' '), w = ww.length; if (/(^|\s)على(\s|$)/.test(s) || (/^ال/.test(ww[0]) && /^ال/.test(ww[1] || '') && !RANK.test(ww[0]))) return false; return w >= 2 && w <= 5 && /^[\u0621-\u065F\u0670-\u06D3.\-\s]+$/.test(s) && !odd(s) && !NOT_NAME.test(n) && !ROLE.test(n.replace(/^ال/, '')); }
    function roleOk(s) { var n = flat(s); return n.split(' ').length <= 16 && !odd(s) && !DOING.test(n) && ROLE.test(n.replace(/^ال/, '')); }
    for (var i = 0; i < L.length; i++) {
      var one = /^(.+?)\s*(?:\s[-–—|]\s|[،,])\s*(.+)$/.exec(L[i]);
      if (one && nameOk(one[1]) && roleOk(one[2])) return { name: one[1].trim(), title: one[2].trim(), rest: L.filter(function (x, k) { return k !== i; }).join('\n').trim() };
      if (i + 1 < L.length && nameOk(L[i]) && roleOk(L[i + 1])) return { name: cleanLine(L[i]), title: cleanLine(L[i + 1]), rest: L.filter(function (x, k) { return k !== i && k !== i + 1; }).join('\n').trim() };
    }
    return null;
  }
  function parseSpeakers(values) {
    var g = [[]];
    values.forEach(function (v) { if (v === BLANK) { if (g[g.length - 1].length) g.push([]); } else { v = cleanLine(v); if (v) g[g.length - 1].push(v); } });
    g = g.filter(function (x) { return x.length; });
    if (g.length < 2 || g.some(function (x) { return x.length < 2; })) return [];
    return g.map(function (x) { return { name: x[0], title: x.slice(1).join(' ') }; });
  }
  function splitBySpeaker(blocks, speakers) {
    var res = [], multi = speakers.length > 1;
    function who(l) { for (var i = 0; i < speakers.length; i++) if (norm(l) === norm(speakers[i].name)) return i; return -1; }
    function size(p) { return p.lines.join(' ').length; }
    blocks.forEach(function (b) {
      var parts = [], cur = [], first = b.lines.length ? who(b.lines[0]) : -1, before = first > -1, sp = first;
      function close(w) { if (cur.length) parts.push({ lines: cur, speaker: w }); cur = []; }
      for (var i = 0; i < b.lines.length; i++) {
        var w = who(b.lines[i]);
        if (w < 0) { cur.push(b.lines[i]); continue; }
        if (before) { close(sp); sp = w; } else close(w);
        var t = norm(speakers[w].title), acc = '';
        for (var j = i + 1; t && j < b.lines.length; j++) { acc = norm(acc + ' ' + b.lines[j]); if (t.indexOf(acc) !== 0) break; i = j; if (acc === t) break; }
      }
      close(before ? sp : -1);
      if (!parts.length) { res.push(b); return; }
      var total = parts.reduce(function (s, p) { return s + size(p); }, 0), dur = b.out - b.in, fits = parts.length === 1 || total / dur <= 14;
      var t0 = b.in, rate = fits ? total / dur : size(parts[0]) / dur;
      parts.forEach(function (p, k) {
        var x = {}; for (var key in b) x[key] = b[key];
        x.lines = p.lines; x.text = p.lines.join(' ').replace(/\s+/g, ' ').trim();
        if (multi && p.speaker > -1) x.speaker = p.speaker;
        if (parts.length > 1) { x.in = Math.round(t0 * 10) / 10; t0 += size(p) / rate; x.out = !fits && !k ? b.out : Math.round(t0 * 10) / 10; if (!fits && !k) t0 = b.out; if (!fits && k) x.guess = true; }
        x.tcBlock = b.order; res.push(x);
      });
    });
    return res;
  }
  function looksLikeDate(s) {
    return /\d{1,2}\s*(يناير|فبراير|مارس|أبريل|ابريل|مايو|يونيو|يوليو|أغسطس|اغسطس|سبتمبر|أكتوبر|اكتوبر|نوفمبر|ديسمبر)|\d{1,2}[\/\.-]\d{1,2}[\/\.-]\d{2,4}/.test(s);
  }
  var GENERIC = /^[\s\-–•|:：()\[\]]*(?:(?:ال)?(?:فيديو|مقطع|رابط|لينك|مصدر الفيديو|تحميل|هنا|اضغط هنا|link|video|here)(?:ات|هات)?)(?:\s*(?:رقم\s*)?(?:[0-9٠-٩]{1,2}|(?:ال)?(?:اول|ثاني|تاني|ثالث|تالت|رابع|خامس)))?(?:\s+(?:ال)?(?:فيديو|مقطع))?[\s\-–|:：()\[\]]*$/i;
  function unwrapUrl(u) {
    var m = /^https?:\/\/(?:www\.)?google\.[a-z.]+\/url\?(?:.*&)?(?:q|url)=([^&]+)/i.exec(u); if (m) try { u = decodeURIComponent(m[1]); } catch (e) {}
    return u;
  }
  function keyAt(s) { var k = ''; s.split(/\n|\t/).forEach(function (l) { l = tidy(l); var b = l && !/https?:/i.test(l) && labelOf(l); if (b && b.key !== '_skip' && b.key !== '_header') k = b.key; }); return k; }
  function wantsUrl(name, before) { if (GENERIC.test(norm(name))) return true; var k = keyAt(before); return k === 'links' || k === 'subs'; }
  function addLinks(text, anchors) {
    var s = String(text || ''), at = 0, list = [];
    (anchors || []).forEach(function (a) {
      var u = unwrapUrl(String(a.url || '').trim()), p = list[list.length - 1]; if (!/^https?:\/\//i.test(u)) return;
      if (p && p.url === u && a.joined) p.text += a.text; else list.push({ text: String(a.text || ''), url: u });
    });
    list.forEach(function (a) {
      var flat = s.replace(/[\u00a0\u202f]/g, ' '), t = a.text.replace(/[\u00a0\u202f]/g, ' ').replace(/^\s+|\s+$/g, ''); if (!t) return;
      var i = flat.indexOf(t, at); if (i < 0) return;
      at = i + t.length;
      if (/https?:|www\.|\.(?:com|net|org|me|be)\//i.test(t) || s.indexOf(a.url) > -1 || !wantsUrl(t, s.slice(0, i))) return;
      s = s.slice(0, at) + ' ' + a.url + ' ' + s.slice(at).replace(/^ /, ''); at += a.url.length + 2;
    });
    return s;
  }
  function unMark(s) {
    if (s.indexOf('](') < 0) return s;
    return s.replace(/\[([^\]\n]*)\]\(\s*<?(https?:\/\/[^\s)>]+)>?\s*\)/g, function (all, name, url, i) {
      name = name.trim(); if (!name || /^https?:/i.test(name)) return url;
      return wantsUrl(name, s.slice(0, i)) ? name + ' ' + url : name;
    });
  }
  function decode(text) {
    return unMark(String(text || '').normalize('NFC').replace(/\r/g, '')).replace(/&#34;|&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&')
      .replace(/(^|[\s(])((?:www\.|m\.)?(?:youtube\.com|youtu\.be|x\.com|twitter\.com|instagram\.com|tiktok\.com|facebook\.com|fb\.watch|t\.me)\/\S+)/gi, '$1https://$2');
  }
  function tidy(l) { return l.replace(/[\u200b\u200e\u200f\u202a-\u202e\u2060-\u2069\ufeff]/g, '').replace(/[\u00a0\u2000-\u200a\u202f\u3000]/g, ' ').trim(); }
  function docLines(text) { return decode(text).split(/\n|\t/).map(tidy).filter(function (t) { return t && !STRAY_RE.test(t); }); }
  var VBLOCK = /^\s*#?\s*(?:ال)?(?:فيديو|مقطع)\s*(?:رقم\s*)?([0-9٠-٩]+)\s*[:：.\-–]?\s*(.*)$/;
  var U1 = /https?:\/\/[^\s<>"'،]+/i;
  function blockOut(L, starts, heads, from0, end) {
    var blocks = [];
    for (var h = 0; h < starts.length; h++) {
      var from = h ? starts[h] : from0, to = h + 1 < starts.length ? starts[h + 1] : end, b = { tc: heads ? VBLOCK.exec(L[starts[h]])[2].trim() : '', url: '', src: '', extra: [] }, wantName = false;
      if (heads && h === 0) from = starts[0];
      for (var i = from; i < to; i++) {
        if (heads && i === starts[h]) continue;
        var t = L[i].trim(); if (!t) continue;
        var lab = labelOf(t);
        if (lab && lab.key !== 'source' && !U1.test(t)) { if (h === starts.length - 1) { to = i; end = i; break; } continue; }
        if (U1.test(t) && !b.url) { b.url = t.match(U1)[0]; var rest = t.replace(U1, '').trim(); if (rest) b.extra.push(rest); continue; }
        var m = /^\s*(?:المصدر|مصدر|الحساب)\s*[:：]?\s*(.*)$/.exec(t);
        if (m) { if (m[1].trim()) b.src = m[1].trim(); else wantName = true; continue; }
        if (wantName && !b.src) { b.src = t; wantName = false; continue; }
        b.extra.push(t);
      }
      if (!b.url) return null;
      blocks.push(b);
    }
    var srcs = blocks.map(function (b) { return b.src; }), out = [];
    if (srcs.every(Boolean)) out.push('المصدر', srcs.join('\n'), '');
    out.push('الروابط'); blocks.forEach(function (b) { out.push(b.url); if (b.tc) out.push(b.tc); b.extra.forEach(function (x) { out.push(x); }); out.push(''); });
    return { out: out, end: end };
  }
  function videoBlocks(text) {
    var L = text.split(/\n|\t/).map(function (x) { return tidy(x) || ''; }), heads = [], i, r;
    for (i = 0; i < L.length; i++) if (VBLOCK.test(L[i])) heads.push(i);
    if (heads.length >= 2) { r = blockOut(L, heads, true, heads[0], L.length); return r ? L.slice(0, heads[0]).concat(r.out, L.slice(r.end)).join('\n') : text; }
    var li = -1; for (i = 0; i < L.length; i++) { var lb = L[i] && !U1.test(L[i]) && labelOf(L[i]); if (lb && lb.key === 'links') { li = i; break; } }
    if (li < 0) return text;
    var end = L.length, S = [], U = [];
    for (i = li + 1; i < L.length; i++) {
      var t = L[i]; if (!t) continue; var b = !U1.test(t) && labelOf(t);
      if (b && b.key !== 'source') { end = i; break; }
      if (b) S.push(i); else if (U1.test(t)) U.push(i);
    }
    if (!S.length || S.length !== U.length) return text;
    var srcFirst = S[0] < U[0], starts = srcFirst ? S : U;
    if (S.length < 2 && !srcFirst) return text;
    for (i = 0; i < S.length; i++) if (srcFirst ? !(S[i] < U[i] && (i + 1 >= S.length || U[i] < S[i + 1])) : !(U[i] < S[i] && (i + 1 >= U.length || S[i] < U[i + 1]))) return text;
    r = blockOut(L, starts, false, li + 1, end);
    return r ? L.slice(0, li).concat(r.out, L.slice(r.end)).join('\n') : text;
  }
  function startOnly(text, bound) {
    var L = text.split('\n'), RX = /^\s*((?:\d{1,2}:)?\d{1,2}:\d{2}(?:[\.:]\d{1,2})?)\s*[-–—:|]?\s+(.+)$/, it = [], run = [], best = [];
    var bad = function (r) { return TC_RE.test(r) || !/[\u0600-\u06FF]/.test(r) || /^(?:من\s+|إلى\s+|الى\s+|حتى\s+|لحد\s+)?(?:ال)?(?:نهاي[ةه]|آخر|اخر|كامل|كاملا)/.test(r); };
    L.forEach(function (l, i) {
      var c = l.replace(/[\u200b-\u200f\u202a-\u202e\u2066-\u2069\ufeff]/g, '').replace(/^[^\t]*\t(?=\s*(?:\d{1,2}:)?\d{1,2}:\d{2})/, ''), m = RX.exec(c); TC_RE.lastIndex = 0;
      var ok = m && !bad(m[2].trim()); TC_RE.lastIndex = 0;
      if (ok && (!run.length || tcToSec(m[1]) > run[run.length - 1].t)) run.push({ i: i, t: tcToSec(m[1]), x: m[2].trim() });
      else if (!c.trim() && run.length) return;
      else { if (run.length > best.length) best = run; run = ok ? [{ i: i, t: tcToSec(m[1]), x: m[2].trim() }] : []; }
    });
    if (run.length > best.length) best = run;
    if (best.length < 3) return text;
    var last = best[best.length - 1].t, hi = bound.out > last ? bound.out : 0;
    if (!hi) L.forEach(function (l) { var t = (l.match(TC_RE) || []).map(tcToSec); TC_RE.lastIndex = 0; if (t.length === 2 && t[1] > last && t[1] > t[0] && /^[\s\d:\.\-–—]*$|من|إلى|الى|حتى|لحد|يبدأ|ناخد/.test(l.replace(TC_RE, ''))) hi = Math.max(hi, t[1]); });
    var f = function (x) { var m = Math.floor(x / 60), r = Math.round((x - m * 60) * 100) / 100; return m + ':' + (r < 10 ? '0' : '') + r; }, at = {};
    best.forEach(function (b, k) { var e = k + 1 < best.length ? best[k + 1].t : hi || b.t + 3; at[b.i] = (k ? '' : 'الترجمة العربية\n') + f(b.t) + ' - ' + f(e) + '\n' + b.x; });
    return L.map(function (l, i) { return i in at ? at[i] : l; }).filter(function (l) { return !/^\s*(?:ملاحظ[ةه]\s*[:：]?\s*)?(?:ال)?تايم\s*كود\s+(?:هو\s+)?(?:ال)?بداي[ةه]\s+(?:كل\s+)?(?:ال)?ترجم[ةه]\s*$/.test(l); }).join('\n');
  }
  function parseDoc(text) {
    text = videoBlocks(decode(text));
    var bound = {};
    text = text.split('\n').filter(function (l) {
      var m = /^\s*(?:ال)?(بداي[ةه]|نهاي[ةه])\s*[:：\-–]?\s*((?:\d{1,2}:)?\d{1,2}:\d{2})\s*$/.exec(l.replace(/[\u200b-\u200f\u202a-\u202e\u2066-\u2069\ufeff]/g, ''));
      if (!m) return true; bound[/^ب/.test(m[1]) ? 'in' : 'out'] = tcToSec(m[2]); return false;
    }).join('\n');
    text = startOnly(text, bound);
    var raw = text.split(/\n|\t/);
    var lines = [], all = [];
    raw.forEach(function (l) {
      var t = tidy(l);
      if (!t) all.push(BLANK); else if (!STRAY_RE.test(t)) { lines.push(t); all.push(t); }
    });
    var photo = '', pKey = '', hasThumb = all.some(function (l) { var b = l !== BLANK && labelOf(l); return b && b.key === 'thumb'; });
    var nb = all.filter(function (x) { return x !== BLANK; }), lastLab = nb.length && labelOf(nb[nb.length - 1]);
    var footage = !lastLab && all.some(function (l, i) { var b = l !== BLANK && labelOf(l); if (!b || b.key !== 'links') return false; for (var j = i + 1; j < all.length; j++) { if (all[j] === BLANK) continue; if (labelOf(all[j])) return false; if (URL_RE.test(all[j])) { URL_RE.lastIndex = 0; return true; } } return false; });
    URL_RE.lastIndex = 0;
    function photoHead(l) { var c = l.search(COLON); return THUMB_PHOTO.indexOf(norm(c > 0 ? l.slice(0, c) : l)) >= 0; }
    all.some(function (l, i) {
      if (l === BLANK) return false;
      var lb = labelOf(l), c = l.search(COLON), own = photoHead(l); if (lb) pKey = lb.key;
      if (!own && !(lb && lb.key === 'thumb' && footage)) return false;
      var notes = own && pKey === 'notes', at = -1, u;
      for (var j = i; j < all.length && at < 0; j++) { if (j > i && all[j] !== BLANK && (labelOf(all[j]) || photoHead(all[j]))) break; u = all[j] === BLANK ? null : all[j].match(URL_RE); if (u && (PHOTO_RE.test(u[0]) || (own && XPHOTO_RE.test(u[0])))) at = j; else if (notes && j > i && all[j] !== BLANK) break; }
      if (at < 0) return false;
      photo = u[0];
      if (!notes) {
        all[at] = all[at].replace(photo, '').trim() || BLANK;
        if (own) { var r = all[i] === BLANK || c < 0 ? '' : all[i].slice(c + 1).trim(); all[i] = !hasThumb && r ? 'ثامبنيل: ' + r : BLANK; }
      }
      lines = lines.map(function (x) { return x.indexOf(photo) >= 0 ? x.replace(photo, '').trim() : x; }).filter(Boolean);
      return true;
    });
    var inKey = '';
    if (!all.some(function (l) { var b = l !== BLANK && labelOf(l); return b && b.key === 'thumb'; })) all.some(function (l, i) {
      var c = l.search(COLON), head = c > 0 ? l.slice(0, c) : l, rest = c > 0 ? l.slice(c + 1).trim() : '';
      var lb = l !== BLANK && labelOf(l); if (lb) inKey = lb.key;
      if (l === BLANK || inKey === 'notes' || THUMB_SHORT.indexOf(norm(head)) < 0) return false;
      var v = rest || all.slice(i + 1).filter(function (x) { return x !== BLANK; })[0] || '';
      if (!/[\u0621-\u064a]{2}/.test(v) || /https?:/.test(v) || (!rest && labelOf(v))) return false;
      all[i] = 'ثامبنيل: ' + rest; return true;
    });
    var segs = [], pre = [], cur = null, moved = [];
    all.forEach(function (l) {
      if (l === BLANK) { if (cur && cur.key === 'name' && cur.values.length) cur.values.push(l); return; }
      var lab = labelOf(l);
      if (lab && lab.key === '_header') { if (cur) cur.header = true; if (lab.rest && cur) cur.values.push(lab.rest); return; }
      if (cur && cur.key === 'notes' && !cur.values.length && norm(l) === 'عامه') return;
      if (lab) {
        cur = { key: lab.key, values: [], num: !!lab.num }; segs.push(cur);
        if (lab.hint) moved.push(lab.hint);
        if (lab.rest) cur.values.push(lab.rest);
        return;
      }
      if (cur && cur.key === 'subs' && /^\s*[-–—_]{1,3}\s*$/.test(l)) { cur = { key: 'notes', values: [], sep: true }; segs.push(cur); return; }
      if (cur) cur.values.push(l); else pre.push(l);
    });
    segs = segs.reduce(function (a, g) { if (g.key !== 'thumbtemp') return a.concat([g]); return a.concat([{ key: 'thumb', values: g.values.slice() }, { key: 'temp', values: g.values.slice() }]); }, []);
    var last = segs.length ? segs[segs.length - 1] : null;
    if (pre.length > 0 && last && last.values.length === 0 && !last.header) {
      var buckets = [pre].concat(segs.map(function (s) { return s.values; }));
      segs.forEach(function (s, i) { s.values = buckets[i]; });
    }
    var out = { links: [], clips: [], source: '', temp: '', location: '', fixed: '', date: '', title: '', notes: '', thumb: '', caption: '', youtube: '', tempLines: [], fixedLines: [], speakers: [], name: '', nameTitle: '', subs: [] };
    var linkLines = [], subLines = [], locs = [], FIELD_AR = { source: 'المصدر', temp: 'المؤقت', fixed: 'المثبت', headline: 'العنوان', location: 'الموقع', date: 'التاريخ', locdate: 'الموقع والتاريخ', name: 'الاسم' };
    segs.forEach(function (s) {
      if (s.key === '_skip') return;
      if (s.key === 'links' || s.key === 'subs' || s.key === 'notes') s.values = s.values.map(tcText);
      if (FIELD_AR[s.key]) s.values = s.values.filter(function (v) { if (v === BLANK || !isNote(v)) return true; moved.push((/مصدر|صوت|سطر/.test(v) ? '' : FIELD_AR[s.key] + ': ') + v); return false; });
      if (s.key === 'subs') { subLines = subLines.concat(s.values); return; }
      if (s.key === 'name') {
        var nv = s.values.filter(function (v) { return v !== BLANK; }).map(cleanLine).filter(Boolean), many = parseSpeakers(s.values);
        if (!out.name && many.length) { out.speakers = many; out.name = many[0].name; out.nameTitle = many[0].title; }
        else if (!out.name && nv.length) { out.name = nv[0]; out.nameTitle = nv.slice(1).join(' '); }
        return;
      }
      if (s.key === 'links') { linkLines = linkLines.concat(s.values); return; }
      if (s.key === 'title') { var tv = s.values.filter(function (v) { return v !== BLANK; }).map(cleanLine).filter(Boolean); if (tv.length && !out.name) { out.name = tv[0]; out.nameTitle = tv.slice(1).join(' '); out.nameFromTitle = true; } }
      var vals = s.values.map(cleanLine).filter(Boolean);
      var nonUrl = vals.filter(function (v) { return !/https?:|t\.me\//i.test(v); });
      if (s.key === 'source' && nonUrl.length > 1 && !out.source) out.sourceList = nonUrl.slice();
      if (s.key === 'source') (out.sourceAll = out.sourceAll || []).push.apply(out.sourceAll, vals.filter(function (v) { return !/https?:|t\.me\//i.test(v); }));
      if (s.num) { var nk = s.key === 'source' ? 'srcNum' : 'locNum', no = out[nk] = out[nk] || { labels: 0, vals: [] }; no.labels++; no.vals = no.vals.concat(nonUrl); if (s.key === 'location') return; }
      if (s.key === 'date') {
        var d = vals.filter(looksLikeDate)[0] || vals.filter(function (v) { return !/^\s*(?:\d{1,2}:)?\d{1,2}:\d{2}\s*$/.test(v); })[0] || '';
        if (!out.date) out.date = d;
        return;
      }
      if (s.key === 'locdate') {
        vals.forEach(function (v) {
          var m = looksLikeDate(v) ? v.match(/\d{1,2}\s*[^\d\s]+\s*(?:\d{4})?|\d{1,2}[\/.-]\d{1,2}[\/.-]\d{2,4}/) : null, loc = v;
          if (m) { if (!out.date) out.date = m[0].trim(); loc = v.replace(m[0], ''); }
          loc = loc.replace(/^[\s\-–—،,|]+|[\s\-–—،,|]+$/g, '');
          if (loc) locs.push(loc);
        });
        if (!out.location) out.location = locs.join(' - ');
        return;
      }
      if (s.key === 'thumb') {
        var tj = vals.join('\n'), tm = tj.match(/(كلم(?:ه|ة|تان|تين|ات)|\d+\s*كلم\S*)\s*(?:لكل|في|ف)\s*سطر/);
        if (tm) { out.thumbNote = tm[0].replace(/\s+/g, ' '); vals = tj.replace(tm[0], '').split('\n').map(function (x) { return x.trim(); }).filter(Boolean); }
      }
      if ((s.key === 'temp' || s.key === 'fixed') && vals.length && !out[s.key]) out[s.key + 'Lines'] = vals.slice();
      if (s.key === 'thumb' && vals.length > 1 && !out.thumb) out.thumbLines = vals.slice();
      var v = vals.join(s.key === 'notes' || s.key === 'caption' ? '\n' : ' ').trim();
      if (v && !out[s.key]) out[s.key] = v; else if (v && s.sep) out.notes += '\n' + v;
    });
    var ns = !out.name && !out.speakers.length && notesSpeaker(out.notes);
    if (ns) { out.name = ns.name; out.nameTitle = ns.title; out.notes = ns.rest; out.nameFromNotes = true;
      var lastW = norm(ns.name).split(' ').pop(); out.nameSeen = norm([out.caption, out.fixed, out.temp, out.headline, out.thumb, out.youtube].join(' ')).indexOf(lastW) > -1; }
    if (out.headline && !out.temp && !out.fixed) out.temp = out.headline;
    delete out.headline;
    out.subs = parseSubs(subLines);
    var inLinks = false;
    var instr = [], side = null;
    var SIDE = /^(?:(?:ال)?(?:فيديو|فيديوهات|مقطع|مقاطع)\s+)?(?:(?:الذي|اللي|الي)\s+)?(?:على|علي|ع|في)\s+(?:ال)?(يمين|يسار|شمال)\s+(?:ثم|وبعده|وبعدين|بعدين|و|وبعدها)\s*(?:(?:على|علي|ع)\s+)?(?:ال)?(يمين|يسار|شمال)(?:\s+(كامل|كاملا|كاملاً|كاملين|كلهم|كله|بالكامل))?$/;
    linkLines = linkLines.map(function (l) {
      var sm = l !== BLANK && SIDE.exec(norm(String(l).trim().replace(/[.،,]+$/, '')));
      if (sm && sm[1] !== sm[2]) { side = { first: sm[1] === 'يمين' ? 'right' : 'left', whole: !!sm[3] }; instr.push(String(l).trim()); return BLANK; }
      return l;
    });
    linkLines = linkLines.map(function (l) {
      if (l === BLANK || /https?:\/\//i.test(l) || (l.match(TC_RE) || []).length) return l;
      var parts = String(l).trim().replace(/[.،,]+$/, '').split(/\s+و(?=\S)|\s*[،,]\s*|\s+(?=مع\s)/).map(function (x) { return x.trim(); }).filter(Boolean);
      var BARE = /^(?:ال)?فيديو(?:\s+(?:كله|كامل|كاملا|كاملاً))?$/;
      if (parts.length > 1 && parts.some(isNote)) parts = parts.map(function (x) { return BARE.test(norm(x)) ? 'كامل' : x; });
      if (parts.length < 1 || !parts.every(function (x) { return WHOLE_RE.test(x) || isNote(x); }) || !parts.some(isNote)) return l;
      parts.filter(isNote).forEach(function (x) { instr.push(x); });
      var wh = parts.filter(function (x) { return WHOLE_RE.test(x); });
      return wh.length ? wh[0] : BLANK;
    }).filter(function (l, i, a) { return l !== BLANK || (i && a[i - 1] !== BLANK); });
    if (instr.length) out.notes = (out.notes ? out.notes + '\n' : '') + instr.join('\n');
    var textual = linkLines.filter(function (l) { return l !== BLANK && String(l).trim() && !/https?:\/\//i.test(l) && !(l.match(TC_RE) || []).length && !localFile(l); });
    if (!out.subs.length && linkLines.length && textual.length) {
      var lb = parseSubs(linkLines, true);
      if (lb.some(function (x) { return x.lines.length; })) {
        out.subs = lb.filter(function (x) { return x.lines.length; });
        inLinks = true;
        linkLines = linkLines.filter(function (l) { return /https?:\/\//i.test(l) || (l.match(TC_RE) || []).length; });
        out.subs.forEach(function (x) { x.rangeIndex = x.order; });
        out.blockNotes = lb.filter(function (x) { return x.notes.length; }).map(function (x) { return x.notes.join(' · '); });
      }
    }
    var guessed = false, spk = out.speakers.length ? out.speakers : (out.name ? [{ name: out.name, title: out.nameTitle }] : []);
    if (out.subs.length && spk.length) {
      var split = splitBySpeaker(out.subs, spk);
      guessed = split.some(function (x) { return x.guess; });
      split.forEach(function (x) { if (!guessed && inLinks && x.tcBlock !== undefined) x.rangeIndex = x.tcBlock; delete x.tcBlock; });
      out.subs = split;
    }
    out.clips = parseClips(linkLines.length ? linkLines : lines.map(tcText).filter(function (l) { return subLines.indexOf(l) < 0; }), !out.subs.length);
    var notesTC = out.notes, hk = /(^|\n)\s*(?:ال)?(?:هوك|hook)\s*[:：\-–]?\s*\n?\s*([^\n]*)/i.exec(out.notes);
    if (hk) { var ht = (hk[2].match(TC_RE) || []).map(tcToSec); if (ht.length === 2 && ht[1] > ht[0]) { out.hook = { in: ht[0], out: ht[1] }; notesTC = out.notes.replace(hk[0], hk[1]); } }
    if (out.clips.length === 1 && !out.clips[0].ranges.length && !(out.hook && (subLines.join('\n').match(TC_RE) || []).length)) {
      var nr = pairRanges((notesTC.match(TC_RE) || []).map(tcToSec));
      if (!nr.length && out.subs.length) nr = mergeRanges(out.subs.map(function (x) { return { in: x.in, out: x.out }; }));
      out.clips[0].ranges = nr;
    }
    if (out.clips.length > 1) notesPerLink(out.notes, out.clips.length).forEach(function (n) {
      var c = out.clips[n.link];
      if (!c.ranges.length) c.ranges = n.ranges;
      if (n.whole) c.whole = true;
      if (n.note) c.note = n.note;
    });
    if (side && out.clips.length === 1) { out.clips[0].mediaOrder = side.first; if (side.whole && !out.clips[0].ranges.length) out.clips[0].whole = true; }
    if (!out.subs.length && subLines.length && out.clips.length) {
      var open = out.clips.filter(function (c) { return !c.ranges.length && !c.whole; });
      var tr = pairRanges((subLines.join('\n').match(TC_RE) || []).map(tcToSec));
      if (!tr.length) { if (subLines.some(function (l) { return WHOLE_RE.test(l); })) open.forEach(function (c) { c.whole = true; }); }
      else if (out.clips.length === 1) { if (open.length) open[0].ranges = tr; }
      else {
        var per = notesPerLink(subLines.join('\n'), out.clips.length);
        if (per.length) per.forEach(function (n) { var c = out.clips[n.link]; if (!c.ranges.length) c.ranges = n.ranges; if (n.whole) c.whole = true; if (n.note) c.note = n.note; });
        else if (tr.length === out.clips.length && open.length === tr.length) open.forEach(function (c, i) { c.ranges = [tr[i]]; });
        else {
          var ent = [], cur = [];
          subLines.forEach(function (l) { if (l === BLANK || !String(l).trim()) { if (cur.length) ent.push(cur); cur = []; } else cur.push(l); }); if (cur.length) ent.push(cur);
          if (ent.length !== out.clips.length) ent = subLines.filter(function (l) { return l !== BLANK && String(l).trim(); }).map(function (l) { return [l]; });
          var WH = /^(?:(?:ال)?فيديو\s+)?(?:(?:ال)?(?:اول|ثاني|تاني|ثالث|تالت|رابع|خامس)\s+)?(?:كامل|كاملا|كله|كل)(?:\s+(?:ال)?فيديو)?(?:\s+(?:ال)?(?:اول|ثاني|تاني|ثالث|تالت|رابع|خامس))?$/;
          var plan = ent.length === out.clips.length ? ent.map(function (e, i) {
            var t = (e.join(' ').match(TC_RE) || []).map(tcToSec), w = e.join(' ').replace(TC_RE, ' ').replace(/[\s\-–—:]+/g, ' ').trim(), n = norm(w), m = n.match(/(اول|ثاني|تاني|ثالث|تالت|رابع|خامس)/);
            if (m && ORD.indexOf(m[1].replace('تاني', 'ثاني').replace('تالت', 'ثالث')) !== i) return null;
            if (t.length) { var r = pairRanges(t); return r.length * 2 === t.length && (!w || /^(?:من|الى|لحد|حتى|-)?$/.test(n)) ? { ranges: r } : null; }
            return WH.test(n) || WHOLE_RE.test(w) ? { whole: true } : null;
          }) : [];
          if (plan.length && plan.every(Boolean)) plan.forEach(function (x, i) { var c = out.clips[i]; if (c.ranges.length || c.whole) return; if (x.whole) c.whole = true; else c.ranges = x.ranges; });
        }
      }
    }
    if (guessed && out.clips.length === 1) {
      out.subs.forEach(function (x, i) { x.order = i; if (inLinks) x.rangeIndex = i; });
      out.clips[0].ranges = out.subs.map(function (x) { return { in: x.in, out: x.out }; });
    }
    var seen = {};
    (text.match(URL_RE) || []).forEach(function (u) {
      u = u.replace(/[\.,؛;\)\]]+$/, '');
      if (/docs\.google\.com|drive\.google\.com/i.test(u) || (photo && photo.indexOf(u) === 0)) return;
      if (!seen[u]) { seen[u] = 1; out.links.push(u); }
    });
    out.links.forEach(function (u) {
      if (!out.clips.some(function (c) { return c.url === u; })) out.clips.push({ url: u, ranges: [] });
    });
    var paths = []; lines.forEach(function (l) { var m = LOCAL_RE.exec(l); if (m && paths.indexOf(m[1].trim()) < 0) paths.push(m[1].trim()); });
    paths.forEach(function (p) {
      var c = out.clips.filter(function (x) { return x.file && (x.file === p || base(x.file) === base(p)); })[0];
      var web = out.clips.filter(function (x) { return x.url && !x.file; });
      if (c) c.file = p;
      else if (out.clips.length === 1 && web.length === 1 && paths.length === 1) web[0].file = p;
      else if (!web.length) out.clips.push({ url: '', file: p, ranges: [] });
    });
    var onlyF = out.clips.filter(function (x) { return x.file && !x.url; }), onlyW = out.clips.filter(function (x) { return x.url && !x.file; });
    if (paths.length && onlyF.length === 1 && onlyW.length === 1 && out.clips.length === 2) {
      var fw = onlyW[0], ff = onlyF[0]; if (!ff.ranges.length && fw.ranges.length) ff.ranges = fw.ranges; ['whole', 'note', 'tcWarn', 'source', 'srcOff', 'mediaOrder'].forEach(function (k) { if (fw[k] && !ff[k]) ff[k] = fw[k]; }); ff.web = fw.url; out.clips = [ff];
    }
    if (paths.length) out.notes = out.notes.split('\n').filter(function (l) { return !LOCAL_RE.test(l) && !/^\s*(حملتلك|حملت لك|نزلتلك|الفيديو متحمل|الملف)\s*(ال)?(فيديو|ملف)?\s*(هنا|في)?\s*:?\s*$/.test(l); }).join('\n').trim();
    var sl = out.sourceList, sa = out.sourceAll; delete out.sourceList; delete out.sourceAll;
    if (!sl && sa && sa.length > 1) sl = sa;
    var sn = out.srcNum, ln = out.locNum; delete out.srcNum; delete out.locNum;
    if (sn && sn.vals.length > 1 && sn.vals.length === sn.labels) {
      out.source = sn.vals[0]; sl = null;
      if (sn.vals.length === out.clips.length) out.clips.forEach(function (c, i) { c.source = sn.vals[i]; });
      else out.numWarn = 'source';
    } else if (sn && sn.labels > 1 && sn.vals.length) out.numWarn = 'source';
    if (ln && ln.vals.length && !out.location) {
      out.location = ln.vals.length > 1 && ln.vals.length !== ln.labels ? ln.vals.join(' ') : ln.vals[0];
      if (ln.vals.length > 1 && ln.vals.length === ln.labels && ln.vals.length === out.clips.length) out.clips.forEach(function (c, i) { c.location = ln.vals[i]; });
      else if (ln.labels > 1) { out.numWarn = out.numWarn || 'location'; if (ln.vals.length === ln.labels) out.locations = ln.vals; }
    }
    if (sl && sl.length === out.clips.length && sl.every(function (x) { return !/\s/.test(x.replace(/^@+/, '')) && !/https?:/i.test(x); })) {
      out.clips.forEach(function (c, i) { c.source = sl[i]; });
      out.source = sl[0];
    }
    if (!out.source) { var h = text.match(/(^|\s)@[A-Za-z0-9_.]{2,}/); if (h) out.source = h[0].trim(); }
    if (!out.date) { var dl = lines.filter(looksLikeDate)[0]; if (dl) out.date = dl; }
    if (out.source && /^https?:/i.test(out.source)) out.source = '';
    var im = ICON_LINE.exec(out.source);
    var ic = im && im.index > 0 ? iconOf(im[2]) : ''; if (ic) { out.source = out.source.slice(0, im.index).trim(); out.sourceIcon = ic; }
    var span = /\s+(?:(?:ال)?مصدر\s+)?(?:على|علي|في|ع)\s+(?:طول|طوال|كل|كامل|مدة|مده)\s+(?:ال)?(?:فيديو|فيديوهات|مقطع|تقرير)(?=\s|$).*$/.exec(out.source);
    if (span && span.index > 0) { moved.push('المصدر: ' + span[0].trim()); out.source = out.source.slice(0, span.index).trim(); }
    var w = out.source.split(/\s+/);
    for (var wi = 1; wi < w.length; wi++) if (isNote(w.slice(wi).join(' '))) { var tail = w.slice(wi).join(' '); moved.push((/مصدر|صوت/.test(tail) ? '' : 'المصدر: ') + tail); out.source = w.slice(0, wi).join(' '); break; }
    if (moved.length) out.notes = (out.notes ? out.notes + '\n' : '') + moved.join('\n');
    out.source = out.source.replace(URL_RE, '').trim();
    if (out.location && looksLikeDate(out.location) && !out.location.replace(/\d{1,2}\s*[^\d\s]+\s*(?:\d{4})?|\d{1,2}[\/.-]\d{1,2}[\/.-]\d{2,4}/, '').replace(/[\s\-–—،,|]+/g, '')) { if (!out.date) out.date = out.location; out.location = ''; }
    if (out.clips.length === 1 && (bound['in'] !== undefined || bound.out !== undefined)) {
      var c0 = out.clips[0], r0 = c0.ranges.length ? c0.ranges : [{ in: bound['in'] || 0, out: bound.out }];
      var lo = bound['in'] !== undefined ? bound['in'] : r0[0]['in'], hi = bound.out !== undefined ? bound.out : r0[r0.length - 1].out;
      if (hi > lo) { c0.ranges = [{ in: lo, out: hi }]; delete c0.tcWarn; }
    }
    else if (out.clips.length === 1 && out.subs.length) {
      var nr1 = pairRanges((String(out.notes || '').match(TC_RE) || []).map(tcToSec)), sl = Math.min.apply(null, out.subs.map(function (x) { return x['in']; })), sh = Math.max.apply(null, out.subs.map(function (x) { return x.out; }));
      if (nr1.length === 1 && nr1[0]['in'] <= sl + 0.01 && nr1[0].out >= sh - 0.01 && nr1[0].out > nr1[0]['in']) { out.clips[0].ranges = nr1; delete out.clips[0].tcWarn; }
    }
    if (photo) out.thumbPhoto = photo;
    if (out.clips.length > 1 && out.source && (!sa || sa.length <= 1) && out.clips.every(function (c) { return !c.source; })) {
      var hk = function (x) { return String(cleanHandle(x) || '').toLowerCase().replace(/[\s_.@-]/g, ''); }, sk = hk(out.source);
      var hs = out.clips.map(function (c) { var m = HANDLE_URL.exec(c.url || ''); return m ? (m[1] || m[2] || m[3] || m[4] || '') : ''; });
      if (hs.some(function (h) { return h && hk(h) !== sk; }) && hs.some(function (h) { return !h || hk(h) === sk; }))
        out.clips.forEach(function (c, i) { if (hs[i] && hk(hs[i]) !== sk) c.srcOff = true; else c.source = out.source; });
    }
    if (out.name || (out.speakers && out.speakers.length)) {
      var hl = out.subs.filter(function (x) { return x.notes.some(function (n) { return /بخط\s*(?:عريض|كبير)|ها[يى]?لا[يى]?ت|highlight/i.test(n); }); })[0];
      if (hl && hl.lines.length) out.boldHL = { in: hl.in, out: hl.out, lines: hl.lines.slice(), order: hl.order };
    }
    return out;
  }
  var HANDLE_URL = /(?:x|twitter)\.com\/(\w+)\/status|instagram\.com\/(?!p\/|reel\/|reels\/|stories\/|share\/)([\w.]+)|tiktok\.com\/@([\w.]+)|t\.me\/(?!c\/|s\/)(\w+)/i;
  var ICON_LINE = /(^|\s)(?:لوجو|لوغو|علامة|علامه|أيقونة|ايقونة|ايقونه|إيقونة|شعار|أيكون|ايكون)\s+(.+)$/;
  var ICON_WORDS = [[/تيك ?توك|tiktok/i, 'TikTok'], [/فيس ?بوك|فيسبوك|facebook/i, 'FaceBook'], [/انستا|انستجرام|انستغرام|instagram/i, 'Instagram'], [/يوتيوب|youtube/i, 'Youtube'],
    [/تليجرام|تلغرام|تيليجرام|telegram/i, 'Telegram'], [/ثريدز|threads/i, 'Threads'], [/تروث|truth/i, 'Truth Social'], [/تويتر|(^|\s)اكس($|\s)|(^|\s)x($|\s)|twitter/i, 'Twitter X'],
    [/ذكاء|(^|\s)ai($|\s)/i, 'Ai'], [/واتس|whatsapp|كاميرا|كاميره|فيديو|video/i, 'Video'], [/صورة|صوره|photo/i, 'Photo']];
  function iconOf(t) { t = norm(t); for (var i = 0; i < ICON_WORDS.length; i++) if (ICON_WORDS[i][0].test(t)) return ICON_WORDS[i][1]; return ''; }
  var SOURCE_ICONS = ['Ai', 'Video', 'Photo', 'FaceBook', 'Twitter X', 'Instagram', 'TikTok', 'Youtube', 'Telegram', 'Truth Social', 'Threads'];
  function platformOf(url) {
    var u = String(url || '').toLowerCase();
    if (/instagram\.com|instagr\.am/.test(u)) return 'Instagram';
    if (/(^|\/\/|\.)(x|twitter)\.com/.test(u)) return 'Twitter X';
    if (/tiktok\.com/.test(u)) return 'TikTok';
    if (/youtube\.com|youtu\.be/.test(u)) return 'Youtube';
    if (/t\.me\/|telegram\.(me|org)/.test(u)) return 'Telegram';
    if (/facebook\.com|fb\.watch|fb\.com/.test(u)) return 'FaceBook';
    if (/truthsocial\.com/.test(u)) return 'Truth Social';
    if (/threads\.(net|com)/.test(u)) return 'Threads';
    return 'Video';
  }
  function isManualLink(url) {
    return /reuters|reutersconnect|apnews|newsroom\.ap\.org|afp\.com|aljazeera\.net\/?$/i.test(String(url));
  }
  function agencyId(url) {
    var u = String(url || '').split(/[?#]/)[0].replace(/\/+$/, ''), m = u.match(/doc\.afp\.com\/([A-Za-z0-9]{6,})$/i);
    if (m) return m[1].toUpperCase();
    if (!/reutersconnect\.com/i.test(u)) return '';
    try { m = atob(decodeURIComponent(u.split('/').pop())).match(/newsml_[A-Za-z]*(\d{9,}RP\d+)/i); } catch (e) { m = null; }
    return m ? m[1].toUpperCase() : '';
  }
  function matchFile(url, files) {
    var id = agencyId(url);
    return id ? files.filter(function (f) { return String(f).split(/[\\\/]/).pop().toUpperCase().indexOf(id) > -1; }) : [];
  }
  function cleanHandle(s) {
    s = String(s || '').trim();
    s = s.split(/[\n،,]+/)[0].trim();
    return s.replace(/^@+/, '').trim();
  }
  var EXTRA_AG = 'الصحافة الفرنسية, اسوشيتد برس, أسوشيتد برس, Associated Press';
  var AGENCIES = 'Reuters, رويترز, Anadolu, الأناضول, الاناضول, AA, AFP, فرانس برس, أ ف ب';
  function isAgency(source, list) {
    var s = norm(source), words = s.split(/[^a-z0-9_\u0621-\u064a]+/);
    if (!s) return false;
    return (String(list === undefined ? AGENCIES : list) + ',' + EXTRA_AG).split(/[,،\n]+/).map(norm).filter(Boolean).some(function (a) {
      return a.length <= 3 ? words.indexOf(a) > -1 : s.indexOf(a) > -1;
    });
  }
  var api = { AGENCIES: AGENCIES, isAgency: isAgency, docLines: docLines, addLinks: addLinks, labelOf: labelOf, cleanLine: cleanLine, TC_RE: TC_RE, WHOLE_RE: WHOLE_RE, tcToSec: tcToSec, parseDoc: parseDoc, platformOf: platformOf, isManualLink: isManualLink, agencyId: agencyId, matchFile: matchFile, cleanHandle: cleanHandle, SOURCE_ICONS: SOURCE_ICONS, norm: norm, setUserLabels: setUserLabels, USER_KEYS: USER_KEYS };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.AJParser = api;
})(typeof window !== 'undefined' ? window : this);
