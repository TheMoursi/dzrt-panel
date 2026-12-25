/* DZRT - AJA 1.0.4 */
(function (root) {
  'use strict';
  var R = '#D91615', O = '#EF6E1F', GR = '#00C298', B = '#1046E5';
  var PLATFORMS = [
    ['aj_now', 'الجزيرة الآن', R, 'AJ Now', 'ripple Now'], ['aj_logo', 'الجزيرة الرئيسية', B, 'AJ Logo', 'ripple AJ'],
    ['palestine', 'فلسطين', GR], ['quds', 'قدس', O], ['egypt', 'مصر', R], ['sudan', 'السودان', GR], ['lebanon', 'لبنان', R], ['turkey', 'تركيا', R],
    ['jordan', 'الأردن', GR], ['yemen', 'اليمن', O], ['gulf', 'الخليج', '#7231FF'], ['iraq', 'العراق', R], ['tunisia', 'تونس', R], ['libya', 'ليبيا', GR],
    ['algeria', 'الجزائر', GR], ['morocco', 'المغرب', R], ['mauritania', 'موريتانيا', O], ['africa', 'إفريقيا', O], ['china', 'الصين', B],
    ['europe', 'أوروبا', B, 'أوربا'], ['russia', 'روسيا', B], ['iran', 'إيران', B], ['kurdistan', 'كوردستان العراق', O], ['qatar', 'قطر', '#9E1945']
  ].map(function (x) { return { key: x[0], label: x[1], color: x[2], logo: x[3] || x[1], ripple: x[4] || '', banner: !x[4] }; });
  var PALETTES = { '#D91615': 'مصر.تركيا.لبنان.العراق.المغرب.تونس', '#EF6E1F': 'موريتانيا.افريقيا.اليمن.القدس', '#00C298': 'فلسطين.الجزائر.ليبيا.السودان.الأردن', '#1046E5': 'روسيا.الصين.أوروبا', '#7231FF': 'الخليج', '#9E1945': 'قطر' };
  var PROGRAMS = [['', 'بدون شعار فقرة'], ['مراسلو', 'مراسلو'], ['مقابلات خاصة', 'مقابلات خاصة'], ['خلف الخطوط', 'خلف الخطوط'], ['تصويب', 'تصويب'], ['حكاية غنوة', 'حكاية غنوة'],
    ['اصوات من السماء', 'أصوات من السماء'], ['مهن رمضانية', 'مهن رمضانية'], ['مقابلات خاصة كردستان', 'مقابلات خاصة كردستان'], ['اصل الحكاية', 'أصل الحكاية'],
    ['حكاية طبق', 'حكاية طبق'], ['ببساطة', 'ببساطة'], ['ايجاز', 'إيجاز'], ['ما القصة', 'ما القصة']].map(function (x) { return { key: x[0], label: x[1] }; });
  var MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  function platform(k) { return PLATFORMS.filter(function (p) { return p.key === k; })[0] || null; }
  function z(n) { return ('0' + n).slice(-2); }
  function ymd(d) { return d.getFullYear() + '-' + z(d.getMonth() + 1) + '-' + z(d.getDate()); }
  var INV = /[​-‏‪-‮⁦-⁩﻿]/g;
  function key(s) { return String(s).replace(INV, '').normalize('NFC').replace(/\s+/g, ' ').trim().toLowerCase(); }
  function bytes(s) { try { return unescape(encodeURIComponent(s)).length; } catch (e) { return 1e9; } }
  function cut(s, max) { while (bytes(s) > max) { var k = s.lastIndexOf(' '); s = k > 0 ? s.slice(0, k) : s.slice(0, -1); } return s; }
  function folderName(s) {
    return cut(String(s).replace(INV, '').replace(/ـ/g, '').replace(/[:\/\\]/g, '-').replace(/[*?<>|\x00-\x1f]+/g, ' ').replace(/\s+/g, ' ').replace(/^[\s.]+|[\s.]+$/g, ''), 200);
  }
  function videoName(s) { return cut(String(s).replace(INV, '').replace(/ـ/g, '').replace(/[\/\\:*?"<>|\x00-\x1f]+/g, ' ').replace(/\s+/g, ' ').replace(/^[\s.]+|[\s.]+$/g, ''), 170); }
  function monthDir(have, d) { var m = MON[d.getMonth()] + '_production'; return have.filter(function (x) { return key(x).replace(/ /g, '_') === key(m); })[0] || m; }
  function dayDir(have, d) {
    var n = d.getDate(), mon = MON[d.getMonth()].toLowerCase();
    return have.filter(function (x) { return x === String(n); })[0] || have.filter(function (x) { var m = key(x).match(/^0?(\d{1,2})(?:[ _-]+([a-z]+))?$/); return m && +m[1] === n && (!m[2] || m[2].slice(0, 3) === mon); })[0] || String(n);
  }
  function names(title, plats, d) {
    var many = plats.length > 1, v = videoName(title);
    return plats.map(function (k) { var p = platform(k), s = many ? ' - ' + p.label : ''; return { key: k, label: p.label, jpg: 'AJ Thumb — ' + ymd(d) + s + '.jpg', mp4: v + s + '.mp4' }; });
  }
  function plan(fs, path, a) {
    var ls = function (p) { try { return fs.readdirSync(p); } catch (e) { return []; } }, dirs = function (p) { return ls(p).filter(function (x) { try { return fs.statSync(path.join(p, x)).isDirectory(); } catch (e) { return false; } }); };
    if (!fs.existsSync(a.root)) throw new Error(a.root ? 'مش لاقي فولدر التصدير: ' + a.root : 'اختار فولدر التصدير من الإعدادات');
    var f = folderName(a.thumb); if (!f) throw new Error('اكتب نص الثامب');
    if (!videoName(a.title)) throw new Error('مفيش عنوان مثبت للمادة');
    if (!a.plats.length) throw new Error('اختار منصة واحدة على الأقل');
    var m = path.join(a.root, monthDir(dirs(a.root), a.date)), day = path.join(m, dayDir(dirs(m), a.date));
    var dir = path.join(day, dirs(day).filter(function (x) { return key(x) === key(f); })[0] || f), in0 = ls(dir).map(key), files = names(a.title, a.plats, a.date), old = [];
    files.forEach(function (x) { [x.jpg, x.mp4].forEach(function (n) { if (in0.indexOf(key(n)) >= 0) old.push(n); }); });
    return { dir: dir, files: files, old: old, folder: path.basename(dir) };
  }
  function toZone(p, b, why, lines, logo) {
    if (!b || why === 'none' || (why === 'salient' && b.h > 1150)) return null;
    var T = 430, B = 1380 - lines * 126 - (lines - 1) * 14 - 20 - (logo ? 150 : 0), L = 150, Rr = 930, H = B - T, h = why === 'people' ? Math.min(b.h, H) : b.h, k = 1;
    if (why !== 'people' && h > 1.15 * H) k = Math.max(why === 'face' ? 0.7 : 0.85, H / h);
    var nh = h * k, nw = b.w * k, cx = b.x + b.w / 2, top = b.y;
    if (nh > H) top = T; else if (b.y + nh > B) top = B - nh; else if (b.y < T) top = T;
    var q = { w: p.w, h: p.h, s: p.s * k, x: cx - (cx - p.x) * k, y: top - (b.y - p.y) * k }, left = cx - nw / 2;
    var dx = nw > Rr - L ? 0 : Math.max(L, Math.min(Rr - nw, left)) - left;
    if (cx > L && cx < Rr) dx = dx > 0 ? Math.min(dx, Math.max(0, -q.x)) : Math.max(dx, Math.min(0, 1080 - q.x - q.w * q.s));
    q.x = Math.round(q.x + dx); q.y = Math.round(q.y);
    return k === 1 && Math.abs(q.x - p.x) < 8 && Math.abs(q.y - p.y) < 8 ? null : q;
  }
  var api = { PLATFORMS: PLATFORMS, PALETTES: PALETTES, PROGRAMS: PROGRAMS, platform: platform, ymd: ymd, folderName: folderName, videoName: videoName, monthDir: monthDir, dayDir: dayDir, names: names, plan: plan, toZone: toZone, bytes: bytes };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.AJTPlan = api;
})(typeof window !== 'undefined' ? window : globalThis);
