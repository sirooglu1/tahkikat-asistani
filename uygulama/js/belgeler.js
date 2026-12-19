/* Evrak şablonları. Her belge, hem ekran/yazdırma (HTML) hem de Word (.docx) çıktısında
   kullanılan ortak bir ara yapıya (blok listesi) dönüştürülür. */
(function (root) {
  'use strict';
  var T = root.T = root.T || {};
  var U = T.U;
  var D = T.Docs = {};
  var BOS = '……………';

  /* ---------- Belge listesi ---------- */
  D.LIST = [
    { id: 'savci', ad: 'Savcı Görüşme Tutanağı', ek: 'Savcı Görüşme Tutanağı', tur: ['taahhut', 'mevcutlu'] },
    { id: 'elkoyma', ad: 'Olay Yeri Tespit ve El Koyma Tutanağı', ek: 'Olay Yeri Tespit ve El Koyma Tutanağı', tur: ['mevcutlu'], sucustu: true },
    { id: 'yakalama', ad: 'Yakalama Tutanağı', ek: 'Yakalama Tutanağı', tur: ['taahhut', 'mevcutlu'] },
    { id: 'haklar', ad: 'Şüpheli ve Sanık Hakları Formu', ek: 'Şüpheli ve Sanık Hakları Formu', tur: ['taahhut', 'mevcutlu'] },
    { id: 'taahhut', ad: 'Taahhüt Belgesi', ek: 'Taahhüt Belgesi', tur: ['taahhut'] },
    { id: 'teblig', ad: 'Tebliğ Tebellüğ Tutanağı', ek: 'Tebliğ Tebellüğ Tutanağı', tur: ['taahhut'] },
    { id: 'ustarama', ad: 'Üst Arama Tutanağı', ek: 'Üst Arama Tutanağı', tur: ['taahhut', 'mevcutlu'] },
    { id: 'haber', ad: 'Yakınlarına Haber Verme Tutanağı', ek: 'Yakınlarına Haber Verme Tutanağı', tur: ['mevcutlu'] },
    { id: 'doktor', ad: 'Adli Doktor Raporu İstem Yazısı', ek: 'Adli Doktor Raporu', tur: ['mevcutlu', 'taahhut'] },
    { id: 'mdoktor', ad: 'Mağdur Adli Muayene İstem Yazısı', ek: 'Mağdura Ait Adli Doktor Raporu', tur: ['mevcutlu'], sucustu: true },
    { id: 'cdoktor', ad: 'Çıkış Adli Muayene İstem Yazısı', ek: 'Çıkış Adli Doktor Raporu', tur: ['mevcutlu'], dosya: true },
    { id: 'kroki', ad: 'Olay Yeri Krokisi', ek: 'Olay Yeri Krokisi', tur: ['mevcutlu'], dosya: true },
    { id: 'sevk', ad: 'Sevk / Serbest Bırakma Tutanağı', ek: 'Sevk ve Serbest Bırakma Tutanağı', tur: ['mevcutlu'] },
    { id: 'ustyazi', ad: 'Üst Yazı', ek: null, tur: ['taahhut', 'mevcutlu'] },
    { id: 'tutanak', ad: 'Tutanak', ek: null, tur: [], dosya: true }
  ];
  D.DEFAULT_SET = {
    taahhut: { savci: 1, taahhut: 1, teblig: 1, ustyazi: 1 },
    mevcutlu: { savci: 1, yakalama: 1, haklar: 1, ustarama: 1, haber: 1, doktor: 1, sevk: 1, ustyazi: 1 },
    /* Suçüstü yakalanıp gözaltına alınmadan ifadesi alınarak serbest bırakılan şüpheli */
    gozaltisiz: { savci: 1, yakalama: 1, haklar: 1, ustarama: 1, doktor: 1, sevk: 1, ustyazi: 1 }
  };
  /* Yakalama nedeni: 'emir' (aranan şahıs, yakalama emri) | 'sucustu' (olay yerinde, CMK 90/1) */
  D.sucustu = function (c) { return c.neden === 'sucustu'; };
  D.gozaltisiz = function (c) { return c.tur === 'mevcutlu' && D.sucustu(c) && !!(c.gozalti && c.gozalti.yok); };
  /* Kayıt türüne uyan belgeler (mağdur istem yazısı yalnız suçüstünde) */
  /* Olay yerinde tespit ya da el konulan eşya yazıldıysa olay yeri / el koyma tutanağı hazırlanır */
  D.elkoymaVar = function (c) { return D.sucustu(c) && !!c.elkoyma && !!(U.trim(c.elkoyma.esya) || U.trim(c.elkoyma.tespit)); };
  D.uygun = function (c) {
    return D.LIST.filter(function (d) { return !d.dosya && d.tur.indexOf(c.tur) >= 0 && (!d.sucustu || D.sucustu(c)); });
  };
  D.varsayilanSet = function (c) {
    if (c.tur !== 'mevcutlu') return D.DEFAULT_SET[c.tur];
    var set = U.clone(D.gozaltisiz(c) ? D.DEFAULT_SET.gozaltisiz : D.DEFAULT_SET.mevcutlu);
    if (D.sucustu(c) && c.magdur && U.trim(c.magdur.ad)) set.mdoktor = 1;
    if (D.elkoymaVar(c)) set.elkoyma = 1;
    return set;
  };
  /* Bu kayda bağlı, beyanı yazılmış ifade tutanakları (üst yazının ek listesine girer) */
  D.bagliIfadeler = function (c) {
    var L = (T.Store.data && T.Store.data.ifadeler) || [];
    return L.filter(function (f) { return f.caseId === c.id && U.trim(f.beyan && f.beyan.metin); })
      .sort(function (a, b) { return ((a.tarih || '') + (a.saat || '')).localeCompare((b.tarih || '') + (b.saat || '')); });
  };
  /* İfadenin yaklaşık sayfa sayısı: ilk sayfada başlık ve haklar, sonrası düz metin */
  function ifadeSayfa(f) {
    var k = (U.trim(f.beyan.metin).match(/\S+/g) || []).length;
    return k <= 330 ? 1 : 1 + Math.ceil((k - 330) / 620);
  }
  D.selected = function (c) {
    var set = c.belgeler || D.varsayilanSet(c);
    return D.uygun(c).filter(function (d) { return set[d.id]; });
  };

  D.FAALIYET = {
    devriye: 'icra edilen önleyici kolluk devriyesi esnasında yapılan kimlik kontrolünde',
    uygulama: 'icra edilen yol kontrol ve denetim uygulaması esnasında yapılan kimlik kontrolünde',
    konaklama: 'icra edilen konaklama yeri denetimi esnasında yapılan kimlik kontrolünde',
    otobus: 'icra edilen yolcu otobüsü denetimi esnasında yapılan kimlik kontrolünde',
    ihbar: 'alınan ihbar üzerine yapılan çalışmada yapılan kimlik kontrolünde'
  };
  D.FAALIYET_AD = {
    devriye: 'Önleyici kolluk devriyesi', uygulama: 'Yol kontrol / uygulama noktası',
    konaklama: 'Konaklama yeri denetimi', otobus: 'Yolcu otobüsü denetimi', ihbar: 'İhbar üzerine çalışma'
  };
  /* Suçüstü yakalamada faaliyet (kimlik kontrolü değil, olay) */
  D.FAALIYET_S = {
    ihbar: 'meydana gelen olaya ilişkin alınan ihbar üzerine olay yerine intikal edilerek yapılan çalışmada',
    devriye: 'icra edilen önleyici kolluk devriyesi esnasında',
    uygulama: 'icra edilen yol kontrol ve denetim uygulaması esnasında',
    sikayet: 'Komutanlığımıza yapılan şikâyet üzerine yapılan çalışmada'
  };
  D.FAALIYET_S_AD = {
    ihbar: 'İhbar üzerine olay yerine intikal', devriye: 'Devriye esnasında rastlandı',
    uygulama: 'Yol kontrol / uygulama noktası', sikayet: 'Şikâyet üzerine çalışma'
  };
  /* Birden fazla suç: "Kasten Yaralama, Tehdit" -> { ad: "Kasten Yaralama ve Tehdit", coklu: true } */
  D.sucBirlestir = function (raw) {
    var a = String(raw || '').split(/\s*[,;\/]\s*|\s+ve\s+/).map(U.trim).filter(Boolean);
    var ad = a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' ve ' + a[a.length - 1];
    return { ad: ad, coklu: a.length > 1, ek: a.length > 1 ? 'suçlarından' : 'suçundan', sucu: a.length > 1 ? 'suçları' : 'suçu' };
  };
  /* Savcının talimatına göre sonuç: B sevk, A gözaltından serbest, C diğer, yok: gözaltısız serbest */
  D.sonuc = function (c) { return D.gozaltisiz(c) ? 'yok' : (c.gozalti && c.gozalti.sekil) || 'B'; };

  D.DOKTOR = [
    ['1', '1-', 'Mağdurdaki yaralanmanın kişi üzerinde basit bir tıbbi müdahale ile giderilebilecek ölçüde hafif bir yaralanma olup olmadığı (TCK’nın 86/2 maddesi),'],
    ['2', '2-', 'Kasten yaralama eyleminin vücutta kemik kırılmasına neden olup olmadığı ve kırığın hayat fonksiyonlarına etkisinin ne olduğu (TCK’nın 87/3 maddesi),'],
    ['3', '3-', 'Mağdurun beden veya ruh bakımından kendisini savunabilecek durumda olup olmadığı (TCK’nın 86/3-b bendi),'],
    ['4', '4-', 'Mağdurdaki yaralanmanın (TCK’nın 87/1 a-b-c-d-e maddesi);'],
    ['4a', 'a)', 'Duyularından veya organlarından birinin işlevinin sürekli zayıflamasına,'],
    ['4b', 'b)', 'Konuşmasında sürekli zorluğa,'],
    ['4c', 'c)', 'Yüzünde sabit ize,'],
    ['4d', 'd)', 'Yaşamını tehlikeye sokan bir duruma,'],
    ['4e', 'e)', 'Gebe bir kadına karşı işlenip de çocuğunun vaktinden önce doğmasına neden olup olmadığı,'],
    ['5', '5-', 'Mağdurdaki yaralanmanın (TCK’nın 87/2 a-b-c-d-e maddesi);'],
    ['5a', 'a)', 'İyileşmesi olanağı bulunmayan bir hastalığa veya bitkisel hayata girmesine,'],
    ['5b', 'b)', 'Duyularından veya organlarından birinin işlevinin yitirilmesine,'],
    ['5c', 'c)', 'Konuşma ya da çocuk yapma yeteneklerinin kaybolmasına,'],
    ['5d', 'd)', 'Yüzünün sürekli değişikliğine,'],
    ['5e', 'e)', 'Gebe bir kadına karşı işlenip de çocuğunun düşmesine neden olup olmadığı,'],
    ['6', '6-', 'Emniyet odasına alınmasında mani halinin olup olmadığı,'],
    ['7', '7-', 'Emniyet odasından çıkartılmasında darp ve cebir izinin olup olmadığı,'],
    ['8', '8-', 'Alkollü olup olmadığı,'],
    ['9', '9-', 'Ceza infaz kurumuna alınmasına mani halinin olup olmadığı,'],
    ['10', '10-', 'Vücudunda darp ve cebir izinin olup olmadığı,']
  ];

  /* ---------- Yardımcılar ---------- */
  function v(x) { x = U.safe(x); return U.trim(x) ? x : BOS; }
  function P(text, o) { o = o || {}; return { t: 'p', runs: U.runs(text, o.base), align: o.align || 'left', indent: o.indent || 0, before: o.before || 0, after: o.after == null ? 0 : o.after, line: o.line || 1.0, size: o.size || 0, hang: o.hang || 0, left: o.left || 0 }; }
  function SP(n, size) { var a = []; for (var i = 0; i < (n || 1); i++) a.push({ t: 'p', runs: [], align: 'left', size: size || 0 }); return a; }
  function cell(text, o) { o = o || {}; return { text: text == null ? '' : String(text), span: o.span || 1, align: o.align || 'left', valign: o.valign || 'top' }; }
  function TABLE(widths, rows, o) { o = o || {}; return { t: 'table', widths: widths, rows: rows, border: !!o.border, pad: o.pad == null ? 0.05 : o.pad, size: o.size || 0, line: o.line || 1.0, minH: o.minH || 0 }; }
  /* Etiket : değer satırları */
  function KV(rows, labelW, totalW, o) {
    o = o || {};
    var rr = rows.filter(Boolean).map(function (r) {
      return [cell((o.plainLabel ? '' : '**') + r[0] + (o.plainLabel ? '' : '**')), cell((o.plainLabel ? '' : '**') + ':' + (o.plainLabel ? '' : '**')), cell(r[1])];
    });
    return TABLE([labelW, 0.4, totalW - labelW - 0.4], rr, { pad: o.pad == null ? 0.04 : o.pad, size: o.size });
  }
  /* İmza sütunları: her sütun satır listesi */
  function SIGN(cols, totalW, o) {
    o = o || {};
    var w = o.widths || cols.map(function () { return totalW / cols.length; });
    var n = Math.max.apply(null, cols.map(function (c) { return c.length; }));
    var rows = [];
    for (var i = 0; i < n; i++) rows.push(cols.map(function (c) { return cell(c[i] || '', { align: o.align || 'center' }); }));
    return TABLE(w, rows, { pad: 0.02, size: o.size });
  }
  function LIST(items, fmt, o) {
    o = o || {};
    var roman = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];
    return items.map(function (it, i) {
      var n = fmt === 'roman' ? roman[i] + '-' : fmt === 'dot' ? (i + 1) + '.' : (i + 1) + '-';
      return P(n + '\t' + it, { align: o.align || 'justify', left: o.left == null ? 0.9 : o.left, hang: 0.9, after: o.after == null ? 2 : o.after, size: o.size });
    });
  }
  function pers(id) {
    var p = T.Store.person(id);
    return p ? { ad: U.safe(p.ad), rutbe: U.safe(p.rutbe), sicil: U.safe(p.sicil) } : { ad: BOS, rutbe: '', sicil: '' };
  }
  /* "17:00" -> "17:00’ye" (Türkçe yönelme eki) */
  var DAT = { 0: 'a', 1: 'e', 2: 'ye', 3: 'e', 4: 'e', 5: 'e', 6: 'ya', 7: 'ye', 8: 'e', 9: 'a' };
  var DAT10 = { 1: 'a', 2: 'ye', 3: 'a', 4: 'a', 5: 'ye' };
  D.timeDative = function (hm) {
    var m = /^(\d{1,2}):(\d{2})$/.exec(hm || ''); if (!m) return hm;
    var h = +m[1], mi = +m[2], n = mi || h, suf;
    if (n % 10) suf = DAT[n % 10]; else suf = DAT10[n / 10] || 'a';
    return hm + '’' + suf;
  };

  /* ---------- Türetilmiş değerler ---------- */
  D.derive = function (c, st) {
    st = st || T.Store.data.settings;
    var k = c.kisi, e = c.emir, o = c.olay, s = c.savci, ta = c.taahhut, g = c.gozalti;
    var hol = U.parseHolidays(st.tatiller);
    var x = {};
    x.st = st; x.c = c; x.hol = hol;
    x.tc = v(k.tc); x.ad = v(U.formatName(k.ad));
    var nm = U.splitName(U.formatName(k.ad)); x.adi = v(nm.ad); x.soyadi = v(nm.soyad);
    x.baba = v(k.baba); x.anne = v(k.anne);
    x.babaAnne = (k.baba || k.anne) ? U.safe(k.baba || BOS) + ' - ' + U.safe(k.anne || BOS) : BOS;
    x.dogum = (k.dogumYeri || k.dogumTarihi) ? U.safe(k.dogumYeri || BOS) + ' - ' + U.safe(U.normDate(k.dogumTarihi) || BOS) : BOS;
    x.nufus = v(k.nufus); x.adres = v(k.adres); x.tel = v(k.telefon);
    x.mahkeme = v(e.mahkeme); x.dosya = v(e.dosya); x.suc = v(e.suc);
    var sb = D.sucBirlestir(e.suc); x.sucAd = v(sb.ad); x.sucEk = sb.ek; x.sucCoklu = sb.coklu;
    x.yakalama = o.yakalama || '';
    x.yer = v(o.yer);
    x.yerLoc = o.yer ? U.locative(U.safe(o.yer)) : BOS;
    x.sucustu = D.sucustu(c); x.gozaltisiz = D.gozaltisiz(c); x.sonuc = D.sonuc(c);
    x.faaliyet = x.sucustu ? (D.FAALIYET_S[o.faaliyet] || D.FAALIYET_S.ihbar) : (D.FAALIYET[o.faaliyet] || D.FAALIYET.devriye);
    x.anlatim = U.trim(U.safe(o.anlatim || '')).replace(/[.\s]+$/, '');
    /* Suçüstünde olay/ihbar saati yakalama saatinden önce olabilir; boşsa yakalama saati kullanılır */
    x.olayZ = (x.sucustu && o.olayZamani) || o.yakalama || '';
    x.yakAyri = !!(x.sucustu && o.olayZamani && o.yakalama && o.olayZamani !== o.yakalama);
    var md = c.magdur || {};
    x.magdurAd = U.trim(md.ad) ? U.safe(U.formatName(md.ad)) : '';
    var ek = c.elkoyma || {};
    x.elEsya = String(ek.esya || '').split(/\r?\n/).map(U.trim).filter(Boolean).map(U.safe);
    x.elTespit = U.trim(U.safe(ek.tespit || '')).replace(/[.\s]+$/, '');
    x.sekil = o.sekil || 'Mukavemetsiz';
    x.savci = v(U.formatName(s.ad));
    x.savciYer = v(s.yer);
    x.savcilik = s.yer ? U.safe(s.yer) + ' Cumhuriyet Başsavcılığı' : BOS;
    x.gorusme = s.gorusme || (o.yakalama ? U.addMin(o.yakalama, 15) : '');
    x.p1 = pers(c.pers.p1); x.p2 = pers(c.pers.p2); x.p3 = c.pers.p3 ? pers(c.pers.p3) : x.p2;
    x.p2set = !!c.pers.p2;
    /* Taahhüt */
    x.gun = +ta.gun || 5; x.isGunu = ta.gunTuru !== 'takvim';
    x.serbest = ta.serbest || (x.gorusme ? U.addMin(x.gorusme, 20) : '');
    x.muracaat = ta.yer ? U.safe(ta.yer) : x.savcilik;
    x.sonGun = x.serbest ? U.addDays(x.serbest, x.gun, x.isGunu, hol) : '';
    x.mesaiBit = st.varsayilan.mesaiBit || '17:00';
    x.offHours = o.yakalama ? U.isOffHours(o.yakalama, st.varsayilan.mesaiBas, st.varsayilan.mesaiBit, hol) : null;
    /* Gözaltı */
    x.giris = g.giris || x.gorusme;
    x.cikis = g.cikis || '';
    x.haber = g.haber || x.giris;
    x.gozaltiSaat = x.giris && x.cikis ? U.diffHours(x.giris, x.cikis) : null;
    /* Tahkikat dosyasında tutanak saati yazılmadıysa noktalı kalır (olay saati basılmaz) */
    x.elZ = (c.elkoyma && c.elkoyma.zaman) || (c._tutZamanYok ? '' : x.yakalama);
    /* Birim */
    var b = st.birim;
    x.il = v(b.il); x.ilce = v(b.ilce);
    x.karakolKisa = v(b.karakolKisa); x.karakolImza = v(b.karakolImza || b.karakolKisa);
    x.sayi = b.sayi || '';
    x.komutan = { ad: v(U.formatName(st.komutan.ad || '')), rutbe: U.safe(st.komutan.rutbe) };
    x.hastane = v(g.rapor || st.varsayilan.hastane);
    /* Metinler */
    x.ozet = c.olay.ozet != null ? c.olay.ozet : D.autoOzet(x);
    x.talimat = (c.savci.talimat != null ? c.savci.talimat : D.autoTalimat(x)).split(/\r?\n/).map(U.trim).filter(Boolean);
    x.ustTarih = c.ust.tarih || (c.tur === 'taahhut' ? x.serbest : (x.cikis || x.giris)) || U.now();
    x.konu = c.ust.konu != null ? c.ust.konu : D.autoKonu(x);
    x.muhatap = c.ust.muhatap != null ? c.ust.muhatap : D.autoMuhatap(x);
    x.ustMetin = c.ust.metin != null ? c.ust.metin : D.autoUstMetin(x);
    return x;
  };

  /* Olay saatinden farklıysa yakalama anı: "saat 23.55 sıralarında " (başka günse tarihiyle) */
  D.yakalamaAni = function (x) {
    if (!x.yakAyri) return '';
    var y = x.yakalama, ayniGun = U.d(y) === U.d(x.olayZ);
    return (ayniGun ? '' : U.d(y) + ' günü ') + 'saat ' + U.t(y, '.') + ' sıralarında ';
  };
  D.autoOzet = function (x) {
    var y = x.olayZ, mk = x.sekil === 'Mukavemetsiz' ? 'mukavemet göstermeden ' : '';
    var bas = (y ? U.d(y) : BOS) + ' günü saat:' + (y ? U.t(y, '.') : BOS) + ' sıralarında Komutanlığımız sorumluluk sahasında bulunan ' + x.yerLoc + ' ' + x.faaliyet;
    if (x.sucustu) {
      var yak = x.sucAd + ' ' + x.sucEk + ' şüpheli ' + x.ad + ' isimli şahıs ' + D.yakalamaAni(x) + 'suçüstü hâlinde ' + mk + 'yakalanmıştır.';
      if (!x.anlatim) return bas + '; ' + yak;
      /* "…yaralandığı" ile biterse cümlenin devamı, "…yaralanmıştır" gibi bitmiş bir cümleyse ayrı cümle */
      return /[dt][ıiuü]ğ[ıiuü]$/.test(U.low(x.anlatim))
        ? bas + '; ' + x.anlatim + ' tespit edilmiş, olayla ilgili ' + yak
        : bas + '; ' + x.anlatim + '. Olayla ilgili ' + yak;
    }
    return bas + ' ' + x.ad + ' isimli şahsın UYAP sisteminde ' + x.mahkeme + ' ' + x.dosya +
      ' karar numaralı ' + x.sucAd + ' ' + x.sucEk + ' arandığı tespit edilerek ' + mk + 'yakalanmıştır.';
  };
  D.autoTalimat = function (x) {
    if (x.c.tur === 'taahhut') {
      return x.ad + ' isimli şahsa CMK 94/3 maddesi uyarınca ' + x.gun + ' gün' + (x.isGunu ? ' (iş günü)' : '') + ' taahhüt verilip, serbest bırakılsın,\nTamamlanan evraklar ikmalen gönderilsin.';
    }
    var sev = 'hazırlanan tahkikat evrakları ile birlikte ' + x.savcilik + 'na mevcutlu olarak sevk edilsin.';
    if (!x.sucustu) {
      if (x.sonuc === 'A') return x.ad + ' isimli şahıs gözaltına alınsın, adli muayenesi yaptırılsın,\nİşlemleri tamamlandıktan sonra şahıs serbest bırakılsın,\nTamamlanan evraklar ikmalen gönderilsin.';
      return x.ad + ' isimli şahıs gözaltına alınsın, adli muayenesi yaptırılsın,\nŞahıs ' + sev;
    }
    var m = (x.elEsya.length ? '\nOlay yerinde ele geçirilen delillere el konularak muhafaza altına alınsın,' : '') +
      (x.magdurAd ? '\nMağdur ' + x.magdurAd + ' isimli şahsın adli muayenesi yaptırılıp ifadesi alınsın,' : '');
    if (x.sonuc === 'yok') return x.ad + ' isimli şüphelinin adli muayenesi yaptırılsın,' + m + '\nŞüphelinin ifadesi alınarak serbest bırakılsın,\nTahkikat evrakı ikmalen gönderilsin.';
    if (x.sonuc === 'A') return x.ad + ' isimli şüpheli gözaltına alınsın, adli muayenesi yaptırılsın,' + m + '\nŞüphelinin ifadesi alındıktan sonra serbest bırakılsın,\nTahkikat evrakı ikmalen gönderilsin.';
    return x.ad + ' isimli şüpheli gözaltına alınsın, adli muayenesi yaptırılsın,' + m + '\nŞüpheli ' + sev;
  };
  D.autoKonu = function (x) {
    if (x.c.tur === 'taahhut') return x.ad + ' Hk.';
    var sevk = x.sonuc === 'B';
    if (x.sucustu) return sevk ? 'Şüpheli ' + x.ad + ' MEVCUDEN Gönderildiği.' : (U.trim(x.c.emir.suc) ? x.sucAd + ' Olayı Şüphelisi ' : 'Şüpheli ') + x.ad + ' Hk.';
    return sevk ? 'Yakalanan Şahıs ' + x.ad + ' MEVCUDEN Gönderildiği.' : 'Yakalanan Şahıs ' + x.ad + ' Hk.';
  };
  D.autoMuhatap = function (x) {
    return x.c.savci.yer ? U.up(U.safe(x.c.savci.yer)) + ' CUMHURİYET BAŞSAVCILIĞINA' : BOS + ' CUMHURİYET BAŞSAVCILIĞINA';
  };
  D.autoUstMetin = function (x) {
    if (x.c.tur === 'taahhut') return x.ozet + ' Yakalanan şahsa ait taahhüt belgesinin ve diğer evrakların ekte gönderildiğini arz ederim.';
    var kim = x.sucustu ? 'Şüphelinin' : x.ad + ' isimli şahsın';
    if (x.sonuc === 'yok') return x.ozet + ' ' + kim + ' Cumhuriyet Savcısının talimatı doğrultusunda ifadesi alınarak serbest bırakıldığını, tahkikat evrakının ekte gönderildiğini arz ederim.';
    if (x.sonuc === 'A') return x.ozet + ' ' + kim + ' Cumhuriyet Savcısının talimatı doğrultusunda işlemleri tamamlanarak gözaltından serbest bırakıldığını, tahkikat evrakının ekte gönderildiğini arz ederim.';
    if (x.sonuc === 'C') return x.ozet + ' ' + kim + ' hakkında Cumhuriyet Savcısının talimatı doğrultusunda işlem yapıldığını, tahkikat evrakının ekte gönderildiğini arz ederim.';
    return x.ozet + ' ' + kim + ' ' + (x.sucustu ? 'tahkikat' : 'yakalama') + ' evrakı ile birlikte ' + x.savcilik + 'na MEVCUDEN gönderildiğini arz ederim.';
  };

  /* ---------- Belge oluşturucular ---------- */
  var W = 21.0; /* A4 genişlik (cm) */
  function doc(id, blocks, o) {
    o = o || {};
    var m = o.margins || { t: 1.5, r: 2.0, b: 1.5, l: 2.0 };
    var meta = D.LIST.filter(function (d) { return d.id === id; })[0];
    return { id: id, title: meta.ad, resmi: !!o.resmi, margins: m, size: o.size || 11, blocks: blocks, cw: W - m.l - m.r };
  }
  function kimlik(x, cw, lw, o) {
    return KV([
      ['T.C. Kimlik No', x.tc], ['Adı Soyadı', x.ad], ['Baba ve Anne Adı', x.babaAnne],
      ['Doğum Yeri ve Tarihi', x.dogum], ['Nüfusa Kayıtlı Olduğu Yer', x.nufus]
    ], lw || 5.5, cw, o);
  }
  function sayiSatiri(x, cw, tarih) {
    return TABLE([cw - 4.5, 4.5], [[
      cell('Sayı\t: ' + U.safe(x.sayi) + '\t\t/' + x.karakolKisa),
      cell(U.dLong(tarih || x.ustTarih), { align: 'right' })
    ]], { pad: 0 });
  }

  D.build = {};

  D.build.savci = function (x) {
    var m = { t: 1.0, r: 2.5, b: 2.5, l: 2.5 }, cw = W - 5;
    var kutu = x.ozet + ' CMK madde 161/2 ve 161/3’e göre, maddi gerçeğin araştırılması ve adil bir yargılamanın yapılabilmesi için lehte ve aleyhte olan delilleri toplamak ve muhafaza altına alabilmek üzere; el konulan olay, yakalanan kişi / kişiler ve uygulanan tedbirler hakkında **' +
      x.savciYer + ' C. Savcısı ' + x.savci + '** ' + (x.gorusme ? U.d(x.gorusme) + ' günü saat ' + U.t(x.gorusme, '.') + ' sıralarında ' : '') +
      (x.c._ekGorusme ? 'yeniden aranılarak yapılan işlemler hakkında bilgi verilmiş, aşağıda belirtilen ek emir ve talimatları alınmıştır.' : 'telefondan aranılarak derhal bilgilendirilmiş, aşağıda belirtilen emir ve talimatları alınmıştır.');
    var b = [].concat(SP(2), [
      P('**CUMHURİYET SAVCISI İLE YAPILAN GÖRÜŞME VE ALINAN EMİRLER, BU EMİRLERİN YAZILI EMİRE DÖNÜŞTÜRÜLMESİNE AİT TUTANAK**', { align: 'center' })
    ], SP(1), [
      TABLE([cw], [[cell(kutu, { align: 'justify' })]], { border: true, pad: 0.15 })
    ], SP(1), LIST(x.talimat, 'dot', { left: 0.9 }), SP(3), [
      TABLE([2.6, cw / 2 - 2.6, 2.6, cw / 2 - 2.6], [
        [cell('__**Görüşmeyi Yapan ve Formu Dolduran Görevlinin**__', { span: 2 }), cell('__**O N A Y**__', { span: 2, align: 'center' })],
        [cell('', { span: 2 }), cell('…. / …. / ' + U.year(x.gorusme), { span: 2, align: 'center' })],
        [cell(''), cell(''), cell(''), cell('')],
        [cell('İmzası:'), cell(''), cell('İmzası:'), cell('')],
        [cell(''), cell(''), cell(''), cell('')],
        [cell('Adı Soyadı:'), cell(x.p1.ad), cell('Adı Soyadı:'), cell(x.savci)],
        [cell('Rütbesi:'), cell(x.p1.rutbe), cell('Görevi:'), cell(x.savciYer + ' Cumhuriyet Savcısı')]
      ], { pad: 0.06 })
    ], SP(3), [
      P(x.savciYer + ' Cumhuriyet Savcısı tarafından CMK 161/3 maddesi gereğince verilen sözlü emirler yazılı emre dönüştürülmüştür. ' + (x.gorusme ? U.d(x.gorusme) : BOS), { align: 'justify' })
    ]);
    return doc('savci', b, { margins: m });
  };

  D.build.taahhut = function (x) {
    var m = { t: 1.25, r: 1.75, b: 1.25, l: 1.75 }, cw = W - 3.5, st = x.st;
    var lw = 5.2;
    var son = x.sonGun ? U.d(x.sonGun) + ' ' + U.GUNLER[U.parse(x.sonGun).getDay()] + ' (mesai bitimine kadar)' : BOS;
    var b = [].concat([
      P('**TAAHHÜT BELGESİ**', { align: 'center', after: 6 }),
      P('__**YAKALAMALI ŞAHIS**__', { before: 4, after: 2 }),
      KV([['Adı Soyadı', x.ad], ['T.C. Kimlik No', x.tc], ['Adres', x.adres], ['Telefon No', x.tel]], lw, cw),
      P('__**YAKALAMA EMRİ**__', { before: 6, after: 2 }),
      KV([['Karar Veren Mahkeme', x.mahkeme], ['Dosya Numarası', x.dosya], ['Suç Türü', x.suc]], lw, cw),
      P('__**ŞAHSIN**__', { before: 6, after: 2 }),
      KV([
        ['Yakalandığı Tarih', x.yakalama ? U.d(x.yakalama) : BOS],
        ['Serbest Bırakıldığı Tarih', x.serbest ? U.d(x.serbest) : BOS],
        ['Taahhüt Süresi', x.gun + ' Gün' + (x.isGunu ? ' (iş günü)' : '')],
        ['Müracaat Edeceği Yer', x.muracaat],
        st.varsayilan.sonGunYaz ? ['Son Müracaat Tarihi', son] : null
      ], lw, cw)
    ], SP(1), [
      P('Yukarıda açık kimlik ve yakalama bilgileri yer alan şüpheliye/sanığa 14/07/2021 tarih ve 31541 sayılı Resmî Gazete’de yayımlanarak yürürlüğe giren 7331 sayılı Kanun’un 12. maddesi ile eklenen 5271 sayılı Ceza Muhakemesi Kanunu’nun 94/3 fıkrasında yer alan //“' +
        U.safe(st.metinler.kanun943) + '”// düzenlemesi açıklanarak yapılan incelemede yasal şartları taşıdığı anlaşıldığından şüpheli/sanığın yukarıda yazılı yakalama emri uyarınca ifade vermek üzere yukarıda yazılı süre içerisinde __//mesai saatlerinde (saat ' +
        D.timeDative(x.mesaiBit) + ' kadar)//__ yakalamayı çıkaran merci veya en yakın Cumhuriyet Başsavcılığı yakalama bürosunda hazır bulunmayı **TAAHHÜT ETMESİ** üzerine;', { align: 'justify', indent: 1.25, after: 6 }),
      P('1-\tŞüpheli / sanığın 5271 sayılı CMK’nın 94/3 maddesi uyarınca **//SERBEST BIRAKILMASINA,//**', { align: 'justify', left: 1.9, hang: 0.65, after: 3 }),
      P('2-\tŞüpheli / sanığın taahhüdünü yerine getirmediği takdirde hakkında yeniden yakalama çıkarılacağı, bu düzenlemeden bir daha faydalanamayacağı ve yakalama emrinin düzenlendiği yer Cumhuriyet Başsavcılığı tarafından aleyhine ' +
        U.safe(st.varsayilan.ipc) + ' idari para cezasına hükmedileceğinin **İHTARINA,**', { align: 'justify', left: 1.9, hang: 0.65, after: 3 }),
      P('karar verildiğinin Nöbetçi Cumhuriyet Savcısı ile yapılan görüşmede sözlü olarak bildirilmesi üzerine iş bu tutanak imza altına alınarak yakalanan serbest bırakıldı. ' +
        (x.serbest ? U.d(x.serbest) + ' Saat ' + U.t(x.serbest, '.') : BOS), { align: 'justify' })
    ], SP(2), [
      SIGN([[x.p1.ad, x.p1.rutbe, x.p1.sicil], [x.p2.ad, x.p2.rutbe, x.p2.sicil], [x.ad, 'Okudum, anladım,', 'tebellüğ ettim.']], cw)
    ], SP(2), [
      P('//' + U.safe(st.metinler.taahhutNot) + '//', { align: 'justify' })
    ], SP(2), [
      SIGN([[''], [x.savci, x.savciYer + ' Cumhuriyet Savcısı']], cw, { widths: [cw - 7, 7] })
    ]);
    return doc('taahhut', b, { margins: m });
  };

  D.build.teblig = function (x) {
    var m = { t: 1.5, r: 1.5, b: 1.5, l: 2.0 }, cw = W - 3.5, st = x.st;
    var y = x.yakalama;
    var b = [].concat(SP(1), [
      P('**TEBLİĞ TEBELLÜĞ TUTANAĞI**', { align: 'center' })
    ], SP(1), [
      P('14.07.2021 tarihli ve 31541 sayılı Resmî Gazete’de yayımlanan 7331 sayılı Ceza Muhakemesi Kanunu ile Bazı Kanunlarda Değişiklik Yapılmasına Dair Kanun’un 12. maddesine istinaden 5271 sayılı Kanun’un 94. maddesine eklenen 3. fıkra: “**' +
        U.safe(st.metinler.kanun943) + '**” hükmü yürürlüğe girmiştir.', { align: 'justify', indent: 1.25, line: 1.3, after: 6 }),
      P((y ? U.d(y) : BOS) + ' günü saat ' + (y ? U.t(y, '.') : BOS) + ' sıralarında ' + x.yerLoc + ' ' + x.faaliyet.replace(' yapılan kimlik kontrolünde', ' yapılan kimlik sorgusunda') + ' ' + x.tc +
        ' T.C. Kimlik Numaralı **' + x.ad + '** isimli şahsın yapılan UYAP sorgulamasında **' + x.mahkeme + ' ' + x.dosya + '** karar numaralı **' + x.suc +
        '** suçundan ifadesinin alınmasına yönelik yakalama emri ile arandığı tespit edilmiştir. Günün Nöbetçi Cumhuriyet Savcısı **' + x.savci +
        '** tarafından yukarıda belirtilen kanun maddesine istinaden alınan talimatla serbest bırakılmıştır. ' + (x.serbest ? U.d(x.serbest) + ' Saat ' + U.t(x.serbest, '.') : BOS),
        { align: 'justify', indent: 1.25, line: 1.3 })
    ], SP(3), [
      SIGN([
        [x.p1.ad, x.p1.rutbe, x.p1.sicil, 'Jandarma Personeli'],
        [x.p2.ad, x.p2.rutbe, x.p2.sicil, 'Jandarma Personeli']
      ], 10, { widths: [5, 5], align: 'left' })
    ], SP(2), [
      TABLE([cw - 8.5, 1.9, 0.4, 6.2], [
        [cell(''), cell('**Tebellüğ Eden (Yakalanan Şahıs)**', { span: 3 })],
        [cell(''), cell('Adı'), cell(':'), cell(x.adi)],
        [cell(''), cell('Soyadı'), cell(':'), cell(x.soyadi)],
        [cell(''), cell('Adres'), cell(':'), cell(x.adres)],
        [cell(''), cell('Telefon'), cell(':'), cell(x.tel)],
        [cell(''), cell('İmza'), cell(':'), cell('\n\n')],
        [cell(''), cell('(Tebliğ tarihinden itibaren ' + x.gun + ' gün ' + (x.isGunu ? 'iş günü ' : '') + 'mesai saatleri içerisinde yargı mercii önünde hazır bulunmayı taahhüt ediyorum.)', { span: 3, align: 'justify' })]
      ], { pad: 0.05 })
    ]);
    return doc('teblig', b, { margins: m, size: 11.5 });
  };

  D.build.ustyazi = function (x) {
    var m = { t: 1.0, r: 1.5, b: 1.0, l: 2.5 }, cw = W - 4, c = x.c;
    var ekler = D.selected(c).filter(function (d) { return d.ek; }).map(function (d) { return [d.ek, 1]; });
    if (T.Ifade) D.bagliIfadeler(c).forEach(function (f) { ekler.push([T.Ifade.TUR[f.tur].ad + ' İfade Tutanağı (' + (T.Ifade.kisiAd(f) || '…') + ')', ifadeSayfa(f)]); });
    String(c.ust.ekler || '').split(/\r?\n/).forEach(function (l) {
      l = U.trim(l); if (!l) return;
      var p = l.split('|'); ekler.push([U.trim(p[0]), +(p[1] || 1) || 1]);
    });
    var b = [].concat([sayiSatiri(x, cw), P('Konu\t: ' + U.safe(x.konu))], SP(2), [
      P('**' + U.safe(x.muhatap) + '**', { align: 'center' })
    ], c.ust.alt ? [P('**(' + U.safe(c.ust.alt) + ')**', { align: 'center' })] : [], SP(1), [
      P(x.ustMetin, { align: 'justify', indent: 1.25, line: 1.15 })
    ], SP(3), [
      SIGN([[''], [x.komutan.ad, x.komutan.rutbe, x.karakolImza]], cw, { widths: [cw - 6.5, 6.5] })
    ], SP(2), [P('Eki:')],
    [TABLE([8, 3], ekler.map(function (e, i) { return [cell((i + 1) + '. ' + U.safe(e[0])), cell('(' + e[1] + ' Sayfa)')]; }), { pad: 0 })]);
    return doc('ustyazi', b, { margins: m, resmi: true });
  };

  /* Olay yeri tespit ve el koyma tutanağı (genel kalıp). Kolluk görevlisinin açık kimliği tutanağa yazılır (CMK 127/2). */
  D.build.elkoyma = function (x) {
    var m = { t: 2.0, r: 2.0, b: 2.0, l: 2.5 }, cw = W - 4.5, c = x.c, ek = c.elkoyma || {}, z = x.olayZ, gz = c.savci.gorusme || x.gorusme;
    var emir = U.trim(c.savci.ad) ? x.savciYer + ' Cumhuriyet Savcısı ' + x.savci + ' (sözlü emir' + (gz ? ', ' + U.dt(gz) : '') + ')' : BOS;
    var esya = x.elEsya.length;
    var baslik = esya ? 'OLAY YERİ TESPİT VE EL KOYMA TUTANAĞI' : (c._elBaslik || 'OLAY YERİ TESPİT VE EL KOYMA TUTANAĞI');
    var b = [].concat(SP(1), [P('**' + baslik + '**', { align: 'center' })], SP(1), [
      KV([
        ['Olay Tarihi ve Saati', z ? U.dt(z) : BOS], ['Olay Yeri', x.yer], ['Suç', x.sucAd],
        U.trim(c.emir.dosya) ? ['Soruşturma No', x.dosya] : null,
        [c._supheliler && c._supheliler.length > 1 ? 'Şüpheliler' : 'Şüpheli', c._supheliler ? U.safe(c._supheliler.join(', ')) || BOS : x.ad + (U.trim(c.kisi.tc) ? ' (T.C.: ' + x.tc + ')' : '')],
        x.magdurAd ? ['Mağdur', x.magdurAd] : null,
        esya ? ['El Koyma Emri', emir] : null
      ], 4.5, cw)
    ], SP(1), [
      P(x.ozet + (x.elTespit ? ' Olay yerinde yapılan incelemede; ' + x.elTespit + (/[dt][ıiuü]ğ[ıiuü]$/i.test(x.elTespit) ? ' tespit edilmiştir.' : '.') : ''), { align: 'justify', indent: 1.25, line: 1.3, after: 4 })
    ], esya ? [].concat([
      P('Olay yerinde bulunan ve suçta kullanıldığı değerlendirilen aşağıda cinsi ve miktarı yazılı eşya, ' + x.savciYer + ' Cumhuriyet Savcısı ' + x.savci +
        ' tarafından verilen sözlü emir üzerine 5271 sayılı CMK’nın 123 ve 127. maddeleri uyarınca delil olarak el konularak muhafaza altına alınmıştır:', { align: 'justify', indent: 1.25, line: 1.3, after: 4 })
    ], LIST(x.elEsya, 'dash', { left: 1.6, align: 'left' }), [
      P('El konulan eşya ambalajlanıp etiketlenerek muhafaza altına alınmış olup Cumhuriyet Başsavcılığına teslim edilmek üzere iş bu tutanak olay yerinde tarafımızdan tanzim edilerek' +
        (U.trim(ek.hazirAd) ? ' hazır bulunanla birlikte' : '') + ' müştereken imza altına alınmıştır.', { align: 'justify', indent: 1.25, line: 1.3, before: 4 })
    ]) : [
      P((c._elkoymaYok ? 'İş bu tutanak' : 'Olay yerinde el konulacak eşyaya rastlanmamış olup iş bu tutanak') + ' olay yerinde tarafımızdan tanzim edilerek' + (U.trim(ek.hazirAd) ? ' hazır bulunanla birlikte' : '') +
        ' müştereken imza altına alınmıştır.', { align: 'justify', indent: 1.25, line: 1.3 })
    ], [
      P(x.elZ ? U.d(x.elZ) + ' Saat: ' + U.t(x.elZ) : BOS, { align: 'right', before: 6 })
    ], SP(3), [
      SIGN([[x.p1.ad, x.p1.rutbe, x.p1.sicil], [x.p2.ad, x.p2.rutbe, x.p2.sicil]].concat(U.trim(ek.hazirAd) ? [[U.safe(U.formatName(ek.hazirAd)), U.safe(ek.hazirSifat || 'Hazır Bulunan')]] : []), cw)
    ]);
    return doc('elkoyma', b, { margins: m });
  };
  /* Olay yeri krokisi (tahkikat dosyası): boş çizim alanı olay yerinde elle doldurulur; açıklamalar dosyadan ya da noktalı satır */
  /* Matbu tutanak (tahkikat dosyası talimatları): başlık, olay bilgisi, maddeler, kapanış, imzalar. Boş madde noktalı kalır, elle doldurulur. */
  D.build.tutanak = function (x) {
    var m = { t: 2.0, r: 2.0, b: 2.0, l: 2.5 }, cw = W - 4.5, c = x.c, t = c._tut || {}, z = x.olayZ;
    var NOK = new Array(39).join('…');
    var mad = [];
    (t.maddeler || []).forEach(function (md) {
      mad.push(P('**' + md[0] + ':**', { before: 4, after: 1 }));
      var sat = String(md[1] || '').split(/\r?\n/).map(U.trim).filter(Boolean);
      if (!sat.length) sat = [NOK, NOK];
      sat.forEach(function (s) { mad.push(P(s, { align: 'justify', indent: 1.25, line: 1.3 })); });
    });
    var b = [].concat(SP(1), [P('**' + (t.baslik || 'TUTANAK') + '**', { align: 'center' })], SP(1), [
      KV([['Olay Tarihi ve Saati', z ? U.dt(z) : BOS], ['Olay Yeri', x.yer], ['Suç', x.sucAd], U.trim(c.emir.dosya) ? ['Soruşturma No', x.dosya] : null], 4.5, cw)
    ], SP(1), [P(t.giris || '', { align: 'justify', indent: 1.25, line: 1.3, after: 2 })], mad, [
      P(t.kapanis || '', { align: 'justify', indent: 1.25, line: 1.3, before: 8 }),
      P(t.zaman ? U.d(t.zaman) + ' Saat: ' + U.t(t.zaman) : BOS, { align: 'right', before: 6 })
    ], SP(3), [
      SIGN([[x.p1.ad, x.p1.rutbe, x.p1.sicil], [x.p2.ad, x.p2.rutbe, x.p2.sicil]].concat(t.imza ? [t.imza] : []), cw)
    ]);
    return doc('tutanak', b, { margins: m });
  };
  D.build.kroki = function (x) {
    var m = { t: 1.8, r: 2.0, b: 1.8, l: 2.5 }, cw = W - 4.5, c = x.c, k = c._kroki || {}, z = x.olayZ, kz = k.zaman || x.elZ;
    var ack = (k.aciklama || []).map(U.safe);
    while (ack.length < 4) ack.push('……………………………………………………………………………………………………');
    var b = [].concat([P('**OLAY YERİ KROKİSİ**', { align: 'center' }), P('(Ölçeksizdir)', { align: 'center' })], SP(1), [
      KV([['Olay Tarihi ve Saati', z ? U.dt(z) : BOS], ['Olay Yeri', x.yer], ['Suç', x.sucAd], U.trim(c.emir.dosya) ? ['Soruşturma No', x.dosya] : null], 4.5, cw)
    ], SP(1), [
      TABLE([cw], [[cell('**K** ↑', { align: 'right' })]], { border: true, pad: 0.15, minH: 13.5 })
    ], SP(1), [P('**Açıklamalar:**', { after: 2 })], LIST(ack, 'dot', { left: 0.9, align: 'left', after: 3 }), [
      P('İş bu kroki olay yerinde tarafımızdan çizilerek müştereken imza altına alınmıştır.', { align: 'justify', indent: 1.25, line: 1.3, before: 4 }),
      P(kz ? U.d(kz) + ' Saat: ' + U.t(kz) : BOS, { align: 'right', before: 4 })
    ], SP(2), [
      SIGN([[x.p1.ad, x.p1.rutbe, x.p1.sicil], [x.p2.ad, x.p2.rutbe, x.p2.sicil]], cw)
    ]);
    return doc('kroki', b, { margins: m });
  };
  /* Mağdurun adli muayene istem yazısı: aynı kalıp, mağdurun kimliği ve seçilen maddeler */
  D.build.mdoktor = function (x) {
    var md = x.c.magdur || {};
    var bm = function (s) { return v(s); };
    return doktorYazi(x, 'mdoktor', {
      tc: bm(md.tc), ad: x.magdurAd || BOS, babaAnne: (md.baba || md.anne) ? U.safe(md.baba || BOS) + ' - ' + U.safe(md.anne || BOS) : BOS, tel: bm(md.telefon),
      baslik: 'Mağdurun Açık Kimlik Bilgisi', kim: 'mağdurun'
    }, md.doktor || [], md.doktorDiger || '');
  };
  /* Gözaltından çıkışta muayene (tahkikat dosyası): emniyet odasından çıkarılırken darp-cebir izi */
  D.build.cdoktor = function (x) {
    var g = x.c.gozalti;
    return doktorYazi(x, 'cdoktor', { tc: x.tc, ad: x.ad, babaAnne: x.babaAnne, tel: x.tel, baslik: 'Şahsın Açık Kimlik Bilgisi', kim: 'şüphelinin' }, g.cikisDoktor || ['7', '10'], '', x.cikis || x.giris);
  };
  D.build.doktor = function (x) {
    var g = x.c.gozalti;
    return doktorYazi(x, 'doktor', { tc: x.tc, ad: x.ad, babaAnne: x.babaAnne, tel: x.tel, baslik: 'Şahsın Açık Kimlik Bilgisi', kim: x.sucustu ? 'şüphelinin' : 'şahsın' }, g.doktor || [], g.doktorDiger || '');
  };
  function doktorYazi(x, id, kisi, secim, diger, tarihZorla) {
    var m = { t: 1.0, r: 1.5, b: 1.0, l: 2.0 }, cw = W - 3.5, g = { doktorDiger: diger };
    var sel = {}; secim.forEach(function (k) { sel[String(k)] = 1; });
    var items = D.DOKTOR.filter(function (it) {
      if (sel[it[0]]) return true;
      /* Ana madde, alt maddelerinden biri seçiliyse gösterilir */
      if (it[0] === '4' || it[0] === '5') return Object.keys(sel).some(function (k) { return k.charAt(0) === it[0] && k.length > 1; });
      return false;
    });
    var lines = items.map(function (it) {
      var sub = it[0].length > 1 && /[a-e]$/.test(it[0]);
      var mark = (it[0] === '4' || it[0] === '5') ? '' : '( X ) ';
      return P(it[1] + '\t' + mark + it[2], { left: sub ? 1.8 : 0.9, hang: 0.8, after: 2, align: 'justify' });
    });
    /* Matbudaki numaralar korunduğu için diğer istem 11. madde olur */
    if (U.trim(g.doktorDiger)) lines.push(P('11-\t( X ) ' + U.safe(g.doktorDiger), { left: 0.9, hang: 0.8, after: 2 }));
    if (!lines.length) lines.push(P('……………………………………………………………', { left: 0.9 }));
    var tarih = tarihZorla || (x.c.tur === 'mevcutlu' && id === 'doktor' && !x.gozaltisiz ? (x.giris || x.yakalama) : x.yakalama);
    var b = [].concat([sayiSatiri(x, cw, tarih), P('Konu\t: Adli Doktor Raporunun Verilmesi.')], SP(2), [
      P('**' + U.up(x.hastane) + ' BAŞTABİPLİĞİNE**', { align: 'center' })
    ], SP(1), [
      P('Komutanlığımızın yukarıda belirtilen soruşturma evrakı gereğince; aşağıda açık kimlik bilgileri yazılı ' + kisi.kim + ';', { align: 'justify', indent: 1.25, after: 4 })
    ], lines, [
      P('Hususlarına ilişkin ayrıntılı doktor raporunun ivedi olarak Komutanlığımıza gönderilmesini arz/rica ederim.', { align: 'justify', indent: 1.25, before: 4 })
    ], SP(2), [
      TABLE([3.3, 0.4, cw - 10.2, 6.5], [
        [cell('**' + kisi.baslik + '**', { span: 3 }), cell(x.komutan.ad, { align: 'center' })],
        [cell('T.C. Kimlik No'), cell(':'), cell(kisi.tc), cell(x.komutan.rutbe, { align: 'center' })],
        [cell('Adı Soyadı'), cell(':'), cell(kisi.ad), cell(x.karakolImza, { align: 'center' })],
        [cell('Baba - Anne Adı'), cell(':'), cell(kisi.babaAnne), cell('')],
        [cell('Telefon No'), cell(':'), cell(kisi.tel), cell('')]
      ], { pad: 0.03 })
    ]);
    return doc(id, b, { margins: m, resmi: true });
  }

  D.build.yakalama = function (x) {
    var m = { t: 2.0, r: 2.0, b: 2.0, l: 2.5 }, cw = W - 4.5, y = x.yakalama;
    var metin = x.sucustu
      ? x.ozet + ' Şahsa yakalama nedeni ve kanuni hakları bildirilmiş olup şahsın yakalandığına dair iş bu yakalama tutanağı tarafımızdan tanzimle müştereken imza altına alınmıştır.'
      : 'Yukarıda açık kimlik bilgileri ve suç bilgileri yazılı şahsın arandığının yapılan kimlik kontrolünde tespit edilmesi üzerine şahıs tarafımızca ' +
        (x.sekil === 'Mukavemetsiz' ? 'mukavemet göstermeden ' : '') + 'yakalanmış ve şahsın yakalandığına dair iş bu yakalama tutanağı tarafımızdan tanzimle müştereken imza altına alınmıştır.';
    var b = [].concat(SP(1), [P('**YAKALAMA TUTANAĞI**', { align: 'center' })], SP(1), [
      KV([
        ['T.C. Kimlik No', x.tc], ['Adı Soyadı', x.ad], ['Baba ve Anne Adı', x.babaAnne],
        ['Doğum Yeri ve Tarihi', x.dogum], ['Nüfusa Kayıtlı Olduğu Yer', x.nufus],
        ['Şüphelenilen Suç ve Suçlar', x.suc],
        x.sucustu ? ['Yakalama Sebebi', 'Suçüstü (5271 sayılı CMK m.90/1)'] : ['Yakalama Kararı', x.mahkeme + ' ' + x.dosya],
        x.sucustu && U.trim(x.c.emir.dosya) ? ['Soruşturma No', x.dosya] : null,
        ['Yakalandığı Tarih ve Saat', y ? U.dt(y) : BOS], ['Yakalandığı Yer', x.yer]
      ], 5.5, cw)
    ], SP(1), [
      P(metin, { align: 'justify', indent: 1.25, line: 1.3 }),
      P(y ? U.d(y) + ' Saat: ' + U.t(y) : BOS, { align: 'right', before: 6 })
    ], SP(3), [
      SIGN([[x.p1.ad, x.p1.rutbe], [x.p2.ad, x.p2.rutbe], [x.ad, 'Yakalanan Şahıs']], cw)
    ]);
    return doc('yakalama', b, { margins: m });
  };

  D.build.haklar = function (x) {
    var m = { t: 1.0, r: 1.5, b: 1.0, l: 2.0 }, cw = W - 3.5, mev = x.c.tur === 'mevcutlu' && !x.gozaltisiz;
    /* Suçüstünde yakalamayı kolluk yapar (CMK 90/1); gözaltı savcının emriyle olur.
       Tahkikat dosyasında yakalanmadan ifadeye çağrılan şüpheli için yakalama satırları "Yakalanmadı" olur. */
    var yk = !!x.c.olay.yakalanmadi;
    var bildirim = yk
      ? '**' + x.sucAd + '** ' + (x.sucCoklu ? 'suçları' : 'suçu') + '/şüphesi ile hakkınızda soruşturma yürütülmektedir. Başka suçlara karışmış olma ihtimaliniz de aynı zamanda soruşturma kapsamındadır.'
      : x.sucustu
      ? '**' + x.sucAd + '** ' + (x.sucCoklu ? 'suçları' : 'suçu') + '/şüphesi ile suçüstü yakalandınız' + (mev ? ' ve Cumhuriyet Savcısının emri ile gözaltına alındınız' : '') + '. Başka suçlara karışmış olma ihtimaliniz de aynı zamanda soruşturma kapsamındadır.'
      : '**' + x.sucAd + '** ' + (x.sucCoklu ? 'suçları' : 'suçu') + '/şüphesi ile Cumhuriyet Savcısının talimatı ile yakalandınız' + (mev ? '/gözaltına alındınız' : '') + '. Başka suçlara karışmış olma ihtimaliniz de aynı zamanda soruşturma kapsamındadır.';
    var haklar = String(x.st.metinler.haklar || '').split(/\r?\n/).map(U.trim).filter(Boolean).map(U.safe);
    var gor = x.p1.ad + ' ' + x.p1.rutbe + (x.p2set ? ', ' + x.p2.ad + ' ' + x.p2.rutbe : '');
    var fs = 10;
    var b = [].concat([
      P('**T.C.**', { align: 'center' }), P('**İÇİŞLERİ BAKANLIĞI**', { align: 'center' }),
      P('**YAKALAMA VE GÖZALTINA ALMA TUTANAĞI**', { align: 'center' }),
      P('**ŞÜPHELİ VE SANIK HAKLARI FORMU**', { align: 'center', after: 6 }),
      P('**ŞAHSIN KİMLİK BİLGİLERİ**', { after: 2 }),
      kimlik(x, cw, 6.5, { size: fs }),
      P('**ŞAHSIN YAKALANDIĞI**', { before: 6, after: 2 }),
      KV([
        ['Tarih - Saat', yk ? 'Yakalanmadı' : x.yakalama ? U.dt(x.yakalama) : BOS], ['Yer (Cadde ve Sokak)', yk ? 'Yakalanmadı' : x.yer],
        ['Yakalamanın Hangi Koşulda Yapıldığı', yk ? 'Yakalanmadı' : x.sucustu ? 'Suçüstü, ' + U.low(x.sekil) : x.sekil], ['Yakalamaya Neden Olan Suç', x.suc],
        ['Yakalamayı Yapan Görevliler', yk ? 'Yakalanmadı' : gor],
        ['Yakalamanın Haber Verildiği C. Savcısı', yk ? 'Yakalanmadı' : x.savci],
        ['Gözaltına Alma Emrini Veren C. Savcısı', mev ? x.savci : x.gozaltisiz ? 'Alınmadı' : '---'],
        ['Gözaltına Alınma Tarih ve Saati', mev ? (x.giris ? U.dt(x.giris) : BOS) : x.gozaltisiz ? 'Alınmadı' : '---']
      ], 6.5, cw, { size: fs })
    ], SP(1, fs), [
      P(bildirim, { align: 'justify', size: fs, after: 4 }),
      P('Yürürlükteki mevzuata göre, aşağıda belirtilen haklarınız bulunmaktadır.', { size: fs, after: 4 })
    ], LIST(haklar, 'roman', { size: fs }), [
      P('İsnat olunan suçla ilgili olarak tarafıma okunan ve form olarak bir nüshası verilen haklarımın neler olduğunu anladım.', { size: fs, before: 4 })
    ], SP(2, fs), [
      SIGN([[''], ['…………………………………………', x.ad, 'Yakalanan Şahsın İmzası']], cw, { widths: [cw - 7.5, 7.5], size: fs })
    ], SP(1, fs), [
      P('Yukarıda adı ve açık kimliği yazılı şüpheli/sanığa isnat olunan suçla ilgili haklarını açıkladım ve kendisi tam anlamıyla anlayarak imzaladı / imzadan imtina etti. Formun bir nüshası kendisine verildi.', { align: 'justify', size: fs })
    ], SP(1, fs), [
      TABLE([cw - 7.5, 2.4, 5.1], [
        [cell(''), cell('**GÖREVLİNİN**', { span: 2 })],
        [cell(''), cell('Adı Soyadı'), cell(': ' + x.p1.ad)],
        [cell(''), cell('Rütbesi'), cell(': ' + x.p1.rutbe)],
        [cell(''), cell('Sicili'), cell(': ' + x.p1.sicil)],
        [cell(''), cell('Birimi'), cell(': ' + x.karakolKisa)],
        [cell(''), cell('İmzası'), cell(':')]
      ], { size: fs, pad: 0.02 })
    ]);
    return doc('haklar', b, { margins: m, size: fs });
  };

  D.build.ustarama = function (x) {
    var m = { t: 1.5, r: 2.0, b: 1.5, l: 2.0 }, cw = W - 4, g = x.c.gozalti;
    var esya = String(g.esya || '').split(/\r?\n/).map(U.trim).filter(Boolean).map(U.safe);
    var hb = x.c.pers.p3 ? x.p3 : x.p2;
    var b = [].concat(SP(1), [P('**ÜST ARAMA TUTANAĞI**', { align: 'center' })], SP(1), [kimlik(x, cw, 5.5)], SP(1), [
      P('Yukarıda açık kimlik bilgileri yazılı şahsın yakalandığında tarafımızca yapılan üst aramasında;', { align: 'justify', indent: 1.25, after: 4 })
    ], esya.length ? LIST(esya, 'dash', { left: 1.6, align: 'left' }) : [P('Üzerinde herhangi bir eşya / suç unsuruna rastlanmamıştır.', { left: 1.25 })], [
      P(esya.length ? 'Yukarıdaki cinsi, miktarı yazılı malzemelerin olduğu ve tarafımızca tam ve eksiksiz olarak teslim alındığı.' : '', { align: 'justify', before: 4 }),
      P(x.yakalama ? U.dt(x.yakalama) : BOS, { align: 'right' })
    ], SP(1), [
      SIGN([['**TESLİM ALAN**', '', '', x.p1.ad, x.p1.rutbe], ['**HAZIR BULUNAN**', '', '', hb.ad, hb.rutbe], ['**TESLİM EDEN**', '', '', x.ad, 'Yakalanan Şahıs']], cw)
    ]);
    if (esya.length && x.c.tur === 'mevcutlu') {
      b = b.concat(SP(2), [
        P('Yukarıdaki cinsi, miktarı yazılı malzemeler tam ve eksiksiz olarak teslim edildi.', { align: 'justify' }),
        P(x.cikis ? U.dt(x.cikis) : BOS, { align: 'right' })
      ], SP(1), [
        SIGN([['**TESLİM EDEN**', '', '', x.p1.ad, x.p1.rutbe], ['**HAZIR BULUNAN**', '', '', hb.ad, hb.rutbe], ['**TESLİM ALAN**', '', '', x.ad, 'Yakalanan Şahıs']], cw)
      ]);
    }
    return doc('ustarama', b, { margins: m });
  };

  D.build.haber = function (x) {
    var m = { t: 2.0, r: 2.0, b: 2.0, l: 2.5 }, cw = W - 4.5, g = x.c.gozalti;
    var yakin = g.yakinAd ? U.safe(U.formatName(g.yakinAd)) + (g.yakinlik ? ' (' + U.safe(g.yakinlik) + ')' : '') + (g.yakinTel ? ' – Tel: ' + U.safe(g.yakinTel) : '') : BOS;
    var hb = x.c.pers.p3 ? x.p3 : x.p2;
    var neden = x.sucustu ? 'suçüstü yakalandığı' : 'arandığının tespit edilmesi üzerine yakalandığı';
    var sonuc = x.sonuc === 'yok' ? 'ifadesinin alınarak serbest bırakılacağı'
      : x.sonuc === 'A' ? 'şahsın gözaltına alındığı ve işlemlerinin tamamlanmasının ardından serbest bırakılacağı'
      : 'şahsın gözaltına alındığı ve hazırlanan tahkikat evrakları ile birlikte ' + x.savcilik + 'nda hazır edileceği';
    var b = [].concat(SP(1), [P('**YAKINLARINA HABER VERME TUTANAĞI**', { align: 'center' })], SP(1), [
      KV([
        ['T.C. Kimlik No', x.tc], ['Adı Soyadı', x.ad], ['Baba ve Anne Adı', x.babaAnne],
        ['Doğum Yeri ve Tarihi', x.dogum], ['Nüfusa Kayıtlı Olduğu Yer', x.nufus],
        ['Şüphelenilen Suç ve Suçlar', x.suc], ['Haber Verilen Yakını', yakin]
      ], 5.5, cw)
    ], SP(1), [
      P('Yukarıda açık kimlik bilgileri yazılı şahsın yukarıda belirtilen suç/suçlarla ilgili olarak ' + neden + ', şahsın yakalanması ile ilgili olarak ' + x.savciYer +
        ' Nöbetçi Cumhuriyet Savcısına bilgi verildiği, alınan talimat neticesinde ' + sonuc +
        ' hususlarının, şahsın yakalandığının bildirilmesini istediği yukarıda açık kimliği yazılı yakınına ' + (x.haber ? U.d(x.haber) + ' günü saat ' + U.t(x.haber, '.') + ' sıralarında ' : '') +
        'telefonla haber verildiğine dair iş bu yakınlarına haber verme tutanağı tarafımızdan tanzimle müştereken imza altına alınmıştır.', { align: 'justify', indent: 1.25, line: 1.3 }),
      P(x.haber ? U.dt(x.haber) : BOS, { align: 'right', before: 6 })
    ], SP(3), [
      SIGN([[x.p1.ad, x.p1.rutbe], [hb.ad, hb.rutbe], [x.ad, 'Yakalanan Şahıs']], cw)
    ]);
    return doc('haber', b, { margins: m });
  };

  D.build.sevk = function (x) {
    var m = { t: 1.0, r: 1.5, b: 1.0, l: 2.0 }, cw = W - 3.5, g = x.c.gozalti, fs = 10.5;
    /* Gözaltına alınmadan ifadesi alınıp bırakılan şüpheli: karakoldan serbest (A) */
    var sekil = x.gozaltisiz ? 'A' : g.sekil;
    function sek(k, t) { return sekil === k ? '__**' + t + '**__' : t; }
    var uzun = x.gozaltiSaat != null && x.gozaltiSaat > 24;
    var b = [].concat([
      P('**T.C.**', { align: 'center' }), P('**İÇİŞLERİ BAKANLIĞI**', { align: 'center' }),
      P('**SEVK / SERBEST BIRAKMA TUTANAĞI**', { align: 'center', after: 6 }),
      P('**GÖZALTINA ALINMASINA KARAR VEREN**', { after: 2 }),
      KV([['C. Savcısının Adı Soyadı', x.gozaltisiz ? 'Alınmadı' : x.savci]], 6.5, cw, { size: fs }),
      P('**GÖZALTINA ALAN BİRİMİN**', { before: 6, after: 2 }),
      KV([['İli', x.il], ['İlçesi', x.ilce], ['Karakolu / Bürosu', x.karakolKisa]], 6.5, cw, { size: fs }),
      P('**ŞÜPHELİ / SANIĞIN**', { before: 6, after: 2 }),
      kimlik(x, cw, 6.5, { size: fs }),
      P('**GÖZALTINA ALINDIĞI**', { before: 6, after: 2 }),
      KV([['Tarih - Saat', x.gozaltisiz ? 'Alınmadı' : x.giris ? U.dt(x.giris) : BOS]], 6.5, cw, { size: fs }),
      P('**GÖZALTINDAN ÇIKARILDIĞI**', { before: 6, after: 2 }),
      KV([['Tarih - Saat', x.gozaltisiz ? 'Alınmadı' : x.cikis ? U.dt(x.cikis) : BOS]], 6.5, cw, { size: fs }),
      P('**GÖZALTINDAN ÇIKARILMA ŞEKLİ**', { before: 6, after: 2 }),
      P(sek('A', 'A)\tKarakoldan / Şubeden serbest bırakma.'), { left: 0.6, size: fs }),
      P(sek('B', 'B)\tCumhuriyet Başsavcılığına sevk edilmiştir.'), { left: 0.6, size: fs }),
      P(sek('C', 'C)\tDiğer: ' + (g.sekil === 'C' && g.sekilDiger ? U.safe(g.sekilDiger) : '…………………')), { left: 0.6, size: fs, after: 6 }),
      P('GÖZALTINDA TUTULMA SÜRESİ 24 SAATİ (5271 SAYILI CMK’NIN 250’NCİ MADDESİ KAPSAMINA GİREN SUÇLARDA 48 SAATİ) GEÇMİŞSE BU SÜRENİN UZATILDIĞINA İLİŞKİN CUMHURİYET BAŞSAVCILIĞININ YAZILI EMRİ VEYA HÂKİM KARARI', { align: 'justify', size: 9.5, after: 2 }),
      P(uzun ? 'a) ……… C. Başsavcılığının …/…/…… gün ve ……… sayılı emri ile (…) gün nezarette kalmıştır.' : 'a) ---', { left: 0.6, size: fs }),
      P(uzun ? 'b) ……… Sulh Ceza Hâkimliğinin …/…/…… gün ve ……… sayılı kararıyla (…) gün nezarette kalmıştır.' : 'b) ---', { left: 0.6, size: fs, after: 6 }),
      KV([
        ['Gözaltına Alınma Sırasındaki Raporu Veren Makam', x.gozaltisiz ? 'Alınmadı' : x.hastane],
        ['Raporun Tarihi ve Numarası', x.gozaltisiz ? 'Alınmadı' : g.raporNo ? U.safe(g.raporNo) : '……………'],
        ['Nezarethaneden Geçici Ayrılışlar', '---'],
        ['Şahsi Eşyalarının Teslim Edilip Edilmediği', U.trim(g.esya) ? 'Teslim edildi.' : '---'],
        ['Diğer Hususlar', '---']
      ], 8.5, cw, { size: fs })
    ], SP(1, fs), [
      P('Bu tutanak şüphelinin/sanığın sevk edilmesi/serbest bırakılması sırasında gözaltı ve nezarethane sorumlusu tarafından tanzim edilerek altı birlikte imza edilmiştir. Bir nüshası şüpheliye/sanığa verilmiştir.', { align: 'justify', size: fs })
    ], SP(2, fs), [
      SIGN([
        ['**Gözaltı / Emniyet Odası Sorumlusu**', '(İsim, Sicil ve İmza)', '', '', x.p1.ad, x.p1.rutbe, x.p1.sicil],
        ['**Şüpheli / Sanık**', '(İsim ve İmza)', '', '', x.ad]
      ], cw, { size: fs })
    ]);
    return doc('sevk', b, { margins: m, size: fs });
  };

  /* Seçili belgeleri üretir */
  D.buildAll = function (c, ids) {
    var x = D.derive(c);
    var list = ids ? D.LIST.filter(function (d) { return ids.indexOf(d.id) >= 0; }) : D.selected(c);
    var docs = list.map(function (d) { return D.build[d.id](x); });
    /* Ayarlardaki yazı boyutu (varsayılan 11) tüm belgelere göreli uygulanır */
    var delta = (+x.st.varsayilan.puntoBuyuk || 11) - 11;
    if (delta) docs.forEach(function (d) {
      d.size += delta;
      d.blocks.forEach(function (b) { if (b.size) b.size += delta; });
    });
    return docs;
  };

  /* Kurum başlık / alt bilgi verisi */
  D.header = function (st) {
    var b = st.birim;
    return {
      gizlilik: b.gizlilik || '',
      lines: ['T.C.', U.safe(b.kaymakamlik) || BOS, U.safe(b.karakolUzun) || BOS],
      logoSol: st.logolar.goster ? (st.logolar.sol || T.DEFAULT_LOGOS.sol) : null,
      logoSag: st.logolar.goster ? (st.logolar.sag || T.DEFAULT_LOGOS.sag) : null
    };
  };
  D.footer = function (st) {
    var b = st.birim, h = st.hazirlayan;
    return {
      gizlilik: b.gizlilik || '',
      left: ['Adres: ' + U.safe(b.adres), 'Telefon No: ' + U.safe(b.telefon), 'E-Posta: ' + U.safe(b.eposta)],
      right: ['Adı Soyadı: ' + U.safe(h.ad), 'Ünvanı: ' + U.safe(h.unvan), 'Telefon No: ' + U.safe(h.telefon || b.telefon)]
    };
  };
})(window);
