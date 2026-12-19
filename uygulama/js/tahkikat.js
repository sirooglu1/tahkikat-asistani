/* Tahkikat modülü: Tahkikatlarım ekranı ve 4 adımlı yeni tahkikat.
   ① Olay bilgileri ② Şahıslar ③ Savcı görüşmesi ④ Talimatlar ve evraklar.
   Her adım yazıldıkça kaydedilir; istenen adımda çıkılıp sonra devam edilir. Eksik bilgi taslağı engellemez.
   Dosya oluşunca çalışma ekranı (dosya.js) açılır. Ek savcı görüşmesi aynı ③–④ adımlarıyla girilir;
   önceki talimatlar korunur, yeni talimatlar yeni görüşmeye bağlanır. */
(function (root) {
  'use strict';
  var T = root.T = root.T || {};
  var U = T.U, S = T.Store;
  var TK = T.Tahkikat = {};
  function App() { return T.App; }
  function DS() { return T.Dosya; }
  function esc(s) { return U.esc(s); }
  function st() { return S.data.settings; }
  function $(s, el) { return (el || document).querySelector(s); }

  /* ---------- Ortak ---------- */
  TK.yeniNo = function () {
    var y = new Date().getFullYear(), max = 0;
    (S.data.dosyalar || []).forEach(function (d) { var m = /^(\d{4})\/(\d+)$/.exec(U.trim(d.no || '')); if (m && +m[1] === y) max = Math.max(max, +m[2]); });
    var n = String(max + 1); while (n.length < 3) n = '0' + n;
    return y + '/' + n;
  };
  /* Dosya durumu: bekleyen = savcıya arz bekleyen ya da yarım kalan yeni tahkikat, ya da açık işlerinin hepsi cevap bekleyen */
  TK.durum = function (d) {
    if (d.tamamlandi) return 'tamam';
    if (d.taslak || d.sihirbaz) return 'bekleyen';
    var D = DS(), L = (d.talimatlar || []).filter(function (t) { return !t.iptal; }), acik = L.filter(function (t) { return D.gorevDurum(d, t) !== 'tamam'; });
    return acik.length && acik.every(function (t) { return D.gorevDurum(d, t) === 'cevap'; }) ? 'bekleyen' : 'devam';
  };
  TK.baslik = function (d) { return (U.trim(d.no) ? U.trim(d.no) + ' · ' : '') + U.up(T.Docs.sucBirlestir(d.olay.suc).ad || 'Olay'); };
  function sucIdler(d) {
    if (!Array.isArray(d.olay.sucIdler)) {
      var D = DS(), adlar = String(d.olay.suc || '').split(/\s*,\s*/).map(U.low);
      d.olay.sucIdler = d.olay.sucId && d.olay.sucId !== '-' && D.sucBul(d.olay.sucId) ? [d.olay.sucId]
        : D.suclar().filter(function (s) { return adlar.indexOf(U.low(s.ad)) >= 0; }).map(function (s) { return s.id; });
    }
    return d.olay.sucIdler;
  }
  TK.sucIdler = sucIdler;
  function sucYaz(d) {
    var D = DS(), ids = sucIdler(d), S_ = ids.map(D.sucBul).filter(Boolean);
    d.olay.suc = S_.map(function (s) { return s.ad; }).join(', ');
    d.olay.sucId = ids[0] || '';
  }
  function kartBilgi(d) {
    var D = DS(), L = (d.talimatlar || []).filter(function (t) { return !t.iptal; });
    var tm = 0, cevap = 0; L.forEach(function (t) { var g = D.gorevDurum(d, t); if (g === 'tamam') tm++; else if (g === 'cevap') cevap++; });
    var ev = 0; try { ev = D.evrak(d).length + D.ifadeler(d).length; } catch (e) { ev = 0; }
    return { L: L, tm: tm, cevap: cevap, acik: L.length - tm - cevap, yuzde: D.ilerleme(d).yuzde, sahis: d.kisiler.length, evrak: ev };
  }
  function araMetni(d) {
    return U.low([d.no, d.olay.suc, d.olay.yer, d.olay.zaman ? U.dt(d.olay.zaman, ' ') : '', d.olay.ihbar ? U.d(d.olay.ihbar) : '', d.savci.ad, d.olay.anlatim]
      .concat(d.kisiler.map(function (k) { return (k.ad || '') + ' ' + (k.gecici || ''); })).join(' '));
  }

  /* ---------- Tahkikatlarım ---------- */
  var lf = { q: '', f: '' };
  TK.ac = function (id) {
    var d = S.al('dosyalar', id); if (!d) return;
    if (d.sihirbaz || d.taslak) App().go('tahkikat-yeni', { id: id, adim: d.sihirbaz || 3 });
    else App().go('dosya', id);
  };
  TK.liste = function () {
    var main = $('#main'), A = App();
    var Ls = (S.data.dosyalar || []).slice().sort(function (a, b) { return (b.olay.zaman || b.olay.ihbar || b.olusturma || '').localeCompare(a.olay.zaman || a.olay.ihbar || a.olusturma || ''); });
    var say = { devam: 0, bekleyen: 0, tamam: 0, fav: 0 }, isN = 0, cevN = 0;
    Ls.forEach(function (d) { var du = TK.durum(d); say[du]++; if (d.favori) say.fav++; if (du !== 'tamam' && !d.sihirbaz) { var b = kartBilgi(d); isN += b.acik; cevN += b.cevap; } });
    var sil = TK.silinen && !S.al('dosyalar', TK.silinen.id) ? TK.silinen : null; if (!sil) TK.silinen = null;
    var son = st().tkSon ? S.al('dosyalar', st().tkSon) : null; if (son && son.tamamlandi) son = null;
    var gor = st().tkGorunum === 'liste' ? 'liste' : 'kart';
    main.innerHTML = '<div class="view tkl"><h1>Tahkikatlarım</h1>' +
      (sil ? '<div class="banner warn tkl-silb">“' + esc(TK.baslik(sil)) + '” silindi. <button type="button" class="linkbtn" data-geri="1">Geri al</button></div>' : '') +
      '<button type="button" class="tkl-yeni" data-tl="yeni"><b>＋ Yeni Tahkikat</b></button>' +
      (son ? '<button type="button" class="tkl-son" data-ac="' + son.id + '"><span>Son çalışılan dosya</span><b>' + esc(TK.baslik(son)) + '</b><i>Devam et ›</i></button>' : '') +
      '<div class="tkl-ara"><input type="search" id="tkl-q" placeholder="Dosya, şahıs, suç veya tarih ara" value="' + esc(lf.q) + '" autocomplete="off" aria-label="Tahkikat ara"></div>' +
      '<div class="tkl-say">' + [['devam', 'Devam eden', 'yapılacak işi olan dosya'], ['bekleyen', 'Taslak / cevap bekleyen', 'savcıya arz ya da cevap bekleyen dosya'], ['tamam', 'Tamamlanan', 'tamamlanan dosya']].map(function (x) {
        return '<button type="button" class="tkl-s tkl-s-' + x[0] + (lf.f === x[0] ? ' on' : '') + '" data-f="' + x[0] + '" aria-pressed="' + (lf.f === x[0]) + '" title="' + x[2] + '"><span>' + x[1] + '</span><b>' + say[x[0]] + '</b></button>';
      }).join('') + '</div>' +
      '<p class="tkl-not">Sayılar dosya sayısıdır' + (isN || cevN ? ' · açık dosyalarda ' + [isN ? isN + ' yapılacak' : '', cevN ? cevN + ' cevap bekleyen' : ''].filter(Boolean).join(', ') + ' işlem' : '') + '</p>' +
      '<div class="tkl-arac">' + (say.fav || lf.f === 'fav' ? '<button type="button" class="tkl-cip' + (lf.f === 'fav' ? ' on' : '') + '" data-f="fav">★ Favoriler (' + say.fav + ')</button>' : '') +
      (lf.f ? '<button type="button" class="linkbtn" data-f="">Filtreyi kaldır</button>' : '') + '<span class="spacer"></span>' +
      '<div class="tkl-gor" role="group" aria-label="Görünüm"><button type="button" data-gor="kart" class="' + (gor === 'kart' ? 'on' : '') + '">Kart</button><button type="button" data-gor="liste" class="' + (gor === 'liste' ? 'on' : '') + '">Liste</button></div></div>' +
      '<div id="tkl-L" class="tkl-L tkl-' + gor + '"></div></div>';
    var v = $('.tkl', main);
    function ciz() {
      var q = U.low(U.trim(lf.q)), L = Ls.filter(function (d) {
        if (lf.f === 'fav' ? !d.favori : lf.f && TK.durum(d) !== lf.f) return false;
        return !q || q.split(/\s+/).every(function (w) { return araMetni(d).indexOf(w) >= 0; });
      });
      $('#tkl-L', v).innerHTML = L.length ? L.map(function (d) { return kart(d, gor); }).join('')
        : '<div class="empty bn-empty">' + (Ls.length ? 'Aramaya uyan dosya yok.' : 'Henüz tahkikat yok. “＋ Yeni Tahkikat Başlat” ile ilk dosyanızı açın.') + '</div>';
    }
    ciz();
    $('#tkl-q', v).addEventListener('input', function (e) { lf.q = e.target.value; ciz(); });
    v.addEventListener('click', function (e) {
      var b = e.target.closest('[data-tl],[data-f],[data-gor],[data-fav],[data-ac],[data-geri]'); if (!b) return;
      if (b.dataset.geri) { var x = TK.silinen; TK.silinen = null; if (x) S.yaz('dosyalar', x); A.toast('Dosya geri getirildi.', 'ok'); TK.liste(); return; }
      if (b.dataset.tl) { A.go('tahkikat-yeni', {}); return; }
      if (b.dataset.fav) { e.stopPropagation(); var d = S.al('dosyalar', b.dataset.fav); d.favori = !d.favori; S.yaz('dosyalar', d); TK.liste(); return; }
      if (b.dataset.f != null) { lf.f = lf.f === b.dataset.f ? '' : b.dataset.f; TK.liste(); return; }
      if (b.dataset.gor) { st().tkGorunum = b.dataset.gor; A.saveSettings(); TK.liste(); return; }
      if (b.dataset.ac) TK.ac(b.dataset.ac);
    });
  };
  function kart(d, gor) {
    var b = kartBilgi(d), z = d.olay.zaman || d.olay.ihbar || '', yarim = d.sihirbaz || d.taslak;
    var alt = d.tamamlandi ? '<span class="tkl-ok">✓ Tamamlandı · ' + U.d(d.tamamlandi) + '</span>'
      : yarim ? '<span class="tkl-tas">Taslak · ' + (d.sihirbaz ? 'adım ' + d.sihirbaz + '/4' : 'savcıya arz bekliyor') + '</span>'
      : (!DS().savciTamam(d) ? '<span class="tkl-warn">● Savcı bilgisi eksik</span>' : '') + (b.acik ? '<span class="tkl-bad">● ' + b.acik + ' yapılacak işlem</span>' : '') + (b.cevap ? '<span class="tkl-warn">● ' + b.cevap + ' cevap bekleniyor</span>' : '') + (!b.acik && !b.cevap && b.L.length ? '<span class="tkl-ok">✓ İşlemler tamam</span>' : '');
    var fav = '<button type="button" class="tkl-fav' + (d.favori ? ' on' : '') + '" data-fav="' + d.id + '" aria-label="' + (d.favori ? 'Favorilerden çıkar' : 'Favorilere ekle') + '">' + (d.favori ? '★' : '☆') + '</button>';
    if (gor === 'liste') {
      return '<div class="tkl-r" data-ac="' + d.id + '" role="button" tabindex="0">' + fav + '<span class="tkl-r-m"><b>' + esc(TK.baslik(d)) + '</b><small>' + esc([z ? U.dt(z, ' ') : '', U.trim(d.olay.yer)].filter(Boolean).join(' · ')) + '</small></span>' +
        '<span class="tkl-r-d">' + alt + '</span><span class="tkl-r-y">' + (b.L.length ? b.tm + '/' + b.L.length : '') + '</span><span class="ds-ok" aria-hidden="true">›</span></div>';
    }
    return '<div class="tkl-k" data-ac="' + d.id + '" role="button" tabindex="0"><div class="tkl-k-u"><b>' + esc(TK.baslik(d)) + '</b>' + fav + '</div>' +
      '<div class="tkl-m">' + esc([z ? U.dt(z, ' ') : '', U.trim(d.olay.yer)].filter(Boolean).join(' · ') || 'Olay bilgisi girilmedi') + '</div>' +
      (b.L.length ? '<div class="tkl-tl"><span>' + b.tm + '/' + b.L.length + ' talimat tamamlandı</span><span>' + b.sahis + ' şahıs</span></div><div class="ds-bar" aria-hidden="true"><i style="width:' + b.yuzde + '%"></i></div>' : '') +
      '<div class="tkl-alt">' + alt + '<span class="tkl-git">' + (yarim ? 'Devam et' : 'Dosyayı aç') + ' →</span></div></div>';
  }

  /* ---------- Yeni tahkikat / ek savcı görüşmesi ---------- */
  var W = null, zmn = null;
  TK.flush = function () { clearTimeout(zmn); if (W && W.bekle) { W.bekle = false; S.yaz('dosyalar', W.d); } };
  function kaydet() { W.kayitli = true; W.bekle = true; clearTimeout(zmn); zmn = setTimeout(TK.flush, 400); var m = $('#tks-meta'); if (m) m.textContent = 'Kaydedildi · ' + U.t(U.now()); }
  function gt(d) { if (!d.gorusmeTaslak) d.gorusmeTaslak = { durum: '', savci: U.trim(d.savci.ad || d.savciOneri || '') ? U.formatName(d.savci.ad || d.savciOneri) : '', zaman: '', pers: d.pers && d.pers.p1 || '', not: '' }; return d.gorusmeTaslak; }
  TK.sihirbaz = function (a) {
    a = a || {};
    var d = a.id ? S.al('dosyalar', a.id) : null;
    if (!d) {
      d = S.newDosya(); d.taslak = true; d.sihirbaz = 1; d.no = TK.yeniNo(); d.olay.ihbar = ''; d.olay.sucIdler = []; d.savciOneri = d.savci.ad || ''; d.savci.ad = ''; d.gorusmeler = [];
    } else if (d.taslak && !Array.isArray(d.gorusmeler) && !(d.talimatlar || []).length) d.gorusmeler = [];
    if (!d.arz && T.Olay) T.Olay.arz(d);
    W = { d: d, adim: a.ek ? (a.adim === 4 ? 4 : 3) : +(a.adim || d.sihirbaz || 1), kayitli: !!S.al('dosyalar', d.id), ek: !!a.ek, q: '' };
    if (W.ek) { d.gorusmeTaslak = null; gt(d).durum = 'evet'; d.tSecim = null; }
    W.rows = null;
    ciz();
  };
  function adimGit(n) {
    W.adim = n; if (!W.ek) { W.d.sihirbaz = n; if (W.kayitli) kaydet(); }
    if (n === 4) W.rows = null;
    ciz(); window.scrollTo(0, 0);
  }
  /* Adımın durumu: 'tamam' (gerekli bilgiler girildi), 'kismi' (bir kısmı girildi) ya da '' (hiçbir şey girilmedi) */
  TK.adimDurum = function (d, n) {
    if (n === 1) { var o = d.olay, x = [o.zaman, U.trim(o.yer), sucIdler(d).length, U.trim(o.anlatim)].filter(Boolean).length; return x === 4 ? 'tamam' : x ? 'kismi' : ''; }
    if (n === 2) return d.kisiler.some(function (k) { return U.trim(k.ad) || U.trim(k.gecici || ''); }) ? 'tamam' : '';
    if (n === 3) { var g = d.gorusmeTaslak || {}; if (g.durum === 'evet') return U.trim(g.savci) && g.zaman ? 'tamam' : 'kismi'; return g.durum === 'hayir' ? 'kismi' : ''; }
    if (n === 4) { var o4 = d.tSecim || {}; return Object.keys(o4).some(function (k) { return o4[k].on; }) ? 'tamam' : ''; }
    return '';
  };
  function ciz() {
    var d = W.d, main = $('#main');
    var A_ = W.ek ? [[3, 'Savcı görüşmesi'], [4, 'Ek talimatlar']] : [[1, 'Olay Bilgileri'], [2, 'Şahıslar'], [3, 'Savcı Görüşmesi'], [4, 'Talimatlar']];
    var ic = W.adim === 1 ? adim1() : W.adim === 2 ? adim2() : W.adim === 3 ? adim3() : adim4();
    main.innerHTML = '<div class="view tk-v tks' + (W.adim === 4 ? ' tks-4' : '') + '"><div class="bn-top"><button class="btn sm" data-w="cik">← ' + (W.ek ? 'Dosyaya dön' : App().kaynakAd()) + '</button><span class="hint" id="tks-meta">' + (W.kayitli ? 'Kaydedildi' : 'Yazdıkça kaydedilir') + '</span></div>' +
      '<h1>' + (W.ek ? 'Ek savcı görüşmesi' : 'Yeni Tahkikat') + (U.trim(d.no) ? ' <small class="tks-no">' + esc(d.no) + '</small>' : '') + '</h1>' +
      (W.ek ? '<p class="lead">' + esc(TK.baslik(d)) + '. Önceki ' + (d.talimatlar || []).length + ' talimat korunur; burada seçtikleriniz bu görüşmeye bağlanır.</p>' : '') +
      '<ol class="tks-adim">' + A_.map(function (x, i) { var du = TK.adimDurum(d, x[0]); return '<li><button type="button" data-adim="' + x[0] + '" class="' + (x[0] === W.adim ? 'on ' : '') + (du === 'tamam' ? 'gecti' : du === 'kismi' ? 'kismi' : '') + '"' + (x[0] === W.adim ? ' aria-current="step"' : '') + ' title="' + (du === 'tamam' ? 'Bilgiler girildi' : du === 'kismi' ? 'Bir kısmı girildi' : 'Bilgi girilmedi') + '"><span>' + (du === 'tamam' ? '✓' : W.ek ? i + 1 : x[0]) + '</span>' + x[1] + '</button></li>'; }).join('') + '</ol>' +
      ic + '</div>';
    bagla();
  }
  function inp(lbl, path, o) {
    o = o || {}; var v = U.get(W.d, path); v = v == null ? '' : v;
    return '<div class="f ' + (o.cls || '') + '"><label>' + lbl + '</label>' + (o.ta
      ? '<textarea data-w-d="' + path + '" rows="' + (o.rows || 3) + '"' + (o.ph ? ' placeholder="' + esc(o.ph) + '"' : '') + '>' + esc(v) + '</textarea>'
      : '<input data-w-d="' + path + '"' + (o.type ? ' type="' + o.type + '"' : '') + ' value="' + esc(v) + '"' + (o.ph ? ' placeholder="' + esc(o.ph) + '"' : '') + ' autocomplete="off">') + (o.hint ? '<div class="hint">' + o.hint + '</div>' : '') + '</div>';
  }
  function zamanInp(lbl, path) {
    return '<div class="f"><label>' + lbl + '</label><div class="row" style="gap:6px"><input type="datetime-local" data-w-d="' + path + '" value="' + esc(U.get(W.d, path) || '') + '" style="flex:1"><button type="button" class="btn sm" data-simdi="' + path + '">Şimdi</button></div></div>';
  }
  function persSec(lbl, path, bos) {
    var P = st().personel || [], v = U.get(W.d, path) || '';
    return '<div class="f"><label>' + lbl + '</label><select data-w-d="' + path + '"><option value="">' + (bos || '—') + '</option>' + P.map(function (p) { return '<option value="' + p.id + '"' + (v === p.id ? ' selected' : '') + '>' + esc(U.formatName(p.ad) + (p.rutbe ? ' — ' + p.rutbe : '')) + '</option>'; }).join('') + '</select></div>';
  }
  function alt(ileri, geri, ek) { return '<div class="tk-alt">' + (ileri || '') + (ek || '') + (geri || '') + '</div>'; }

  /* ① Olay bilgileri */
  function adim1() {
    var P = st().personel || [], d = W.d, ayr = U.trim(d.olay.ihbar || '') || U.trim(d.not || '');
    return '<section class="card"><div class="body"><div class="grid">' +
      zamanInp('Olay tarihi ve saati', 'olay.zaman') +
      inp('Olay yeri', 'olay.yer', { ph: 'Ör. Yeşilköy Mahallesi Atatürk Caddesi' }) +
      '<div class="f full"><label>Suç tasnifi <small class="hint">birden fazla seçilebilir</small></label><div id="tks-suc">' + sucHtml() + '</div></div>' +
      inp('Olay özeti', 'olay.anlatim', { ta: 1, cls: 'full', ph: 'Ör. Müşteki ile şüpheli arasında park yeri nedeniyle tartışma çıktığı, şüphelinin müştekiyi tehdit ettiği' }) +
      '</div><details class="tks-ayr"' + (ayr ? ' open' : '') + '><summary>Ayrıntılı bilgiler <span class="hint">tahkikat no, ihbar saati, personel, not</span></summary><div class="grid">' +
      inp('Tahkikat numarası', 'no', { ph: TK.yeniNo() }) + zamanInp('İhbar tarihi ve saati', 'olay.ihbar') +
      (P.length ? persSec('Görevli personel (1. imza)', 'pers.p1') + persSec('2. personel', 'pers.p2')
        : '<p class="hint full" style="margin:0">Görevli personel Sabit Bilgiler → Timim bölümünden gelir. <button type="button" class="linkbtn" data-w="sabit">Sabit Bilgiler ›</button></p>') +
      inp('Özel notlar', 'not', { ta: 1, rows: 2, cls: 'full', ph: 'Yalnız sizin göreceğiniz notlar; evraka yazılmaz' }) +
      '</div></details></div></section>' +
      alt('<button type="button" class="btn primary tk-btn" data-adim="2">İleri: Şahıslar ›</button>', '<button type="button" class="btn tk-btn tk-hayalet" data-w="taslak">Taslak olarak kaydet ve çık</button>');
  }
  function sucHtml() {
    var D = DS(), ids = sucIdler(W.d), q = W.sq || '', ql = U.low(U.trim(q));
    var L = D.suclar().filter(function (s) { return ids.indexOf(s.id) < 0 && (!ql || U.low(s.ad + ' ' + (s.kanun || '')).indexOf(ql) >= 0); });
    var tam = ql && D.suclar().some(function (s) { return U.low(s.ad) === ql; });
    return '<div class="tks-cipler">' + (ids.length ? ids.map(function (id) { var s = D.sucBul(id); return s ? '<span class="tks-c">' + esc(s.ad) + '<button type="button" data-sucsil="' + id + '" aria-label="' + esc(s.ad) + ' kaldır">✕</button></span>' : ''; }).join('') : '<span class="hint">Seçilmedi</span>') + '</div>' +
      '<input id="tks-sucq" value="' + esc(q) + '" placeholder="Suç ara: hakaret, tehdit, yaralama…" autocomplete="off" aria-label="Suç tasnifi ara">' +
      '<div class="tks-sucl">' + L.map(function (s) { return '<button type="button" data-sucek="' + s.id + '"><b>' + esc(s.ad) + '</b><span>' + esc(s.kanun || (s.talimatlar.length + ' talimat')) + '</span></button>'; }).join('') +
      (ql && !tam ? '<button type="button" data-sucyeni="1" class="tks-sucy"><b>＋ “' + esc(U.trim(q)) + '” suç tasnifini ekle</b><span>Suç Tasnifleri sayfasına kaydedilir; talimatlarını sonra eklersiniz</span></button>' : '') +
      (!L.length && !(ql && !tam) ? '<span class="hint">' + (ql ? 'Bu adda suç tasnifi zaten seçili.' : 'Bütün suç tasnifleri seçildi.') + '</span>' : '') + '</div>';
  }
  function sucCiz() { $('#tks-suc').innerHTML = sucHtml(); var q = $('#tks-sucq'); q.focus(); q.setSelectionRange(q.value.length, q.value.length); }

  /* ② Şahıslar */
  function kisiHtml(k, i) {
    return '<div class="tks-k" data-ki="' + i + '"><select data-ksif="' + i + '" aria-label="Sıfatı">' + DS().SIFAT.map(function (s) { return '<option value="' + s[0] + '"' + (DS().sifatKod(k) === s[0] ? ' selected' : '') + '>' + s[1] + '</option>'; }).join('') + '</select>' +
      '<input class="inp" data-kad="' + i + '" value="' + esc(k.ad) + '" placeholder="Adı SOYADI" autocomplete="off" aria-label="Adı soyadı">' +
      '<button type="button" class="btn sm ol-sil" data-ksil="' + i + '" aria-label="Şahsı kaldır">✕</button>' +
      '<input class="inp tks-gec" data-kgec="' + i + '" value="' + esc(k.gecici || '') + '" placeholder="Adı bilinmiyorsa kısa tanım (ör. kırmızı montlu şahıs) — geçici kayıt" aria-label="Geçici kayıt tanımı"' + (U.trim(k.ad) ? ' hidden' : '') + '></div>';
  }
  function adim2() {
    var d = W.d;
    return '<p class="lead">İlk aşamada ad, soyad ve sıfat yeterli; kimlik bilgilerini dosyada şahıs kartından ya da KPS metninden tamamlarsınız. Adı bilinmeyen şahsı boş bırakıp kısa tanımla geçici kayıt olarak ekleyin. Bir kişi hem müşteki hem şüpheliyse sıfatını “Şüpheli / Müşteki” seçin.</p>' +
      '<div class="ds-hk tks-hk"><select id="tks-hk-s" aria-label="Sıfatı">' + DS().SIFAT.map(function (s) { return '<option value="' + s[0] + '"' + ((W.hkS || 'musteki') === s[0] ? ' selected' : '') + '>' + s[1] + '</option>'; }).join('') + '</select>' +
        '<input id="tks-hk-ad" class="inp" placeholder="Adı SOYADI (bilinmiyorsa boş bırakın)" autocomplete="off" aria-label="Adı soyadı"><button type="button" class="btn primary" data-w="hk">Ekle</button></div>' +
      '<div id="tks-kisiler">' + (d.kisiler.length ? d.kisiler.map(kisiHtml).join('') : '<p class="hint">Henüz şahıs eklenmedi. Şahıs eklemeden de devam edebilirsiniz.</p>') + '</div>' +
      alt('<button type="button" class="btn primary tk-btn" data-adim="3">İleri: Savcı görüşmesi ›</button>', '<button type="button" class="btn tk-btn tk-hayalet" data-adim="1">‹ Geri</button>');
  }
  function kisilerCiz(odakla) { $('#tks-kisiler').innerHTML = W.d.kisiler.map(kisiHtml).join('') || '<p class="hint">Henüz şahıs eklenmedi.</p>'; if (odakla != null) { var x = $('[data-kad="' + odakla + '"]'); if (x) x.focus(); } }

  /* ③ Savcı görüşmesi */
  function savciAdlar() {
    return st().savcilar.map(function (x) { return x.ad; }).concat((S.data.dosyalar || []).map(function (x) { return x.savci.ad; }))
      .map(function (x) { return U.formatName(x || ''); }).filter(function (x, i, a) { return U.trim(x) && a.indexOf(x) === i; });
  }
  function adim3() {
    var d = W.d, g = gt(d), O = T.Olay, a = d.arz || {}, sec = W.ek ? 'evet' : g.durum;
    var secim = W.ek ? '' : '<div class="tks-iki">' +
      '<button type="button" class="tks-sec' + (sec === 'hayir' ? ' on' : '') + '" data-gd="hayir"><b>Henüz görüşmedim</b><span>Dosya taslak kalır; savcıya aktaracağınız metin hazırlanır</span></button>' +
      '<button type="button" class="tks-sec' + (sec === 'evet' ? ' on' : '') + '" data-gd="evet"><b>Görüştüm, talimatları gireceğim</b><span>Savcı, görüşme saati ve talimatlar</span></button></div>';
    if (sec === 'hayir') {
      var U3 = O.UCLU, s3 = function (k, ph) { return '<select data-w-d="arz.' + k + '">' + U3[k].map(function (x) { return '<option value="' + esc(x) + '"' + (a[k] === x ? ' selected' : '') + '>' + esc(x || ph) + '</option>'; }).join('') + '</select>'; };
      return secim + '<div class="ol-iki"><section class="card"><div class="body"><h3 class="ol-h">Savcıya aktarılacaklar</h3><div class="grid">' +
        '<div class="f"><label>Yaralanma</label>' + s3('yarali', 'Bilinmiyor') + '</div><div class="f"><label>Şikâyet</label>' + s3('sikayet', 'Bilinmiyor') + '</div><div class="f"><label>Şüpheli</label>' + s3('yakalandi', 'Bilinmiyor') + '</div>' +
        inp('Mevcut deliller', 'arz.delil', { ta: 1, rows: 2, cls: 'full', ph: 'Ör. Müştekinin telefonundaki mesaj ekran görüntüleri' }) +
        inp('Kamera ve tanık bilgisi', 'arz.kamera', { ta: 1, rows: 2, cls: 'full', ph: 'Ör. Olay yerini gören bir işyeri kamerası var, kaydı henüz alınmadı' }) +
        inp('Netleşmeyen diğer hususlar (her satır bir husus)', 'arz.belirsiz', { ta: 1, rows: 2, cls: 'full' }) + '</div></div></section>' +
        '<section class="card ol-arz"><div class="body"><h3 class="ol-h">Savcıya arz metni</h3><p class="hint" style="margin-top:0">Görüşmede okuyabileceğiniz taslak. Girilmeyen bilgi yazılmaz; bilinmeyenler “henüz netleşmeyen hususlar” altında sayılır.</p>' +
        '<pre class="ol-pre" id="tks-arz">' + esc(O.arzMetni(d).metin) + '</pre><button type="button" class="btn sm" data-w="kopya">Metni kopyala</button></div></section></div>' +
        alt('<button type="button" class="btn primary tk-btn" data-w="taslak">Taslak olarak kaydet</button>', '<button type="button" class="btn tk-btn tk-hayalet" data-adim="2">‹ Geri</button>', '<button type="button" class="btn tk-btn tk-ikincil" data-gd="evet">Savcıyla görüştüm</button>');
    }
    if (sec !== 'evet') return secim + alt('', '<button type="button" class="btn tk-btn tk-hayalet" data-adim="2">‹ Geri</button>');
    var adlar = savciAdlar(), var_ = !U.trim(g.savci) || adlar.indexOf(g.savci) >= 0;
    return secim + '<section class="card"><div class="body"><div class="grid">' +
      '<div class="f"><label>Cumhuriyet savcısı</label><select data-gsav><option value="">— Seçin —</option>' + adlar.map(function (x) { return '<option' + (g.savci === x ? ' selected' : '') + '>' + esc(x) + '</option>'; }).join('') +
        (!var_ ? '<option selected>' + esc(g.savci) + '</option>' : '') + '<option value="+">＋ Yeni savcı ekle…</option></select></div>' +
      '<div class="f" id="tks-ysv" hidden><label>Yeni savcının adı soyadı</label><div class="row" style="gap:6px"><input id="tks-ysv-ad" autocomplete="off" placeholder="Adı SOYADI" style="flex:1"><button type="button" class="btn sm primary" data-w="ysv">Ekle</button></div>' +
        '<label class="chk"><input type="checkbox" id="tks-ysv-k" checked> Sabit Bilgiler’deki savcılara da kaydet</label></div>' +
      zamanInp('Görüşme tarihi ve saati', 'gorusmeTaslak.zaman') + persSec('Görüşmeyi yapan personel', 'gorusmeTaslak.pers') +
      inp('Görüşme notları', 'gorusmeTaslak.not', { ta: 1, rows: 2, cls: 'full', ph: 'Ör. Şüphelinin ifadesinin alınıp serbest bırakılması istendi' }) + '</div></div></section>' +
      alt('<button type="button" class="btn primary tk-btn" data-adim="4">İleri: Talimatlar ›</button>', '<button type="button" class="btn tk-btn tk-hayalet" data-' + (W.ek ? 'w="cik"' : 'adim="2"') + '>‹ Geri</button>');
  }

  /* ④ Talimatlar: seçili suç tasniflerinin talimatları birleşir, aynı talimat bir kez gelir; hiçbiri kendiliğinden işaretlenmez */
  var KAT = [['sik', 'Sık kullanılanlar'], ['sahis', 'Şahsa bağlı işlemler'], ['olay', 'Olaya bağlı işlemler'], ['diger', 'Diğer talimatlar']];
  function katOf(D, h) { if (h.rol) return 'sahis'; var k = D.kategori(h); return h.olay || k === 'arastirma' ? 'olay' : 'diger'; }
  function varMi(d, h, k) { return (d.talimatlar || []).some(function (t) { return t.h === h.id && !t.iptal && (k ? t.k === k.id : !t.k); }); }
  function adaylar(d, h) { return h.rol ? d.kisiler.filter(function (k) { return DS().rolUyar(k, h.rol); }) : []; }
  TK.satirlar = function (d) {
    var D = DS(), seen = {}, rows = [];
    function ekle(h, x, ek) {
      if (seen[h.id]) { if (x && x.on) seen[h.id].sik = true; return seen[h.id]; }
      var m = (x && x.metin) || h.metin, r = { h: h, sik: !!(x && x.on), on: false, metin: m, sablon: m, kisiler: [], ek: !!ek };
      seen[h.id] = r; rows.push(r); return r;
    }
    sucIdler(d).forEach(function (id) { var s = D.sucBul(id); if (!s) return; s.talimatlar.forEach(function (x) { var h = D.havuzBul(x.h); if (h) ekle(h, x); }); });
    var kay = d.tSecim || {};
    Object.keys(kay).forEach(function (hid) {
      var h = D.havuzBul(hid); if (!h) return; var r = ekle(h, null, true), y = kay[hid];
      r.on = !!y.on; if (y.metin) r.metin = y.metin;
      r.kisiler = (y.kisiler || []).filter(function (kid) { return d.kisiler.some(function (k) { return k.id === kid; }); });
    });
    rows.forEach(function (r) { r.var_ = !r.h.rol && varMi(d, r.h, null); });
    return rows;
  };
  TK.gorevSay = function (rows) { return rows.filter(function (r) { return r.on; }).reduce(function (n, r) { return n + (r.h.rol ? Math.max(1, r.kisiler.length) : 1); }, 0); };
  function secimYaz() {
    var d = W.d, o = {};
    W.rows.forEach(function (r) { if (r.on || r.ek || r.metin !== r.sablon) o[r.h.id] = { on: r.on, metin: r.metin !== r.sablon ? r.metin : '', kisiler: r.kisiler }; });
    d.tSecim = o; kaydet();
  }
  function satirHtml(r, i) {
    var D = DS(), d = W.d, bas = r.metin === r.h.metin && r.h.ad && r.h.ad.indexOf('{') < 0 ? r.h.ad : D.metinGoster(r.metin).replace(/\[AD\]/g, '…');
    var h = '<div class="tk-sec' + (r.on ? ' on' : '') + '" data-sr="' + i + '"><label class="tk-sec-ust"><input type="checkbox" data-ti="' + i + '"' + (r.on ? ' checked' : '') + '><span class="tk-kutu" aria-hidden="true"></span>' +
      '<span class="tk-sec-m"><b>' + esc(bas) + (r.metin !== r.sablon ? ' <span class="tag auto">bu dosyada düzenlendi</span>' : '') + '</b><small>' + (r.sik ? '<span class="tk-sik">sık</span> ' : '') +
      (r.h.rol ? esc(r.h.rol.map(function (x) { return D.ROL[x].ad; }).join(' / ')) + ' · şahsa bağlı' : 'Olaya ait') + (r.var_ ? ' · dosyada zaten var' : '') + '</small></span></label>' +
      '<button type="button" class="tk-duzb" data-tduz="' + i + '" title="Metni bu dosya için düzenle" aria-label="Metni bu dosya için düzenle">✎</button>';
    if (r.duz) h += '<div class="tk-duz"><textarea class="inp" data-tdm="' + i + '" rows="2">' + esc(D.metinGoster(r.metin)) + '</textarea><small><b>[AD]</b> yazan yere şahsın adı gelir. Yalnız bu tahkikatta geçerli; şablon değişmez.' + (r.metin !== r.sablon ? ' <button type="button" class="linkbtn" data-tilk="' + i + '">Şablondaki hâline döndür</button>' : '') + '</small></div>';
    if (r.on && r.h.rol) {
      var K = adaylar(d, r.h);
      h += '<div class="tks-alt">' + (K.length ? K.map(function (k) {
        var on = r.kisiler.indexOf(k.id) >= 0, zaten = varMi(d, r.h, k);
        return '<label class="chk"><input type="checkbox" data-ri="' + i + '" data-kid="' + k.id + '"' + (on ? ' checked' : '') + (zaten ? ' disabled' : '') + '> ' + esc(D.kisiAd(k)) + ' <small class="hint">' + esc(D.sifatAd(k)) + (zaten ? ' · dosyada var' : '') + '</small></label>';
      }).join('') : '<div class="hint">Bu sıfatta şahıs yok. Adını yazıp ekleyin ya da boş bırakın; dosyada sonra seçersiniz.</div>') +
        '<div class="tks-yk"><input class="inp" data-yk="' + i + '" placeholder="＋ Yeni ' + U.low(D.ROL[r.h.rol[0]].ad) + ' adı soyadı" autocomplete="off" aria-label="Yeni şahıs adı"><button type="button" class="btn sm" data-ykb="' + i + '">Ekle</button></div></div>';
    }
    return h + '</div>';
  }
  function listeHtml() {
    var D = DS(), q = U.low(U.trim(W.q || '')), R = W.rows;
    var gor = R.map(function (r, i) { return [r, i]; }).filter(function (x) { return !q || U.low(x[0].h.ad + ' ' + D.metinGoster(x[0].metin)).indexOf(q) >= 0; });
    if (!R.length) return '<div class="banner">' + (sucIdler(W.d).length ? 'Seçilen suç tasniflerinde kayıtlı talimat yok.' : 'Suç tasnifi seçilmedi.') + ' Talimatları havuzdan ekleyin ya da elle yazın.' + (sucIdler(W.d).length ? '' : ' <button type="button" class="linkbtn" data-adim="1">Suç tasnifi seç ›</button>') + '</div>';
    if (!gor.length) return '<p class="hint">Aramaya uyan talimat yok.</p>';
    return KAT.map(function (k) {
      var G = gor.filter(function (x) { return k[0] === 'sik' ? x[0].sik : !x[0].sik && katOf(D, x[0].h) === k[0]; });
      return G.length ? '<h3 class="tks-kat">' + k[1] + '</h3><div class="tk-tl">' + G.map(function (x) { return satirHtml(x[0], x[1]); }).join('') + '</div>' : '';
    }).join('');
  }
  function adim4() {
    if (!W.rows) W.rows = TK.satirlar(W.d);
    var ROLS = DS().ROL;
    return '<p class="lead">Savcının <b>gerçekten verdiği</b> talimatları işaretleyin; hiçbiri kendiliğinden işaretli gelmez. Şahsa bağlı talimatta ilgili şahıslar altında açılır; her şahıs için ayrı görev ve evrak oluşur. ✎ ile metni yalnız bu dosya için değiştirin.</p>' +
      '<div class="tkl-ara"><input type="search" id="tks-tq" value="' + esc(W.q || '') + '" placeholder="Talimat ara…" autocomplete="off" aria-label="Talimat ara"></div>' +
      '<div id="tks-L">' + listeHtml() + '</div>' +
      '<div class="tks-ekl"><details class="tk-ozel" id="tks-ozel"><summary class="tk-ekle">＋ Manuel talimat ekle</summary><div class="grid">' +
        '<div class="f full"><label>Savcının talimatı</label><input id="tko-metin" autocomplete="off" placeholder="Ör. Olay yerindeki işyeri sahibinin beyanı alınsın"></div>' +
        '<div class="f"><label>Kime ait?</label><select id="tko-rol"><option value="">Olaya ait (şahıs yok)</option>' + Object.keys(ROLS).map(function (r) { return '<option value="' + r + '">' + ROLS[r].ad + '</option>'; }).join('') + '</select></div>' +
        '<label class="chk full"><input type="checkbox" id="tko-kaydet"' + (sucIdler(W.d).length ? ' checked' : '') + '> Seçili suç tasnifinin şablonuna da ekle (sonraki dosyalarda listede çıksın)</label>' +
        '<div class="f full"><button type="button" class="btn primary" data-w="tko">Listeye ekle</button></div></div></details>' +
        '<button type="button" class="tk-ekle tks-havb" data-w="havuz">＋ Talimat havuzundan ekle</button></div>' +
      '<div class="tk-alt tks-bar"><div class="tks-say" id="tks-say"></div><div class="tks-bar-b"><button type="button" class="btn tk-btn tk-ikincil" data-w="onizle">Ön İzle</button><button type="button" class="btn primary tk-btn" data-w="olustur">' + (W.ek ? 'Talimatları dosyaya ekle' : 'Dosyayı Oluştur') + '</button></div></div>' +
      '<p class="tks-gerip"><button type="button" class="linkbtn" data-adim="3">‹ Savcı görüşmesine dön</button></p>';
  }
  function sayac() {
    var n = W.rows.filter(function (r) { return r.on; }).length, g = TK.gorevSay(W.rows), el = $('#tks-say');
    if (el) el.innerHTML = '<b>' + n + ' talimat seçildi</b> · ' + g + ' görev oluşacak';
  }
  function listeCiz() { $('#tks-L').innerHTML = listeHtml(); sayac(); }
  function isaretle(r, on) {
    r.on = on;
    if (on && r.h.rol && !r.kisiler.length) r.kisiler = adaylar(W.d, r.h).filter(function (k) { return k.etiket !== 'Diğer' && !varMi(W.d, r.h, k); }).map(function (k) { return k.id; });
    secimYaz(); listeCiz();
  }
  function havuzModal() {
    var D = DS(), A = App(), var_ = {}; W.rows.forEach(function (r) { var_[r.h.id] = 1; });
    var H = D.havuzTum().filter(function (h) { return !h.gizli && !var_[h.id]; }), gr = [];
    H.forEach(function (h) { var g = h.ozel ? 'Benim talimatlarım' : h.grup; if (gr.indexOf(g) < 0) gr.push(g); });
    A.modal('<h2>Talimat havuzu</h2><div class="mbody">' + (H.length ? gr.map(function (g) {
      return '<div class="ds-hg"><b>' + esc(g) + '</b>' + H.filter(function (h) { return (h.ozel ? 'Benim talimatlarım' : h.grup) === g; }).map(function (h) {
        return '<div class="ds-hi"><button type="button" class="as-tile" data-h="' + h.id + '"><b>' + esc(h.ad) + '</b><span>' + (h.rol ? esc(h.rol.map(function (r) { return D.ROL[r].ad; }).join(' / ')) + ' · şahsa bağlı' : 'Olaya ait') + '</span></button></div>';
      }).join('') + '</div>';
    }).join('') : '<p class="hint">Havuzdaki bütün talimatlar listede.</p>') + '</div><div class="mfoot"><button class="btn primary" data-x="0">Bitti</button></div>', function (el) {
      el.addEventListener('click', function (e) {
        var b = e.target.closest('[data-h],[data-x]'); if (!b) return;
        if (b.dataset.x) { A.closeModal(); return; }
        var h = D.havuzBul(b.dataset.h), r = { h: h, sik: false, on: false, metin: h.metin, sablon: h.metin, kisiler: [], ek: true };
        W.rows.push(r); isaretle(r, true); b.disabled = true; b.querySelector('span').textContent = 'Eklendi';
      });
    }, true);
  }
  function onizle() {
    var D = DS(), d = W.d, L = [];
    W.rows.filter(function (r) { return r.on; }).forEach(function (r) {
      if (r.h.rol && r.kisiler.length) r.kisiler.forEach(function (kid) { L.push(D.talimatYaz(d, { h: r.h.id, k: kid, metin: r.metin })); });
      else L.push(D.talimatYaz(d, { h: r.h.id, k: null, metin: r.metin }));
    });
    var g = gt(d);
    App().modal('<h2>Ön izleme</h2><div class="mbody"><p class="hint" style="margin-top:0">' + esc([U.trim(g.savci) ? 'Cumhuriyet Savcısı ' + g.savci : 'Savcı seçilmedi', g.zaman ? U.dt(g.zaman, ' ') : ''].filter(Boolean).join(' · ')) + '</p>' +
      (L.length ? '<ol class="tks-on">' + L.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ol><p class="hint">Her satır bir görev olur; evrak taslakları talimata göre hazırlanır. Taslağın oluşması işin yapıldığı anlamına gelmez, tamamlanmayı siz işaretlersiniz.</p>' : '<p>Henüz talimat seçilmedi.</p>') +
      '</div><div class="mfoot"><button class="btn primary" data-x="0">Kapat</button></div>', function (el) { el.addEventListener('click', function (e) { if (e.target.closest('[data-x]')) App().closeModal(); }); });
  }
  function olustur() {
    var D = DS(), d = W.d, A = App(), sec = W.rows.filter(function (r) { return r.on; });
    function yap() {
      var g0 = gt(d), g = D.gorusmeEkle(d, { savci: U.formatName(g0.savci || ''), zaman: g0.zaman || '', pers: g0.pers || '', not: g0.not || '' });
      if (D.gorusmeler(d).length === 1) { d.savci.gorusme = g.zaman || d.savci.gorusme || ''; }
      if (D.gorusmeler(d).length === 1 && U.trim(g.savci)) {
        d.savci.ad = U.formatName(g.savci); d.savci.gorusme = g.zaman;
        var sv = st().savcilar.filter(function (x) { return U.formatName(x.ad) === d.savci.ad; })[0]; if (sv && U.trim(sv.yer)) d.savci.yer = sv.yer;
      }
      var n = 0;
      sec.forEach(function (r) {
        if (r.h.rol && r.kisiler.length) r.kisiler.forEach(function (kid) { var k = d.kisiler.filter(function (x) { return x.id === kid; })[0]; if (k && !varMi(d, r.h, k)) { D.talimatKoy(d, r.h.id, k, r.metin, g.id); n++; } });
        else if (!(varMi(d, r.h, null) && (r.h.olay || r.h.is))) { D.talimatKoy(d, r.h.id, null, r.metin, g.id); n++; }
      });
      d.kisiler.forEach(function (k) { if (U.trim(k.ad)) k.ad = U.formatName(k.ad); });
      if (!W.ek) D.log(d, 'Tahkikat dosyası oluşturuldu');
      d.taslak = false; delete d.sihirbaz; d.gorusmeTaslak = null; d.tSecim = null;
      clearTimeout(zmn); W.bekle = false; S.yaz('dosyalar', d);
      var ek = W.ek; W = null;
      D.sekmeAc = ek ? 'talimatlar' : 'genel';
      A.go('dosya', d.id);
      A.toast(n ? n + ' görev oluşturuldu' + (ek ? ' (ek görüşme)' : '') + '. Bekleyen işlemler dosyada sıralandı.' : 'Dosya oluşturuldu. Talimatları dosyada ekleyebilirsiniz.', 'ok');
    }
    var gs = gt(d);
    if (!W.savciOk && (!U.trim(gs.savci) || !gs.zaman)) {
      var ek_ = [!U.trim(gs.savci) && 'savcının adı', !gs.zaman && 'görüşme saati'].filter(Boolean).join(' ve ');
      A.confirm('Savcı bilgisi eksik', '<p style="margin-top:0">' + esc(ek_.charAt(0).toLocaleUpperCase('tr') + ek_.slice(1)) + ' yazılmadı.</p><p>Dosya açılır ama <b>savcı görüşmesi doğrulanmadı</b> olarak görünür; görüşme tutanağında bu bilgiler noktalı kalır. Sonra Dosya Bilgileri → Savcı görüşmeleri bölümünden tamamlayabilirsiniz.</p>', 'Yine de oluştur')
        .then(function (ok) { if (ok && W) { W.savciOk = true; olustur(); } });
      return;
    }
    if (!sec.length) { A.confirm(W.ek ? 'Ek talimat yok' : 'Talimat seçilmedi', '<p style="margin-top:0">' + (W.ek ? 'Hiç talimat seçmediniz. Görüşme talimatsız kaydedilsin mi?' : 'Hiç talimat seçmediniz. Dosya talimatsız oluşturulsun mu? Talimatları sonra “Ek Talimat Al” ile girebilirsiniz.') + '</p>', W.ek ? 'Görüşmeyi kaydet' : 'Dosyayı oluştur').then(function (ok) { if (ok) yap(); }); return; }
    yap();
  }

  /* ---------- Olaylar ---------- */
  function bagla() {
    var v = $('.tks'), d = W.d;
    v.addEventListener('input', function (e) {
      var t = e.target;
      if (t.dataset.wD && t.tagName !== 'SELECT') { U.set(d, t.dataset.wD, t.value); kaydet(); arzTazele(); ciz_adim(); return; }
      if (t.id === 'tks-sucq') { W.sq = t.value; sucCiz(); return; }
      if (t.dataset.kad != null) { var k = d.kisiler[+t.dataset.kad]; k.ad = t.value; var gi = v.querySelector('[data-kgec="' + t.dataset.kad + '"]'); if (gi) gi.hidden = !!U.trim(t.value); kaydet(); ciz_adim(); return; }
      if (t.dataset.kgec != null) { d.kisiler[+t.dataset.kgec].gecici = t.value; kaydet(); return; }
      if (t.id === 'tks-tq') { W.q = t.value; listeCiz(); return; }
      if (t.dataset.tdm != null) { var m = DS().metinAl(t.value), r = W.rows[+t.dataset.tdm]; if (m) r.metin = m; if (!r.on) { r.on = true; var c = v.querySelector('[data-ti="' + t.dataset.tdm + '"]'); if (c) c.checked = true; } secimYaz(); sayac(); }
    });
    v.addEventListener('focusout', function (e) { var t = e.target; if (t.dataset && t.dataset.kad != null && U.trim(t.value)) { var f = U.formatName(t.value); if (f !== t.value) { t.value = f; d.kisiler[+t.dataset.kad].ad = f; kaydet(); } } });
    v.addEventListener('change', function (e) {
      var t = e.target;
      if (t.dataset.wD && t.tagName === 'SELECT') { U.set(d, t.dataset.wD, t.value); kaydet(); arzTazele(); return; }
      if (t.dataset.ksif != null) { var i = +t.dataset.ksif; d.kisiler[i] = DS().sifatUygula(d.kisiler[i], t.value); kaydet(); return; }
      if (t.hasAttribute('data-gsav')) {
        if (t.value === '+') { $('#tks-ysv').hidden = false; $('#tks-ysv-ad').focus(); return; }
        gt(d).savci = t.value; $('#tks-ysv').hidden = true; kaydet(); return;
      }
      if (t.dataset.ti != null) { isaretle(W.rows[+t.dataset.ti], t.checked); return; }
      if (t.dataset.ri != null) { var r = W.rows[+t.dataset.ri], kid = t.dataset.kid; r.kisiler = r.kisiler.filter(function (x) { return x !== kid; }); if (t.checked) r.kisiler.push(kid); secimYaz(); sayac(); }
    });
    v.addEventListener('keydown', function (e) {
      var t = e.target; if (e.key !== 'Enter') return;
      if (t.dataset.yk != null) { e.preventDefault(); yeniKisi(+t.dataset.yk, t.value); }
      else if (t.id === 'tks-ysv-ad') { e.preventDefault(); yeniSavci(); }
      else if (t.id === 'tko-metin') { e.preventDefault(); manuel(); }
      else if (t.id === 'tks-sucq') { e.preventDefault(); var ilk = v.querySelector('[data-sucek],[data-sucyeni]'); if (ilk) ilk.click(); }
      else if (t.id === 'tks-hk-ad') { e.preventDefault(); hizli(); }
    });
    v.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      if (b.dataset.w !== 'ysv') bekleyenSavci();
      if (b.dataset.adim) { adimGit(+b.dataset.adim); return; }
      if (b.dataset.simdi) { U.set(d, b.dataset.simdi, U.now()); var x = v.querySelector('[data-w-d="' + b.dataset.simdi + '"]'); if (x) x.value = U.get(d, b.dataset.simdi); kaydet(); arzTazele(); return; }
      if (b.dataset.sucek) { sucIdler(d).push(b.dataset.sucek); sucYaz(d); W.sq = ''; kaydet(); sucCiz(); return; }
      if (b.dataset.sucsil) { d.olay.sucIdler = sucIdler(d).filter(function (x) { return x !== b.dataset.sucsil; }); sucYaz(d); kaydet(); sucCiz(); return; }
      if (b.dataset.sucyeni) {
        var ad = U.trim(W.sq || ''); if (!ad) return;
        var y = { id: U.uid(), ad: ad.charAt(0).toLocaleUpperCase('tr') + ad.slice(1), kanun: '', aciklama: '', talimatlar: [] };
        DS().suclar().push(y); App().saveSettings(); sucIdler(d).push(y.id); sucYaz(d); W.sq = ''; kaydet(); sucCiz();
        App().toast('“' + y.ad + '” suç tasnifi eklendi. Talimatlarını Suç Tasnifleri sayfasından ekleyebilirsiniz.', 'ok'); return;
      }
      if (b.dataset.kekle) { var k = DS().yeniSahis(b.dataset.kekle); d.kisiler.push(k); kaydet(); kisilerCiz(d.kisiler.length - 1); return; }
      if (b.dataset.ksil != null) { d.kisiler.splice(+b.dataset.ksil, 1); kaydet(); kisilerCiz(); return; }
      if (b.dataset.gd) { gt(d).durum = b.dataset.gd; kaydet(); ciz(); return; }
      if (b.dataset.tduz != null) { var r0 = W.rows[+b.dataset.tduz]; r0.duz = !r0.duz; listeCiz(); if (r0.duz) { var ta = v.querySelector('[data-tdm="' + b.dataset.tduz + '"]'); ta.focus(); } return; }
      if (b.dataset.tilk != null) { var r1 = W.rows[+b.dataset.tilk]; r1.metin = r1.sablon; r1.duz = false; secimYaz(); listeCiz(); return; }
      if (b.dataset.ykb != null) { var yi = v.querySelector('[data-yk="' + b.dataset.ykb + '"]'); yeniKisi(+b.dataset.ykb, yi.value); return; }
      var w = b.dataset.w; if (!w) return;
      if (w === 'cik') { TK.flush(); var dd = d, ek = W.ek; if (ek) { dd.gorusmeTaslak = null; dd.tSecim = null; S.yaz('dosyalar', dd); W = null; App().go('dosya', dd.id); } else { W = null; App().go(App().kaynak || 'tahkikat'); } return; }
      if (w === 'sabit') { TK.flush(); App().go('sabit'); return; }
      if (w === 'taslak') {
        if (!W.kayitli) { App().toast('Henüz bir şey yazılmadı; boş taslak kaydedilmedi.', ''); W = null; App().go('tahkikat'); return; }
        d.taslak = true; if (!d.sihirbaz) d.sihirbaz = W.adim; TK.flush(); S.yaz('dosyalar', d); W = null;
        App().toast('Taslak kaydedildi. Tahkikatlarım’da “Bekleyen” altında; istediğinizde kaldığınız adımdan devam edersiniz.', 'ok'); App().go('tahkikat'); return;
      }
      if (w === 'kopya') { App().copyText(T.Olay.arzMetni(d).metin); return; }
      if (w === 'ysv') { yeniSavci(); return; }
      if (w === 'hk') { hizli(); return; }
      if (w === 'tko') { manuel(); return; }
      if (w === 'havuz') { havuzModal(); return; }
      if (w === 'onizle') { onizle(); return; }
      if (w === 'olustur') { olustur(); return; }
    });
    if (W.adim === 4) sayac();
    function arzTazele() { var p = $('#tks-arz'); if (p) p.textContent = T.Olay.arzMetni(d).metin; }
    function yeniKisi(i, adi) {
      var r = W.rows[i]; adi = U.formatName(adi || ''); if (!adi) { App().toast('Şahsın adını yazın.', 'err'); return; }
      var kod = r.h.rol[0] === 'tanik' ? 'tanik' : r.h.rol[0], k = DS().yeniSahis(kod, adi);
      d.kisiler.push(k); r.kisiler.push(k.id); secimYaz(); listeCiz();
      var yi = v.querySelector('[data-yk="' + i + '"]'); if (yi) yi.focus();
    }
    function hizli() {
      var s_ = $('#tks-hk-s'), a_ = $('#tks-hk-ad'); if (!s_ || !a_) return;
      W.hkS = s_.value; var adi = U.formatName(a_.value || ''), k = DS().yeniSahis(s_.value, adi);
      d.kisiler.push(k); kaydet(); a_.value = '';
      kisilerCiz(adi ? null : d.kisiler.length - 1);
      if (adi) a_.focus(); else { var g = v.querySelector('[data-kgec="' + (d.kisiler.length - 1) + '"]'); if (g) g.focus(); }
      ciz_adim();
    }
    function ciz_adim() { var L = v.querySelectorAll('.tks-adim button'); L.forEach(function (b) { var n = +b.dataset.adim, du = TK.adimDurum(d, n); b.classList.toggle('gecti', du === 'tamam'); b.classList.toggle('kismi', du === 'kismi'); var sp = b.querySelector('span'); if (sp && !W.ek) sp.textContent = du === 'tamam' ? '✓' : n; }); }
    function savciYaz(ad) {
      if ($('#tks-ysv-k').checked && !st().savcilar.some(function (x) { return U.formatName(x.ad) === ad; })) { st().savcilar.push({ id: U.uid(), ad: ad, yer: st().varsayilan.savcilikYeri || '' }); App().saveSettings(); }
      gt(d).savci = ad; kaydet();
    }
    function yeniSavci() {
      var ad = U.formatName($('#tks-ysv-ad').value); if (!ad) { App().toast('Savcının adını yazın.', 'err'); return; }
      savciYaz(ad); ciz();
    }
    /* "Ekle"ye basılmadan başka bir düğmeye geçilirse yazılan ad kaybolmasın */
    function bekleyenSavci() {
      var kutu = $('#tks-ysv'), i = $('#tks-ysv-ad');
      if (!kutu || kutu.hidden || !i) return;
      var ad = U.formatName(i.value); if (!ad) return;
      savciYaz(ad); i.value = '';
      App().toast('Savcı “' + ad + '” olarak kaydedildi.', 'ok');
    }
    function manuel() {
      var D = DS(), metin = $('#tko-metin').value, rol = $('#tko-rol').value, kay = $('#tko-kaydet').checked;
      var h = D.ozelTalimat(metin, rol, kay);
      if (!h) { App().toast('Talimatı yazın.', 'err'); $('#tko-metin').focus(); return; }
      var s0 = kay && D.sucBul(sucIdler(d)[0]);
      if (s0 && !s0.talimatlar.some(function (x) { return x.h === h.id; })) { s0.talimatlar.push({ h: h.id, on: false }); App().saveSettings(); }
      var r = W.rows.filter(function (x) { return x.h.id === h.id; })[0];
      if (!r) { r = { h: h, sik: false, on: false, metin: h.metin, sablon: h.metin, kisiler: [], ek: true }; W.rows.push(r); }
      isaretle(r, true);
      $('#tko-metin').value = ''; $('#tko-metin').focus();
      App().toast('Talimat listeye eklendi ve işaretlendi.', 'ok');
    }
  }
})(window);
