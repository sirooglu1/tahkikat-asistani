/* Asistan ana ekranı, gözaltı takibi, suç tipi kontrol listesi ve isteğe bağlı yapay zekâ yardımı. */
(function (root) {
  'use strict';
  var T = root.T = root.T || {};
  var U = T.U, S = T.Store;
  var AS = T.Asistan = {};
  function App() { return T.App; }
  function esc(s) { return U.esc(s); }
  function $(s, el) { return (el || document).querySelector(s); }
  function $$(s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); }
  function st() { return S.data.settings; }
  var SAAT = 3600000;

  /* ================= Gözaltı takibi =================
     Mevcutlu kayıtlarda gözaltı, yakalama anından başlar (CMK 91/1: 24 saat).
     Toplu suçlarda savcının yazılı emriyle her defasında 1 günü geçmemek üzere 3 güne kadar uzatılabilir (CMK 91/3). */
  var KONTROL = [
    ['haklar', 'Şüpheli ve sanık hakları bildirildi, form verildi'],
    ['haber', 'Yakınına yakalandığı bildirildi'],
    ['muayene', 'Gözaltına alınırken adli muayene yapıldı'],
    ['savci', 'Nöbetçi Cumhuriyet savcısına bilgi verildi'],
    ['mudafi', 'Müdafi isteyip istemediği soruldu'],
    ['esya', 'Üst araması yapıldı, eşyalar muhafazaya alındı'],
    ['cikisMuayene', 'Sevk/serbest bırakılmadan önce adli muayene yapıldı']
  ];
  AS.gozaltilar = function (hepsi) {
    var simdi = Date.now();
    return S.data.cases.filter(function (c) { return c.tur === 'mevcutlu' && !c.gozalti.yok && !c.gozalti.cikis && (c.olay.yakalama || c.gozalti.giris); }).map(function (c) {
      var bas = U.parse(c.olay.yakalama || c.gozalti.giris), uz = +(c.gozalti.uzatma || 0);
      var bit = bas ? bas.getTime() + 24 * SAAT * (1 + uz) : null;
      return { c: c, bas: bas, bit: bit, kalan: bit == null ? null : bit - simdi, uz: uz };
    }).filter(function (g) { return hepsi || g.kalan == null || g.kalan > -48 * SAAT; })
      .sort(function (a, b) { return (a.bit || 0) - (b.bit || 0); });
  };
  AS.gozaltiSay = function () { return AS.gozaltilar().length; };
  function sure(ms) {
    var m = Math.round(Math.abs(ms) / 60000), sa = Math.floor(m / 60), dk = m % 60;
    return (sa ? sa + ' sa ' : '') + dk + ' dk';
  }
  function kalanHtml(g) {
    if (g.kalan == null) return '<span class="gz-k">Başlangıç saati yok</span>';
    if (g.kalan <= 0) return '<span class="gz-k bitti">Süre doldu · ' + sure(g.kalan) + ' geçti</span>';
    var cls = g.kalan < 2 * SAAT ? 'az' : g.kalan < 6 * SAAT ? 'orta' : 'iyi';
    return '<span class="gz-k ' + cls + '">' + sure(g.kalan) + ' kaldı</span>';
  }
  function kontrolDurum(c, k) {
    var g = c.gozalti, kt = g.kontrol || {};
    if (kt[k] != null) return !!kt[k];
    if (k === 'haber') return !!(U.trim(g.yakinAd) || g.haber);
    if (k === 'savci') return !!U.trim(c.savci.ad);
    return false;
  }
  function bas2(ad) { return String(ad || '').split(/\s+/).filter(Boolean).map(function (w) { return U.up(w.charAt(0)) + '.'; }).join(' '); }
  /* Takvime ekle: süre dolmadan 2 saat ve 30 dakika önce hatırlatır. Takvim iCloud ile eşitlenebileceği için yalnız baş harfler yazılır. */
  function ics(g) {
    var z = function (d) { return d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, ''); };
    var bit = new Date(g.bit), son = new Date(g.bit + 15 * 60000);
    var ozet = 'Gözaltı süresi doluyor – ' + (bas2(U.formatName(g.c.kisi.ad)) || 'şahıs');
    return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Tahkikat Asistani//TR', 'CALSCALE:GREGORIAN', 'BEGIN:VEVENT',
      'UID:' + g.c.id + '-' + g.bit + '@tahkikat', 'DTSTAMP:' + z(new Date()), 'DTSTART:' + z(bit), 'DTEND:' + z(son), 'SUMMARY:' + ozet,
      'DESCRIPTION:Gözaltı süresi bu saatte doluyor. Uzatma gerekiyorsa savcının yazılı emri alınmalı.',
      'BEGIN:VALARM', 'TRIGGER:-PT2H', 'ACTION:DISPLAY', 'DESCRIPTION:' + ozet + ' (2 saat)', 'END:VALARM',
      'BEGIN:VALARM', 'TRIGGER:-PT30M', 'ACTION:DISPLAY', 'DESCRIPTION:' + ozet + ' (30 dakika)', 'END:VALARM',
      'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
  }
  var gzSayac = null;
  AS.gozalti = function () {
    var A = App(), main = $('#main');
    function ciz() {
      var L = AS.gozaltilar(), gizli = AS.gozaltilar(true).length - L.length;
      main.innerHTML = '<div class="view"><h1>Gözaltı Takibi</h1><p class="lead">Gözaltındaki şahıslar (aranan şahıs ya da suçüstü), çıkış saati girilene kadar burada görünür. Gözaltına alınmadan serbest bırakılanlar burada görünmez. Süre yakalama anından başlar: 24 saat (CMK 91). Toplu suçlarda savcının yazılı emriyle her defasında 1 gün, en çok 3 gün uzatılabilir.</p>' +
        '<div class="row" style="gap:8px;margin-bottom:16px;flex-wrap:wrap"><button class="btn suc" data-nav="yeni-sucustu">+ Suçüstü gözaltı</button><button class="btn blue" data-nav="yeni-mevcutlu">+ Aranan şahıs gözaltısı</button></div>' +
        '<div id="gz-list">' + (L.length ? L.map(function (g) {
          var c = g.c, ad = U.formatName(c.kisi.ad) || '(isimsiz)';
          var yap = KONTROL.filter(function (k) { return kontrolDurum(c, k[0]); }).length;
          return '<div class="card gz-card" data-gz="' + c.id + '"><div class="body">' +
            '<div class="gz-bas"><div><b class="gz-ad">' + esc(ad) + '</b> ' + A.turEtiket(c) + '<div class="hint">' + esc([c.emir.suc, c.neden === 'sucustu' ? c.olay.yer : c.emir.mahkeme].filter(Boolean).join(' · ')) + '</div></div>' + kalanHtml(g) + '</div>' +
            '<div class="gz-zaman"><span>Başladı: <b>' + esc(g.bas ? U.dt(U.toLocal(g.bas), ' ') : '—') + '</b></span><span>Bitiş: <b>' + esc(g.bit ? U.dt(U.toLocal(new Date(g.bit)), ' ') : '—') + '</b></span>' + (g.uz ? '<span class="tag edit">' + g.uz + ' gün uzatıldı</span>' : '') + '</div>' +
            '<details class="gz-kontrol"' + (yap < KONTROL.length ? ' open' : '') + '><summary>Yapılacaklar · ' + yap + '/' + KONTROL.length + '</summary>' +
            KONTROL.map(function (k) { return '<label class="chk"><input type="checkbox" data-gk="' + k[0] + '"' + (kontrolDurum(c, k[0]) ? ' checked' : '') + '> ' + esc(k[1]) + '</label>'; }).join('') + '</details>' +
            '<div class="gz-acts"><button class="btn sm" data-gz-ac="' + c.id + '">Evrakı aç</button>' + (g.bit ? '<button class="btn sm" data-gz-tak="' + c.id + '">Takvime ekle</button>' : '') +
            (g.uz < 3 ? '<button class="btn sm" data-gz-uz="' + c.id + '">+1 gün uzatma</button>' : '') + (g.uz ? '<button class="btn sm" data-gz-uzg="' + c.id + '">Uzatmayı geri al</button>' : '') +
            '<button class="btn sm primary" data-gz-bit="' + c.id + '">Gözaltı bitti</button></div></div></div>';
        }).join('') : '<div class="empty bn-empty">Şu an takipte gözaltı yok.</div>') + '</div>' +
        (gizli ? '<p class="hint">' + gizli + ' eski mevcutlu kayıtta çıkış saati girilmemiş; 2 günden eski oldukları için gösterilmiyor.</p>' : '') + '</div>';
      main.querySelector('.view').addEventListener('click', tikla);
      main.querySelector('.view').addEventListener('change', degis);
    }
    function kayit(id) { return S.getCase(id); }
    function tikla(e) {
      var b = e.target.closest('[data-nav],[data-gz-ac],[data-gz-tak],[data-gz-uz],[data-gz-uzg],[data-gz-bit]'); if (!b) return;
      if (b.dataset.nav) { A.go(b.dataset.nav); return; }
      if (b.dataset.gzAc) { A.go('duzenle', b.dataset.gzAc); return; }
      var c = kayit(b.dataset.gzTak || b.dataset.gzUz || b.dataset.gzUzg || b.dataset.gzBit); if (!c) return;
      if (b.dataset.gzTak) {
        var g = AS.gozaltilar(true).filter(function (x) { return x.c.id === c.id; })[0];
        A.download(new Blob([ics(g)], { type: 'text/calendar;charset=utf-8' }), 'Gozalti suresi ' + U.toDateStr(new Date(g.bit)) + '.ics');
        A.toast('Takvim dosyası indirildi; açınca takvime eklenir. Süre dolmadan 2 saat ve 30 dakika önce hatırlatır.', 'ok');
      } else if (b.dataset.gzUz) {
        A.confirm('Gözaltı süresini uzat', '<p>Gözaltı süresi 1 gün uzatılacak. Bu ancak <b>toplu suçlarda</b> ve <b>Cumhuriyet savcısının yazılı emriyle</b> yapılabilir (CMK 91/3); toplam en çok 3 gün.</p>', 'Savcının yazılı emri var, uzat').then(function (ok) {
          if (!ok) return; c.gozalti.uzatma = (+c.gozalti.uzatma || 0) + 1; S.upsertCase(c).then(ciz);
        });
      } else if (b.dataset.gzUzg) { c.gozalti.uzatma = Math.max(0, (+c.gozalti.uzatma || 0) - 1); S.upsertCase(c).then(ciz); }
      else if (b.dataset.gzBit) {
        A.confirm('Gözaltı bitti', '<p><b>' + esc(U.formatName(c.kisi.ad)) + '</b> için gözaltından çıkış saati şimdi olarak yazılacak. Sevk ve serbest bırakma tutanağı bu saati kullanır; gerekirse kayıtta düzeltebilirsiniz.</p>', 'Çıkışı kaydet').then(function (ok) {
          if (!ok) return; c.gozalti.cikis = U.toLocal(new Date()); S.upsertCase(c).then(function () { A.toast('Çıkış saati kaydedildi.', 'ok'); ciz(); A.badge(); });
        });
      }
    }
    function degis(e) {
      var el = e.target; if (!el.dataset.gk) return;
      var c = kayit(el.closest('[data-gz]').dataset.gz); if (!c) return;
      c.gozalti.kontrol = c.gozalti.kontrol || {}; c.gozalti.kontrol[el.dataset.gk] = el.checked;
      S.upsertCase(c);
      var card = el.closest('.gz-card'), yap = KONTROL.filter(function (k) { return kontrolDurum(c, k[0]); }).length;
      $('summary', card).textContent = 'Yapılacaklar · ' + yap + '/' + KONTROL.length;
    }
    ciz();
    clearInterval(gzSayac);
    gzSayac = setInterval(function () {
      if (!$('#gz-list')) { clearInterval(gzSayac); return; }
      AS.gozaltilar().forEach(function (g) { var card = $('[data-gz="' + g.c.id + '"] .gz-k'); if (card) card.outerHTML = kalanHtml(g); });
    }, 30000);
  };

  /* ================= Suç tipi kontrol listesi ================= */
  AS.kontrol = function () {
    var A = App(), main = $('#main'), K = T.Kontrol;
    var L = S.data.kontroller.slice().sort(function (a, b) { return (b.guncelleme || '').localeCompare(a.guncelleme || ''); });
    main.innerHTML = '<div class="view"><h1>Suç Tipi Kontrol Listesi</h1><p class="lead">Suça göre yapılacak işlemler, bilinmesi gerekenler ve ifadede sorulacaklar. ' + esc(K.GENEL) + '</p>' +
      '<div class="as-tiles">' + K.SUCLAR.map(function (s) {
        return '<button type="button" class="as-tile" data-kl="' + s.id + '"><b>' + esc(s.ad) + '</b><span>' + esc(s.kanun) + ' · ' + s.islemler.length + ' işlem</span></button>';
      }).join('') + '</div>' +
      '<p class="hint">Şimdilik Hakaret ve Tehdit var. Adli Tahkikat Rehberi’nin diğer sayfalarını gönderdikçe yeni suç tipleri eklenir.</p>' +
      '<h2 class="bn-h" style="margin-top:20px">Dosyalarım</h2>' +
      (L.length ? '<div class="bn-list">' + L.map(function (k) {
        var s = K.bul(k.suc), n = Object.keys(k.isaret || {}).filter(function (i) { return k.isaret[i]; }).length;
        return '<div class="bn-item" data-kla="' + k.id + '"><div class="bn-main"><b>' + esc(k.baslik || (s ? s.ad : 'Kontrol listesi')) + '</b> <span class="tag auto">' + esc(s ? s.ad : '') + '</span>' +
          '<div class="hint">' + n + '/' + (s ? s.islemler.length : 0) + ' işlem tamam · ' + esc(U.d(k.guncelleme)) + '</div></div>' +
          '<div class="acts"><button class="btn sm danger" data-kls="' + k.id + '">Sil</button></div></div>';
      }).join('') + '</div>' : '<div class="empty bn-empty">Bir suç tipini açıp işlemleri işaretlemeye başlayınca dosya burada saklanır.</div>') + '</div>';
    main.querySelector('.view').addEventListener('click', function (e) {
      var b;
      if ((b = e.target.closest('[data-kls]'))) {
        var k = S.al('kontroller', b.dataset.kls);
        A.confirm('Kontrol listesini sil', '<p><b>' + esc(k.baslik || 'Bu liste') + '</b> silinecek.</p>', 'Sil', true).then(function (ok) { if (ok) S.sil('kontroller', k.id).then(AS.kontrol); });
        return;
      }
      if ((b = e.target.closest('[data-kl]'))) { A.go('kontrol-suc', { suc: b.dataset.kl }); return; }
      if ((b = e.target.closest('[data-kla]'))) A.go('kontrol-suc', { id: b.dataset.kla });
    });
  };
  AS.kontrolSuc = function (arg) {
    var A = App(), main = $('#main'), K = T.Kontrol;
    arg = arg || {};
    var k = arg.id ? S.al('kontroller', arg.id) : null;
    if (!k) k = { id: U.uid(), olusturma: U.now(), guncelleme: U.now(), suc: arg.suc || 'hakaret', baslik: '', isaret: {} };
    var s = K.bul(k.suc); if (!s) { A.go('kontrol'); return; }
    function yap() { return s.islemler.filter(function (_, i) { return k.isaret[i]; }).length; }
    var GR_TUR = { musteki: 'musteki', bilgi: 'bilgi', supheli: 'supheli' };
    main.innerHTML = '<div class="view kl"><div class="bn-top"><button class="btn sm" data-nav="kontrol">← Kontrol Listesi</button><span class="meta" id="kl-meta">' + (S.al('kontroller', k.id) ? 'Kayıtlı' : 'İşaretlemeye başlayınca kaydedilir') + '</span></div>' +
      '<h1>' + esc(s.ad) + ' <span class="hint">(' + esc(s.kanun) + ')</span></h1><div class="banner">' + esc(s.ozet) + '</div>' +
      '<div class="f" style="margin-bottom:14px"><label>Dosya / kişi (isteğe bağlı)</label><input id="kl-bas" value="' + esc(k.baslik) + '" placeholder="Ör. Ahmet Y. – Kalkan, 16.12.2026"></div>' +
      '<div class="card"><h3>Yapılacak işlemler <span class="right" id="kl-say">' + yap() + '/' + s.islemler.length + '</span></h3><div class="body">' +
      s.islemler.map(function (t, i) { return '<label class="chk kl-i"><input type="checkbox" data-ki="' + i + '"' + (k.isaret[i] ? ' checked' : '') + '> ' + esc(t) + '</label>'; }).join('') +
      (s.eksikNot ? '<p class="hint">' + esc(s.eksikNot) + '</p>' : '') + '</div></div>' +
      '<div class="card"><h3>İfadede sorulacaklar</h3><div class="body">' + ['musteki', 'bilgi', 'supheli'].map(function (g) {
        return '<div class="kl-g"><div class="kl-gb"><b>' + esc(K.GRUP_AD[g]) + '</b><button class="btn sm blue" data-kif="' + GR_TUR[g] + '">' + (g === 'bilgi' ? 'Bilgi sahibi ifadesi al' : g === 'supheli' ? 'Şüpheli ifadesi al' : 'Müşteki ifadesi al') + '</button></div><ol>' +
          (s.sorular[g] || []).map(function (q) { return '<li>' + esc(q) + '</li>'; }).join('') + '</ol></div>';
      }).join('') + '<p class="hint">İfade ekranında bu sorular hazır gelir; dokununca beyana “SORULDU: … CEVABEN:” olarak eklenir.</p></div></div>' +
      '<details class="card kl-d"><summary>Bilinmesi gerekenler</summary><div class="body">' + s.bilgiler.map(function (x) { return '<p><b>' + esc(x[0]) + ':</b> ' + esc(x[1]) + '</p>'; }).join('') + '</div></details>' +
      (s.internet ? '<details class="card kl-d"><summary>İnternetten işlendiyse: müzekkereler</summary><div class="body"><p>' + esc(K.INTERNET.aciklama) + '</p><ol>' +
        K.INTERNET.adimlar.map(function (x) { return '<li><b>' + esc(x[0]) + ':</b> ' + esc(x[1]) + '</li>'; }).join('') + '</ol>' +
        K.INTERNET.ornekler.map(function (x, i) { return '<div class="kl-orn"><div class="kl-gb"><b>Örnek: ' + esc(x[0]) + '</b><button class="btn sm" data-kopya="' + i + '">Kopyala</button></div><pre>' + esc(x[1]) + '</pre></div>'; }).join('') +
        '</div></details>' : '') +
      '<div class="row" style="gap:8px;margin-top:14px"><button class="btn danger" id="kl-sil">' + (S.al('kontroller', k.id) ? 'Listeyi sil' : 'Kapat') + '</button></div></div>';
    var v = main.querySelector('.view');
    function kaydet() { S.yaz('kontroller', k); $('#kl-meta').textContent = 'Kaydedildi · ' + U.t(U.now()); $('#kl-sil').textContent = 'Listeyi sil'; }
    $('#kl-bas').addEventListener('input', U.debounce(function (e) { k.baslik = e.target.value; kaydet(); }, 400));
    v.addEventListener('change', function (e) {
      var el = e.target; if (el.dataset.ki == null) return;
      k.isaret[el.dataset.ki] = el.checked; kaydet(); $('#kl-say').textContent = yap() + '/' + s.islemler.length;
    });
    v.addEventListener('click', function (e) {
      var b = e.target.closest('[data-nav],[data-kif],[data-kopya],#kl-sil'); if (!b) return;
      if (b.dataset.nav) { A.go(b.dataset.nav); return; }
      if (b.dataset.kif) { T.Ifade.ac({ tur: b.dataset.kif, suc: s.id }); return; }
      if (b.dataset.kopya != null) { A.copyText(K.INTERNET.ornekler[+b.dataset.kopya][1], 'Müzekkere örneği kopyalandı.'); return; }
      if (b.id === 'kl-sil') {
        if (!S.al('kontroller', k.id)) { A.go('kontrol'); return; }
        A.confirm('Kontrol listesini sil', '<p>Bu dosyanın işaretleri silinecek.</p>', 'Sil', true).then(function (ok) { if (ok) S.sil('kontroller', k.id).then(function () { A.go('kontrol'); }); });
      }
    });
  };

  /* ================= Asistan ana ekranı ================= */
  AS.ana = function () {
    var A = App(), main = $('#main');
    var gz = AS.gozaltilar(), takip = A.takipOzet(), yarim = S.data.notlar.filter(function (n) { return n.cevap && n.uretilen == null && !U.trim(n.metin); });
    var bugun = U.toDateStr(new Date()), ifBos = S.data.ifadeler.filter(function (f) { return f.tarih === bugun && !U.trim(f.beyan.metin); });
    var isler = [];
    gz.forEach(function (g) { isler.push('<button class="as-is' + (g.kalan != null && g.kalan < 2 * SAAT ? ' acil' : '') + '" data-nav="gozalti"><b>Gözaltı:</b> ' + esc(U.formatName(g.c.kisi.ad) || '(isimsiz)') + ' ' + kalanHtml(g) + '</button>'); });
    if (takip.gecen) isler.push('<button class="as-is acil" data-nav="takip"><b>Taahhüt:</b> ' + takip.gecen + ' kişinin müracaat süresi geçti</button>');
    if (takip.bugun) isler.push('<button class="as-is" data-nav="takip"><b>Taahhüt:</b> ' + takip.bugun + ' kişinin son müracaat günü bugün</button>');
    yarim.forEach(function (n) { isler.push('<button class="as-is" data-nott="' + n.id + '"><b>Bilgi notu yarım:</b> ' + esc(n.konu || 'konusuz') + '</button>'); });
    ifBos.forEach(function (f) { isler.push('<button class="as-is" data-ift="' + f.id + '"><b>İfade:</b> ' + esc(T.Ifade.kisiAd(f) || '(isimsiz)') + ' · beyan yazılmadı</button>'); });
    var T_ = [
      ['tahkikat', 'Olay oldu, savcıyı aradım', 'Suç türü, talimatlar, kişiler, ifadeler, tüm evrak'],
      ['sucustu', 'Olayda şüpheli yakaladım', 'Suçüstü · gözaltı ya da serbest, haklar, doktor, üst yazı'],
      ['yakalama', 'Aranan şahıs yakalandı', 'Taahhütle serbest ya da gözaltı ve sevk evrakı'],
      ['ifade', 'İfade alacağım', 'Şüpheli, müşteki, mağdur, bilgi sahibi'],
      ['olay', 'Olay oldu, bilgi notu yazacağım', '5N1K sorularıyla hazırlanır'],
      ['gozalti', 'Gözaltı takibi', gz.length ? gz.length + ' gözaltı takipte' : 'Süre, uzatma, yapılacaklar'],
      ['kontrol', 'Bu suçta ne yapılır?', 'Kontrol listesi ve sorulacaklar'],
      ['kayitlar', 'Kayıtlar ve evrak', 'Yazdır, Word, taahhüt takibi']
    ];
    main.innerHTML = '<div class="view as"><h1>Asistan</h1><p class="lead">Ne yapmak istiyorsun? Seçtiğin işe göre adım adım yönlendiririm; evrak, ifade ve bilgi notu kayıttaki bilgilerden hazırlanır.</p>' +
      (isler.length ? '<div class="card as-simdi"><h3>Şu an dikkat</h3><div class="body">' + isler.join('') + '</div></div>' : '') +
      '<div class="as-tiles">' + T_.map(function (x, i) { return '<button type="button" class="as-tile' + (i ? '' : ' one') + '" data-as="' + x[0] + '"><b>' + esc(x[1]) + '</b><span>' + esc(x[2]) + '</span></button>'; }).join('') + '</div>' +
      '<label class="chk" style="margin-top:16px"><input type="checkbox" id="as-acilis"' + (st().varsayilan.acilis === 'asistan' ? ' checked' : '') + '> Uygulama bu ekranla açılsın</label></div>';
    var v = main.querySelector('.view');
    $('#as-acilis').addEventListener('change', function (e) { st().varsayilan.acilis = e.target.checked ? 'asistan' : 'ana'; S.save(); });
    v.addEventListener('click', function (e) {
      var b = e.target.closest('[data-as],[data-nav],[data-nott],[data-ift]'); if (!b) return;
      if (b.dataset.nav) { A.go(b.dataset.nav); return; }
      if (b.dataset.nott) { A.go('bilgi-sihirbaz', b.dataset.nott); return; }
      if (b.dataset.ift) { T.Ifade.ac(b.dataset.ift); return; }
      var a = b.dataset.as;
      if (a === 'sucustu') sucustuSor();
      else if (a === 'yakalama') yakalamaSor();
      else if (a === 'ifade') T.Ifade.yeniSor();
      else if (a === 'olay') A.go('bilgi-sihirbaz');
      else if (a === 'tahkikat') A.go('tahkikat-yeni', {});   /* olay oldu → 4 adımlı yeni tahkikat */
      else A.go(a);
    });
  };
  /* Olay yerinde suçüstü yakalama: savcının talimatına göre evrak seti seçilir */
  /* sec(sonuc): seçilince ne yapılacağı; verilmezse yeni suçüstü evrakı açılır */
  function sucustuSor(sec) {
    var A = App();
    A.modal('<h2>Olayda şüpheli yakaladım</h2><div class="mbody"><p style="margin-top:0"><b>Nöbetçi Cumhuriyet savcısının talimatı ne?</b></p>' +
      '<div class="as-sec"><button type="button" class="as-tile" data-y="B"><b>Gözaltına alınıp savcılığa sevk edilecek</b><span>Yakalama, haklar, üst arama, yakınına haber, doktor, sevk, üst yazı</span></button>' +
      '<button type="button" class="as-tile" data-y="A"><b>Gözaltına alınıp işlemler bitince serbest bırakılacak</b><span>Sevk/serbest bırakma tutanağında “karakoldan serbest”</span></button>' +
      '<button type="button" class="as-tile" data-y="yok"><b>Gözaltına alınmadan ifadesi alınıp serbest bırakılacak</b><span>Yakalama, haklar, üst arama, doktor, üst yazı · evrak ikmalen</span></button>' +
      '<button type="button" class="as-tile" data-y="bilmiyorum"><b>Henüz savcıyla görüşmedim</b><span>Ne yapacağımı hatırlat</span></button></div>' +
      '<div id="as-not" hidden class="banner" style="margin-top:12px"><ol style="margin:0;padding-left:18px">' +
      '<li>Yaralı varsa 112’ye haber ver. Olay yerini koru, gerekiyorsa olay yeri inceleme ekibini çağır.</li>' +
      '<li>Şüphelinin kaçmasını ve kendine ya da başkasına zarar vermesini önle; ardından yakalama nedenini ve kanuni haklarını hemen bildir (CMK 90/4).</li>' +
      '<li>Üst aramasını yap; suç aletine ve delillere el koy, tutanağa bağla.</li>' +
      '<li>Nöbetçi Cumhuriyet savcısına hemen bilgi ver, talimatını al (CMK 90/5).</li>' +
      '<li>Şüpheli 18 yaşından küçükse 5395 sayılı Çocuk Koruma Kanunu hükümlerine göre işlem yap.</li>' +
      '<li>Aile içi şiddet ya da kadına şiddet varsa 6284 sayılı Kanun kapsamındaki tedbirleri değerlendir.</li>' +
      '<li>Mağdur, müşteki ve tanıkların kimliğini tespit et; ifadelerini al ya da alınmak üzere çağır.</li>' +
      '<li>Talimata göre yukarıdan seç. Evrak açılınca KPS metnini yapıştırırsan kimlik kendiliğinden dolar.</li></ol></div>' +
      '</div><div class="mfoot"><button class="btn" data-y="kapat">Kapat</button></div>', function (el) {
      el.addEventListener('click', function (e) {
        var b = e.target.closest('[data-y]'); if (!b) return;
        var y = b.dataset.y;
        if (y === 'kapat') A.closeModal();
        else if (y === 'bilmiyorum') $('#as-not', el).hidden = false;
        else { A.closeModal(); if (sec) sec(y); else A.go('yeni-sucustu', { sonuc: y }); }
      });
    }, true);
  }
  AS.sucustuSor = sucustuSor;
  function yakalamaSor() {
    var A = App();
    A.modal('<h2>Aranan şahıs yakalandı</h2><div class="mbody"><p style="margin-top:0"><b>Nöbetçi Cumhuriyet savcısının talimatı ne?</b></p>' +
      '<div class="as-sec"><button type="button" class="as-tile" data-y="yeni-taahhut"><b>Taahhütle serbest bırakılacak</b><span>CMK 94/3 · taahhüt belgesi, tebliğ, üst yazı</span></button>' +
      '<button type="button" class="as-tile" data-y="yeni-mevcutlu"><b>Gözaltına alınıp sevk edilecek</b><span>Mevcutlu · yakalama, haklar, haber, doktor, sevk</span></button>' +
      '<button type="button" class="as-tile" data-y="bilmiyorum"><b>Henüz savcıyla görüşmedim</b><span>Ne yapacağımı hatırlat</span></button></div>' +
      '<div id="as-not" hidden class="banner" style="margin-top:12px"><ol style="margin:0;padding-left:18px">' +
      '<li>UYAP’tan yakalama emrini, mahkemesini, dosya numarasını ve suçunu kontrol et.</li>' +
      '<li>Şahsa yakalama nedenini ve haklarını bildir.</li>' +
      '<li>Nöbetçi Cumhuriyet savcısını ara, talimatını al.</li>' +
      '<li>Taahhütle serbest bırakma (CMK 94/3) için uygulamanın denetlediği şartlar: yakalama emri ifade alınması amacıyla düzenlenmiş olmalı, yakalama mesai saatleri dışında olmalı ve aynı yakalama emri için daha önce taahhüt alınmamış olmalı.</li>' +
      '<li>Talimata göre yukarıdan seç; UYAP ve KPS metnini yapıştırınca evrak kendiliğinden dolar.</li></ol></div>' +
      '</div><div class="mfoot"><button class="btn" data-y="kapat">Kapat</button></div>', function (el) {
      el.addEventListener('click', function (e) {
        var b = e.target.closest('[data-y]'); if (!b) return;
        var y = b.dataset.y;
        if (y === 'kapat') A.closeModal();
        else if (y === 'bilmiyorum') $('#as-not', el).hidden = false;
        else { A.closeModal(); A.go(y); }
      });
    }, true);
  }

  /* ================= İsteğe bağlı yapay zekâ (kopyala–yapıştır) =================
     Uygulama hiçbir yere bağlanmaz. Ad, T.C., telefon ve plakalar etiketle gizlenir;
     kullanıcı isteği Claude'a kendisi yapıştırır, cevabı geri yapıştırır, etiketler yerine konur. */
  var YZ = T.YZ = {};
  YZ.acik = function () { return !!(st().yz && st().yz.acik); };
  var ORTAK = '- Tarih, saat ve sayılara, köşeli parantez içindeki [AD1], [TC1], [TEL1], [PLAKA1] gibi etiketlere dokunma; onları aynen koru.\n- Satır sonlarını koru.\nYalnızca düzeltilmiş metni yaz. Açıklama, başlık ya da tırnak ekleme.\n\nMETİN:\n';
  YZ.ISTEM = {
    yazim: 'Aşağıdaki metin bir kolluk ifade tutanağının beyan bölümüdür. Görevin yalnızca yazım denetimi:\n- Yazım (imla) hatalarını, Türkçe karakter hatalarını (ı/i, ş/s, ğ/g, ç/c, ö/o, ü/u), büyük/küçük harf ve noktalama hatalarını düzelt.\n- Ayrı ya da bitişik yazılması gereken "de/da", "ki", "mi" eklerini ve bağlaçlarını düzelt.\n- Kelime değiştirme, eş anlamlısını yazma; cümle ekleme, çıkarma, birleştirme ya da sırasını değiştirme; anlatımı güzelleştirme. Kişinin kullandığı sözcükler, ağız, argo ve küfürler olduğu gibi kalsın. Tırnak içindeki aktarılan sözlerde de yalnızca yazımı düzelt.\n' + ORTAK,
    resmi: 'Aşağıdaki metin bir kolluk bilgi notunda olayın nasıl meydana geldiğini anlatan bölümdür. Görevin:\n- Yazım, Türkçe karakter ve noktalama hatalarını düzelt.\n- Anlatımı resmî bilgi notu diline uygun hale getir: geçmiş zaman, "-mıştır/-miştir" kipi, kısa ve açık cümleler. Metin, "…tarihinde, … Mahallesinde," gibi bir girişin devamıdır; küçük harfle başlayabilir.\n- Bilgi ekleme, çıkarma ya da yorum yapma; olayların sırasını ve anlamını koru.\n' + ORTAK
  };
  function gizle(text, adlar) {
    var map = [], key = {}, n = { AD: 0, TC: 0, TEL: 0, PLAKA: 0 };
    function tok(tp, v) { var k = tp + '|' + v; if (!key[k]) { key[k] = '[' + tp + (++n[tp]) + ']'; map.push([key[k], v]); } return key[k]; }
    var s = String(text || '');
    s = s.replace(/(?<!\d)[1-9]\d{10}(?!\d)/g, function (m) { return tok('TC', m); });
    s = s.replace(/(?<![\d+])(?:\+?90[\s-]?)?(?:\(?0?\s?5\d{2}\)?)[\s-]?\d{3}[\s-]?\d{2}[\s-]?\d{2}(?!\d)/g, function (m) { return tok('TEL', m); });
    s = s.replace(/(?<![\p{L}\d\[])(?:0[1-9]|[1-7]\d|8[01])\s?\p{Lu}{1,3}\s?\d{2,5}(?![\p{L}\d])/gu, function (m) { return tok('PLAKA', m); });
    /* Bilinen adlar büyük/küçük harf farkı gözetmeden (İ/i, I/ı dahil) gizlenir; önce tam ad, sonra ad ve soyad ayrı ayrı. */
    function harfSinifi(c) {
      if (/[iİıI]/.test(c)) return '[iİıI]';
      var a = U.low(c), b = U.up(c);
      return a === b ? c.replace(/[.*+?^${}()|[\]\\\/-]/g, '\\$&') : '[' + a + b + ']';
    }
    function adRe(a) { return new RegExp('(?<![\\p{L}\\[])' + Array.from(a).map(function (c) { return /\s/.test(c) ? '\\s+' : harfSinifi(c); }).join('').replace(/(\\s\+)+/g, '\\s+') + '(?![\\p{L}\\]])', 'gu'); }
    var tam = [], parca = [];
    (adlar || []).forEach(function (a) {
      a = U.trim(a); if (a.length < 3) return;
      tam.push(a);
      a.split(' ').forEach(function (w) { if (w.replace(/\./g, '').length >= 3) parca.push(w); });
    });
    tam.sort(function (x, y) { return y.length - x.length; }).forEach(function (a) { s = s.replace(adRe(a), function (m) { return tok('AD', m); }); });
    parca.sort(function (x, y) { return y.length - x.length; }).forEach(function (a) {
      s = s.replace(adRe(a), function (m) { return /^\p{Lu}/u.test(m) ? tok('AD', m) : m; });
    });
    /* Bilinmeyen adlar: büyük harfle başlayan iki-dört kelime yan yana ("Ayşe Kaya", "Ali Can YILMAZ", "AYŞE KAYA"). */
    var ETIKET = /^(SORULDU|CEVABEN|SORULDUKTA|DEDİ)$/;
    s = s.replace(/(?<![\p{L}\[])\p{Lu}[\p{L}]+(?:\s+\p{Lu}[\p{L}]+){1,3}(?![\p{L}\]])/gu, function (m) {
      var w = m.split(/\s+/);
      if (w.some(function (x) { return ETIKET.test(x); })) return m;
      return tok('AD', m);
    });
    /* Cümle ortasında büyük harfle başlayan tek kelime (kardeşim Ali, Mehmet’e): büyük ihtimalle ad ya da yer. */
    s = s.replace(/(?<=\p{Ll}[,;]?\s+)\p{Lu}\p{Ll}{2,}(?![\p{L}\]])/gu, function (m) { return tok('AD', m); });
    return { s: s, map: map };
  }
  YZ.gizle = gizle;
  function geriKoy(s, map) { return map.reduce(function (a, x) { return a.split(x[0]).join(x[1]); }, s); }
  function temizle(s) { return String(s || '').replace(/^\s*```[a-z]*\s*/i, '').replace(/\s*```\s*$/, '').replace(/^\s*METİN:\s*/i, '').trim(); }
  /* Kelime düzeyinde fark: eklenen <ins>, çıkan <del> */
  function farkHtml(a, b) {
    var tk = function (x) { return x.match(/^\s+|\S+\s*/g) || []; };
    var A = tk(a), B = tk(b), n = A.length, m = B.length, W = m + 1;
    if ((n + 1) * W > 4e6) return null;
    var L = new Uint16Array((n + 1) * W);
    for (var i = n - 1; i >= 0; i--) for (var j = m - 1; j >= 0; j--) L[i * W + j] = A[i] === B[j] ? L[(i + 1) * W + j + 1] + 1 : Math.max(L[(i + 1) * W + j], L[i * W + j + 1]);
    var out = '', say = 0; i = 0; j = 0;
    while (i < n || j < m) {
      if (i < n && j < m && A[i] === B[j]) { out += esc(A[i]); i++; j++; }
      else if (i < n && (j >= m || L[(i + 1) * W + j] >= L[i * W + j + 1])) { out += '<del>' + esc(A[i]) + '</del>'; i++; say++; }
      else { out += '<ins>' + esc(B[j]) + '</ins>'; j++; say++; }
    }
    return { html: out, say: say };
  }
  /* o: { baslik, tur: 'yazim'|'resmi', metin, adlar, uygula(yeniMetin) } */
  YZ.duzelt = function (o) {
    var A = App();
    if (!U.trim(o.metin)) { A.toast('Önce metni yazın.', 'err'); return; }
    var g = gizle(o.metin, o.adlar), istem = YZ.ISTEM[o.tur || 'yazim'] + g.s, sonuc = null;
    A.modal('<h2>' + esc(o.baslik || 'Yapay zekâ ile düzelt') + '</h2><div class="mbody">' +
      '<p class="hint" style="margin-top:0">Uygulama internete bağlanmaz; metni Claude’a siz götürürsünüz. ' + (g.map.length ? 'Metindeki ' + g.map.length + ' kişisel bilgi (ad, T.C., telefon, plaka) etiketle gizlendi, cevap gelince geri konur.' : 'Metinde gizlenecek ad, T.C., telefon veya plaka bulunmadı.') + ' Göndermeden önce “Gönderilecek metni gör” ile bakın; gizlenmemiş bir ad kalırsa göndermeyin. Kurumunuzun kurallarına uygun olduğundan emin olun.</p>' +
      '<div class="yz-adim"><span>1</span>İsteği kopyalayın ve Claude’a yapıştırın.</div>' +
      '<div class="row" style="gap:8px;flex-wrap:wrap"><button type="button" class="btn primary" data-y="kopya">İsteği kopyala</button><a class="btn" href="https://claude.ai/new" target="_blank" rel="noopener noreferrer">Claude’u aç</a></div>' +
      '<details class="yz-d"><summary>Gönderilecek metni gör</summary><pre class="yz-pre">' + esc(g.s) + '</pre></details>' +
      '<div class="yz-adim"><span>2</span>Claude’un cevabını buraya yapıştırın.</div>' +
      '<textarea class="inp" id="yz-cevap" rows="7" placeholder="Cevabı buraya yapıştırın"></textarea><div id="yz-sonuc"></div>' +
      '</div><div class="mfoot"><button class="btn" data-y="kapat">Vazgeç</button><button class="btn primary" data-y="uygula" disabled>Düzeltmeleri uygula</button></div>', function (el) {
      var ta = $('#yz-cevap', el);
      function hesapla() {
        var c = temizle(ta.value), out = $('#yz-sonuc', el), btn = $('[data-y=uygula]', el);
        if (!c) { out.innerHTML = ''; btn.disabled = true; sonuc = null; return; }
        sonuc = geriKoy(c, g.map);
        var kayip = g.map.filter(function (x) { return c.indexOf(x[0]) < 0; }).map(function (x) { return x[1]; });
        var f = farkHtml(o.metin, sonuc);
        out.innerHTML = (kayip.length ? '<div class="banner warn" style="margin:10px 0 0">Dikkat: cevapta bazı gizli bilgilerin etiketi yok (' + esc(kayip.join(', ')) + '). Uygulamadan önce kontrol edin.</div>' : '') +
          '<div class="yz-adim"><span>3</span>' + (f ? (f.say ? f.say + ' değişiklik: çıkanlar üstü çizili, eklenenler yeşil.' : 'Değişiklik yok.') : 'Metin uzun; farklar gösterilemiyor.') + '</div>' +
          (f && f.say ? '<div class="yz-fark">' + f.html + '</div>' : '');
        btn.disabled = !(f && f.say) && !!f;
      }
      ta.addEventListener('input', hesapla);
      el.addEventListener('click', function (e) {
        var b = e.target.closest('[data-y]'); if (!b) return;
        if (b.dataset.y === 'kopya') A.copyText(istem, 'İstek kopyalandı. Claude’a yapıştırın.');
        else if (b.dataset.y === 'kapat') A.closeModal();
        else if (b.dataset.y === 'uygula' && sonuc != null) { var eski = o.metin; o.uygula(sonuc); A.closeModal(); A.toast('Düzeltmeler uygulandı.', 'ok'); YZ.sonEski = eski; }
      });
    }, true);
  };
})(window);
