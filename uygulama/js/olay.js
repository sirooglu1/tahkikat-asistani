/* Yeni Olay: savcıyla görüşmeden önce olay taslağı ve savcıya arz metni.
   Bilgi bir kez girilir: olay zamanı, yer, anlatım ve kişiler aynı tahkikat dosyasına yazılır; savcıyla görüşülünce
   talimatlar bu dosyaya eklenir, kişiler talimatlarla eşleşir. Arz metni yalnız girilen bilgiden kurulur;
   bilinmeyen husus uydurulmaz, “henüz netleşmeyen hususlar” altında sayılır. */
(function (root) {
  'use strict';
  var T = root.T = root.T || {};
  var U = T.U, S = T.Store;
  var O = T.Olay = {};
  function App() { return T.App; }
  function esc(s) { return U.esc(s); }
  function st() { return S.data.settings; }
  function $(s, el) { return (el || document).querySelector(s); }

  var IHBAR = ['', '112 Acil Çağrı', 'Telefonla', 'Şahsen müracaat', 'Devriye sırasında görülerek', 'Yazılı / UYAP', 'Diğer'];
  var UCLU = { yarali: ['', 'Yaralı var', 'Yaralı yok'], sikayet: ['', 'Şikâyetçi', 'Şikâyetçi değil', 'Şikâyetinden vazgeçti'], yakalandi: ['', 'Şüpheli yakalandı', 'Şüpheli yakalanmadı', 'Şüpheli kimliği belli değil'] };
  var ARZ_BOS = { yarali: '', sikayet: '', yakalandi: '', delil: '', kamera: '', belirsiz: '' };

  function arz(d) { if (!d.arz) d.arz = U.clone(ARZ_BOS); return d.arz; }

  /* Türkçe ayrılma eki: “Komutanlığı” → “Komutanlığından”, “Karakol” → “Karakoldan” */
  function ablatif(phrase) {
    phrase = U.trim(phrase); if (!phrase) return '';
    var w = phrase.split(' '), last = U.low(w[w.length - 1]).replace(/[^a-zçğıöşü]/g, ''); if (!last) return phrase + '’dan';
    var v = 'a'; for (var i = last.length - 1; i >= 0; i--) { var c = last.charAt(i); if ('aıou'.indexOf(c) >= 0) { v = 'a'; break; } if ('eiöü'.indexOf(c) >= 0) { v = 'e'; break; } }
    var son = last.charAt(last.length - 1);
    if (w.length > 1 && /[ıiuü]$/.test(last) && last.length > 3) return phrase + 'nd' + v + 'n';
    return phrase + ('fstkçşhp'.indexOf(son) >= 0 ? 't' : 'd') + v + 'n';
  }
  O.ablatif = ablatif;
  O.UCLU = UCLU; O.arz = arz;

  function zamanIfade(z) {
    var d = U.parse(z); if (!d) return '';
    var bugun = U.toDateStr(new Date()), dun = U.toDateStr(new Date(Date.now() - 864e5)), g = U.toDateStr(d);
    return (g === bugun ? 'Bugün' : g === dun ? 'Dün' : U.d(d) + ' günü') + ' saat ' + U.t(d, '.') + ' sıralarında';
  }
  function rolAd(k) { var R = T.Dosya.ROL[k.rol]; return R ? R.ad : 'Kişi'; }

  /* Savcıya arz metni. Yalnız girilen bilgiler yazılır; eksikler ayrı listelenir. */
  O.arzMetni = function (d) {
    var a = arz(d), o = d.olay, b = st().birim, eksik = [], sat = [];
    var kisiler = d.kisiler.filter(function (k) { return U.trim(k.ad); });
    var zi = zamanIfade(o.zaman), yer = U.trim(o.yer), suc = U.trim(o.suc);
    if (!zi) eksik.push('Olayın saati');
    if (!yer) eksik.push('Olay yeri');
    if (!suc) eksik.push('Suç türü');
    var giris = 'Sayın Savcım, ' + (U.trim(b.karakolUzun) ? ablatif(b.karakolUzun) + ' ' : '') + 'arıyorum. ' +
      [zi, yer ? U.locative(yer) : ''].filter(Boolean).join(' ') + (zi || yer ? ' ' : '') + 'meydana gelen ' + (suc ? U.low(suc) + ' olayıyla' : 'olayla') + ' ilgili bilgi arz edeceğim.';
    sat.push(giris.replace(/\s+/g, ' '));
    if (U.trim(o.anlatim)) sat.push('', 'Olay: ' + U.trim(o.anlatim)); else eksik.push('Olayın nasıl meydana geldiği');
    var ih = [o.ihbar ? 'İhbar ' + U.dt(o.ihbar, ' ') + (o.ihbarSekli ? ' (' + U.low(o.ihbarSekli) + ')' : '') : '', o.intikal ? 'olay yerine intikal ' + U.t(o.intikal) : ''].filter(Boolean);
    if (ih.length) sat.push('Zaman: ' + ih.join(', ') + '.');
    sat.push('');
    if (kisiler.length) sat.push('Taraflar: ' + kisiler.map(function (k) { return rolAd(k) + ' ' + U.formatName(k.ad); }).join('; ') + '.');
    else eksik.push('Tarafların kimliği');
    [['yarali', 'Yaralanma durumu'], ['sikayet', 'Şikâyet durumu'], ['yakalandi', 'Şüphelinin durumu']].forEach(function (x) {
      if (a[x[0]]) sat.push(x[1] + ': ' + a[x[0]] + '.'); else eksik.push(x[1]);
    });
    if (U.trim(a.delil)) sat.push('Mevcut deliller: ' + U.trim(a.delil));
    if (U.trim(a.kamera)) sat.push('Kamera ve tanık: ' + U.trim(a.kamera));
    var bel = U.trim(a.belirsiz) ? U.trim(a.belirsiz).split(/\r?\n/).filter(function (x) { return U.trim(x); }) : [];
    var net = eksik.map(function (x) { return x + ' henüz netleşmedi'; }).concat(bel);
    if (net.length) sat.push('', 'Henüz netleşmeyen hususlar:', net.map(function (x) { return '- ' + x; }).join('\n'));
    sat.push('', 'Talimatlarınızı arz ederim.');
    return { metin: sat.join('\n').replace(/\n{3,}/g, '\n\n'), eksik: eksik };
  };

  var zmn = null, bekleyen = null;
  function kaydet(d) { bekleyen = d; clearTimeout(zmn); zmn = setTimeout(O.flush, 400); }
  O.flush = function () { clearTimeout(zmn); if (bekleyen) { var d = bekleyen; bekleyen = null; S.yaz('dosyalar', d); } };

  /* Olay bilgisi ve savcı görüşmesi formu artık 4 adımlı tahkikat sihirbazındadır (T.Tahkikat, tahkikat.js). */

  O.talimatSatirlari = function (d, sucTalimat) {
    var DS = T.Dosya, L = [];
    sucTalimat.forEach(function (x) {
      var h = DS.havuzBul(x.h); if (!h) return;
      var metin = x.metin || h.metin, kisi = h.rol ? d.kisiler.filter(function (k) { return T.Dosya.rolUyar(k, h.rol) && U.trim(k.ad); }) : [];
      if (kisi.length) kisi.forEach(function (k) { L.push({ h: h, on: false, sik: !!x.on, ad: U.formatName(k.ad), metin: metin, sablon: metin }); });
      else L.push({ h: h, on: false, sik: !!x.on, ad: '', metin: metin, sablon: metin });
    });
    /* Sık verilenler üstte; hiçbiri kendiliğinden işaretlenmez, gerçekten alınanı kullanıcı işaretler */
    return L.filter(function (x) { return x.sik; }).concat(L.filter(function (x) { return !x.sik; }));
  };
})(window);
