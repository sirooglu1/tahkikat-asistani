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

  /* ---------- 5N1K ile olay bilgi notu ---------- */
  BN.ROLLER = [
    { id: 'supheli', ad: 'Şüpheli', metin: 'şüpheli' }, { id: 'magdur', ad: 'Mağdur', metin: 'mağdur' },
    { id: 'musteki', ad: 'Müşteki', metin: 'müşteki' }, { id: 'yarali', ad: 'Yaralı', metin: 'yaralı' },
    { id: 'olu', ad: 'Hayatını kaybeden', metin: 'hayatını kaybeden' }, { id: 'surucu', ad: 'Sürücü', metin: 'sürücü' },
    { id: 'tanik', ad: 'Tanık', metin: 'tanık' }, { id: 'ihbar', ad: 'İhbar eden', metin: 'ihbar eden' }, { id: 'diger', ad: 'Diğer', metin: '' }
  ];
  function rolBul(id) { return BN.ROLLER.filter(function (r) { return r.id === id; })[0] || BN.ROLLER[BN.ROLLER.length - 1]; }
  /* Konuya göre örnekler (yalnız yer tutucu olarak gösterilir) */
  var IPUCU = {
    trafik: { nasil: '07 ABC 123 plakalı otomobil ile 07 XYZ 456 plakalı motosikletin çarpışması sonucu yaralamalı trafik kazası meydana gelmiştir', neden: 'sürücünün takip mesafesine uymaması', roller: ['surucu', 'yarali'] },
    kavga: { nasil: 'şahıslar arasında çıkan tartışmanın kavgaya dönüşmesi sonucu iki şahıs yaralanmıştır', neden: 'şahıslar arasındaki alacak-verecek meselesi', roller: ['supheli', 'magdur'] },
    hirsizlik: { nasil: 'müştekiye ait iş yerinin kapısı zorlanarak içeriden nakit para çalındığı tespit edilmiştir', neden: '', roller: ['musteki', 'supheli'] },
    yangin: { nasil: 'tek katlı müstakil evin çatı katında yangın çıkmış, itfaiye ekiplerince söndürülmüştür', neden: 'elektrik kontağı', roller: ['musteki'] },
    genel: { nasil: 'olayın nasıl gerçekleştiğini kısaca yazın', neden: 'olayın sebebi', roller: ['supheli', 'magdur'] }
  };
  BN.ipucu = function (konu) {
    var k = U.low(konu || '');
    if (/kaza/.test(k)) return IPUCU.trafik;
    if (/kavga|darp|yarala|şiddet|tehdit/.test(k)) return IPUCU.kavga;
    if (/hırsız|dolandır|gasp|yağma/.test(k)) return IPUCU.hirsizlik;
    if (/yangın/.test(k)) return IPUCU.yangin;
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
  /* Cümle başındaki ilk harfi küçültür (özel ad değilse) */
  function kucukBasla(s) {
    s = U.trim(s); if (!s) return s;
    var ilk = s.split(/\s+/)[0];
    if (/['’]/.test(ilk) || ilk === U.up(ilk)) return s;
    return U.low(s.charAt(0)) + s.slice(1);
  }
  function noktala(s) { s = U.trim(s).replace(/[,;:]+$/, ''); return s && !/[.!?…]$/.test(s) ? s + '.' : s; }
  function kisiYas(p, tarih) {
    var y = U.trim(p.yas || '');
    if (/^\d{1,3}$/.test(y) && +y < 120 && y.length < 4) return +y;
    return BN.yas(y, tarih);
  }
  /* Kişiyi bilgi notu biçiminde yazar: *Ahmet YILMAZ (T.C.:…, 35 Yaş, Kaş, ek bilgi)* */
  BN.kisiYaz = function (p, tarih) {
    var parca = [];
    if (U.trim(p.tc)) parca.push('T.C.:' + U.trim(p.tc));
    var y = kisiYas(p, tarih); if (y != null) parca.push(y + ' Yaş');
    if (U.trim(p.dyeri)) parca.push(U.titleCase(p.dyeri));
    if (U.trim(p.ek)) parca.push(U.trim(p.ek));
    return '*' + (U.formatName(p.ad) || EKSIK) + (parca.length ? ' (' + parca.join(', ') + ')' : '') + '*';
  };
  function liste(a) { return a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' ve ' + a[a.length - 1]; }

  /* 5N1K cevaplarından açıklama metni. Dönüş: { metin, eksik } */
  BN.besN = function (cv) {
    var eksik = [];
    if (!U.trim(cv.konu)) eksik.push('Ne? (konu)');
    if (!U.trim(cv.yer)) eksik.push('Nerede?');
    if (!cv.tarih) eksik.push('Ne zaman?');
    if (!U.trim(cv.nasil)) eksik.push('Nasıl?');
    var st = T.Store.data.settings, satir = [];
    /* 1. Ne zaman, nerede, nasıl + müdahale eden birim */
    var s1 = '';
    if (cv.tarih) s1 += U.d(cv.tarih) + ' günü saat ' + U.t(cv.tarih, '.') + ' sıralarında, ';
    s1 += U.titleCase(ya(st.birim.il)) + ' İli, ' + U.titleCase(ya(st.birim.ilce)) + ' İlçesi, ';
    s1 += U.trim(cv.yer) ? BN.bulunma(cv.yer) + ', ' : '';
    if (U.trim(cv.nasil)) s1 += noktala(kucukBasla(cv.nasil));
    else {
      var konu = U.low(U.trim(cv.konu)) || 'olay';
      if (!(/\s/.test(konu) && /[ıiuü]$/.test(konu)) && konu !== 'olay') konu += ' olayı';
      s1 += konu + ' meydana gelmiştir.';
    }
    if (U.trim(cv.birim)) s1 += ' Olay yerine *' + U.trim(cv.birim) + '* ekiplerince intikal edilmiştir.';
    satir.push(s1);
    /* 2. Kim + neden */
    var kisiler = (cv.kisiler || []).filter(function (p) { return U.trim(p.ad); });
    var s2 = [];
    if (kisiler.length) {
      /* Aynı sıfattakiler birlikte yazılır: "şüpheli *A* ve *B* ile mağdur *C*" */
      var gruplar = [], sira = {};
      kisiler.forEach(function (p) {
        var r = rolBul(p.rol).id;
        if (!(r in sira)) { sira[r] = gruplar.length; gruplar.push({ rol: rolBul(p.rol).metin, adlar: [] }); }
        gruplar[sira[r]].adlar.push(BN.kisiYaz(p, cv.tarih));
      });
      var parcalar = gruplar.map(function (g) { return (g.rol ? g.rol + ' ' : '') + liste(g.adlar); });
      var hepsi = parcalar.length < 2 ? parcalar[0] : parcalar.slice(0, -1).join(', ') + ' ile ' + parcalar[parcalar.length - 1];
      s2.push('Olayla ilgili ' + hepsi +
        (kisiler.length > 1 ? ' isimli şahısların kimlikleri tespit edilmiştir.' : ' isimli şahsın kimliği tespit edilmiştir.'));
    }
    if (cv.nedenYok) s2.push('Olayın nedenine yönelik çalışmalar devam etmektedir.');
    else if (U.trim(cv.neden)) {
      var nd = kucukBasla(U.trim(cv.neden).replace(/[.!?…]+$/, '').replace(/\s+(nedeniyle|sebebiyle|yüzünden)$/i, ''));
      s2.push('Olayın ' + nd + ' nedeniyle meydana geldiği değerlendirilmektedir.');
    }
    if (s2.length) satir.push(s2.join(' '));
    /* 3. Yapılan işlemler */
    var is = cv.islem || {}, s3 = [];
    var say = function (rol) { return kisiler.filter(function (p) { return p.rol === rol; }).length; };
    if (is.saglik) {
      var ozne = say('yarali') > 1 ? 'Yaralılar' : 'Yaralı şahıs';
      s3.push(ozne + ' 112 Acil Sağlık ekiplerince ' + (U.trim(is.hastane) ? BN.yonelme(U.trim(is.hastane)) : 'hastaneye') + ' kaldırılmıştır.');
    }
    if (is.oyi) s3.push('Olay yerinde olay yeri inceleme ekiplerince inceleme yapılmıştır.');
    if (is.gozalti) s3.push((say('supheli') > 1 ? 'Şüpheliler' : 'Şüpheli şahıs') + ' yakalanarak gözaltına alınmıştır.');
    if (is.savci) s3.push('Olay hakkında ' + BN.yonelme(ya(U.trim(is.savciYer)) + ' Nöb. C. Savcısı') + ' bilgi verilmiş olup alınan talimat doğrultusunda işlem yapılmaktadır.');
    String(cv.diger || '').split(/\r?\n/).map(U.trim).filter(Boolean).forEach(function (d) { s3.push(noktala(d)); });
    if (is.devam) s3.push('Olayla ilgili tahkikata devam edilmektedir.');
    if (s3.length) satir.push(s3.join(' '));
    return { metin: satir.join('\n'), eksik: eksik };
  };

  /* WhatsApp görünümü: *kalın* -> <b>, satır sonları korunur */
  BN.html = function (metin) {
    return U.esc(metin).replace(/\*([^*\n]*[^*\s\n])\*/g, function (m, g) { return /^\s/.test(g) ? m : '<b>' + g + '</b>'; });
  };
})(window);
