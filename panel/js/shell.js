/* DZRT - AJA 1.0.5 */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var qa = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };
  var H = window.AJHost;
  var req = (window.cep_node && window.cep_node.require) || null;
  function esc(x) { return String(x).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  var VIEW_KEY = 'ajraw.view', APP = 'DZRT - AJA';
  function view(v) {
    document.body.classList.remove('v-home', 'v-raw', 'v-brk');
    document.body.classList.add('v-' + v);
    try { localStorage.setItem(VIEW_KEY, v); } catch (e) {}
    $('appTitle').innerHTML = v === 'home' ? APP : '<span class="crumb">' + APP + '</span><span class="sep">›</span>' + (v === 'brk' ? 'عاجل' : 'فيديو خام');
    $('appIcon').setAttribute('href', v === 'brk' ? '#i-zap' : v === 'raw' ? '#i-clapperboard' : '#i-layers');
    if (v === 'brk' && window.DZBreaking) window.DZBreaking.show();
  }
  var TOOLS = [
    { id: 'raw', name: 'فيديو خام', icon: 'clapperboard', accent: 'gold', desc: 'من دوك المحرر لسيكونس جاهزة: عناوين وتنزيل ورص وترجمة' },
    { id: 'brk', name: 'عاجل', icon: 'zap', accent: 'red', desc: 'من أسانا لسيكونس عاجل جاهزة: كروت وكشيدة وتايم لاين ومزيكا' }
  ];
  $('home').innerHTML = '<div class="homeHead"><b>الأدوات</b></div>' + TOOLS.map(function (t) {
    return '<button class="tool acc-' + t.accent + '" data-view="' + t.id + '"><span class="toolGo"><svg class="ic"><use href="#i-arrow-left"/></svg></span><span class="toolIc"><svg class="ic"><use href="#i-' + t.icon + '"/></svg></span>' +
      '<span class="toolTx"><b>' + esc(t.name) + '</b><span>' + esc(t.desc) + '</span></span></button>';
  }).join('');
  if (window.AJPlat && window.AJPlat.win) {
    qa('[title*="Cmd"]').forEach(function (x) { x.title = x.title.replace(/Cmd/g, 'Ctrl'); });
    qa('kbd, .keys + *, span').forEach(function (x) { if (!x.children.length && /Cmd|⌘/.test(x.textContent)) x.textContent = x.textContent.replace(/Cmd/g, 'Ctrl').replace(/⌘(?=\S)/g, 'Ctrl+').replace(/⌘/g, 'Ctrl'); });
  }
  qa('#home .tool').forEach(function (b) { b.onclick = function () { view(b.getAttribute('data-view')); }; });
  var HIDE_KEY = 'dzrt.homeHidden';
  function hiddenTools() { try { var a = JSON.parse(localStorage.getItem(HIDE_KEY)); return Array.isArray(a) ? a : []; } catch (e) { return []; } }
  var none = document.createElement('div'); none.id = 'homeNone'; none.className = 'homeNone hidden';
  none.innerHTML = '<span>كل الكروت مخفية</span><button class="btn ghost sm">إظهار الكروت</button>';
  none.querySelector('button').onclick = function () { window.DZSettings.open('gen'); };
  $('home').insertBefore(none, $('home').querySelector('.copyr'));
  function homeCards() {
    var h = hiddenTools(), left = 0;
    qa('#home .tool').forEach(function (b) { var off = h.indexOf(b.getAttribute('data-view')) > -1; b.classList.toggle('hidden', off); if (!off) left++; });
    none.classList.toggle('hidden', left > 0);
  }
  homeCards();
  document.addEventListener('keydown', function (e) { if ((e.metaKey || e.ctrlKey) && e.shiftKey && (e.key === 'h' || e.key === 'H')) { e.preventDefault(); view('home'); } });
  $('btnHome').onclick = function () { view('home'); };
  view('home');
  function tagline() { var v = ''; try { v = localStorage.getItem('off.tagline') || ''; } catch (e) {} $('tagline').textContent = v; $('tagline').classList.toggle('hidden', !v); $('sTagline').value = v; }
  $('sTagline').addEventListener('input', function () { try { localStorage.setItem('off.tagline', this.value.trim()); } catch (e) {} tagline(); });
  tagline();
  var rawNow = -1;
  function rawPoll() {
    if (!document.body.classList.contains('v-raw') || !window.AJRaw || !H.available || document.hidden) return;
    var R = window.AJRaw.caps(); if (!R.caps.length || !R.placed) return;
    H.call('ajSubPlayhead').then(function (r) {
      var rows = $('subsList').children, t = r.ok ? r.t - R.start : -1, idx = -1;
      for (var i = 0; i < R.caps.length; i++) if (t >= R.caps[i].start && t < R.caps[i].end) { idx = i; break; }
      if (idx === rawNow) return;
      if (rows[rawNow]) rows[rawNow].classList.remove('now');
      rawNow = idx; if (rows[idx]) rows[idx].classList.add('now');
    }).catch(function () {});
  }
  setInterval(rawPoll, 500);
  $('subsList').addEventListener('mouseover', function (e) { var tc = e.target.closest && e.target.closest('.tc'); if (tc && window.AJRaw && window.AJRaw.caps().placed) tc.classList.add('seekable'); });
  $('subsList').addEventListener('click', function (e) {
    var tc = e.target.closest && e.target.closest('.tc'); if (!tc || !window.AJRaw) return;
    var R = window.AJRaw.caps(); if (!R.placed) return;
    var i = Array.prototype.indexOf.call($('subsList').children, tc.parentNode);
    if (R.caps[i] && H.available) H.call('ajSubSeek', { t: R.start + R.caps[i].start }).catch(function () {});
  });
  function fieldOf(id) { var e = $(id); return e && e.closest('.field'); }
  (function build() {
    document.body.appendChild($('stSheetBg')); document.body.appendChild($('stSheet'));
    var gen = $('uGen'), raw = $('uRaw'), old = document.querySelector('.step[data-step="settings"]');
    gen.appendChild(fieldOf('sTagline'));
    gen.appendChild(fieldOf('sGeminiKey')); gen.appendChild(fieldOf('sGeminiModel'));
    var TITLES = ['التنزيل', 'الإكسبورت', 'العناوين والتراكات', 'ترجمة الخام'];
    Array.prototype.slice.call(old.querySelectorAll('.card')).forEach(function (c, i) {
      if (!c.querySelector('input, select')) { c.remove(); return; }
      var h = document.createElement('div'); h.className = 'uSec'; h.textContent = TITLES[i] || ''; raw.appendChild(h); raw.appendChild(c);
    });
    var acts = old.querySelector('.actions'); if (acts) { var ha = document.createElement('div'); ha.className = 'uSec'; ha.textContent = 'أدوات'; raw.appendChild(ha); raw.appendChild(acts); }
    $('btnSave').classList.add('hidden');
    old.remove();
    function secBefore(el, txt) { var h = document.createElement('div'); h.className = 'uSec'; h.textContent = txt; el.parentNode.insertBefore(h, el); }
    secBefore(fieldOf('sTagline'), 'الواجهة'); secBefore(fieldOf('sGeminiKey'), 'Gemini (اختياري)');
    var hc = document.createElement('div'); hc.id = 'uCards'; hc.className = 'card uCards';
    hc.innerHTML = TOOLS.map(function (t) { return '<label class="switch row"><input type="checkbox" data-tool="' + t.id + '"' + (hiddenTools().indexOf(t.id) < 0 ? ' checked' : '') + '><span class="track"></span>' + esc(t.name) + '</label>'; }).join('');
    gen.insertBefore(hc, gen.firstChild); secBefore(hc, 'الكروت الظاهرة في الصفحة الرئيسية');
    hc.addEventListener('change', function () {
      var off = qa('input', hc).filter(function (i) { return !i.checked; }).map(function (i) { return i.getAttribute('data-tool'); });
      try { localStorage.setItem(HIDE_KEY, JSON.stringify(off)); } catch (e) {}
      homeCards(); savedFx();
    });
    ['upBox', 'dzFilesCard'].forEach(function (id) { gen.insertBefore($(id), gen.firstChild); }); secBefore($('dzFilesCard'), 'ملفاتك'); secBefore($('upBox'), 'التحديث');
    $('home').insertBefore($('upBar'), $('home').querySelector('.homeHead').nextSibling);
  })();
  var tabNow = 'gen';
  function tab(tn) { tabNow = tn; qa('#uTabs button').forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-t') === tn); }); qa('#stSheet .uPane').forEach(function (p) { p.classList.toggle('hidden', p.getAttribute('data-t') !== tn); }); $('stSheet').querySelector('.uBody').scrollTop = 0; }
  qa('#uTabs button').forEach(function (b) { b.onclick = function () { tab(b.getAttribute('data-t')); }; });
  function sheet(on, tn) {
    if (on) tab(tn || (document.body.classList.contains('v-raw') ? 'raw' : 'gen'));
    if (!on && document.activeElement && $('stSheet').contains(document.activeElement)) document.activeElement.blur();
    var was = $('stSheet').classList.contains('on');
    $('stSheet').classList.toggle('on', on); $('stSheetBg').classList.toggle('hidden', !on); $('stSheet').setAttribute('aria-hidden', on ? 'false' : 'true'); $('btnGear').classList.toggle('on', on);
    if (on && !was) setTimeout(function () { var b = document.querySelector('#uTabs .on'); if (b) b.focus(); }, 60);
    if (!on && was) $('btnGear').focus();
  }
  window.DZSettings = { open: function (tn) { sheet(true, tn); } };
  $('btnGear').onclick = function (e) { e.preventDefault(); sheet(!$('stSheet').classList.contains('on')); };
  var saveT = null, dirty = false;
  function autosave() { if (!dirty) return; dirty = false; window.AJRawSettings.save(); savedFx(); }
  function savedFx() { clearTimeout(savedFx.t); $('uSaved').classList.add('on'); savedFx.t = setTimeout(function () { $('uSaved').classList.remove('on'); }, 1200); }
  ['uGen', 'uRaw'].forEach(function (id) {
    $(id).addEventListener('change', function (e) { if (e.target.id && /^s[A-Z]/.test(e.target.id) && e.target.id !== 'sTagline') { dirty = true; autosave(); } });
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && $('stSheet').classList.contains('on')) sheet(false); });
  $('btnPickPreset').addEventListener('click', function () { setTimeout(function () { dirty = true; autosave(); }, 0); });
  ['sTagline'].forEach(function (id) { $(id).addEventListener('change', savedFx); });
  ['btnInspect', 'btnCheckTools', 'btnTgLogin'].forEach(function (id) { $(id).addEventListener('click', function () { sheet(false); view('raw'); var lw = $('logWrap'); if (lw) lw.open = true; }); });
  var rs = document.createElement('button'); rs.id = 'uReset'; rs.className = 'btn ghost sm'; rs.innerHTML = '<svg class="ic"><use href="#i-history"/></svg>رجّع الأطوال والتراكات للافتراضي';
  rs.onclick = function () { if (window.confirm('ترجّع أطوال السطور والتراكات والأيقونات للافتراضي؟ المسارات والبريسيت مش هيتلمسوا.')) { window.AJRawSettings.reset(); savedFx(); } };
  var ra = $('uRaw').querySelector('.actions'); if (ra) ra.appendChild(rs);
  $('stSheetX').onclick = $('stSheetBg').onclick = function () { sheet(false); };
})();
