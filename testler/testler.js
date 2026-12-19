/* Kütüphanesiz test koşucusu. Her test bellekteki boş veriyle başlar. */
(function () {
  var T = window.T, U = T.U, S = T.Store, sonuc = [], hata = 0;
  /* Uygulama ekranı (uygulama.js) yüklenmez; modüllerin çağırdığı kısımlar taklit edilir */
  T.App = { takipOzet: function () { return { gecen: 0, bugun: 0 }; }, saveSettings: function () {}, toast: function () {}, go: function () {}, modal: function () {}, closeModal: function () {} };
  var kaydetAsil = S.save;
  S.save = function () { return Promise.resolve(); };
  function sifirla() { S.data = S.bosVeri(); }
  function esit(a, b, ne) { if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error((ne ? ne + ': ' : '') + 'beklenen ' + JSON.stringify(b) + ', gelen ' + JSON.stringify(a)); }
  function dogru(x, ne) { if (!x) throw new Error(ne || 'koşul sağlanmadı'); }
  function test(ad, fn) {
    sifirla();
    try { fn(); sonuc.push(['ok', ad]); } catch (e) { hata++; sonuc.push(['bad', ad + ' → ' + e.message]); }
  }
  window.TEST = { test: test, esit: esit, dogru: dogru, sifirla: sifirla, kaydetAsil: kaydetAsil };

  /* ---------- Yardımcılar ---------- */
  test('T.C. kimlik no doğrulama', function () {
    dogru(U.tcValid('10000000146'), 'geçerli no'); dogru(!U.tcValid('10000000147'), 'hatalı kontrol hanesi'); dogru(!U.tcValid('01234567890'), 'sıfırla başlayan');
  });
  test('T.C. maskeleme', function () { esit(U.maskTc('10000000146'), '100******46'); });
  test('Ad biçimleme', function () { esit(U.formatName('ayşe kaya'), 'Ayşe KAYA'); esit(U.formatName('mehmet ali demir'), 'Mehmet Ali DEMİR'); });
  test('İş günü: 15.12.2026 + 5 iş günü = 22.12.2026', function () {
    var hol = U.parseHolidays(S.DEFAULT_HOLIDAYS); esit(U.toDateStr(U.parse(U.addDays('2026-12-15T10:00', 5, true, hol))), '2026-12-22');
  });
  test('İş günü: resmî tatil atlanır (29 Ekim)', function () {
    var hol = U.parseHolidays(S.DEFAULT_HOLIDAYS); dogru(!U.isWorkday(new Date(2026, 9, 29), hol));
  });
  test('KPS metninden ayrıştırma', function () {
    var r = T.Parse.parse('T.C. Kimlik No: 10000000146\nAdı: AYŞE\nSoyadı: KAYA\nBaba Adı: MEHMET\nAnne Adı: ZEYNEP\nCinsiyeti: Kadın');
    dogru(/10000000146/.test(JSON.stringify(r)), 'T.C. bulunmalı'); dogru(/MEHMET/i.test(JSON.stringify(r)), 'baba adı bulunmalı');
  });

  /* ---------- Suç tasnifi şablonları ve talimatlar ---------- */
  test('Suç şablonları ilk açılışta hazır suçlardan oluşur', function () {
    var L = T.Dosya.suclar(); dogru(L.length >= 2); dogru(L.some(function (s) { return s.ad === 'Hakaret'; }));
    dogru(L[0].talimatlar.every(function (e) { return typeof e.h === 'string'; }));
  });
  test('Talimat metni dosyaya kopyalanır; şablon değişince dosya değişmez', function () {
    var d = S.newDosya(); T.Dosya.hazirla(d, [{ h: 'msbeyan', ad: 'Ayşe Kaya' }]);
    var once = T.Dosya.talimatYaz(d, d.talimatlar[0]);
    esit(once, 'Ayşe KAYA isimli şahsın müşteki beyanı alınsın');
    var h = T.Dosya.havuzBul('msbeyan'), eski = h.metin; h.metin = 'DEĞİŞTİ {AD}';
    try { esit(T.Dosya.talimatYaz(d, d.talimatlar[0]), once, 'dosya metni'); } finally { h.metin = eski; }
  });
  test('Dosyaya özel metin şablonu etkilemez', function () {
    var s = T.Dosya.suclar()[0], once = JSON.stringify(s.talimatlar), d = S.newDosya();
    T.Dosya.hazirla(d, [{ h: s.talimatlar[0].h, ad: 'Mehmet Demir', metin: '{AD} için özel metin' }]);
    esit(T.Dosya.talimatYaz(d, d.talimatlar[0]), 'Mehmet DEMİR için özel metin'); esit(JSON.stringify(s.talimatlar), once, 'şablon');
  });
  test('Yer tutucu dönüşümü [AD] ↔ {AD}', function () {
    esit(T.Dosya.metinAl('[ad] isimli şahıs, '), '{AD} isimli şahıs'); esit(T.Dosya.metinGoster('{SIFAT} {AD}'), '[SIFAT] [AD]');
  });

  /* ---------- İfade ---------- */
  test('İfade eksik kontrolü: boş ifade', function () {
    var f = T.Ifade.yeni('musteki'), E = T.Ifade.bolumEksik(f);
    dogru(E.kimlik.length >= 2, 'kimlik eksik olmalı'); esit(E.beyan.length, 1, 'beyan eksik');
  });
  test('İfade eksik kontrolü: dolu ifade', function () {
    var f = T.Ifade.yeni('musteki'); f.alan.ad = 'Ali Veli'; f.yer = 'Yeşilköy J.Krk.K.';
    Object.assign(f.kisi, { ad: 'Ayşe', soyad: 'Kaya', tc: '10000000146', cins: 'K', baba: 'Mehmet', anne: 'Zeynep', adres: 'Yeşilköy' }); f.beyan.metin = 'Şikâyetçiyim.';
    var E = T.Ifade.bolumEksik(f); esit(Object.keys(E).reduce(function (n, k) { return n + E[k].length; }, 0), 0);
  });

  /* ---------- Evrak biçimi korunuyor mu ---------- */
  test('Taahhüt evrak seti değişmedi', function () {
    var c = S.newCase('taahhut'); c.kisi.ad = 'Ahmet Yılmaz';
    esit(T.Docs.buildAll(c).map(function (d) { return d.title; }), ['Savcı Görüşme Tutanağı', 'Taahhüt Belgesi', 'Tebliğ Tebellüğ Tutanağı', 'Üst Yazı']);
  });
  /* ---------- Sonraki aşamaların testleri testler-asamalar.js içinde ---------- */
  if (window.ASAMA_TESTLERI) window.ASAMA_TESTLERI.forEach(function (x) { test(x[0], x[1]); });

  document.getElementById('sonuc').innerHTML = sonuc.map(function (r) { return '<li class="' + r[0] + '">' + (r[0] === 'ok' ? '✓ ' : '✗ ') + U.esc(r[1]) + '</li>'; }).join('');
  var oz = document.getElementById('ozet');
  oz.textContent = 'SONUC: ' + (sonuc.length - hata) + '/' + sonuc.length + ' test geçti' + (hata ? ' · ' + hata + ' HATA' : '');
  oz.className = hata ? 'bad' : 'ok';
})();
