/* Bilgi notu metinleri. WhatsApp biçiminde üretilir: *kalın* yazı yıldızlar arasında.
   İki kalıp vardır: 'kisa' (kullanıcının kendi kalıbı) ve 'detayli' (saat, karar no, haklar, son gün). */
(function (root) {
  'use strict';
  var T = root.T = root.T || {};
  var U = T.U, D = T.Docs;
  var BN = T.BN = {};
  var EKSIK = '…';
  var GIRINTI = '     ';

  /* Yakalama emrinin amacı */
  BN.AMAC = [
    { id: 'ifade', ad: 'İfadesinin alınması', konu: 'İfadesinin Alınmasına Yönelik', metin: 'ifadesinin alınmasına yönelik' },
    { id: 'sorgu', ad: 'Sorgusunun yapılması', konu: 'Sorgusunun Yapılmasına Yönelik', metin: 'sorgusunun yapılmasına yönelik' },
    { id: 'infaz', ad: 'Hapis cezasının infazı', konu: 'Hapis Cezasının İnfazına Yönelik', metin: 'hapis cezasının infazına yönelik' },
    { id: 'diger', ad: 'Belirtme', konu: '', metin: '' }
  ];
  function amacBul(id) { return BN.AMAC.filter(function (a) { return a.id === id; })[0] || BN.AMAC[0]; }

  /* Olay bilgi notları için konu önerileri */
  BN.KONULAR = ['Trafik Kazası', 'Yaralamalı Trafik Kazası', 'Ölümlü Trafik Kazası', 'Kavga / Darp Olayı', 'Kasten Yaralama', 'Hırsızlık',
    'Dolandırıcılık', 'Tehdit', 'Ev İçi Şiddet', 'Kayıp Şahıs', 'Ölü Bulunması', 'Yangın', 'Orman Yangını', 'Boğulma',
    'Uyuşturucu Madde Ele Geçirilmesi', 'Ruhsatsız Silah Ele Geçirilmesi', 'Kaçakçılık', 'Aranan Şahsın Yakalanması', 'Asayiş Olayı'];

  /* ---------- Türkçe ekler ---------- */
  var UNLU = 'aeıioöuüâîû';
  function son(w) { return U.low(U.trim(w)).split(' ').pop().replace(/[^a-zçğıöşüâîû0-9]/g, ''); }
  function sonUnlu(w) {
    for (var i = w.length - 1; i >= 0; i--) if (UNLU.indexOf(w.charAt(i)) >= 0) return { 'â': 'a', 'î': 'i', 'û': 'u' }[w.charAt(i)] || w.charAt(i);
    return 'e';
  }
  function kalin(v) { return 'aıou'.indexOf(v) >= 0; }
  var DORTLU = { a: 'ı', ı: 'ı', o: 'u', u: 'u', e: 'i', i: 'i', ö: 'ü', ü: 'ü' };
  /* Tamamı büyük harfli yazılmış ifadeye ek de büyük harfle eklenir */
  function ekle(s, ek) { return s + (s === U.up(s) && /[A-ZÇĞİÖŞÜ]/.test(s) ? U.up(ek) : ek); }
  /* Tamamı büyük harfli kurum/suç adını "Kaş 1. Asliye Ceza Mahkemesi" biçimine çevirir */
  function duzenle(s) { s = U.trim(s); return s && s === U.up(s) && /[A-ZÇĞİÖŞÜ]{2}/.test(s) ? U.titleCase(s) : s; }
  BN.duzenle = duzenle;
  /* "Kaş 1. Asliye Ceza Mahkemesi" -> "Kaş 1. Asliye Ceza Mahkemesinin" */
  BN.ilgi = function (s) {
    s = U.trim(s); var w = son(s); if (!w) return s;
    var v = sonUnlu(w), unluyle = UNLU.indexOf(w.charAt(w.length - 1)) >= 0;
    return ekle(s, (unluyle ? 'n' : '') + DORTLU[v] + 'n');
  };
  /* "Kaş Cumhuriyet Başsavcılığı" -> "Kaş Cumhuriyet Başsavcılığına", "Kaş Adliyesi" -> "Kaş Adliyesine" */
  BN.yonelme = function (s) {
    s = U.trim(s); var w = son(s); if (!w) return s;
    var a = kalin(sonUnlu(w)) ? 'a' : 'e';
    var iyelik = s.split(' ').length > 1 && /[ıiuü]$/.test(w);
    if (iyelik) return ekle(s, 'n' + a);
    if (UNLU.indexOf(w.charAt(w.length - 1)) >= 0) return ekle(s, 'y' + a);
    return ekle(s, a);
  };
  var BIRLER = ['', 'bir', 'iki', 'üç', 'dört', 'beş', 'altı', 'yedi', 'sekiz', 'dokuz'];
  var ONLAR = ['', 'on', 'yirmi', 'otuz', 'kırk', 'elli', 'altmış', 'yetmiş', 'seksen', 'doksan'];
  BN.yaziyla = function (n) {
    n = +n; if (!(n > 0 && n < 100)) return String(n);
    return (ONLAR[Math.floor(n / 10)] + ' ' + BIRLER[n % 10]).trim();
  };
  /* Doğum tarihinden (gg.aa.yyyy) olay tarihindeki yaş */
  BN.yas = function (dogum, ref) {
    var m = /^(\d{2})\.(\d{2})\.(\d{4})$/.exec(U.normDate(dogum || ''));
    if (!m) { var y = /^(\d{4})$/.exec(U.trim(dogum || '')); if (!y) return null; m = [0, '01', '07', y[1]]; }
    var r = U.parse(ref) || new Date();
    var a = r.getFullYear() - +m[3];
    if (r.getMonth() + 1 < +m[2] || (r.getMonth() + 1 === +m[2] && r.getDate() < +m[1])) a--;
    return a >= 0 && a < 120 ? a : null;
  };
  function dolu(s) { return U.trim(s) ? U.trim(s) : ''; }
  function ya(s) { return dolu(s) || EKSIK; }
  function noktasiz(s) { return U.trim(s).replace(/\.+$/, ''); }

  /* Kayıt için varsayılan bilgi notu ayarları */
  BN.ayar = function (c) {
    var bn = c.bilgiNotu || {}, st = T.Store.data.settings;
    return {
      kalip: bn.kalip || st.varsayilan.bnKalip || 'kisa',
      amac: bn.amac || (c.emir.ifade === false ? 'diger' : 'ifade'),
      birim: bn.birim != null ? bn.birim : noktasiz(st.birim.karakolKisa || ''),
      metin: bn.metin == null ? null : bn.metin
    };
  };

  /* Yakalama kaydından bilgi notu. Dönüş: { metin, eksik: [alan adları], otomatik: bool } */
  BN.kayit = function (c, ayar) {
    ayar = ayar || BN.ayar(c);
    var st = T.Store.data.settings, x = D.derive(c, st);
    var k = c.kisi, e = c.emir, o = c.olay, tah = c.tur === 'taahhut';
    var amac = amacBul(ayar.amac), det = ayar.kalip === 'detayli';
    var eksik = [];
    function gerek(deger, ad) { if (!dolu(deger)) eksik.push(ad); return ya(deger); }

    var il = U.titleCase(gerek(st.birim.il, 'il (Ayarlar)'));
    var ilce = U.titleCase(gerek(st.birim.ilce, 'ilçe (Ayarlar)'));
    var yer = dolu(o.yer) ? U.locative(U.safe(o.yer)) : (eksik.push('yakalama yeri'), EKSIK);
    var birim = gerek(ayar.birim, 'yakalayan birim');
    var tarih = o.yakalama ? U.d(o.yakalama) : (eksik.push('yakalama tarihi'), EKSIK);
    var saat = o.yakalama ? U.t(o.yakalama, '.') : EKSIK;
    var ad = gerek(U.formatName(k.ad), 'adı soyadı');
    var tc = gerek(k.tc, 'T.C. kimlik no');
    var yas = BN.yas(k.dogumTarihi, o.yakalama);
    if (yas == null) eksik.push('doğum tarihi (yaş için)');
    var dYeri = gerek(U.titleCase(k.dogumYeri || ''), 'doğum yeri');
    var suc = gerek(duzenle(e.suc), 'suç');
    var savciYer = gerek(c.savci.yer, 'savcılık yeri');
    var t = [];

    if (!det) {
      t.push('*BİLGİ NOTU*', '');
      t.push('*KONU:* Aranan Şahsın Yakalanması *(UYAP' + (amac.konu ? ' - ' + amac.konu : '') + ')*', '');
      t.push('*AÇIKLAMA:*');
      t.push(GIRINTI + il + ' İli, ' + ilce + ' İlçesi, ' + yer + ', *' + birim + '* tarafından ' + tarih + ' günü *' + ad +
        ' (T.C.:' + tc + ', ' + (yas == null ? EKSIK : yas) + ' Yaş, ' + dYeri + ')* isimli şahsın; *' + suc + '* suçundan arandığı tespit edilerek yakalanmıştır.');
      if (tah) {
        t.push(GIRINTI + 'Şahıs ' + savciYer + ' Nöb. C. Savcısının talimatı ile (' + x.gun + ') gün taahhüt verilmesine müteakip serbest bırakılmıştır.');
      } else {
        t.push(GIRINTI + 'Şahıs ' + savciYer + ' Nöb. C. Savcısının talimatı ile adli muayenesi yaptırılarak ' + BN.yonelme(savciYer + ' C. Başsavcılığı') + ' mevcutlu olarak sevk edilmiştir.');
      }
      t.push('', '*Arz Ederim*');
    } else {
      var mahkeme = gerek(duzenle(e.mahkeme), 'kararı veren mahkeme/savcılık');
      var dosya = gerek(e.dosya, 'karar/dosya no');
      var savcilik = savciYer + ' Cumhuriyet Başsavcılığı';
      t.push('*BİLGİ NOTU*', '');
      t.push('*KONU: ' + (amac.konu ? amac.konu + ' ' : '') + 'Aranan Şahsın Yakalanması*', '');
      t.push('*AÇIKLAMA*', '');
      t.push(GIRINTI + tarih + ' tarihinde saat ' + saat + ' sıralarında, ' + il + ' ili, ' + ilce + ' ilçesi, ' + yer + ' *' + birim +
        '* ekiplerince aranan şahısların yakalanmasına yönelik yürütülen çalışmalar neticesinde;', '');
      t.push(GIRINTI + 'Hakkında *' + (dolu(e.mahkeme) ? BN.ilgi(mahkeme) : mahkeme) + ' ' + dosya + ' sayılı* kararı ile "' + suc + '" suçundan ' +
        (amac.metin ? '*' + amac.metin + '* ' : '') + 'yakalama kararı bulunan *' + ad + ' (' + dYeri + ', ' + (yas == null ? EKSIK : yas) +
        ' yaşında, T.C. Kimlik No: ' + tc + ')* isimli şahıs tespit edilerek yakalanmıştır.', '');
      var bas = 'Yakalanan şahsa yakalama nedeni ve kanuni hakları bildirilmiş, ' + savcilik + ' Nöbetçi Cumhuriyet Savcısı ile irtibat kurulmuştur. ';
      if (tah) {
        var muracaat = dolu(c.taahhut.yer) ? U.safe(c.taahhut.yer) : savcilik;
        t.push(GIRINTI + bas + 'Alınan talimat doğrultusunda şahıstan, ifadesinin alınması amacıyla ' + x.gun + ' (' + BN.yaziyla(x.gun) + ') ' +
          (x.isGunu ? 'iş günü' : 'gün') + ' içerisinde' + (x.sonGun ? ' (en geç ' + U.d(x.sonGun) + ' tarihine kadar)' : '') + ' ' +
          BN.yonelme(muracaat) + ' müracaat edeceğine dair taahhüt alınmış ve şahıs serbest bırakılmıştır.');
      } else {
        t.push(GIRINTI + bas + 'Alınan talimat doğrultusunda şahıs gözaltına alınarak adli muayenesi yaptırılmış ve adli işlemlerinin tamamlanması amacıyla ' +
          BN.yonelme(savcilik) + ' mevcutlu olarak sevk edilmiştir.');
      }
      t.push('', '*ARZ EDERİM.*');
    }
    var oto = t.join('\n');
    return { metin: ayar.metin != null ? ayar.metin : oto, otomatik: oto, eksik: eksik, elle: ayar.metin != null };
  };

  /* Olay (serbest) bilgi notu: n = { konu, metin, kalip } */
  BN.serbest = function (n) {
    var det = n.kalip === 'detayli';
    var paras = String(n.metin || '').split(/\r?\n/).map(U.trim).filter(Boolean).map(function (p) { return GIRINTI + p; });
    var t = ['*BİLGİ NOTU*', ''];
    t.push(det ? '*KONU: ' + ya(n.konu) + '*' : '*KONU:* ' + ya(n.konu), '');
    t.push(det ? '*AÇIKLAMA*' : '*AÇIKLAMA:*');
    if (det) t.push('');
    t.push(paras.length ? paras.join(det ? '\n\n' : '\n') : GIRINTI + EKSIK);
    t.push('', det ? '*ARZ EDERİM.*' : '*Arz Ederim*');
    return t.join('\n');
  };
  /* Olay bilgi notu giriş cümlesi: "13.12.2026 günü saat 14.30 sıralarında, Antalya İli, Kaş İlçesi, Bezirgan Mahallesinde, " */
  BN.giris = function (tarih, yer) {
    var st = T.Store.data.settings;
    var s = '';
    if (tarih) s += U.d(tarih) + ' günü saat ' + U.t(tarih, '.') + ' sıralarında, ';
    s += U.titleCase(ya(st.birim.il)) + ' İli, ' + U.titleCase(ya(st.birim.ilce)) + ' İlçesi';
    s += dolu(yer) ? ', ' + U.locative(U.safe(yer)) + ', ' : ' ';
    return s;
  };

  /* WhatsApp görünümü: *kalın* -> <b>, satır sonları korunur */
  BN.html = function (metin) {
    return U.esc(metin).replace(/\*([^*\n]*[^*\s\n])\*/g, function (m, g) { return /^\s/.test(g) ? m : '<b>' + g + '</b>'; });
  };
})(window);
