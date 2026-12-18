/* Yeni Olay: savcıyla görüşmeden önce olay taslağı ve savcıya arz metni.
   Bilgi bir kez girilir: olay zamanı, yer, anlatım ve kişiler aynı tahkikat dosyasına yazılır; savcıyla görüşülünce
   talimatlar bu dosyaya eklenir, kişiler talimatlarla eşleşir. Arz metni yalnız girilen bilgiden kurulur;
   bilinmeyen husus uydurulmaz, “henüz netleşmeyen hususlar” altında sayılır. */
(function (root) {
  'use strict';
  var T = root.T = root.T || {};
  var U = T.U, S = T.Store;
  var O = T.Olay = {};
  function App() { return T.App; }
  function esc(s) { return U.esc(s); }
  function st() { return S.data.settings; }
  function $(s, el) { return (el || document).querySelector(s); }

  var IHBAR = ['', '112 Acil Çağrı', 'Telefonla', 'Şahsen müracaat', 'Devriye sırasında görülerek', 'Yazılı / UYAP', 'Diğer'];
  var UCLU = { yarali: ['', 'Yaralı var', 'Yaralı yok'], sikayet: ['', 'Şikâyetçi', 'Şikâyetçi değil', 'Şikâyetinden vazgeçti'], yakalandi: ['', 'Şüpheli yakalandı', 'Şüpheli yakalanmadı', 'Şüpheli kimliği belli değil'] };
  var ARZ_BOS = { yarali: '', sikayet: '', yakalandi: '', delil: '', kamera: '', belirsiz: '' };

  function arz(d) { if (!d.arz) d.arz = U.clone(ARZ_BOS); return d.arz; }

  /* Türkçe ayrılma eki: “Komutanlığı” → “Komutanlığından”, “Karakol” → “Karakoldan” */
  function ablatif(phrase) {
    phrase = U.trim(phrase); if (!phrase) return '';
    var w = phrase.split(' '), last = U.low(w[w.length - 1]).replace(/[^a-zçğıöşü]/g, ''); if (!last) return phrase + '’dan';
    var v = 'a'; for (var i = last.length - 1; i >= 0; i--) { var c = last.charAt(i); if ('aıou'.indexOf(c) >= 0) { v = 'a'; break; } if ('eiöü'.indexOf(c) >= 0) { v = 'e'; break; } }
    var son = last.charAt(last.length - 1);
    if (w.length > 1 && /[ıiuü]$/.test(last) && last.length > 3) return phrase + 'nd' + v + 'n';
    return phrase + ('fstkçşhp'.indexOf(son) >= 0 ? 't' : 'd') + v + 'n';
  }
  O.ablatif = ablatif;

  function zamanIfade(z) {
    var d = U.parse(z); if (!d) return '';
    var bugun = U.toDateStr(new Date()), dun = U.toDateStr(new Date(Date.now() - 864e5)), g = U.toDateStr(d);
    return (g === bugun ? 'Bugün' : g === dun ? 'Dün' : U.d(d) + ' günü') + ' saat ' + U.t(d, '.') + ' sıralarında';
  }
  function rolAd(k) { var R = T.Dosya.ROL[k.rol]; return R ? R.ad : 'Kişi'; }

  /* Savcıya arz metni. Yalnız girilen bilgiler yazılır; eksikler ayrı listelenir. */
  O.arzMetni = function (d) {
    var a = arz(d), o = d.olay, b = st().birim, eksik = [], sat = [];
    var kisiler = d.kisiler.filter(function (k) { return U.trim(k.ad); });
    var zi = zamanIfade(o.zaman), yer = U.trim(o.yer), suc = U.trim(o.suc);
    if (!zi) eksik.push('Olayın saati');
    if (!yer) eksik.push('Olay yeri');
    if (!suc) eksik.push('Suç türü');
    var giris = 'Sayın Savcım, ' + (U.trim(b.karakolUzun) ? ablatif(b.karakolUzun) + ' ' : '') + 'arıyorum. ' +
      [zi, yer ? U.locative(yer) : ''].filter(Boolean).join(' ') + (zi || yer ? ' ' : '') + 'meydana gelen ' + (suc ? U.low(suc) + ' olayıyla' : 'olayla') + ' ilgili bilgi arz edeceğim.';
    sat.push(giris.replace(/\s+/g, ' '));
    if (U.trim(o.anlatim)) sat.push('', 'Olay: ' + U.trim(o.anlatim)); else eksik.push('Olayın nasıl meydana geldiği');
    var ih = [o.ihbar ? 'İhbar ' + U.dt(o.ihbar, ' ') + (o.ihbarSekli ? ' (' + U.low(o.ihbarSekli) + ')' : '') : '', o.intikal ? 'olay yerine intikal ' + U.t(o.intikal) : ''].filter(Boolean);
    if (ih.length) sat.push('Zaman: ' + ih.join(', ') + '.');
    sat.push('');
    if (kisiler.length) sat.push('Taraflar: ' + kisiler.map(function (k) { return rolAd(k) + ' ' + U.formatName(k.ad); }).join('; ') + '.');
    else eksik.push('Tarafların kimliği');
    [['yarali', 'Yaralanma durumu'], ['sikayet', 'Şikâyet durumu'], ['yakalandi', 'Şüphelinin durumu']].forEach(function (x) {
      if (a[x[0]]) sat.push(x[1] + ': ' + a[x[0]] + '.'); else eksik.push(x[1]);
    });
    if (U.trim(a.delil)) sat.push('Mevcut deliller: ' + U.trim(a.delil));
    if (U.trim(a.kamera)) sat.push('Kamera ve tanık: ' + U.trim(a.kamera));
    var bel = U.trim(a.belirsiz) ? U.trim(a.belirsiz).split(/\r?\n/).filter(function (x) { return U.trim(x); }) : [];
    var net = eksik.map(function (x) { return x + ' henüz netleşmedi'; }).concat(bel);
    if (net.length) sat.push('', 'Henüz netleşmeyen hususlar:', net.map(function (x) { return '- ' + x; }).join('\n'));
    sat.push('', 'Talimatlarınızı arz ederim.');
    return { metin: sat.join('\n').replace(/\n{3,}/g, '\n\n'), eksik: eksik };
  };

  var zmn = null, bekleyen = null;
  function kaydet(d) { bekleyen = d; clearTimeout(zmn); zmn = setTimeout(O.flush, 400); }
  O.flush = function () { clearTimeout(zmn); if (bekleyen) { var d = bekleyen; bekleyen = null; S.yaz('dosyalar', d); } };

  function yeniTaslak() {
    var d = S.newDosya(); d.taslak = true; d.olay.faaliyet = 'ihbar'; arz(d);
    d.olay.ihbar = U.now();
    return d;
  }

  /* id verilirse kayıtlı olay açılır; verilmezse yeni taslak (ilk yazışta kaydedilir) */
  O.form = function (id) {
    var d = id ? S.al('dosyalar', id) : null;
    if (!d) d = yeniTaslak();
    var kayitli = !!S.al('dosyalar', d.id);
    var main = $('#main'), P = st().personel || [], SUC = T.Dosya.suclar(), R = T.Dosya.ROL;
    if (!d.pers) d.pers = S.timPers();
    function persSel(no) {
      return '<select data-p="' + no + '"><option value="">—</option>' + P.map(function (p) { return '<option value="' + p.id + '"' + (d.pers[no] === p.id ? ' selected' : '') + '>' + esc(U.formatName(p.ad)) + '</option>'; }).join('') + '</select>';
    }
    function kisiSatir(k, i) {
      return '<div class="ol-kisi" data-ki="' + i + '"><select data-krol="' + i + '">' + Object.keys(R).map(function (r) { return '<option value="' + r + '"' + (k.rol === r ? ' selected' : '') + '>' + R[r].ad + '</option>'; }).join('') + '</select>' +
        '<input class="inp" data-kad="' + i + '" value="' + esc(k.ad) + '" placeholder="Adı SOYADI" autocomplete="off"><button type="button" class="btn sm ol-sil" data-ksil="' + i + '" aria-label="Kişiyi kaldır">✕</button></div>';
    }
    function sel(ad, liste, deger, ph) { return '<select data-a="' + ad + '">' + liste.map(function (x) { return '<option value="' + esc(x) + '"' + (deger === x ? ' selected' : '') + '>' + esc(x || ph) + '</option>'; }).join('') + '</select>'; }
    var a = arz(d), o = d.olay;
    main.innerHTML = '<div class="view ol tk-v"><div class="bn-top"><button class="btn sm" data-nav="ana">← Ana Sayfa</button><span class="hint" id="ol-meta">' + (kayitli ? 'Taslak kaydedildi' : 'Yazdıkça kaydedilir') + '</span></div>' +
      '<h1>' + (d.taslak ? 'Yeni Olay' : 'Olay Bilgileri') + '</h1><p class="lead">Bildiğiniz kadarını yazın; bilinmeyen boş kalabilir. Savcıya arz metni aşağıda kendiliğinden hazırlanır. Bu bilgiler tahkikat dosyasına ve evraka bir kez yazılır.</p>' +
      '<div class="ol-iki"><div>' +
      '<section class="card"><div class="body"><h3 class="ol-h">Olay</h3><div class="grid">' +
        '<div class="f"><label>Olay türü / suç tasnifi</label><select data-suc>' + '<option value="">Belli değil</option>' + SUC.map(function (s) { return '<option value="' + s.id + '"' + (o.sucId === s.id ? ' selected' : '') + '>' + esc(s.ad) + '</option>'; }).join('') + '<option value="-"' + (o.sucId === '-' ? ' selected' : '') + '>Diğer (elle yaz)</option></select>' +
          '<input class="inp" data-o="suc" value="' + esc(o.suc) + '" placeholder="Suç adı"' + (o.sucId === '-' ? '' : ' hidden') + ' style="margin-top:6px"></div>' +
        '<div class="f"><label>Olay yeri</label><input data-o="yer" value="' + esc(o.yer) + '" placeholder="Ör. Yeşilköy Mahallesi Atatürk Caddesi"></div>' +
        '<div class="f"><label>İhbar zamanı</label><input type="datetime-local" data-o="ihbar" value="' + esc(o.ihbar || '') + '"></div>' +
        '<div class="f"><label>İhbar şekli</label>' + sel('ihbarSekli', IHBAR, o.ihbarSekli || '', 'Seçin') + '</div>' +
        '<div class="f"><label>Olay zamanı</label><input type="datetime-local" data-o="zaman" value="' + esc(o.zaman || '') + '"></div>' +
        '<div class="f"><label>Olay yerine intikal</label><div class="row" style="gap:6px"><input type="datetime-local" data-o="intikal" value="' + esc(o.intikal || '') + '" style="flex:1"><button type="button" class="btn sm" data-simdi="intikal">Şimdi</button></div></div>' +
        '<div class="f full"><label>Olayın kısa özeti</label><textarea rows="3" data-o="anlatim" placeholder="Ör. Müşteki ile şüpheli arasında park yeri nedeniyle tartışma çıktığı, şüphelinin müştekiyi tehdit ettiği">' + esc(o.anlatim) + '</textarea></div>' +
      '</div></div></section>' +
      '<section class="card"><div class="body"><h3 class="ol-h">Şahıslar</h3><div id="ol-kisiler">' + d.kisiler.map(kisiSatir).join('') + '</div>' +
        '<div class="ol-ekle">' + Object.keys(R).map(function (r) { return '<button type="button" class="btn sm" data-kekle="' + r + '">+ ' + R[r].ad + '</button>'; }).join('') + '</div>' +
        '<p class="hint" style="margin:8px 0 0">Kimlik ayrıntıları (T.C., anne-baba adı) sonra kişi kartında veya KPS metninden doldurulur.</p></div></section>' +
      '<section class="card"><div class="body"><h3 class="ol-h">Savcıya arz edilecekler</h3><div class="grid">' +
        '<div class="f"><label>Yaralanma</label>' + sel('yarali', UCLU.yarali, a.yarali, 'Bilinmiyor') + '</div>' +
        '<div class="f"><label>Şikâyet</label>' + sel('sikayet', UCLU.sikayet, a.sikayet, 'Bilinmiyor') + '</div>' +
        '<div class="f"><label>Şüpheli</label>' + sel('yakalandi', UCLU.yakalandi, a.yakalandi, 'Bilinmiyor') + '</div>' +
        '<div class="f full"><label>Mevcut deliller</label><textarea rows="2" data-a="delil" placeholder="Ör. Müştekinin telefonundaki mesaj ekran görüntüleri">' + esc(a.delil) + '</textarea></div>' +
        '<div class="f full"><label>Kamera ve tanık bilgisi</label><textarea rows="2" data-a="kamera" placeholder="Ör. Olay yerini gören bir işyeri kamerası var, kaydı henüz alınmadı">' + esc(a.kamera) + '</textarea></div>' +
        '<div class="f full"><label>Netleşmeyen diğer hususlar (her satır bir husus)</label><textarea rows="2" data-a="belirsiz">' + esc(a.belirsiz) + '</textarea></div>' +
      '</div></div></section>' +
      '<section class="card"><div class="body"><h3 class="ol-h">Görevli personel</h3><div class="grid">' +
        (P.length ? '<div class="f"><label>1. personel (1. imza)</label>' + persSel('p1') + '</div><div class="f"><label>2. personel</label>' + persSel('p2') + '</div>'
          : '<p class="hint full" style="margin:0">Personel Sabit Bilgiler → Timim bölümünden gelir. <button type="button" class="linkbtn" data-nav="sabit">Sabit Bilgiler ›</button></p>') +
      '</div></div></section>' +
      '</div><section class="card ol-arz"><div class="body"><h3 class="ol-h">Savcıya arz metni</h3><p class="hint" style="margin-top:0">Görüşmede okuyabileceğiniz taslak. Girilmeyen bilgi yazılmaz.</p>' +
        '<pre class="ol-pre" id="ol-arz"></pre><div class="row" style="gap:8px"><button type="button" class="btn sm" data-kopya>Metni kopyala</button></div></div></section></div>' +
      '<div class="tk-alt yan"><button type="button" class="btn tk-btn tk-ikincil" data-taslak>Taslak olarak bırak</button>' +
        '<button type="button" class="btn primary tk-btn" data-gorustum>' + (d.taslak ? 'Savcıyla görüştüm › Talimatlar' : 'Tahkikat dosyasına dön') + '</button></div>' +
      (kayitli && d.taslak ? '<p class="ol-silp"><button type="button" class="linkbtn ds-sil" data-olsil>Bu olay taslağını sil</button></p>' : '') +
      '</div>';
    var v = $('.view', main);
    function arzTazele() { $('#ol-arz', v).textContent = O.arzMetni(d).metin; }
    function degisti() { kaydet(d); kayitli = true; $('#ol-meta', v).textContent = 'Taslak kaydedildi · ' + U.t(U.now()); arzTazele(); }
    function kisilerCiz() { $('#ol-kisiler', v).innerHTML = d.kisiler.map(kisiSatir).join(''); }
    arzTazele();
    v.addEventListener('input', function (e) {
      var t = e.target;
      if (t.dataset.o) { o[t.dataset.o] = t.value; degisti(); }
      else if (t.dataset.a && t.tagName !== 'SELECT') { a[t.dataset.a] = t.value; degisti(); }
      else if (t.dataset.kad != null) { d.kisiler[+t.dataset.kad].ad = t.value; degisti(); }
    });
    v.addEventListener('focusout', function (e) {
      var t = e.target; if (t.dataset && t.dataset.kad != null && U.trim(t.value)) { var f = U.formatName(t.value); if (f !== t.value) { t.value = f; d.kisiler[+t.dataset.kad].ad = f; degisti(); } }
    });
    v.addEventListener('change', function (e) {
      var t = e.target;
      if (t.dataset.suc != null) {
        o.sucId = t.value; var s = T.Dosya.sucBul(t.value), el = $('[data-o="suc"]', v);
        el.hidden = t.value !== '-'; if (s) o.suc = s.ad; else if (t.value === '') o.suc = ''; else el.focus();
        el.value = o.suc; degisti();
      } else if (t.dataset.a && t.tagName === 'SELECT') { a[t.dataset.a] = t.value; degisti(); }
      else if (t.dataset.p) { d.pers[t.dataset.p] = t.value; degisti(); }
      else if (t.dataset.krol != null) {
        var i = +t.dataset.krol, eski = d.kisiler[i], yeni = S.yeniKisi(t.value);
        yeni.id = eski.id; yeni.ad = eski.ad; yeni.ifade = false; if (yeni.rol === 'supheli') { yeni.haklar = false; yeni.sevk = false; }
        d.kisiler[i] = yeni; degisti();
      }
    });
    v.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      if (b.dataset.nav) { O.flush(); App().go(b.dataset.nav); return; }
      if (b.dataset.kekle) {
        var k = S.yeniKisi(b.dataset.kekle); k.ifade = false; if (k.rol === 'supheli') { k.haklar = false; k.sevk = false; }
        d.kisiler.push(k); kisilerCiz(); degisti(); var inp = $('[data-kad="' + (d.kisiler.length - 1) + '"]', v); if (inp) inp.focus(); return;
      }
      if (b.dataset.ksil != null) { d.kisiler.splice(+b.dataset.ksil, 1); kisilerCiz(); degisti(); return; }
      if (b.dataset.simdi) { o[b.dataset.simdi] = U.now(); $('[data-o="' + b.dataset.simdi + '"]', v).value = o[b.dataset.simdi]; degisti(); return; }
      if (b.hasAttribute('data-kopya')) { App().copyText(O.arzMetni(d).metin); return; }
      if (b.hasAttribute('data-taslak')) { O.flush(); if (kayitli) S.yaz('dosyalar', d); App().toast(kayitli ? 'Olay taslak olarak kaydedildi. Ana Sayfa’da “savcıya arz bekliyor” görünür.' : 'Boş taslak kaydedilmedi.', kayitli ? 'ok' : ''); App().go('ana'); return; }
      if (b.hasAttribute('data-olsil')) {
        App().confirm('Olay taslağını sil', '<p>Bu olay taslağı silinecek. Geri alınamaz.</p>', 'Sil', true).then(function (ok) { if (ok) { bekleyen = null; S.sil('dosyalar', d.id).then(function () { App().go('ana'); }); } });
        return;
      }
      if (b.hasAttribute('data-gorustum')) {
        S.yaz('dosyalar', d); bekleyen = null;
        if (!d.taslak) { App().go('dosya', d.id); return; }
        App().tahkikatOlay(d.id);
      }
    });
  };

  /* Savcı talimatları seçilince taslak dosyaya eklenir: kişiye ait talimat, aynı sıfattaki kayıtlı kişilere eşlenir */
  O.talimatSatirlari = function (d, sucTalimat) {
    var DS = T.Dosya, L = [];
    sucTalimat.forEach(function (x) {
      var h = DS.havuzBul(x.h); if (!h) return;
      var metin = x.metin || h.metin, kisi = h.rol ? d.kisiler.filter(function (k) { return h.rol.indexOf(k.rol) >= 0 && U.trim(k.ad); }) : [];
      if (kisi.length) kisi.forEach(function (k) { L.push({ h: h, on: false, sik: !!x.on, ad: U.formatName(k.ad), metin: metin, sablon: metin }); });
      else L.push({ h: h, on: false, sik: !!x.on, ad: '', metin: metin, sablon: metin });
    });
    /* Sık verilenler üstte; hiçbiri kendiliğinden işaretlenmez, gerçekten alınanı kullanıcı işaretler */
    return L.filter(function (x) { return x.sik; }).concat(L.filter(function (x) { return !x.sik; }));
  };
})(window);
