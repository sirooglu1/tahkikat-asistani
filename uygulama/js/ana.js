/* Ana Sayfa ve Görevler: nöbette “ne bekliyor?” sorusuna tek bakışta cevap.
   Sayaçlar yalnız kayıtlı bilgilerden hesaplanır; hiçbir iş kendiliğinden “yapıldı” sayılmaz. */
(function (root) {
  'use strict';
  var T = root.T = root.T || {};
  var U = T.U, S = T.Store;
  var A = T.Ana = {};
  function App() { return T.App; }
  function esc(s) { return U.esc(s); }
  function st() { return S.data.settings; }
  var SAAT = 3600000;

  function persAd(id) { var p = id && S.person(id); return p ? U.formatName(p.ad) : ''; }
  function sure(ms) {
    var m = Math.round(Math.abs(ms) / 60000), g = Math.floor(m / 1440), sa = Math.floor((m % 1440) / 60), dk = m % 60;
    return g ? g + ' gün ' + (sa ? sa + ' sa' : '') : (sa ? sa + ' sa ' : '') + dk + ' dk';
  }
  function zamanYaz(z) {
    var d = U.parse(z); if (!d) return '';
    var bugun = U.toDateStr(new Date()), yarin = U.toDateStr(new Date(Date.now() + 864e5));
    var g = U.toDateStr(d) === bugun ? 'bugün' : U.toDateStr(d) === yarin ? 'yarın' : U.d(d);
    return g + ' ' + U.t(d);
  }
  A.zamanYaz = zamanYaz;
  var DUR = { 'yapılacak': ['Yapılacak', 'auto'], 'yarım': ['Yarım', 'edit'], devam: ['Devam ediyor', 'auto'], cevap: ['Cevap bekleniyor', 'bekle'], tamam: ['Tamamlandı', 'ok'], iptal: ['İptal', 'bekle'] };
  A.DUR = DUR;

  /* Yasal süreler: gözaltı (CMK 91) ve taahhüt müracaatı; asistan ve taahhüt takibi ekranlarının hesabı kullanılır */
  function sureler() {
    var L = [], simdi = Date.now();
    (T.Asistan ? T.Asistan.gozaltilar() : []).forEach(function (g) {
      var ad = U.formatName(g.c.kisi.ad) || '(isimsiz)';
      if (g.kalan == null) L.push({ grup: 'acik', ad: 'Gözaltı · ' + ad, not: 'Başlangıç saati girilmedi', nav: 'gozalti' });
      else if (g.kalan <= 0) L.push({ grup: 'gecti', ad: 'Gözaltı · ' + ad, not: 'Süre doldu, ' + sure(g.kalan) + ' geçti', nav: 'gozalti' });
      else L.push({ grup: g.kalan < 2 * SAAT ? 'gecti' : 'bugun', ad: 'Gözaltı · ' + ad, not: sure(g.kalan) + ' kaldı (' + zamanYaz(new Date(g.bit)) + ')', nav: 'gozalti' });
    });
    var tk = App().takipOzet();
    if (tk.gecen) L.push({ grup: 'gecti', ad: 'Taahhüt', not: tk.gecen + ' kişinin müracaat süresi geçti', nav: 'takip' });
    if (tk.bugun) L.push({ grup: 'bugun', ad: 'Taahhüt', not: tk.bugun + ' kişinin son müracaat günü bugün', nav: 'takip' });
    var bugun = U.toDateStr(new Date());
    S.data.ifadeler.filter(function (f) { return f.tarih === bugun && !U.trim(f.beyan.metin); }).forEach(function (f) {
      L.push({ grup: 'bugun', ad: 'İfade · ' + (T.Ifade.kisiAd(f) || '(isimsiz)'), not: 'Beyan yazılmadı', ifade: f.id });
    });
    return L;
  }
  A.ozet = function () {
    var G = T.Dosya.gorevler(), Y = sureler(), say = function (gr) { return G.filter(function (x) { return x.grup === gr; }).length + Y.filter(function (x) { return x.grup === gr; }).length; };
    return { G: G, Y: Y, acil: say('gecti'), bugun: say('bugun'), cevap: say('cevap'), acik: say('acik') };
  };

  function talimataGit(dId, tId) { T.Dosya.donus = { d: dId, t: tId }; App().go('dosya', dId); }
  function dKisa(d) { return [U.trim(d.no), T.Docs.sucBirlestir(d.olay.suc).ad].filter(Boolean).join(' · ') || T.Dosya.baslik(d); }
  function satir(x) {
    var du = DUR[x.durum] || DUR['yapılacak'], alt = [];
    if (x.kisi) alt.push(esc(x.kisi));
    alt.push(esc(dKisa(x.d)));
    if (x.gorevli) alt.push('Görevli: ' + esc(persAd(x.gorevli) || 'personel'));
    if (x.hatirlat) alt.push((x.grup === 'gecti' ? 'Süre: ' : 'Hatırlatma: ') + esc(zamanYaz(x.hatirlat)));
    return '<button type="button" class="an-is g-' + x.grup + '" data-dsid="' + x.d.id + '" data-tid="' + x.t.id + '"><span class="an-is-ust"><b>' + esc(x.ad) + '</b>' +
      (x.durum === 'yapılacak' ? '' : '<span class="ds-dur ' + du[1] + '">' + du[0] + '</span>') + '</span><span class="an-is-alt">' + alt.join(' · ') + '</span></button>';
  }
  function sureSatir(y) {
    return '<button type="button" class="an-is g-' + y.grup + '"' + (y.nav ? ' data-nav="' + y.nav + '"' : '') + (y.ifade ? ' data-ift="' + y.ifade + '"' : '') +
      '><span class="an-is-ust"><b>' + esc(y.ad) + '</b></span><span class="an-is-alt">' + esc(y.not) + '</span></button>';
  }
  function tikla(e) {
    var b = e.target.closest('[data-dsid],[data-nav],[data-ift],[data-dsac]'); if (!b) return false;
    if (b.dataset.dsid) talimataGit(b.dataset.dsid, b.dataset.tid);
    else if (b.dataset.dsac) T.Tahkikat.ac(b.dataset.dsac);
    else if (b.dataset.ift) T.Ifade.ac(b.dataset.ift);
    else App().go(b.dataset.nav);
    return true;
  }

  /* ---------- Ana Sayfa ---------- */
  A.sayfa = function () {
    var main = document.querySelector('#main'), o = A.ozet(), simdi = new Date();
    var SIRA = { gecti: 0, bugun: 1, cevap: 2, acik: 3 }, ETK = { gecti: ['Acil', 'bad'], bugun: ['Bugün', 'warn'], cevap: ['Cevap bekleniyor', 'bekle'], acik: ['', ''] };
    var taslak = (S.data.dosyalar || []).filter(function (d) { return d.taslak || d.sihirbaz; }).map(function (d) {
      return { s: 1, h: '<button type="button" class="an-is g-bugun" data-dsac="' + d.id + '"><span class="an-is-ust"><b>' + esc(T.Dosya.baslik(d)) + '</b><span class="tag warn">Taslak</span></span><span class="an-is-alt">' + (d.taslak ? 'Savcıya arz bekliyor' : 'Yeni tahkikat yarım kaldı') + '</span></button>' };
    });
    var isler = taslak
      .concat(o.Y.map(function (y) { return { s: SIRA[y.grup], h: sureSatir(y) }; }))
      .concat(o.G.map(function (x) { return { s: SIRA[x.grup], h: satir(x) }; }))
      .sort(function (a, b) { return a.s - b.s; });
    var son = (S.data.dosyalar || []).filter(function (d) { return !d.taslak && !d.sihirbaz && T.Tahkikat.durum(d) !== 'tamam'; })
      .sort(function (a, b) { return (b.guncelleme || b.olusturma || '').localeCompare(a.guncelleme || a.olusturma || ''); }).slice(0, 3);
    var yd = st().sonYedek, ydGun = yd ? Math.floor((Date.now() - U.parse(yd).getTime()) / 864e5) : null;
    var kayitVar = S.data.cases.length || S.data.dosyalar.length || S.data.ifadeler.length, yedekUyar = kayitVar && (ydGun == null || ydGun >= 7);
    var ozetY = [o.acil ? o.acil + ' acil' : '', o.bugun ? o.bugun + ' bugün' : '', o.cevap ? o.cevap + ' cevap bekleniyor' : ''].filter(Boolean).join(' · ');
    main.innerHTML = '<div class="view an an2">' +
      '<h1>Ana Sayfa</h1><p class="lead">' + esc(U.dDay ? U.dDay(simdi) : U.d(simdi)) + (st().birim.karakolKisa || st().birim.karakolUzun ? ' · ' + esc(st().birim.karakolKisa || st().birim.karakolUzun) : '') + '</p>' +
      '<button type="button" class="an-yeni" data-h="yeni"><span>＋</span><b>Yeni Tahkikat</b><small>Olay, şahıslar, savcı görüşmesi, talimatlar</small></button>' +
      '<div class="an-ikincil"><button type="button" class="btn" data-h="sucustu">Suçüstü yakalama</button><button type="button" class="btn" data-h="ifade">İfade al</button><button type="button" class="btn" data-h="bilgi">Bilgi notu</button></div>' +
      '<div class="an-iki"><section class="an-bol2"><div class="an-bh"><h2>Bekleyen işler' + (isler.length ? ' <span class="ds-say' + (o.acil ? '' : ' gri') + '">' + isler.length + '</span>' : '') + '</h2>' + (isler.length ? '<button type="button" class="linkbtn" data-nav="gorevler">Tümü ›</button>' : '') + '</div>' +
        (ozetY ? '<p class="an-oz">' + esc(ozetY) + '</p>' : '') +
        (isler.length ? '<div class="an-liste">' + isler.slice(0, 5).map(function (x) { return x.h; }).join('') + '</div>' + (isler.length > 5 ? '<button type="button" class="an-daha" data-nav="gorevler">' + (isler.length - 5) + ' iş daha ›</button>' : '')
          : '<p class="an-bos">Bekleyen iş yok.</p>') + '</section>' +
      (son.length ? '<section class="an-bol2"><div class="an-bh"><h2>Son dosyalar</h2><button type="button" class="linkbtn" data-nav="tahkikat">Tahkikatlarım ›</button></div><div class="an-liste">' + son.map(function (d) {
        var p = T.Dosya.ilerleme(d);
        return '<button type="button" class="an-dosya" data-dsac="' + d.id + '"><span class="an-is-ust"><b>' + esc(T.Dosya.baslik(d)) + '</b></span>' +
          '<span class="ds-bar"><i style="width:' + p.yuzde + '%"></i></span><span class="an-is-alt">' + p.tamam + '/' + p.toplam + ' talimat tamamlandı' + (!T.Dosya.savciTamam(d) ? ' · <span class="ds-kirmizi">savcı bilgisi eksik</span>' : '') + '</span></button>';
      }).join('') + '</div></section>' : '') + '</div>' +
      (yedekUyar ? '<div class="banner warn an-yedek2">' + (yd ? 'Son yedek ' + ydGun + ' gün önce alındı.' : 'Henüz yedek alınmadı.') + ' Telefon kaybolur ya da tarayıcı verisi silinirse kayıtlar geri gelmez. <button type="button" class="linkbtn" data-nav="guvenlik">Yedek al ›</button></div>' : '') +
      (st().varsayilan.acilis !== 'ana' ? '<label class="chk" style="margin-top:10px"><input type="checkbox" id="an-acilis"> Uygulama bu ekranla açılsın</label>' : '') +
      '</div>';
    var v = main.querySelector('.view'), ac = v.querySelector('#an-acilis');
    if (ac) ac.addEventListener('change', function (e) { st().varsayilan.acilis = e.target.checked ? 'ana' : 'kayitlar'; S.save(); });
    v.addEventListener('click', function (e) {
      var b = e.target.closest('[data-h]');
      if (b) {
        var h = b.dataset.h;
        if (h === 'yeni') App().go('tahkikat-yeni', {});
        else if (h === 'ifade') T.Ifade.yeniSor();
        else if (h === 'bilgi') App().go('bilgi-sihirbaz');
        else if (h === 'sucustu') T.Asistan.sucustuSor();
        return;
      }
      b = e.target.closest('[data-dsac]'); if (b) { T.Tahkikat.ac(b.dataset.dsac); return; }
      tikla(e);
    });
  };

  /* ---------- Görevler: bütün dosyalardaki talimatlar ve yasal süreler ---------- */
  var BASLIK = { gecti: 'Süresi geçen / acil', bugun: 'Bugün', cevap: 'Cevap bekleniyor', acik: 'Açık görevler', tamam: 'Tamamlananlar', iptal: 'İptal edilenler' };
  var gfiltre = { grup: '', pers: '' };
  A.gorevler = function (arg) {
    if (arg && arg.grup != null) gfiltre.grup = arg.grup;
    var main = document.querySelector('#main'), hepsi = gfiltre.grup === 'tamam';
    var G = T.Dosya.gorevler(hepsi), Y = sureler();
    if (gfiltre.pers) G = G.filter(function (x) { return gfiltre.pers === '-' ? !x.gorevli : x.gorevli === gfiltre.pers; });
    var o = A.ozet(), CIP = [['', 'Tümü', o.acil + o.bugun + o.cevap + o.acik], ['gecti', 'Acil', o.acil], ['bugun', 'Bugün', o.bugun], ['cevap', 'Cevap bekleniyor', o.cevap], ['acik', 'Açık', o.acik], ['tamam', 'Tamamlananlar', null]];
    var pers = st().personel || [];
    var gruplar = (gfiltre.grup ? [gfiltre.grup] : ['gecti', 'bugun', 'cevap', 'acik']).concat(gfiltre.grup === 'tamam' ? ['iptal'] : []);
    var govde = gruplar.map(function (gr) {
      var y = gfiltre.pers ? [] : Y.filter(function (x) { return x.grup === gr; }), g = G.filter(function (x) { return x.grup === gr; });
      if (!y.length && !g.length) return '';
      return '<section class="an-grup g-' + gr + '"><h3>' + BASLIK[gr] + ' <span class="hint">' + (y.length + g.length) + '</span></h3><div class="an-liste">' + y.map(sureSatir).join('') + g.map(satir).join('') + '</div></section>';
    }).join('');
    main.innerHTML = '<div class="view an"><h1>Görevler</h1><p class="lead">Bütün dosyalardaki işler ve süreler. Dokununca ilgili iş açılır.</p>' +
      '<div class="an-filtre"><div class="an-cipler">' + CIP.map(function (c) { return '<button type="button" class="sb-cip' + (gfiltre.grup === c[0] ? ' secili' : '') + '" data-f="' + c[0] + '">' + c[1] + (c[2] != null ? ' <b>' + c[2] + '</b>' : '') + '</button>'; }).join('') + '</div>' +
      (pers.length ? '<label class="an-pers">Personel <select id="an-pers"><option value="">Hepsi</option><option value="-"' + (gfiltre.pers === '-' ? ' selected' : '') + '>Atanmamış</option>' +
        pers.map(function (p) { return '<option value="' + p.id + '"' + (gfiltre.pers === p.id ? ' selected' : '') + '>' + esc(U.formatName(p.ad)) + '</option>'; }).join('') + '</select></label>' : '') + '</div>' +
      (govde || '<div class="empty bn-empty">' + (gfiltre.grup === 'tamam' ? 'Tamamlanan görev yok.' : 'Bu filtrede bekleyen iş yok.') + '</div>') + '</div>';
    var v = main.querySelector('.view');
    v.addEventListener('click', function (e) {
      var b = e.target.closest('[data-f]'); if (b) { gfiltre.grup = b.dataset.f; A.gorevler(); return; }
      tikla(e);
    });
    var ps = v.querySelector('#an-pers'); if (ps) ps.addEventListener('change', function () { gfiltre.pers = ps.value; A.gorevler(); });
  };

  /* ---------- Nöbet devir teslim: seçilen zaman aralığının özeti, yalnız kayıtlı bilgilerden ---------- */
  var devirDurum = null;   /* bellekte tutulur: devralana notlar kişisel bilgi içerebilir, ayarlara yazılmaz */
  function aralikta(z, b, s) { var d = U.parse(z); return !!d && d.getTime() >= b && d.getTime() <= s; }
  A.devirOzet = function (bas, bit) {
    var b = U.parse(bas).getTime(), s = U.parse(bit).getTime(), DS = T.Dosya, sec = [];
    var dos = S.data.dosyalar || [];
    var olay = dos.filter(function (d) { return aralikta(d.olay.ihbar || d.olay.zaman || d.olusturma, b, s) || aralikta(d.olusturma, b, s); })
      .map(function (d) { return DS.baslik(d) + (d.taslak ? ' (savcıya arz edilmedi)' : ''); });
    S.data.cases.filter(function (c) { return aralikta(c.olusturma, b, s); }).forEach(function (c) {
      var tur = c.neden === 'sucustu' ? 'Suçüstü yakalama' : c.tur === 'taahhut' ? 'Yakalama, taahhütle serbest' : 'Yakalama, mevcutlu / gözaltı';
      olay.push(tur + ' · ' + (U.formatName(c.kisi.ad) || '(isimsiz)') + (U.trim(c.emir.suc) ? ' · ' + c.emir.suc : ''));
    });
    S.data.notlar.filter(function (n) { return aralikta(n.olusturma, b, s); }).forEach(function (n) { olay.push('Bilgi notu · ' + (U.trim(n.konu) || 'konusuz')); });
    sec.push(['Nöbet süresince meydana gelen olaylar ve işlemler', olay]);
    sec.push(['Savcıya arz bekleyen olaylar', dos.filter(function (d) { return d.taslak; }).map(function (d) { return DS.baslik(d); })]);
    sec.push(['Devam eden tahkikatlar', dos.filter(function (d) { return !d.taslak; }).map(function (d) { var p = DS.ilerleme(d); return p.toplam && p.tamam < p.toplam ? DS.baslik(d) + ' — ' + p.tamam + '/' + p.toplam + ' iş tamam' : ''; }).filter(Boolean)]);
    var G = DS.gorevler(), gs = function (x) { return x.ad + ' (' + DS.baslik(x.d) + ')' + (x.gorevli && S.person(x.gorevli) ? ' · ' + U.formatName(S.person(x.gorevli).ad) : '') + (x.hatirlat ? ' · son ' + U.dt(x.hatirlat, ' ') : ''); };
    sec.push(['Tamamlanmamış görevler', G.filter(function (x) { return x.grup !== 'cevap'; }).map(gs)]);
    sec.push(['Beklenen cevaplar', G.filter(function (x) { return x.grup === 'cevap'; }).map(gs)]);
    var sure = sureler().filter(function (y) { return !y.ifade; }).map(function (y) { return y.ad + ': ' + y.not; });
    sec.push(['Takip edilmesi gereken süreler', sure]);
    return sec;
  };
  A.devirMetin = function (o) {
    var bir = st().birim, sec = A.devirOzet(o.bas, o.bit), L = [];
    L.push('NÖBET DEVİR TESLİM ÖZETİ'); if (U.trim(bir.karakolUzun)) L.push(bir.karakolUzun);
    L.push('Nöbet: ' + U.dt(o.bas, ' ') + ' – ' + U.dt(o.bit, ' '));
    if (U.trim(o.devreden)) L.push('Devreden: ' + o.devreden); if (U.trim(o.devralan)) L.push('Devralan: ' + o.devralan);
    sec.forEach(function (x, i) { L.push('', (i + 1) + '. ' + x[0].toLocaleUpperCase('tr'), x[1].length ? x[1].map(function (y) { return '- ' + y; }).join('\n') : '- Yok'); });
    L.push('', (sec.length + 1) + '. DEVRALANA NOTLAR', U.trim(o.not) || '- Yok');
    return L.join('\n');
  };
  A.devir = function () {
    var main = document.querySelector('#main'), simdi = U.now();
    if (!devirDurum) {
      var kom = st().komutan || {};
      devirDurum = { bas: U.toLocal ? U.toLocal(new Date(Date.now() - 24 * SAAT)) : '', bit: simdi, devreden: U.trim(kom.ad) ? U.formatName(kom.ad) + (kom.rutbe ? ' ' + kom.rutbe : '') : '', devralan: '', not: '' };
    }
    var o = devirDurum;
    main.innerHTML = '<div class="view an dv"><h1>Nöbet Devir Teslim</h1><p class="lead">Nöbet aralığını seçin; olaylar, devam eden işler, beklenen cevaplar ve süreler kayıtlardan kendiliğinden toplanır. Devralana notunuzu ekleyip kopyalayın veya yazdırın.</p>' +
      '<section class="card"><div class="body"><div class="grid">' +
        '<div class="f"><label>Nöbet başlangıcı</label><input type="datetime-local" data-dv="bas" value="' + esc(o.bas) + '"></div>' +
        '<div class="f"><label>Nöbet bitişi</label><input type="datetime-local" data-dv="bit" value="' + esc(o.bit) + '"></div>' +
        '<div class="f"><label>Devreden</label><input data-dv="devreden" value="' + esc(o.devreden) + '" placeholder="Adı SOYADI, rütbesi"></div>' +
        '<div class="f"><label>Devralan</label><input data-dv="devralan" value="' + esc(o.devralan) + '" placeholder="Adı SOYADI, rütbesi"></div>' +
        '<div class="f full"><label>Devralana notlar</label><textarea rows="3" data-dv="not" placeholder="Ör. Müştekinin doktor raporu sabah hastaneden alınacak">' + esc(o.not) + '</textarea></div>' +
      '</div></div></section>' +
      '<section class="card"><div class="body"><h3 class="ol-h">Özet</h3><pre class="ol-pre" id="dv-metin"></pre>' +
        '<div class="row" style="gap:8px"><button type="button" class="btn primary" data-dvk="kopya">Metni kopyala</button><button type="button" class="btn" data-dvk="yazdir">Yazdır</button></div>' +
        '<p class="hint">Not: Devralana notlar bu ekranda yalnız sayfa açıkken tutulur, kaydedilmez.</p></div></section></div>';
    var v = main.querySelector('.view');
    function ciz() { var p = v.querySelector('#dv-metin'); if (!U.parse(o.bas) || !U.parse(o.bit)) { p.textContent = 'Nöbet başlangıç ve bitişini girin.'; return; } p.textContent = A.devirMetin(o); }
    ciz();
    v.addEventListener('input', function (e) { var t = e.target; if (t.dataset.dv) { o[t.dataset.dv] = t.value; ciz(); } });
    v.addEventListener('click', function (e) {
      var b = e.target.closest('[data-dvk]'); if (!b) return;
      if (!U.parse(o.bas) || !U.parse(o.bit)) { App().toast('Nöbet başlangıç ve bitişini girin.', 'err'); return; }
      var m = A.devirMetin(o);
      if (b.dataset.dvk === 'kopya') App().copyText(m);
      else App().printHtml('<div class="page" style="padding:1.6cm;font-family:Arial;font-size:11pt;white-space:pre-wrap;line-height:1.45">' + esc(m) +
        '\n\n\n<table style="width:100%;text-align:center"><tr><td><b>DEVREDEN</b><br><br>' + esc(o.devreden || '') + '</td><td><b>DEVRALAN</b><br><br>' + esc(o.devralan || '') + '</td></tr></table></div>');
    });
  };
})(window);
