/* Genel yardımcılar: Türkçe metin, tarih/saat, T.C. kimlik doğrulama, iş günü hesabı. */
(function (root) {
  'use strict';
  var T = root.T = root.T || {};
  var U = T.U = {};

  /* ---------- Metin ---------- */
  U.up = function (s) { return String(s || '').toLocaleUpperCase('tr-TR'); };
  U.low = function (s) { return String(s || '').toLocaleLowerCase('tr-TR'); };
  U.cap = function (w) { w = U.low(w); return w ? U.up(w.charAt(0)) + w.slice(1) : w; };
  U.trim = function (s) { return String(s == null ? '' : s).replace(/\s+/g, ' ').trim(); };

  /* "ahmet yılmaz" -> "Ahmet YILMAZ" ; soyadı büyük, adlar baş harfi büyük */
  U.formatName = function (s) {
    var parts = U.trim(s).split(' ').filter(Boolean);
    if (!parts.length) return '';
    if (parts.length === 1) return U.cap(parts[0]);
    return parts.slice(0, -1).map(U.cap).join(' ') + ' ' + U.up(parts[parts.length - 1]);
  };
  U.splitName = function (s) {
    var parts = U.trim(s).split(' ').filter(Boolean);
    if (parts.length < 2) return { ad: parts.join(' '), soyad: '' };
    return { ad: parts.slice(0, -1).join(' '), soyad: parts[parts.length - 1] };
  };
  /* "ANKARA 1. SULH CEZA HAKİMLİĞİ" -> "Ankara 1. Sulh Ceza Hakimliği" */
  U.titleCase = function (s) {
    var small = { 've': 1, 'ile': 1, 'veya': 1 };
    return U.trim(s).split(' ').map(function (w, i) {
      var l = U.low(w);
      if (i > 0 && small[l]) return l;
      return U.cap(w);
    }).join(' ');
  };
  U.esc = function (s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  };
  U.maskTc = function (tc) {
    tc = String(tc || '');
    return tc.length === 11 ? tc.slice(0, 3) + '******' + tc.slice(9) : tc;
  };
  U.uid = function () {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  };

  /* ---------- T.C. Kimlik No doğrulama ---------- */
  U.tcValid = function (tc) {
    tc = String(tc || '').trim();
    if (!/^[1-9][0-9]{10}$/.test(tc)) return false;
    var d = tc.split('').map(Number);
    var odd = d[0] + d[2] + d[4] + d[6] + d[8];
    var even = d[1] + d[3] + d[5] + d[7];
    var d10 = ((odd * 7 - even) % 10 + 10) % 10;
    if (d10 !== d[9]) return false;
    var sum = 0; for (var i = 0; i < 10; i++) sum += d[i];
    return sum % 10 === d[10];
  };

  /* ---------- Türkçe bulunma eki (-de/-da/-te/-ta, -nde/-nda) ---------- */
  var BACK = 'aıou', FRONT = 'eiöü', HARD = 'fstkçşhp';
  function lastVowel(w) {
    for (var i = w.length - 1; i >= 0; i--) {
      var c = w.charAt(i);
      if (BACK.indexOf(c) >= 0) return 'a';
      if (FRONT.indexOf(c) >= 0) return 'e';
    }
    return 'e';
  }
  U.locative = function (phrase) {
    phrase = U.trim(phrase);
    if (!phrase) return '';
    var words = phrase.split(' ');
    var last = words[words.length - 1];
    var w = U.low(last).replace(/[^a-zçğıöşü0-9]/g, '');
    if (/[0-9]/.test(w) || !w) return phrase + ' adresinde';
    var v = lastVowel(w);
    var end = w.charAt(w.length - 1);
    var possessive = words.length > 1 && /[ıiuü]$/.test(w) && w.length > 3;
    if (possessive) return phrase + 'n' + 'd' + v;
    var cons = HARD.indexOf(end) >= 0 ? 't' : 'd';
    var proper = words.length === 1 && last.charAt(0) === U.up(last.charAt(0));
    return phrase + (proper ? "'" : '') + cons + v;
  };

  /* ---------- Tarih / saat ----------
     Kayıtlarda tarih-saat "YYYY-MM-DDTHH:MM" (yerel) metni olarak tutulur. */
  U.AYLAR = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
  U.GUNLER = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'];
  function p2(n) { return (n < 10 ? '0' : '') + n; }
  U.p2 = p2;
  U.parse = function (s) {
    if (!s) return null;
    if (s instanceof Date) return s;
    var m = /^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2}))?/.exec(s);
    if (!m) return null;
    return new Date(+m[1], +m[2] - 1, +m[3], m[4] ? +m[4] : 0, m[5] ? +m[5] : 0);
  };
  U.toLocal = function (d) {
    if (!d) return '';
    return d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate()) + 'T' + p2(d.getHours()) + ':' + p2(d.getMinutes());
  };
  U.toDateStr = function (d) {
    if (!d) return '';
    return d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate());
  };
  U.now = function () { var d = new Date(); d.setSeconds(0, 0); return U.toLocal(d); };
  U.addMin = function (s, min) {
    var d = U.parse(s); if (!d) return '';
    return U.toLocal(new Date(d.getTime() + min * 60000));
  };
  /* 23.05.2024 */
  U.d = function (s) { var d = U.parse(s); return d ? p2(d.getDate()) + '.' + p2(d.getMonth() + 1) + '.' + d.getFullYear() : ''; };
  /* 18.00 / 18:00 */
  U.t = function (s, sep) { var d = U.parse(s); return d ? p2(d.getHours()) + (sep || ':') + p2(d.getMinutes()) : ''; };
  /* 23 Mayıs 2024 */
  U.dLong = function (s) { var d = U.parse(s); return d ? d.getDate() + ' ' + U.AYLAR[d.getMonth()] + ' ' + d.getFullYear() : ''; };
  U.dDay = function (s) { var d = U.parse(s); return d ? U.d(s) + ' ' + U.GUNLER[d.getDay()] : ''; };
  /* 23.05.2024 - 17:00 */
  U.dt = function (s, mid) { return s ? U.d(s) + (mid == null ? ' - ' : mid) + U.t(s) : ''; };
  U.year = function (s) { var d = U.parse(s); return d ? d.getFullYear() : new Date().getFullYear(); };
  U.diffHours = function (a, b) {
    var x = U.parse(a), y = U.parse(b);
    return x && y ? (y - x) / 3600000 : null;
  };
  /* Kullanıcı yazımı "19.01.1992" / "19/01/1992" -> korunur; ISO "1992-01-19" -> 19.01.1992 */
  U.normDate = function (s) {
    s = U.trim(s);
    var m = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(s);
    if (m) return p2(+m[3]) + '.' + p2(+m[2]) + '.' + m[1];
    m = /^(\d{1,2})[.\/\-](\d{1,2})[.\/\-](\d{4})$/.exec(s);
    if (m) return p2(+m[1]) + '.' + p2(+m[2]) + '.' + m[3];
    return s;
  };

  /* ---------- Resmî tatiller ----------
     Ayarlar'daki metin satırlarından okunur: "YYYY-MM-DD Açıklama" veya "MM-DD Açıklama" (her yıl). */
  U.parseHolidays = function (text) {
    var fixed = {}, dated = {};
    String(text || '').split(/\r?\n/).forEach(function (line) {
      var m = /^\s*(\d{4})-(\d{2})-(\d{2})\b\s*(.*)$/.exec(line);
      if (m) { dated[m[1] + '-' + m[2] + '-' + m[3]] = m[4] || 'Tatil'; return; }
      m = /^\s*(\d{2})-(\d{2})\b\s*(.*)$/.exec(line);
      if (m) fixed[m[1] + '-' + m[2]] = m[3] || 'Tatil';
    });
    return { fixed: fixed, dated: dated };
  };
  U.holidayName = function (d, hol) {
    var ds = U.toDateStr(d);
    return hol.dated[ds] || hol.fixed[ds.slice(5)] || '';
  };
  U.isWorkday = function (d, hol) {
    var wd = d.getDay();
    if (wd === 0 || wd === 6) return false;
    return !U.holidayName(d, hol);
  };
  /* Başlangıç gününden SONRAKİ günden saymaya başlayarak n gün ekler (başlangıç günü sayılmaz). */
  U.addDays = function (start, n, workdaysOnly, hol) {
    var d = U.parse(start); if (!d || !n) return null;
    d = new Date(d.getFullYear(), d.getMonth(), d.getDate());
    var count = 0, guard = 0;
    while (count < n && guard++ < 400) {
      d.setDate(d.getDate() + 1);
      if (!workdaysOnly || U.isWorkday(d, hol)) count++;
    }
    /* Takvim günü hesabında son gün tatile denk gelirse ilk iş gününe uzar */
    if (!workdaysOnly) while (!U.isWorkday(d, hol) && guard++ < 400) d.setDate(d.getDate() + 1);
    return U.toDateStr(d);
  };
  U.daysUntil = function (dateStr) {
    var d = U.parse(dateStr); if (!d) return null;
    var t = new Date(); t = new Date(t.getFullYear(), t.getMonth(), t.getDate());
    return Math.round((d - t) / 86400000);
  };
  /* Mesai dışı mı? (hafta sonu, tatil, mesai saatleri dışı) */
  U.isOffHours = function (s, mesaiBas, mesaiBit, hol) {
    var d = U.parse(s); if (!d) return null;
    if (!U.isWorkday(d, hol)) return true;
    var hm = p2(d.getHours()) + ':' + p2(d.getMinutes());
    return hm < (mesaiBas || '08:00') || hm >= (mesaiBit || '17:00');
  };

  /* ---------- Basit satır içi biçim: **kalın**  __altı çizili__  //italik// ---------- */
  U.runs = function (text, base) {
    base = base || {};
    var out = [], b = !!base.b, u = !!base.u, i = !!base.i, buf = '';
    var s = String(text == null ? '' : text);
    function flush() { if (buf) { out.push({ text: buf, b: b, u: u, i: i }); buf = ''; } }
    for (var k = 0; k < s.length; k++) {
      var two = s.substr(k, 2);
      if (two === '**') { flush(); b = !b; k++; continue; }
      if (two === '__') { flush(); u = !u; k++; continue; }
      if (two === '//' && s.charAt(k - 1) !== ':') { flush(); i = !i; k++; continue; }
      buf += s.charAt(k);
    }
    flush();
    return out;
  };
  /* Kullanıcı verisini biçim işaretlerinden arındırır (ör. adında ** olmasın) */
  U.safe = function (s) { return String(s == null ? '' : s).replace(/\*\*|__|\/\//g, ''); };

  U.debounce = function (fn, ms) {
    var t; return function () { var a = arguments, self = this; clearTimeout(t); t = setTimeout(function () { fn.apply(self, a); }, ms); };
  };
  U.clone = function (o) { return JSON.parse(JSON.stringify(o)); };
  U.get = function (o, path) {
    return path.split('.').reduce(function (a, k) { return a == null ? undefined : a[k]; }, o);
  };
  U.set = function (o, path, v) {
    var ks = path.split('.'), last = ks.pop();
    var t = ks.reduce(function (a, k) { if (a[k] == null || typeof a[k] !== 'object') a[k] = {}; return a[k]; }, o);
    t[last] = v;
  };
})(typeof window !== 'undefined' ? window : globalThis);
