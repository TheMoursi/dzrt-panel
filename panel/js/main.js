/* DZRT - AJA 1.0.6 */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var qa = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };
  var P = window.AJParser, S = window.AJSplitter, D = window.AJDownloader, H = window.AJHost;
  var DEFAULTS = {
    ytdlp: '', browser: window.AJPlat && window.AJPlat.win ? '' : 'chrome', outDir: '',
    capTemp: 24, capFixed: 24, agencies: P.AGENCIES, template: '', newSeq: true, preset: '', exportDir: '', autoStart: false, autoExport: false,
    titleTrack: 6, sourceTrack: 7, dateTrack: 8,
    dropdownBase: 0, music: 'always', referral: true, blurMode: 'track1',
    extendTracks: [3, 4, 5, 6, 7, 8, 9],
    capSub: 32, subStyle: 'AJ_30 White', infoLocIdx: 0, dateIconIdx: 1, modes: {}, aiReview: true, geminiKey: '', geminiModel: 'gemini-3.5-flash', tmplBin: 'سيكونس'
  };
  var cfg = Object.assign({}, DEFAULTS, (function () { try { return JSON.parse(localStorage.getItem('ajraw.cfg') || '{}') || {}; } catch (e) { return {}; } })());
  if (cfg.agencies === 'Reuters, رويترز, Anadolu, الأناضول, الاناضول, AA') cfg.agencies = P.AGENCIES;
  function hostCfg() { var c = Object.assign({}, cfg); delete c.geminiKey; return c; }
  function saveCfg() { localStorage.setItem('ajraw.cfg', JSON.stringify(cfg)); }
  if (!cfg.geminiModel || cfg.geminiModel === 'gemini-2.5-flash') { cfg.geminiModel = DEFAULTS.geminiModel; saveCfg(); }
  window.DZGem = {
    isModelErr: function (msg) { return /no longer available|not found|is not supported|deprecated|unknown model/i.test(String(msg || '')); },
    newest: function (https, key) {
      return new Promise(function (resolve, reject) {
        https.get({ hostname: 'generativelanguage.googleapis.com', path: '/v1beta/models?pageSize=200', headers: { 'x-goog-api-key': key } }, function (res) {
          var d = ''; res.setEncoding('utf8'); res.on('data', function (x) { d += x; });
          res.on('end', function () {
            try {
              var best = null, bv = -1;
              (JSON.parse(d).models || []).forEach(function (m) {
                var n = String(m.name).replace('models/', ''), mm = n.match(/^gemini-(\d+(?:\.\d+)?)-flash(-lite)?$/);
                if (!mm || (m.supportedGenerationMethods || []).indexOf('generateContent') < 0) return;
                var v = parseFloat(mm[1]) * 10 + (mm[2] ? 0 : 1);
                if (v > bv) { bv = v; best = n; }
              });
              best ? resolve(best) : reject(new Error('مفيش موديل Gemini متاح للمفتاح ده'));
            } catch (e) { reject(new Error('مقدرتش أجيب لستة موديلات Gemini')); }
          });
        }).on('error', reject);
      });
    },
    setModel: function (name) { cfg.geminiModel = name; saveCfg(); try { $('sGeminiModel').value = name; } catch (e) {} }
  };
  function loadSettingsUI() {
    $('sYtdlp').value = cfg.ytdlp; $('sBrowser').value = cfg.browser; $('sOut').value = cfg.outDir;
    $('sCapTemp').value = cfg.capTemp; $('sCapFixed').value = cfg.capFixed; $('sAgencies').value = cfg.agencies; if ($('sMusic')) $('sMusic').value = cfg.music || 'always'; if ($('sReferral')) $('sReferral').checked = cfg.referral !== false;
    $('sTitleTrack').value = cfg.titleTrack; $('sSourceTrack').value = cfg.sourceTrack; $('sDateTrack').value = cfg.dateTrack;
    $('sBase').value = cfg.dropdownBase;
    $('sDownie').value = cfg.downieDir || ''; $('sPreset').value = cfg.preset; $('sExportDir').value = cfg.exportDir; $('sAutoStart').checked = cfg.autoStart;
    $('optNewSeq').checked = cfg.newSeq; cfg.autoExport = false; $('optAutoExport').checked = false;
    $('sInfoLoc').value = cfg.infoLocIdx; $('sDateIcon').value = cfg.dateIconIdx;
    $('sCapSub').value = cfg.capSub; $('sSubStyle').value = cfg.subStyle; $('sGeminiKey').value = cfg.geminiKey; $('sGeminiModel').value = cfg.geminiModel; $('sAiReview').checked = cfg.aiReview !== false; $('sTmplBin').value = cfg.tmplBin;
    $('btnAiSplit').classList.toggle('hidden', !cfg.geminiKey);
  }
  function saveSettings(auto) {
    var before = [cfg.capTemp, cfg.capFixed, cfg.capSub].join();
    cfg.ytdlp = $('sYtdlp').value.trim(); cfg.browser = $('sBrowser').value; cfg.outDir = $('sOut').value.trim();
    cfg.capTemp = Math.max(8, Math.round(+$('sCapTemp').value)) || DEFAULTS.capTemp; cfg.capFixed = Math.max(8, Math.round(+$('sCapFixed').value)) || DEFAULTS.capFixed;
    cfg.agencies = $('sAgencies').value.trim(); if ($('sMusic')) cfg.music = $('sMusic').value; if ($('sReferral')) cfg.referral = $('sReferral').checked;
    var tr = function (id, d) { var v = Math.round(+$(id).value); return v >= 1 ? v : d; };
    cfg.titleTrack = tr('sTitleTrack', 6); cfg.sourceTrack = tr('sSourceTrack', 7); cfg.dateTrack = tr('sDateTrack', 8);
    cfg.dropdownBase = +$('sBase').value === 1 ? 1 : 0;
    cfg.downieDir = $('sDownie').value.trim(); cfg.preset = $('sPreset').value.trim(); cfg.exportDir = $('sExportDir').value.trim(); cfg.autoStart = $('sAutoStart').checked;
    cfg.infoLocIdx = $('sInfoLoc').value === '' ? DEFAULTS.infoLocIdx : +$('sInfoLoc').value;
    cfg.dateIconIdx = $('sDateIcon').value === '' ? DEFAULTS.dateIconIdx : +$('sDateIcon').value;
    cfg.capSub = Math.max(8, Math.round(+$('sCapSub').value)) || DEFAULTS.capSub; cfg.subStyle = $('sSubStyle').value.trim() || DEFAULTS.subStyle;
    cfg.aiReview = $('sAiReview').checked; cfg.geminiKey = $('sGeminiKey').value.trim(); cfg.geminiModel = $('sGeminiModel').value.trim() || DEFAULTS.geminiModel;
    var binChanged = cfg.tmplBin !== ($('sTmplBin').value.trim() || DEFAULTS.tmplBin); cfg.tmplBin = $('sTmplBin').value.trim() || DEFAULTS.tmplBin;
    $('btnAiSplit').classList.toggle('hidden', !cfg.geminiKey);
    saveCfg();
    if (!auto) { status('الإعدادات اتحفظت', 'ok'); renderAll(); rebuildCaps(); if (binChanged) loadSeqs(); return; }
    if ([cfg.capTemp, cfg.capFixed, cfg.capSub].join() !== before) { renderAll(); rebuildCaps(); }
    renderPreview();
    if (binChanged) loadSeqs();
    loadSettingsUI();
  }
  $('btnSave').onclick = function () { saveSettings(false); };
  var RESET_KEYS = ['capTemp', 'capFixed', 'titleTrack', 'sourceTrack', 'dateTrack', 'dropdownBase', 'infoLocIdx', 'dateIconIdx', 'tmplBin'];
  window.AJRawSettings = {
    cfg: cfg, store: saveCfg, save: function () { saveSettings(true); },
    reset: function () { RESET_KEYS.forEach(function (k) { cfg[k] = DEFAULTS[k]; }); loadSettingsUI(); saveSettings(true); }
  };
  var PREFIX = [['✅', 'ok'], ['⚠️', 'warn'], ['⛔', 'off'], ['❌', 'err'], ['⏳', 'run'], ['✋', 'warn'], ['↔️', 'ok'], ['📁', ''], ['■', '']];
  function log(s, mono) {
    s = String(s); var cls = '';
    for (var i = 0; i < PREFIX.length; i++) if (s.indexOf(PREFIX[i][0]) === 0) { cls = PREFIX[i][1]; s = s.slice(PREFIX[i][0].length).trim(); break; }
    var d = document.createElement('div'); d.className = cls + (mono ? ' mono' : ''); d.textContent = s;
    var el = $('log'); el.appendChild(d); el.scrollTop = el.scrollHeight;
  }
  function clearLog() { $('log').innerHTML = ''; }
  function status(text, cls) { var s = $('status'); s.textContent = text; s.className = 'status ' + (cls || ''); }
  var step = 1, done = {};
  var NEXT_LABEL = { 1: 'اقرأ الملف', 2: 'التالي', 3: 'طبّق على التايم لاين', 4: 'نزّل وحط على V1', 5: 'اعمل الثامب', settings: 'رجوع للخطوات' };
  function nextLabel(n) { return n === 4 && done[4] ? 'للثامب' : NEXT_LABEL[n]; }
  function fin4() {
    done[4] = true; $('btnNewVideo').classList.add('ready'); log('🎬 خلصت. لو عندك فيديو تاني دوس "فيديو جديد".');
    var bad = state.links.filter(function (l) { return !(l.local || l.status === 'ok' || (l.files && l.files.length)); }).length;
    if (bad) { if (step === 4) go(4); return status('الفيديوهات على V1، بس ' + bad + ' لينك منزلش. نزّله وضيفه، أو دوس "للثامب"', 'warn'); }
    if (step === 4) go(5);
  }
  function go(n) {
    step = n;
    qa('.step').forEach(function (s) { s.classList.toggle('hidden', s.getAttribute('data-step') !== String(n)); });
    qa('#steps button').forEach(function (b) {
      var k = +b.getAttribute('data-step');
      b.classList.toggle('on', k === n);
      var passed = !!done[k] || (typeof n === 'number' && k < n) || [1, 2, 3, 4, 5].some(function (j) { return j > k && done[j]; });
      b.classList.toggle('done', passed && k !== n);
      b.classList.toggle('inL', typeof n === 'number' && k > 1 && k <= n);
      b.classList.toggle('outL', typeof n === 'number' && k < n);
    });
    $('btnGear').classList.toggle('on', n === 'settings');
    $('btnBack').classList.toggle('hidden', n === 1 || n === 'settings');
    $('btnNext').querySelector('.t').textContent = nextLabel(n);
    $('btnRedl').classList.toggle('hidden', !(n === 4 && done[4]));
    document.querySelector('main').scrollTop = 0;
    if (n === 5 && window.AJTh && AJTh.show) AJTh.show();
    if (window.AJTh && AJTh.xbtn) AJTh.xbtn();
  }
  qa('#steps button').forEach(function (b) { b.onclick = function () { go(+b.getAttribute('data-step')); }; });
  $('btnRedl').onclick = function () { if (busy) return status('استنى اللي شغال يخلص', 'warn'); downloadAll(); };
  $('btnGear').onclick = function () { go(step === 'settings' ? 1 : 'settings'); };
  $('btnBack').onclick = function () { if (typeof step === 'number' && step > 1) go(step - 1); };
  $('btnNext').onclick = function () {
    if (step !== 5 && window.AJTh && AJTh.busy && AJTh.busy()) return status('استنى الثامب والتصدير يخلصوا', 'warn');
    if (step === 1) { parse(); }
    else if (step === 2) { done[2] = true; go(3); }
    else if (step === 3) { apply(); }
    else if (step === 4) { if (done[4]) go(5); else downloadAll(); }
    else if (step === 5) { if (window.AJTh && AJTh.next) AJTh.next(); }
    else go(1);
  };
  var pxUnit = 0;
  function capOf(kind) { return S.boxCap(kind, kind === 'temp' ? cfg.capTemp : cfg.capFixed, pxUnit); }
  (function () {
    var c = document.createElement('canvas').getContext('2d');
    c.font = 'bold 100px "Al Jazeera New", "Al Jazeera", "Geeza Pro", sans-serif';
    function setup() {
      var unit = c.measureText('نص تجريبي نص').width / 12;
      if (unit > 0) pxUnit = unit / 100;
      if (unit > 0) S.setMeasurer(function (s) { return c.measureText(s).width / unit; });
    }
    setup();
    try { document.fonts.load('bold 100px "Al Jazeera New"', 'نص').then(setup); } catch (e) {}
  })();
  P.SOURCE_ICONS.forEach(function (n, i) {
    var o = document.createElement('option'); o.value = i; o.textContent = n; $('fIcon').appendChild(o);
  });
  var state = {
    links: [], notes: '',
    temp: { k: 0, alt: 0, options: [], lines: [], kash: true },
    fixed: { k: 0, alt: 0, options: [], lines: [], kash: true },
    downloaded: [], mode: 'raw', modeManual: false, docQuote: false, subs: [], caps: [], subOverride: {}, speaker: { name: '', title: '' }
  };
  function icon(n, cls) { return '<svg class="ic' + (cls ? ' ' + cls : '') + '"><use href="#i-' + n + '"/></svg>'; }
  function scope() { return 'seq'; }
  function trim(s) { return String(s || '').trim(); }
  function esc(x) { return String(x).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  $('btnPaste').onclick = function () {
    $('docText').focus();
    try { document.execCommand('paste'); } catch (e) {}
    setTimeout(function () { if ($('docText').value) parse(); }, 60);
  };
  $('docText').addEventListener('paste', function (e) {
    try {
      var cd = e.clipboardData, html = cd && cd.getData('text/html'), txt = cd && cd.getData('text/plain');
      if (html && txt && /<a\s/i.test(html)) {
        var as = [].slice.call(new DOMParser().parseFromString(html, 'text/html').querySelectorAll('a[href]')), full = P.addLinks(txt, as.map(function (a, i) {
          return { text: a.textContent, url: a.getAttribute('href'), joined: i > 0 && a.previousSibling === as[i - 1] };
        }));
        if (full !== txt) {
          e.preventDefault();
          var ta = $('docText'), s0 = ta.selectionStart, s1 = ta.selectionEnd; ta.value = ta.value.slice(0, s0) + full + ta.value.slice(s1);
          ta.selectionStart = ta.selectionEnd = s0 + full.length;
        }
      }
    } catch (x) {}
    setTimeout(parse, 60);
  });
  var busy = false, procs = [], watchers = [];
  function track(p) { if (p && p.kill) procs.push(p); return p; }
  function resetAll() {
    state.ident = 'now'; if ($('fIdent')) $('fIdent').value = 'now';
    procs.forEach(function (p) { try { p.kill(); } catch (e) {} }); procs = [];
    watchers.forEach(function (stop) { try { stop(); } catch (e) {} }); watchers = [];
    busy = false; $('btnNext').disabled = false;
    $('docText').value = '';
    ['fTemp', 'fFixed', 'fLoc', 'fDate', 'fSrc'].forEach(function (id) { $(id).value = ''; });
    $('fIcon').selectedIndex = 0;
    $('missing').innerHTML = '';
    state.links = []; state.notes = ''; state.downloaded = []; state.seqMade = null;
    state.subs = []; state.caps = []; state.subOverride = {}; state.capsPlaced = false; state.capStart = 0; state.speaker = { name: '', title: '' }; state.modeManual = false; state.docQuote = false; pickMode(); renderSubs();
    ['temp', 'fixed'].forEach(function (k) { state[k].k = 0; state[k].alt = 0; state[k].options = []; state[k].lines = []; state[k].doc = null; });
    currentOut = null; aiClear(); state.thumb = state.thumbPhoto = '';
    done = {};
    unlinkSeq(); state.capsDone = false; if (window.AJTh && AJTh.reset) AJTh.reset(); if (window.AJLearn) AJLearn.clear();
    try { renderAll(); } catch (e) { try { renderLinks(); } catch (e2) {} }
    if (H.available) H.call('ajInfo').then(function (r) { $('seqName').textContent = r.seq || '—'; }).catch(function () {});
    clearLog();
    go(1);
    log('🆕 جاهز لفيديو جديد');
    status('الصق الدوك بتاع الفيديو الجديد', 'ok');
    setTimeout(function () { $('docText').focus(); }, 50);
  }
  function armReset(btn) {
    var pending = false, t = null, lbl = btn.querySelector('.t');
    var orig = lbl ? lbl.textContent : '', origTitle = btn.title;
    btn.onclick = function () {
      if (!busy || pending) { clearTimeout(t); pending = false; btn.classList.remove('confirm'); if (lbl) lbl.textContent = orig; btn.title = origTitle; return resetAll(); }
      pending = true; btn.classList.add('confirm');
      if (lbl) lbl.textContent = 'في تنزيل شغال، دوس تاني للتأكيد'; btn.title = 'في تنزيل شغال، دوس تاني للتأكيد';
      status('في تنزيل شغال. دوس تاني على "فيديو جديد" عشان توقفه وتبدأ من الأول', 'warn');
      t = setTimeout(function () { pending = false; btn.classList.remove('confirm'); if (lbl) lbl.textContent = orig; btn.title = origTitle; }, 4000);
    };
  }
  armReset($('btnNew')); armReset($('btnNewVideo'));
  function parse() {
    var raw = $('docText').value;
    if (!trim(raw)) { status('الصق ملف الدوك الأول', 'warn'); return; }
    var d = P.parseDoc(raw); state.doc = d;
    $('fTemp').value = d.temp; $('fFixed').value = d.fixed; $('fLoc').value = d.location; $('fDate').value = d.date;
    var agency = P.isAgency(d.source, cfg.agencies);
    $('fSrc').value = agency ? '' : P.cleanHandle(d.source);
    $('fIcon').value = P.SOURCE_ICONS.indexOf(d.sourceIcon || P.platformOf(d.links[0] || ''));
    state.links = d.clips.map(function (c) {
      var o = { url: c.url || c.file, ranges: c.ranges || [], whole: !!c.whole, note: [c.note, c.tcWarn, c.location ? 'الموقع: ' + c.location : '', c.source ? 'المصدر: ' + c.source : c.srcOff ? 'المصدر: Disable (البريف ماداهوش مصدر)' : ''].filter(Boolean).join(' · '), source: c.source || '', location: c.location || '', srcOff: !!c.srcOff, mediaOrder: c.mediaOrder || '', status: c.url && P.isManualLink(c.url) ? 'manual' : '', files: [] };
      if (c.file) { var lf = localPath(c.file); o.local = true; if (lf) { o.files = [lf]; o.status = 'ok'; o.msg = 'من الجهاز'; } else { o.status = 'manual'; o.note = [o.note, 'الملف «' + AJBase(c.file) + '» مش لاقيه، اختاره من «إضافة ملفات»'].filter(Boolean).join(' · '); } }
      return o;
    });
    state.subs = d.subs || []; state.speaker = { name: d.name || '', title: d.nameTitle || '', all: d.speakers || [] };
    state.notes = [(d.speakers && d.speakers.length ? d.speakers : d.name ? [{ name: d.name, title: d.nameTitle }] : []).map(function (x) { return 'الاسم: ' + x.name + (x.title ? ' · ' + x.title : ''); }).join('\n'), d.subs && d.subs.length ? 'الترجمة: ' + d.subs.length + ' بلوك' : '', d.notes, d.caption ? 'الكابشن: ' + d.caption : '', d.thumb ? 'الثامبنيل: ' + d.thumb + (d.thumbNote ? ' (' + d.thumbNote + ')' : '') : ''].filter(Boolean).join('\n'); if (!state.seqId) state.seqMade = null; state.thumb = d.thumb || ''; state.thumbPhoto = d.thumbPhoto || ''; if (state.thumbPhoto && state.notes.indexOf(state.thumbPhoto) < 0) state.notes += (state.notes ? '\n' : '') + 'صورة الثامب: ' + state.thumbPhoto; if (window.AJTh && AJTh.doc) AJTh.doc({ thumb: state.thumb, photo: state.thumbPhoto, titles: [d.temp, d.fixed], glue: [d.thumbLines, d.tempLines, d.fixedLines].filter(function (x) { return x && x.length > 1; }) });
    state.temp.doc = d.tempLines; state.fixed.doc = d.fixedLines; state.boldHL = d.boldHL || null; state.hook = d.hook || null; state.hookDone = false; state.nameDone = false;
    if (d.boldHL) log('🅱️ بخط عريض: ' + d.boldHL.lines.join(' / ') + ' (' + d.boldHL['in'] + '–' + d.boldHL.out + 's): بموجرت AJ_Highlight 01 UP في مكانها (كل سطر على كلمته، سطرين سطرين)، من غير ترجمة تحتها ومن غير هوك');
    if (window.AJExtras && $('optMusicType')) $('optMusicType').value = window.AJExtras.storyType(d);
    state.temp.k = 0; state.fixed.k = 0; state.temp.alt = 0; state.fixed.alt = 0;
    state.subOverride = {}; state.capsPlaced = false; state.modeManual = false; state.docQuote = /فيديو\s*(اقتباس|مترجم)/.test(raw.split('\n').slice(0, 6).join(' ')) || !!(d.subs && d.subs.length);
    pickMode(); rebuildCaps();
    clearLog();
    var chips = [];
    chips.push(d.links.length ? ['ok', 'link', d.links.length + (d.links.length > 1 ? ' روابط' : ' رابط')] : ['warn', 'triangle-alert', /^\s*(?:[^\n\t]*\t)?\s*(?:ال)?(?:فيديو|مقطع)\s*[0-9٠-٩]/m.test(raw) ? 'اللينكات مستخبية ورا «فيديو 1»: انسخ من الدوك نفسه' : 'مفيش روابط']);
    if (!d.temp) chips.push(['warn', 'triangle-alert', 'مفيش عنوان مؤقت']);
    if (state.mode === 'quote') chips.push(['ok', 'type', 'فيديو اقتباس']);
    else if (!d.fixed) chips.push(['', 'layers', 'المثبت = المؤقت']);
    if (!d.date) chips.push(state.mode === 'quote' && d.location ? ['', 'map-pin', 'الموقع مكان التاريخ'] : ['warn', 'calendar', 'التاريخ: Disable']);
    if (!d.source || agency) chips.push(['warn', 'at-sign', agency ? 'المصدر وكالة: Disable' : 'المصدر: Disable']);
    if (d.clips.some(function (c) { return c.source; })) chips.push(['ok', 'at-sign', 'مصدر لكل رابط']);
    if (d.clips.some(function (c) { return c.location; })) chips.push(['ok', 'map-pin', 'موقع لكل رابط']);
    var guess = state.subs.filter(function (x) { return x.guess; });
    if (guess.length) chips.push(['warn', 'triangle-alert', 'متحدث من غير تايم كود']);
    var snd = (d.notes || '').split('\n').filter(function (l) { return /موسيق|مزيكا|(خفض|وطي|اكتم|كتم).{0,12}صوت/.test(l); })[0];
    if (snd) chips.push(['warn', 'triangle-alert', 'بإيدك: ' + snd]);
    if (state.mode === 'quote' && !d.location) chips.push(['warn', 'map-pin', 'الموقع ناقص']);
    if (d.location.length > 40) chips.push(['warn', 'map-pin', 'الموقع طويل، راجعه']);
    $('missing').innerHTML = chips.map(function (c) { return '<span class="chip ' + c[0] + '">' + icon(c[1]) + esc(c[2]) + '</span>'; }).join('');
    done[1] = true;
    status(d.temp ? 'الملف اتقرا' : 'اتقرا بس ناقص العنوان المؤقت', d.temp ? 'ok' : 'warn');
    renderAll(); go(2);
    guess.forEach(function (x) { log('⚠️ ' + (x.speaker !== undefined ? state.speaker.all[x.speaker].name : 'متحدث') + ': كلامه ملوش تايم كود، قدّرته ' + fmtT(x.in) + ' → ' + fmtT(x.out) + '. راجعه، أو اكتب التايم كود قبل كلامه في النص واقرأ تاني'); });
    if (d.nameFromNotes) log('👤 اسم المتحدث كان في الملاحظات: ' + d.name + ' · ' + d.nameTitle + ' (هينزل بموجرت الاسم والصفة)');
    aiReview(raw, d);
    if (window.AJLearn) { var sc = AJLearn.show(raw, d, state.mode === 'quote'); if (sc && sc.line) status(sc.line, 'warn'); }
  }
  var aiRun = 0, AI_FIELD = { temp: 'fTemp', fixed: 'fFixed', location: 'fLoc', date: 'fDate' };
  function aiClear() { aiRun++; $('aiBox').innerHTML = ''; $('aiBox').classList.add('hidden'); }
  function aiReview(raw, d) {
    aiClear();
    var R = window.AJReview, q = R.doubts(raw, d, state.mode === 'quote'), run = aiRun;
    q.left.forEach(function (l) { log('⚠️ سطر مش معروف مكانه: ' + l); });
    if (!q.ask || cfg.aiReview === false || !cfg.geminiKey) return;
    log('مراجعة بالـ AI (' + q.why.join('، ') + ')...');
    gemini(R.prompt(raw, q.fields)).then(function (txt) {
      if (run !== aiRun) return;
      var r = R.pick(txt, raw, d, q.fields);
      r.bad.forEach(function (b) { log('رفضت اقتراح الـ AI، ' + b); });
      if (!r.ok.length) return log('مراجعة الـ AI: مفيش اقتراح مؤكد، راجع الخانات الفاضية بنفسك');
      aiShow(r.ok, d);
    }).catch(function (e) { if (run === aiRun) log('مراجعة الـ AI مشتغلتش (' + e.message + ')، قراية القواعد زي ما هي'); });
  }
  function aiShow(list, d) {
    var box = $('aiBox'); box.innerHTML = '<div class="chips"><span class="chip warn">' + icon('wand-sparkles') + 'اقتراح AI من نص الدوك، راجعه قبل ما تستخدمه</span></div>';
    list.forEach(function (x) {
      var row = document.createElement('div'); row.className = 'aiRow';
      row.innerHTML = '<div><b>' + esc(x.name) + '</b><span>' + esc(x.value) + '</span></div><button class="btn primary sm">استخدم</button><button class="btn ghost sm">تجاهل</button>';
      var b = row.querySelectorAll('button');
      function close() { row.remove(); if (!box.querySelector('.aiRow')) box.classList.add('hidden'); }
      b[0].onclick = function () {
        var f = $(AI_FIELD[x.field]);
        if (trim(f.value) && f.value !== d[x.field]) { status(x.name + ' مكتوب فيها كلام، مغيرتوش', 'warn'); return; }
        f.value = x.value; f.dispatchEvent(new Event('input')); close(); status(x.name + ' اتحط من الدوك', 'ok');
      };
      b[1].onclick = close;
      box.appendChild(row);
    });
    box.classList.remove('hidden');
  }
  ['fTemp', 'fFixed', 'fLoc'].forEach(function (id) {
    $(id).addEventListener('input', function () { state.temp.alt = 0; state.fixed.alt = 0; renderAll(); });
  });
  ['fSrc', 'fIcon', 'fDate'].forEach(function (id) { $(id).addEventListener('input', renderPreview); $(id).addEventListener('change', renderPreview); });
  function renderNotes() {
    var box = $('notesBox');
    if (!state.notes) { box.classList.add('hidden'); return; }
    box.classList.remove('hidden');
    box.innerHTML = icon('sticky-note') + '<div><span class="h">ملاحظات المحرر</span>' + esc(state.notes).replace(/(\d{1,2}:\d{2}(?::\d{2})?)/g, '<b>$1</b>') + '</div>';
  }
  function loadSeqs() {
    if (!H.available) { $('tmplSel').innerHTML = '<option>(افتح البانل جوا بريمير)</option>'; return; }
    H.call('ajSequences', { bin: cfg.tmplBin }).then(function (r) {
      if (!r.ok) return;
      var sel = $('tmplSel'); sel.innerHTML = '';
      var hint = $('tmplHint');
      hint.classList.toggle('hidden', !!r.bin);
      if (!r.bin) hint.textContent = 'مش لاقي بن "' + cfg.tmplBin + '" في البروجكت، فبعرض كل السيكونسات. غيّر الاسم من الإعدادات.';
      r.list.forEach(function (n) { var o = document.createElement('option'); o.value = n; o.textContent = n; sel.appendChild(o); });
      if (cfg.template && r.list.indexOf(cfg.template) > -1) sel.value = cfg.template;
      else if (r.list.length) { cfg.template = sel.value; saveCfg(); }
      pickMode();
    });
  }
  $('tmplSel').onchange = function () { cfg.template = this.value; saveCfg(); pickMode(); };
  function tmplQuote(n) { return /subs|ترجم|اقتباس|quote/i.test(String(n || '').replace(/(بدون|من غير|بلا|no)[\s_-]*(ال)?(ترجم\S*|subs)/ig, '')); }
  function pickMode() {
    if (state.modeManual) return setMode(state.mode, 'يدوي');
    if (state.docQuote) return setMode('quote', 'من الدوك');
    if (cfg.modes && cfg.modes[cfg.template]) return setMode(cfg.modes[cfg.template], 'آخر اختيار للقالب ده');
    if (tmplQuote(cfg.template)) return setMode('quote', 'من اسم القالب');
    setMode('raw', '');
  }
  function setMode(m, why) {
    state.mode = m;
    qa('#modeSeg button').forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-m') === m); });
    $('modeHint').textContent = why || '';
    $('fFixedField').classList.toggle('hidden', m === 'quote');
    $('splitFixed').classList.toggle('hidden', m === 'quote');
    if (state.caps) renderSubs();
    renderPreview();
  }
  qa('#modeSeg button').forEach(function (b) {
    b.onclick = function () {
      var m = b.getAttribute('data-m');
      state.modeManual = true; cfg.modes = cfg.modes || {}; if (cfg.template) cfg.modes[cfg.template] = m; saveCfg();
      setMode(m, 'يدوي'); renderAll();
    };
  });
  $('optNewSeq').onchange = function () { cfg.newSeq = this.checked; saveCfg(); };
  $('optAutoExport').onchange = function () { cfg.autoExport = this.checked; saveCfg(); };
  $('btnRefreshSeqs').onclick = loadSeqs;
  function today() { var d = new Date(), p2 = function (x) { return ('0' + x).slice(-2); }; return d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate()); }
  function videoTitle() { return (trim($('fFixed').value) || trim($('fTemp').value) || (state.speaker && state.speaker.name ? 'تصريحات ' + state.speaker.name : '') || 'فيديو خام').replace(/[\u0640]/g, '').replace(/[\/:*?"<>|]+/g, ' ').slice(0, 70).trim(); }
  function ensureSequence() {
    if (state.seqId) return Promise.resolve();
    if (!cfg.newSeq || state.seqMade) return Promise.resolve();
    if (!cfg.template) return Promise.reject(new Error('اختار سيكونس القالب في خطوة الملف'));
    status('بعمل سيكونس جديدة من القالب...', 'run');
    return H.call('ajLock', {}).then(function () { return H.call('ajNewFromTemplate', { template: cfg.template, name: videoTitle(), bin: 'Raw Videos', day: today() }); }).then(function (r) {
      if (!r.ok) throw new Error(r.error);
      lockSeq(r.id, r.name);
      state.seqMade = r.name; state.madeId = r.id; if (window.AJTh && AJTh.doc) AJTh.doc({ thumb: state.thumb, photo: state.thumbPhoto, titles: [$('fTemp').value, $('fFixed').value], id: r.id, glue: state.doc ? [state.doc.thumbLines, state.doc.tempLines, state.doc.fixedLines].filter(function (x) { return x && x.length > 1; }) : null }); $('seqName').textContent = r.name;
      log('✅ سيكونس جديدة: ' + r.name);
      if (r.blocks > 1) log('⚠️ القالب كان فيه ' + r.blocks + ' فيديوهات، سبت أول واحد بس في النسخة الجديدة. الأفضل تختار قالب فيه فيديو واحد.');
    });
  }
  function srcHandle() { var v = $('fSrc').value; return P.isAgency(v, cfg.agencies) ? '' : P.cleanHandle(v); }
  function fixedText() { return trim($('fFixed').value) || trim($('fTemp').value); }
  function computeSplit(st, text, allowed, cap, shrink) {
    if (!text) { st.options = []; st.lines = []; return; }
    var docs = [state.temp.doc, state.fixed.doc], fit = shrink ? S.fitDoc(text, st.k, allowed, cap, docs) : { res: S.fromDoc(text, st.k, allowed, cap, docs), cap: cap }, res = fit.res;
    cap = fit.cap;
    st.options = res.options;
    var o = res.options[st.alt % Math.max(1, res.options.length)];
    st.lines = o ? o.lines.slice() : [text];
    if (st.kash && st.lines.length > 1) st.lines = S.kashidaFit(st.lines, cap);
  }
  function renderSplit(boxId, st, cap, isFixed) {
    var box = $(boxId);
    var pills = box.querySelector('.pills'), inputs = box.querySelector('.lineInputs');
    pills.innerHTML = ''; inputs.innerHTML = '';
    if (!st.lines.length) { pills.innerHTML = '<span class="empty-stage">اكتب العنوان في خطوة البيانات</span>'; }
    st.lines.forEach(function (l, i) {
      var p = document.createElement('div');
      p.className = 'pill' + (!isFixed && i === 0 ? ' white' : '') + (S.width(l) > cap ? ' over' : '');
      p.textContent = l; pills.appendChild(p);
      var row = document.createElement('div'); row.className = 'li';
      var n = document.createElement('span'); n.className = 'n'; n.textContent = i + 1;
      var inp = document.createElement('input'); inp.value = l;
      inp.oninput = function () { st.lines[i] = inp.value; p.textContent = inp.value; p.classList.toggle('over', S.width(inp.value) > cap); renderPreview(); };
      row.appendChild(n); row.appendChild(inp); inputs.appendChild(row);
    });
    qa('.seg button', box).forEach(function (b) { b.classList.toggle('on', +b.getAttribute('data-v') === st.k); });
    if (isFixed) {
      var loc = trim($('fLoc').value), lp = box.querySelector('.locPill');
      lp.innerHTML = icon('map-pin') + esc(loc || 'الموقع مقفول'); lp.classList.toggle('off', !loc);
    }
  }
  [['splitTemp', 'temp'], ['splitFixed', 'fixed']].forEach(function (x) {
    var box = $(x[0]), st = state[x[1]], seg = box.querySelector('.seg');
    seg.getAttribute('data-opts').split(',').forEach(function (o) {
      var kv = o.split(':'), b = document.createElement('button');
      b.setAttribute('data-v', kv[0]); b.textContent = kv[1];
      b.onclick = function () { st.k = +kv[0]; st.alt = 0; renderAll(); };
      seg.appendChild(b);
    });
    box.querySelector('.kash').onchange = function () { st.kash = this.checked; renderAll(); };
    box.querySelector('.alt').onclick = function () { st.alt = (st.alt + 1) % Math.min(5, Math.max(1, st.options.length)); renderAll(); };
  });
  function spkHtml(sp) { return (sp.all && sp.all.length ? sp.all : [sp]).map(function (x) { return esc(x.name) + (x.title ? '<span class="sub">' + esc(x.title) + '</span>' : ''); }).join('<br>'); }
  function renderPreview() {
    var t = $('preview'), rows = [];
    function lines(st) { return st.lines.filter(trim).map(function (l) { return '<span>' + esc(l) + '</span>'; }).join('') || '—'; }
    function row(track, label, html, off) {
      rows.push('<tr><td class="tk"><span class="badge">' + track + '</span></td><td class="lb">' + label + '</td><td class="vl' + (off ? ' off' : '') + '">' + html + '</td></tr>');
    }
    var tt = 'V' + cfg.titleTrack, loc = trim($('fLoc').value);
    row(tt, 'المؤقت', lines(state.temp));
    if (state.mode === 'quote' && !trim($('fDate').value) && loc) {
      row('V8', 'مكان التاريخ', '<span class="sub">' + icon('map-pin') + esc(loc) + '</span>');
      var sp0 = state.speaker || {};
      row('AJ', 'الاسم', sp0.name ? spkHtml(sp0) : icon('circle-x') + 'Disable', !sp0.name);
    } else if (state.mode === 'quote') {
      row('V10', 'Info Date', loc ? '<span class="sub">' + icon('map-pin') + esc(loc) + '</span>' : icon('circle-x') + 'Disable', !loc);
      var sp = state.speaker || {};
      row('AJ', 'الاسم', sp.name ? spkHtml(sp) : icon('circle-x') + 'Disable', !sp.name);
    } else
    row(tt, 'المثبت', (loc ? '<span class="sub">' + icon('map-pin') + esc(loc) + '</span>' : '') + lines(state.fixed) +
      (trim($('fFixed').value) ? '' : '<span class="sub">' + icon('refresh-cw') + 'من العنوان المؤقت</span>'));
    var h = srcHandle();
    row('V' + cfg.sourceTrack, 'المصدر', h ? esc(P.SOURCE_ICONS[+$('fIcon').value] + '  ·  ' + h) : icon('circle-x') + 'Disable', !h);
    var d = trim($('fDate').value);
    if (!(state.mode === 'quote' && !d && loc)) row('V' + cfg.dateTrack, 'التاريخ', d ? esc(d) : icon('circle-x') + 'Disable', !d);
    t.innerHTML = rows.join('');
  }
  function renderAll() {
    computeSplit(state.temp, trim($('fTemp').value), [2, 3], capOf('temp'), true);
    computeSplit(state.fixed, fixedText(), [1, 2, 3], capOf('fixed'));
    var hint = $('fixedHint'), has = !!trim($('fFixed').value);
    hint.textContent = has ? '' : 'فاضي، هياخد المؤقت'; hint.className = has ? '' : 'warn';
    renderSplit('splitTemp', state.temp, capOf('temp'), false);
    renderSplit('splitFixed', state.fixed, capOf('fixed'), true);
    renderNotes(); renderLinks(); renderPreview();
  }
  var SB = window.AJSubs;
  function subRanges() { return state.links.length === 1 && state.links[0].ranges && state.links[0].ranges.length ? state.links[0].ranges : null; }
  function fmtT(x) { var m = Math.floor(x / 60), s2 = (x % 60).toFixed(1); return ('0' + m).slice(-2) + ':' + (s2 < 10 ? '0' : '') + s2; }
  function rebuildCaps() {
    if (!SB) return;
    state.caps = state.subs && state.subs.length ? SB.build(state.subs, subRanges(), { cap: cfg.capSub, override: state.subOverride }) : [];
    renderSubs();
  }
  function renderSubs() {
    var card = $('subsCard'), list = $('subsList');
    card.classList.toggle('hidden', !state.caps.length || state.mode !== 'quote');
    var canSubs = !!state.caps.length && state.mode === 'quote';
    $('btnSubsOnly').disabled = !canSubs;
    $('btnSubsOnly').title = !state.caps.length ? 'مفيش ترجمة في الدوك ده' : (canSubs ? 'ينزّل الترجمة على السيكونس المفتوحة' : 'خلّي نوع الفيديو "اقتباس"');
    if (!state.caps.length) { list.innerHTML = ''; return; }
    list.innerHTML = '';
    var lastB = -1, over = 0;
    state.caps.forEach(function (c, i) {
      var row = document.createElement('div'); row.className = 'subRow' + (c.block !== lastB && i ? ' blockStart' : '') + (c.clipped ? ' clipped' : '');
      lastB = c.block;
      row.innerHTML = '<span class="tc' + (c.synced ? ' synced' : '') + '" title="' + (c.synced ? 'متزامن مع الصوت' : (c.clipped ? 'البلوك ده اتقص على حدود القطع' : '')) + '">' + fmtT(c.start) + ' → ' + fmtT(c.end) + '</span><input><span class="n"></span>';
      var inp = row.querySelector('input'), n = row.querySelector('.n');
      inp.value = c.text;
      function upd() { var L = SB.len(inp.value); n.textContent = L; row.classList.toggle('over', L > cfg.capSub || /\n/.test(inp.value)); }
      inp.oninput = function () { c.text = inp.value; upd(); countOver(); };
      upd(); if (SB.len(c.text) > cfg.capSub) over++;
      list.appendChild(row);
    });
    countOver();
  }
  function countOver() {
    var over = state.caps.filter(function (c) { return SB.len(c.text) > cfg.capSub; }).length;
    $('subsInfo').textContent = state.caps.length + ' سطر' + (over ? ' · ' + over + ' أطول من ' + cfg.capSub : '');
    $('subsInfo').style.color = over ? 'var(--err)' : '';
  }
  window.AJIdent = { set: setIdent, get: function () { return state.ident || 'now'; } };
  window.AJRaw = { caps: function () { return { caps: state.caps, start: state.capStart || 0, placed: !!state.capsPlaced || !!state.capsDone }; },
    log: log, status: status, go: go, reparse: function () { if (!busy) parse(); }, step: function () { return step; }, busy: function () { return busy; }, did: function (n) { done[n] = true; $('btnNewVideo').classList.add('ready'); },
    item: function () { return { id: state.seqId || (state.seqMade && state.madeId) || '', name: state.seqMade || '', title: trim($('fFixed').value) || trim($('fTemp').value) || (state.speaker && state.speaker.name) ? videoTitle() : '', thumb: state.thumb || '', photo: state.thumbPhoto || '', titles: [$('fTemp').value, $('fFixed').value], filled: !!trim($('docText').value) && cfg.newSeq }; } };
  $('btnResplit').onclick = function () { state.subOverride = {}; rebuildCaps(); status('اتقسمت من جديد بالقواعد', 'ok'); };
  function gemini(prompt, retried) {
    return gemini1(prompt).catch(function (e) {
      if (retried || !window.DZGem.isModelErr(e.message)) throw e;
      var https = ((window.cep_node && window.cep_node.require) || require)('https');
      return window.DZGem.newest(https, cfg.geminiKey).then(function (m) { status('الموديل القديم اتقفل، بجرب ' + m, 'run'); window.DZGem.setModel(m); return gemini(prompt, true); });
    });
  }
  function gemini1(prompt) {
    return new Promise(function (resolve, reject) {
      var req = (window.cep_node && window.cep_node.require) || (typeof require !== 'undefined' ? require : null);
      if (!req) return reject(new Error('Node مش شغال في البانل'));
      var https = req('https');
      var body = JSON.stringify({ contents: [{ role: 'user', parts: [{ text: prompt }] }], generationConfig: { responseMimeType: 'application/json', temperature: 0.2 } });
      var r = https.request({
        hostname: 'generativelanguage.googleapis.com', method: 'POST',
        path: '/v1beta/models/' + encodeURIComponent(cfg.geminiModel) + ':generateContent',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': cfg.geminiKey, 'Content-Length': Buffer.byteLength(body) }
      }, function (res) {
        var data = ''; res.setEncoding('utf8');
        res.on('data', function (d) { data += d; });
        res.on('end', function () {
          var j; try { j = JSON.parse(data); } catch (e) { return reject(new Error('رد Gemini مش مفهوم')); }
          if (res.statusCode !== 200) return reject(new Error('Gemini: ' + ((j.error && j.error.message) || res.statusCode)));
          try { resolve(j.candidates[0].content.parts.map(function (p) { return p.text || ''; }).join('')); } catch (e) { reject(new Error('Gemini رجع رد فاضي')); }
        });
      });
      r.on('error', reject); r.setTimeout(60000, function () { r.destroy(new Error('Gemini خد وقت طويل')); });
      r.write(body); r.end();
    });
  }
  $('btnAiSplit').onclick = function () {
    if (!cfg.geminiKey) return status('حط مفتاح Gemini في الإعدادات الأول', 'warn');
    var bl = SB.blocks(state.subs, subRanges());
    if (!bl.length) return;
    var input = bl.map(function (b, i) { return { id: i, text: b.sub.lines.join(' ').replace(/\s+/g, ' ') }; });
    var prompt = 'You split Arabic news subtitle text into caption lines for a vertical video.\n' +
      'Rules:\n- Every caption is ONE line, at most ' + cfg.capSub + ' characters (spaces included, diacritics not counted).\n' +
      '- Each line must read as a clear, meaningful phrase. Prefer shorter lines when that keeps the meaning clear.\n' +
      '- Never end a line on a weak word (في، من، على، إلى، عن، أن، لا، ما، و، ثم، قد، لم، لن، مع، التي، الذي).\n' +
      '- Do not split a noun from its adjective or an idafa construction.\n' +
      '- Keep every word exactly as written, in the same order. Do not add, remove, translate or fix anything.\n' +
      'Return JSON only: {"blocks":[{"id":0,"lines":["..."]}]} with one entry per input id.\n\nInput:\n' + JSON.stringify({ blocks: input });
    var btn = this; btn.disabled = true; status('Gemini بيقسم الترجمة...', 'run');
    gemini(prompt).then(function (txt) {
      var j = JSON.parse(String(txt).replace(/^```(?:json)?|```$/g, '').trim());
      var ov = {}, bad = 0;
      (j.blocks || []).forEach(function (b) {
        var src = input[b.id];
        if (!src) return;
        var err = SB.validate(b.lines, src.text, cfg.capSub);
        if (err) { bad++; log('⚠️ Gemini بلوك ' + (b.id + 1) + ': ' + err + '، سبت تقسيم القواعد'); return; }
        ov[b.id] = b.lines.map(function (l) { return String(l).trim(); });
      });
      state.subOverride = ov; rebuildCaps();
      status(bad ? 'Gemini قسّم، وفي ' + bad + ' بلوك رجعتله تقسيم القواعد' : 'Gemini قسّم الترجمة', bad ? 'warn' : 'ok');
    }).catch(function (e) { status(e.message, 'err'); log('❌ ' + e.message); })
      .then(function () { btn.disabled = false; });
  };
  $('btnSubsOnly').onclick = function () {
    var b = this; b.disabled = true; clearLog();
    addCaptions(state.capStart || 0).then(function () { b.disabled = false; }, function (e) { b.disabled = false; status(e.message, 'err'); });
  };
  var SY = window.AJSync;
  function syncFile() {
    var l = state.links[0];
    if (l && l.files && l.files.length === 1) return l.files[0];
    var v = currentOut ? D.listVideos(currentOut) : [];
    return v.length === 1 ? v[0] : null;
  }
  function syncCaps(quiet) {
    if (!SY || !SY.runner || !SY.runner.ready()) { if (!quiet) status('Whisper مش متسطب', 'warn'); return Promise.resolve(false); }
    if (!state.caps.length) return Promise.resolve(false);
    var file = syncFile();
    if (!file) { if (!quiet) status('نزّل الفيديو الأول عشان أسمع الصوت', 'warn'); return Promise.resolve(false); }
    var ranges = $('optCut').checked && subRanges();
    var caps = state.caps;
    var before = caps.map(function (c) { return c.text; }).join('\n');
    status('بسمع الصوت وبظبط التوقيت...', 'run');
    return new Promise(function (resolve) {
      function go2(rs) {
        var off = 0, segs = rs.map(function (r) { var s = { tl0: ranges ? off : r.in, tl1: ranges ? off + r.out - r.in : r.out, src0: r.in }; off += r.out - r.in; return s; });
        SY.runner.transcribe(file, rs, function (m) { log(m, true); }, function (err, res) {
          if (err) { log('❌ المزامنة: ' + err.message); status('المزامنة مشتغلتش، سبت الأوقات زي ما هي', 'err'); return resolve(false); }
          var nt = SY.retime(caps, segs, res.words, res.lang);
          if (caps.map(function (c) { return c.text; }).join('\n') !== before || nt.length !== caps.length) { log('❌ المزامنة: النص اتغيّر، رفضت النتيجة'); return resolve(false); }
          var moved = 0;
          caps.forEach(function (c, i) { if (Math.abs(c.start - nt[i].start) > 0.05 || Math.abs(c.end - nt[i].end) > 0.05) moved++; c.start = nt[i].start; c.end = nt[i].end; c.synced = true; });
          renderSubs();
          log('✅ المزامنة (' + res.lang + '): ' + moved + ' سطر اتظبط وقته على الكلام، والنص زي ما هو');
          status('الترجمة متزامنة مع الصوت', 'ok');
          resolve(true);
        });
      }
      if (ranges) go2(ranges);
      else SY.runner.duration(file, function (d) { go2([{ in: 0, out: d || 600 }]); });
    });
  }
  $('btnSync').onclick = function () { var b = this; b.disabled = true; syncCaps(false).then(function () { b.disabled = false; }); };
  function onsetCaps(caps) {
    var K = window.AJSnap, nd = window.cep_node && window.cep_node.require, FF = window.AJPlat && window.AJPlat.ffmpeg && window.AJPlat.ffmpeg(), file = syncFile(), rs = subRanges();
    if (!K || !K.capStarts || !nd || !FF || !file || !rs || !caps.length) return Promise.resolve();
    var off = 0, segs = rs.map(function (r) { var g = { tl0: off, tl1: off + r.out - r['in'], src0: r['in'] }; off += r.out - r['in']; return g; }), moved = [];
    return segs.reduce(function (p, g) { return p.then(function () { return new Promise(function (res) {
      var idx = []; caps.forEach(function (c, i) { if (c.start >= g.tl0 - 0.01 && c.start < g.tl1 - 0.01) idx.push(i); });
      if (!idx.length) return res();
      nd('child_process').execFile(FF, ['-v', 'error', '-ss', String(g.src0), '-t', String(g.tl1 - g.tl0 + 0.5), '-i', file, '-vn', '-ac', '1', '-ar', '16000', '-f', 's16le', '-'], { encoding: 'buffer', maxBuffer: 1 << 25 }, function (e, so) {
        if (e || !so || so.length < 3200) return res();
        var db = K.levelsAt(new Int16Array(so.buffer, so.byteOffset, Math.floor(so.length / 2)), 16000, 0.02);
        var st = K.capStarts(db, g.tl0, 0.02, idx.map(function (i) { return caps[i].start; }));
        idx.forEach(function (ci, k) {
          var n = st[k]; if (!(n > caps[ci].start + 0.03) || n >= caps[ci].end - 0.3) return;
          moved.push(caps[ci].text.split(/\s+/).slice(0, 3).join(' ') + ' +' + (n - caps[ci].start).toFixed(2) + 'ث');
          var p = ci > 0 ? caps[ci - 1] : null; if (p && Math.abs(p.end - caps[ci].start) < 0.05) p.end = n;
          caps[ci].start = n;
        });
        res();
      });
    }); }); }, Promise.resolve()).then(function () { if (moved.length) log('🗣️ الترجمة على أول الكلام: ' + moved.join(' · ')); });
  }
  function addCaptions(start) {
    if (!state.caps.length || state.mode !== 'quote') return Promise.resolve();
    var cut = $('optCut').checked && subRanges();
    var caps = cut ? state.caps : SB.build(state.subs, null, { cap: cfg.capSub });
    if (state.boldHL && state.boldHL.lines) { var BL = state.boldHL.lines.map(function (x) { return String(x).replace(/\s+/g, ' ').trim(); }); caps = caps.filter(function (c) { return BL.indexOf(String(c.text).replace(/\s+/g, ' ').trim()) < 0; }); }
    if (!cut) log('⚠️ القص مقفول، فالترجمة اتحطت على تايم كود الفيديو الأصلي');
    var dir = currentOut || D.join(D.home, 'Downloads');
    var path = D.join(dir, 'Subs_' + videoTitle().replace(/\s+/g, '_').slice(0, 40) + '_' + Date.now() + '.srt');
    try { window.cep_node.require('fs').mkdirSync(dir, { recursive: true }); } catch (e) {}
    status('بحط الترجمة...', 'run');
    var again = state.capsDone;
    return (cut ? onsetCaps(caps) : Promise.resolve()).then(function () {
      if (cut && window.AJSync && AJSync.polish) { var off = start || 0, cs = [], tl = 0; cut.forEach(function (r, i) { if (i) cs.push(tl); tl += r.out - r['in']; });
        var pl = AJSync.polish(caps.map(function (c) { return { start: c.start, end: c.end, text: c.text }; }), { cuts: cs, end: tl, fps: 30 });
        pl.forEach(function (p, i) { caps[i].start = p.start; caps[i].end = p.end; }); }
    }).then(function () { return H.call('ajCaptions', { path: path, srt: window.AJTh && AJTh.srt ? AJTh.srt(SB.toSRT(caps)) : SB.toSRT(caps), start: start || 0, count: caps.length, style: cfg.subStyle, oldHint: true }).then(function (r) {
      (r.log || []).forEach(function (l) { log(l); });
      status(r.ok ? 'الترجمة اتحطت. فاضل تختار الـ Track Style' : 'الترجمة محطتش، افتح التفاصيل', r.ok ? 'warn' : 'err');
      if (r.ok) { if (again) log('⚠️ دي ترجمة جديدة فوق القديمة. امسح تراك الترجمة القديم بإيدك (بريمير مش بيسمح للبانل يمسحه)'); state.capsDone = true; }
    }); });
  }
  function addNames(start) {
    var all = (state.speaker && state.speaker.all) || [], items = [];
    for (var i = 1; i < all.length; i++) {
      var c = state.caps.filter(function (x) { return x.speaker === i; })[0];
      if (c) items.push({ name: all[i].name, title: all[i].title, start: start + c.start });
    }
    if (!items.length) return Promise.resolve();
    return H.call('ajAddNames', { items: items }).then(function (r) { (r.log || []).forEach(function (l) { log(l); }); });
  }
  function apply() {
    var handle = srcHandle(), iconIdx = +$('fIcon').value;
    var payload = {
      cfg: hostCfg(), useInOut: scope() === 'inout',
      temp: state.temp.lines.length ? { lines: state.temp.lines.map(trim).filter(Boolean) } : null,
      fixed: state.fixed.lines.length ? { lines: state.fixed.lines.map(trim).filter(Boolean), location: trim($('fLoc').value) } : null,
      source: handle ? { handle: handle, iconIndex: iconIdx, icon: P.SOURCE_ICONS[iconIdx] } : null,
      date: trim($('fDate').value) || null,
      mode: state.mode, location: trim($('fLoc').value) || null,
      speaker: state.speaker && state.speaker.name ? state.speaker : null,
      disableEmptyTitle: state.mode === 'quote'
    };
    if (state.mode === 'quote') payload.fixed = null;
    clearLog();
    var wide = [['temp', payload.temp], ['fixed', payload.fixed]].reduce(function (a, x) { return a.concat(((x[1] && x[1].lines) || []).filter(function (l) { return S.width(l) > capOf(x[0]); })); }, []);
    var ratio = payload.temp ? S.sizeRatio(payload.temp.lines, capOf('temp'), S.BOX.temp.font) : 1;
    if (ratio && ratio < 1) { payload.temp.ratio = ratio; wide = wide.filter(function (l) { return payload.temp.lines.indexOf(l) < 0; }); }
    $('btnNext').disabled = true;
    ensureSequence().then(function () { status('بطبّق على التايم لاين...', 'run'); return H.call('ajApply', payload); }).then(function (r) {
      wide.forEach(function (l) { r.log = (r.log || []).concat('⚠️ السطر ده أعرض من صندوق الموجرت وآخره هيختفي: ' + l); });
      (r.log || []).forEach(function (l) { log(l); });
      var warns = (r.log || []).filter(function (l) { return /^(⚠️|❌)/.test(l); }).length;
      if (r.ok) done[3] = true;
      if (r.ok && !warns) { status('اتطبّق على التايم لاين', 'ok'); go(4); }
      else { status(r.ok ? 'اتطبّق مع ملاحظات، افتح التفاصيل' : 'حصل خطأ، افتح التفاصيل', r.ok ? 'warn' : 'err'); }
    }).catch(function (e) { status(e.message, 'err'); })
      .then(function () { $('btnNext').disabled = false; });
  }
  var ST = {
    '': ['', 'في الانتظار'], run: ['loader-circle', ''], ok: ['circle-check-big', 'اتنزل'],
    err: ['circle-x', 'فشل'], manual: ['triangle-alert', 'يدوي']
  };
  var PLAT_SHORT = { Instagram: 'IG', 'Twitter X': 'X', TikTok: 'TT', Youtube: 'YT', Telegram: 'TG', FaceBook: 'FB', 'Truth Social': 'TS', Threads: '@', Video: icon('link') };
  function renderLinks() {
    var ul = $('linkList');
    if (!state.links.length) { ul.innerHTML = '<li class="empty">مفيش روابط</li>'; return; }
    ul.innerHTML = '';
    state.links.forEach(function (l, i) {
      var li = document.createElement('li');
      var manual = P.isManualLink(l.url), plat = manual ? 'وكالة' : P.platformOf(l.url);
      var short = manual ? 'R' : (PLAT_SHORT[plat] || icon('link'));
      var st = ST[l.status] || ST[''];
      var label = l.status === 'run' ? (l.msg ? Math.round(parseFloat(l.msg)) + '%' : '') : st[1] + (l.msg ? ' ' + esc(l.msg) : '');
      li.innerHTML = '<span class="plat">' + short + '</span>' +
        '<div class="meta"><b>' + (i + 1) + '. ' + esc(plat) + '</b><a href="#" title="' + esc(l.url) + '">' + esc(l.url.replace(/^https?:\/\/(www\.)?/, '')) + '</a>' +
        (l.ranges && l.ranges.length ? '<div class="rng">' + l.ranges.map(function (r) { return '<span>' + fmt(r['in']) + ' → ' + fmt(r.out) + '</span>'; }).join('') + '</div>' : l.whole ? '<div class="rng"><span>كل الفيديو</span></div>' : '') +
        (l.note ? '<div class="lnote">' + icon('triangle-alert') + esc(l.note) + '</div>' : '') +
        (l.status === 'run' ? '<div class="prog"><i style="width:' + (parseFloat(l.msg) || 3) + '%"></i></div>' : '') + '</div>' +
        '<span class="st ' + l.status + '">' + (st[0] ? icon(st[0]) : '') + label + '</span>' +
        ((l.status === 'err' || l.status === 'manual') && !manualOnly(l) && !(window.AJPlat && window.AJPlat.win) ? '<button class="btn ghost sm dn">Downie</button>' : '');
      li.querySelector('a').onclick = function (e) { e.preventDefault(); H.openURL(l.url); };
      var dn = li.querySelector('.dn');
      if (dn) dn.onclick = function () { viaDownie(l); };
      ul.appendChild(li);
    });
  }
  function fmt(sec) { var m = Math.floor(sec / 60), x = Math.round(sec % 60); return ('0' + m).slice(-2) + ':' + ('0' + x).slice(-2); }
  function manualOnly(l) { return /reutersconnect|newsroom\.ap\.org/i.test(l.url); }
  function placeLate(l) {
    var multi = state.links.length > 1, ready = state.links.every(function (x) { return x.files && x.files.length; });
    if (multi && ready && $('optReplace').checked) {
      log('كل الروابط جهزت: برص V1 من الأول بترتيب الدوك');
      return place(state.links.reduce(function (a, x) { return a.concat(x.files); }, []), true);
    }
    if (multi && state.links.indexOf(l) < state.links.length - 1) log('⚠️ الرابط ' + (state.links.indexOf(l) + 1) + ' هيتحط في الآخر، انقله لمكانه في الترتيب');
    return place(l.files, false);
  }
  function viaDownie(l) {
    var dir = cfg.downieDir || D.join(D.home, 'Downloads'), since = Date.now() - 1000;
    D.openInDownie(l.url, function (err) {
      if (err) return status(err.message, 'err');
      l.status = 'run'; l.msg = ''; renderLinks();
      status('Downie بينزّل... البانل مستني الملف في ' + dir, 'run');
      watchers.push(D.watchNewVideo(dir, since, function (e, file) {
        if (e) { l.status = 'err'; renderLinks(); return status(e.message, 'err'); }
        l.status = 'ok'; l.msg = 'Downie'; l.files = [file]; renderLinks();
        log('✅ Downie: ' + file);
        placeLate(l);
      }));
    });
  }
  function isTelegram(l) { return /t\.me\/|telegram\.(me|org)/i.test(l.url); }
  function viaTelegram(l, cb) {
    var dirs = [D.join(D.home, 'Downloads', 'Telegram Desktop'), D.join(D.home, 'Downloads')], since = Date.now() - 1000;
    D.openInTelegram(l.url, function (err) {
      if (err) { l.status = 'err'; renderLinks(); log('❌ مقدرتش أفتح تيليجرام: ' + err.message); return cb && cb(); }
      l.status = 'run'; l.msg = 'TG'; renderLinks();
      log('✋ فيديو تيليجرام كبير ومش بينزل من الويب. فتحتلك البوست في تطبيق تيليجرام: اعمل كليك يمين على الفيديو ← Save As واحفظه في Downloads. البانل مستني الملف وهيرصه لوحده.');
      status('مستني فيديو تيليجرام يتحفظ في Downloads...', 'run');
      watchers.push(D.watchNewVideo(dirs, since, function (e, file) {
        if (e) { l.status = 'err'; l.msg = ''; renderLinks(); status(e.message, 'err'); return; }
        l.status = 'ok'; l.msg = 'TG'; l.files = [file]; renderLinks();
        log('✅ تيليجرام: ' + file);
        place([file], false);
      }));
      if (cb) cb();
    });
  }
  function outDir(projectPath) {
    if (cfg.outDir) return cfg.outDir;
    var base = projectPath ? D.dirname(projectPath) : D.join(D.home, 'Downloads');
    var d = new Date(), p2 = function (x) { return ('0' + x).slice(-2); };
    return D.join(base, 'Raw_Downloads', d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate()) + '_' + p2(d.getHours()) + p2(d.getMinutes()));
  }
  var currentOut = null;
  function prepFiles(files) {
    if (!D.makeEditable) return Promise.resolve(files);
    var out = [], i = 0;
    return new Promise(function (resolve) {
      (function next() {
        if (i >= files.length) return resolve(out);
        var f = files[i++];
        D.makeEditable(f, function (l) { log(l); status(l.replace(/^\S+\s/, ''), 'run'); }, function (err, nf, flag) {
          if (err) { log('❌ ' + err.message); return next(); }
          if (flag === 'novideo') { log('❌ ' + AJBase(f) + ': مفيهوش فيديو خالص (صوت بس)، مش هحطه'); return next(); }
          if (nf !== f) {
            state.links.forEach(function (l) { if (l.files) l.files = l.files.map(function (x) { return x === f ? nf : x; }); });
            state.downloaded = (state.downloaded || []).map(function (x) { return x === f ? nf : x; });
          }
          out.push(nf); next();
        });
      })();
    });
  }
  function place(files0, replace) {
    return prepFiles(files0 || []).then(function (files) { return place2(files, replace); });
  }
  function coverLogos(files, rmap, r, replace) {
    if (!$('optLogo').checked || !window.AJLogos || !window.cep_node) return Promise.resolve();
    var L = window.AJLogos, covers = [], i = 0;
    status('بدوّر على اسم أو لوجو على المادة...', 'run');
    function base(f) { return AJBase(f); }
    function pct(x) { return Math.round(x * 100) + '%'; }
    return new Promise(function (res) {
      (function next() {
        if (i >= files.length) return res();
        var f = files[i++], rs = rmap[f] || [], a = rs.length ? Math.min.apply(null, rs.map(function (x) { return x['in']; })) : 0, b = rs.length ? Math.max.apply(null, rs.map(function (x) { return x.out; })) : 0;
        L.scan(window.cep_node.require, f, a, b, function (e, d) {
          if (e) { log('⚠️ اللوجو: ' + base(f) + ': ' + e.message); return next(); }
          d.logos.forEach(function (l) {
            if (!l.sure) { log('❓ ممكن يكون فيه لوجو في ' + base(f) + ' (' + pct(l.x + l.w / 2) + ' من الشمال، ' + pct(l.y + l.h / 2) + ' من فوق، ' + l.from.toFixed(0) + '-' + l.to.toFixed(0) + 's): راجعه بعينك'); return; }
            var c = L.cover(l); c.file = f; c.label = 'لوجو'; covers.push(c);
          });
          if (!d.windows) log('❓ ' + base(f) + ': الكاميرا ثابتة، مقدرتش أعرف لو فيه لوجو. راجعه بعينك');
          next();
        });
      })();
    }).then(function () {
      if (!covers.length) { log('🔎 مفيش اسم أو لوجو مؤكد على المادة'); return; }
      if (cfg.blurMode === 'maskclose') return AJBlur.add(covers, replace).then(function (n) { log('🫥 ' + covers.length + ' بلور لوجو مستني «طبّق البلور» (هيتحط على V1 نفسه من غير تراكات)'); });
      var one = cfg.blurMode !== 'tracks', list = one ? X.mergeCovers(covers) : covers;
      if (one && list.length < covers.length) log('🫥 ' + covers.length + ' بلور متداخلين بقوا ' + list.length + ' عشان يتحطوا على تراك واحد');
      return H.call('ajCover', { covers: list, amount: 3, replace: replace, oneTrack: one, a: r.start || 0, b: r.end || 1e9 }).then(function (x) { (x.log || []).forEach(function (l) { log(l); }); });
    }).catch(function (e) { log('⚠️ تغطية اللوجو: ' + e.message); });
  }
  var X = window.AJExtras, EXTRA_LEDGERS = [], REF_LEDGERS = [];
  if (X && $('optMusicType')) $('optMusicType').innerHTML = X.TYPES.map(function (t) { return '<option value="' + t.key + '">' + t.label + '</option>'; }).join('');
  function nreq(m) { return window.cep_node && window.cep_node.require ? window.cep_node.require(m) : require(m); }
  function readJSON(f, dflt) { try { return JSON.parse(nreq('fs').readFileSync(f, 'utf8')); } catch (e) { return dflt; } }
  function ownLedger() { return nreq('path').join(window.AJPlat.appDir, 'dzrt-used.json'); }
  function record(row) { var f = ownLedger(), l = readJSON(f, []); l.push(row); try { nreq('fs').writeFileSync(f, JSON.stringify(l.slice(-400), null, 1)); } catch (e) { log('⚠️ مقدرتش أسجل ' + row.kind + ': ' + e.message); } }
  function catalog() { return window.DZLibrary(nreq, cfg.musicDir, window.AJPlat.ffmpeg(), nreq('path').join(window.AJPlat.appDir, 'music-durations.json'), X.TYPES.map(function (t) { return t.key; }), readJSON(nreq('path').join(window.AJPlat.fromURL(window.__adobe_cep__.getSystemPath('extension')), 'assets', 'music-fit.json'), null)); }
  function safeTop(f, t, kind) {
    var fs = nreq('fs'), path = nreq('path'), os = nreq('os'), cp = nreq('child_process'), bin = path.join(window.AJPlat.appDir, 'bin', 'aasubject');
    if (!fs.existsSync(bin)) return Promise.resolve(false);
    var img = path.join(os.tmpdir(), 'dzrt-top-' + Date.now() + '.jpg');
    return new Promise(function (res) {
      cp.execFile(window.AJPlat.ffmpeg(), ['-v', 'error', '-y', '-ss', String(t || 0), '-i', f, '-vf', "crop='min(iw,ih*9/16)':ih,scale=360:-2", '-frames:v', '1', img], function (e) {
        if (e) return res(false);
        cp.execFile(bin, [img], { timeout: 20000 }, function (e2, so) {
          try { fs.unlinkSync(img); } catch (x) {}
          var j = null; try { j = JSON.parse(String(so)); } catch (x) {}
          res(!!(X0().topOk && j && X0().topOk(j, kind)));
        });
      });
    });
  }
  function X0() { return window.AJExtras || {}; }
  function reframe(files, rmap) {
    var ff = window.AJPlat.ffmpeg(), X = window.AJExtras; if (!ff || !X || !X.vband || !$('optReframe') || !$('optReframe').checked) return Promise.resolve();
    var cp = nreq('child_process'), W = 36, Hh = 64, items = [];
    return files.reduce(function (pr, f) { return pr.then(function () { return new Promise(function (res) {
      var r = (rmap[f] || [])[0], a = r ? r['in'] : 0, d = r && r.out < 1e8 ? Math.max(1, r.out - r['in']) : 0;
      var args = ['-v', 'error'].concat(r ? ['-ss', String(a)] : []).concat(d ? ['-t', String(d)] : []).concat(['-i', f, '-vf', (d ? 'fps=8/' + d : 'fps=1/3') + ",crop='min(iw,ih*9/16)':ih,scale=" + W + ':' + Hh + ',format=gray', '-frames:v', '8', '-f', 'rawvideo', '-']);
      cp.execFile(ff, args, { encoding: 'buffer', maxBuffer: 1 << 24 }, function (e, so) {
        if (!e && so && so.length >= W * Hh) { var fr = []; for (var i = 0; i + W * Hh <= so.length; i += W * Hh) fr.push(so.subarray(i, i + W * Hh)); var v = X.vband(fr, W, Hh);
          if (v && v.anchor && v.why === 'title') return safeTop(f, a + (d || 3) / 2).then(function (ok) { if (ok) { items.push({ file: f, anchor: v.anchor, zoom: v.zoom }); log('↕️ الأكشن ورا العنوان (الأفق عند ' + Math.round(v.horizon * 100) + '%): رفعت الكادر ×1.2'); } res(); });
          if (v && v.anchor && v.why === 'action') return safeTop(f, a + (d || 3) / 2, 'action').then(function (ok) { if (ok) { items.push({ file: f, anchor: v.anchor, zoom: v.zoom }); log('↕️ الأكشن ورا العناوين (حركته ' + v.act + ' مرة قد اللي فوق): ثبّت الكادر على الحافة اللي تحت وكبّرته 1.2 عشان يطلع فوق الكلام'); } else log('ℹ️ الأكشن تحت بس في وش أو حاجة مهمة فوق، فسيبت الكادر'); res(); });
          if (v && v.anchor) items.push({ file: f, anchor: v.anchor, zoom: v.zoom }); }
        res();
      });
    }); }); }, Promise.resolve()).then(function () {
      if (!items.length) return;
      return H.call('ajReframe', { seqId: state.madeId || state.seqId || '', items: items, cfg: hostCfg() }).then(function (r) { (r.log || []).forEach(function (l) { log(l); }); if (!r.ok) log('⚠️ التثبيت: ' + r.error); }, function () {});
    });
  }
  function loudness(files, rmap) {
    var ff = window.AJPlat.ffmpeg(); if (!ff) return Promise.resolve(null);
    var cp = nreq('child_process');
    return files.reduce(function (pr, f) {
      return pr.then(function (best) { return new Promise(function (res) {
        var r = (rmap[f] || [])[0], args = ['-hide_banner', '-nostats'].concat(r ? ['-ss', String(r['in']), '-t', String(r.out - r['in'])] : []).concat(['-i', f, '-vn', '-af', 'ebur128', '-f', 'null', '-']);
        cp.execFile(ff, args, { maxBuffer: 1 << 26 }, function (e, so, se) { var m = String(se || '').match(/Integrated loudness:\s*\n\s*I:\s*(-?[\d.]+|-inf)/); var v = m && m[1] !== '-inf' ? parseFloat(m[1]) : null; res(v === null ? best : (best === null ? v : Math.max(best, v))); });
      }); });
    }, Promise.resolve(null));
  }
  function mogrtMenu(file) { try { var out = nreq('child_process').execFileSync('/usr/bin/unzip', ['-p', file, 'definition.json'], { maxBuffer: 1 << 24 }); var d = JSON.parse(String(out)); var c = d.clientControls.filter(function (x) { return x.type === 13; })[0]; return c.menucontent.map(function (m) { return m.strDB[0].str; }); } catch (e) { return null; } }
  function extras(files, rmap, r) {
    if (!X || !window.cep_node || state.mode === 'breaking') return Promise.resolve();
    var d = state.doc || {}, seqId = state.madeId || state.seqId || '', from = r.start || 0, to = r.end || 0, now = Date.now(), chain = Promise.resolve();
    var dec = X.musicDecision(d, state.mode, $('optMusic').checked ? cfg.music : 'off'), mute = X.wantsMute(d);
    if (dec.on || mute) chain = chain.then(function () {
      var type = $('optMusicType').value || X.storyType(d), used = readJSON(ownLedger(), []).filter(function (x) { return x.kind === 'music'; });
      EXTRA_LEDGERS.forEach(function (f) { used = used.concat(readJSON(f, [])); });
      var pick = dec.on ? X.pickTrack(catalog(), type, used, now, to - from) : null;
      if (dec.on && !pick) log('⚠️ من غير مزيكا: حدد فولدر المزيكا من الإعدادات');
      return loudness(files, rmap).then(function (lufs) {
        var db = X.musicDb(lufs, mute, X.wantsSound && X.wantsSound(d));
        if (X.wantsSound && X.wantsSound(d) && !mute) log('🔊 البريف طالب صوت الفيديو طالع: المزيكا تحته بـ 6 dB زيادة');
        return H.call('ajMusic', { seqId: seqId, file: pick ? pick.track.path : '', db: db, fade: 1, mute: mute, from: from, to: to }).then(function (x) {
          (x.log || []).forEach(function (l) { log(l); });
          if (pick && x.ok) { log('   النوع: ' + type + ' · مناسبة ' + Math.round(pick.fit * 100) + '% · صوت الفوتاج ' + (lufs === null ? 'مفيش' : lufs.toFixed(1) + ' LUFS') + (pick.alts.length ? ' · بدايل: ' + pick.alts.map(function (a) { return a.file; }).join('، ') : '')); record({ kind: 'music', path: pick.track.path, file: pick.track.file, type: type, db: db, seq: seqId, t: now }); }
        });
      });
    }); else log('🔈 من غير مزيكا: ' + dec.why);
    if ($('optReferral').checked && cfg.referral) chain = chain.then(function () {
      var rows = readJSON(ownLedger(), []).filter(function (x) { return x.kind === 'referral'; });
      REF_LEDGERS.forEach(function (f) { rows = rows.concat(readJSON(f, []).map(function (x) { return { type: x.ref, pos: x.pos, t: (+x.t || 0) * (x.t < 1e12 ? 1000 : 1) }; })); });
      var dir = refDir(), menus = {};
      var noSource = !srcHandle() && !(state.links || []).some(function (l) { return l.source && !P.isAgency(l.source, cfg.agencies) && P.cleanHandle(l.source); });
      var has = function (m, item) { var f = nreq('path').join(dir, m); if (!(f in menus)) menus[f] = window.AJPlat.exists(f) ? mogrtMenu(f) : null; return !!menus[f] && X.menuIndex(menus[f], item) >= 0; };
      var ref = X.pickReferral(rows, state.mode, X.referralWithName(state.mode, state.speaker), { noSource: noSource, has: has, ident: state.ident });
      var file = nreq('path').join(dir, ref.mogrt); if (!window.AJPlat.exists(file)) { log('⚠️ موجرت الإحالة مش موجود: ' + file); return; }
      var menu = mogrtMenu(file), idx = menu ? X.menuIndex(menu, ref.item) : 0; if (idx < 0) idx = 0;
      return H.call('ajReferral', { seqId: seqId, mogrt: file, index: idx, start: from + ref.start, secs: 8, label: ref.name + (state.ident === 'main' ? ' · أزرق' : ' · أحمر') }).then(function (x) {
        (x.log || []).forEach(function (l) { log(l); });
        if (x.ok && !x.skipped) record({ kind: 'referral', type: ref.type, pos: ref.pos, item: ref.item, mogrt: ref.mogrt, seq: seqId, t: Date.now() });
      });
    });
    if (X.wantsVoiceSrc && X.wantsVoiceSrc(d)) chain = chain.then(function () {
      return H.call('ajVoiceSrc', { seqId: seqId, mogrt: cfg.voiceSrc || '', start: X.VOICE_AT }).then(function (x) { (x.log || []).forEach(function (l) { log(l); }); if (x.missing) status('موجرت «الصوت من المصدر» مش موجود، حطه بإيدك', 'warn'); });
    });
    if (X.wantsWarning && X.wantsWarning(d)) chain = chain.then(function () {
      var wf = cfg.warning || '';
      if (!window.AJPlat.exists(wf)) { log('⚠️ موجرت التحذير مش متحدد، اختاره من الإعدادات'); return; }
      return H.call('ajWarning', { seqId: seqId, mogrt: wf, title1: X.warnPlan(4).title1 }).then(function (x) { (x.log || []).forEach(function (l) { log(l); }); log('🩸 مشاهد حساسة: البلور على الدم والجثة بس، وراجع كل فريم'); });
    });
    return chain.catch(function (e) { log('⚠️ المزيكا/الإحالة: ' + e.message); });
  }
  function toEnd(rmap) {
    var ks = Object.keys(rmap).filter(function (f) { return rmap[f].length; });
    return ks.reduce(function (p, f) { return p.then(function () { return new Promise(function (res) {
      var go = function (d) {
        var wasEnd = false; rmap[f].forEach(function (r) { if (r.toEnd) { r.out = d > r['in'] ? d : r['in'] + 600; delete r.toEnd; wasEnd = true; } });
        if (d && wasEnd) log('⏱️ ' + AJBase(f) + ': من ' + rmap[f][0]['in'] + 's لآخر الفيديو (' + d.toFixed(1) + 's)');
        if (d) rmap[f].forEach(function (r) { if (r.out > d + 0.04 && r['in'] < d - 0.5) { log('⏱️ ' + AJBase(f) + ': التوقيت لحد ' + r.out + 'ث والفيديو ' + d.toFixed(2) + 'ث بس، القص لآخره (من غير أسود)'); r.out = Math.floor(d * 100) / 100; } });
        res();
      };
      if (SY && SY.runner && SY.runner.duration) SY.runner.duration(f, go); else go(0);
    }); }); }, Promise.resolve());
  }
  function snapRanges(rmap) {
    var K = window.AJSnap, nd = window.cep_node && window.cep_node.require, FF = window.AJPlat && window.AJPlat.ffmpeg && window.AJPlat.ffmpeg();
    if (!K || !nd || !FF) return Promise.resolve();
    var cpm = nd('child_process'), jobs = [];
    Object.keys(rmap).forEach(function (f) { rmap[f].forEach(function (r) { ['in', 'out'].forEach(function (k) { if (r[k] > 0.3 || k === 'out' || state.mode === 'quote') jobs.push({ f: f, r: r, k: k }); }); }); });
    return jobs.reduce(function (p, j) { return p.then(function () { return new Promise(function (res) {
      var t = j.r[j.k], Q = state.mode === 'quote' && K.tight, t0 = Math.max(0, t - (Q ? 1.5 : 1));
      cpm.execFile(FF, ['-v', 'error', '-ss', String(t0), '-t', Q ? '3.5' : '2', '-i', j.f, '-vn', '-ac', '1', '-ar', '8000', '-f', 's16le', '-'], { encoding: 'buffer', maxBuffer: 1 << 22 }, function (e, so) {
        if (!e && so && so.length > 1600) {
          var pcm = new Int16Array(so.buffer, so.byteOffset, Math.floor(so.length / 2)), n = K.snap(K.levels(pcm, 8000), t0, t, j.k);
          if (Q) { var m = K.tight(K.levelsAt(pcm, 8000, 0.02), t0, 0.02, n, j.k, { look: 3 });  if (j.k === 'in' ? m < j.r.out - 1.5 : m > j.r['in'] + 1.5) n = m; }
          if (n !== t && (j.k === 'in' ? n < j.r.out - 1.5 : n > j.r['in'] + 1.5)) { log('✂️ ' + AJBase(j.f) + ': ' + (j.k === 'in' ? 'البداية' : 'النهاية') + ' ' + t + 'ث ← ' + n + (Q ? (j.k === 'in' ? 'ث (على أول كلمة)' : 'ث (بعد آخر كلمة)') : 'ث (في سكتة، مش في نص كلمة)')); j.r[j.k] = n; }
        }
        res();
      });
    }); }); }, Promise.resolve());
  }
  var SHUTTER = '';
  function shots(files, rmap) {
    var ff = window.AJPlat.ffmpeg(), S = window.AJShots; if (!ff || !S) return Promise.resolve();
    var cp = nreq('child_process'), path = nreq('path'), os = nreq('os'), fs = nreq('fs'), bin = path.join(window.AJPlat.appDir, 'bin', 'aasubject'), has = !window.AJPlat.win && fs.existsSync(bin);
    function run(args) { return new Promise(function (res) { cp.execFile(ff, ['-hide_banner'].concat(args), { maxBuffer: 64 << 20, timeout: 300000 }, function (e, so, se) { res(String(se || '')); }); }); }
    function subj(img) { return new Promise(function (res) { cp.execFile(bin, [img], { timeout: 30000 }, function (e, so) { try { res(JSON.parse(so)); } catch (x) { res(null); } }); }); }
    return files.reduce(function (pr, f) { return pr.then(function () {
      var w = 0, h = 0, dur = 0, r = (rmap[f] || [])[0], a, b, list;
      return run(['-i', f]).then(function (info) {
        var d = info.match(/Duration: (\d+):(\d+):([\d.]+)/), v = info.match(/Video:.*?(\d{2,5})x(\d{2,5})/);
        dur = d ? +d[1] * 3600 + +d[2] * 60 + +d[3] : 0; w = v ? +v[1] : 0; h = v ? +v[2] : 0;
        if (!S.wide(w, h) || !dur) return null;
        a = r ? r['in'] : 0; b = r && r.out < 1e8 ? Math.min(r.out, dur) : dur;
        status('بقسم اللقطات...', 'run');
        return run(['-ss', String(a), '-t', String(b - a), '-i', f, '-an', '-vf', "scale=320:-1,select='gt(scene,0.3)',showinfo", '-f', 'null', '-']);
      }).then(function (t) {
        if (t === null) return null;
        var cuts = (t.match(/pts_time:[\d.]+/g) || []).map(function (x) { return a + +x.split(':')[1]; });
        list = S.plan(a, b, cuts);
        if (!has) return list;
        return list.reduce(function (q, s, k) { var rs = [];
          return [0.25, 0.5, 0.75].reduce(function (q2, p) { var img = path.join(os.tmpdir(), 'ajs_' + Date.now() + '_' + k + '.png');
            return q2.then(function () { return run(['-y', '-ss', String(s.a + (s.b - s.a) * p), '-i', f, '-frames:v', '1', '-vf', 'scale=960:-1', img]); }).then(function () { return subj(img); }).then(function (x) { try { fs.unlinkSync(img); } catch (e) {} rs.push(x); });
          }, q).then(function () { s.cx = S.centre(rs); s.x = S.posX(s.cx, w, h); });
        }, Promise.resolve()).then(function () { return list; });
      }).then(function (l) {
        if (!l) return;
        l.forEach(function (s) { if (s.x === undefined) s.x = S.posX(0.5, w, h); });
        return H.call('ajShots', { seqId: state.madeId || state.seqId || '', file: f, shots: l, cfg: hostCfg() }).then(function (x) { (x.log || []).forEach(function (m) { log(m); }); });
      });
    }); }, Promise.resolve()).catch(function (e) { log('⚠️ اللقطات: ' + (e && e.message || e)); });
  }
  function addName() {
    var sp = state.speaker || {};
    if (state.mode !== 'raw' || !sp.name || state.nameDone) return Promise.resolve();
    state.nameDone = true;
    return H.call('ajRawName', { seqId: state.madeId || state.seqId || '', name: sp.name, title: sp.title || '', secs: 5.03, lift: 194 / 1920, color: state.ident === 'main' ? 1 : 0 }).then(function (r) { (r.log || []).forEach(function (l) { log(l); }); });
  }
  function addHook() {
    if (!state.hook || state.hookDone || state.links.length !== 1) return Promise.resolve();
    state.hookDone = true; status('بحط الهوك...', 'run');
    return H.call('ajHook', { 'in': state.hook['in'], out: state.hook.out, shutter: cfg.shutterSfx || SHUTTER }).then(function (r) { (r.log || []).forEach(function (l) { log(l); }); });
  }
  function refDir() { if (cfg.refDir && window.AJPlat.exists(cfg.refDir)) return cfg.refDir; return window.AJPlat.win ? nreq('path').join(nreq('process').env.APPDATA || '', 'Adobe', 'Common', 'Motion Graphics Templates') : nreq('path').join(window.AJPlat.home, 'Library', 'Application Support', 'Adobe', 'Common', 'Motion Graphics Templates'); }
  function setIdent(id, apply) {
    id = id === 'main' ? 'main' : 'now'; var was = state.ident || 'now'; state.ident = id; if ($('fIdent')) $('fIdent').value = id;
    if (!apply || !(state.madeId || state.seqId)) return Promise.resolve();
    if (id === was && apply !== 'force') return Promise.resolve();
    return H.call('ajIdent', { seqId: state.madeId || state.seqId, ident: id, refDir: refDir() }).then(function (r) { (r.log || []).forEach(function (l) { log(l); }); });
  }
  function place2(files, replace) {
    var rmap = {};
    if ($('optCut').checked) state.links.forEach(function (l) { if (l.ranges && l.ranges.length && l.files && l.files.length === 1) rmap[l.files[0]] = l.ranges; });
    if (!files.length) { status('مفيش ملفات أحطها', 'warn'); return Promise.resolve(); }
    return toEnd(rmap).then(function () { return snapRanges(rmap); }).then(ensureSequence).then(function () {
    status('بحط ' + files.length + ' ملف على V1...', 'run');
    var srcSplit = null;
    if (state.links.some(function (l) { return l.source; })) state.links.forEach(function (l) {
      if (!l.source && l.files) l.files.forEach(function (f) { if (files.indexOf(f) > -1) { srcSplit = srcSplit || {}; srcSplit[f] = { off: true, handle: '', iconIndex: -1, icon: '' }; } });
      if (!l.source || !l.files) return; var h = P.isAgency(l.source, cfg.agencies) ? '' : P.cleanHandle(l.source), ic = P.SOURCE_ICONS.indexOf(P.platformOf(l.url));
      l.files.forEach(function (f) { if (files.indexOf(f) > -1) { srcSplit = srcSplit || {}; srcSplit[f] = { handle: h, iconIndex: ic, icon: P.SOURCE_ICONS[ic] }; } });
    });
    var locSplit = null, loc0 = (state.doc && state.doc.location) || '', locNow = trim($('fLoc').value);
    if (state.mode !== 'quote' && state.links.some(function (l) { return l.location && l.location !== loc0; })) state.links.forEach(function (l) {
      (l.files || []).forEach(function (f) { if (files.indexOf(f) > -1) { locSplit = locSplit || {}; locSplit[f] = !l.location || l.location === loc0 ? locNow : l.location; } });
    });
    return H.call('ajPlace', { locSplit: locSplit, files: files, ranges: rmap, replace: replace, useInOut: scope() === 'inout', extend: $('optExtend').checked, cfg: hostCfg(), binName: 'Raw Downloads', srcSplit: srcSplit })
      .then(function (r) {
        (r.log || []).forEach(function (l) { log(l); });
        status(r.ok ? 'الفيديوهات على V1' : 'حصل خطأ في الرص', r.ok ? 'ok' : 'err');
        if (r.ok) state.capStart = r.start || 0;
        return (r.ok ? shots(files, rmap).then(function () { return reframe(files, rmap); }).then(function () { return coverLogos(files, rmap, r, replace); }).then(function () { return extras(files, rmap, r); }).then(function () { return addName(); }).then(function () { return addHook(); }) : Promise.resolve()).then(function () {
        if (r.ok) status('الفيديوهات على V1', 'ok');
        if (r.ok && state.caps.length && state.mode === 'quote' && !state.capsPlaced) {
          state.capsPlaced = true;
          state.capStart = r.start || 0;
          return (state.caps.some(function (c) { return c.synced; }) ? Promise.resolve() : syncCaps(true)).then(function () { return addCaptions(r.start); }).then(function () { return addNames(r.start || 0); }).then(function () {
            fin4();
            if (cfg.autoExport) return exportSeq();
          });
        }
        if (r.ok) { fin4(); }
        if (r.ok && cfg.autoExport) return exportSeq();
        });
      });
    }).catch(function (e) { status(e.message, 'err'); });
  }
  function localPath(f) {
    var fs = window.cep_node && window.cep_node.require ? window.cep_node.require('fs') : null, pth = window.cep_node ? window.cep_node.require('path') : null, os = window.cep_node ? window.cep_node.require('os') : null;
    if (!fs) return '';
    f = String(f).replace(/^~(?=\/)/, os.homedir());
    if (f.charAt(0) === '/' && fs.existsSync(f)) return f;
    var n = AJBase(f), dirs = ['Downloads', 'Desktop', 'Movies'].map(function (x) { return pth.join(os.homedir(), x, n); });
    for (var i = 0; i < dirs.length; i++) if (fs.existsSync(dirs[i])) return dirs[i];
    return '';
  }
  function driveLinks(l, dl, idx, done) {
    var group = state.links.filter(function (x) { return x.url === l.url && !(x.files && x.files.length); });
    group.forEach(function (x) { x.status = 'run'; x.msg = 'Drive'; }); renderLinks();
    status('بنزّل من Google Drive...', 'run');
    D.gdrive({ url: l.url, index: idx, outDir: currentOut }, function (line) { log(line, true); }, function (err, files) {
      if (err || !files || !files.length) { group.forEach(function (x) { x.status = 'err'; x.msg = ''; }); log('❌ ' + l.url + ' : ' + (err ? err.message : 'مفيش ملفات')); renderLinks(); return done(); }
      var vids = files.filter(function (f) { return /\.(mp4|mov|m4v|mkv|webm|mxf|avi)$/i.test(f); });
      if (dl.kind === 'file' || group.length === 1 && vids.length <= 1) { l.files = vids.length ? vids : files; l.status = 'ok'; l.drive = true; l.msg = ''; renderLinks(); return done(); }
      if (!vids.length) vids = files;
      var durs = [], k = 0;
      (function dur() {
        if (k >= vids.length) return choose();
        var f = vids[k++]; if (SY && SY.runner && SY.runner.duration) SY.runner.duration(f, function (d) { durs.push(d || 0); dur(); }); else { durs.push(0); dur(); }
      })();
      function choose() {
        var KP = window.AJDrivePick, need = group.map(KP.needOf), sel = KP.pick(durs, need);
        if (!sel) { log('⚠️ فولدر Drive فيه ' + vids.length + ' فيديو بس واللينكات ' + group.length + '. اختار بإيدك'); sel = group.map(function (_, i) { return Math.min(i, vids.length - 1); }); }
        log('📂 Drive: ' + vids.map(function (f, i) { return AJBase(f) + ' (' + durs[i].toFixed(1) + 'ث)'; }).join(' · '), true);
        if (vids.length === group.length) return apply(sel);
        drivePicker(group, vids, durs, sel, apply);
      }
      function apply(sel) {
        group.forEach(function (x, i) {
          var f = vids[sel[i]], d = durs[sel[i]] || 0; x.files = [f]; x.status = 'ok'; x.drive = true; x.msg = '';
          if (d && x.ranges && x.ranges.length) x.ranges = x.ranges.map(function (r) { return r.out > d ? { in: Math.min(r['in'], Math.max(0, d - 0.5)), out: d } : r; });
          log('✅ فيديو ' + (state.links.indexOf(x) + 1) + ' = ' + AJBase(f) + (d ? ' (' + d.toFixed(1) + 'ث)' : ''));
        });
        renderLinks(); done();
      }
    });
  }
  function drivePicker(group, vids, durs, sel, cb) {
    var nd = window.cep_node && window.cep_node.require, cpm = nd ? nd('child_process') : null, pth = nd ? nd('path') : null, FF = window.AJPlat && window.AJPlat.ffmpeg && window.AJPlat.ffmpeg();
    var box = document.createElement('div');
    box.style.cssText = 'position:fixed;inset:0;z-index:9999;background:rgba(0,0,0,.78);overflow:auto;padding:10px;direction:rtl;font-size:12px';
    var h = '<div style="background:#1e1e1e;border-radius:8px;padding:10px"><b>فولدر Drive فيه ' + vids.length + ' فيديو واللينكات ' + group.length + '</b><div style="opacity:.75;margin:4px 0 8px">اخترت الأقرب للتوقيتات. غيّر لو عايز وبعدين «تمام»</div><div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:8px">';
    vids.forEach(function (f, i) { h += '<div style="width:64px;text-align:center"><img data-i="' + i + '" style="width:64px;height:114px;object-fit:cover;background:#333;border-radius:4px"><div>' + (i + 1) + ' · ' + (durs[i] || 0).toFixed(1) + 'ث</div><div style="opacity:.6;font-size:10px;overflow:hidden;white-space:nowrap">' + AJBase(f) + '</div></div>'; });
    h += '</div>';
    group.forEach(function (x, gi) {
      var r = x.ranges && x.ranges.length ? x.ranges.map(function (q) { return q['in'] + '-' + q.out; }).join(', ') : 'كامل';
      h += '<div style="margin:4px 0">فيديو ' + (state.links.indexOf(x) + 1) + ' (' + r + '): <select data-g="' + gi + '">' + vids.map(function (f, i) { return '<option value="' + i + '"' + (i === sel[gi] ? ' selected' : '') + '>' + (i + 1) + ' · ' + AJBase(f) + ' · ' + (durs[i] || 0).toFixed(1) + 'ث</option>'; }).join('') + '</select></div>';
    });
    h += '<button class="btn sm" data-ok="1" style="margin-top:8px">تمام</button></div>';
    box.innerHTML = h; document.body.appendChild(box);
    if (cpm && FF) vids.forEach(function (f, i) {
      var out = pth.join(nd('os').tmpdir(), 'dzrt_drive_' + i + '_' + Date.now() + '.jpg');
      cpm.execFile(FF, ['-v', 'error', '-y', '-ss', String(Math.min(1, (durs[i] || 2) / 2)), '-i', f, '-frames:v', '1', '-vf', 'scale=128:-2', out], function (e) {
        var im = box.querySelector('img[data-i="' + i + '"]'); if (!e && im) im.src = 'file://' + out + '?' + Date.now();
      });
    });
    box.querySelector('[data-ok]').onclick = function () {
      var s = group.map(function (_, gi) { return +box.querySelector('select[data-g="' + gi + '"]').value; });
      box.remove(); cb(s);
    };
  }
  function downloadAll() {
    if (!D.available) return status('Node مش شغال في البانل', 'err');
    if (!state.links.length) return status('مفيش روابط. ارجع للخطوة 1', 'warn');
    var btn = $('btnNext'); btn.disabled = true; busy = true; $('btnNewVideo').classList.remove('ready');
    clearLog(); status('بنزّل...', 'run');
    H.call('ajProjectDir').then(function (r) { return r.path; }).catch(function () { return ''; }).then(function (proj) {
      currentOut = outDir(proj);
      log('📁 ' + currentOut, true);
      var all = [], i = 0;
      function next() {
        if (i >= state.links.length) {
          btn.disabled = false; busy = false; state.downloaded = all;
          var manual = state.links.filter(function (l) { return l.status === 'manual' || l.status === 'err'; }).length;
          if (manual) log('✋ ' + manual + ' لينك محتاج تنزيل يدوي. نزّله وبعدين "إضافة ملفات من الجهاز".');
          return place(all, $('optReplace').checked);
        }
        var l = state.links[i], idx = i + 1; i++;
        if (l.local && l.files && l.files.length) { log('📂 من الجهاز: ' + AJBase(l.files[0])); all = all.concat(l.files); return next(); }
        if (l.drive && l.files && l.files.length) { all = all.concat(l.files); return next(); }
        var dl = D.driveLink && D.driveLink(l.url);
        if (dl && D.gdrive) return driveLinks(l, dl, idx, function () { (l.files || []).forEach(function (f) { all.push(f); }); next(); });
        if (l.status === 'manual') {
          if (l.files && l.files.length) { all = all.concat(l.files); return next(); }
          status('بدوّر على ملف الوكالة في Downloads...', 'run');
          return D.takeFromDownloads(function (fs) { return P.matchFile(l.url, fs); }, idx, currentOut, function (e, file, from) {
            if (e || !file) { log(e ? '❌ ' + e.message : '✋ ' + l.url + ' : وكالة، نزّله يدوي'); return next(); }
            l.status = 'ok'; l.msg = 'Downloads'; l.files = [file]; all.push(file); renderLinks();
            log('✅ لقيت ملف الوكالة في Downloads: ' + AJBase(from));
            next();
          });
        }
        l.status = 'run'; l.msg = ''; renderLinks();
        status('بنزّل ' + idx + ' من ' + state.links.length + '...', 'run');
        var useTg = isTelegram(l) && D.tgReady && D.tgReady();
        track((useTg ? D.tgDownload : D.download)({ url: l.url, index: idx, outDir: currentOut, browser: cfg.browser, ytdlpPath: cfg.ytdlp, onRetry: track }, function (line) {
          var m = line.match(/(\d{1,3}\.\d)%/);
          if (m) { l.msg = m[1]; renderLinks(); } else if (!/^\[download\]/.test(line)) log(line, true);
        }, function (err, files) {
          if (err && isTelegram(l)) {
            log('⚠️ ' + err.message);
            if (!useTg) log('💡 عشان فيديوهات تيليجرام الكبيرة تنزل لوحدها: الإعدادات ← "ربط تيليجرام" (مرة واحدة).');
            return viaTelegram(l, next);
          }
          if (err) { l.status = 'err'; l.msg = ''; log('❌ ' + l.url + ' : ' + err.message); }
          else {
            if (files.length > 1 && l.mediaOrder) { if (l.mediaOrder === 'left') files = files.slice().reverse(); log('↔️ ' + files.length + ' فيديو في البوست: ' + (l.mediaOrder === 'left' ? 'اليسار الأول' : 'اليمين الأول') + (l.whole ? '، كل واحد كامل' : '')); }
            l.status = 'ok'; l.msg = files.length > 1 ? '(' + files.length + ')' : ''; l.files = files; all = all.concat(files);
          }
          renderLinks(); next();
        }));
      }
      next();
    });
  }
  $('btnAddFiles').onclick = function () {
    var files = H.chooseFiles();
    if (!files.length) return;
    var wait = state.links.filter(function (l) { return (l.status === 'manual' || l.status === 'err') && !(l.files && l.files.length); });
    var got = [];
    wait.forEach(function (l) { var f = P.matchFile(l.url, files)[0]; if (f && !got.some(function (g) { return g.f === f; })) got.push({ l: l, f: f }); });
    if (state.links.length > 1 && got.length && got.length === files.length) {
      got.forEach(function (g) { g.l.files = [g.f]; g.l.status = 'ok'; g.l.msg = ''; }); renderLinks();
      if ($('optReplace').checked && state.links.every(function (x) { return x.files && x.files.length; })) return placeLate(got[0].l);
      return got.reduce(function (p, g) { return p.then(function () { return placeLate(g.l); }); }, Promise.resolve());
    }
    if (files.length === 1 && state.links.length === 1 && wait.length === 1) { wait[0].files = files.slice(); wait[0].status = 'ok'; wait[0].msg = ''; renderLinks(); }
    else if (files.length === 1 && state.links.length > 1 && wait.length === 1) { wait[0].files = files.slice(); wait[0].status = 'ok'; wait[0].msg = ''; renderLinks(); placeLate(wait[0]); return; }
    place(files, false);
  };
  $('btnPlaceDone').onclick = function () { place(currentOut ? D.listVideos(currentOut) : state.downloaded, $('optReplace').checked); };
  var AJBlur = window.AJBlur = (function () {
    function fs() { return nreq('fs'); } function pth() { return nreq('path'); }
    function file() { return pth().join(window.AJPlat.appDir, 'blur-pending.json'); }
    function all() { return readJSON(file(), {}); }
    function put(o) { try { fs().mkdirSync(window.AJPlat.appDir, { recursive: true }); fs().writeFileSync(file(), JSON.stringify(o, null, 1)); } catch (e) { log('⚠️ البلور: ' + e.message); } }
    function where() {
      return new Promise(function (res) { window.__adobe_cep__.evalScript('(function(){try{return String(app.project.path)+"|"+(app.project.activeSequence?app.project.activeSequence.sequenceID+"|"+app.project.activeSequence.name:"|")}catch(e){return "|"}})()', function (r) { var x = String(r || '').split('|'); res({ path: x[0], seqId: state.madeId || state.seqId || x[1], seqName: x[2] }); }); });
    }
    function keyOf(w) { return w.path + '|' + w.seqId; }
    function refresh() {
      var b = $('btnBlurApply'); if (!b) return Promise.resolve(0);
      return where().then(function (w) { var n = ((all()[keyOf(w)] || {}).covers || []).length; b.classList.toggle('hidden', !n); b.querySelector('.t').textContent = 'طبّق البلور (' + n + ')'; return n; });
    }
    function add(covers, replace) {
      return where().then(function (w) {
        if (!w.path || !w.seqId) throw new Error('مفيش سيكونس مفتوحة');
        var o = all(), k = keyOf(w), cur = o[k] || { path: w.path, seqId: w.seqId, seqName: w.seqName, covers: [] };
        if (replace) cur.covers = cur.covers.filter(function (c) { return (c.label || 'لوجو') !== 'لوجو'; });
        cur.covers = cur.covers.concat(covers); o[k] = cur; put(o); refresh(); return cur.covers.length;
      });
    }
    function py() {
      var v = window.AJPlat.venvPy('venv'); if (window.AJPlat.exists(v)) return v;
      return window.AJPlat.findBin(window.AJPlat.win ? ['python', 'py'] : ['python3'], null) || 'python3';
    }
    function run(job, proj, bak) {
      var jf = pth().join(window.AJPlat.appDir, 'blur-job.json'); fs().writeFileSync(jf, JSON.stringify(job));
      var ext = window.AJPlat.fromURL(window.__adobe_cep__.getSystemPath('extension'));
      return new Promise(function (res) {
        nreq('child_process').execFile(py(), [pth().join(ext, 'tools', 'blurmask.py'), 'apply', proj, jf, bak], { env: window.AJPlat.env(), maxBuffer: 1 << 24, timeout: 240000 }, function (e, out, err) {
          var r = null; try { r = JSON.parse(String(out).trim().split('\n').pop()); } catch (x) {}
          res(r || { ok: false, error: (e && e.message) || String(err || out).slice(-300) });
        });
      });
    }
    function hold() { return pth().join(window.AJPlat.appDir, 'dzrt-hold', 'DZRT hold.prproj'); }
    function applyTrack() {
      var w, cur;
      return where().then(function (x) {
        w = x; cur = all()[keyOf(w)];
        if (!cur || !cur.covers.length) throw new Error('مفيش بلور مستني على السيكونس دي');
        var list = window.AJExtras.mergeCovers(cur.covers);
        status('بحط البلور على تراك واحد...', 'run');
        return H.call('ajCover', { covers: list, amount: 3, replace: false, oneTrack: true });
      }).then(function (x) {
        (x.log || []).forEach(function (l) { log(l); });
        if (!x.ok) throw new Error('البلور متحطش، افتح التفاصيل');
        var all2 = all(); delete all2[keyOf(w)]; put(all2); refresh();
        status('البلور اتحط على تراك واحد ✔', 'ok');
      }).catch(function (e) { log('❌ البلور: ' + e.message); status('البلور متحطش', 'err'); });
    }
    function apply() {
      if (cfg.blurMode !== 'maskclose') return applyTrack();
      var w, cur, bak, closed = false;
      return where().then(function (x) {
        w = x; cur = all()[keyOf(w)];
        if (!cur || !cur.covers.length) throw new Error('مفيش بلور مستني على السيكونس دي');
        var d = pth().join(window.AJPlat.appDir, 'blur-backups'); fs().mkdirSync(d, { recursive: true });
        bak = pth().join(d, pth().basename(w.path, '.prproj') + '-' + new Date().toISOString().replace(/[:.]/g, '-') + '.prproj');
        status('بحفظ وأقفل ' + pth().basename(w.path) + ' عشان أحط البلور على V1...', 'run');
        return H.call('ajBlurClose', { path: w.path, seqId: w.seqId, hold: hold() });
      }).then(function (c) {
        if (!c.ok) throw new Error(c.error); closed = true;
        return run({ seq: w.seqId, amount: 3, covers: cur.covers }, w.path, bak);
      }).then(function (r) {
        (r.log || []).forEach(function (l) { log(l); });
        if (!r.ok) throw new Error('التعديل فشل: ' + r.error);
        status('بفتح البروجكت تاني...', 'run');
        return H.call('ajBlurOpen', { path: w.path, seqId: w.seqId, hold: hold() }).then(function (o) {
          if (!o.ok) throw new Error('الفتح بعد البلور فشل: ' + o.error);
          var all2 = all(); delete all2[keyOf(w)]; put(all2); refresh();
          log('🫥 البلور اتحط على V1 نفسه: ' + o.blurs + ' إيفكت، من غير ولا تراك. النسخة القديمة: ' + bak);
          status('البلور اتحط على V1 ✔', 'ok');
        });
      }).catch(function (e) {
        log('❌ البلور: ' + e.message);
        if (!closed) { status('البلور متحطش', 'err'); return; }
        try { if (bak && fs().existsSync(bak)) fs().copyFileSync(bak, w.path); } catch (x) { log('❌ مقدرتش أرجّع النسخة: ' + bak); }
        return H.call('ajBlurOpen', { path: w.path, seqId: w.seqId, hold: hold() }).then(function (o) { log(o.ok ? '↩️ رجّعت البروجكت زي ما كان وفتحته' : '❌ افتح البروجكت بإيدك: ' + w.path); status('البلور متحطش، البروجكت زي ما كان', 'err'); });
      });
    }
    return { add: add, apply: apply, refresh: refresh, list: function () { return all(); } };
  })();
  if ($('btnBlurApply')) { $('btnBlurApply').onclick = function () { var b = this; b.disabled = true; AJBlur.apply().then(function () { b.disabled = false; }); }; setTimeout(function () { AJBlur.refresh(); }, 1500); }
  $('btnOpenFolder').onclick = function () {
    if (currentOut) return D.openFolder(currentOut);
    H.call('ajProjectDir').then(function (r) { D.openFolder(D.join(r.path ? D.dirname(r.path) : D.home, 'Raw_Downloads')); });
  };
  function exportSeq() {
    if (!cfg.preset) { if (window.DZSettings) DZSettings.open('raw'); else go('settings'); return status('اختار بريسيت الإكسبورت (.epr) من الإعدادات', 'warn'); }
    return H.call('ajProjectDir').then(function (r) {
      var dir = cfg.exportDir || D.join(r.path ? D.dirname(r.path) : D.home, 'Exports', today());
      var name = today().replace(/-/g, '') + '_' + videoTitle().replace(/\s+/g, '_');
      status('ببعت للـ Media Encoder...', 'run');
      return H.call('ajExport', { preset: cfg.preset, outDir: dir, fileName: name, start: cfg.autoStart, inOut: false });
    }).then(function (r) {
      if (!r) return;
      if (r.ok) { log('✅ في الـ Queue: ' + r.out); status(cfg.autoStart ? 'الإكسبورت بدأ في Media Encoder' : 'اتضاف للـ Queue في Media Encoder', 'ok'); }
      else status(r.error, 'err');
    }).catch(function (e) { status(e.message, 'err'); });
  }
  $('btnExport').onclick = exportSeq;
  $('btnPickPreset').onclick = function () {
    if (!(window.cep && window.cep.fs)) return;
    var r = window.cep.fs.showOpenDialog(false, false, 'اختار بريسيت الإكسبورت', '', ['epr']);
    if (r && r.data && r.data[0]) { $('sPreset').value = window.AJPlat ? window.AJPlat.native(r.data[0]) : r.data[0]; }
  };
  $('btnInspect').onclick = function () {
    clearLog(); $('logWrap').open = true;
    H.call('ajInspect', { tracks: [cfg.titleTrack, cfg.sourceTrack, cfg.dateTrack] }).then(function (r) {
      if (!r.ok) return status(r.error, 'err');
      status('نتيجة الفحص في التفاصيل', 'ok');
      r.items.forEach(function (it) {
        log('■ V' + it.track + '  ' + it.clip + (it.disabled ? '  (Disabled)' : ''));
        it.params.forEach(function (p) { log((p.name || '(بدون اسم)') + '  [' + p.kind + ']  =  ' + String(p.value).slice(0, 60), true); });
      });
    }).catch(function (e) { status(e.message, 'err'); });
  };
  $('btnTgLogin').onclick = function () {
    D.tgLogin();
    status(D.tgReady() ? 'تيليجرام متربط. فتحتلك الترمنال لو عايز تعيد الربط' : 'كمّل الربط في الترمنال اللي اتفتح', 'run');
  };
  $('btnCheckTools').onclick = function () {
    clearLog(); $('logWrap').open = true;
    var y = D.ytdlp(cfg.ytdlp), f = D.ffmpeg();
    log(f ? '✅ ffmpeg: ' + f : '⚠️ ffmpeg مش موجود: التنزيل شغال بس الجودة ممكن تقل، والترجمة وتغطية اللوجو مش هيشتغلوا. شغّل ' + window.AJPlat.installer);
    var W = window.AJSync && window.AJSync.runner;
    log(W && W.ready() ? '✅ Whisper (تفريغ الكلام ومزامنة الترجمة)' : '⚠️ Whisper مش متسطب: مزامنة الترجمة وتفريغ الكلام مش هيشتغلوا. شغّل ' + window.AJPlat.installer);
    if (!y) {
      status('بنزّل yt-dlp...', 'run');
      D.installYtdlp(function (err, p) { if (err) status(err.message, 'err'); else { log('✅ yt-dlp: ' + p); status('yt-dlp اتسطب', 'ok'); } });
      return;
    }
    D.version(y, function (v) { log('✅ yt-dlp ' + (v || '') + ': ' + y); status('الأدوات جاهزة', 'ok'); });
  };
  function lockSeq(id, name) { return H.call('ajLock', { id: id, name: name }).then(function (r) { if (r && r.locked) log('🔒 البانل مقفول على «' + name + '» في ' + r.project + '، مش هيلمس أي سيكونس تانية'); else log('⚠️ القفل: ' + ((r && r.error) || 'مقفلش')); }, function () {}); }
  function unlockSeq() { if (H.available) H.call('ajLock', {}).then(null, function () {}); }
  function linkSeq(id, name) {
    state.seqId = id; state.seqMade = name; lockSeq(id, name);
    var c = $('editChip'); c.textContent = 'تعديل: ' + name; c.classList.remove('hidden');
    document.querySelector('.card.tmpl').classList.add('editing');
  }
  function unlinkSeq() {
    state.seqId = null; unlockSeq(); $('editChip').classList.add('hidden');
    document.querySelector('.card.tmpl').classList.remove('editing');
  }
  function resetQuiet() {
    unlockSeq();
    $('docText').value = ''; ['fTemp', 'fFixed', 'fLoc', 'fDate', 'fSrc'].forEach(function (id) { $(id).value = ''; }); $('fIcon').selectedIndex = 0; $('missing').innerHTML = '';
    state.links = []; state.notes = ''; state.downloaded = []; state.seqMade = null; state.subs = []; state.caps = []; state.subOverride = {}; state.capsPlaced = false; state.capsDone = false; state.capStart = 0;
    state.speaker = { name: '', title: '' }; state.modeManual = false; state.docQuote = false; currentOut = null; done = {};
    ['temp', 'fixed'].forEach(function (k) { state[k].k = 0; state[k].alt = 0; state[k].options = []; state[k].lines = []; state[k].doc = null; });
    unlinkSeq(); state.thumb = state.thumbPhoto = ''; if (window.AJTh && AJTh.reset) AJTh.reset();
  }
  $('btnReadBack').onclick = function () {
    if (!H.available) return;
    H.call('ajReadBack', { cfg: hostCfg() }).then(function (r) {
      if (!r.ok) return status(r.error, 'err');
      resetQuiet();
      var quote = !!(r.speaker || (r.left && r.left.text) || (r.hasInfo && !r.fixed));
      if (r.temp) $('fTemp').value = r.temp.join(' ').replace(/ـ/g, '').replace(/\s+/g, ' ').trim();
      if (r.fixed) $('fFixed').value = r.fixed.join(' ').replace(/ـ/g, '').replace(/\s+/g, ' ').trim();
      var locIdx = cfg.infoLocIdx === undefined ? 0 : cfg.infoLocIdx;
      if (r.right) { if (r.right.icon === locIdx && quote) $('fLoc').value = r.right.text; else $('fDate').value = r.right.text; }
      if (r.left && r.left.text) $('fLoc').value = r.left.text;
      if (r.fixedLoc) $('fLoc').value = r.fixedLoc;
      if (r.source) { $('fSrc').value = r.source.handle; if (r.source.icon >= 0) $('fIcon').value = r.source.icon; }
      state.speaker = r.speaker || { name: '', title: '' };
      linkSeq(r.id, r.name);
      state.modeManual = true; setMode(quote ? 'quote' : 'raw', 'من السيكونس');
      renderAll();
      if (r.temp && r.temp.length) { state.temp.lines = r.temp; renderSplit('splitTemp', state.temp, capOf('temp'), false); }
      if (r.fixed && r.fixed.length) { state.fixed.lines = r.fixed; renderSplit('splitFixed', state.fixed, capOf('fixed'), true); }
      renderPreview(); done = { 1: true, 2: true };
      log('📂 قريت العناوين من "' + r.name + '" زي ما هي على التايملاين دلوقتي. لما تدوس طبّق هيتكتب على نفس السيكونس');
      status('قريت بيانات "' + r.name + '". عدّل ودوس طبّق', 'ok');
      go(3);
    }).catch(function (e) { status(e.message, 'err'); });
  };
  loadSettingsUI(); renderAll(); pickMode(); go(1); loadSeqs();
  if (H.available) document.body.classList.add('connected');
  if (H.available) H.call('ajInfo').then(function (r) { $('seqName').textContent = r.seq || 'مفيش سيكونس مفتوحة'; }).catch(function () {});
  else $('seqName').textContent = 'معاينة برا بريمير';
})();
