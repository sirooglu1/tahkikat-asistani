/* Geliştirme aşamalarının testleri (GELISTIRME_PLANI.md). testler.js bu listeyi sırayla çalıştırır. */
(function () {
  var L = window.ASAMA_TESTLERI = [];
  function t(ad, fn) { L.push([ad, fn]); }
  function E() { return window.TEST; }
  function z(ms) { var x = new Date(Date.now() + ms), p = function (n) { return String(n).padStart(2, '0'); }; return x.getFullYear() + '-' + p(x.getMonth() + 1) + '-' + p(x.getDate()) + 'T' + p(x.getHours()) + ':' + p(x.getMinutes()); }
  function dosya(secim) { var S = T.Store, d = S.newDosya(); d.olay.suc = 'Tehdit'; T.Dosya.hazirla(d, secim); S.data.dosyalar.push(d); return d; }

  /* ---------- Aşama 1–2: görev durumu, görev listesi, ilerleme, açılış ekranı ---------- */
  t('Görev durumu: yapılacak / iptal / cevap bekleniyor / tamam', function () {
    var d = dosya([{ h: 'kamera' }, { h: 'arastirma' }, { h: 'msbeyan', ad: 'Ayşe Kaya' }]), D = T.Dosya;
    E().esit(D.gorevDurum(d, d.talimatlar[0]), 'yapılacak');
    d.talimatlar[0].iptal = true; E().esit(D.gorevDurum(d, d.talimatlar[0]), 'iptal');
    d.talimatlar[1].cevap = true; E().esit(D.gorevDurum(d, d.talimatlar[1]), 'cevap');
    d.olayIs.yapildi.arastirma = true; E().esit(D.gorevDurum(d, d.talimatlar[1]), 'tamam', 'yapıldı işaretlenen cevap beklese de tamam');
  });
  t('Evrak taslağının açılması görevi tamamlamaz', function () {
    var d = dosya([{ h: 'msbeyan', ad: 'Ayşe Kaya' }]), k = d.kisiler[0], f = T.Ifade.yeni('musteki');
    f.dosyaId = d.id; f.kisiId = k.id; T.Store.data.ifadeler.push(f);
    E().dogru(T.Dosya.gorevDurum(d, d.talimatlar[0]) !== 'tamam', 'beyansız ifade tamam sayılmamalı');
  });
  t('Görevler: hatırlatması geçen acil, bugünkü bugün grubunda', function () {
    var d = dosya([{ h: 'kamera' }, { h: 'arastirma' }, { h: 'kroki' }]);
    d.talimatlar[0].hatirlat = z(-60000); d.talimatlar[1].cevap = true;
    var G = T.Dosya.gorevler(), gr = function (i) { return G.filter(function (x) { return x.t === d.talimatlar[i]; })[0].grup; };
    E().esit(gr(0), 'gecti'); E().esit(gr(1), 'cevap'); E().esit(gr(2), 'acik'); E().esit(G[0].t, d.talimatlar[0], 'acil en üstte');
  });
  t('Görevler: tamamlanan ve iptal edilen yalnız “hepsi” istenince listelenir', function () {
    var d = dosya([{ h: 'kamera' }, { h: 'arastirma' }]); d.talimatlar[0].iptal = true;
    E().esit(T.Dosya.gorevler().length, 1); E().esit(T.Dosya.gorevler(true).length, 2);
  });
  t('İlerleme: iptal edilen talimat sayılmaz', function () {
    var d = dosya([{ h: 'kamera' }, { h: 'arastirma' }, { h: 'kroki' }]);
    d.talimatlar[2].iptal = true; d.olayIs.yapildi.kamera = true;
    E().esit(T.Dosya.ilerleme(d), { tamam: 1, toplam: 2, yuzde: 50 });
  });
  t('Ana sayfa sayaçları görev listesiyle tutarlı', function () {
    var d = dosya([{ h: 'kamera' }, { h: 'arastirma' }]); d.talimatlar[0].hatirlat = z(-60000);
    var o = T.Ana.ozet(); E().esit(o.acil, 1); E().esit(o.acik, 1);
  });
  t('Açılış ekranı geçişi: eski varsayılan Ana Sayfa olur, Asistan seçimi korunur', function () {
    var S = T.Store;
    S.ayarYukle({ birim: {}, varsayilan: { acilis: 'kayitlar' } }); E().esit(S.data.settings.varsayilan.acilis, 'ana');
    S.ayarYukle({ birim: {}, varsayilan: { acilis: 'asistan' } }); E().esit(S.data.settings.varsayilan.acilis, 'asistan');
    var st = S.data.settings; st.varsayilan.acilis = 'kayitlar'; S.ayarYukle(st); E().esit(S.data.settings.varsayilan.acilis, 'kayitlar', 'kullanıcı sonradan Kayıtlar’ı seçerse korunur');
  });
})();
(function () {
  var L = window.ASAMA_TESTLERI;
  function t(ad, fn) { L.push([ad, fn]); }
  function E() { return window.TEST; }
  /* ---------- Aşama 3: yeni olay ve savcıya arz ---------- */
  t('Ayrılma eki: Komutanlığı → Komutanlığından, Karakol → Karakoldan', function () {
    E().esit(T.Olay.ablatif('Yeşilköy Jandarma Karakol Komutanlığı'), 'Yeşilköy Jandarma Karakol Komutanlığından');
    E().esit(T.Olay.ablatif('Karakol'), 'Karakoldan'); E().esit(T.Olay.ablatif('Merkez'), 'Merkezden');
  });
  t('Arz metni: girilmeyen bilgi uydurulmaz, netleşmeyenlere yazılır', function () {
    var d = T.Store.newDosya(); d.olay.suc = ''; d.olay.yer = ''; d.olay.zaman = '';
    var r = T.Olay.arzMetni(d);
    E().dogru(r.eksik.indexOf('Olayın saati') >= 0 && r.eksik.indexOf('Olay yeri') >= 0 && r.eksik.indexOf('Yaralanma durumu') >= 0);
    E().dogru(!/Yaralı (var|yok)|Şikâyetçi\b/.test(r.metin), 'bilinmeyen durum yazılmamalı');
    E().dogru(/meydana gelen olayla ilgili/.test(r.metin));
  });
  t('Arz metni: girilen bilgiler yazılır', function () {
    var d = T.Store.newDosya(); d.olay.suc = 'Tehdit'; d.olay.yer = 'Yeşilköy Mahallesi'; d.olay.anlatim = 'Tartışma çıktı';
    d.arz = { yarali: 'Yaralı yok', sikayet: 'Şikâyetçi', yakalandi: '', delil: 'Mesaj ekran görüntüleri', kamera: '', belirsiz: 'Tanık adı' };
    var k = T.Store.yeniKisi('musteki'); k.ad = 'Ayşe KAYA'; d.kisiler.push(k);
    var m = T.Olay.arzMetni(d).metin;
    ['Yeşilköy Mahallesinde meydana gelen tehdit olayıyla', 'Müşteki Ayşe KAYA', 'Yaralı yok', 'Şikâyetçi', 'Mesaj ekran görüntüleri', '- Tanık adı', 'Şüphelinin durumu henüz netleşmedi'].forEach(function (x) { E().dogru(m.indexOf(x) >= 0, 'metinde yok: ' + x); });
  });
  t('Talimat satırları: sık verilenler üstte ama işaretsiz; kişiye ait talimat kayıtlı kişiyle eşleşir', function () {
    var d = T.Store.newDosya(), a = T.Store.yeniKisi('supheli'), b = T.Store.yeniKisi('supheli'); a.ad = 'mehmet demir'; b.ad = 'Hasan Çelik'; d.kisiler.push(a, b);
    var L = T.Olay.talimatSatirlari(d, [{ h: 'kamera', on: false }, { h: 'sbeyan', on: true }]);
    E().esit(L.map(function (x) { return [x.h.id, x.ad, x.on, x.sik]; }), [['sbeyan', 'Mehmet DEMİR', false, true], ['sbeyan', 'Hasan ÇELİK', false, true], ['kamera', '', false, false]]);
  });
})();
(function () {
  var L = window.ASAMA_TESTLERI;
  function t(ad, fn) { L.push([ad, fn]); }
  function E() { return window.TEST; }
  /* ---------- Aşama 4: nöbet devir teslim ---------- */
  t('Devir teslim: aralıktaki olay girer, dışındaki girmez; görev ve cevap ayrılır', function () {
    var S = T.Store, U = T.U, a = S.newDosya(), b = S.newDosya();
    a.olay.suc = 'Tehdit'; a.olay.yer = 'Yeşilköy'; a.olay.ihbar = U.toLocal(new Date(Date.now() - 2 * 3600e3)); a.olusturma = a.olay.ihbar;
    b.olay.suc = 'Hakaret'; b.olay.yer = 'Çarşı'; b.olay.ihbar = '2020-01-01T10:00'; b.olusturma = '2020-01-01T10:00';
    T.Dosya.hazirla(a, [{ h: 'kamera' }, { h: 'arastirma' }]); a.talimatlar[1].cevap = true;
    S.data.dosyalar.push(a, b);
    var O = T.Ana.devirOzet(U.toLocal(new Date(Date.now() - 24 * 3600e3)), U.now()), bul = function (bas) { return O.filter(function (x) { return x[0] === bas; })[0][1]; };
    var olay = bul('Nöbet süresince meydana gelen olaylar ve işlemler').join('|');
    E().dogru(/Tehdit/.test(olay) && !/Hakaret/.test(olay), olay);
    E().esit(bul('Tamamlanmamış görevler').length, 1); E().esit(bul('Beklenen cevaplar').length, 1);
    var m = T.Ana.devirMetin({ bas: U.toLocal(new Date(Date.now() - 24 * 3600e3)), bit: U.now(), devreden: 'Ali VELİ', devralan: '', not: '' });
    E().dogru(/DEVRALANA NOTLAR\n- Yok/.test(m) && /Devreden: Ali VELİ/.test(m));
  });
})();
(function () {
  var L = window.ASAMA_TESTLERI;
  function t(ad, fn) { L.push([ad, fn]); }
  function E() { return window.TEST; }
  function kisi(rol, ad) { var k = T.Store.yeniKisi(rol); k.ad = ad; return k; }
  /* ---------- Aşama T: Tahkikat modülü ---------- */
  t('Tahkikat no: yılın en büyük numarasından bir sonraki, üç haneli', function () {
    var S = T.Store, y = new Date().getFullYear(), a = S.newDosya(), b = S.newDosya(), c = S.newDosya();
    a.no = y + '/007'; b.no = (y - 1) + '/050'; c.no = 'serbest yazı'; S.data.dosyalar.push(a, b, c);
    E().esit(T.Tahkikat.yeniNo(), y + '/008');
  });
  t('Eski dosya: talimatlar 1. görüşmeye bağlanır, savcı bilgisi korunur', function () {
    var S = T.Store, d = S.newDosya(); d.savci.ad = 'Deniz Aydın'; d.savci.gorusme = '2026-12-19T10:30'; T.Dosya.hazirla(d, [{ h: 'kamera' }, { h: 'arastirma' }]);
    delete d.gorusmeler; d.talimatlar.forEach(function (x) { delete x.g; });
    var G = T.Dosya.gorusmeler(d);
    E().esit(G.length, 1); E().esit(G[0].savci, 'Deniz Aydın'); E().dogru(d.talimatlar.every(function (x) { return x.g === G[0].id; }));
  });
  t('Ek görüşme: önceki talimatlar korunur, yenisi kendi görüşmesine bağlanır', function () {
    var D = T.Dosya, d = T.Store.newDosya(); d.gorusmeler = [];
    var g1 = D.gorusmeEkle(d, { savci: 'Deniz AYDIN', zaman: '2026-12-19T10:30' }); D.talimatKoy(d, 'kamera', null, null, g1.id);
    var g2 = D.gorusmeEkle(d, { savci: 'Deniz AYDIN', zaman: '2026-12-19T17:45' }); D.talimatKoy(d, 'arastirma', null, null, g2.id);
    E().esit(d.talimatlar.map(function (x) { return x.g; }), [g1.id, g2.id]); E().esit(d.savci.gorusme, '2026-12-19T10:30', 'ilk görüşme saati değişmez');
  });
  t('Talimat kaldırma geri alınabilir ve geçmişe yazılır', function () {
    var D = T.Dosya, d = T.Store.newDosya(); D.hazirla(d, [{ h: 'kamera' }, { h: 'arastirma' }]);
    D.talimatSil(d, d.talimatlar[0]); E().esit(d.talimatlar.length, 1); E().esit(d.silinen.length, 1);
    D.talimatGeriAl(d, 0); E().esit(d.talimatlar.length, 2); E().esit(d.silinen.length, 0);
    E().dogru(d.gecmis.some(function (x) { return /kaldırıldı/.test(x.m); }) && d.gecmis.some(function (x) { return /geri alındı/.test(x.m); }));
  });
  t('Sıfat: çift sıfat ve bilgi sahibi gidip gelir, kimlik korunur', function () {
    var D = T.Dosya, k = D.yeniSahis('musteki', 'Ayşe KAYA'); k.tc = '10000000146';
    var m = D.sifatUygula(k, 'mussup'); E().esit([m.rol, D.sifatKod(m), m.ad, m.tc], ['supheli', 'mussup', 'Ayşe KAYA', '10000000146']);
    var b = D.sifatUygula(m, 'bilgi'); E().esit([b.rol, D.sifatKod(b), b.tc], ['tanik', 'bilgi', '10000000146']);
  });
  t('Müşteki/şüpheli kişi müşteki talimatlarına uyar, mağdur talimatına uymaz', function () {
    var D = T.Dosya, k = D.yeniSahis('mussup', 'Mehmet DEMİR');
    E().dogru(D.rolUyar(k, ['musteki'])); E().dogru(D.rolUyar(k, ['supheli'])); E().dogru(!D.rolUyar(k, ['magdur'])); E().dogru(!D.rolUyar(D.yeniSahis('magdur', 'X Y'), ['musteki']));
  });
  t('Talimat seçimi: iki suçun ortak talimatı bir kez gelir, hiçbiri işaretli gelmez', function () {
    var d = T.Store.newDosya(); d.olay.sucIdler = ['tehdit', 'hakaret'];
    var R = T.Tahkikat.satirlar(d), ids = R.map(function (r) { return r.h.id; });
    E().dogru(R.length > 0, 'satır yok'); E().esit(ids.length, ids.filter(function (x, i) { return ids.indexOf(x) === i; }).length, 'mükerrer');
    E().dogru(R.every(function (r) { return !r.on; }), 'işaretli gelen var'); E().dogru(R.some(function (r) { return r.sik; }), 'sık işareti yok');
  });
  t('Görev sayısı: şahsa bağlı talimatta her şahıs bir görev', function () {
    var d = T.Store.newDosya(), a = kisi('supheli', 'Mehmet DEMİR'), b = kisi('supheli', 'Hasan ÇELİK'); d.kisiler.push(a, b); d.olay.sucIdler = ['tehdit'];
    var R = T.Tahkikat.satirlar(d), s = R.filter(function (r) { return r.h.id === 'sbeyan'; })[0], o = R.filter(function (r) { return !r.h.rol; })[0];
    s.on = true; s.kisiler = [a.id, b.id]; o.on = true;
    E().esit(T.Tahkikat.gorevSay(R), 3);
  });
  t('Dosya kontrolü: eksik ifade hata, tamamlanınca oran artar', function () {
    var D = T.Dosya, d = T.Store.newDosya(); d.olay.yer = 'Yeşilköy'; d.olay.zaman = '2026-12-19T10:30'; d.olay.anlatim = 'tartışma çıktığı'; d.savci.ad = 'Deniz AYDIN'; d.savci.gorusme = '2026-12-19T10:40';
    D.hazirla(d, [{ h: 'msbeyan', ad: 'Ayşe Kaya' }]); T.Store.data.dosyalar.push(d);
    var K1 = D.kontrol(d); E().dogru(K1.L.some(function (x) { return x[0] === 'err' && /ifade/i.test(x[1]); }), 'ifade eksiği yok');
    var f = T.Ifade.yeni('musteki'); f.dosyaId = d.id; f.kisiId = d.kisiler[0].id; f.beyan.metin = 'Beyanım budur.'; T.Store.data.ifadeler.push(f);
    E().dogru(D.kontrol(d).oran > K1.oran, 'oran artmadı');
  });
  t('Evrak klasörleri ve ek listesinden çıkarma', function () {
    var D = T.Dosya, d = T.Store.newDosya(); d.olay.suc = 'Tehdit'; d.savci.ad = 'Deniz AYDIN'; D.hazirla(d, [{ h: 'msbeyan', ad: 'Ayşe Kaya' }]); T.Store.data.dosyalar.push(d);
    var K = D.evrakKlasor(d); E().esit(D.KLASOR.length, 9); E().dogru(K.musteki.length === 1, 'müşteki ifadesi 03 klasöründe değil'); E().dogru(K.ust.length >= 1, 'üst yazı yok');
    d.ekHaric = { 'Müşteki İfade Tutanağı': true }; E().dogru(D.ekHaric(d, 'Müşteki İfade Tutanağı|2'));
  });
  t('Bağsız ifade: T.C. ya da ad soyad tutarsa bulunur, bağlanınca boş kimlik dolar', function () {
    var D = T.Dosya, S = T.Store, d = S.newDosya(), k = kisi('musteki', 'Ayşe KAYA'); d.kisiler.push(k); S.data.dosyalar.push(d);
    var f = T.Ifade.yeni('musteki'); f.kisi.ad = 'Ayşe'; f.kisi.soyad = 'Kaya'; f.kisi.tc = '10000000146'; f.kisi.baba = 'Ali'; S.data.ifadeler.push(f);
    var g = T.Ifade.yeni('musteki'); g.kisi.ad = 'Zeynep'; g.kisi.soyad = 'Arslan'; S.data.ifadeler.push(g);
    E().esit(D.bagsizIfadeler(d, k).map(function (x) { return x.id; }), [f.id]);
    D.ifadeBagla(d, k, f); E().esit([k.tc, k.baba, f.dosyaId, f.kisiId], ['10000000146', 'Ali', d.id, k.id]); E().esit(D.ifadeBul(d, k), f);
    E().esit(D.bagsizIfadeler(d, k).length, 0, 'bağlanan yeniden önerilmez');
  });
})();

/* Simülasyon bulguları S1–S6 (19.12.2026): yanlış bilgi üreten hatalar */
(function () {
  var L = window.ASAMA_TESTLERI;
  function t(ad, fn) { L.push([ad, fn]); }
  function E() { return window.TEST; }
  function yazi(doc) { return JSON.stringify(doc.blocks).replace(/\*\*|__/g, '').replace(/\s+/g, ' '); }
  function dosya(secim) { var S = T.Store, d = S.newDosya(); d.olay.suc = 'Kasten Yaralama'; d.olay.zaman = '2026-12-19T22:30'; d.olay.yer = 'Andifli Mahallesi'; d.olay.anlatim = 'tartışma çıktığı'; d.savci.ad = 'Deniz AYDIN'; d.savci.gorusme = '2026-12-19T23:05'; T.Dosya.hazirla(d, secim); S.data.dosyalar.push(d); return d; }
  function bul(d, re) { return T.Dosya.evrak(d).filter(function (e) { return re.test(e.doc.title); }).map(function (e) { return e.doc; }); }
  t('S1 Teslim tesellüm: teslim eden seçilmezse kimsenin adı yazılmaz; dosya dışı kişi yazılabilir', function () {
    var D = T.Dosya, d = dosya([{ h: 'msbeyan', ad: 'Ahmet YILMAZ' }, { h: 'seskayit' }]), tt = d.talimatlar.filter(function (x) { return x.h === 'seskayit'; })[0];
    d.tutanak = {}; d.tutanak[tt.id] = { kayit: '1 adet USB bellek', elde: 'Kamera kayıt cihazından aktarıldı', zaman: '2026-12-20T01:00' };
    var y1 = yazi(D.matbuDoc(d, tt)); E().dogru(!/Ahmet/i.test(y1), 'müşteki kendiliğinden yazıldı'); E().esit(D.tutKisiAd(d, tt), null);
    d.tutanak[tt.id].disAd = 'hasan kaya'; d.tutanak[tt.id].disSifat = 'İşyeri Sahibi';
    var y2 = yazi(D.matbuDoc(d, tt)); E().dogru(/Hasan KAYA/.test(y2) && /İşyeri Sahibi/.test(y2), 'dosya dışı kişi yazılmadı');
  });
  t('S2 El koyma: eşya yazılmadan tamam olmaz; “rastlanmadı” işaretlenirse tamam', function () {
    var D = T.Dosya, d = dosya([{ h: 'elkoyma' }]), tt = d.talimatlar[0]; d.olayIs.elkoyma = true; d.olayIs.tespit = 'yerde kan izi bulunduğu';
    E().esit(D.talimatDurum(d, tt), 'yapılacak');
    E().dogru(!/rastlanmamış/.test(yazi(bul(d, /Görgü|El Koyma/)[0])), 'bilinmeyen eşya için “rastlanmamış” yazıldı');
    d.olayIs.esyaYok = true; E().esit(D.talimatDurum(d, tt), 'tamam'); E().dogru(/rastlanmamış/.test(yazi(bul(d, /Görgü|El Koyma/)[0])));
    d.olayIs.esyaYok = false; d.olayIs.esya = '1 adet kırık bardak'; E().esit(D.talimatDurum(d, tt), 'tamam');
  });
  t('S3 Savcı görüşme tutanağı: her görüşme ayrı tutanak, kendi saati ve talimatıyla', function () {
    var D = T.Dosya, d = dosya([]); d.gorusmeler = [];
    var g1 = D.gorusmeEkle(d, { savci: 'Deniz AYDIN', zaman: '2026-12-19T23:05' }); D.talimatKoy(d, 'kamera', null, null, g1.id);
    var g2 = D.gorusmeEkle(d, { savci: 'Deniz AYDIN', zaman: '2026-12-20T00:45' }); D.talimatKoy(d, 'arastirma', null, null, g2.id);
    var S_ = bul(d, /Savcı Görüşme/); E().esit(S_.length, 2);
    var a = yazi(S_[0]), b = yazi(S_[1]);
    E().dogru(/23\.05/.test(a) && !/00\.45/.test(a), '1. tutanağın saati'); E().dogru(/00\.45/.test(b) && /ek emir/.test(b), '2. tutanak ek görüşme değil');
    E().dogru(/[Kk]amera/.test(a) && !/[Kk]amera/.test(b), 'talimatlar karıştı');
  });
  t('S4 Serbest bırakma: saat yazılmadan tamam olmaz, gözaltı yoksa sevk tutanağı çıkmaz', function () {
    var D = T.Dosya, d = dosya([{ h: 'serbest', ad: 'Mehmet DEMİR' }]), tt = d.talimatlar[0], k = d.kisiler[0];
    var f = T.Ifade.yeni('supheli'); f.dosyaId = d.id; f.kisiId = k.id; f.beyan.metin = 'Suçlamayı kabul etmiyorum.'; T.Store.data.ifadeler.push(f);
    E().esit(D.talimatDurum(d, tt), 'yarım'); k.serbestZaman = '2026-12-20T00:10'; E().esit(D.talimatDurum(d, tt), 'tamam');
    E().esit(bul(d, /Sevk/).length, 0, 'gözaltı yokken sevk tutanağı çıktı');
    k.gozalti = true; E().esit(bul(d, /Sevk/).length, 1, 'gözaltında sevk tutanağı çıkmadı');
  });
  t('S5 Görgü tespit: tutanak saati boşsa olay saati basılmaz; tespit cümlesi yüklemle biter', function () {
    var d = dosya([{ h: 'gorgu' }]); d.olayIs.gorgu = true; d.olayIs.tespit = 'müştekinin yüzünde kanama olduğu';
    var y = yazi(bul(d, /Görgü/)[0]); E().dogru(!/Saat: 22[:.]30/.test(y), 'olay saati tutanak saati diye basıldı'); E().dogru(/olduğu tespit edilmiştir\./.test(y), 'yüklem yok');
    d.olayIs.zaman = '2026-12-19T23:20'; E().dogru(/Saat: 23[:.]20/.test(yazi(bul(d, /Görgü/)[0])), 'tutanak saati basılmadı');
  });
  t('S6 Word paketi: ZIP yardımcısı dosyaları sıra ve adlarıyla paketler', function () {
    var z = T.Ifade.zip([['01 Evrak.docx', new Uint8Array([1, 2, 3])], ['02 Müşteki İfade.docx', 'abc']]);
    E().esit(z.type, 'application/zip'); E().dogru(z.size > 6 + 2 * 30, 'zip boyutu'); E().esit(typeof T.Dosya.wordPaket, 'function');
  });
})();

/* Aşama D – sadeleştirme (20.12.2026): ortak oran, evrak durumları, merkezi eksik, savcı doğrulama, adım durumu, ek sırası */
(function () {
  var L = window.ASAMA_TESTLERI;
  function t(ad, fn) { L.push([ad, fn]); }
  function E() { return window.TEST; }
  function dosya(secim, savcisiz) { var S = T.Store, d = S.newDosya(); d.olay.suc = 'Hakaret, Tehdit'; d.olay.zaman = '2026-12-19T22:30'; d.olay.yer = 'Kurgusal Mahalle'; d.olay.anlatim = 'tartışma çıktığı'; if (!savcisiz) { d.savci.ad = 'Deniz AYDIN'; d.savci.gorusme = '2026-12-19T23:05'; } T.Dosya.hazirla(d, secim); S.data.dosyalar.push(d); return d; }
  function kamT(d) { return d.talimatlar.filter(function (x) { return x.h === 'kamera'; })[0]; }
  function ekli(d) { return T.Dosya.evrak(d).some(function (e) { return /Kamera ve Tanık/.test(e.doc.title); }); }
  t('D1.3 Kamera tutanağına tek alan yazılınca taslak kalır, ek listesine girmez', function () {
    var D = T.Dosya, d = dosya([{ h: 'kamera' }]), tt = kamT(d);
    E().esit(D.evrakDurum(d, tt).durum, 'baslanmadi');
    d.tutanak = {}; d.tutanak[tt.id] = { yerler: 'Kaya Market kamerası' };
    E().esit(D.evrakDurum(d, tt).durum, 'taslak'); E().dogru(!ekli(d), 'taslak ek listesine girdi');
    E().dogru(D.evrak(d, { hepsi: true }).length >= D.evrak(d).length);
    d.tutanak[tt.id].kamera = 'Olay anına ait kayda rastlanmamıştır'; d.tutanak[tt.id].tanik = 'Olayı gören kişiye rastlanmamıştır';
    E().esit(D.evrakDurum(d, tt).durum, 'hazir'); E().dogru(ekli(d), 'hazır tutanak ek listesine girmedi');
    E().esit(D.talimatDurum(d, tt), 'yapılacak', 'evrakın hazır olması işin yapıldığı anlamına gelmez');
    d.olayIs.yapildi.kamera = true; E().esit(D.evrakDurum(d, tt).durum, 'tamam'); E().esit(D.talimatDurum(d, tt), 'tamam');
  });
  t('D1.3 Taslak tutanak kullanıcı onayıyla “eksik” olarak ek listesine girer', function () {
    var D = T.Dosya, d = dosya([{ h: 'kamera' }]), tt = kamT(d);
    d.tutanak = {}; d.tutanak[tt.id] = { yerler: 'Kaya Market kamerası' };
    d.ekZorla = {}; d.ekZorla[tt.id] = true;
    E().esit(D.evrakDurum(d, tt).durum, 'eksik'); E().dogru(ekli(d));
  });
  t('D1.4 Merkezi eksik listesi: zorunlu sayısı evrak durumuyla aynı', function () {
    var D = T.Dosya, d = dosya([{ h: 'kamera' }]), tt = kamT(d);
    d.tutanak = {}; d.tutanak[tt.id] = { yerler: 'Kaya Market kamerası' };
    var E_ = D.tutEksik(d, tt), zor = E_.filter(function (x) { return x.zorunlu; }).length;
    E().esit(zor, 2); E().esit(D.evrakDurum(d, tt).zorunlu, zor);
    E().dogru(E_.some(function (x) { return !x.zorunlu && /saati/.test(x.ad); }), 'tutanak saati isteğe bağlı olarak sayılmadı');
  });
  t('D1.1 Dosya kontrolü ayrı yüzde üretmez; oran talimat ilerlemesiyle aynı', function () {
    var D = T.Dosya, d = dosya([{ h: 'kamera' }, { h: 'arastirma' }, { h: 'msbeyan', ad: 'Örnek BİR' }]);
    var K = D.kontrol(d), il = D.ilerleme(d);
    E().esit([K.oran, il.yuzde, il.tamam, il.toplam], [0, 0, 0, 3]);
    d.olayIs.yapildi.kamera = true; E().esit(D.kontrol(d).oran, D.ilerleme(d).yuzde); E().esit(D.ilerleme(d).tamam, 1);
  });
  t('D1.2 Savcı bilgisi yoksa görüşme doğrulanmış sayılmaz, kontrol eksik gösterir', function () {
    var D = T.Dosya, d = dosya([{ h: 'kamera' }], true);
    E().esit(D.savciTamam(d), false);
    var K = D.kontrol(d); E().dogru(K.L.some(function (x) { return x[0] === 'err' && /Savcı bilgisi eksik/.test(x[1]); }), 'savcı eksiği kontrolde yok');
    d.savci.ad = 'Deniz AYDIN'; E().esit(D.savciTamam(d), false, 'görüşme saati yokken doğrulandı');
    d.savci.gorusme = '2026-12-19T23:05'; E().esit(D.savciTamam(d), true);
  });
  t('D1.6 Yeni tahkikat adımları yalnız girilen bilgiye göre tamam görünür', function () {
    var S = T.Store, d = S.newDosya(); d.olay.sucIdler = []; d.olay.zaman = ''; d.olay.yer = ''; d.olay.anlatim = '';
    E().esit([1, 2, 3, 4].map(function (n) { return T.Tahkikat.adimDurum(d, n); }), ['', '', '', '']);
    d.olay.yer = 'Kurgusal Mahalle'; E().esit(T.Tahkikat.adimDurum(d, 1), 'kismi');
    d.gorusmeTaslak = { durum: 'evet', savci: '', zaman: '' }; E().esit(T.Tahkikat.adimDurum(d, 3), 'kismi');
    d.gorusmeTaslak.savci = 'Deniz AYDIN'; d.gorusmeTaslak.zaman = '2026-12-19T23:05'; E().esit(T.Tahkikat.adimDurum(d, 3), 'tamam');
  });
  t('D4.2 Ek listesinin sırası kullanıcı sırasına göre; üst yazı evrakın başında', function () {
    var D = T.Dosya, d = dosya([{ h: 'kamera' }, { h: 'arastirma' }]), A = d.talimatlar;
    d.tutanak = {}; d.tutanak[A[0].id] = { yerler: 'a', kamera: 'b', tanik: 'c' }; d.tutanak[A[1].id] = { konu: 'a', sonuc: 'b' };
    var E1 = D.evrak(d); E().esit(E1[0].doc.id, 'ustyazi');
    var ad = E1.ekTum.map(function (l) { return l.split('|')[0]; }), i1 = ad.indexOf('Kamera ve Tanık Araştırma Tutanağı'), i2 = ad.indexOf('Araştırma Tutanağı');
    E().dogru(i1 >= 0 && i2 >= 0, 'tutanaklar ek listesinde yok');
    d.ekSira = ['Araştırma Tutanağı', 'Kamera ve Tanık Araştırma Tutanağı'];
    var ad2 = D.evrak(d).ekTum.map(function (l) { return l.split('|')[0]; });
    E().dogru(ad2.indexOf('Araştırma Tutanağı') < ad2.indexOf('Kamera ve Tanık Araştırma Tutanağı'), 'sıra uygulanmadı');
  });
  /* ---------- Bozuk kayıt koruması ----------
     Test sayfası tarayıcı deposuna yazmayı kapatır; bu testler bellekte duran sahte bir depo kullanır. */
  function sahteDepoIle(fn) {
    var o = {}, ozel = { dolu: false };
    Object.defineProperties(o, {
      getItem: { value: function (k) { return Object.prototype.hasOwnProperty.call(o, k) ? o[k] : null; } },
      setItem: { value: function (k, v) { if (ozel.dolu) throw new Error('QuotaExceededError'); o[k] = String(v); } },
      removeItem: { value: function (k) { delete o[k]; } }
    });
    var S = T.Store, eski = Object.getOwnPropertyDescriptor(window, 'localStorage');
    Object.defineProperty(window, 'localStorage', { value: o, configurable: true, writable: true });
    S.bozuk = null; S.saltOku = false; S.envelope = null;
    try { fn(o, ozel); } finally {
      if (eski) Object.defineProperty(window, 'localStorage', eski); else delete window.localStorage;
      S.bozuk = null; S.saltOku = false; S.envelope = null;
    }
  }
  t('Bozuk kayıt: uygulama boş açılır, eski veri silinmez ve ayrıca saklanır', function () {
    sahteDepoIle(function (depo) {
      var S = T.Store, ham = '{"settings":{"kurulumTamam":true,"birim":{"tam":"Kurgusal Karakol"}},"cases":[{"id":"x"'; /* yarım kalmış JSON */
      depo.setItem('tahkikat.v1', ham);
      E().esit(S.load(), true, 'açılış');
      E().dogru(S.bozuk && S.bozuk.saklandi, 'bozuk kayıt işaretlenmedi');
      E().esit(S.data.cases.length, 0, 'boş veri');
      E().esit(depo.getItem('tahkikat.v1'), ham, 'eski kayıt yerinde');
      E().esit(JSON.parse(S.bozukKopya()).ham, ham, 'kopya');
      E().esit(S.saltOku, false, 'kopya alındıysa kaydetme açık');
      S.load(); /* ikinci açılış aynı kopyayı çoğaltmaz */
      E().esit(Object.keys(depo).filter(function (k) { return k.indexOf('tahkikat.v1.bozuk') === 0; }).length, 1, 'tek kopya');
      S.bozukSil();
      E().esit(S.bozukKopya(), null, 'kopya silindi');
      E().esit(depo.getItem('tahkikat.v1'), ham, 'kopyayı silmek asıl kayda dokunmaz');
    });
  });
  t('Bozuk kayıt: kopya alınamazsa kaydetme kapanır, eski verinin üzerine yazılmaz', function () {
    sahteDepoIle(function (depo, ozel) {
      var S = T.Store, ham = 'bozuk{';
      depo.setItem('tahkikat.v1', ham);
      ozel.dolu = true;
      S.load();
      ozel.dolu = false;
      E().dogru(S.bozuk && !S.bozuk.saklandi, 'saklanamadı işaretlenmedi');
      E().esit(S.saltOku, true, 'kaydetme kapalı');
      S.data.settings.kurulumTamam = true;
      E().kaydetAsil.call(S);
      E().esit(depo.getItem('tahkikat.v1'), ham, 'üzerine yazılmadı');
    });
  });
  t('Sağlam kayıt: normal açılır, uyarı yok', function () {
    sahteDepoIle(function (depo) {
      var S = T.Store;
      depo.setItem('tahkikat.v1', JSON.stringify({ settings: { kurulumTamam: true }, cases: [{ id: 'k1', tip: 'taahhut', kisi: {} }] }));
      S.load();
      E().esit(S.bozuk, null, 'uyarı');
      E().esit(S.data.cases.length, 1, 'kayıt');
      E().esit(S.data.settings.kurulumTamam, true, 'sabit bilgiler');
    });
  });
  /* ---------- Yeni matbu tutanaklar ---------- */
  function metin(doc) { return JSON.stringify(doc.blocks); }
  t('Fotoğraf, delil, svap ve adres tutanakları talimata bağlı', function () {
    var D = T.Dosya;
    ['foto', 'delil', 'kriminal', 'adres'].forEach(function (id) { E().dogru(D.matbu(D.havuzBul ? D.havuzBul(id) : { id: id }), id + ' matbusu yok'); });
    var d = dosya([{ h: 'foto' }, { h: 'kriminal' }]);
    E().esit(D.eylem(d, d.talimatlar[0])[0], 'Tutanak Hazırla', 'foto düğmesi');
    E().esit(D.evrakDurum(d, d.talimatlar[0]).durum, 'baslanmadi');
    d.tutanak = {}; d.tutanak[d.talimatlar[0].id] = { yer: 'Olay yerinin genel görünümü' };
    E().esit(D.evrakDurum(d, d.talimatlar[0]).durum, 'hazir', 'foto: sayı isteğe bağlı');
    E().esit(D.evrakDurum(d, d.talimatlar[1]).durum, 'baslanmadi', 'svap başlanmadı');
  });
  t('Delil tutanağı kişinin delil listesini kendiliğinden yazar', function () {
    var S = T.Store, D = T.Dosya, d = S.newDosya(); d.olay.suc = 'Tehdit';
    var k = D.yeniSahis('musteki'); k.ad = 'Ayşe Kaya'; k.deliller = 'Mesaj çıktısı|3\nFatura|1'; d.kisiler.push(k);
    d.talimatlar = [{ id: 'tx1', h: 'delil', k: k.id }]; S.data.dosyalar.push(d);
    var t1 = d.talimatlar[0];
    E().esit(D.evrakDurum(d, t1).durum, 'baslanmadi', 'öneri başlatmaz');
    d.tutanak = { tx1: { zaman: '2026-12-19T10:00' } };
    E().esit(D.evrakDurum(d, t1).durum, 'hazir');
    var m = metin(D.matbuDoc(d, t1));
    E().dogru(m.indexOf('Mesaj çıktısı') >= 0 && m.indexOf('Fatura') >= 0, 'delil listesi yazılmadı');
    E().dogru(m.indexOf('Ayşe KAYA') >= 0, 'teslim eden adı yok');
  });
  t('İmzadan imtina: imza yerinde ve kapanışta yazılır', function () {
    var S = T.Store, D = T.Dosya, d = S.newDosya(); d.olay.suc = 'Tehdit';
    var k = D.yeniSahis('supheli'); k.ad = 'Mehmet Demir'; k.adres = 'Kurgusal Mah. 1. Sok. No:2'; d.kisiler.push(k);
    d.talimatlar = [{ id: 'tx2', h: 'adres', k: k.id }]; S.data.dosyalar.push(d);
    var t2 = d.talimatlar[0];
    d.tutanak = { tx2: { sonuc: 'Şahıs adreste bulundu.' } };
    var m = metin(D.matbuDoc(d, t2));
    E().dogru(m.indexOf('Kurgusal Mah.') >= 0, 'kayıtlı adres yazılmadı');
    E().dogru(m.indexOf('imtina') < 0, 'imtina yazılmamalı');
    d.tutanak.tx2.imtina = '1';
    m = metin(D.matbuDoc(d, t2));
    E().dogru(m.indexOf('İmzadan imtina etti') >= 0 && m.indexOf('imzalamaktan imtina') >= 0, 'imtina yazılmadı');
  });
  /* ---------- Kişi yok / başka yerde tutanağı ---------- */
  function yokDosya(rol, h) {
    var S = T.Store, D = T.Dosya, d = S.newDosya(); d.olay.suc = 'Tehdit';
    var k = D.yeniSahis(rol); d.kisiler.push(k);
    d.talimatlar = [{ id: 'ty1', h: h, k: k.id }]; S.data.dosyalar.push(d);
    return { d: d, k: k, t: d.talimatlar[0] };
  }
  t('Tanık yok: tutanak tamamlanınca talimat tamam, ifade eksik sayılmaz', function () {
    var D = T.Dosya, x = yokDosya('tanik', 'tbeyan'), d = x.d, t1 = x.t;
    E().esit(D.gorevDurum(d, t1), 'yapılacak', 'başlangıç');
    d.tutanak = { ty1: { yok: 'yok' } };
    E().esit(D.gorevDurum(d, t1), 'yarım', 'araştırma yazılmadan');
    E().esit(D.evrakDurum(d, t1).durum, 'taslak');
    d.tutanak.ty1.arastirma = 'Olay yeri çevresinde soruldu, olayı gören çıkmadı.';
    E().esit(D.gorevDurum(d, t1), 'tamam', 'tutanak tamam');
    var m = JSON.stringify(D.matbuDoc(d, t1).blocks);
    E().dogru(m.indexOf('TANIK BULUNMADIĞINA DAİR TUTANAK') >= 0, 'başlık');
    E().dogru(m.indexOf('tanığın bulunmadığı') >= 0, 'giriş');
    E().dogru(!D.kontrol(d).L.some(function (u) { return u[0] === 'err' && /ifadesi|adı soyadı yazılmadı/.test(u[1]); }), 'kontrol yok kişiden ifade istememeli');
  });
  t('Şahıs başka yerde: ad ve yer yazılınca cevap bekleniyor, imza satırı yok', function () {
    var D = T.Dosya, x = yokDosya('musteki', 'msbeyan'), d = x.d, t1 = x.t;
    d.tutanak = { ty1: { yok: 'yer', nerede: 'İstanbul Kadıköy’de ikamet ediyor', kaynak: 'Annesinin beyanı' } };
    E().esit(D.gorevDurum(d, t1), 'yarım', 'ad yokken');
    x.k.ad = 'Ayşe Kaya';
    E().esit(D.gorevDurum(d, t1), 'cevap', 'ad yazılınca');
    var doc = D.matbuDoc(d, t1), m = JSON.stringify(doc.blocks);
    E().dogru(m.indexOf('Ayşe KAYA isimli şahıs') >= 0 && m.indexOf('Kadıköy') >= 0, 'metin');
    E().dogru(m.indexOf('(İmzadan imtina') < 0, 'imtina olmamalı');
    E().esit(D.evrakDahil(d, t1), true, 'ek listesine girer');
  });
  t('Kişi durumu seçilmezse eski davranış sürer', function () {
    var D = T.Dosya, x = yokDosya('tanik', 'tbeyan');
    E().esit(D.yokSpec(x.d, x.t), null);
    E().esit(D.evrakVar(x.t, x.d), false, 'ifade talimatında tutanak yok');
  });
})();
