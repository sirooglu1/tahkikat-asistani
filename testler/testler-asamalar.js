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
