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
    var m = /^(\d{2})\.(\d{2})\.(\d{4})$/.exec(U.normDate(U.trim(dogum || '')));
    if (!m) { var y = /^(\d{4})$/.exec(U.trim(dogum || '')); if (!y) return null; m = [0, '01', '07', y[1]]; }
    var r = U.parse(ref) || new Date();
    var a = r.getFullYear() - +m[3];
    if (r.getMonth() + 1 < +m[2] || (r.getMonth() + 1 === +m[2] && r.getDate() < +m[1])) a--;
    return a >= 0 && a < 120 ? a : null;
  };
  function dolu(s) { return U.trim(s) ? U.trim(s) : ''; }
  function ya(s) { return dolu(s) || EKSIK; }
  function noktasiz(s) { return U.trim(s).replace(/\.+$/, ''); }
  /* Yıldız, WhatsApp'ta kalın yazı işaretidir; alan içinde geçerse biçimi bozar */
  function temiz(s) { return U.trim(String(s || '').replace(/\*/g, '')); }
  /* "KAŞ/ANTALYA" -> "Kaş/Antalya" (eğik çizgi ve tireden sonra da büyük harf) */
  function baslik(s) {
    return U.trim(s).split(' ').map(function (w) { return w.split(/([\/-])/).map(function (p) { return /^[\/-]$/.test(p) ? p : U.cap(p); }).join(''); }).join(' ');
  }
  BN.baslik = baslik;
  /* "Hırsızlık suçu" -> "Hırsızlık" (metinde zaten "suçundan" yazılır) */
  function sucAdi(s) { return duzenle(temiz(s)).replace(/\s+suç(u|undan)?$/i, ''); }
  /* Yaş: "36", "36 yaş", "36 yaşında", doğum tarihi veya doğum yılı */
  function yasBul(deger, tarih) {
    var m = /^(\d{1,3})\s*(yaş|yaşında)?$/i.exec(U.trim(deger || ''));
    if (m && +m[1] < 120) return +m[1];
    return BN.yas(deger, tarih);
  }
  BN.yasBul = yasBul;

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

    var il = baslik(gerek(st.birim.il, 'il (Sabit Bilgiler)'));
    var ilce = baslik(gerek(st.birim.ilce, 'ilçe (Sabit Bilgiler)'));
    var yer = dolu(o.yer) ? BN.bulunma(temiz(o.yer)) : (eksik.push('yakalama yeri'), EKSIK);
    var birim = gerek(noktasiz(temiz(ayar.birim)), 'yakalayan birim');
    var tarih = o.yakalama ? U.d(o.yakalama) : (eksik.push('yakalama tarihi'), EKSIK);
    var saat = o.yakalama ? U.t(o.yakalama, '.') : EKSIK;
    var ad = gerek(U.formatName(temiz(k.ad)), 'adı soyadı');
    var tc = gerek(temiz(k.tc), 'T.C. kimlik no');
    if (dolu(k.tc) && !U.tcValid(temiz(k.tc))) eksik.push('T.C. kimlik no hatalı görünüyor');
    var yas = BN.yas(k.dogumTarihi, o.yakalama);
    if (yas == null) eksik.push('doğum tarihi (yaş için)');
    var dYeri = gerek(baslik(temiz(k.dogumYeri)), 'doğum yeri');
    var suc = gerek(sucAdi(e.suc), 'suç');
    var savciYer = gerek(temiz(c.savci.yer), 'savcılık yeri');
    var t = [];

    /* Suçüstü: konu olaydır, "aranan şahıs" değil */
    if (x.sucustu) {
      var sbS = D.sucBirlestir(dolu(e.suc) ? sucAdi(e.suc) : '');
      var sucA = sbS.ad;
      /* Olay saati (ihbar) ayrı girildiyse açılış onunla, yakalama anı ayrıca yazılır */
      var oz = x.olayZ, ot = oz ? U.d(oz) : EKSIK, os = oz ? U.t(oz, '.') : EKSIK, yAni = D.yakalamaAni(x);
      var an = temiz(x.anlatim);
      var devam = /[dt][ıiuü]ğ[ıiuü]$/.test(U.low(an));
      var kisiK = '*' + ad + ' (T.C.:' + tc + ', ' + (yas == null ? EKSIK : yas) + ' Yaş, ' + dYeri + ')*';
      var kisiD = '*' + ad + ' (' + dYeri + ', ' + (yas == null ? EKSIK : yas) + ' yaşında, T.C. Kimlik No: ' + tc + ')*';
      var sonucS = {
        B: 'gözaltına alınarak adli muayenesi yaptırılmış ve ' + BN.yonelme(savciYer + ' C. Başsavcılığı') + ' mevcutlu olarak sevk edilmiştir.',
        A: 'gözaltına alınmış, adli muayenesi yaptırılıp ifadesi alındıktan sonra serbest bırakılmıştır.',
        yok: 'adli muayenesi yaptırılıp ifadesi alındıktan sonra gözaltına alınmadan serbest bırakılmıştır.'
      }[x.sonuc];
      t.push('*BİLGİ NOTU*', '');
      if (!det) {
        t.push('*KONU:* ' + (sucA ? sucA + ' Olayı (Şüphelinin Yakalanması)' : 'Şüphelinin Suçüstü Yakalanması'), '');
        t.push('*AÇIKLAMA:*');
        var g1 = GIRINTI + il + ' İli, ' + ilce + ' İlçesi, ' + yer + ', ' + ot + ' günü saat ' + os + ' sıralarında meydana gelen ';
        var yk = '*' + (sucA || EKSIK) + '* ' + sbS.ek + ' şüpheli ' + kisiK + ' isimli şahıs *' + birim + '* ekiplerince ' + yAni + 'suçüstü yakalanmıştır.';
        t.push(an ? g1 + 'olayda; ' + an + (devam ? ' tespit edilmiş, olayla ilgili ' : '. Olayla ilgili ') + yk : g1 + 'olayda ' + yk);
        t.push(GIRINTI + (sonucS ? 'Şüpheli ' + savciYer + ' Nöb. C. Savcısının talimatı ile ' + sonucS : 'Şüpheli hakkında ' + savciYer + ' Nöb. C. Savcısının talimatı doğrultusunda işlem yapılmaktadır.'));
        t.push('', '*Arz Ederim*');
      } else {
        t.push('*KONU: ' + (sucA ? sucA + ' Olayı ve Şüphelinin Yakalanması' : 'Şüphelinin Suçüstü Yakalanması') + '*', '');
        t.push('*AÇIKLAMA*', '');
        t.push(GIRINTI + ot + ' tarihinde saat ' + os + ' sıralarında, ' + il + ' ili, ' + ilce + ' ilçesi, ' + yer + ' meydana gelen olaya *' + birim + '* ekiplerince müdahale edilmiştir.', '');
        t.push(GIRINTI + 'Yapılan çalışmada; ' + (an ? an + (devam ? ' tespit edilmiş olup olayla ilgili ' : '. Olayla ilgili ') : '') + '"' + (sucA || EKSIK) + '" ' + sbS.ek + ' şüpheli ' + kisiD + ' isimli şahıs ' + yAni + 'suçüstü yakalanmıştır.', '');
        t.push(GIRINTI + 'Yakalanan şüpheliye yakalama nedeni ve kanuni hakları bildirilmiş, ' + savciYer + ' Cumhuriyet Başsavcılığı Nöbetçi Cumhuriyet Savcısı ile irtibat kurulmuştur. ' + (sonucS ? 'Alınan talimat doğrultusunda şüpheli ' + sonucS : 'Şüpheli hakkında alınan talimat doğrultusunda işlem yapılmaktadır.'));
        t.push('', '*ARZ EDERİM.*');
      }
      var otoS = t.join('\n');
      return { metin: ayar.metin != null ? ayar.metin : otoS, otomatik: otoS, eksik: eksik, elle: ayar.metin != null };
    }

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
      var mahkeme = gerek(duzenle(temiz(e.mahkeme)), 'kararı veren mahkeme/savcılık');
      var dosya = gerek(temiz(e.dosya), 'karar/dosya no');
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
        var muracaat = dolu(c.taahhut.yer) ? temiz(c.taahhut.yer) : savcilik;
        var amacla = amac.id === 'ifade' ? 'ifadesinin alınması amacıyla ' : amac.id === 'sorgu' ? 'sorgusunun yapılması amacıyla ' : '';
        t.push(GIRINTI + bas + 'Alınan talimat doğrultusunda şahıstan, ' + amacla + x.gun + ' (' + BN.yaziyla(x.gun) + ') ' +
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
    var konu = ya(temiz(n.konu));
    t.push(det ? '*KONU: ' + konu + '*' : '*KONU:* ' + konu, '');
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
    s += baslik(ya(st.birim.il)) + ' İli, ' + baslik(ya(st.birim.ilce)) + ' İlçesi';
    s += dolu(yer) ? ', ' + BN.bulunma(temiz(yer)) + ', ' : ', ';
    return s;
  };

  /* ---------- 5N1K ile olay bilgi notu ---------- */
  BN.ROLLER = [
    { id: 'supheli', ad: 'Şüpheli', metin: 'şüpheli' }, { id: 'magdur', ad: 'Mağdur', metin: 'mağdur' },
    { id: 'musteki', ad: 'Müşteki', metin: 'müşteki' }, { id: 'yarali', ad: 'Yaralı', metin: 'yaralı' },
    { id: 'olu', ad: 'Hayatını kaybeden', metin: 'hayatını kaybeden' }, { id: 'surucu', ad: 'Sürücü', metin: 'sürücü' },
    { id: 'kayip', ad: 'Kayıp şahıs', metin: 'kayıp' }, { id: 'tanik', ad: 'Tanık', metin: 'tanık' }, { id: 'ihbar', ad: 'İhbar eden', metin: 'ihbar eden' },
    { id: 'diger', ad: 'Diğer (sıfat yazılmaz)', metin: '' }
  ];
  function rolBul(id) { return BN.ROLLER.filter(function (r) { return r.id === id; })[0] || BN.ROLLER[BN.ROLLER.length - 1]; }
  /* Konuya göre örnekler (yalnız yer tutucu olarak gösterilir) */
  var IPUCU = {
    trafik: { nasil: '07 ABC 123 plakalı otomobil ile 07 XYZ 456 plakalı motosikletin çarpışması sonucu yaralamalı trafik kazası meydana gelmiştir', neden: 'sürücünün takip mesafesine uymaması', roller: ['surucu', 'yarali'] },
    kavga: { nasil: 'şahıslar arasında çıkan tartışmanın kavgaya dönüşmesi sonucu iki şahıs yaralanmıştır', neden: 'şahıslar arasındaki alacak-verecek meselesi', roller: ['supheli', 'magdur'] },
    hirsizlik: { nasil: 'müştekiye ait iş yerinin kapısı zorlanarak içeriden nakit para çalındığı tespit edilmiştir', neden: '', roller: ['musteki', 'supheli'] },
    yangin: { nasil: 'tek katlı müstakil evin çatı katında yangın çıkmış, itfaiye ekiplerince söndürülmüştür', neden: 'elektrik kontağı', roller: ['musteki'] },
    olu: { nasil: 'evinde hareketsiz yatar vaziyette bulunan şahsın 112 ekiplerince yapılan kontrolde hayatını kaybettiği tespit edilmiştir', neden: '', roller: ['olu', 'ihbar'] },
    kayip: { nasil: 'şahıstan 14.12.2026 akşam saatlerinden bu yana haber alınamadığı yakınları tarafından bildirilmiştir', neden: '', roller: ['kayip', 'ihbar'] },
    yakalama: { nasil: 'yol kontrol uygulamasında durdurulan 07 ABC 123 plakalı araçta yapılan aramada ruhsatsız tabanca ele geçirilmiştir', neden: '', roller: ['supheli'] },
    genel: { nasil: 'olayın nasıl gerçekleştiğini kısaca yazın', neden: 'şahıslar arasındaki husumet', roller: ['supheli', 'magdur'] }
  };
  BN.ipucu = function (konu) {
    var k = U.low(konu || '');
    if (/kaza/.test(k)) return IPUCU.trafik;
    if (/kavga|darp|yarala|şiddet|tehdit/.test(k)) return IPUCU.kavga;
    if (/hırsız|dolandır|gasp|yağma/.test(k)) return IPUCU.hirsizlik;
    if (/yangın/.test(k)) return IPUCU.yangin;
    if (/ölü|ölüm|boğul/.test(k)) return IPUCU.olu;
    if (/kayıp|kaybol/.test(k)) return IPUCU.kayip;
    if (/ele geçir|kaçak|uyuşturucu|silah|yakalan/.test(k)) return IPUCU.yakalama;
    return IPUCU.genel;
  };
  BN.bosCevap = function () {
    var st = T.Store.data.settings;
    return {
      konu: '', tarih: '', yer: '', birim: noktasiz(st.birim.karakolKisa || ''), kisiler: [], nasil: '', neden: '', nedenYok: false,
      islem: { saglik: false, hastane: st.varsayilan.hastane || '', oyi: false, gozalti: false, savci: true, savciYer: st.varsayilan.savcilikYeri || st.birim.ilce || '', devam: true },
      diger: ''
    };
  };
  /* Yer adına bulunma eki: "Gelemiş Mahallesi" -> "Gelemiş Mahallesinde", "5. km" -> "5. km'de" */
  BN.bulunma = function (yer) {
    yer = U.trim(yer); var w = son(yer);
    if (w && !/[0-9]/.test(w) && !/[aeıioöuüâîû]/.test(w)) return yer + '’de';
    return U.locative(U.safe(yer));
  };
  /* Cümlenin ortasına gelen cevabın ilk harfini küçültür; özel adsa dokunmaz.
     Özel ad sayılanlar: ekli yazılmış (Kaş'ta), tamamı büyük (ABC, 07), tireli/eğik çizgili (Kaş-Kalkan),
     ardından büyük harfli soyadı gelen (Ahmet YILMAZ) ve bilinen yer/kişi adları. */
  function kucukBasla(s, ozel) {
    s = U.trim(s); if (!s) return s;
    var w = s.split(/\s+/), ilk = w[0], ikinci = w[1] || '';
    var kok = U.low(ilk.split(/['’\/-]/)[0]).replace(/[^a-zçğıöşüâîû0-9]/g, '');
    if (/['’]/.test(ilk) || ilk === U.up(ilk)) return s;
    if (/[\/-][A-ZÇĞİÖŞÜ]/.test(ilk)) return s;
    if (/^[A-ZÇĞİÖŞÜ]{2,}$/.test(ikinci.replace(/[^A-Za-zÇĞİÖŞÜçğıöşü]/g, ''))) return s;
    if (ozel && kok && ozel[kok]) return s;
    return U.low(s.charAt(0)) + s.slice(1);
  }
  function buyukBasla(s) { s = U.trim(s); return s ? U.up(s.charAt(0)) + s.slice(1) : s; }
  function noktala(s) { s = U.trim(s).replace(/[,;:]+$/, ''); return s && !/[.!?…]$/.test(s) ? s + '.' : s; }
  /* Birden fazla satırlık cevabı cümlelere böler: ilk cümle önceki metnin devamıdır, diğerleri büyük harfle başlar */
  function cumleler(metin, ozel) {
    return String(metin || '').split(/\r?\n/).map(U.trim).filter(Boolean)
      .map(function (l, i) { return noktala(i ? buyukBasla(l) : kucukBasla(l, ozel)); }).join(' ');
  }
  /* Kişiyi bilgi notu biçiminde yazar: *Ahmet YILMAZ (T.C.:…, 35 Yaş, Kaş, ek bilgi)* */
  BN.kisiYaz = function (p, tarih) {
    var parca = [];
    if (temiz(p.tc)) parca.push('T.C.:' + temiz(p.tc));
    var y = yasBul(p.yas, tarih); if (y != null) parca.push(y + ' Yaş');
    if (temiz(p.dyeri)) parca.push(baslik(temiz(p.dyeri)));
    if (temiz(p.ek)) parca.push(temiz(p.ek));
    return '*' + (U.formatName(temiz(p.ad)) || EKSIK) + (parca.length ? ' (' + parca.join(', ') + ')' : '') + '*';
  };
  function liste(a) { return a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' ve ' + a[a.length - 1]; }

  /* Cümle ortasında küçültülmeyecek özel adlar: il, ilçe, yer, birim ve kişi adları */
  function ozelAdlar(cv) {
    var st = T.Store.data.settings, o = {};
    [st.birim.il, st.birim.ilce, cv.yer, cv.birim].concat((cv.kisiler || []).map(function (p) { return p.ad; })).forEach(function (x) {
      U.low(x || '').split(/[\s\/-]+/).forEach(function (w) { w = w.replace(/[^a-zçğıöşüâîû0-9]/g, ''); if (w.length > 1) o[w] = 1; });
    });
    ['mahallesi', 'köyü', 'mevkii', 'caddesi', 'sokak', 'yolu', 'merkez', 'karayolu'].forEach(function (w) { delete o[w]; });
    return o;
  }
  /* Neden cevabını cümleye çevirir */
  var EDAT = /\s(nedeniyle|sebebiyle|nedeni ile|sebebi ile|yüzünden|dolayı|ötürü|için)$/i;
  var FIIL = /(d[ıiuü]|t[ıiuü]|m[ıiuü]ş|yor|[dt][ıiuü]r|m[ıiuü]şt[ıiuü]r|mektedir|maktadır|ecektir|acaktır)$/i;
  function nedenCumlesi(neden, ozel) {
    var nd = U.trim(neden).replace(/[.!?…]+$/, '');
    if (!nd) return '';
    if (nd.split(/\s+/).length > 2 && FIIL.test(U.low(nd)) && !EDAT.test(nd)) return noktala(buyukBasla(nd));   /* kendi başına cümle */
    nd = kucukBasla(nd, ozel);
    return 'Olayın ' + nd + (EDAT.test(nd) ? '' : ' nedeniyle') + ' meydana geldiği değerlendirilmektedir.';
  }

  /* 5N1K cevaplarından açıklama metni. Dönüş: { metin, eksik } */
  BN.besN = function (cv) {
    var eksik = [], st = T.Store.data.settings, satir = [], ozel = ozelAdlar(cv);
    if (!temiz(cv.konu)) eksik.push('Ne? (konu)');
    if (!temiz(cv.yer)) eksik.push('Nerede?');
    if (!cv.tarih) eksik.push('Ne zaman?');
    if (!U.trim(cv.nasil)) eksik.push('Nasıl?');
    if (!dolu(st.birim.il) || !dolu(st.birim.ilce)) eksik.push('il/ilçe (Sabit Bilgiler)');
    (cv.kisiler || []).forEach(function (p, i) {
      var bos = !temiz(p.ad);
      if (bos && (temiz(p.tc) || temiz(p.yas) || temiz(p.dyeri) || temiz(p.ek))) eksik.push('Kim? (' + (i + 1) + '. kişinin adı yazılmamış, nota eklenmedi)');
      if (!bos && temiz(p.tc) && !U.tcValid(temiz(p.tc))) eksik.push('Kim? (' + U.formatName(temiz(p.ad)) + ' için T.C. hatalı görünüyor)');
    });

    /* 1. Ne zaman, nerede, nasıl + müdahale eden birim */
    var s1 = BN.giris(cv.tarih, cv.yer);
    if (U.trim(cv.nasil)) s1 += cumleler(cv.nasil, ozel);
    else {
      var konu = U.low(temiz(cv.konu)) || 'olay';
      if (konu !== 'olay' && !/(kazası|olayı|yangını|kavgası)$/.test(konu)) konu += ' olayı';
      s1 += konu + ' meydana gelmiştir.';
    }
    var birim = noktasiz(temiz(cv.birim));
    if (birim) s1 += ' Olay yerine *' + birim + '* ekiplerince intikal edilmiştir.';
    satir.push(s1);

    /* 2. Kim + neden */
    var kisiler = (cv.kisiler || []).filter(function (p) { return temiz(p.ad); });
    var s2 = [];
    if (kisiler.length) {
      /* Aynı sıfattakiler birlikte yazılır: "şüpheli *A* ve *B* ile mağdur *C*" */
      var gruplar = [], sira = {};
      kisiler.forEach(function (p) {
        var r = rolBul(p.rol);
        if (!(r.id in sira)) { sira[r.id] = gruplar.length; gruplar.push({ rol: r.metin, adlar: [] }); }
        gruplar[sira[r.id]].adlar.push(BN.kisiYaz(p, cv.tarih));
      });
      var parcalar = gruplar.map(function (g) { return (g.rol ? g.rol + ' ' : '') + liste(g.adlar); });
      var hepsi = parcalar.length < 2 ? parcalar[0] : parcalar.slice(0, -1).join(', ') + ' ile ' + parcalar[parcalar.length - 1];
      s2.push('Olayla ilgili ' + hepsi + (kisiler.length > 1 ? ' isimli şahısların' : ' isimli şahsın') + ' kimlik bilgileri tespit edilmiştir.');
    }
    if (cv.nedenYok) s2.push('Olayın nedenine yönelik çalışmalar devam etmektedir.');
    else if (U.trim(cv.neden)) s2.push(nedenCumlesi(cv.neden, ozel));
    if (s2.length) satir.push(s2.join(' '));

    /* 3. Yapılan işlemler */
    var is = cv.islem || {}, s3 = [];
    var say = function (rol) { return kisiler.filter(function (p) { return p.rol === rol; }).length; };
    if (is.saglik) {
      var ozne = say('yarali') > 1 ? 'Yaralılar' : 'Yaralı şahıs';
      s3.push(ozne + ' 112 Acil Sağlık ekiplerince ' + (temiz(is.hastane) ? BN.yonelme(temiz(is.hastane)) : 'hastaneye') + ' kaldırılmıştır.');
    }
    if (is.oyi) s3.push('Olay Yeri İnceleme ekibince olay yerinde inceleme yapılmıştır.');
    if (is.gozalti) s3.push((say('supheli') > 1 ? 'Şüpheliler' : 'Şüpheli şahıs') + ' yakalanarak gözaltına alınmıştır.');
    if (is.savci) {
      if (!temiz(is.savciYer)) eksik.push('Sonuç (savcılık yeri)');
      s3.push('Olay hakkında ' + BN.yonelme(ya(temiz(is.savciYer)) + ' Nöb. C. Savcısı') + ' bilgi verilmiş olup alınan talimat doğrultusunda işlem yapılmaktadır.');
    }
    String(cv.diger || '').split(/\r?\n/).map(U.trim).filter(Boolean).forEach(function (d) { s3.push(noktala(buyukBasla(d))); });
    if (is.devam) s3.push('Olayla ilgili tahkikata devam edilmektedir.');
    if (s3.length) satir.push(s3.join(' '));
    return { metin: satir.join('\n'), eksik: eksik };
  };

  /* WhatsApp görünümü: *kalın* -> <b>, satır sonları korunur */
  BN.html = function (metin) {
    return U.esc(metin).replace(/\*([^*\n]*[^*\s\n])\*/g, function (m, g) { return /^\s/.test(g) ? m : '<b>' + g + '</b>'; });
  };
})(window);
