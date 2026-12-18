/* Tahkikat Asistanı — arayüz mantığı */
(function () {
  'use strict';
  var T = window.T, U = T.U, S = T.Store, D = T.Docs;
  var App = T.App = {};
  var esc = U.esc;
  function $(s, el) { return (el || document).querySelector(s); }
  function $$(s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); }
  var main = $('#main');
  var cur = null;          /* açık kayıt */
  var curTab = 'all';      /* önizleme sekmesi */
  var view = '';
  var showAllDoktor = false;

  var SUCLAR = ['Dolandırıcılık', 'Nitelikli Dolandırıcılık', 'Hırsızlık', 'Nitelikli Hırsızlık', 'Kasten Yaralama', 'Tehdit', 'Hakaret', 'Mala Zarar Verme',
    'Yağma', 'Güveni Kötüye Kullanma', 'Konut Dokunulmazlığını İhlal', 'Kişiyi Hürriyetinden Yoksun Kılma', 'Uyuşturucu veya Uyarıcı Madde Kullanma',
    'Uyuşturucu veya Uyarıcı Madde Ticareti', 'Resmi Belgede Sahtecilik', 'Özel Belgede Sahtecilik', 'Banka veya Kredi Kartlarının Kötüye Kullanılması',
    'Karşılıksız Yararlanma', 'Görevi Yaptırmamak İçin Direnme', 'Trafik Güvenliğini Tehlikeye Sokma', '6136 Sayılı Kanuna Muhalefet',
    'Askeri Ceza Kanununa Muhalefet', 'Nafaka Yükümlülüğünün İhlali', 'Koruma Kararına Aykırılık', 'Cinsel Taciz', 'Cinsel Saldırı', 'Kaçakçılık',
    'Bilişim Sistemine Girme', 'Hileli İflas', 'Kamu Malına Zarar Verme', 'Silahla Tehdit', 'Kasten Öldürmeye Teşebbüs'];
  var ALT_BIRIM = ['İlamat ve İnfaz Bürosuna', 'Soruşturma Bürosuna', 'Muhabere Bürosuna', 'Yakalama Bürosuna'];

  /* ---------- Ortak arayüz parçaları ---------- */
  App.toast = function (msg, kind) {
    var t = document.createElement('div');
    t.className = 'toast ' + (kind || '');
    t.textContent = msg;
    $('#toasts').appendChild(t);
    setTimeout(function () { t.remove(); }, kind === 'err' ? 6000 : 3000);
  };
  function modal(html, mount, noFocus) {
    /* Her pencere yeni bir kartla açılır; önceki pencerelerin olay dinleyicileri taşınmaz */
    var eski = $('#modal-card'); eski.replaceWith(eski.cloneNode(false));
    $('#modal-card').innerHTML = html;
    $('#modal').hidden = false;
    $('#modal-card').scrollTop = 0;
    if (mount) mount($('#modal-card'));
    var f = !noFocus && $('#modal-card input, #modal-card textarea, #modal-card select');
    if (f) setTimeout(function () { f.focus(); }, 30);
  }
  var modalSticky = false;
  function closeModal() { if (modalSticky) return; $('#modal').hidden = true; $('#modal-card').innerHTML = ''; }
  $('#modal').addEventListener('mousedown', function (e) { if (e.target.id === 'modal') closeModal(); });
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    if (!$('#modal').hidden) closeModal();
    else if (document.body.classList.contains('nav-open')) setNavOpen(false);
  });
  function confirmBox(title, msg, okText, danger) {
    return new Promise(function (res) {
      modal('<h2>' + esc(title) + '</h2><div class="mbody">' + msg + '</div><div class="mfoot"><button class="btn" data-x="0">Vazgeç</button><button class="btn ' + (danger ? 'danger solid' : 'primary') + '" data-x="1">' + esc(okText || 'Tamam') + '</button></div>', function (el) {
        el.addEventListener('click', function (e) { var b = e.target.closest('[data-x]'); if (!b) return; closeModal(); res(b.dataset.x === '1'); });
      });
    });
  }
  function download(data, name, mime) {
    var blob = data instanceof Blob ? data : new Blob([data], { type: mime });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a'); a.href = url; a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
  }
  function fileSafe(s) { return String(s).replace(/[\\\/:*?"<>|]+/g, '-').replace(/\s+/g, ' ').trim().slice(0, 120); }
  function st() { return S.data.settings; }
  var saveSettings = U.debounce(function () { S.save(); }, 400);

  /* ---------- Gezinme ---------- */
  function setNav(v) {
    $$('.nav-btn').forEach(function (b) { b.classList.toggle('active', b.dataset.nav === v); });
  }
  function go(v, arg) {
    if (pendingCase) flushSave();
    flushNot(); if (T.Ifade) T.Ifade.flush(); if (T.Dosya) T.Dosya.flush(); if (T.Olay) T.Olay.flush();
    var NAV_ES = { 'yeni-olay': 'ana', olay: 'ana', 'bilgi-notu': 'bilgi-notlari', 'bilgi-sihirbaz': 'bilgi-notlari', ifade: 'ifadeler', 'kontrol-suc': 'kontrol', dosya: 'dosyalar' };
    view = v; setNav(NAV_ES[v] || v);
    if (v !== 'duzenle' && v !== 'yeni-taahhut' && v !== 'yeni-mevcutlu' && v !== 'yeni-sucustu') cur = null;
    (VIEWS[v] || VIEWS.kayitlar)(arg);
    main.scrollTop = 0; window.scrollTo(0, 0);
    updateBadge();
  }
  App.go = go;
  $('#nav').addEventListener('click', function (e) {
    var b = e.target.closest('[data-nav]'); if (b) { setNavOpen(false); go(b.dataset.nav); }
  });
  /* Telefonda menü soldan açılan çekmece olarak gösterilir */
  function setNavOpen(on) {
    document.body.classList.toggle('nav-open', on);
    $('#btn-menu').setAttribute('aria-expanded', on ? 'true' : 'false');
  }
  $('#btn-menu').addEventListener('click', function () { setNavOpen(!document.body.classList.contains('nav-open')); });
  $('#nav-scrim').addEventListener('click', function () { setNavOpen(false); });

  /* ---------- Taahhüt takip rozeti ---------- */
  function takipList() {
    return S.data.cases.filter(function (c) { return c.tur === 'taahhut'; }).map(function (c) {
      var x = D.derive(c);
      return { c: c, x: x, kalan: x.sonGun ? U.daysUntil(x.sonGun) : null };
    });
  }
  function updateBadge() {
    var n = takipList().filter(function (r) { return r.c.taahhut.takip === 'bekliyor' && r.kalan != null && r.kalan < 0; }).length;
    var b = $('#badge-takip'); b.hidden = !n; b.textContent = n;
    var gz = T.Asistan ? T.Asistan.gozaltilar() : [], gb = $('#badge-gozalti');
    var gzAcil = gz.filter(function (g) { return g.kalan != null && g.kalan < 2 * 3600000; }).length;
    gb.hidden = !gz.length; gb.textContent = gz.length; gb.classList.toggle('warn', !gzAcil);
    $('#menu-dot').hidden = !(n || gzAcil);
    $('#nav-foot').innerHTML = S.data.cases.length + ' kayıt · ' + (S.key ? 'şifreli depolama' : 'şifresiz depolama');
    $('#btn-lock').hidden = !S.key;
  }

  /* ---------- Form alanı üreticileri ---------- */
  function val(path) { var v = U.get(cur, path); return v == null ? '' : v; }
  function fi(label, path, o) {
    o = o || {};
    return '<div class="f ' + (o.cls || '') + '"><label>' + label + (o.tag || '') + '</label>' +
      '<input data-p="' + path + '" type="' + (o.type || 'text') + '" value="' + esc(val(path)) + '"' +
      (o.ph ? ' placeholder="' + esc(o.ph) + '"' : '') + (o.list ? ' list="' + o.list + '"' : '') + (o.fmt ? ' data-fmt="' + o.fmt + '"' : '') +
      (o.attrs || '') + ' autocomplete="off">' + (o.hint != null ? '<div class="hint" data-h="' + (o.h || '') + '">' + o.hint + '</div>' : '') + '</div>';
  }
  function fdt(label, path, h) {
    return '<div class="f"><label>' + label + '</label><div class="row"><input data-p="' + path + '" type="datetime-local" value="' + esc(val(path)) + '">' +
      '<button class="btn sm" data-act="now" data-for="' + path + '" title="Şu anki tarih ve saat">Şimdi</button></div><div class="hint" data-h="' + (h || '') + '"></div></div>';
  }
  function fsel(label, path, opts, o) {
    o = o || {};
    var v = String(val(path));
    return '<div class="f ' + (o.cls || '') + '"><label>' + label + '</label><select data-p="' + path + '"' + (o.num ? ' data-num="1"' : '') + '>' +
      opts.map(function (op) { return '<option value="' + esc(op[0]) + '"' + (String(op[0]) === v ? ' selected' : '') + '>' + esc(op[1]) + '</option>'; }).join('') +
      '</select>' + (o.hint ? '<div class="hint" data-h="' + (o.h || '') + '">' + o.hint + '</div>' : '') + '</div>';
  }
  function fta(label, path, o) {
    o = o || {};
    return '<div class="f ' + (o.cls || 'full') + '"><label>' + label + '</label><textarea data-p="' + path + '" rows="' + (o.rows || 3) + '"' + (o.ph ? ' placeholder="' + esc(o.ph) + '"' : '') + '>' + esc(val(path)) + '</textarea>' +
      (o.hint ? '<div class="hint">' + o.hint + '</div>' : '') + '</div>';
  }
  /* Otomatik üretilen, istenirse elle değiştirilebilen metin */
  function fauto(label, path, rows, input) {
    var v = U.get(cur, path), auto = v == null;
    var tag = '<span class="tag ' + (auto ? 'auto' : 'edit') + '" data-tag="' + path + '">' + (auto ? 'Otomatik' : 'Elle düzenlendi') + '</span>' +
      '<button class="linkbtn" data-act="reauto" data-for="' + path + '"' + (auto ? ' hidden' : '') + '>Otomatiğe döndür</button>';
    var ctl = input
      ? '<input data-p="' + path + '" data-auto="1" class="' + (auto ? 'is-auto' : '') + '" value="">'
      : '<textarea data-p="' + path + '" data-auto="1" rows="' + (rows || 4) + '" class="' + (auto ? 'is-auto' : '') + '"></textarea>';
    return '<div class="f full"><label>' + label + ' ' + tag + '</label>' + ctl + '</div>';
  }
  function card(n, title, body, right) {
    return '<section class="card"><h3><span class="num" data-sec="' + n + '">' + n + '</span>' + title + (right ? '<span class="right">' + right + '</span>' : '') + '</h3><div class="body">' + body + '</div></section>';
  }
  /* Kayıttaki imzalar sabit timden farklıysa "Timimi yaz", tim kayıtlı değilse Sabit Bilgiler’e yönlendirir */
  function timDugmesi(pers, attr) {
    if (!S.timVar()) return '<button class="linkbtn" ' + attr + '="sabit">Timimi bir kez kaydet (Sabit Bilgiler)</button>';
    var t = S.timPers(), ayni = ['p1', 'p2', 'p3'].every(function (k) { return (pers[k] || '') === t[k]; });
    return ayni ? '<span class="tag ok">Timiniz</span>' : '<button class="linkbtn" ' + attr + '="timyaz">Timimi yaz</button>';
  }
  App.timDugmesi = timDugmesi;
  /* Kapalı personel kartının başlık satırı: kimin imzalayacağı ve timden mi geldiği */
  function persOzet(pers) {
    var ad = function (id) { var p = id && S.person(id); return p ? p.ad : ''; };
    var adlar = [ad(pers.p1), ad(pers.p2), pers.p3 && pers.p3 !== pers.p2 ? ad(pers.p3) : ''].filter(Boolean);
    if (!pers.p1 || !pers.p2) return '<span class="tag bad">İmza eksik</span>' + (adlar.length ? ' ' + esc(adlar.join(', ')) : '');
    if (!S.timVar()) return esc(adlar.join(', '));
    var t = S.timPers(), ayni = ['p1', 'p2', 'p3'].every(function (k) { return (pers[k] || '') === t[k]; });
    return (ayni ? '<span class="tag ok">Timiniz</span> ' : '<span class="tag warn">Bu kayda özel</span> ') + esc(adlar.join(', '));
  }
  function persOpts(empty) {
    return [['', empty || '— Seçiniz —']].concat(st().personel.map(function (p) { return [p.id, U.trim(p.ad + ' — ' + p.rutbe)]; }));
  }
  function uniq(arr) { var s = {}; return arr.filter(function (v) { v = U.trim(v); if (!v || s[v]) return false; s[v] = 1; return true; }); }
  function datalists() {
    var cs = S.data.cases;
    var dl = function (id, arr) { return '<datalist id="' + id + '">' + uniq(arr).map(function (v) { return '<option value="' + esc(v) + '">'; }).join('') + '</datalist>'; };
    return dl('dl-mahkeme', cs.map(function (c) { return c.emir.mahkeme; })) +
      dl('dl-suc', cs.map(function (c) { return c.emir.suc; }).concat(SUCLAR)) +
      dl('dl-yer', cs.map(function (c) { return c.olay.yer; })) +
      dl('dl-savci', st().savcilar.map(function (s) { return s.ad; }).concat(cs.map(function (c) { return c.savci.ad; }))) +
      dl('dl-savciyer', [st().varsayilan.savcilikYeri, st().birim.ilce].concat(st().savcilar.map(function (s) { return s.yer; }), cs.map(function (c) { return c.savci.yer; }))) +
      dl('dl-alt', ALT_BIRIM) +
      dl('dl-yakinlik', ['Babası', 'Annesi', 'Eşi', 'Kardeşi', 'Oğlu', 'Kızı', 'Akrabası', 'Arkadaşı', 'Avukatı']);
  }

  /* ---------- Düzenleyici ---------- */
  var mobView = 'form';    /* telefonda: 'form' veya 'prev' (önizleme) */
  function openCase(c) {
    if (pendingCase && pendingCase !== c) flushSave();
    cur = c; curTab = 'all'; mobView = 'form';
    renderEditor();
    window.scrollTo(0, 0);
  }
  function isSaved(c) { return S.data.cases.some(function (x) { return x.id === c.id; }); }
  /* Kaydetme: değişen kayıt ayrıca tutulur; sayfa/kayıt değişince bekleyen kayıt hemen yazılır (veri kaybı olmasın) */
  var pendingCase = null, pendingTimer = null;
  function flushSave() {
    clearTimeout(pendingTimer); pendingTimer = null;
    var c = pendingCase; pendingCase = null;
    if (!c) return Promise.resolve();
    return S.upsertCase(c).then(function () {
      var m = $('#ed-meta'); if (m && cur === c) m.textContent = 'Otomatik kaydedildi · ' + U.t(U.now());
      updateBadge();
    });
  }
  function saveCase() {
    if (!cur) return;
    pendingCase = cur;
    clearTimeout(pendingTimer); pendingTimer = setTimeout(flushSave, 500);
  }
  window.addEventListener('beforeunload', function () { if (pendingCase) flushSave(); });
  window.addEventListener('pagehide', function () { if (pendingCase) flushSave(); });
  var refreshPreview = U.debounce(function () { renderPreview(); }, 220);

  /* Evrak listesi (mağdur adı girilince mağdur istem yazısı kendiliğinden eklendiği için ayrıca yenilenir) */
  function docListHtml(c) {
    var set = c.belgeler || D.varsayilanSet(c);
    return D.uygun(c).map(function (d) {
      var on = !!set[d.id];
      return '<div class="di' + (on ? '' : ' off') + '"><label class="chk"><input type="checkbox" data-doc="' + d.id + '"' + (on ? ' checked' : '') + '> ' + esc(d.ad) + '</label>' +
        '<input type="number" min="1" max="9" data-copy="' + d.id + '" value="' + (c.nusha[d.id] || 1) + '" title="Yazdırılacak nüsha"></div>';
    }).join('');
  }
  function doktorKutular(secim, attr, hepsi, yalniz) {
    var sel = (secim || []).map(String);
    return D.DOKTOR.filter(function (it) { return hepsi || yalniz.indexOf(it[0]) >= 0; }).map(function (it) {
      return it[0] === '4' || it[0] === '5' ? '<div class="hint" style="margin-top:4px"><b>' + esc(it[1] + ' ' + it[2]) + '</b></div>' :
        '<label class="chk" style="' + (it[0].length > 1 && /[a-e]$/.test(it[0]) ? 'margin-left:18px' : '') + '"><input type="checkbox" ' + attr + '="' + it[0] + '"' + (sel.indexOf(it[0]) >= 0 ? ' checked' : '') + '> ' + esc(it[1] + ' ' + it[2]) + '</label>';
    }).join('');
  }
  function bagliIfadeHtml(c) {
    var L = D.bagliIfadeler(c);
    return L.length ? 'Ek listesine kendiliğinden girer: ' + L.map(function (f) { return '<b>' + esc(T.Ifade.TUR[f.tur].ad + ': ' + (T.Ifade.kisiAd(f) || '(isimsiz)')) + '</b>'; }).join(', ') + '.'
      : 'Henüz yok. İfade ekranında “Evrak dosyası” olarak bu kaydı seçerseniz ya da kimliği bu kayıttan alırsanız ek listesine kendiliğinden girer.';
  }
  var SONUC = [['B', 'Savcılığa mevcutlu sevk'], ['A', 'Gözaltından serbest'], ['yok', 'Gözaltına alınmadı'], ['C', 'Diğer']];

  function renderEditor() {
    var c = cur, tah = c.tur === 'taahhut', suc = D.sucustu(c), gzs = D.gozaltisiz(c);
    var title = suc ? 'Suçüstü Yakalama Evrakı' : tah ? 'Taahhütle Serbest Bırakma (CMK 94/3)' : 'Mevcutlu Sevk / Gözaltı Evrakı';
    var n = 0;
    var html = '<div class="editor" data-mob="' + mobView + '">' +
      '<div class="ed-switch"><button type="button" data-mv="form" class="' + (mobView === 'form' ? 'on' : '') + '">Form</button>' +
      '<button type="button" data-mv="prev" class="' + (mobView === 'prev' ? 'on' : '') + '">Önizleme <span class="cnt" id="mv-cnt" hidden></span></button></div>' +
      '<div class="form-col" id="form">' + datalists() +
      '<div class="ed-head"><h1>' + title + '</h1>' +
      '<div class="seg" id="neden-seg" title="Şahıs neden yakalandı?"><button data-act="neden" data-v="emir" class="' + (!suc ? 'on' : '') + '">Aranan şahıs</button><button data-act="neden" data-v="sucustu" class="' + (suc ? 'on' : '') + '">Suçüstü</button></div>' +
      (suc ? '' : '<div class="seg" id="tur-seg"><button data-act="tur" data-v="taahhut" class="' + (tah ? 'on' : '') + '">Taahhüt</button><button data-act="tur" data-v="mevcutlu" class="' + (!tah ? 'on' : '') + '">Mevcutlu</button></div>') + '</div>' +
      '<div class="ed-head"><button class="btn blue" data-act="parse">' + (suc ? 'KPS metni yapıştır → Kimliği doldur' : 'UYAP / KPS metni yapıştır → Otomatik doldur') + '</button><button class="btn sm" data-act="bilgi" title="Bu yakalama için WhatsApp’a gönderilecek bilgi notu">Bilgi Notu</button>' + (isSaved(c) ? '<button class="btn sm" data-act="ayniolay" title="Aynı olayda yakalanan başka bir şahıs için yeni evrak (olay, savcı ve personel bilgileri kopyalanır)">+ Bu olayda başka şahıs</button>' : '') + '<span class="meta" id="ed-meta">' + (isSaved(c) ? 'Kayıtlı · ' + U.dt(c.guncelleme) : 'Henüz kaydedilmedi (ilk girişte otomatik kaydedilir)') + '</span></div>';

    html += card(++n, suc ? 'Şüpheli' : 'Yakalanan Şahıs', '<div class="grid">' +
      fi('T.C. Kimlik No', 'kisi.tc', { attrs: ' inputmode="numeric" maxlength="11"', tag: ' <span data-tag="tc"></span>' }) +
      fi('Adı Soyadı', 'kisi.ad', { fmt: 'name', ph: 'Ahmet YILMAZ' }) +
      '<div class="full" id="tc-match"></div>' +
      fi('Baba Adı', 'kisi.baba', { fmt: 'title' }) + fi('Anne Adı', 'kisi.anne', { fmt: 'title' }) +
      fi('Doğum Yeri', 'kisi.dogumYeri', { fmt: 'title' }) + fi('Doğum Tarihi', 'kisi.dogumTarihi', { ph: 'gg.aa.yyyy', fmt: 'date' }) +
      fi('Nüfusa Kayıtlı Olduğu Yer', 'kisi.nufus', { cls: 'full', ph: 'Antalya - Kemer - Yeşilköy' }) +
      fi('Adres', 'kisi.adres', { cls: 'full' }) + fi('Telefon', 'kisi.telefon', { ph: '05xx xxx xx xx', fmt: 'tel' }) +
      '</div>');

    if (suc) {
      html += card(++n, 'Suç ve Olay', '<div class="grid">' +
        fi('Suç', 'emir.suc', { list: 'dl-suc', ph: 'Kasten Yaralama' }) +
        fi('Soruşturma No (varsa)', 'emir.dosya', { ph: '2026/1234' }) +
        fdt('Olay / ihbar saati', 'olay.olayZamani', 'olayz') + '<div></div>' +
        fta('Olayın kısa anlatımı (özete, yakalama tutanağına ve üst yazıya girer)', 'olay.anlatim', { rows: 3, ph: 'Ör. şahıslar arasında çıkan tartışmanın kavgaya dönüşmesi sonucu Mehmet KAYA isimli şahsın bıçakla yaralandığı',
          hint: '“…yaralandığı” gibi bitirirseniz cümle “…tespit edilmiş, olayla ilgili … şüpheli … suçüstü yakalanmıştır” diye devam eder.' }) +
        '<div class="f full sub-h"><b>Mağdur / müşteki</b> <span class="hint">(isteğe bağlı: adı yazılınca mağdurun adli muayene istem yazısı hazırlanır, ifadesinde kimlik buradan gelir)</span>' +
        '<div style="margin-top:8px"><button type="button" class="btn sm blue" data-act="mkps">KPS metninden doldur</button></div></div>' +
        fi('Adı Soyadı', 'magdur.ad', { fmt: 'name', ph: 'Mehmet KAYA' }) +
        fi('T.C. Kimlik No', 'magdur.tc', { attrs: ' inputmode="numeric" maxlength="11"', tag: ' <span data-tag="mtc"></span>' }) +
        fi('Baba Adı', 'magdur.baba', { fmt: 'title' }) + fi('Anne Adı', 'magdur.anne', { fmt: 'title' }) +
        fi('Telefon', 'magdur.telefon', { ph: '05xx xxx xx xx', fmt: 'tel' }) + '<div></div>' +
        '<details class="f full mdk"' + (c.magdur.dogumYeri || c.magdur.dogumTarihi || c.magdur.nufus || c.magdur.adres ? ' open' : '') + '><summary>Doğum, nüfus ve adres (ifadeye geçer)</summary><div class="grid">' +
        fi('Doğum Yeri', 'magdur.dogumYeri', { fmt: 'title' }) + fi('Doğum Tarihi', 'magdur.dogumTarihi', { ph: 'gg.aa.yyyy', fmt: 'date' }) +
        fi('Nüfusa Kayıtlı Olduğu Yer', 'magdur.nufus', { cls: 'full', ph: 'Antalya - Kaş - Andifli' }) + fi('Adres', 'magdur.adres', { cls: 'full' }) + '</div></details>' +
        '<details class="f full mdk" id="mdk-madde"><summary>Mağdurdan istenecek muayene maddeleri (' + (c.magdur.doktor || []).length + ' seçili)</summary>' +
        doktorKutular(c.magdur.doktor, 'data-mdoktor', true) + fi('Diğer istem', 'magdur.doktorDiger', { cls: 'full' }) + '</details>' +
        '</div>');
    } else {
      html += card(++n, 'Yakalama Emri (UYAP)', '<div class="grid">' +
        fi('Karar Veren Mahkeme / Birim', 'emir.mahkeme', { cls: 'full', list: 'dl-mahkeme', ph: 'Ankara 1. Sulh Ceza Hakimliği' }) +
        fi('Dosya / Karar No', 'emir.dosya', { ph: '2026/1234' }) +
        fi('Suç', 'emir.suc', { list: 'dl-suc', ph: 'Dolandırıcılık' }) +
        (tah ? '<label class="chk full"><input type="checkbox" data-p="emir.ifade"' + (c.emir.ifade ? ' checked' : '') + '> Yakalama emri ifade alınması amacıyla düzenlenmiş (CMK 94/3 şartı)</label>' : '') +
        '</div>');
    }

    var FA = suc ? D.FAALIYET_S_AD : D.FAALIYET_AD;
    html += card(++n, 'Olay', '<div class="grid">' +
      fdt('Yakalama Tarih ve Saati', 'olay.yakalama', 'yakalama') +
      fi(suc ? 'Olay / Yakalama Yeri' : 'Yakalandığı Yer', 'olay.yer', { list: 'dl-yer', ph: suc ? 'Andifli Mahallesi' : 'Yeşilköy Mahallesi' }) +
      fsel(suc ? 'Nasıl müdahale edildi?' : 'Faaliyet', 'olay.faaliyet', Object.keys(FA).map(function (k) { return [k, FA[k]]; })) +
      fsel('Yakalama Şekli', 'olay.sekil', [['Mukavemetsiz', 'Mukavemetsiz'], ['Mukavemetli', 'Mukavemetli']]) +
      fauto('Olay Özeti (tutanak ve üst yazıda kullanılır)', 'olay.ozet', 4) +
      fta('Üst Aramada Alınan Eşyalar (her satıra bir kalem)', 'gozalti.esya', { rows: 3, ph: '1 Adet siyah renkli cep telefonu\n1 Adet cüzdan', hint: 'Boş bırakılırsa Üst Arama Tutanağına “herhangi bir eşyaya rastlanmamıştır” yazılır.' }) +
      '</div>');

    html += card(++n, 'Nöbetçi Cumhuriyet Savcısı ile Görüşme', '<div class="grid">' +
      fi('Savcının Adı Soyadı', 'savci.ad', { list: 'dl-savci', fmt: 'name', ph: 'Ayşe KAYA' }) +
      fi('Savcılık Yeri (ilçe)', 'savci.yer', { list: 'dl-savciyer', fmt: 'title', ph: 'Kemer' }) +
      fdt('Görüşme Tarih ve Saati', 'savci.gorusme', 'gorusme') + '<div></div>' +
      fauto('Alınan Emir ve Talimatlar (her satır bir madde)', 'savci.talimat', 3) +
      '</div>');

    /* İmzalar Sabit Bilgiler’deki timden gelir: kapalı tek satır, dokununca açılır. Tim yoksa veya imza eksikse açık gelir. */
    var pAcik = !S.timVar() || !c.pers.p1 || !c.pers.p2;
    html += '<details class="card pk"' + (pAcik ? ' open' : '') + '><summary><span class="num" data-sec="' + (++n) + '">' + n + '</span>Görevli Personel<span class="pk-ozet" id="pk-ozet">' + persOzet(c.pers) + '</span><span class="pk-ac">Değiştir</span></summary><div class="body"><div class="grid g3">' +
      fsel('Düzenleyen (1. imza)', 'pers.p1', persOpts()) +
      fsel('2. İmza', 'pers.p2', persOpts()) +
      fsel('Hazır Bulunan (isteğe bağlı)', 'pers.p3', persOpts('— 2. imza ile aynı —')) +
      '</div><div class="row" style="margin-top:8px;gap:6px 14px;flex-wrap:wrap"><span id="tim-dg">' + timDugmesi(c.pers, 'data-act') + '</span><button class="linkbtn" data-act="addpers">+ Listeye yeni personel ekle</button></div></div></details>';

    if (suc) {
      html += card(++n, 'Olay Yeri ve El Koyma', '<div class="grid">' +
        fta('Olay yerinde yapılan tespitler', 'elkoyma.tespit', { rows: 3, ph: 'Ör. kafenin önündeki kaldırımda kan lekeleri ve kırık cam parçaları bulunduğu, olay yerinin herkese açık olduğu, kafenin girişinde olay yerini gören güvenlik kamerası bulunduğu görülmüştür' }) +
        fta('El konulan eşya / deliller (her satıra bir kalem)', 'elkoyma.esya', { rows: 3, ph: '1 Adet kırık bira şişesi (kan izli, naylon poşete konuldu)\n1 Adet kanlı peçete',
          hint: 'Yazılınca “Olay Yeri Tespit ve El Koyma Tutanağı” hazırlanır ve savcı talimatına el koyma maddesi eklenir. Hâkim kararı olmadan yapılan el koyma 24 saat içinde hâkim onayına sunulur (CMK 127/3).' }) +
        fdt('El koyma tarih ve saati', 'elkoyma.zaman', 'elz') + '<div></div>' +
        fi('Hazır bulunan (isteğe bağlı)', 'elkoyma.hazirAd', { fmt: 'name', ph: 'Ör. işyeri sahibi Ahmet ÇELİK' }) + fi('Sıfatı', 'elkoyma.hazirSifat', { ph: 'İşyeri Sahibi' }) +
        '</div>');
    }
    if (tah) {
      html += card(++n, 'Taahhüt', '<div class="grid g3">' +
        fi('Taahhüt Süresi (gün)', 'taahhut.gun', { type: 'number', attrs: ' min="1" max="30"' }) +
        fsel('Gün Türü', 'taahhut.gunTuru', [['is', 'İş günü'], ['takvim', 'Takvim günü']]) +
        fi('Müracaat Edeceği Yer', 'taahhut.yer', { ph: '', h: 'muracaat', hint: '' }) +
        '</div><div class="grid" style="margin-top:10px">' + fdt('Serbest Bırakılma Tarih ve Saati', 'taahhut.serbest', 'serbest') +
        '<div class="f"><label>Son Müracaat Günü</label><div class="calc" data-h="songun"></div></div></div>');
    } else {
      var so = D.sonuc(c);
      var sonSeg = '<div class="f full"><label>Savcının talimatı (sonuç)</label><div class="seg sonuc-seg" id="sonuc-seg">' +
        SONUC.filter(function (s) { return suc || s[0] !== 'yok'; }).map(function (s) { return '<button type="button" data-act="sonuc" data-v="' + s[0] + '" class="' + (so === s[0] ? 'on' : '') + '">' + s[1] + '</button>'; }).join('') + '</div>' +
        '<div class="hint">' + (so === 'yok' ? 'Gözaltı yok: gözaltı takibi ve sevk tutanağı çıkmaz; talimat ve üst yazı “ifadesi alınarak serbest bırakıldı, evrak ikmalen” olarak yazılır.' : so === 'A' ? 'Sevk / Serbest Bırakma Tutanağında “A) Karakoldan serbest bırakma” işaretlenir.' : so === 'C' ? 'Sevk / Serbest Bırakma Tutanağında “C) Diğer” satırına açıklamayı yazın.' : 'Sevk / Serbest Bırakma Tutanağında “B) Cumhuriyet Başsavcılığına sevk” işaretlenir.') + '</div></div>';
      html += card(++n, gzs ? 'Serbest Bırakma ve Adli Muayene' : 'Gözaltı ve Sevk', '<div class="grid">' + sonSeg +
        (gzs ? '' : fdt('Gözaltına Alınma', 'gozalti.giris', 'giris') + fdt('Gözaltından Çıkış', 'gozalti.cikis', 'cikis')) +
        (so === 'C' ? fi('Diğer: açıklama', 'gozalti.sekilDiger', { cls: 'full' }) : '') +
        fi('Haber Verilen Yakını' + (gzs ? ' (isteğe bağlı)' : ''), 'gozalti.yakinAd', { fmt: 'name', ph: 'Mehmet YILMAZ' }) +
        '<div class="grid" style="gap:10px">' + fi('Yakınlığı', 'gozalti.yakinlik', { list: 'dl-yakinlik', ph: 'Babası' }) + fi('Telefonu', 'gozalti.yakinTel', { fmt: 'tel' }) + '</div>' +
        fdt('Yakınına Haber Verme', 'gozalti.haber', 'haber') + '<div></div>' +
        fi('Raporu Veren Makam (hastane)', 'gozalti.rapor', { h: 'hastane', hint: '' }) + (gzs ? '<div></div>' : fi('Rapor Tarihi ve Numarası', 'gozalti.raporNo')) +
        '<div class="f full"><label>' + (suc ? 'Şüpheliden istenecek' : 'Adli Doktor Raporu İstem') + ' Maddeleri <button class="linkbtn" data-act="alldoktor">' + (showAllDoktor ? 'Yalnız sık kullanılanlar' : 'Tüm maddeleri göster (yaralama vb.)') + '</button></label>' +
        doktorKutular(c.gozalti.doktor, 'data-doktor', showAllDoktor, ['6', '7', '8', '9', '10']) + '</div>' +
        fi('Doktor raporu: diğer istem', 'gozalti.doktorDiger', { cls: 'full' }) +
        '</div>');
    }

    html += card(++n, 'Üst Yazı', '<div class="grid">' +
      '<div class="f"><label>Yazı Tarihi</label><input type="date" data-p="ust.tarih" value="' + esc(c.ust.tarih ? c.ust.tarih.slice(0, 10) : '') + '"><div class="hint" data-h="usttarih"></div></div>' +
      fi('Alt Birim (isteğe bağlı)', 'ust.alt', { list: 'dl-alt', ph: 'İlamat ve İnfaz Bürosuna' }) +
      fauto('Muhatap', 'ust.muhatap', 1, true) +
      fauto('Konu', 'ust.konu', 1, true) +
      fauto('Yazı Metni', 'ust.metin', 5) +
      '<div class="f full"><label>Bu kayda bağlı ifadeler</label><div class="hint" id="bagli-ifadeler">' + bagliIfadeHtml(c) + '</div></div>' +
      fta('Ek Belgeler (seçili evraklara ek olarak; “Belge adı|sayfa”)', 'ust.ekler', { rows: 3, hint: 'Seçtiğiniz evraklar ve bu kayda bağlı ifadeler Ek listesine kendiliğinden eklenir. Buraya yalnız KPS çıktısı, rapor gibi dışarıdan eklenecekleri yazın.' }) +
      '</div>');

    html += card(++n, 'Evraklar ve Nüsha Sayısı', '<div class="doclist" id="doclist">' + docListHtml(c) + '</div><div class="hint" style="margin-top:6px">Nüsha sayısı yalnız yazdırmada ve “Tümünü Word” çıktısında kullanılır.</div>');

    html += '<div class="row ed-actions" style="gap:8px;margin-top:6px"><button class="btn primary" data-act="printall">Tümünü Yazdır</button><button class="btn" data-act="wordall">Tümünü Word İndir</button>' +
      '<span style="flex:1"></span><button class="btn danger" data-act="delete">Kaydı Sil</button></div>';
    html += '</div>';

    html += '<div class="prev-col"><div class="prev-bar"><button class="btn primary" data-act="printall" title="Ctrl+P">Tümünü Yazdır</button><button class="btn" data-act="wordall">Tümünü Word</button>' +
      '<span class="spacer"></span><button class="btn sm" data-act="printone">Bu belgeyi yazdır</button><button class="btn sm" data-act="wordone">Bu belgeyi Word</button></div>' +
      '<div class="issues" id="issues"></div><div class="tabs" id="tabs"></div><div class="prev-scroll" id="prev-scroll"><div class="prev-pages" id="prev"></div></div></div></div>';

    var sc = $('#form') ? $('#form').scrollTop : 0;
    main.innerHTML = html;
    $('#form').scrollTop = sc;
    bindEditor();
    refreshDerived();
    renderPreview();
  }

  /* Türetilmiş ipuçları, otomatik metinler, uyarılar */
  function refreshDerived() {
    if (!cur) return;
    var x = D.derive(cur), c = cur;
    var hint = function (k, h) { var el = $('[data-h="' + k + '"]'); if (el) el.innerHTML = h; };
    /* Mesai içi/dışı yalnız CMK 94/3 (taahhüt) için önemlidir */
    hint('yakalama', x.offHours == null || x.sucustu ? (x.yakalama ? esc(U.dDay(x.yakalama)) : '') : x.offHours ? '<span class="tag ok">Mesai dışı</span> ' + esc(U.dDay(x.yakalama)) : '<span class="tag bad">Mesai içi</span> ' + esc(U.dDay(x.yakalama)));
    hint('gorusme', c.savci.gorusme ? '' : x.gorusme ? 'Boş bırakılırsa: <b>' + U.dt(x.gorusme, ' ') + '</b> (yakalama + 15 dk)' : 'Boş bırakılırsa yakalama + 15 dk');
    hint('serbest', c.taahhut.serbest ? '' : x.serbest ? 'Boş bırakılırsa: <b>' + U.dt(x.serbest, ' ') + '</b> (görüşme + 20 dk)' : 'Boş bırakılırsa görüşme + 20 dk');
    hint('giris', c.gozalti.giris ? '' : x.giris ? 'Boş bırakılırsa: <b>' + U.dt(x.giris, ' ') + '</b> (görüşme saati)' : '');
    hint('elz', c.elkoyma && c.elkoyma.zaman ? '' : x.yakalama ? 'Boş bırakılırsa: <b>' + U.dt(x.yakalama, ' ') + '</b> (yakalama saati)' : '');
    hint('olayz', c.olay.olayZamani ? (x.yakAyri ? 'Metinlerde olay bu saatle, yakalama ayrıca kendi saatiyle yazılır.' : '') : 'Boş bırakılırsa yakalama saati kullanılır. İhbar/olay yakalamadan önceyse girin.');
    hint('cikis', x.gozaltiSaat != null ? 'Gözaltı süresi: <b>' + x.gozaltiSaat.toFixed(1).replace('.', ',') + ' saat</b>' : '');
    hint('haber', c.gozalti.haber ? '' : x.haber ? 'Boş bırakılırsa: <b>' + U.dt(x.haber, ' ') + '</b>' : '');
    hint('usttarih', c.ust.tarih ? '' : 'Boş bırakılırsa: <b>' + U.dLong(x.ustTarih) + '</b>');
    var mur = $('[data-p="taahhut.yer"]'); if (mur) mur.placeholder = x.savcilik;
    var hs = $('[data-p="gozalti.rapor"]'); if (hs) hs.placeholder = st().varsayilan.hastane || 'Devlet Hastanesi';
    var sg = $('[data-h="songun"]');
    if (sg) {
      if (x.sonGun) {
        var sd = U.parse(x.sonGun), kalan = U.daysUntil(x.sonGun);
        var tatil = [];
        var d0 = U.parse(x.serbest); d0 = new Date(d0.getFullYear(), d0.getMonth(), d0.getDate());
        for (var d = new Date(d0); d <= sd; d.setDate(d.getDate() + 1)) { var hn = U.holidayName(d, x.hol); if (hn && d > d0) tatil.push(U.d(U.toLocal(d)) + ' ' + hn); }
        sg.innerHTML = '<strong>' + U.d(x.sonGun) + ' ' + U.GUNLER[sd.getDay()] + '</strong> mesai bitimine (' + esc(x.mesaiBit) + ') kadar' +
          '<div class="hint">' + x.gun + ' ' + (x.isGunu ? 'iş günü' : 'takvim günü') + '; serbest bırakıldığı günün ertesinden itibaren sayıldı.' +
          (tatil.length ? ' Atlanan tatil: ' + esc(tatil.join(', ')) + '.' : '') + (kalan != null ? ' <b>' + (kalan < 0 ? Math.abs(kalan) + ' gün geçti' : kalan === 0 ? 'Bugün son gün' : kalan + ' gün kaldı') + '</b>' : '') + '</div>';
      } else sg.innerHTML = '<span class="hint">Serbest bırakılma / yakalama saati girilince hesaplanır.</span>';
    }
    /* T.C. durumu */
    var tg = $('[data-tag="tc"]');
    if (tg) {
      var tc = c.kisi.tc;
      tg.innerHTML = !tc ? '' : U.tcValid(tc) ? '<span class="tag ok">Geçerli</span>' : '<span class="tag bad">' + (tc.length < 11 ? tc.length + '/11' : 'Geçersiz') + '</span>';
    }
    var mt = $('[data-tag="mtc"]');
    if (mt) { var mtc = c.magdur.tc; mt.innerHTML = !mtc ? '' : U.tcValid(mtc) ? '<span class="tag ok">Geçerli</span>' : '<span class="tag bad">' + (mtc.length < 11 ? mtc.length + '/11' : 'Geçersiz') + '</span>'; }
    var tm = $('#tc-match');
    if (tm) {
      var prev = U.tcValid(c.kisi.tc) ? S.data.cases.filter(function (o) { return o.id !== c.id && o.kisi.tc === c.kisi.tc; }) : [];
      tm.innerHTML = prev.length ? '<div class="match"><span>Bu T.C. ile <b>' + prev.length + '</b> önceki kayıt var (son: ' + esc(U.d(prev[prev.length - 1].olay.yakalama) || '-') + ', ' + esc(prev[prev.length - 1].emir.suc || '-') + ').</span>' +
        '<button class="btn sm" data-act="copykisi" data-id="' + prev[prev.length - 1].id + '">Kimlik bilgilerini getir</button></div>' : '';
    }
    /* Otomatik metin alanları */
    $$('[data-auto]').forEach(function (el) {
      var p = el.dataset.p, v = U.get(cur, p);
      var autoVal = p === 'olay.ozet' ? x.ozet : p === 'savci.talimat' ? x.talimat.join('\n') : p === 'ust.konu' ? x.konu : p === 'ust.muhatap' ? x.muhatap : p === 'ust.metin' ? x.ustMetin : '';
      if (v == null) {
        if (document.activeElement !== el) el.value = autoVal;
        el.classList.add('is-auto');
      } else { if (document.activeElement !== el && el.value !== v) el.value = v; el.classList.remove('is-auto'); }
      var tag = $('[data-tag="' + p + '"]');
      if (tag) { tag.className = 'tag ' + (v == null ? 'auto' : 'edit'); tag.textContent = v == null ? 'Otomatik' : 'Elle düzenlendi'; }
      var rb = $('[data-act="reauto"][data-for="' + p + '"]'); if (rb) rb.hidden = v == null;
    });
    renderIssues(x);
  }

  function validate(x) {
    var c = cur, out = [], b = st().birim;
    function add(l, m) { out.push([l, m]); }
    if (!b.karakolUzun || !b.kaymakamlik || !st().komutan.ad) add('warn', 'Birim/komutan bilgileri eksik. “Sabit Bilgiler” sayfasından bir kez doldurun.');
    if (!c.kisi.tc) add('err', 'T.C. Kimlik No girilmedi.');
    else if (!U.tcValid(c.kisi.tc)) add('err', 'T.C. Kimlik No geçersiz görünüyor (kontrol hanesi tutmuyor).');
    if (!U.trim(c.kisi.ad)) add('err', 'Şahsın adı soyadı girilmedi.');
    if (!c.olay.yakalama) add('err', 'Yakalama tarih ve saati girilmedi.');
    if (x.sucustu) {
      if (!U.trim(c.emir.suc)) add('err', 'Suç girilmedi; yakalama tutanağı, haklar formu ve üst yazıda kullanılır.');
      if (!x.anlatim && c.olay.ozet == null) add('info', 'Olayın kısa anlatımını yazarsanız özet, yakalama tutanağı ve üst yazı olayı da anlatır.');
      if (U.trim(c.magdur.tc) && !U.tcValid(c.magdur.tc)) add('warn', 'Mağdurun T.C. Kimlik No’su geçersiz görünüyor.');
      if (c.olay.olayZamani && c.olay.yakalama && c.olay.olayZamani > c.olay.yakalama) add('warn', 'Olay / ihbar saati yakalama saatinden sonra görünüyor.');
      var elSecili = D.selected(c).some(function (d) { return d.id === 'elkoyma'; });
      if (elSecili && !U.trim(c.elkoyma.esya) && !U.trim(c.elkoyma.tespit)) add('warn', 'Olay Yeri Tespit ve El Koyma Tutanağı seçili ama tespit ya da el konulan eşya yazılmadı.');
      if (elSecili && U.trim(c.elkoyma.esya) && x.elZ && x.gorusme && x.elZ < x.gorusme) add('warn', 'El koyma saati savcıyla görüşmeden önce görünüyor. Tutanak el koymanın savcının sözlü emri üzerine yapıldığını yazar; saatleri kontrol edin.');
      if (elSecili && U.trim(c.elkoyma.esya)) add('info', 'El koyma: hâkim kararı olmadan yapılan el koyma 24 saat içinde hâkim onayına sunulur (CMK 127/3). Savcı görüşme tutanağındaki talimatta el koyma maddesi bulunsun; otomatik metinde kendiliğinden eklenir.');
      if (U.trim(c.magdur.ad) && !(c.magdur.doktor || []).length && !U.trim(c.magdur.doktorDiger)) add('warn', 'Mağdur istem yazısında muayene maddesi seçilmedi.');
    } else {
      if (!U.trim(c.emir.mahkeme) || !U.trim(c.emir.dosya)) add('warn', 'Yakalama emrini veren mahkeme / dosya no eksik.');
      if (!U.trim(c.emir.suc)) add('warn', 'Suç bilgisi eksik.');
    }
    if (!U.trim(c.savci.ad)) add('warn', 'Görüşülen Cumhuriyet Savcısı girilmedi.');
    if (!c.pers.p1) add('warn', 'Düzenleyen personel seçilmedi.');
    if (c.pers.p1 && c.pers.p1 === c.pers.p2) add('warn', '1. ve 2. imza aynı kişi.');
    if (c.tur === 'taahhut') {
      if (x.offHours === false) add('err', 'Yakalama mesai saatleri içinde görünüyor. CMK 94/3 yalnızca mesai saatleri DIŞINDA yakalananlar için uygulanabilir.');
      if (!c.emir.ifade) add('err', 'CMK 94/3 yalnızca ifade alınması amacıyla düzenlenen yakalama emirlerinde uygulanır.');
      var dup = S.data.cases.filter(function (o) {
        return o.id !== c.id && o.tur === 'taahhut' && o.kisi.tc && o.kisi.tc === c.kisi.tc && U.trim(o.emir.dosya) && U.trim(o.emir.dosya) === U.trim(c.emir.dosya);
      });
      if (dup.length) add('err', 'Bu yakalama emri (' + c.emir.dosya + ') için ' + U.d(dup[0].olay.yakalama) + ' tarihinde zaten taahhüt alınmış. CMK 94/3 her yakalama emri için yalnız bir kez uygulanabilir.');
      if (x.serbest && x.yakalama && x.serbest < x.yakalama) add('warn', 'Serbest bırakılma saati yakalama saatinden önce.');
      if (!U.trim(c.kisi.adres)) add('warn', 'Şahsın adresi girilmedi; taahhüt ve tebliğ belgelerinde adres zorunlu bilgidir.');
      if (st().varsayilan.ipcYil !== yilNow()) add('warn', 'Taahhüt belgesindeki idari para cezası tutarı (' + (st().varsayilan.ipc || '-') + ') ' + yilNow() + ' yılı için doğrulanmadı. Evrak Ayarları > Varsayılanlar bölümünden güncel tutarı girin ve “Bu yıl için doğruladım” düğmesine basın.');
    } else if (!x.gozaltisiz) {
      if (x.gozaltiSaat != null && x.gozaltiSaat > 24) add('warn', 'Gözaltı süresi 24 saati aşıyor (' + x.gozaltiSaat.toFixed(1).replace('.', ',') + ' sa). Uzatma emri/kararı gereklidir; Sevk tutanağında a/b satırlarını doldurun.');
      if (x.gozaltiSaat != null && x.gozaltiSaat < 0) add('warn', 'Gözaltından çıkış saati gözaltına alınmadan önce.');
      if (!U.trim(c.gozalti.yakinAd)) add('warn', 'Haber verilen yakın girilmedi; Yakınlarına Haber Verme Tutanağı boş kalır.');
      if (!c.gozalti.cikis) add('info', 'Gözaltından çıkış saati henüz girilmedi (sevk sırasında girebilirsiniz).');
      if (x.sonuc === 'C' && !U.trim(c.gozalti.sekilDiger)) add('warn', '“Diğer” sonuç seçildi ama açıklaması yazılmadı.');
    } else if (D.selected(c).some(function (d) { return d.id === 'haber'; }) && !U.trim(c.gozalti.yakinAd)) {
      add('warn', 'Haber verilen yakın girilmedi; Yakınlarına Haber Verme Tutanağı boş kalır.');
    }
    if (x.gorusme && x.yakalama && x.gorusme < x.yakalama) add('warn', 'Savcı görüşme saati yakalama saatinden önce.');
    if (c.olay.yakalama && U.diffHours(U.now(), c.olay.yakalama) > 0.5) add('warn', 'Yakalama saati ileri bir tarih/saat gösteriyor. Kontrol edin.');
    if (c.olay.yakalama && !U.trim(c.olay.yer)) add('warn', 'Yakalandığı yer girilmedi.');
    if (c.pers.p1 && !c.pers.p2) add('warn', '2. imza personeli seçilmedi; tutanaklarda boş kalır.');
    var yas = ageAt(c.kisi.dogumTarihi, c.olay.yakalama || U.now());
    if (yas != null && yas < 18) add('err', 'Şahıs yakalama tarihinde 18 yaşından küçük (' + yas + ' yaş). Suça sürüklenen çocuklar için 5395 sayılı Çocuk Koruma Kanunu ve uygulama yönetmeliği hükümleri uygulanır (çocuk birimine teslim, Cumhuriyet savcısı, veli ve baroya bildirim vb.). Evrakı buna göre düzenleyin.');
    var ayniEmir = S.data.cases.filter(function (o) {
      return o.id !== c.id && o.tur !== c.tur && o.kisi.tc && o.kisi.tc === c.kisi.tc && U.trim(o.emir.dosya) && U.trim(o.emir.dosya) === U.trim(c.emir.dosya);
    });
    if (ayniEmir.length) add('info', 'Aynı şahıs ve aynı dosya no için ' + (U.d(ayniEmir[0].olay.yakalama) || '') + ' tarihli bir ' + (ayniEmir[0].tur === 'taahhut' ? 'taahhüt' : 'mevcutlu') + ' kaydı daha var.');
    var yil = (c.olay.yakalama || U.now()).slice(0, 4);
    if (st().tatiller.indexOf('\n' + yil + '-') < 0 && st().tatiller.indexOf(yil + '-') !== 0) add('warn', yil + ' yılına ait dinî bayram tarihleri resmî tatil listesinde yok; iş günü hesabı bu günleri atlamaz. Ayarlar > Resmî Tatiller bölümüne ekleyin.');
    if (!out.length) add('ok', 'Zorunlu bilgiler tamam. Evraklar yazdırılmaya hazır.');
    return out;
  }
  function yilNow() { return U.now().slice(0, 4); }
  /* dd.mm.yyyy doğum tarihinden, verilen andaki yaş */
  function ageAt(dt, at) {
    var m = /^(\d{1,2})\.(\d{1,2})\.(\d{4})$/.exec(U.normDate(dt || '') || ''); if (!m || !at) return null;
    var a = U.parse(at); if (!a) return null;
    var y = a.getFullYear() - +m[3];
    if (a.getMonth() + 1 < +m[2] || (a.getMonth() + 1 === +m[2] && a.getDate() < +m[1])) y--;
    return y;
  }
  function renderIssues(x) {
    var el = $('#issues'); if (!el) return;
    var LBL = { err: 'Hata', warn: 'Uyarı', info: 'Bilgi', ok: 'Tamam' };
    var RANK = { err: 0, warn: 1, info: 2, ok: 3 };
    var list = validate(x);
    el.innerHTML = list.sort(function (a, b) { return RANK[a[0]] - RANK[b[0]]; }).map(function (i) { return '<div class="issue ' + i[0] + '"><b>' + LBL[i[0]] + '</b><span>' + esc(i[1]) + '</span></div>'; }).join('');
    /* telefondaki "Önizleme" düğmesinde hata/uyarı sayısı */
    var cnt = $('#mv-cnt');
    if (cnt) {
      var nErr = list.filter(function (i) { return i[0] === 'err'; }).length, nWarn = list.filter(function (i) { return i[0] === 'warn'; }).length;
      cnt.hidden = !(nErr + nWarn); cnt.textContent = nErr + nWarn; cnt.classList.toggle('err', !!nErr);
      cnt.title = nErr + ' hata, ' + nWarn + ' uyarı';
    }
    /* bölüm tamamlanma işaretleri */
    var c = cur;
    var done = [U.tcValid(c.kisi.tc) && U.trim(c.kisi.ad), D.sucustu(c) ? U.trim(c.emir.suc) : U.trim(c.emir.mahkeme) && U.trim(c.emir.dosya) && U.trim(c.emir.suc), c.olay.yakalama && U.trim(c.olay.yer), U.trim(c.savci.ad), c.pers.p1 && c.pers.p2];
    $$('.num[data-sec]').forEach(function (n, i) { n.classList.toggle('done', !!done[i]); });
  }

  function renderPreview() {
    if (!cur || !$('#prev')) return;
    var docs = D.buildAll(cur);
    var tabs = $('#tabs');
    if (curTab !== 'all' && !docs.some(function (d) { return d.id === curTab; })) curTab = 'all';
    tabs.innerHTML = '<button data-tab="all" class="' + (curTab === 'all' ? 'on' : '') + '">Tümü (' + docs.length + ')</button>' +
      docs.map(function (d) { return '<button data-tab="' + d.id + '" class="' + (curTab === d.id ? 'on' : '') + '">' + esc(d.title) + '</button>'; }).join('');
    var show = curTab === 'all' ? docs : docs.filter(function (d) { return d.id === curTab; });
    var prev = $('#prev');
    prev.innerHTML = T.Html.pages(show, st());
    var sc = $('#prev-scroll');
    if (sc.clientWidth) {   /* telefonda önizleme gizliyken genişlik 0 olur; açılınca yeniden hesaplanır */
      var cs = getComputedStyle(sc);
      var w = sc.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight), pagePx = 21 / 2.54 * 96;
      prev.style.zoom = Math.max(0.35, Math.min(1, w / pagePx)).toFixed(3);
    }
    $$('.oneprint').forEach(function (b) { b.disabled = curTab === 'all'; });
  }

  function currentDocs(one) {
    var docs = D.buildAll(cur);
    if (one) {
      if (curTab === 'all') { App.toast('Önce önizlemeden bir belge sekmesi seçin.'); return null; }
      return docs.filter(function (d) { return d.id === curTab; });
    }
    return docs;
  }
  function printDocs(docs, copies) {
    if (!docs || !docs.length) return;
    $('#print-root').innerHTML = T.Html.pages(docs, st(), copies);
    setTimeout(function () { window.print(); }, 60);
  }
  window.addEventListener('afterprint', function () { $('#print-root').innerHTML = ''; document.body.classList.remove('printlist'); });
  function wordDocs(docs, copies, name) {
    if (!docs || !docs.length) return;
    try {
      var bytes = T.Docx.build(docs, st(), copies);
      download(bytes, fileSafe(name) + '.docx', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
      App.toast('Word dosyası İndirilenler klasörüne kaydedildi.', 'ok');
    } catch (e) { console.error(e); App.toast('Word dosyası oluşturulamadı: ' + e.message, 'err'); }
  }
  function baseName() {
    var x = D.derive(cur);
    return (cur.olay.yakalama ? U.toDateStr(U.parse(cur.olay.yakalama)) + ' ' : '') + (U.trim(cur.kisi.ad) ? U.formatName(cur.kisi.ad) : 'İsimsiz') + ' - ' + (cur.tur === 'taahhut' ? 'Taahhüt Evrakı' : 'Mevcutlu Evrak');
  }

  /* Diğer modüllerin (ifade, asistan) kullandığı ortak parçalar */
  App.modal = modal; App.closeModal = closeModal; App.confirm = confirmBox; App.copyText = copyText;
  App.download = function (data, name, mime) { download(data, fileSafe(name.replace(/\.[a-z]+$/i, '')) + (name.match(/\.[a-z]+$/i) || [''])[0], mime); };
  App.printHtml = function (html) { $('#print-root').innerHTML = html; setTimeout(function () { window.print(); }, 60); };
  App.saveSettings = function () { saveSettings(); };
  App.badge = function () { updateBadge(); };
  App.takipOzet = function () {
    var b = takipList().filter(function (r) { return r.c.taahhut.takip === 'bekliyor' && r.kalan != null; });
    return { gecen: b.filter(function (r) { return r.kalan < 0; }).length, bugun: b.filter(function (r) { return r.kalan === 0; }).length };
  };

  function setPath(p, v) {
    var mOnce = p === 'magdur.ad' && !!U.trim(cur.magdur.ad);
    U.set(cur, p, v);
    saveCase(); refreshDerived(); refreshPreview();
    /* Mağdur adı ilk girildiğinde/silindiğinde mağdur istem yazısı listeye girer/çıkar */
    if (p === 'magdur.ad' && mOnce !== !!U.trim(v) && !cur.belgeler) { var dl = $('#doclist'); if (dl) dl.innerHTML = docListHtml(cur); }
    if ((p === 'elkoyma.esya' || p === 'elkoyma.tespit') && !cur.belgeler) { var dl2 = $('#doclist'); if (dl2) dl2.innerHTML = docListHtml(cur); }
    if (/^pers\./.test(p)) { var tg = $('#tim-dg'); if (tg) tg.innerHTML = timDugmesi(cur.pers, 'data-act'); var oz = $('#pk-ozet'); if (oz) oz.innerHTML = persOzet(cur.pers); }
  }
  /* Aranan şahıs ↔ suçüstü geçişi: olaya bağlı otomatik metinler sıfırlanır, faaliyet uyumlu hale getirilir */
  function nedenAyarla(c, neden) {
    c.neden = neden;
    if (neden === 'sucustu') {
      c.tur = 'mevcutlu';
      if (!D.FAALIYET_S[c.olay.faaliyet]) c.olay.faaliyet = 'ihbar';
    } else {
      c.gozalti.yok = false;
      if (!D.FAALIYET[c.olay.faaliyet]) c.olay.faaliyet = st().varsayilan.faaliyet || 'devriye';
    }
    c.belgeler = null; c.olay.ozet = null; c.savci.talimat = null; c.ust.konu = null; c.ust.metin = null;
    var vars = st().varsayilan.ekler || '', uyapsiz = function (t) { return String(t || '').split(/\r?\n/).filter(function (l) { return !/^\s*uyap/i.test(l); }).join('\n'); };
    if (neden === 'sucustu') c.ust.ekler = uyapsiz(c.ust.ekler);
    else if (c.ust.ekler === uyapsiz(vars)) c.ust.ekler = vars;
  }
  App.nedenAyarla = nedenAyarla;

  function bindEditor() {
    var form = $('#form'), root = $('.editor');
    form.addEventListener('input', function (e) {
      var t = e.target;
      if (t.dataset.p) {
        var v = t.type === 'checkbox' ? t.checked : t.type === 'number' ? (+t.value || '') : t.value;
        if (t.dataset.p === 'kisi.tc' || t.dataset.p === 'magdur.tc') { v = v.replace(/\D/g, '').slice(0, 11); if (t.value !== v) t.value = v; }
        if (t.dataset.auto) { var tg = $('[data-tag="' + t.dataset.p + '"]'); if (tg) { tg.className = 'tag edit'; tg.textContent = 'Elle düzenlendi'; } t.classList.remove('is-auto'); }
        if (t.dataset.p === 'ust.tarih') v = v ? v + 'T12:00' : '';
        setPath(t.dataset.p, v);
      } else if (t.dataset.copy) {
        cur.nusha[t.dataset.copy] = Math.max(1, Math.min(9, +t.value || 1)); saveCase();
      }
    });
    form.addEventListener('change', function (e) {
      var t = e.target;
      if (t.dataset.doc) {
        if (!cur.belgeler) cur.belgeler = U.clone(D.varsayilanSet(cur));
        cur.belgeler[t.dataset.doc] = t.checked ? 1 : 0;
        t.closest('.di').classList.toggle('off', !t.checked);
        saveCase(); refreshPreview();
      } else if (t.dataset.doktor) {
        var arr = (cur.gozalti.doktor || []).map(String).filter(function (k) { return k !== t.dataset.doktor; });
        if (t.checked) arr.push(t.dataset.doktor);
        cur.gozalti.doktor = arr; saveCase(); refreshPreview();
      } else if (t.dataset.mdoktor) {
        var ma = (cur.magdur.doktor || []).map(String).filter(function (k) { return k !== t.dataset.mdoktor; });
        if (t.checked) ma.push(t.dataset.mdoktor);
        cur.magdur.doktor = ma; saveCase(); refreshPreview();
        var sm = $('#mdk-madde summary'); if (sm) sm.textContent = 'Mağdurdan istenecek muayene maddeleri (' + ma.length + ' seçili)';
      } else if (t.tagName === 'SELECT' && t.dataset.p) {
        setPath(t.dataset.p, t.value);
      }
    });
    form.addEventListener('focusout', function (e) {
      var t = e.target, f = t.dataset && t.dataset.fmt;
      if (!f || !t.value) return;
      var v = f === 'name' ? U.formatName(t.value) : f === 'title' ? U.titleCase(t.value) : f === 'date' ? U.normDate(t.value) : f === 'tel' ? fmtTel(t.value) : t.value;
      if (v !== t.value) { t.value = v; setPath(t.dataset.p, v); }
      if (t.dataset.p === 'savci.ad') rememberSavci();
    });
    form.addEventListener('change', function (e) {
      if (e.target.dataset && e.target.dataset.p === 'savci.ad') {
        var s = st().savcilar.filter(function (x) { return x.ad === U.formatName(e.target.value); })[0];
        if (s && s.yer && !cur.savci.yer) { cur.savci.yer = s.yer; var yi = $('[data-p="savci.yer"]'); if (yi) yi.value = s.yer; setPath('savci.yer', s.yer); }
      }
    });
    root.addEventListener('click', function (e) {
      var b = e.target.closest('[data-act],[data-tab],[data-mv]'); if (!b) return;
      if (b.dataset.tab) { curTab = b.dataset.tab; renderPreview(); return; }
      if (b.dataset.mv) {
        mobView = b.dataset.mv; root.dataset.mob = mobView;
        $$('.ed-switch [data-mv]', root).forEach(function (x) { x.classList.toggle('on', x === b); });
        if (mobView === 'prev') renderPreview();
        window.scrollTo(0, 0);
        return;
      }
      var a = b.dataset.act;
      if (a === 'now') { e.preventDefault(); var inp = $('[data-p="' + b.dataset.for + '"]'); inp.value = U.now(); setPath(b.dataset.for, inp.value); }
      else if (a === 'reauto') { setPath(b.dataset.for, null); }
      else if (a === 'tur') {
        if (cur.tur === b.dataset.v) return;
        cur.tur = b.dataset.v; cur.belgeler = null; cur.savci.talimat = null; cur.ust.konu = null; cur.ust.metin = null;
        saveCase(); renderEditor();
      }
      else if (a === 'neden') {
        if ((cur.neden || 'emir') === b.dataset.v) return;
        nedenAyarla(cur, b.dataset.v);
        saveCase(); renderEditor();
        App.toast(b.dataset.v === 'sucustu' ? 'Suçüstü: evrak metinleri olay üzerinden yazılır, yakalama emri istenmez.' : 'Aranan şahıs: evrak metinleri yakalama emri üzerinden yazılır.');
      }
      else if (a === 'sonuc') {
        if (D.sonuc(cur) === b.dataset.v) return;
        var dk = (cur.gozalti.doktor || []).map(String).sort().join(',');
        if (b.dataset.v === 'yok') { cur.gozalti.yok = true; if (dk === '10,6') cur.gozalti.doktor = ['10']; }
        else { if (cur.gozalti.yok && dk === '10') cur.gozalti.doktor = ['6', '10']; cur.gozalti.yok = false; cur.gozalti.sekil = b.dataset.v; }
        /* Sonuca bağlı otomatik metinler ve evrak listesi yeniden kurulur; elle düzenlenenlere dokunulmaz */
        cur.belgeler = null;
        saveCase(); renderEditor();
      }
      else if (a === 'parse') parseModal();
      else if (a === 'mkps') magdurKps();
      else if (a === 'ayniolay') newFromOlay(cur);
      else if (a === 'bilgi') openRecordBN(cur);
      else if (a === 'addpers') addPersonModal();
      else if (a === 'timyaz') { cur.pers = S.timPers(); saveCase(); renderEditor(); App.toast('Timiniz yazıldı.', 'ok'); }
      else if (a === 'sabit') go('sabit');
      else if (a === 'alldoktor') { showAllDoktor = !showAllDoktor; renderEditor(); }
      else if (a === 'copykisi') {
        var o = S.getCase(b.dataset.id); if (!o) return;
        ['ad', 'baba', 'anne', 'dogumYeri', 'dogumTarihi', 'nufus', 'adres', 'telefon'].forEach(function (k) { if (!U.trim(cur.kisi[k])) cur.kisi[k] = o.kisi[k]; });
        saveCase(); renderEditor(); App.toast('Kimlik bilgileri önceki kayıttan getirildi.', 'ok');
      }
      else if (a === 'printall') printDocs(currentDocs(), cur.nusha);
      else if (a === 'printone') printDocs(currentDocs(true));
      else if (a === 'wordall') wordDocs(currentDocs(), cur.nusha, baseName());
      else if (a === 'wordone') { var d1 = currentDocs(true); if (d1) wordDocs(d1, null, (U.trim(cur.kisi.ad) ? U.formatName(cur.kisi.ad) : 'İsimsiz') + ' - ' + d1[0].title); }
      else if (a === 'delete') {
        confirmBox('Kaydı sil', '<p><b>' + esc(U.formatName(cur.kisi.ad) || 'Bu kayıt') + '</b> kalıcı olarak silinecek. Bu işlem geri alınamaz.</p>', 'Sil', true).then(function (ok) {
          if (!ok) return; clearTimeout(pendingTimer); pendingCase = null; S.deleteCase(cur.id).then(function () { App.toast('Kayıt silindi.'); go('kayitlar'); });
        });
      }
    });
  }
  function fmtTel(s) {
    var d = String(s).replace(/\D/g, '');
    if (d.length === 10) d = '0' + d;
    return d.length === 11 ? d.slice(0, 4) + ' ' + d.slice(4, 7) + ' ' + d.slice(7, 9) + ' ' + d.slice(9) : s;
  }
  function rememberSavci() {
    var ad = U.formatName(cur.savci.ad); if (!ad) return;
    var list = st().savcilar;
    if (!list.some(function (s) { return U.low(s.ad) === U.low(ad); })) {
      list.push({ id: U.uid(), ad: ad, yer: cur.savci.yer || '' });
      saveSettings();
      App.toast(ad + ' savcı listesine eklendi.');
    }
  }
  /* Ctrl+P: düzenleyicideyken tüm evrakı yazdır */
  document.addEventListener('keydown', function (e) {
    if ((e.ctrlKey || e.metaKey) && (e.key === 'p' || e.key === 'P')) {
      e.preventDefault();
      if (cur && $('#prev')) printDocs(currentDocs(), cur.nusha);
      else App.toast('Yazdırmak için bir kaydı açın; Taahhüt Takibi listesi için “Listeyi yazdır” düğmesini kullanın.');
    }
  });

  /* ---------- Yapıştır & ayrıştır ---------- */
  function parseModal() {
    modal('<h2>UYAP / KPS metninden otomatik doldur</h2><div class="mbody">' +
      '<p class="hint" style="margin-top:0">UYAP arama kaydı ve KPS/MERNİS sorgu ekranındaki bilgileri seçip kopyalayın (Ctrl+A, Ctrl+C) ve aşağıya yapıştırın. Birden fazla ekranı art arda yapıştırabilirsiniz. Metin bu bilgisayardan çıkmaz.</p>' +
      '<div class="f"><textarea id="ptext" rows="9" placeholder="T.C. Kimlik No: 10000000146&#10;Adı: AHMET&#10;Soyadı: YILMAZ&#10;Baba Adı: MEHMET&#10;Birim: ANKARA 1. SULH CEZA HAKİMLİĞİ&#10;Dosya No: 2026/1234&#10;Suç: DOLANDIRICILIK"></textarea></div>' +
      '<div id="presult" style="margin-top:10px"></div></div><div class="mfoot"><button class="btn" data-x="close">Kapat</button><button class="btn blue" data-x="parse">Ayrıştır</button><button class="btn primary" data-x="apply" disabled>Seçilenleri forma aktar</button></div>', function (el) {
      var found = {};
      function run() {
        found = T.Parse.parse($('#ptext', el).value);
        var keys = Object.keys(T.Parse.FIELDS).filter(function (k) { return found[k]; });
        $('#presult', el).innerHTML = keys.length ? '<table class="list ptbl"><thead><tr><th></th><th>Alan</th><th>Bulunan</th><th>Formdaki</th></tr></thead><tbody>' + keys.map(function (k) {
          var p = (k === 'mahkeme' || k === 'dosya' || k === 'suc') ? 'emir.' + k : 'kisi.' + k;
          var now = U.get(cur, p) || '';
          return '<tr><td class="c-cb"><input type="checkbox" data-k="' + k + '"' + (!now || now !== found[k] ? ' checked' : '') + '></td><td class="c-alan">' + esc(T.Parse.FIELDS[k]) + '</td><td><input class="inp" data-v="' + k + '" value="' + esc(found[k]) + '"></td><td class="hint" data-l="Formdaki">' + esc(now) + '</td></tr>';
        }).join('') + '</tbody></table>' + (found.tc && !U.tcValid(found.tc) ? '<p class="issue warn">Bulunan T.C. Kimlik No kontrol hanesini tutmuyor.</p>' : '') : '<p class="issue warn">Tanınan bir alan bulunamadı. Metni “Etiket: Değer” biçiminde düzenleyip tekrar deneyin.</p>';
        $('[data-x="apply"]', el).disabled = !keys.length;
      }
      el.addEventListener('click', function (e) {
        var b = e.target.closest('[data-x]'); if (!b) return;
        if (b.dataset.x === 'close') closeModal();
        if (b.dataset.x === 'parse') run();
        if (b.dataset.x === 'apply') {
          $$('input[data-k]', el).forEach(function (cb) {
            if (!cb.checked) return;
            var k = cb.dataset.k, v = $('input[data-v="' + k + '"]', el).value;
            U.set(cur, (k === 'mahkeme' || k === 'dosya' || k === 'suc') ? 'emir.' + k : 'kisi.' + k, v);
          });
          closeModal(); saveCase(); renderEditor(); App.toast('Bilgiler forma aktarıldı. Lütfen kontrol edin.', 'ok');
        }
      });
      $('#ptext', el).addEventListener('paste', function () { setTimeout(run, 30); });
    });
  }

  /* Mağdurun kimliği KPS metninden (yalnız bulunan alanlar yazılır) */
  function magdurKps() {
    modal('<h2>Mağdur: KPS metninden doldur</h2><div class="mbody"><p class="hint" style="margin-top:0">Mağdurun KPS sorgusunu kopyalayıp yapıştırın. Bulunan bilgiler mağdur bölümüne yazılır; boş kalanlara dokunulmaz.</p><textarea class="inp" id="mkps-t" rows="9"></textarea></div>' +
      '<div class="mfoot"><button class="btn" data-x="0">Vazgeç</button><button class="btn primary" data-x="1">Doldur</button></div>', function (el) {
      el.addEventListener('click', function (e) {
        var b = e.target.closest('[data-x]'); if (!b) return;
        if (b.dataset.x !== '1') { closeModal(); return; }
        var f = T.Parse.parse($('#mkps-t', el).value), m = cur.magdur, n = 0;
        var yaz = function (k, v) { if (U.trim(v)) { m[k] = v; n++; } };
        yaz('ad', f.ad && U.formatName(f.ad)); yaz('tc', f.tc); yaz('baba', f.baba && U.titleCase(f.baba)); yaz('anne', f.anne && U.titleCase(f.anne));
        yaz('telefon', f.telefon && fmtTel(f.telefon)); yaz('dogumYeri', f.dogumYeri && U.titleCase(f.dogumYeri)); yaz('dogumTarihi', f.dogumTarihi && U.normDate(f.dogumTarihi));
        yaz('nufus', f.nufus && U.titleCase(f.nufus)); yaz('adres', f.adres);
        if (!n) { App.toast('Metinde kimlik bilgisi bulunamadı.', 'err'); return; }
        closeModal(); cur.belgeler = cur.belgeler || null; saveCase(); renderEditor();
        App.toast(n + ' bilgi mağdur bölümüne yazıldı. Lütfen kontrol edin.', 'ok');
      });
    });
  }
  function addPersonModal(after) {
    modal('<h2>Personel ekle</h2><div class="mbody"><div class="grid g3">' +
      '<div class="f"><label>Adı Soyadı</label><input id="np-ad" placeholder="Ali DEMİR"></div><div class="f"><label>Rütbesi</label><input id="np-rutbe" placeholder="J.Uzm.Çvş."></div><div class="f"><label>Sicili</label><input id="np-sicil" placeholder="2020/1234"></div>' +
      '</div></div><div class="mfoot"><button class="btn" data-x="0">Vazgeç</button><button class="btn primary" data-x="1">Ekle</button></div>', function (el) {
      el.addEventListener('click', function (e) {
        var b = e.target.closest('[data-x]'); if (!b) return;
        if (b.dataset.x === '1') {
          var ad = U.formatName($('#np-ad', el).value);
          if (!ad) { App.toast('Ad soyad girin.', 'err'); return; }
          st().personel.push({ id: U.uid(), ad: ad, rutbe: U.trim($('#np-rutbe', el).value), sicil: U.trim($('#np-sicil', el).value) });
          S.save(); App.toast(ad + ' personel listesine eklendi.', 'ok');
        }
        closeModal();
        if (after) after(); else if (cur) renderEditor();
      });
    });
  }

  /* ---------- Kayıtlar ---------- */
  var listFilter = { q: '', tur: '' };
  function sortedCases() {
    return S.data.cases.slice().sort(function (a, b) { return (b.olay.yakalama || b.olusturma || '').localeCompare(a.olay.yakalama || a.olusturma || ''); });
  }
  var TAKIP = { bekliyor: 'Bekliyor', geldi: 'Müracaat etti', gelmedi: 'Müracaat etmedi', iptal: 'İptal / Diğer' };
  /* Mevcutlu/suçüstü kaydın durumu: gözaltısız serbest, gözaltında, sevk edildi, serbest bırakıldı */
  function mevDurum(c) {
    if (D.gozaltisiz(c)) return 'Gözaltısız serbest';
    if (!c.gozalti.cikis) return 'Gözaltında / açık';
    return c.gozalti.sekil === 'A' ? 'Serbest bırakıldı' : c.gozalti.sekil === 'C' ? 'Gözaltı bitti' : 'Sevk edildi';
  }
  function turEtiket(c) {
    return c.tur === 'taahhut' ? '<span class="tag auto">Taahhüt</span>' : D.sucustu(c) ? '<span class="tag suc">Suçüstü</span>' : '<span class="tag edit">Mevcutlu</span>';
  }
  App.turEtiket = turEtiket;
  function filteredCases() {
    var q = U.low(listFilter.q);
    return sortedCases().filter(function (c) {
      if (listFilter.tur === 'sucustu' ? !D.sucustu(c) : listFilter.tur === 'mevcutlu' ? (c.tur !== 'mevcutlu' || D.sucustu(c)) : listFilter.tur && c.tur !== listFilter.tur) return false;
      if (!q) return true;
      return U.low([c.kisi.ad, c.kisi.tc, c.emir.dosya, c.emir.suc, c.emir.mahkeme, c.savci.ad].join(' ')).indexOf(q) >= 0;
    });
  }
  /* Excel (Türkçe) için ; ayraçlı, UTF-8 BOM'lu CSV — yalnız bu bilgisayara indirilir */
  function exportCsv() {
    var rows = filteredCases();
    if (!rows.length) { App.toast('Aktarılacak kayıt yok.'); return; }
    var q = function (v) { v = v == null ? '' : String(v); return /[;"\n\r]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
    var head = ['Yakalama Tarihi', 'Yakalama Saati', 'Tür', 'Adı Soyadı', 'T.C. Kimlik No', 'Baba Adı', 'Doğum Tarihi', 'Mahkeme', 'Dosya No', 'Suç', 'Yakalandığı Yer', 'Savcı', 'Serbest/Sevk', 'Son Müracaat', 'Durum'];
    var lines = [head.join(';')].concat(rows.map(function (c) {
      var x = D.derive(c), tah = c.tur === 'taahhut';
      return [U.d(c.olay.yakalama), U.t(c.olay.yakalama), tah ? 'Taahhüt' : D.sucustu(c) ? 'Suçüstü' : 'Mevcutlu', U.formatName(c.kisi.ad), c.kisi.tc ? '="' + c.kisi.tc + '"' : '', c.kisi.baba, U.normDate(c.kisi.dogumTarihi), c.emir.mahkeme, c.emir.dosya, c.emir.suc, c.olay.yer, U.formatName(c.savci.ad),
        U.dt(tah ? x.serbest : x.cikis, ' '), tah ? U.d(x.sonGun) : '', tah ? TAKIP[c.taahhut.takip] : mevDurum(c)].map(q).join(';');
    }));
    download('\ufeff' + lines.join('\r\n'), 'tahkikat-kayitlar-' + U.toDateStr(new Date()) + '.csv', 'text/csv;charset=utf-8');
    App.toast(rows.length + ' kayıt İndirilenler klasörüne aktarıldı. Dosya kişisel veri içerir; işiniz bitince silin.', 'ok');
  }
  function backupBanner() {
    var n = S.data.cases.length, son = st().sonYedek;
    if (!n) return '';
    var gun = son ? Math.floor((Date.now() - U.parse(son).getTime()) / 86400000) : null;
    if (gun != null && gun < 14) return '';
    return '<div class="banner warn">' + (son ? 'Son yedek <b>' + gun + ' gün önce</b> alındı.' : '<b>Henüz yedek alınmadı.</b>') +
      ' Tarayıcı geçmişi temizlenirse veya bilgisayar değişirse kayıtlar kaybolur. <button class="linkbtn" data-nav="guvenlik">Yedek al</button></div>';
  }
  function renderList() {
    var rows = filteredCases();
    var tb = $('#list-body');
    if (!rows.length) { tb.innerHTML = '<tr><td colspan="7"><div class="empty" style="border:0">' + (S.data.cases.length ? 'Aramaya uyan kayıt yok.' : 'Henüz kayıt yok. “Suçüstü Yakalama”, “Taahhütle Serbest” veya “Mevcutlu Sevk” ile başlayın.') + '</div></td></tr>'; return; }
    tb.innerHTML = rows.map(function (c) {
      var x = D.derive(c);
      var durum = c.tur === 'taahhut' ? TAKIP[c.taahhut.takip] + (c.taahhut.takip === 'bekliyor' && x.sonGun ? ' · son ' + U.d(x.sonGun) : '') : mevDurum(c);
      return '<tr class="click" data-open="' + c.id + '"><td data-l="Yakalama">' + esc(U.dt(c.olay.yakalama, ' ') || '-') + '</td><td class="c-name"><b>' + esc(U.formatName(c.kisi.ad) || '(isimsiz)') + '</b></td><td data-l="T.C.">' + esc(U.maskTc(c.kisi.tc)) + '</td>' +
        '<td class="c-tur">' + turEtiket(c) + '</td><td data-l="Suç">' + esc(c.emir.suc || '-') + '<div class="hint">' + esc(D.sucustu(c) ? (c.emir.dosya ? 'Soruşturma ' + c.emir.dosya : 'Suçüstü · ' + (c.olay.yer || '')) : (c.emir.mahkeme || '') + ' ' + (c.emir.dosya || '')) + '</div></td>' +
        '<td data-l="Durum">' + esc(durum) + '</td><td class="acts"><button class="btn sm" data-bn="' + c.id + '" title="Bu yakalamanın bilgi notu">Bilgi notu</button> <button class="btn sm" data-copy="' + c.id + '" title="Aynı şahıs için başka bir yakalama emri">Aynı şahıs, yeni evrak</button> <button class="btn sm danger" data-del="' + c.id + '">Sil</button></td></tr>';
    }).join('');
  }
  function newFromPerson(id) {
    var o = S.getCase(id); if (!o) return;
    var c = S.newCase(o.tur);
    c.kisi = U.clone(o.kisi); c.pers = U.clone(o.pers); c.savci.ad = o.savci.ad; c.savci.yer = o.savci.yer;
    c.olay.yer = o.olay.yer; c.olay.faaliyet = o.olay.faaliyet; c.olay.yakalama = o.olay.yakalama;
    view = 'duzenle'; setNav(''); openCase(c);
    App.toast('Kimlik ve personel bilgileri kopyalandı. Yeni yakalama emrinin bilgilerini girin.');
  }

  function newFromOlay(o) {
    flushSave();
    var c = S.newCase(o.tur);
    c.neden = o.neden || 'emir';
    c.olay = U.clone(o.olay); c.olay.ozet = null;
    if (D.sucustu(o)) { c.magdur = U.clone(o.magdur); c.emir.suc = o.emir.suc; c.emir.dosya = o.emir.dosya; c.gozalti.yok = !!o.gozalti.yok; c.gozalti.sekil = o.gozalti.sekil; c.gozalti.doktor = U.clone(o.gozalti.doktor); }
    c.savci.ad = o.savci.ad; c.savci.yer = o.savci.yer; c.savci.gorusme = o.savci.gorusme;
    c.pers = U.clone(o.pers); c.ust.alt = o.ust.alt;
    c.taahhut.gun = o.taahhut.gun; c.taahhut.gunTuru = o.taahhut.gunTuru; c.taahhut.yer = o.taahhut.yer;
    c.gozalti.giris = o.gozalti.giris; c.gozalti.rapor = o.gozalti.rapor;
    view = 'duzenle'; setNav(''); openCase(c);
    App.toast(D.sucustu(o) ? 'Olay, suç, mağdur, savcı ve personel bilgileri kopyalandı. Diğer şüphelinin kimliğini girin.' : 'Olay, savcı ve personel bilgileri kopyalandı. Yeni şahsın kimlik ve yakalama emri bilgilerini girin.');
  }

  /* ---------- Bilgi notu ---------- */
  var BN = T.BN;
  var canShare = typeof navigator.share === 'function';
  function copyText(t, mesaj) {
    function eski() {
      var ta = document.createElement('textarea');
      ta.value = t; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.top = '0'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select(); ta.setSelectionRange(0, t.length);
      var ok = false; try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
      ta.remove(); return ok;
    }
    function bitti(ok) { App.toast(ok ? (mesaj || 'Bilgi notu kopyalandı. WhatsApp’a yapıştırabilirsiniz.') : 'Kopyalanamadı. Metni seçip elle kopyalayın.', ok ? 'ok' : 'err'); }
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(t).then(function () { bitti(true); }, function () { bitti(eski()); });
    else bitti(eski());
  }
  function shareText(t) {
    navigator.share({ text: t }).catch(function (e) { if (!e || e.name !== 'AbortError') copyText(t); });
  }
  function kalipSeg(id, kalip) {
    return '<div class="seg" id="' + id + '"><button type="button" data-v="kisa" class="' + (kalip !== 'detayli' ? 'on' : '') + '">Kısa</button><button type="button" data-v="detayli" class="' + (kalip === 'detayli' ? 'on' : '') + '">Detaylı</button></div>';
  }
  function birimOnerileri() {
    var set = {}, k = U.trim(st().birim.karakolKisa || '').replace(/\.+$/, '');
    if (k) set[k] = 1;
    S.data.cases.forEach(function (c) { if (c.bilgiNotu && U.trim(c.bilgiNotu.birim)) set[U.trim(c.bilgiNotu.birim)] = 1; });
    return Object.keys(set);
  }

  /* Yakalama kaydının bilgi notu (alttan açılan pencere) */
  function openRecordBN(c) {
    if (!c) return;
    var ay = BN.ayar(c);
    function kaydet() {
      c.bilgiNotu = { kalip: ay.kalip, amac: ay.amac, birim: ay.birim, metin: ay.metin };
      if (isSaved(c)) S.upsertCase(c);
    }
    modal('<h2>Bilgi Notu · ' + esc(U.formatName(c.kisi.ad) || 'İsimsiz kayıt') + '</h2><div class="mbody">' +
      '<div class="bn-ctl">' + kalipSeg('bn-kalip', ay.kalip) + '<span class="hint" id="bn-kilit" hidden>Kalıbı değiştirmek için önce otomatik metne dönün.</span></div>' +
      '<div class="grid"><div class="f"' + (D.sucustu(c) ? ' hidden' : '') + '><label>Yakalama emrinin amacı</label><select id="bn-amac">' + BN.AMAC.map(function (a) { return '<option value="' + a.id + '"' + (ay.amac === a.id ? ' selected' : '') + '>' + esc(a.ad) + '</option>'; }).join('') + '</select></div>' +
      '<div class="f"><label>Yakalayan birim</label><input id="bn-birim" list="bn-birimler" value="' + esc(ay.birim) + '" placeholder="Ör. Kalkan J.Krk.K.lığı ve 15/27 JASAT">' +
      '<datalist id="bn-birimler">' + birimOnerileri().map(function (b) { return '<option value="' + esc(b) + '">'; }).join('') + '</datalist></div></div>' +
      '<div id="bn-eksik"></div>' +
      '<div class="f" style="margin-top:12px"><label>Metin <span class="tag" id="bn-durum"></span><button type="button" class="linkbtn" id="bn-oto" hidden>Otomatik metne dön</button></label>' +
      '<textarea id="bn-metin" rows="11" spellcheck="false"></textarea><div class="hint">Metni burada düzeltebilirsiniz. Yıldız (*) arasındaki yazılar WhatsApp’ta kalın görünür.</div></div>' +
      '<div class="bn-wa-lbl">WhatsApp’ta görünümü</div><div class="bn-wa-bg"><div class="bn-wa" id="bn-wa"></div></div>' +
      '</div><div class="mfoot"><button class="btn" data-x="close">Kapat</button>' + (canShare ? '<button class="btn" data-x="share">Paylaş</button>' : '') + '<button class="btn primary" data-x="copy">Kopyala</button></div>', function (el) {
      var ta = $('#bn-metin', el);
      function ciz(metniYenile) {
        var r = BN.kayit(c, ay);
        if (metniYenile) ta.value = r.metin;
        $('#bn-wa', el).innerHTML = BN.html(ta.value);
        $('#bn-eksik', el).innerHTML = r.eksik.length ? '<div class="banner warn" style="margin:12px 0 0"><b>Eksik bilgi:</b> ' + esc(r.eksik.join(', ')) + '. Kayıtta doldurursanız nota kendiliğinden geçer; doldurulmayanlar “…” olarak kalır.</div>' : '';
        var d = $('#bn-durum', el); d.className = 'tag ' + (r.elle ? 'edit' : 'auto'); d.textContent = r.elle ? 'Elle düzenlendi' : 'Otomatik';
        $('#bn-oto', el).hidden = !r.elle; $('#bn-kilit', el).hidden = !r.elle;
        $$('#bn-kalip button', el).forEach(function (b) { b.classList.toggle('on', b.dataset.v === ay.kalip); b.disabled = r.elle; });
        $('#bn-amac', el).disabled = r.elle; $('#bn-birim', el).disabled = r.elle;
      }
      ciz(true);
      $('#bn-kalip', el).addEventListener('click', function (e) {
        var b = e.target.closest('button'); if (!b || b.disabled) return;
        ay.kalip = b.dataset.v; st().varsayilan.bnKalip = ay.kalip; kaydet(); S.save(); ciz(true);
      });
      $('#bn-amac', el).addEventListener('change', function (e) { ay.amac = e.target.value; kaydet(); ciz(true); });
      $('#bn-birim', el).addEventListener('input', function (e) { ay.birim = e.target.value; kaydet(); ciz(true); });
      ta.addEventListener('input', function () {
        var oto = BN.kayit(c, { kalip: ay.kalip, amac: ay.amac, birim: ay.birim, metin: null }).otomatik;
        ay.metin = ta.value === oto ? null : ta.value; kaydet(); ciz(false);
      });
      $('#bn-oto', el).addEventListener('click', function () { ay.metin = null; kaydet(); ciz(true); });
      el.addEventListener('click', function (e) {
        var b = e.target.closest('[data-x]'); if (!b) return;
        if (b.dataset.x === 'close') closeModal();
        else if (b.dataset.x === 'copy') copyText(ta.value);
        else if (b.dataset.x === 'share') shareText(ta.value);
      });
    }, true);
  }

  /* Olay bilgi notu kaydı: yazarken kısa aralıklarla, ekran değişince hemen kaydedilir */
  var pendingNot = null, notTimer = null;
  function flushNot() {
    clearTimeout(notTimer); notTimer = null;
    var n = pendingNot; pendingNot = null;
    if (!n) return;
    S.upsertNot(n);
    var m = $('#bn-meta'); if (m) m.textContent = 'Otomatik kaydedildi · ' + U.t(U.now());
  }
  function saveNot(n) { pendingNot = n; clearTimeout(notTimer); notTimer = setTimeout(flushNot, 500); }
  window.addEventListener('pagehide', flushNot);

  /* Sorulara başlanmış ama "Bilgi notunu hazırla" denmemiş not */
  function yarimNot(n) { return !!n.cevap && n.uretilen == null && !U.trim(n.metin); }
  /* Notun açıklaması: yarım notta cevaplardan anlık üretilir */
  function notMetni(n) { return yarimNot(n) ? BN.besN(n.cevap).metin : n.metin; }
  function notTam(n) { return BN.serbest({ konu: n.konu, kalip: n.kalip, metin: notMetni(n) }); }

  function viewBilgiNotlari() {
    var notlar = S.data.notlar.slice().sort(function (a, b) { return (b.tarih || b.olusturma || '').localeCompare(a.tarih || a.olusturma || ''); });
    var kayitlar = S.data.cases.slice().sort(function (a, b) { return (b.olay.yakalama || b.olusturma || '').localeCompare(a.olay.yakalama || a.olusturma || ''); }).slice(0, 30);
    main.innerHTML = '<div class="view"><h1>Bilgi Notları</h1><p class="lead">Yakalama kayıtlarının bilgi notu kayıttaki bilgilerden kendiliğinden hazırlanır. Kaza, kavga, yangın gibi başka olaylar için yeni bilgi notu yazabilirsiniz. Notu kopyalayıp WhatsApp’a yapıştırın.</p>' +
      '<div class="row" style="gap:8px;margin-bottom:20px"><button class="btn primary" data-bnyeni>+ Yeni olay bilgi notu</button></div>' +
      '<h2 class="bn-h">Olay bilgi notları</h2>' +
      (notlar.length ? '<div class="bn-list">' + notlar.map(function (n) {
        var ilk = U.trim(String(notMetni(n) || '').split(/\r?\n/).filter(function (s) { return U.trim(s); })[0] || '').replace(/\*/g, '');
        return '<div class="bn-item" data-not="' + n.id + '"><div class="bn-main"><b>' + esc(n.konu || '(Konusuz not)') + '</b>' + (yarimNot(n) ? ' <span class="tag edit">Sorular yarım</span>' : '') +
          '<div class="hint">' + esc([n.tarih ? U.dt(n.tarih, ' ') : U.d(n.olusturma), n.yer].filter(Boolean).join(' · ')) + '</div>' +
          (ilk ? '<div class="bn-snip">' + esc(ilk) + '</div>' : '') + '</div>' +
          '<div class="acts"><button class="btn sm" data-ncopy="' + n.id + '">Kopyala</button><button class="btn sm danger" data-ndel="' + n.id + '">Sil</button></div></div>';
      }).join('') + '</div>' : '<div class="empty bn-empty">Henüz olay bilgi notu yok. “+ Yeni olay bilgi notu” ile başlayın.</div>') +
      '<h2 class="bn-h">Yakalama kayıtlarından</h2>' +
      (kayitlar.length ? '<div class="bn-list">' + kayitlar.map(function (c) {
        return '<div class="bn-item" data-bnc="' + c.id + '"><div class="bn-main"><b>' + esc(U.formatName(c.kisi.ad) || '(isimsiz)') + '</b> ' +
          turEtiket(c) +
          '<div class="hint">' + esc([U.dt(c.olay.yakalama, ' '), c.emir.suc].filter(Boolean).join(' · ')) + '</div></div>' +
          '<div class="acts"><button class="btn sm" data-bncopy="' + c.id + '">Kopyala</button><button class="btn sm primary" data-bnc="' + c.id + '">Bilgi notu</button></div></div>';
      }).join('') + '</div>' : '<div class="empty bn-empty">Henüz yakalama kaydı yok.</div>') + '</div>';
    main.querySelector('.view').addEventListener('click', function (e) {
      var t;
      if (e.target.closest('[data-bnyeni]')) { go('bilgi-sihirbaz'); return; }
      if ((t = e.target.closest('[data-ncopy]'))) { var n = S.getNot(t.dataset.ncopy); if (n) copyText(notTam(n)); return; }
      if ((t = e.target.closest('[data-ndel]'))) {
        var nd = S.getNot(t.dataset.ndel); if (!nd) return;
        confirmBox('Bilgi notunu sil', '<p><b>' + esc(nd.konu || 'Bu not') + '</b> kalıcı olarak silinecek. Bu işlem geri alınamaz.</p>', 'Sil', true).then(function (ok) {
          if (ok) S.deleteNot(nd.id).then(function () { App.toast('Bilgi notu silindi.'); viewBilgiNotlari(); });
        });
        return;
      }
      if ((t = e.target.closest('[data-bncopy]'))) { var cc = S.getCase(t.dataset.bncopy); if (cc) copyText(BN.kayit(cc).metin); return; }
      if ((t = e.target.closest('[data-bnc]'))) { openRecordBN(S.getCase(t.dataset.bnc)); return; }
      if ((t = e.target.closest('[data-not]'))) { var nn = S.getNot(t.dataset.not); go(nn && yarimNot(nn) ? 'bilgi-sihirbaz' : 'bilgi-notu', t.dataset.not); }
    });
  }

  function viewBilgiNotu(id) {
    var n = (id && S.getNot(id)) || S.newNot();
    var kayitli = !!S.getNot(n.id);
    main.innerHTML = '<div class="view"><div class="bn-top"><button class="btn sm" data-nav="bilgi-notlari">← Bilgi Notları</button><span class="meta" id="bn-meta">' +
      (kayitli ? 'Kayıtlı · ' + U.dt(n.guncelleme) : 'Yazmaya başlayınca kendiliğinden kaydedilir') + '</span></div>' +
      '<h1>Olay Bilgi Notu</h1><p class="lead">Olayı yazın; bilgi notu başlıkları ve girintiler kendiliğinden eklenir.</p>' +
      '<div class="banner sz-banner"><span>' + (!n.cevap ? 'Sorulara cevap vererek hazırlamak ister misiniz? Ne, Nerede, Ne zaman, Kim, Nasıl, Neden.' : n.uretilen == null ? 'Bu notun 5N1K soruları yarım kaldı.' : n.metin !== n.uretilen ? 'Bu not 5N1K sorularıyla hazırlandı, sonra elle düzeltildi.' : 'Bu not 5N1K sorularıyla hazırlandı.') +
      '</span><button type="button" class="btn sm blue" id="n-5n1k">' + (!n.cevap ? '5N1K sorularıyla hazırla' : n.uretilen == null ? 'Sorulara devam et' : 'Cevapları düzenle') + '</button></div>' +
      (App.notSupheliler(n).length ? '<div class="banner sz-banner" style="border-color:var(--suc)"><span>Şüpheli suçüstü yakalandıysa evrakı bu bilgilerle açın; olay saati, yer, suç, anlatım, şüpheli ve mağdur yeniden yazılmaz.</span><span class="row" style="gap:6px;flex-wrap:wrap">' +
        App.notSupheliler(n).map(function (p, i) { return '<button type="button" class="btn sm suc" data-nevrak="' + i + '">' + esc(U.formatName(p.ad)) + ' için suçüstü evrakı</button>'; }).join('') + '</span></div>' : '') +
      (n.cevap ? '<div class="banner sz-banner"><span>Savcının talimatlarını almak, kişilerin ifadelerini ve tüm evrakı tek dosyada yürütmek için olayı tahkikat dosyasına aktarın.</span><button type="button" class="btn sm" data-ndosya="1">Tahkikat dosyası aç</button></div>' : '') +
      '<div class="bn-grid"><div><div class="card"><div class="body">' +
      '<div class="f"><label>Konu</label><input id="n-konu" list="bn-konular" value="' + esc(n.konu) + '" placeholder="Ör. Yaralamalı Trafik Kazası"><datalist id="bn-konular">' +
      BN.KONULAR.map(function (k) { return '<option value="' + esc(k) + '">'; }).join('') + '</datalist></div>' +
      '<div class="grid" style="margin-top:12px"><div class="f"><label>Olay tarihi ve saati</label><div class="row"><input type="datetime-local" id="n-tarih" value="' + esc(n.tarih) + '"><button type="button" class="btn sm" id="n-simdi">Şimdi</button></div></div>' +
      '<div class="f"><label>Olay yeri</label><input id="n-yer" value="' + esc(n.yer) + '" placeholder="Ör. Bezirgan Mahallesi"></div></div>' +
      '<div class="f" style="margin-top:12px"><label>Açıklama <button type="button" class="linkbtn" id="n-giris" title="Tarih, saat ve yerden giriş cümlesi yazar">Giriş cümlesini ekle</button></label>' +
      '<textarea id="n-metin" rows="11" placeholder="Olayı yazın. Her satır ayrı paragraf olur. Kalın yazmak için yıldız arasına alın: *Ahmet YILMAZ*">' + esc(n.metin) + '</textarea>' +
      '<div class="hint">Her satır girintili ayrı bir paragraf olarak yazılır.</div></div>' +
      '</div></div></div>' +
      '<div class="bn-side"><div class="bn-prevhead">' + kalipSeg('n-kalip', n.kalip) + '<span style="flex:1"></span>' + (canShare ? '<button class="btn" id="n-share">Paylaş</button>' : '') + '<button class="btn primary" id="n-copy">Kopyala</button></div>' +
      '<div class="bn-wa-lbl">WhatsApp’ta görünümü</div><div class="bn-wa-bg"><div class="bn-wa" id="n-wa"></div></div></div></div>' +
      '<div class="row" style="gap:8px;margin-top:18px"><button class="btn danger" id="n-sil">' + (kayitli ? 'Notu sil' : 'Vazgeç') + '</button></div></div>';
    var root = main.querySelector('.view');
    function dolu() { return !!(U.trim(n.konu) || U.trim(n.metin) || n.tarih || U.trim(n.yer)); }
    function ciz() { $('#n-wa').innerHTML = BN.html(notTam(n)); }
    function degisti() { ciz(); if (dolu()) { saveNot(n); $('#n-sil').textContent = 'Notu sil'; } }
    ciz();
    /* Konu, tarih ve yer 5N1K cevaplarıyla eşit tutulur; "Cevapları düzenle" eski değeri getirmesin */
    function esle(k, v) { n[k] = v; if (n.cevap) n.cevap[k] = v; degisti(); }
    $('#n-konu').addEventListener('input', function (e) { esle('konu', e.target.value); });
    $('#n-tarih').addEventListener('input', function (e) { esle('tarih', e.target.value); });
    $('#n-yer').addEventListener('input', function (e) { esle('yer', e.target.value); });
    $('#n-metin').addEventListener('input', function (e) { n.metin = e.target.value; degisti(); });
    $('#n-simdi').addEventListener('click', function () { var t = U.toLocal(new Date()); $('#n-tarih').value = t; esle('tarih', t); });
    $('#n-giris').addEventListener('click', function () {
      var g = BN.giris(n.tarih, n.yer), ta = $('#n-metin');
      if (U.trim(ta.value).indexOf(U.trim(g)) === 0) { ta.focus(); return; }
      ta.value = g + ta.value.replace(/^\s+/, ''); n.metin = ta.value; degisti();
      ta.focus(); ta.setSelectionRange(g.length, g.length);
    });
    $('#n-kalip').addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      n.kalip = b.dataset.v; st().varsayilan.bnKalip = n.kalip; S.save();
      $$('#n-kalip button').forEach(function (x) { x.classList.toggle('on', x === b); }); degisti();
    });
    $('#n-copy').addEventListener('click', function () { flushNot(); copyText(notTam(n)); });
    $('#n-5n1k').addEventListener('click', function () { var kayitli2 = !!S.getNot(n.id) || !!pendingNot; flushNot(); go('bilgi-sihirbaz', kayitli2 ? n.id : null); });
    if (canShare) $('#n-share').addEventListener('click', function () { flushNot(); shareText(notTam(n)); });
    $('#n-sil').addEventListener('click', function () {
      if (!S.getNot(n.id) && !pendingNot) { go('bilgi-notlari'); return; }
      confirmBox('Bilgi notunu sil', '<p><b>' + esc(n.konu || 'Bu not') + '</b> kalıcı olarak silinecek. Bu işlem geri alınamaz.</p>', 'Sil', true).then(function (ok) {
        if (!ok) return;
        clearTimeout(notTimer); pendingNot = null;
        S.deleteNot(n.id).then(function () { App.toast('Bilgi notu silindi.'); go('bilgi-notlari'); });
      });
    });
    root.addEventListener('click', function (e) {
      var nb = e.target.closest('[data-nav]'); if (nb) { go(nb.dataset.nav); return; }
      if (e.target.closest('[data-ndosya]')) { flushNot(); go('dosya', { notId: n.id }); return; }
      var ev = e.target.closest('[data-nevrak]');
      if (ev) { flushNot(); T.Asistan.sucustuSor(function (so) { go('yeni-sucustu', { sonuc: so, notId: n.id, kisi: +ev.dataset.nevrak }); }); }
    });
  }

  /* 5N1K cevaplarından suçüstü kaydına: aynı bilgiler ikinci kez yazılmasın */
  var MAGDUR_ROL = ['magdur', 'yarali', 'musteki'];
  function nottanDoldur(c, cv, i) {
    var sup = (cv.kisiler || []).filter(function (p) { return p.rol === 'supheli' && U.trim(p.ad); })[i];
    var mag = (cv.kisiler || []).filter(function (p) { return MAGDUR_ROL.indexOf(p.rol) >= 0 && U.trim(p.ad); })[0];
    var tarihMi = function (y) { var d = U.normDate(U.trim(y || '')); return /^\d{2}\.\d{2}\.\d{4}$/.test(d) ? d : ''; };
    c.olay.olayZamani = cv.tarih || ''; c.olay.yer = U.trim(cv.yer);
    c.emir.suc = U.trim(cv.konu).replace(/\s+(olayı|olay)$/i, '');
    c.olay.anlatim = String(cv.nasil || '').split(/\r?\n/).map(U.trim).filter(Boolean).join(' ').replace(/[.\s]+$/, '');
    if (sup) { c.kisi.ad = U.formatName(sup.ad); c.kisi.tc = U.trim(sup.tc); c.kisi.dogumTarihi = tarihMi(sup.yas); c.kisi.dogumYeri = U.titleCase(sup.dyeri || ''); }
    if (mag) { c.magdur.ad = U.formatName(mag.ad); c.magdur.tc = U.trim(mag.tc); c.magdur.dogumTarihi = tarihMi(mag.yas); c.magdur.dogumYeri = U.titleCase(mag.dyeri || ''); }
    if (cv.islem && U.trim(cv.islem.savciYer)) c.savci.yer = U.titleCase(cv.islem.savciYer);
    if (U.trim(cv.birim)) c.bilgiNotu = { birim: U.trim(cv.birim) };
  }
  App.notSupheliler = function (n) { return n && n.cevap ? (n.cevap.kisiler || []).filter(function (p) { return p.rol === 'supheli' && U.trim(p.ad); }) : []; };

  /* ---------- 5N1K soru sihirbazı (olay bilgi notu) ---------- */
  var ADIMLAR = [
    { id: 'ne', kisa: 'Ne?', soru: 'Ne oldu?', aciklama: 'Olayın konusu bilgi notunun KONU satırına yazılır.' },
    { id: 'nerede', kisa: 'Nerede?', soru: 'Olay nerede oldu?', aciklama: 'Mahalle, köy, mevki veya yol adını yazın. İl ve ilçe Sabit Bilgiler’den alınır, ek kendiliğinden eklenir.' },
    { id: 'zaman', kisa: 'Ne zaman?', soru: 'Olay ne zaman oldu?', aciklama: 'Olayın meydana geldiği tarih ve saat.' },
    { id: 'kim', kisa: 'Kim?', soru: 'Olaya kimler karıştı, kim müdahale etti?', aciklama: 'Olaya müdahale eden birimi ve olaydaki kişileri sıfatlarıyla ekleyin. Bilmediğiniz bilgileri boş bırakın; adı yazılmayan kişi nota eklenmez.' },
    { id: 'nasil', kisa: 'Nasıl?', soru: 'Olay nasıl meydana geldi?', aciklama: 'Tarih, saat ve yer başa kendiliğinden yazılır; siz olayın nasıl gerçekleştiğini anlatın.' },
    { id: 'neden', kisa: 'Neden?', soru: 'Olay neden meydana geldi?', aciklama: 'Kısaca nedeni yazın; cümle şöyle kurulur: “Olayın ___ nedeniyle meydana geldiği değerlendirilmektedir.” Tam bir cümle yazarsanız olduğu gibi eklenir.' },
    { id: 'sonuc', kisa: 'Sonuç', soru: 'Hangi işlemler yapıldı?', aciklama: 'İşaretlediğiniz işlemler bilgi notunun son paragrafına yazılır.' }
  ];
  function viewSihirbaz(arg) {
    var id = arg && typeof arg === 'object' ? arg.id : arg;
    var n = (id && S.getNot(id)) || S.newNot();
    if (!n.cevap) { n.cevap = BN.bosCevap(); n.cevap.konu = n.konu || ''; n.cevap.tarih = n.tarih || ''; n.cevap.yer = n.yer || ''; }
    var cv = n.cevap;
    if (!cv.islem) cv.islem = BN.bosCevap().islem;
    if (!cv.kisiler) cv.kisiler = [];
    var adim = (arg && arg.adim) || 0;
    function dolu() { return !!(U.trim(cv.konu) || U.trim(cv.yer) || cv.tarih || U.trim(cv.nasil) || U.trim(cv.neden) || cv.kisiler.length); }
    function degisti() { n.konu = cv.konu; n.tarih = cv.tarih; n.yer = cv.yer; if (dolu()) saveNot(n); onizle(); }
    function onizle() {
      var r = BN.besN(cv), el = $('#sz-wa'); if (!el) return;
      el.innerHTML = BN.html(BN.serbest({ konu: cv.konu, kalip: n.kalip, metin: r.metin }));
      adimlariGuncelle();
      var ek = $('#sz-eksik'); if (ek) ek.innerHTML = eksikBandi();
      var il = $('#sz-ileri'); if (il) il.hidden = !ileriTarih();
    }
    function fld(label, inner, hint) { return '<div class="f"><label>' + label + '</label>' + inner + (hint ? '<div class="hint">' + hint + '</div>' : '') + '</div>'; }
    /* Adım cevaplandı mı (adım çubuğunda yeşil görünür) */
    function cevapli(i) {
      var a = ADIMLAR[i].id, is = cv.islem;
      if (a === 'ne') return !!U.trim(cv.konu);
      if (a === 'nerede') return !!U.trim(cv.yer);
      if (a === 'zaman') return !!cv.tarih;
      if (a === 'kim') return cv.kisiler.some(function (p) { return U.trim(p.ad); });
      if (a === 'nasil') return !!U.trim(cv.nasil);
      if (a === 'neden') return !!(U.trim(cv.neden) || cv.nedenYok);
      return !!(is.saglik || is.oyi || is.gozalti || is.savci || is.devam || U.trim(cv.diger));
    }
    function adimlariGuncelle() { $$('.sz-adim').forEach(function (b, i) { b.classList.toggle('tamam', cevapli(i)); }); }
    function ileriTarih() { var d = U.parse(cv.tarih); return !!(d && d.getTime() > Date.now() + 10 * 60000); }
    /* Son adımda boş kalan sorular, tıklanınca o soruya gidilir */
    function eksikBandi() {
      var r = BN.besN(cv); if (!r.eksik.length) return '';
      return '<div class="banner warn sz-eksik"><b>Kontrol edin:</b> ' + r.eksik.map(function (e) {
        var i = -1; ADIMLAR.forEach(function (x, j) { if (e.indexOf(x.kisa) === 0) i = j; });
        return i >= 0 ? '<button type="button" class="linkbtn" data-git="' + i + '">' + esc(e) + '</button>' : esc(e);
      }).join(', ') + '<div class="hint" style="margin-top:4px">Boş bırakılan bilgiler notta yer almaz veya “…” olarak kalır.</div></div>';
    }
    function kisiKart(p, i) {
      var tcTag = U.trim(p.tc) ? (U.tcValid(p.tc) ? ' <span class="tag ok">Geçerli</span>' : ' <span class="tag bad">Hatalı</span>') : '';
      return '<div class="sz-kisi" data-i="' + i + '"><div class="sz-kisi-bas"><b>' + (i + 1) + '. kişi</b><span style="flex:1"></span>' +
        '<button type="button" class="btn sm danger" data-ksil="' + i + '">Kaldır</button></div>' +
        '<button type="button" class="linkbtn sz-kps" data-kps="' + i + '">UYAP / KPS metninden doldur</button>' +
        '<div class="grid">' +
        fld('Sıfatı', '<select data-k="rol">' + BN.ROLLER.map(function (r) { return '<option value="' + r.id + '"' + (p.rol === r.id ? ' selected' : '') + '>' + esc(r.ad) + '</option>'; }).join('') + '</select>') +
        fld('Adı Soyadı', '<input data-k="ad" value="' + esc(p.ad) + '" autocomplete="off">') +
        fld('T.C. Kimlik No<span data-tc>' + tcTag + '</span>', '<input data-k="tc" inputmode="numeric" maxlength="11" value="' + esc(p.tc) + '">') +
        fld('Doğum tarihi veya yaşı', '<input data-k="yas" value="' + esc(p.yas) + '" placeholder="Ör. 15.03.1990 veya 36">') +
        fld('Doğum yeri', '<input data-k="dyeri" value="' + esc(p.dyeri) + '">') +
        fld('Ek bilgi', '<input data-k="ek" value="' + esc(p.ek) + '" placeholder="Ör. 07 ABC 123 plakalı otomobil sürücüsü">') +
        '</div></div>';
    }
    function icerik() {
      var a = ADIMLAR[adim].id, ip = BN.ipucu(cv.konu), is = cv.islem;
      if (a === 'ne') return fld('Olayın konusu', '<input id="sz-konu" list="bn-konular" value="' + esc(cv.konu) + '" placeholder="Ör. Yaralamalı Trafik Kazası"><datalist id="bn-konular">' + BN.KONULAR.map(function (k) { return '<option value="' + esc(k) + '">'; }).join('') + '</datalist>') +
        '<div class="sz-chips">' + BN.KONULAR.slice(0, 12).map(function (k) { return '<button type="button" class="chip' + (cv.konu === k ? ' on' : '') + '" data-konu="' + esc(k) + '">' + esc(k) + '</button>'; }).join('') + '</div>';
      if (a === 'nerede') return fld('Olay yeri', '<input id="sz-yer" value="' + esc(cv.yer) + '" placeholder="Ör. Gelemiş Mahallesi">', 'Metinde: ' + esc(BN.baslik(st().birim.il || '…')) + ' İli, ' + esc(BN.baslik(st().birim.ilce || '…')) + ' İlçesi, <b id="sz-yer-ek">' + esc(U.trim(cv.yer) ? BN.bulunma(cv.yer) : '…') + '</b>');
      if (a === 'zaman') return fld('Tarih ve saat', '<div class="row"><input type="datetime-local" id="sz-tarih" value="' + esc(cv.tarih) + '"><button type="button" class="btn sm" id="sz-simdi">Şimdi</button></div>') +
        '<div class="banner warn" id="sz-ileri" style="margin:12px 0 0"' + (ileriTarih() ? '' : ' hidden') + '>Girilen tarih ileri bir zaman. Lütfen kontrol edin.</div>';
      if (a === 'kim') return fld('Olaya müdahale eden birim', '<input id="sz-birim" list="bn-birimler" value="' + esc(cv.birim) + '" placeholder="Ör. Kalkan J.Krk.K.lığı ve 15/27 JASAT"><datalist id="bn-birimler">' + birimOnerileri().map(function (b) { return '<option value="' + esc(b) + '">'; }).join('') + '</datalist>', 'Metinde: “Olay yerine … ekiplerince intikal edilmiştir.” Boş bırakırsanız bu cümle yazılmaz.') +
        '<div class="sz-kisiler">' + (cv.kisiler.length ? cv.kisiler.map(kisiKart).join('') : '<div class="hint" style="margin:12px 0">Henüz kişi eklenmedi.</div>') + '</div>' +
        '<button type="button" class="btn" id="sz-kekle">+ Kişi ekle</button>';
      if (a === 'nasil') return '<div class="sz-onek">' + esc(BN.giris(cv.tarih, cv.yer).replace(/[,\s]+$/, '')) + ', …</div>' +
        fld('Olay nasıl gerçekleşti?', '<textarea id="sz-nasil" rows="5" placeholder="Ör. ' + esc(ip.nasil) + '">' + esc(cv.nasil) + '</textarea>', 'Büyük harfle başlasanız da cümlenin devamı olarak küçültülür; kişi ve yer adları korunur. Her satır ayrı cümle olur.') +
        (T.YZ && T.YZ.acik() ? '<button type="button" class="linkbtn" data-sz="yz" style="margin-top:6px">Yazımı ve dili düzelt (yapay zekâ)</button>' : '');
      if (a === 'neden') return fld('Olayın nedeni', '<input id="sz-neden" autocapitalize="none" value="' + esc(cv.neden) + '"' + (cv.nedenYok ? ' disabled' : '') + ' placeholder="' + esc(ip.neden ? 'Ör. ' + ip.neden : 'Ör. şahıslar arasındaki husumet') + '">') +
        '<label class="chk"><input type="checkbox" id="sz-nyok"' + (cv.nedenYok ? ' checked' : '') + '> Nedeni henüz belli değil (“Olayın nedenine yönelik çalışmalar devam etmektedir.”)</label>';
      return '<label class="chk"><input type="checkbox" data-is="saglik"' + (is.saglik ? ' checked' : '') + '> Yaralı/yaralılar 112 ekiplerince hastaneye kaldırıldı</label>' +
        '<div class="sz-alt"' + (is.saglik ? '' : ' hidden') + ' data-alt="saglik">' + fld('Hastane', '<input data-isv="hastane" value="' + esc(is.hastane) + '" placeholder="Ör. Kaş Devlet Hastanesi">') + '</div>' +
        '<label class="chk"><input type="checkbox" data-is="oyi"' + (is.oyi ? ' checked' : '') + '> Olay yeri inceleme yapıldı</label>' +
        '<label class="chk"><input type="checkbox" data-is="gozalti"' + (is.gozalti ? ' checked' : '') + '> Şüpheli/şüpheliler yakalanıp gözaltına alındı</label>' +
        '<label class="chk"><input type="checkbox" data-is="savci"' + (is.savci ? ' checked' : '') + '> Nöbetçi Cumhuriyet Savcısına bilgi verildi</label>' +
        '<div class="sz-alt"' + (is.savci ? '' : ' hidden') + ' data-alt="savci">' + fld('Savcılık yeri', '<input data-isv="savciYer" value="' + esc(is.savciYer) + '" placeholder="Ör. Kaş">') + '</div>' +
        '<label class="chk"><input type="checkbox" data-is="devam"' + (is.devam ? ' checked' : '') + '> Tahkikata devam ediliyor</label>' +
        fld('Diğer işlemler', '<textarea id="sz-diger" rows="3" placeholder="Her satır ayrı cümle olarak eklenir. Ör. Araçlar çekici ile otoparka çekilmiştir.">' + esc(cv.diger) + '</textarea>') +
        '<div id="sz-eksik">' + eksikBandi() + '</div>';
    }
    function ciz() {
      var son = adim === ADIMLAR.length - 1, A = ADIMLAR[adim];
      main.innerHTML = '<div class="view sz"><div class="bn-top"><button class="btn sm" data-sz="liste">← Bilgi Notları</button><span class="meta" id="bn-meta">' + (S.getNot(n.id) ? 'Kayıtlı · cevaplar kendiliğinden kaydedilir' : 'Cevaplar kendiliğinden kaydedilir') + '</span></div>' +
        '<h1>5N1K ile Bilgi Notu</h1>' +
        '<div class="sz-adimlar">' + ADIMLAR.map(function (x, i) { return '<button type="button" class="sz-adim' + (i === adim ? ' on' : '') + (cevapli(i) ? ' tamam' : '') + '" data-git="' + i + '"><span>' + (i + 1) + '</span>' + x.kisa + '</button>'; }).join('') + '</div>' +
        '<div class="card sz-kart"><div class="body"><div class="sz-soru"><span class="sz-n">' + A.kisa.toLocaleUpperCase('tr-TR') + '</span><h2>' + A.soru + '</h2></div><p class="sz-acik">' + A.aciklama + '</p>' + icerik() +
        '<div class="sz-nav"><button type="button" class="btn" data-sz="geri"' + (adim ? '' : ' disabled') + '>← Geri</button><span style="flex:1"></span>' +
        (son ? '<button type="button" class="btn primary" data-sz="bitir">Bilgi notunu hazırla</button>' : '<button type="button" class="btn primary" data-sz="ileri">İleri →</button>') + '</div></div></div>' +
        '<div class="sz-alt-link"><button type="button" class="linkbtn" data-sz="serbest">Soruları atla, açıklamayı kendim yazacağım</button></div>' +
        '<div class="bn-wa-lbl">Şu ana kadar hazırlanan bilgi notu</div><div class="bn-wa-bg"><div class="bn-wa" id="sz-wa"></div></div></div>';
      bagla(); onizle();
      var bar = $('.sz-adimlar'), on = $('.sz-adim.on');   /* telefonda etkin adım görünür kalsın */
      if (bar && on) bar.scrollLeft = on.offsetLeft - bar.offsetLeft - (bar.clientWidth - on.offsetWidth) / 2;
      var f = $('.sz-kart input:not([type=checkbox]), .sz-kart textarea');
      if (f && !matchMedia('(pointer: coarse)').matches) f.focus();
    }
    function bitir() {
      flushNot();
      var r = BN.besN(cv);
      function uygula() {
        n.metin = r.metin; n.uretilen = r.metin; n.konu = cv.konu; n.tarih = cv.tarih; n.yer = cv.yer;
        S.upsertNot(n).then(function () { go('bilgi-notu', n.id); App.toast(r.eksik.length ? 'Bilgi notu hazırlandı. Boş kalan sorular: ' + r.eksik.join(', ') : 'Bilgi notu hazırlandı. Kontrol edip kopyalayın.', r.eksik.length ? '' : 'ok'); });
      }
      if (U.trim(n.metin) && n.metin !== n.uretilen) {
        confirmBox('Açıklama yeniden hazırlanacak', '<p>Açıklamada elle yaptığınız değişiklikler, cevaplardan yeniden hazırlanan metinle değiştirilecek.</p>', 'Yeniden hazırla').then(function (ok) { if (ok) uygula(); });
      } else uygula();
    }
    function bagla() {
      var root = main.querySelector('.view');
      root.addEventListener('click', function (e) {
        var b = e.target.closest('[data-sz],[data-git],[data-konu],[data-ksil],[data-kps],#sz-kekle,#sz-simdi'); if (!b) return;
        if (b.dataset.sz === 'liste') { go('bilgi-notlari'); return; }
        if (b.dataset.sz === 'serbest') { if (dolu()) { flushNot(); go('bilgi-notu', n.id); } else go('bilgi-notu'); return; }
        if (b.dataset.sz === 'geri') { adim = Math.max(0, adim - 1); ciz(); window.scrollTo(0, 0); main.scrollTop = 0; return; }
        if (b.dataset.sz === 'ileri') { adim = Math.min(ADIMLAR.length - 1, adim + 1); ciz(); window.scrollTo(0, 0); main.scrollTop = 0; return; }
        if (b.dataset.sz === 'bitir') { bitir(); return; }
        if (b.dataset.sz === 'yz') {
          T.YZ.duzelt({ baslik: 'Anlatımı düzelt', tur: 'resmi', metin: cv.nasil, adlar: cv.kisiler.map(function (p) { return U.formatName(p.ad); }),
            uygula: function (yeni) { cv.nasil = yeni; var ta = $('#sz-nasil'); if (ta) ta.value = yeni; degisti(); } });
          return;
        }
        if (b.dataset.git) { adim = +b.dataset.git; ciz(); return; }
        if (b.dataset.konu) { cv.konu = b.dataset.konu; degisti(); adim = 1; ciz(); window.scrollTo(0, 0); main.scrollTop = 0; return; }
        if (b.id === 'sz-simdi') { cv.tarih = U.toLocal(new Date()); $('#sz-tarih').value = cv.tarih; degisti(); return; }
        if (b.id === 'sz-kekle') {
          var ip = BN.ipucu(cv.konu);
          cv.kisiler.push({ rol: ip.roller[cv.kisiler.length] || ip.roller[ip.roller.length - 1] || 'diger', ad: '', tc: '', yas: '', dyeri: '', ek: '' });
          degisti(); ciz();
          var kartlar = $$('.sz-kisi'); var son = kartlar[kartlar.length - 1];
          if (son) { son.scrollIntoView({ block: 'center' }); var adI = $('[data-k=ad]', son); if (adI) adI.focus(); }
          return;
        }
        if (b.dataset.ksil) { cv.kisiler.splice(+b.dataset.ksil, 1); degisti(); ciz(); return; }
        if (b.dataset.kps) {
          var i = +b.dataset.kps;
          modal('<h2>UYAP / KPS metninden doldur</h2><div class="mbody"><p class="hint">KPS sorgusunu veya UYAP kaydını kopyalayıp yapıştırın. Adı, T.C., doğum tarihi ve doğum yeri alınır.</p><textarea class="inp" id="kps-t" rows="8"></textarea></div>' +
            '<div class="mfoot"><button class="btn" data-x="0">Vazgeç</button><button class="btn primary" data-x="1">Doldur</button></div>', function (el) {
            el.addEventListener('click', function (ev) {
              var x = ev.target.closest('[data-x]'); if (!x) return;
              if (x.dataset.x === '1') {
                var f = T.Parse.parse($('#kps-t', el).value), p = cv.kisiler[i];
                if (!f.ad && !f.tc) { App.toast('Metinde ad veya T.C. bulunamadı.', 'err'); return; }
                if (f.ad) p.ad = U.formatName(f.ad); if (f.tc) p.tc = f.tc;
                if (f.dogumTarihi) p.yas = U.normDate(f.dogumTarihi); if (f.dogumYeri) p.dyeri = U.titleCase(f.dogumYeri);
                closeModal(); degisti(); ciz(); App.toast('Kişi bilgileri dolduruldu. Lütfen kontrol edin.', 'ok');
              } else closeModal();
            });
          });
        }
      });
      root.addEventListener('input', function (e) {
        var t = e.target, kart = t.closest('.sz-kisi');
        if (kart && t.dataset.k) {
          var p = cv.kisiler[+kart.dataset.i]; p[t.dataset.k] = t.value;
          if (t.dataset.k === 'tc') { var tg = $('[data-tc]', kart); tg.innerHTML = U.trim(t.value) ? (U.tcValid(t.value) ? ' <span class="tag ok">Geçerli</span>' : ' <span class="tag bad">Hatalı</span>') : ''; }
        } else if (t.id === 'sz-konu') cv.konu = t.value;
        else if (t.id === 'sz-yer') { cv.yer = t.value; $('#sz-yer-ek').textContent = U.trim(t.value) ? BN.bulunma(t.value) : '…'; }
        else if (t.id === 'sz-tarih') cv.tarih = t.value;
        else if (t.id === 'sz-birim') cv.birim = t.value;
        else if (t.id === 'sz-nasil') cv.nasil = t.value;
        else if (t.id === 'sz-neden') cv.neden = t.value;
        else if (t.id === 'sz-diger') cv.diger = t.value;
        else if (t.dataset.isv) cv.islem[t.dataset.isv] = t.value;
        else return;
        degisti();
      });
      root.addEventListener('change', function (e) {
        var t = e.target;
        if (t.id === 'sz-nyok') { cv.nedenYok = t.checked; $('#sz-neden').disabled = t.checked; degisti(); }
        else if (t.dataset.is) { cv.islem[t.dataset.is] = t.checked; var alt = $('[data-alt=' + t.dataset.is + ']'); if (alt) alt.hidden = !t.checked; degisti(); }
        else if (t.dataset.k === 'rol') { cv.kisiler[+t.closest('.sz-kisi').dataset.i].rol = t.value; degisti(); }
      });
      root.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' && e.target.tagName === 'INPUT' && !e.target.closest('.sz-kisi') && e.target.type !== 'checkbox') {
          e.preventDefault(); var nb = $('[data-sz=ileri]') || $('[data-sz=bitir]'); if (nb) nb.click();
        }
      });
    }
    ciz();
  }

  function tahkikatSoru(hayir) {
    main.innerHTML = '<div class="view tk-soru tk-v"><h1>Tahkikat</h1>' +
      '<div class="tk-kart"><h2>Savcı ile görüştün mü?</h2><p>Tahkikat dosyası savcının talimatlarına göre açılır. Talimatları aldıysanız <b>Evet</b> deyin.</p></div>' +
      (hayir ? '<div class="tk-kart tk-uyari tk-ara" role="alert"><h2>Savcıyı ara ve talimat al.</h2><p>Talimat alınmadan dosya açılmaz.</p></div>' +
        '<div class="tk-kart"><b class="tk-kb">Görüşmede bildirin</b><ul class="tk-madde">' +
        '<li>Olayın tarihi, saati ve yeri</li><li>Olayın kısaca nasıl olduğu ve suç türü</li>' +
        '<li>Şüpheli, mağdur, müşteki ve tanıkların kimlikleri</li><li>Yaralı olup olmadığı, şüphelinin yakalanıp yakalanmadığı</li>' +
        '<li>Ele geçen delil / eşya ve kamera kaydı olup olmadığı</li></ul>' +
        '<p class="tk-not">Savcının adını, görüşme saatini ve verdiği her talimatı not alın.</p></div>' : '') +
      '<div class="tk-alt">' + (hayir
        ? '<button type="button" class="btn primary tk-btn" data-tk="evet">Savcıyla görüştüm, talimatları seç</button><button type="button" class="btn tk-btn tk-hayalet" data-tk="geri">‹ Geri</button>'
        : '<button type="button" class="btn primary tk-btn" data-tk="evet">Evet, görüştüm</button><button type="button" class="btn tk-btn tk-ikincil" data-tk="hayir">Hayır, henüz görüşmedim</button>') +
      '</div></div>';
    main.querySelector('.tk-soru').addEventListener('click', function (e) {
      var b = e.target.closest('[data-tk]'); if (!b) return;
      if (b.dataset.tk === 'hayir') { tahkikatSoru(true); var k = $('.tk-ara'); if (k) k.scrollIntoView({ block: 'nearest' }); return; }
      if (b.dataset.tk === 'geri') { tahkikatSoru(false); return; }
      tahkikatSuc();
    });
  }
  /* Evet → suç tasnifi: suça göre savcının olağan talimatları önerilir */
  var tkSavci = '';   /* Tahkikat akışında yazılan, görüşülen savcının adı */
  var tkHedef = null; /* Yeni Olay'dan gelindiyse talimatların ekleneceği taslak dosyanın id'si */
  function tkDosya() {
    var d = tkHedef ? S.al('dosyalar', tkHedef) : null; tkHedef = null;
    if (!d) return S.newDosya();
    d.taslak = false; d.kisiler.forEach(function (k) { if (U.trim(k.ad)) k.ad = U.formatName(k.ad); });
    return d;
  }
  /* Yeni Olay ekranından: kayıtlı olay taslağı için savcı görüşmesi */
  App.tahkikatOlay = function (id) {
    var d = S.al('dosyalar', id); if (!d) return;
    tkHedef = id; if (U.trim(d.savci.ad)) tkSavci = d.savci.ad;
    tahkikatSuc();
  };
  function tkSavciYaz(d) { if (U.trim(tkSavci)) d.savci.ad = U.formatName(tkSavci); }
  function tahkikatSuc() {
    var SUC = T.Dosya.suclar();
    var adlar = st().savcilar.map(function (x) { return x.ad; }).concat(S.data.dosyalar.map(function (x) { return x.savci.ad; })).filter(function (x, i, a) { return U.trim(x) && a.indexOf(x) === i; });
    main.innerHTML = '<div class="view tk-soru tk-v"><h1>Tahkikat</h1><p class="lead">Savcı ile görüşüldü. Suçun türünü seçin; o suçta savcının olağan talimatları gelsin.</p>' +
      '<div class="f tk-savci"><label for="tk-savci">Görüştüğün Cumhuriyet savcısı</label><input id="tk-savci" list="tk-savci-l" autocomplete="off" placeholder="Adı SOYADI (isteğe bağlı)" value="' + esc(tkSavci) + '"><datalist id="tk-savci-l">' + adlar.map(function (x) { return '<option value="' + esc(x) + '">'; }).join('') + '</datalist></div>' +
      (tkHedef && S.al('dosyalar', tkHedef) ? '<div class="banner">Olay: ' + esc(T.Dosya.baslik(S.al('dosyalar', tkHedef))) + '. Seçtiğiniz talimatlar bu olayın dosyasına eklenir; olay bilgileri ve şahıslar korunur.</div>' : '') +
      '<h2 class="tk-h2">Suç tasnifi</h2><div class="tk-suclar">' + SUC.map(function (s) { var hd = tkHedef && S.al('dosyalar', tkHedef); return '<button type="button" class="tk-suc' + (hd && hd.olay.sucId === s.id ? ' secili' : '') + '" data-suc="' + s.id + '"><b>' + esc(s.ad || '(adsız)') + '</b><span>' + esc(s.kanun || (s.talimatlar.length + ' talimat')) + '</span></button>'; }).join('') +
      '<button type="button" class="tk-suc" data-suc=""><b>Diğer suç</b><span>Talimatları havuzdan seç</span></button></div>' +
      '<p class="tk-yonet"><button type="button" class="linkbtn" data-yonet="1">Suç tasnifi ekle veya talimatlarını düzenle ›</button></p>' +
      '<div class="tk-alt"><button type="button" class="btn tk-btn tk-hayalet" data-geri="1">‹ Geri</button></div></div>';
    main.querySelector('#tk-savci').addEventListener('input', function (e) { tkSavci = e.target.value; });
    main.querySelector('.tk-soru').addEventListener('click', function (e) {
      if (e.target.closest('[data-geri]')) { if (tkHedef) { var id = tkHedef; tkHedef = null; go('olay', id); } else tahkikatSoru(false); return; }
      if (e.target.closest('[data-yonet]')) { tkHedef = null; go('suclar'); return; }
      var b = e.target.closest('[data-suc]'); if (!b) return;
      if (!b.dataset.suc) { var d = tkDosya(); d.savci.gorusme = U.now(); tkSavciYaz(d); tkSavci = ''; T.Dosya.havuzAcilsin = true; go('dosya', d); return; }
      tahkikatTalimat(T.Dosya.sucBul(b.dataset.suc));
    });
  }
  /* Suça göre talimat listesi: savcının verdikleri işaretli bırakılır; kişiye ait talimatta ad yazılabilir */
  function tahkikatTalimat(suc) {
    var ROLAD = { supheli: 'Şüphelinin', magdur: 'Mağdurun', musteki: 'Müştekinin', tanik: 'Tanığın' };
    var ROLS = T.Dosya.ROL, DS = T.Dosya;
    /* Şablon kopyalanır: burada yapılan işaret ve metin değişiklikleri yalnız bu tahkikata aittir */
    var hedefD = tkHedef ? S.al('dosyalar', tkHedef) : null;
    var satir = T.Olay.talimatSatirlari(hedefD || { kisiler: [] }, suc.talimatlar);
    var savciAd = U.trim(tkSavci) ? U.formatName(tkSavci) : '';
    main.innerHTML = '<div class="view tk-soru tk-v"><h1>' + esc(suc.ad) + '</h1><p class="lead">' + [savciAd ? 'Savcı: ' + esc(savciAd) : '', esc(suc.kanun || '')].filter(Boolean).join(' · ') + '. Sık verilenler üstte ve <b>sık</b> etiketli; <b>savcının gerçekten verdiği talimatları işaretleyin</b>, kişilerin adını yazın. Metni farklıysa ✎ ile yalnız bu dosya için düzeltin.</p>' +
      (U.trim(suc.aciklama) ? '<div class="banner">' + esc(suc.aciklama) + '</div>' : '') +
      '<div class="tk-tl" id="tk-tl"></div>' +
      '<details class="tk-ozel" id="tk-ozel"><summary class="tk-ekle">+ Listede olmayan talimat ekle</summary>' + '<div class="grid">' +
      '<div class="f full"><label>Savcının talimatı</label><input id="tko-metin" autocomplete="off" placeholder="Ör. Olay yerindeki işyeri sahibinin beyanı alınsın"></div>' +
      '<div class="f"><label>Kime ait?</label><select id="tko-rol"><option value="">Olaya ait (kişi yok)</option>' + Object.keys(ROLS).map(function (r) { return '<option value="' + r + '">' + ROLS[r].ad + '</option>'; }).join('') + '</select></div>' +
      '<div class="f" id="tko-adf" hidden><label>Kişinin adı soyadı</label><input id="tko-ad" autocomplete="off" placeholder="İsteğe bağlı"></div>' +
      '<label class="chk full"><input type="checkbox" id="tko-kaydet" checked> “' + esc(suc.ad) + '” şablonuna da ekle (sonraki dosyalarda listede çıksın)</label>' +
      '<div class="f full"><button type="button" class="btn primary" data-tko="1">Listeye ekle</button></div></div></details>' +
      '<div class="tk-alt"><button type="button" class="btn primary tk-btn" data-tac="1" id="tk-ac">Tahkikat dosyasını aç</button><button type="button" class="btn tk-btn tk-hayalet" data-geri="1">‹ Suç tasnifine dön</button></div></div>';
    var v = main.querySelector('.tk-soru');
    function sayac() { var n = satir.filter(function (x) { return x.on; }).length; $('#tk-ac', v).textContent = 'Tahkikat dosyasını aç' + (n ? ' (' + n + ' talimat)' : ''); }
    function ciz() {
      $('#tk-tl', v).innerHTML = satir.map(function (x, i) {
        var r = x.h.rol && x.h.rol[0];
        return '<div class="tk-sec' + (x.on ? ' on' : '') + '" data-sr="' + i + '"><label class="tk-sec-ust"><input type="checkbox" data-ti="' + i + '"' + (x.on ? ' checked' : '') + '><span class="tk-kutu" aria-hidden="true"></span>' +
          '<span class="tk-sec-m"><b>' + esc(x.metin === x.h.metin && x.h.ad.indexOf('{') < 0 ? x.h.ad : DS.metinGoster(x.metin).replace(/\[AD\]/g, '…')) + (x.metin !== x.sablon ? ' <span class="tag auto">bu dosyada düzenlendi</span>' : '') + '</b><small>' + (x.sik ? '<span class="tk-sik">sık</span> ' : '') + (r ? esc(ROLS[r].ad) + ' · kişiye ait' : 'Olaya ait') + '</small></span></label>' +
          '<button type="button" class="tk-duzb" data-tduz="' + i + '" title="Bu dosya için düzenle" aria-label="Bu dosya için düzenle">✎</button>' +
          (x.duz ? '<div class="tk-duz"><textarea class="inp" data-tdm="' + i + '" rows="2">' + esc(DS.metinGoster(x.metin)) + '</textarea><small><b>[AD]</b> yazan yere kişinin adı gelir. Yalnız bu tahkikatta geçerli; şablon değişmez.' + (x.metin !== x.sablon ? ' <button type="button" class="linkbtn" data-tilk="' + i + '">Şablondaki hâline döndür</button>' : '') + '</small></div>' : '') +
          (r ? '<input class="inp tk-sec-ad" data-tad="' + i + '" value="' + esc(x.ad) + '" placeholder="' + ROLAD[r] + ' adı soyadı (isteğe bağlı)" aria-label="' + ROLAD[r] + ' adı soyadı" autocomplete="off">' : '') + '</div>';
      }).join('');
      sayac();
    }
    function isaretle(i, on) {
      satir[i].on = on;
      var r = $('[data-sr="' + i + '"]', v); if (r) r.classList.toggle('on', on);
      var c = $('[data-ti="' + i + '"]', v); if (c) c.checked = on;
      sayac();
    }
    ciz();
    v.addEventListener('change', function (e) {
      var t = e.target;
      if (t.dataset.ti != null) isaretle(+t.dataset.ti, t.checked);
      if (t.id === 'tko-rol') { $('#tko-adf', v).hidden = !t.value; }
    });
    /* Ad yazılınca talimat kendiliğinden işaretlenir */
    v.addEventListener('input', function (e) {
      var di = e.target.dataset.tdm; if (di != null) { var m = DS.metinAl(e.target.value); if (m) satir[+di].metin = m; isaretle(+di, true); return; }
      var i = e.target.dataset.tad; if (i == null) return;
      satir[+i].ad = e.target.value;
      if (U.trim(e.target.value)) isaretle(+i, true);
    });
    v.addEventListener('keydown', function (e) { if (e.key === 'Enter' && /^tko-/.test(e.target.id)) { e.preventDefault(); $('[data-tko]', v).click(); } });
    v.addEventListener('click', function (e) {
      if (e.target.closest('[data-geri]')) { tahkikatSuc(); return; }
      var dz = e.target.closest('[data-tduz]');
      if (dz) { var x0 = satir[+dz.dataset.tduz]; x0.duz = !x0.duz; ciz(); if (x0.duz) { var ta = $('[data-tdm="' + dz.dataset.tduz + '"]', v); ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length); } return; }
      var il = e.target.closest('[data-tilk]');
      if (il) { var x1 = satir[+il.dataset.tilk]; x1.metin = x1.sablon; x1.duz = false; ciz(); return; }
      if (e.target.closest('[data-tko]')) {
        var r = $('#tko-rol', v).value, kay = $('#tko-kaydet', v).checked;
        var h = T.Dosya.ozelTalimat($('#tko-metin', v).value, r, kay);
        if (!h) { App.toast('Talimatı yazın.', 'err'); $('#tko-metin', v).focus(); return; }
        if (kay && !suc.talimatlar.some(function (x) { return x.h === h.id; })) { suc.talimatlar.push({ h: h.id, on: false }); saveSettings(); }
        var ad = r ? $('#tko-ad', v).value : '', var_ = satir.filter(function (x) { return x.h === h && (!h.rol || !U.trim(x.ad) || x.ad === ad); })[0];
        if (var_) { var_.on = true; if (ad) var_.ad = ad; } else satir.push({ h: h, on: true, ad: ad, metin: h.metin, sablon: h.metin });
        ciz();
        $('#tko-metin', v).value = ''; $('#tko-ad', v).value = ''; $('#tko-metin', v).focus();
        App.toast('Talimat listeye eklendi.', 'ok');
        return;
      }
      if (!e.target.closest('[data-tac]')) return;
      var secim = satir.filter(function (x) { return x.on; }).map(function (x) { return { h: x.h.id, ad: x.ad, metin: x.metin }; });
      if (!secim.length) { App.toast('En az bir talimat işaretleyin.', 'err'); return; }
      var d = tkDosya();
      d.savci.gorusme = U.now();
      tkSavciYaz(d); tkSavci = '';
      d.olay.suc = suc.ad; d.olay.sucId = suc.id;
      T.Dosya.hazirla(d, secim);
      S.yaz('dosyalar', d);
      go('dosya', d);
      App.toast(secim.length + ' talimat dosyaya yazıldı. Savcının adını ve olay bilgilerini tamamlayın.', 'ok');
    });
  }

  var VIEWS = {
    asistan: function () { T.Asistan.ana(); },
    ana: function () { T.Ana.sayfa(); },
    gorevler: function (a) { T.Ana.gorevler(a); },
    'yeni-olay': function () { T.Olay.form(null); },
    devir: function () { T.Ana.devir(); },
    olay: function (id) { T.Olay.form(id); },
    gozalti: function () { T.Asistan.gozalti(); },
    kontrol: function () { T.Asistan.kontrol(); },
    'kontrol-suc': function (a) { T.Asistan.kontrolSuc(a); },
    ifadeler: function () { T.Ifade.liste(); },
    dosyalar: function () { T.Dosya.liste(); },
    dosya: function (a) { T.Dosya.ac(a && a.notId ? T.Dosya.nottan(S.getNot(a.notId).cevap) : a); },
    ifade: function (a) { T.Ifade.duzenle(a); },
    'bilgi-sihirbaz': viewSihirbaz,
    'yeni-taahhut': function () { openCase(S.newCase('taahhut')); },
    'yeni-mevcutlu': function () { openCase(S.newCase('mevcutlu')); },
    /* Tahkikat: önce savcı ile görüşüldü mü sorulur. Evet → yeni tahkikat dosyası + talimat havuzu; Hayır → savcıyı ara */
    tahkikat: function () { tahkikatSoru(false); },
    /* Suçüstü: a = { sonuc: 'B' | 'A' | 'yok' } (Asistan'dan savcının talimatıyla gelir) */
    'yeni-sucustu': function (a) {
      var c = S.newCase('mevcutlu'), so = a && a.sonuc;
      nedenAyarla(c, 'sucustu');
      c.olay.faaliyet = 'ihbar';   /* devriyede suçüstü çoğunlukla ihbar üzerine intikalde olur; formdan değişir */
      if (so === 'yok') { c.gozalti.yok = true; c.gozalti.doktor = ['10']; }
      else if (so === 'A' || so === 'B') c.gozalti.sekil = so;
      var n = a && a.notId && S.getNot(a.notId);
      if (n && n.cevap) nottanDoldur(c, n.cevap, a.kisi || 0);
      openCase(c);
      if (n) App.toast('Bilgi notundaki olay saati, yer, suç, anlatım, şüpheli ve mağdur aktarıldı. Yakalama saatini girin.', 'ok');
    },
    duzenle: function (id) { var c = S.getCase(id); if (c) openCase(c); else go('kayitlar'); },
    'bilgi-notlari': viewBilgiNotlari,
    'bilgi-notu': viewBilgiNotu,

    kayitlar: function () {
      var t = takipList();
      var gec = t.filter(function (r) { return r.c.taahhut.takip === 'bekliyor' && r.kalan != null && r.kalan < 0; }).length;
      var bek = t.filter(function (r) { return r.c.taahhut.takip === 'bekliyor'; }).length;
      main.innerHTML = '<div class="view"><h1>Kayıtlar</h1><p class="lead">Hazırlanan tüm evrak dosyaları. Satıra tıklayarak açın; evraklar her açılışta güncel bilgilerle yeniden üretilir.</p>' +
        '<div class="m-only m-new"><button class="btn primary" data-nav="yeni-taahhut">+ Taahhütle Serbest</button><button class="btn blue" data-nav="yeni-mevcutlu">+ Mevcutlu Sevk</button><button class="btn suc" data-nav="yeni-sucustu">+ Suçüstü</button></div>' +
        (anaEkrandanMi() && !S.data.cases.length && !S.data.notlar.length && !S.data.ifadeler.length ? '<div class="banner">Uygulamayı ana ekrandan açtınız. iPhone’da ana ekrandaki uygulamanın kayıtları Safari’dekinden ayrı tutulur. Safari’de kayıtlarınız varsa orada <b>Yedek ve Gizlilik → Yedek al</b>, sonra burada <button class="linkbtn" data-nav="guvenlik">Yedekten yükle</button>.</div>' : '') +
        (!st().kurulumTamam ? '<div class="banner warn">İlk kullanım: önce <button class="linkbtn" data-nav="sabit">Sabit Bilgiler</button> sayfasını doldurun. Birim, komutan ve timiniz bir kez yazılır, tüm evraklara kendiliğinden gelir.</div>' : '') +
        backupBanner() +
        '<div class="stats"><div class="stat"><b>' + S.data.cases.length + '</b><span>Toplam kayıt</span></div><div class="stat"><b>' + bek + '</b><span>Müracaatı beklenen taahhüt</span></div><div class="stat"' + (gec ? ' style="border-color:#f3b8b3"' : '') + '><b style="color:' + (gec ? 'var(--err)' : 'inherit') + '">' + gec + '</b><span>Süresi geçen taahhüt</span></div></div>' +
        '<div class="toolbar"><input class="inp" id="q" placeholder="Ad, T.C., dosya no, suç ara…" value="' + esc(listFilter.q) + '"><div class="seg" id="turf"><button data-v="" class="' + (!listFilter.tur ? 'on' : '') + '">Tümü</button><button data-v="taahhut" class="' + (listFilter.tur === 'taahhut' ? 'on' : '') + '">Taahhüt</button><button data-v="mevcutlu" class="' + (listFilter.tur === 'mevcutlu' ? 'on' : '') + '">Mevcutlu</button><button data-v="sucustu" class="' + (listFilter.tur === 'sucustu' ? 'on' : '') + '">Suçüstü</button></div><span style="flex:1"></span><button class="btn" id="csv" title="Listelenen kayıtları Excel’de açılabilen dosya olarak bu bilgisayara kaydeder">Excel’e aktar</button></div>' +
        '<table class="list"><thead><tr><th>Yakalama</th><th>Adı Soyadı</th><th>T.C.</th><th>Tür</th><th>Suç / Dosya</th><th>Durum</th><th></th></tr></thead><tbody id="list-body"></tbody></table></div>';
      renderList();
      $('#csv').addEventListener('click', exportCsv);
      $('#q').addEventListener('input', function (e) { listFilter.q = e.target.value; renderList(); });
      $('#turf').addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) return; listFilter.tur = b.dataset.v; $$('#turf button').forEach(function (x) { x.classList.toggle('on', x === b); }); renderList(); });
      main.querySelector('.view').addEventListener('click', function (e) {
        var nb = e.target.closest('[data-nav]'); if (nb) { go(nb.dataset.nav); return; }
        var del = e.target.closest('[data-del]'), cp = e.target.closest('[data-copy]'), op = e.target.closest('[data-open]'), bnb = e.target.closest('[data-bn]');
        if (bnb) { e.stopPropagation(); openRecordBN(S.getCase(bnb.dataset.bn)); return; }
        if (del) {
          e.stopPropagation();
          var c = S.getCase(del.dataset.del);
          confirmBox('Kaydı sil', '<p><b>' + esc(U.formatName(c.kisi.ad) || 'Kayıt') + '</b> kalıcı olarak silinecek. Bu işlem geri alınamaz.</p>', 'Sil', true).then(function (ok) {
            if (ok) S.deleteCase(c.id).then(function () { renderList(); updateBadge(); App.toast('Kayıt silindi.'); });
          });
        } else if (cp) { e.stopPropagation(); newFromPerson(cp.dataset.copy); }
        else if (op) { view = 'duzenle'; setNav(''); openCase(S.getCase(op.dataset.open)); }
      });
    },

    takip: function () {
      var rows = takipList().sort(function (a, b) { return (a.x.sonGun || '9').localeCompare(b.x.sonGun || '9'); });
      main.innerHTML = '<div class="view"><h1>Taahhüt Takibi</h1><p class="lead">CMK 94/3 kapsamında serbest bırakılan şahısların son müracaat günleri. Süresi geçen ve müracaat etmeyenler kırmızı görünür. Durumu yakalama bürosu/UYAP üzerinden teyit ederek güncelleyin.</p>' +
        '<div class="toolbar"><div class="seg" id="tf"><button data-v="bekliyor" class="on">Bekleyenler</button><button data-v="">Tümü</button></div><span style="flex:1"></span><button class="btn" id="tprint">Listeyi yazdır</button></div>' +
        '<table class="list"><thead><tr><th>Adı Soyadı</th><th>Yakalama Emri</th><th>Serbest Bırakıldı</th><th>Son Müracaat</th><th>Kalan</th><th>Durum</th></tr></thead><tbody id="tk"></tbody></table></div>';
      var flt = 'bekliyor';
      function draw() {
        var rs = rows.filter(function (r) { return !flt || r.c.taahhut.takip === flt; });
        $('#tk').innerHTML = rs.length ? rs.map(function (r) {
          var c = r.c, k = r.kalan, bek = c.taahhut.takip === 'bekliyor';
          var cls = bek && k != null ? (k < 0 ? 'late' : k <= 1 ? 'soon' : '') : '';
          return '<tr class="' + cls + '"><td class="c-head"><button class="linkbtn" data-open="' + c.id + '"><b>' + esc(U.formatName(c.kisi.ad) || '(isimsiz)') + '</b></button><div class="hint">' + esc(U.maskTc(c.kisi.tc)) + '</div></td>' +
            '<td data-l="Yakalama emri">' + esc(c.emir.mahkeme || '-') + '<div class="hint">' + esc((c.emir.dosya || '') + ' · ' + (c.emir.suc || '')) + '</div></td>' +
            '<td data-l="Serbest bırakıldı">' + esc(U.dt(r.x.serbest, ' ') || '-') + '</td><td data-l="Son müracaat"><b>' + esc(r.x.sonGun ? U.dDay(r.x.sonGun) : '-') + '</b></td>' +
            '<td data-l="Kalan">' + (k == null ? '-' : !bek ? '—' : k < 0 ? '<b style="color:var(--err)">' + Math.abs(k) + ' gün geçti</b>' : k === 0 ? '<b>Bugün</b>' : k + ' gün') + '</td>' +
            '<td class="c-durum" data-l="Durum"><select class="inp" data-tk="' + c.id + '">' + Object.keys(TAKIP).map(function (s) { return '<option value="' + s + '"' + (c.taahhut.takip === s ? ' selected' : '') + '>' + TAKIP[s] + '</option>'; }).join('') + '</select></td></tr>';
        }).join('') : '<tr><td colspan="6"><div class="empty" style="border:0">Gösterilecek kayıt yok.</div></td></tr>';
      }
      draw();
      $('#tf').addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) return; flt = b.dataset.v; $$('#tf button').forEach(function (x) { x.classList.toggle('on', x === b); }); draw(); });
      $('#tk').addEventListener('change', function (e) { var s = e.target.closest('[data-tk]'); if (!s) return; var c = S.getCase(s.dataset.tk); c.taahhut.takip = s.value; S.upsertCase(c).then(updateBadge); draw(); });
      $('#tk').addEventListener('click', function (e) { var b = e.target.closest('[data-open]'); if (b) { view = 'duzenle'; setNav(''); openCase(S.getCase(b.dataset.open)); } });
      $('#tprint').addEventListener('click', function () {
        var rs = rows.filter(function (r) { return !flt || r.c.taahhut.takip === flt; });
        var h = '<div class="page" style="padding:1.5cm;font-family:Arial;font-size:10pt"><p style="text-align:center"><b>TAAHHÜT TAKİP LİSTESİ</b></p><p style="text-align:right">' + U.dLong(U.now()) + '</p><br><table class="dt bordered" style="width:100%"><tr><td><b>Adı Soyadı</b></td><td><b>T.C.</b></td><td><b>Mahkeme / Dosya</b></td><td><b>Serbest</b></td><td><b>Son Gün</b></td><td><b>Durum</b></td></tr>' +
          rs.map(function (r) { return '<tr><td>' + esc(U.formatName(r.c.kisi.ad)) + '</td><td>' + esc(r.c.kisi.tc) + '</td><td>' + esc(r.c.emir.mahkeme + ' ' + r.c.emir.dosya) + '</td><td>' + esc(U.d(r.x.serbest)) + '</td><td>' + esc(U.d(r.x.sonGun)) + '</td><td>' + esc(TAKIP[r.c.taahhut.takip]) + '</td></tr>'; }).join('') + '</table></div>';
        $('#print-root').innerHTML = h; setTimeout(function () { window.print(); }, 60);
      });
    },

    ayarlar: function () { renderSettings(); },
    sabit: function () { renderSabit(); },
    suclar: function () { T.Suclar.sayfa(); },
    guvenlik: function () { renderSecurity(); },
    yardim: function () { renderHelp(); }
  };

  /* ---------- Ayarlar ---------- */
  function sfi(label, path, o) {
    o = o || {};
    var v = U.get(st(), path); v = v == null ? '' : v;
    return '<div class="f ' + (o.cls || '') + '"><label>' + label + '</label>' + (o.ta
      ? '<textarea data-s="' + path + '" rows="' + (o.rows || 4) + '">' + esc(v) + '</textarea>'
      : '<input data-s="' + path + '" value="' + esc(v) + '"' + (o.ph ? ' placeholder="' + esc(o.ph) + '"' : '') + (o.type ? ' type="' + o.type + '"' : '') + (o.fmt ? ' data-fmt="' + o.fmt + '"' : '') + '>') +
      (o.hint ? '<div class="hint">' + o.hint + '</div>' : '') + '</div>';
  }
  function ssel(label, path, opts, o) {
    o = o || {}; var v = String(U.get(st(), path));
    return '<div class="f ' + (o.cls || '') + '"><label>' + label + '</label><select data-s="' + path + '"' + (o.num ? ' data-num="1"' : '') + '>' + opts.map(function (op) { return '<option value="' + esc(op[0]) + '"' + (String(op[0]) === v ? ' selected' : '') + '>' + esc(op[1]) + '</option>'; }).join('') + '</select>' + (o.hint ? '<div class="hint">' + o.hint + '</div>' : '') + '</div>';
  }
  function scard(title, body) { return '<section class="card"><h3>' + title + '</h3><div class="body">' + body + '</div></section>'; }

  /* ---------- Sabit Bilgiler: birim, komutan, tim, ifade (bir kez yazılır) ---------- */
  var KAS_MERKEZ = {
    'birim.il': 'ANTALYA', 'birim.ilce': 'Kaş', 'birim.kaymakamlik': 'KAŞ KAYMAKAMLIĞI',
    'birim.karakolUzun': 'Kaş Merkez Jandarma Karakol Komutanlığı', 'birim.karakolKisa': 'Kaş Merkez J.Krk.K.lığı.', 'birim.karakolImza': 'Kaş Merkez J.Krk.K.',
    'varsayilan.savcilikYeri': 'Kaş', 'varsayilan.hastane': 'Kaş Devlet Hastanesi'
  };
  function kasMerkezMi() { return /kaş merkez/i.test(U.low(st().birim.karakolUzun || '')); }
  function persSecenek(bos) { return [['', bos || '— Seçilmedi —']].concat(st().personel.map(function (p) { return [p.id, U.trim(p.ad + (p.rutbe ? ' — ' + p.rutbe : ''))]; })); }
  function sabitDurum(yaz) {
    var el = $('#sb-durum'); if (!el) return;
    el.innerHTML = yaz ? '<span class="sb-yaz">Kaydediliyor…</span>' : '✓ Kaydedildi <span class="sb-saat">' + U.t(U.toLocal(new Date())) + '</span>';
  }
  /* Sabit Bilgiler: bölüm bölüm açılır-kapanır kartlar; her bölümün eksikleri ve üstte doluluk özeti */
  var sbAcik = null;
  var SB_ZORUNLU = {
    birim: [['birim.il', 'İl'], ['birim.ilce', 'İlçe'], ['birim.kaymakamlik', 'Kaymakamlık'], ['birim.karakolUzun', 'Birim tam adı'], ['birim.karakolKisa', 'Birim kısa adı'], ['birim.karakolImza', 'İmza satırı'], ['varsayilan.savcilikYeri', 'Savcılık yeri']],
    komutan: [['komutan.ad', 'Komutan adı'], ['komutan.rutbe', 'Komutan rütbesi']]
  };
  function sbDolu(p) { return !!U.trim(String(U.get(st(), p) == null ? '' : U.get(st(), p))); }
  function sbEksik() {
    var s = st(), E = { birim: [], komutan: [], tim: [] };
    ['birim', 'komutan'].forEach(function (b) { SB_ZORUNLU[b].forEach(function (x) { if (!sbDolu(x[0])) E[b].push({ yol: x[0], ad: x[1] }); }); });
    if (!s.personel.some(function (p) { return U.trim(p.ad); })) E.tim.push({ yol: '', ad: 'En az bir personel' });
    else if (!s.tim.p1) E.tim.push({ yol: 'tim.p1', ad: '1. imza' });
    return E;
  }
  function sbKisi(id) { var p = id && S.person(id); return p ? U.trim(U.formatName(p.ad) + (p.rutbe ? ' ' + p.rutbe : '')) : ''; }
  function sbAlt(b) {
    var s = st();
    if (b === 'birim') return U.trim(s.birim.karakolUzun) ? s.birim.karakolUzun + (U.trim(s.birim.kaymakamlik) ? ' · ' + s.birim.kaymakamlik : '') : 'Birim adı yazılmadı';
    if (b === 'komutan') return U.trim(s.komutan.ad) ? U.trim(U.formatName(s.komutan.ad) + ' ' + (s.komutan.rutbe || '')) : 'Komutan yazılmadı';
    if (b === 'tim') { var n = s.personel.filter(function (p) { return U.trim(p.ad); }).length; return n ? n + ' personel' + (s.tim.p1 ? ' · 1. imza: ' + sbKisi(s.tim.p1) : '') : 'Personel eklenmedi'; }
    if (b === 'ifade') return 'İfadeyi alan: ' + (sbKisi(s.ifade.alan) || 'timdeki 1. imza');
    if (b === 'savci') return s.savcilar.length ? s.savcilar.length + ' savcı kayıtlı' : 'Görüştüğünüz savcılar kendiliğinden eklenir';
    return 'Bilgisayar ↔ telefon arasında taşı';
  }
  var SB_BOL = [['birim', 'Birimim', 1], ['komutan', 'Komutan ve yazıyı hazırlayan', 1], ['tim', 'Timim', 1], ['ifade', 'İfade tutanakları', 0], ['savci', 'Cumhuriyet savcıları', 0], ['tasi', 'Başka cihaza taşı', 0]];
  function sbBasDurum(b, zorunlu, E) {
    var n = E[b] ? E[b].length : 0;
    return { no: zorunlu && !n ? '✓' : null, tag: !zorunlu ? '<span class="tag bekle">isteğe bağlı</span>' : n ? '<span class="tag bad">' + n + ' eksik</span>' : '<span class="tag ok">tamam</span>' };
  }
  function sbBolum(i, body) {
    var b = SB_BOL[i], E = sbEksik(), du = sbBasDurum(b[0], b[2], E);
    return '<details class="card sb-bol" data-sb="' + b[0] + '"' + (sbAcik[b[0]] ? ' open' : '') + '><summary>' +
      '<span class="sb-no' + (du.no ? ' tamam' : '') + '" id="sb-no-' + b[0] + '">' + (du.no || (i + 1)) + '</span>' +
      '<span class="sb-bb"><b>' + b[1] + '</b><small id="sb-alt-' + b[0] + '">' + esc(sbAlt(b[0])) + '</small></span>' +
      '<span id="sb-tag-' + b[0] + '">' + du.tag + '</span><span class="sb-ok" aria-hidden="true">›</span></summary><div class="body">' + body + '</div></details>';
  }
  function sbOzetIc() {
    var E = sbEksik(), L = [].concat(E.birim, E.komutan, E.tim), tm = ['birim', 'komutan', 'tim'].filter(function (b) { return !E[b].length; }).length;
    return '<div class="sb-oz-bas"><b>Zorunlu bilgiler</b><span class="' + (tm === 3 ? 'ds-bitti' : 'ds-oran') + '">' + (tm === 3 ? '✓ Hepsi tamam' : tm + '/3 bölüm tamam') + '</span></div>' +
      '<div class="ds-bar" aria-hidden="true"><i style="width:' + Math.round(tm * 100 / 3) + '%"></i></div>' +
      (L.length ? '<div class="sb-cipler"><span class="hint">Eksik:</span>' + L.map(function (x) {
        var b = E.birim.indexOf(x) >= 0 ? 'birim' : E.komutan.indexOf(x) >= 0 ? 'komutan' : 'tim';
        return '<button type="button" class="sb-cip" data-sbgit="' + esc(x.yol) + '" data-sbbol="' + b + '">' + esc(x.ad) + '</button>';
      }).join('') + '</div>' : '<p class="hint" style="margin:0">Yeni evraka, tahkikat dosyasına ve ifadelere kendiliğinden gelir.</p>');
  }
  function sbTazele() {
    var E = sbEksik();
    SB_BOL.forEach(function (b, i) {
      var du = sbBasDurum(b[0], b[2], E), no = $('#sb-no-' + b[0]), t = $('#sb-tag-' + b[0]), a = $('#sb-alt-' + b[0]);
      if (no) { no.textContent = du.no || (i + 1); no.classList.toggle('tamam', !!du.no); }
      if (t) t.innerHTML = du.tag; if (a) a.textContent = sbAlt(b[0]);
    });
    var oz = $('#sb-ozet'); if (oz) oz.innerHTML = sbOzetIc();
  }
  function renderSabit() {
    var s = st(), Z = ' <span class="sb-z" title="Zorunlu">*</span>';
    /* Timde tek personel varsa 1. imza odur */
    if (!s.tim.p1 && s.personel.length === 1 && U.trim(s.personel[0].ad)) { s.tim.p1 = s.varsayilan.duzenleyen = s.personel[0].id; saveSettings(); }
    if (!sbAcik) { var E0 = sbEksik(), ilk = ['birim', 'komutan', 'tim'].filter(function (b) { return E0[b].length; })[0]; sbAcik = {}; if (ilk) sbAcik[ilk] = true; }
    var html = '<div class="view sabit"><h1>Sabit Bilgiler</h1><p class="lead">Bir kez yazın; yeni evraka, tahkikat dosyasına, ifadeye ve bilgi notuna kendiliğinden gelir. Yazdıkça kaydedilir.</p>' +
      (!s.kurulumTamam ? '<div class="banner"><b>Hoş geldiniz.</b> Yıldızlı (<span class="sb-z">*</span>) bilgileri doldurun, sonra en alttaki <b>Kaydet ve başla</b>’ya basın.</div>' : '') +
      (!kasMerkezMi() ? '<div class="tk-kart sb-kas"><div><b>Kaş Merkez Jandarma Karakol Komutanlığı mısınız?</b><p>İl, ilçe, kaymakamlık, birim adları, savcılık yeri ve hastane tek dokunuşla yazılır.</p></div><button class="btn tk-btn tk-ikincil" id="sb-kas">Kaş Merkez bilgilerini yaz</button></div>' : '') +
      '<div class="tk-kart sb-ozet" id="sb-ozet">' + sbOzetIc() + '</div>';
    html += sbBolum(0,
      '<h4 class="sb-ara">Evrak başlığı ve sayı</h4><div class="grid">' +
      sfi('İl' + Z, 'birim.il', { ph: 'ANTALYA' }) + sfi('İlçe' + Z, 'birim.ilce', { ph: 'Kaş', fmt: 'title' }) +
      sfi('Kaymakamlık (başlık)' + Z, 'birim.kaymakamlik', { ph: 'KAŞ KAYMAKAMLIĞI' }) + sfi('Birim tam adı (başlık)' + Z, 'birim.karakolUzun', { ph: 'Kaş Merkez Jandarma Karakol Komutanlığı' }) +
      sfi('Birim kısa adı (sayı satırı)' + Z, 'birim.karakolKisa', { ph: 'Kaş Merkez J.Krk.K.lığı.' }) + sfi('Birim imza satırı' + Z, 'birim.karakolImza', { ph: 'Kaş Merkez J.Krk.K.' }) +
      sfi('Sayı (EBYS kodu)', 'birim.sayi', { ph: '12345678-270.99-', hint: 'Sondaki evrak numarası EBYS’de verildiği için boş bırakılır.' }) + ssel('Gizlilik derecesi', 'birim.gizlilik', [['HİZMETE ÖZEL', 'HİZMETE ÖZEL'], ['', '(Yok)'], ['GİZLİ', 'GİZLİ']]) +
      '</div><h4 class="sb-ara">Savcılık ve hastane</h4><div class="grid">' +
      sfi('Savcılık yeri (ilçe)' + Z, 'varsayilan.savcilikYeri', { ph: 'Kaş', fmt: 'title', hint: '“KAŞ CUMHURİYET BAŞSAVCILIĞINA” buradan yazılır.' }) +
      sfi('Adli muayene yapılan hastane', 'varsayilan.hastane', { ph: 'Kaş Devlet Hastanesi' }) +
      '</div><h4 class="sb-ara">İletişim (evrakın alt bilgisi)</h4><div class="grid">' +
      sfi('Adres', 'birim.adres', { ph: 'Mahalle, cadde, No', cls: 'full' }) + sfi('Telefon', 'birim.telefon', { ph: '0242 000 00 00' }) + sfi('E-posta / internet adresi', 'birim.eposta') +
      '</div>');
    html += sbBolum(1, '<div class="grid">' +
      sfi('Karakol komutanı adı soyadı' + Z, 'komutan.ad', { ph: 'Hasan ÇELİK', fmt: 'name' }) + sfi('Komutan rütbesi' + Z, 'komutan.rutbe', { ph: 'J.Asb.Kd.Üçvş.' }) +
      '</div><h4 class="sb-ara">Yazıyı hazırlayan (alt bilgi)</h4><div class="grid">' +
      sfi('Adı soyadı', 'hazirlayan.ad', { ph: 'Murat ŞAHİN', fmt: 'name' }) + sfi('Unvanı', 'hazirlayan.unvan', { ph: 'J.Asb.Kd.Çvş.' }) +
      sfi('Telefonu', 'hazirlayan.telefon') + '</div>');
    html += sbBolum(2, '<p class="hint" style="margin-top:0">Önce timdeki personeli ekleyin, sonra kimin hangi imzayı atacağını seçin. Rütbeyi evrakta görünmesini istediğiniz biçimde yazın.</p>' +
      '<table class="ptable"><thead><tr><th>Adı Soyadı</th><th>Rütbesi</th><th>Sicili</th><th></th></tr></thead><tbody id="pt">' +
      s.personel.map(function (p, i) { return '<tr><td data-l="Adı Soyadı"><input data-pp="' + i + '.ad" data-fmt="name" value="' + esc(p.ad) + '"></td><td data-l="Rütbesi"><input data-pp="' + i + '.rutbe" value="' + esc(p.rutbe) + '"></td><td data-l="Sicili"><input data-pp="' + i + '.sicil" value="' + esc(p.sicil) + '"></td><td class="c-del"><button class="btn sm danger" data-pdel="' + i + '">Sil</button></td></tr>'; }).join('') +
      '</tbody></table>' + '<button type="button" class="sb-ekle" id="padd">+ Personel ekle</button>' +
      '<h4 class="sb-ara">İmzalar</h4><div class="grid g3 sb-tim">' +
      ssel('1. imza (düzenleyen)' + Z, 'tim.p1', persSecenek()) + ssel('2. imza', 'tim.p2', persSecenek()) + ssel('Hazır bulunan', 'tim.p3', persSecenek('— 2. imza ile aynı —')) + '</div>' +
      '<p class="hint">Yeni kayıtlarda imzalar buradan gelir. Bir kayıtta değiştirirseniz yalnız o kayıt değişir; eski bir kayda timi yazmak için kayıttaki <b>Timimi yaz</b> düğmesini kullanın.</p>');
    html += sbBolum(3, '<p class="hint" style="margin-top:0">Boş bırakırsanız timdeki imzalar kullanılır.</p><div class="grid">' +
      ssel('İfadeyi alan', 'ifade.alan', persSecenek('— 1. imza (timden) —')) + sfi('Görevi', 'ifade.gorev', { ph: 'Karakol Komutan Yrd.' }) +
      ssel('Hazır bulunan', 'ifade.hazir', persSecenek('— 2. imza (timden) —')) + sfi('Görevi', 'ifade.hgorev', { ph: 'Devriye Personeli' }) +
      sfi('İfadenin alındığı yer', 'ifade.yer', { ph: s.birim.karakolUzun || 'Kaş Merkez Jandarma Karakol Komutanlığı', cls: 'full', hint: 'Boş bırakılırsa birim tam adı yazılır.' }) + '</div>');
    html += sbBolum(4, '<p class="hint" style="margin-top:0">Tahkikatta adını yazdığınız savcılar buraya kendiliğinden eklenir; düzeltebilir veya silebilirsiniz.</p><table class="ptable"><thead><tr><th>Adı Soyadı</th><th>Savcılık Yeri</th><th></th></tr></thead><tbody>' +
      s.savcilar.map(function (p, i) { return '<tr><td data-l="Adı Soyadı"><input data-sv="' + i + '.ad" data-fmt="name" value="' + esc(p.ad) + '"></td><td data-l="Savcılık Yeri"><input data-sv="' + i + '.yer" value="' + esc(p.yer) + '"></td><td class="c-del"><button class="btn sm danger" data-sdel="' + i + '">Sil</button></td></tr>'; }).join('') +
      '</tbody></table><button type="button" class="sb-ekle" id="sadd">+ Savcı ekle</button>');
    html += sbBolum(5, '<p class="hint" style="margin-top:0">Safari, ana ekrandaki uygulama ve bilgisayar bilgileri ayrı ayrı saklar. Birinde dışa aktarıp diğerinde içe aktarın; oradaki kayıtlarınıza dokunulmaz.</p>' +
      '<div class="row" style="gap:8px;flex-wrap:wrap"><button class="btn" id="sb-disa">Sabit bilgileri dışa aktar</button><label class="btn"><input type="file" id="sb-ice" accept=".json,application/json" hidden>İçe aktar</label></div>');
    html += '<div class="sb-bar"><span id="sb-durum">✓ Kaydedildi</span><button class="btn primary tk-btn" id="sb-kaydet">' + (!s.kurulumTamam ? 'Kaydet ve başla' : 'Kaydet') + '</button></div></div>';
    main.innerHTML = html;
    var v = main.querySelector('.view');
    ayarOlaylari(v, renderSabit);
    v.addEventListener('toggle', function (e) { var d = e.target; if (d.dataset && d.dataset.sb) sbAcik[d.dataset.sb] = d.open; }, true);
    v.addEventListener('input', sbTazele); v.addEventListener('change', sbTazele);
    v.addEventListener('click', function (e) {
      var c = e.target.closest('[data-sbgit]'); if (!c) return;
      var d = $('details[data-sb="' + c.dataset.sbbol + '"]', v); if (!d) return;
      d.open = true; sbAcik[c.dataset.sbbol] = true;
      var hedef = c.dataset.sbgit ? $('[data-s="' + c.dataset.sbgit + '"]', v) : $('#padd', v);
      (hedef || d).scrollIntoView({ block: 'center', behavior: 'smooth' }); if (hedef) setTimeout(function () { hedef.focus({ preventScroll: true }); }, 250);
    });
    v.addEventListener('change', function (e) {
      var t = e.target;
      /* 1. imza ile eski "varsayılan düzenleyen" aynı tutulur */
      if (t.dataset.s === 'tim.p1') { s.varsayilan.duzenleyen = t.value; saveSettings(); }
      if (t.id === 'sb-ice') ayarDosyasi(t.files[0]);
      if (t.dataset.pp) $$('.sabit select[data-s^="tim."], .sabit select[data-s^="ifade."]').forEach(function (se) {
        Array.prototype.forEach.call(se.options, function (o) { var p = o.value && S.person(o.value); if (p) o.textContent = U.trim(p.ad + (p.rutbe ? ' — ' + p.rutbe : '')); });
      });
    });
    v.addEventListener('click', function (e) {
      var t = e.target.closest('button'); if (!t) return;
      if (t.id === 'sb-kas') {
        var degis = Object.keys(KAS_MERKEZ).filter(function (k) { var o = U.trim(String(U.get(s, k) || '')); return o && o !== KAS_MERKEZ[k]; });
        var yaz = function () {
          Object.keys(KAS_MERKEZ).forEach(function (k) { U.set(s, k, KAS_MERKEZ[k]); });
          S.save(); renderSabit(); App.toast('Kaş Merkez bilgileri yazıldı. Sayı (EBYS kodu), adres, telefon ve komutanı siz ekleyin.', 'ok');
        };
        if (!degis.length) yaz();
        else confirmBox('Kaş Merkez bilgileri', '<p>Şu alanlar değişecek:</p><ul>' + degis.map(function (k) { return '<li>' + esc(U.get(s, k)) + ' → <b>' + esc(KAS_MERKEZ[k]) + '</b></li>'; }).join('') + '</ul>', 'Yaz').then(function (ok) { if (ok) yaz(); });
      } else if (t.id === 'sb-kaydet') {
        Promise.resolve(S.save()).then(function () {
          sabitDurum();
          if (!s.kurulumTamam) { kurulumBitir(); return; }
          App.toast('Sabit bilgiler kaydedildi. Yeni evraklara kendiliğinden gelecek.', 'ok');
        });
      } else if (t.id === 'sb-disa') {
        download(JSON.stringify({ yedek: 1, yalnizAyar: 1, tarih: U.now(), settings: st(), cases: [] }), 'tahkikat-sabit-bilgiler-' + U.toDateStr(new Date()) + '.json', 'application/json');
        App.toast('Sabit bilgiler dışa aktarıldı (kişisel kayıt içermez).', 'ok');
      }
    });
  }
  function kurulumBitir() {
    var s = st(), miss = [];
    if (!s.birim.karakolUzun) miss.push('Birim tam adı');
    if (!s.birim.kaymakamlik) miss.push('Kaymakamlık');
    if (!s.komutan.ad) miss.push('Komutan');
    if (!s.personel.length) miss.push('En az bir personel');
    var finish = function () { s.kurulumTamam = true; S.save(); App.toast('Kaydedildi. Bilgiler artık her evraka kendiliğinden yazılır.', 'ok'); go('ana'); };
    if (miss.length) confirmBox('Eksik bilgiler', '<p>Şu bilgiler boş: <b>' + esc(miss.join(', ')) + '</b>. Evraklarda noktalı boşluk olarak görünecek. Yine de devam edilsin mi?</p>', 'Devam et').then(function (ok) { if (ok) finish(); });
    else finish();
  }
  /* Yalnız ayar içeren dosya: kayıtlara dokunmadan sabit bilgileri ve ayarları yükler */
  function ayarDosyasi(file) {
    if (!file) return;
    var fr = new FileReader();
    fr.onload = function () {
      var obj; try { obj = JSON.parse(fr.result); } catch (e) { App.toast('Dosya okunamadı.', 'err'); return; }
      if (obj.enc || !obj.settings) { App.toast('Bu dosya bir sabit bilgiler dosyası değil. Tam yedek için Yedek ve Gizlilik ekranını kullanın.', 'err'); return; }
      var ys = obj.settings, b = ys.birim || {};
      confirmBox('Sabit bilgileri içe aktar', '<p><b>' + esc(b.karakolUzun || 'Birim adı yok') + '</b>, ' + (ys.personel || []).length + ' personel.</p><p class="hint">Bu cihazdaki sabit bilgiler ve ayarlar dosyadakiyle değişir. Kayıtlarınız, ifadeler ve bilgi notları olduğu gibi kalır.</p>', 'İçe aktar').then(function (ok) {
        if (!ok) return;
        S.ayarYukle(ys).then(function () { App.toast('Sabit bilgiler yüklendi.', 'ok'); go('sabit'); }).catch(function (err) { App.toast(err.message, 'err'); });
      });
    };
    fr.readAsText(file);
  }

  /* ---------- Evrak Ayarları ---------- */
  function renderSettings() {
    var s = st();
    var html = '<div class="view"><h1>Evrak Ayarları</h1><p class="lead">Taahhüt süresi, mesai, idari para cezası, yazı boyutu, logolar, tatiller ve kanun metinleri. Değişiklikler anında kaydedilir. Birim, komutan, tim ve ifade bilgileri <button class="linkbtn" data-nav="sabit">Sabit Bilgiler</button> sayfasındadır.</p>';
    html += scard('Varsayılanlar', '<div class="grid">' +
      sfi('Taahhüt Süresi (gün)', 'varsayilan.taahhutGun', { type: 'number' }) + ssel('Gün Türü', 'varsayilan.gunTuru', [['is', 'İş günü'], ['takvim', 'Takvim günü']]) +
      sfi('Mesai Başlangıcı', 'varsayilan.mesaiBas', { type: 'time' }) + sfi('Mesai Bitişi', 'varsayilan.mesaiBit', { type: 'time' }) +
      sfi('Güncel İdari Para Cezası Tutarı', 'varsayilan.ipc', { ph: '3.035,00 TL', hint: 'CMK 94/3’teki tutar her yıl yeniden değerleme oranında güncellenir. Taahhüt belgesindeki ihtar satırına yazılır; yılbaşında kontrol edin.' }) +
      '<div class="f"><label>Tutarın geçerli olduğu yıl</label><div class="row"><span id="ipcdurum">' + (s.varsayilan.ipcYil === yilNow() ? '<span class="tag ok">' + yilNow() + ' için doğrulandı</span>' : '<span class="tag bad">' + yilNow() + ' için doğrulanmadı</span>') + '</span>' +
      (s.varsayilan.ipcYil === yilNow() ? '' : ' <button class="btn sm" id="ipcok">Bu yıl için doğruladım</button>') + '</div></div>' +
      ssel('Faaliyet (varsayılan)', 'varsayilan.faaliyet', Object.keys(D.FAALIYET_AD).map(function (k) { return [k, D.FAALIYET_AD[k]]; })) +
      ssel('Taahhüt belgesine “Son Müracaat Tarihi” satırı ekle', 'varsayilan.sonGunYaz', [['false', 'Hayır (örnek belgedeki gibi)'], ['true', 'Evet']]) +
      ssel('Evrak yazı boyutu', 'varsayilan.puntoBuyuk', [['10', '10 punto'], ['11', '11 punto'], ['12', '12 punto']], { num: 1 }) +
      sfi('Üst yazıya her zaman eklenecek ekler (“Ad|sayfa”, satır satır)', 'varsayilan.ekler', { ta: 1, rows: 3, cls: 'full' }) +
      '</div>');
    html += scard('Logolar (üst yazı başlığı)', '<div class="grid">' +
      ['sol', 'sag'].map(function (k) {
        var lg = s.logolar[k] || T.DEFAULT_LOGOS[k];
        return '<div class="f"><label>' + (k === 'sol' ? 'Sol logo' : 'Sağ logo') + '</label><div class="row"><img class="logo-prev" src="' + lg.data + '" alt=""><input type="file" accept="image/png,image/jpeg" data-logo="' + k + '"></div>' +
          (s.logolar[k] ? '<button class="linkbtn" data-logoreset="' + k + '">Varsayılana dön</button>' : '<div class="hint">Varsayılan logo kullanılıyor.</div>') + '</div>';
      }).join('') + '<label class="chk full"><input type="checkbox" id="logogoster"' + (s.logolar.goster ? ' checked' : '') + '> Üst yazı ve doktor raporu yazısında logoları göster</label></div>');
    html += scard('Resmî Tatiller', '<p class="hint" style="margin-top:0">Taahhüt son gününün iş günü olarak hesaplanmasında kullanılır. Dinî bayram tarihlerini her yıl kontrol edin; arife günleri yarım gün olduğundan iş günü sayılır.</p>' + sfi('', 'tatiller', { ta: 1, rows: 10, cls: 'full' }));
    html += scard('Evrak Metinleri', '<p class="hint" style="margin-top:0">Kanun metni ve hak listesi gibi sabit metinler. Mevzuat değişirse buradan güncelleyin.</p><div class="grid">' +
      sfi('CMK 94/3 Fıkra Metni', 'metinler.kanun943', { ta: 1, rows: 5, cls: 'full' }) +
      sfi('Şüpheli ve Sanık Hakları (her satır bir madde)', 'metinler.haklar', { ta: 1, rows: 8, cls: 'full' }) +
      sfi('Taahhüt Belgesi Alt Notu', 'metinler.taahhutNot', { ta: 1, rows: 2, cls: 'full' }) +
      '</div><button class="btn sm" id="txtreset">Metinleri varsayılana döndür</button>');
    html += '</div>';
    main.innerHTML = html;
    ayarOlaylari(main.querySelector('.view'), renderSettings);
  }

  /* Ayar sayfalarının ortak alan olayları (anında kaydeder) */
  function ayarOlaylari(v, yeniden) {
    var s = st(), dz = null;
    /* Sabit Bilgiler’deki durum satırı: yazarken "Kaydediliyor…", kayıt bitince saatiyle "Kaydedildi" */
    function durum(e) {
      var t = e.target; if (!t.dataset || !(t.dataset.s || t.dataset.pp || t.dataset.sv)) return;
      sabitDurum(true); clearTimeout(dz);
      dz = setTimeout(function () { Promise.resolve(S.save()).then(function () { sabitDurum(); }); }, 700);
    }
    v.addEventListener('input', durum); v.addEventListener('change', durum);
    v.addEventListener('input', function (e) {
      var t = e.target;
      if (t.dataset.s) {
        var val2 = t.type === 'number' ? (+t.value || '') : t.value;
        if (t.dataset.num) val2 = +val2;
        if (t.dataset.s === 'varsayilan.sonGunYaz') val2 = t.value === 'true';
        U.set(st(), t.dataset.s, val2);
        if (t.dataset.s === 'varsayilan.ipc') { st().varsayilan.ipcYil = yilNow(); var idd = $('#ipcdurum'); if (idd) idd.innerHTML = '<span class="tag ok">' + yilNow() + ' için doğrulandı</span>'; var ib = $('#ipcok'); if (ib) ib.remove(); }
        saveSettings();
      } else if (t.dataset.pp) { var a = t.dataset.pp.split('.'); s.personel[+a[0]][a[1]] = t.value; saveSettings(); }
      else if (t.dataset.sv) { var b2 = t.dataset.sv.split('.'); s.savcilar[+b2[0]][b2[1]] = t.value; saveSettings(); }
    });
    v.addEventListener('change', function (e) {
      var t = e.target;
      if (t.tagName === 'SELECT' && t.dataset.s) {
        var val3 = t.value; if (t.dataset.num) val3 = +val3; if (t.dataset.s === 'varsayilan.sonGunYaz') val3 = val3 === 'true';
        U.set(st(), t.dataset.s, val3); saveSettings();
      }
      if (t.id === 'logogoster') { s.logolar.goster = t.checked; saveSettings(); }
      if (t.dataset.logo) {
        var f = t.files[0]; if (!f) return;
        if (f.size > 400000) { App.toast('Logo dosyası 400 KB’tan küçük olmalı.', 'err'); return; }
        var fr = new FileReader();
        fr.onload = function () {
          var img = new Image();
          img.onload = function () { s.logolar[t.dataset.logo] = { data: fr.result, w: img.naturalWidth, h: img.naturalHeight }; S.save(); yeniden(); App.toast('Logo güncellendi.', 'ok'); };
          img.src = fr.result;
        };
        fr.readAsDataURL(f);
      }
    });
    v.addEventListener('focusout', function (e) {
      var t = e.target; if (!t.dataset || !t.dataset.fmt || !t.value) return;
      var nv = t.dataset.fmt === 'name' ? U.formatName(t.value) : U.titleCase(t.value);
      if (nv !== t.value) { t.value = nv; t.dispatchEvent(new Event('input', { bubbles: true })); }
    });
    v.addEventListener('click', function (e) {
      var t = e.target;
      if (t.id === 'padd') { addPersonModal(yeniden); }
      else if (t.dataset.pdel != null) { s.personel.splice(+t.dataset.pdel, 1); S.save(); yeniden(); }
      else if (t.id === 'ipcok') { s.varsayilan.ipcYil = yilNow(); S.save(); yeniden(); App.toast('İdari para cezası tutarı ' + yilNow() + ' yılı için doğrulandı olarak işaretlendi.', 'ok'); }
      else if (t.id === 'sadd') { s.savcilar.push({ id: U.uid(), ad: '', yer: s.varsayilan.savcilikYeri || '' }); S.save(); yeniden(); }
      else if (t.dataset.sdel != null) { s.savcilar.splice(+t.dataset.sdel, 1); S.save(); yeniden(); }
      else if (t.dataset.logoreset) { s.logolar[t.dataset.logoreset] = null; S.save(); yeniden(); }
      else if (t.id === 'txtreset') {
        confirmBox('Metinleri sıfırla', '<p>Kanun metni, hak listesi ve alt not varsayılan hâline döndürülecek.</p>', 'Sıfırla').then(function (ok) { if (ok) { s.metinler = U.clone(S.DEFAULT_TEXTS); S.save(); yeniden(); } });
      }
      else if (t.id === 'kurulum') kurulumBitir();
    });
  }


  /* ---------- Yedek ve gizlilik ---------- */
  function renderSecurity() {
    var s = st(), enc = !!S.key, cok = S.cryptoOk();
    var html = '<div class="view"><h1>Yedek ve Gizlilik</h1><p class="lead">Kişisel veriler bu bilgisayardan dışarı gönderilmez. Aşağıdaki ayarlarla yerel depolamayı da koruma altına alabilirsiniz.</p>';
    html += scard('Uygulama nasıl korunuyor?', '<ul style="margin:0;padding-left:18px">' +
      '<li>Uygulama sunucu veya bulut kullanmaz. Sayfanın güvenlik politikası (CSP) dış adreslere <b>her türlü veri bağlantısını engeller</b>; internet yalnızca uygulamanın kendi dosyalarını indirmek için kullanılır, ana ekrana eklenince internetsiz de açılır.</li>' +
      '<li>Kayıtlar yalnızca bu cihazdaki tarayıcı deposunda tutulur.</li>' +
      '<li>Word dosyalarına yazar/kurum üst verisi eklenmez. İndirilen dosyalar <b>İndirilenler</b> klasörüne düşer; EBYS/UYAP’a yükledikten sonra silmeyi unutmayın.</li>' +
      '<li>Yazdırırken tarayıcının sayfa üstü/altı bilgileri (dosya yolu, tarih) basılmaz.</li>' +
      '<li>Listelerde T.C. Kimlik No maskeli gösterilir.</li></ul>');
    html += scard('PIN ile şifreleme', !cok ? '<p class="issue warn">Bu tarayıcı bu açılış biçiminde şifrelemeyi desteklemiyor. Uygulamayı Microsoft Edge veya Google Chrome ile açın.</p>' :
      '<p style="margin-top:0">Durum: ' + (enc ? '<span class="tag ok">Şifreli (AES-256)</span>' : '<span class="tag bad">Şifresiz</span>') + '</p>' +
      '<p class="hint">PIN belirlenirse tüm kayıtlar AES-256-GCM ile şifrelenir ve her açılışta PIN sorulur. <b>PIN unutulursa veriler kurtarılamaz.</b> Yedek dosyaları da aynı PIN ile şifreli alınır.</p>' +
      '<div class="grid g3"><div class="f"><label>' + (enc ? 'Yeni PIN' : 'PIN') + '</label><input type="password" id="pin1" inputmode="numeric" autocomplete="new-password"></div><div class="f"><label>PIN (tekrar)</label><input type="password" id="pin2" inputmode="numeric" autocomplete="new-password"></div>' +
      '<div class="f"><label>&nbsp;</label><button class="btn primary" id="pinset">' + (enc ? 'PIN’i değiştir' : 'Şifrelemeyi aç') + '</button></div></div>' +
      (enc ? '<div class="grid" style="margin-top:10px">' + ssel('Hareketsizlikte otomatik kilit', 'guvenlik.kilitDk', [[0, 'Kapalı'], [5, '5 dakika'], [10, '10 dakika'], [15, '15 dakika'], [30, '30 dakika'], [60, '60 dakika']], { num: 1 }) +
        '<div class="f"><label>&nbsp;</label><button class="btn danger" id="pinoff">Şifrelemeyi kaldır</button></div></div>' : ''));
    html += scard('Yapay zekâ yardımı (isteğe bağlı)', '<label class="chk"><input type="checkbox" id="yz-acik"' + (s.yz && s.yz.acik ? ' checked' : '') + '> Metin kutularında “yapay zekâ ile düzelt” düğmesini göster</label>' +
      '<p class="hint">Açıkken ifade beyanında ve bilgi notunun “Nasıl?” cevabında düğme çıkar. Uygulama yine hiçbir yere bağlanmaz: ad, T.C., telefon ve plakalar etiketle gizlenmiş bir istek hazırlanır; siz Claude’a yapıştırır, cevabı geri yapıştırırsınız. Şüpheli bilgisi içeren metni dış bir servise göndermenin kurum kurallarına uygun olduğundan emin olun.</p>');
    html += scard('Otomatik silme (veri minimizasyonu)', '<div class="grid">' +
      ssel('Şu süreden eski kayıtları otomatik sil', 'guvenlik.otoSilGun', [[0, 'Kapalı'], [30, '30 gün'], [60, '60 gün'], [90, '90 gün'], [180, '180 gün'], [365, '1 yıl']], { num: 1, hint: 'Son güncellemesi bu süreden eski kayıtlar uygulama her açıldığında silinir. Ayarlar ve personel listesi silinmez.' }) +
      '<div class="f"><label>&nbsp;</label><button class="btn" id="purge">Şimdi uygula</button></div></div>');
    html += scard('Yedekleme', '<p style="margin-top:0" class="hint">Bilgisayar değişikliği veya tarayıcı temizliğinde veri kaybını önlemek için yedek alın. Yedeği yalnızca kurumun izin verdiği bir ortamda (ör. şifreli taşınabilir bellek) saklayın.</p>' +
      '<div class="row" style="gap:8px;flex-wrap:wrap"><button class="btn primary" id="bk">Yedek al (' + (enc ? 'şifreli' : 'şifresiz') + ')</button><label class="btn"><input type="file" id="rs" accept=".json,application/json" hidden>Yedekten yükle</label><button class="btn" id="bkset">Yalnız sabit bilgileri ve ayarları dışa aktar</button></div>');
    html += scard('Tüm verileri sil', '<p style="margin-top:0">Bu bilgisayardaki tüm kayıtlar ve ayarlar kalıcı olarak silinir.</p><button class="btn danger" id="wipe">Tüm verileri sil…</button>');
    html += '</div>';
    main.innerHTML = html;
    var v = main.querySelector('.view');
    v.addEventListener('change', function (e) {
      var t = e.target;
      if (t.dataset.s) { U.set(st(), t.dataset.s, t.dataset.num ? +t.value : t.value); S.save(); setupIdle(); }
      if (t.id === 'rs') restoreBackup(t.files[0]);
      if (t.id === 'yz-acik') { st().yz = st().yz || {}; st().yz.acik = t.checked; S.save(); App.toast(t.checked ? 'Yapay zekâ yardımı açıldı.' : 'Yapay zekâ yardımı kapatıldı.'); }
    });
    v.addEventListener('click', function (e) {
      var t = e.target;
      if (t.id === 'pinset') {
        var p1 = $('#pin1').value, p2 = $('#pin2').value;
        if (p1.length < 4) { App.toast('PIN en az 4 karakter olmalı.', 'err'); return; }
        if (p1 !== p2) { App.toast('PIN’ler eşleşmiyor.', 'err'); return; }
        S.setPin(p1).then(function () { App.toast('Kayıtlar şifrelendi.', 'ok'); renderSecurity(); updateBadge(); setupIdle(); });
      } else if (t.id === 'pinoff') {
        confirmBox('Şifrelemeyi kaldır', '<p>Kayıtlar bu bilgisayarda şifresiz saklanacak. Emin misiniz?</p>', 'Kaldır', true).then(function (ok) {
          if (ok) S.setPin('').then(function () { App.toast('Şifreleme kaldırıldı.'); renderSecurity(); updateBadge(); });
        });
      } else if (t.id === 'purge') {
        var n = S.purgeOld(); App.toast(n ? n + ' eski kayıt silindi.' : 'Silinecek eski kayıt yok.'); updateBadge();
      } else if (t.id === 'bk') {
        S.exportBackup().then(function (obj) { st().sonYedek = U.now(); S.save(); download(JSON.stringify(obj), 'tahkikat-yedek-' + U.toDateStr(new Date()) + '.json', 'application/json'); App.toast('Yedek İndirilenler klasörüne kaydedildi.', 'ok'); });
      } else if (t.id === 'bkset') {
        download(JSON.stringify({ yedek: 1, yalnizAyar: 1, settings: st(), cases: [] }), 'tahkikat-ayarlar-' + U.toDateStr(new Date()) + '.json', 'application/json');
        App.toast('Ayarlar dışa aktarıldı (kişisel kayıt içermez). Başka bir bilgisayara yükleyebilirsiniz.', 'ok');
      } else if (t.id === 'wipe') {
        modal('<h2>Tüm verileri sil</h2><div class="mbody"><p>Bu işlem <b>' + S.data.cases.length + ' kaydı</b> ve tüm ayarları kalıcı olarak siler; geri alınamaz. Onaylamak için kutuya <b>SİL</b> yazın.</p><input class="inp" id="wtxt"></div><div class="mfoot"><button class="btn" data-x="0">Vazgeç</button><button class="btn danger solid" data-x="1">Kalıcı olarak sil</button></div>', function (el) {
          el.addEventListener('click', function (ev) {
            var b = ev.target.closest('[data-x]'); if (!b) return;
            if (b.dataset.x === '1') {
              if (U.up($('#wtxt', el).value.trim()) !== 'SİL') { App.toast('Onay metni hatalı.', 'err'); return; }
              S.wipe(); closeModal(); App.toast('Tüm veriler silindi.'); go('sabit');
            } else closeModal();
          });
        });
      }
    });
  }
  function restoreBackup(file) {
    if (!file) return;
    var fr = new FileReader();
    fr.onload = function () {
      var obj; try { obj = JSON.parse(fr.result); } catch (e) { App.toast('Dosya okunamadı.', 'err'); return; }
      /* Yalnız ayar dosyası kayıt içermez: "Değiştir" ile yüklenirse kayıtlar silinirdi; kayıtlara dokunmadan yüklenir */
      if (obj.yalnizAyar && !obj.enc) { ayarDosyasi(file); return; }
      modal('<h2>Yedekten yükle</h2><div class="mbody">' + (obj.enc ? '<div class="f"><label>Yedeğin PIN’i</label><input type="password" id="rpin"></div>' : '<p>' + (obj.yalnizAyar ? 'Bu dosya yalnız ayarları içeriyor.' : (obj.cases || []).length + ' kayıt' + ((obj.notlar || []).length ? ' ve ' + obj.notlar.length + ' bilgi notu' : '') + ' içeren yedek.') + '</p>') +
        '<p class="hint">“Birleştir”: mevcut kayıtlar korunur, yedekteki yeni kayıtlar eklenir. “Değiştir”: mevcut tüm veri yedektekiyle değiştirilir.</p></div>' +
        '<div class="mfoot"><button class="btn" data-x="0">Vazgeç</button><button class="btn" data-x="merge">Birleştir</button><button class="btn danger" data-x="replace">Değiştir</button></div>', function (el) {
        el.addEventListener('click', function (e) {
          var b = e.target.closest('[data-x]'); if (!b) return;
          if (b.dataset.x === '0') { closeModal(); return; }
          var pin = obj.enc ? $('#rpin', el).value : '';
          S.importBackup(obj, pin, b.dataset.x).then(function () {
            closeModal(); App.toast('Yedek yüklendi.', 'ok'); go('kayitlar');
          }).catch(function (err) { App.toast(obj.enc ? 'PIN hatalı veya dosya bozuk.' : 'Yüklenemedi: ' + err.message, 'err'); });
        });
      });
    };
    fr.readAsText(file);
  }

  function renderHelp() {
    main.innerHTML = '<div class="view help"><h1>Kullanım Kılavuzu</h1><p class="lead">Bir olayda ya da yakalamada yapılacaklar, en az adımla.</p>' +
      '<h2>1. İlk kurulum (bir kez)</h2><p><b>Sabit Bilgiler</b> sayfasında birim (Kaş Merkez için tek düğme var), komutan, sayı kodu, personel listesi ve <b>timinizi</b> (1. imza, 2. imza, hazır bulunan) girip <b>Kaydet</b>’e basın. Yeni yakalama evrakı, tahkikat dosyası, ifade ve bilgi notu bu bilgilerle açılır; bir kayıtta imzayı değiştirirseniz yalnız o kayıt değişir. Bilgileri ana ekrandaki uygulamaya veya bilgisayara taşımak için aynı sayfadaki <b>dışa aktar / içe aktar</b> düğmelerini kullanın.</p>' +
      '<h2>Tahkikat düğmesi</h2><p>Soldaki <b>Tahkikat</b> düğmesi önce <b>Savcı ile görüştün mü?</b> diye sorar. <b>Evet</b> derseniz suç tasnifi sorulur. <b>Hakaret</b> veya <b>Tehdit</b> seçilirse o suçun talimatları gelir; sık verilenler üstte ve “sık” etiketlidir ama kendiliğinden işaretlenmez. Savcının gerçekten verdiği talimatları işaretler, kişilerin adını yazar ve <b>Tahkikat dosyasını aç</b> dersiniz. <b>Diğer suç</b> seçilirse talimatlar havuzdan tek tek seçilir. <b>Hayır</b> derseniz savcıyı arayıp talimat almanız ve görüşmede bildirmeniz gerekenler hatırlatılır; görüştükten sonra aynı ekrandan devam edersiniz. Suç tasnifi ekranında görüştüğünüz savcının adını da yazabilirsiniz; dosyaya kendiliğinden geçer.</p>' +
      '<h2>Ana Sayfa</h2><p>Uygulama <b>Ana Sayfa</b> ile açılır. Üstteki sayaçlar: <b>Acil</b> (hatırlatma zamanı geçen görevler, dolmak üzere olan gözaltı süresi, süresi geçen taahhüt), <b>Bugün</b>, <b>Cevap bekleniyor</b> ve <b>Açık görev</b>. Sayaca dokununca o işler listelenir. Altta son çalışılan dosyalar tamamlanma oranıyla ve son yedek tarihi görünür.</p>' +
      '<h2>Yeni Olay (savcıyla görüşmeden önce)</h2><p><b>Yeni Olay Başlat</b> ile olay türü, ihbar ve intikal saati, olay yeri, kısa özet, şahıslar ve görevli personel bir kez yazılır; yazdıkça taslak olarak kaydedilir. Sağda (telefonda altta) <b>savcıya arz metni</b> kendiliğinden hazırlanır: yalnız yazdığınız bilgiler girer, bilinmeyenler “henüz netleşmeyen hususlar” altında sayılır. Görüşmeden sonra <b>Savcıyla görüştüm › Talimatlar</b> deyin; seçtiğiniz talimatlar aynı dosyaya eklenir, şahıslar talimatlarla kendiliğinden eşleşir.</p>' +
      '<h2>Görevler ve tim içi görev dağılımı</h2><p>Her talimat bir görevdir. Talimat sayfasındaki <b>Görev takibi</b> bölümünde görevli personeli (Timim’den), hatırlatma zamanını, <b>Cevap bekleniyor</b> ve <b>İptal edildi</b> durumunu ve sonuç notunu girersiniz. <b>Görevler</b> sayfası bütün dosyalardaki işleri acil, bugün, cevap bekleniyor ve açık diye gruplar; personele göre süzülebilir. Evrakın hazırlanması işi tamamlamaz: tamamlanma, talimatın kendi kontrolüne (ör. ifadede beyan yazılması) veya sizin “Yapıldı” işaretinize dayanır.</p>' +
      '<h2>Nöbet devir teslim</h2><p><b>Nöbet Devir Teslim</b> sayfasında nöbet aralığını seçin; nöbette açılan olaylar ve yakalamalar, savcıya arz bekleyen olaylar, devam eden tahkikatlar, tamamlanmamış görevler, beklenen cevaplar ve takip edilecek süreler kayıtlardan toplanır. Devralana notunuzu ekleyip kopyalayın veya yazdırın. Notlar kaydedilmez.</p>' +
      '<h2>Suç tasnifleri ve savcı talimatları</h2><p>Soldaki <b>Suç Tasnifleri ve Talimatlar</b> sayfasında suç tasnifi ekler, adını ve kanun maddesini düzeltir ya da silersiniz. Her suç tasnifine savcının verebileceği talimatları hazır listeden seçerek veya kendiniz yazarak eklersiniz; ✎ ile metnini düzeltir, ↑ ile sırasını değiştirir, ✕ ile çıkarırsınız. Kutusu işaretli talimatlar tahkikatta seçili gelir. Kişiye ait talimatta <b>[AD]</b> yazan yere tahkikatta kişinin adı gelir.</p><p>Tahkikatta talimat listesindeki ✎ ile bir talimatın metnini yalnız o dosya için değiştirebilir, <b>+ Listede olmayan talimat ekle</b> ile yeni talimat yazabilirsiniz. Bu değişiklikler şablonu değiştirmez; şablonda sonradan yaptığınız değişiklik de açılmış dosyaları değiştirmez. Açılmış dosyada talimatın sayfasındaki <b>Metni bu dosya için düzenle</b> bağlantısı da aynı işi görür. Şablonlar Sabit Bilgilerle birlikte yalnız bu cihazda saklanır ve <b>Sabit bilgileri dışa aktar</b> ile başka cihaza taşınır.</p>' +
      '<h2>Listede olmayan talimat</h2><p>Savcı önerilen listede olmayan bir talimat verirse, suç tasnifinden sonraki listenin altındaki <b>+ Listede olmayan talimat ekle</b> ile yazın; kime ait olduğunu (olay, şüpheli, mağdur, müşteki, tanık) seçin. <b>Sonraki … dosyalarında da çıksın</b> işaretliyse o suçu bir dahaki seçişinizde listede hazır gelir. Dosyanın içinde de talimat listesinin altındaki <b>+ Listede olmayan talimat yaz</b> düğmesiyle eklenir; <b>Havuza da kaydet</b> derseniz sonraki dosyalarda “Benim talimatlarım” altında çıkar.</p>' +
      '<h2>Talimat sayfası ve matbu tutanaklar</h2><p>Dosyanın ana ekranı savcının talimatlarıdır. Talimata dokununca kendi sayfası açılır: üstte <b>Sırasıyla yapılacaklar</b> (biten adım yeşil, eksik olanın altında neyin eksik olduğu yazar), altında doldurulacak alanlar. İfade talimatlarında ifade tutanağının, olay tutanaklarında ve matbu tutanaklarda tutanağın <b>önizlemesi</b> ve eksikleri görünür; bilgisayarda form solda, önizleme sağdadır. Kamera ve tanık araştırması, araştırma, ekran görüntüsü, telefon inceleme, ses/video ve belge teslimi, 6284 bilgilendirme, arama ve el koyma ile kendi yazdığınız talimatlar için <b>matbu tutanak</b> vardır: doldurduğunuz alanlar tutanağa yazılır, boş bıraktıklarınız noktalı kalır. Doldurulan tutanak evraka ve üst yazının ek listesine girer; <b>Bu tutanağı yazdır</b> ile tek başına da basılır. <b>Sonraki talimat →</b> ile talimatlar arasında sırayla gezilir.</p>' +
      '<h2>2. Olayda şüpheli yakaladıysanız (suçüstü)</h2><ol><li>Soldan <b>Suçüstü Yakalama</b>’yı ya da Asistan’da <b>Olayda şüpheli yakaladım</b>’ı seçin. Asistan önce savcının talimatını sorar.</li>' +
      '<li>Şüphelinin kimliğini KPS metniyle doldurun. Suçu, olay yerini ve olayın kısa anlatımını yazın; birden fazla suçu virgülle ayırın (“Kasten Yaralama, Tehdit” → “Kasten Yaralama ve Tehdit suçlarından”). İhbar ya da olay yakalamadan önceyse <b>Olay / ihbar saati</b>ni girin: metinler olayı bu saatle, yakalamayı kendi saatiyle yazar.</li>' +
      '<li>Mağdurun kimliğini adıyla ya da <b>KPS metninden doldur</b> ile girin. Mağdur için adli muayene istem yazısı hazırlanır; mağdur ifadesinde doğum, nüfus ve adres bilgisi dahil kimlik bu kayıttan gelir.</li>' +
      '<li><b>Olay Yeri ve El Koyma</b> bölümüne olay yerindeki tespitleri ve el konulan eşyayı (ör. kırık şişe) yazın: Olay Yeri Tespit ve El Koyma Tutanağı hazırlanır, savcı talimatına el koyma maddesi eklenir. Tutanakta görevlilerin sicili yazılır (CMK 127/2). Hâkim kararı olmadan yapılan el koyma 24 saat içinde hâkim onayına sunulur (CMK 127/3).</li>' +
      '<li>Önce 5N1K ile ilk bilgi notunu yazdıysanız notun sayfasındaki <b>… için suçüstü evrakı</b> düğmesine basın: olay saati, yer, suç, anlatım, şüpheli ve mağdur evraka aktarılır, yeniden yazılmaz.</li>' +
      '<li><b>Savcının talimatı</b> bölümünden sonucu seçin: savcılığa mevcutlu sevk, gözaltından serbest ya da gözaltına alınmadan serbest. Talimat, haber verme tutanağı, üst yazı ve bilgi notu buna göre yazılır. Gözaltı yoksa kayıt gözaltı takibine girmez, sevk tutanağı çıkmaz.</li>' +
      '<li>Metinler olay üzerinden yazılır: yakalama tutanağında “Yakalama Sebebi: Suçüstü (CMK m.90/1)”, haklar formunda “suçüstü yakalandınız” yazar; yakalama emri sorulmaz.</li></ol>' +
      '<h2>3. Aranan şahıs yakalandıysa</h2><ol><li>Soldan <b>Taahhütle Serbest</b> (CMK 94/3) veya <b>Mevcutlu Sevk</b> seçin. Evrakın üstündeki <b>Aranan şahıs / Suçüstü</b> seçimiyle bir kaydın türünü sonradan da değiştirebilirsiniz.</li>' +
      '<li><b>UYAP / KPS metni yapıştır</b> düğmesine basın; UYAP arama kaydını ve KPS sorgusunu kopyalayıp yapıştırın. Kimlik, mahkeme, dosya no ve suç kendiliğinden dolar. Kontrol edip aktarın.</li>' +
      '<li>Yakalama saati için <b>Şimdi</b>’ye basın, yeri yazın, savcı adını girin, personeli seçin.</li>' +
      '<li>Görüşme, serbest bırakma ve gözaltı saatlerini boş bırakırsanız makul varsayılanlar kullanılır (ipucu satırında görünür). Gerçek saatleri girmeniz önerilir.</li>' +
      '<li>Sağdaki önizlemede uyarıları kontrol edin, <b>Tümünü Yazdır</b> (Ctrl+P) veya <b>Tümünü Word</b> ile çıktı alın.</li></ol>' +
      '<h2>4. Otomatik metinler</h2><p>Olay özeti, savcı talimatları, üst yazı konusu, muhatap ve metni girdiğiniz bilgilerden üretilir (<span class="tag auto">Otomatik</span>). Kutunun içine yazdığınız anda elle düzenlenmiş olur ve artık kendiliğinden değişmez; <b>Otomatiğe döndür</b> ile eski hâline gelir.</p>' +
      '<h2>5. Kontroller</h2><ul><li>T.C. Kimlik No kontrol hanesi doğrulanır.</li><li>CMK 94/3 için: yakalamanın mesai dışı olması, yakalama emrinin ifade amaçlı olması ve aynı yakalama emri için daha önce taahhüt alınmamış olması denetlenir.</li><li>Gözaltı süresi 24 saati aşarsa uyarılır.</li><li>Aynı T.C. ile önceki kayıt varsa kimlik bilgileri tek tıkla getirilir.</li></ul>' +
      '<h2>6. Taahhüt takibi</h2><p>Son müracaat günü; resmî tatiller ve hafta sonları atlanarak, serbest bırakıldığı günün ertesinden itibaren hesaplanır. <b>Taahhüt Takibi</b> ekranında süresi geçenler kırmızı görünür; durumu “Müracaat etti / etmedi” olarak işaretleyin. Taahhüdüne uymayanlar için ilgili Cumhuriyet Başsavcılığına bilgi verilmesi gerekir.</p>' +
      '<h2>7. Aynı şahsın birden fazla yakalama emri</h2><p>Kayıtlar ekranında <b>Aynı şahıs, yeni evrak</b> düğmesi kimlik, personel ve savcı bilgilerini kopyalar; yalnız yeni emrin mahkeme/dosya/suç bilgisini girersiniz.</p>' +
      '<h2>8. Aynı olayda birden fazla şahıs</h2><p>Kaydedilmiş bir evrakta üstteki <b>+ Bu olayda başka şahıs</b> düğmesi olay yeri/saati, savcı ve personel bilgilerini yeni kayda kopyalar; yalnız yeni şahsın kimliğini ve yakalama emrini girersiniz.</p>' +
      '<h2>Tahkikat dosyası</h2><p>Bir olay, kişileri ve savcının talimatları tek dosyada. Her kişi için akış: <b>ifade türü</b> (şüphelide Şüpheli, Şüpheli/Müşteki, Müşteki/Şüpheli) → <b>18 yaşından büyük mü?</b> (doğum tarihi yazılırsa kendiliğinden) → <b>avukatlı / avukatsız</b> → matbu. 18 yaşından küçük şüpheli, mağdur ve müştekide avukatsız seçilemez (CMK 150/2, 234/2); akışa göre 18 yaşından küçük bilgi sahibinin ifadesi de avukatlı matbu ile alınır. Olay tutanaklarında görgü tespit, zarar tespit tutanağı ve olay yeri krokisi (boş çizim alanıyla) hazırlanır. Havuzdaki fotoğraf ve kaza tespit raporu gibi talimatlar yapılacaklara girer; yapıldı işaretlenince üst yazının ek listesine eklenir. Yazdırırken ya da Word alırken bitmemiş işler <b>Tamam mı?</b> diye sorulur.</p>' +
      '<h2>Asistan</h2><p>Menünün en üstündeki <b>Asistan</b> ne yapmak istediğinizi sorar ve sizi doğru ekrana götürür: olayda şüpheli yakaladıysanız savcının talimatına göre suçüstü evrakı, aranan şahıs yakalandıysa savcının talimatına göre taahhüt veya mevcutlu evrak, ifade alacaksanız sıfata göre ifade tutanağı, olay olduysa 5N1K soruları, gözaltı varsa takip ekranı. “Şu an dikkat” kutusu süresi dolmak üzere olan gözaltıları ve taahhütleri gösterir. İsterseniz uygulama bu ekranla açılır.</p>' +
      '<h2>İfade tutanakları</h2><p>Şüpheli, müşteki, mağdur, şüpheli/müşteki, müşteki/şüpheli ve bilgi sahibi tutanakları kendi matbu kalıplarınızla hazırlanır. Kimlik, yakalama kaydından veya UYAP/KPS metninden gelir. Kimliği bir kayıttan alınan ya da <b>Evrak dosyası</b> olarak bir kayda bağlanan ifade, o kaydın üst yazısındaki ek listesine sayfa sayısıyla kendiliğinden girer. Suç tipi seçilirse ifadede sorulacaklar hazır gelir; soruya dokununca beyana “SORULDU: … CEVABEN:” olarak eklenir. Yazdırabilir, Word olarak alabilir veya elle doldurmak için boş matbu basabilirsiniz.</p>' +
      '<h2>Gözaltı takibi</h2><p>Gözaltı olan kayıtlar (aranan şahıs ya da suçüstü), çıkış saati girilene kadar takipte görünür. Süre yakalama anından başlar (24 saat); kalan süre renkle gösterilir. Toplu suçlarda savcının yazılı emriyle 1’er günlük uzatma eklenebilir (en çok 3 gün). Yapılacaklar listesi, takvime hatırlatma ekleme ve “Gözaltı bitti” ile çıkış saatini yazma buradadır.</p>' +
      '<h2>Suç tipi kontrol listesi</h2><p>Hakaret ve tehdit için yapılacak işlemler, bilinmesi gerekenler, ifadede sorulacaklar ve internetten işlenen suçlarda müzekkere örnekleri. İşaretlediğiniz işlemler dosya olarak saklanır. Adli Tahkikat Rehberi’nin diğer sayfaları geldikçe yeni suç tipleri eklenir.</p>' +
      '<h2>İnternetsiz kullanım ve ana ekran</h2><p>iPhone’da siteyi Safari ile açın, Paylaş → Ana Ekrana Ekle. Bir kez internetle açıldıktan sonra çekmeyen yerde de açılır. Ana ekrandaki uygulamanın kayıtları Safari’dekinden ayrıdır; kayıtlarınızı Yedek al / Yedekten yükle ile taşıyın.</p>' +
      '<h2>Yapay zekâ yardımı (isteğe bağlı)</h2><p>Yedek ve Gizlilik ekranından açılır. Açıkken ifade beyanında ve bilgi notunun “Nasıl?” cevabında “yapay zekâ ile düzelt” düğmesi çıkar. Uygulama bağlanmaz: ad, T.C., telefon ve plakalar gizlenmiş isteği kopyalayıp Claude’a yapıştırır, cevabı geri yapıştırırsınız; değişiklikler işaretli gösterilir.</p>' +
      '<h2>9. Bilgi notu</h2><p>Kayıt ekranındaki veya Kayıtlar listesindeki <b>Bilgi notu</b> düğmesi, kayıttaki bilgilerden WhatsApp’a gönderilecek bilgi notunu hazırlar. <b>Kısa</b> ve <b>Detaylı</b> kalıp arasında geçiş yapabilir, yakalama emrinin amacını ve yakalayan birimi (ör. “Kalkan J.Krk.K.lığı ve 15/27 JASAT”) değiştirebilirsiniz. Eksik bilgiler uyarı olarak görünür ve metinde “…” olarak kalır. <b>Kopyala</b> ile kopyalayıp WhatsApp’a yapıştırın; telefonda <b>Paylaş</b> ile doğrudan gönderebilirsiniz.</p>' +
      '<p>Kaza, kavga, yangın gibi başka olaylar için menüdeki <b>Bilgi Notları</b> ekranından <b>+ Yeni olay bilgi notu</b>’na basın. Uygulama 5N1K kuralına göre sırayla sorar: <b>Ne</b> oldu, <b>Nerede</b>, <b>Ne zaman</b>, <b>Kim</b> (müdahale eden birim ve olaydaki kişiler, sıfatlarıyla), <b>Nasıl</b>, <b>Neden</b> ve hangi işlemlerin yapıldığı. Cevaplar yazdıkça alttaki önizlemede bilgi notu kalıbında görünür; <b>Bilgi notunu hazırla</b> ile not oluşur. Kişileri UYAP/KPS metninden doldurabilirsiniz. Hazırlanan metni elle düzeltebilir, <b>Cevapları düzenle</b> ile sorulara geri dönebilirsiniz. Notlar kaydedilir ve yedeğe dahildir.</p>' +
      '<h2>10. Excel’e aktarma ve yedek</h2><p>Kayıtlar ekranındaki <b>Excel’e aktar</b> düğmesi listelenen kayıtları (arama ve tür filtresine göre) Excel’de açılan bir dosyaya yazar; aylık çizelge vb. için kullanabilirsiniz. Dosya kişisel veri içerir, işiniz bitince silin. 14 günden uzun süre yedek alınmazsa Kayıtlar ekranında hatırlatma çıkar.</p>' +
      '<h2>Yıllık kontroller</h2><ul><li>Yılbaşında güncel idari para cezası tutarını Evrak Ayarları’na girin; girilmezse taahhüt evrakında uyarı görünür.</li><li>Yeni yılın dinî bayram tarihlerini Resmî Tatiller listesine ekleyin; eksikse uyarı görünür.</li></ul>' +
      '<h2>Kısayollar</h2><p><kbd>Ctrl</kbd>+<kbd>P</kbd> düzenleyicide tüm evrakı yazdırır. <kbd>Esc</kbd> açık pencereyi kapatır.</p>' +
      '<h2>Önemli</h2><p>Uygulama yardımcı araçtır; üretilen evrakın mevzuata ve birim talimatlarına uygunluğunu imzalamadan önce kontrol ediniz. Kanun metni, hak listesi ve idari para cezası tutarı Evrak Ayarları ekranından güncellenebilir.</p></div>';
  }

  /* ---------- Kilit ve başlatma ---------- */
  var idleTimer = null;
  function setupIdle() {
    clearTimeout(idleTimer);
    var mins = +st().guvenlik.kilitDk;
    if (!S.key || !mins) return;
    var reset = function () { clearTimeout(idleTimer); idleTimer = setTimeout(lockNow, mins * 60000); };
    if (!setupIdle.bound) { ['mousemove', 'keydown', 'mousedown', 'wheel', 'touchstart'].forEach(function (ev) { document.addEventListener(ev, function () { if (S.key && +st().guvenlik.kilitDk) reset(); }, { passive: true }); }); setupIdle.bound = true; }
    reset();
  }
  function lockNow() { S.save().then(function () { location.reload(); }); }
  $('#btn-lock').addEventListener('click', lockNow);

  function start() {
    $('#lock').hidden = true;
    var n = S.purgeOld();
    if (n) App.toast(n + ' eski kayıt otomatik silme ayarı gereği silindi.');
    setupIdle();
    go(!st().kurulumTamam ? 'sabit' : ({ asistan: 1, kayitlar: 1 })[st().varsayilan.acilis] ? st().varsayilan.acilis : 'ana');
    var tl = takipList().filter(function (r) { return r.c.taahhut.takip === 'bekliyor' && r.kalan != null && r.kalan <= 0; });
    var gecen = tl.filter(function (r) { return r.kalan < 0; }).length, bugun = tl.length - gecen;
    if (tl.length) App.toast((gecen ? gecen + ' taahhüdün süresi geçti' : '') + (gecen && bugun ? ', ' : '') + (bugun ? bugun + ' taahhüdün son günü bugün' : '') + '. Taahhüt Takibi ekranından kontrol edin.', 'err');
    try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch (e) { /* desteklenmiyor */ }
  }
  /* İnternetsiz açılma: sayfa internetten (GitHub) açıldıysa dosyalar önbelleğe alınır; dosyadan açılışta gerekmez */
  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
    window.addEventListener('load', function () { navigator.serviceWorker.register('sw.js').catch(function () { /* desteklenmiyor */ }); });
  }
  function anaEkrandanMi() { return !!(window.navigator.standalone || (window.matchMedia && matchMedia('(display-mode: standalone)').matches)); }
  function boot() {
    var ok;
    try { ok = S.load(); } catch (e) { ok = true; S.data = S.bosVeri(); }
    if (ok) { start(); return; }
    $('#lock').hidden = false;
    if (!S.cryptoOk()) { $('#lock-err').textContent = 'Bu tarayıcı şifre çözmeyi desteklemiyor. Edge veya Chrome ile açın.'; }
    $('#lock-form').addEventListener('submit', function (e) {
      e.preventDefault();
      var pin = $('#lock-pin').value;
      $('#lock-err').textContent = 'Açılıyor…';
      S.unlock(pin).then(function () { $('#lock-pin').value = ''; $('#lock-err').textContent = ''; start(); })
        .catch(function () { $('#lock-err').textContent = 'PIN hatalı.'; $('#lock-pin').select(); });
    });
  }
  /* Uygulama ikinci bir sekmede de açıksa kayıtlar birbirinin üzerine yazılmasın */
  window.addEventListener('storage', function (e) {
    if (e.key !== 'tahkikat.v1' || !S.data) return;
    clearTimeout(pendingTimer); pendingCase = null;
    $('#lock').hidden = true;
    modal('<h2>Uygulama başka bir sekmede de açık</h2><div class="mbody"><p>Kayıtlar başka bir sekmede/pencerede değiştirildi. Bilgilerin birbirinin üzerine yazılmaması için bu sayfa yeniden yüklenecek. Uygulamayı tek sekmede kullanın.</p></div><div class="mfoot"><button class="btn primary" data-x="1">Yeniden yükle</button></div>', function (el) {
      el.addEventListener('click', function (ev) { if (ev.target.closest('[data-x]')) location.reload(); });
    });
    modalSticky = true;
    S.save = function () { return Promise.resolve(); };
  });
  window.addEventListener('resize', U.debounce(function () { if (cur) renderPreview(); }, 150));
  boot();
})();
