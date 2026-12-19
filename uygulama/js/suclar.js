/* Suç Tasnifleri ve Savcı Talimatları: tahkikatta seçilen suç tasniflerinin ve her birinde savcının verebileceği
   talimatların şablonları. Şablonlar Sabit Bilgilerle birlikte yalnız bu cihazda kalıcı saklanır.
   Tahkikat dosyasına talimat metni kopyalanır; dosyada yapılan değişiklik şablonu, şablonda yapılan değişiklik açılmış dosyaları değiştirmez. */
(function (W) {
  var T = W.T, U = T.U, S = T.Store, SY = T.Suclar = {};
  function App() { return T.App; }
  function D() { return T.Dosya; }
  function esc(s) { return U.esc(s); }
  function $(s, el) { return (el || document).querySelector(s); }
  var acik = {}, duzen = null, ekle = null;

  function kaydet() { App().saveSettings(); }
  function rolYazi(h) { return h && h.rol ? h.rol.map(function (r) { return D().ROL[r].ad; }).join(' / ') + ' · kişiye ait' : 'Olaya ait'; }
  function metin(e) { var h = D().havuzBul(e.h); return e.metin || (h && h.metin) || ''; }
  function ozet(s) {
    var n = s.talimatlar.length, on = s.talimatlar.filter(function (e) { return e.on; }).length;
    return [s.kanun, n ? n + ' talimat' + (on ? ' · ' + on + ' sık verilen' : '') : 'Henüz talimat yok'].filter(Boolean).join(' · ');
  }

  function talimatSatiri(s, e, i) {
    var h = D().havuzBul(e.h); if (!h) return '';
    if (duzen && duzen.s === s.id && duzen.i === i) {
      return '<div class="sy-t sy-duz"><div class="f"><label>Talimatın metni</label><textarea class="inp" id="sy-dm" rows="3">' + esc(D().metinGoster(metin(e))) + '</textarea>' +
        '<div class="hint"><b>[AD]</b> yazan yere tahkikatta kişinin adı gelir. Açılmış tahkikat dosyaları değişmez.</div></div>' +
        '<div class="sy-btns">' + (e.metin ? '<button type="button" class="linkbtn" data-sy="tilk" data-s="' + s.id + '" data-i="' + i + '">Hazır metne döndür</button><span class="spacer"></span>' : '<span class="spacer"></span>') +
        '<button type="button" class="btn" data-sy="tvaz">Vazgeç</button><button type="button" class="btn primary" data-sy="tkay" data-s="' + s.id + '" data-i="' + i + '">Kaydet</button></div></div>';
    }
    return '<div class="sy-t' + (e.on ? ' on' : '') + '"><label class="sy-on" title="Sık verilen: tahkikatta üstte gelir"><input type="checkbox" data-syon="' + i + '" data-s="' + s.id + '"' + (e.on ? ' checked' : '') + '><span class="tk-kutu" aria-hidden="true"></span></label>' +
      '<div class="sy-m"><b>' + esc(!e.metin && h.ad && h.ad.indexOf('{') < 0 ? h.ad : D().metinGoster(metin(e))) + '</b><small>' + esc(rolYazi(h)) + (e.on ? ' · sık verilen' : '') + '</small></div>' +
      '<div class="sy-acts">' + (i ? '<button type="button" class="sy-ik" data-sy="tyuk" data-s="' + s.id + '" data-i="' + i + '" title="Bir üste al" aria-label="Bir üste al">↑</button>' : '') +
      '<button type="button" class="sy-ik" data-sy="tduz" data-s="' + s.id + '" data-i="' + i + '" title="Düzenle" aria-label="Düzenle">✎</button>' +
      '<button type="button" class="sy-ik sil" data-sy="tsil" data-s="' + s.id + '" data-i="' + i + '" title="Sil" aria-label="Sil">✕</button></div></div>';
  }

  function ekleFormu(s) {
    if (ekle !== s.id) return '<button type="button" class="sb-ekle" data-sy="ekac" data-s="' + s.id + '">+ Talimat ekle</button>';
    var var_ = s.talimatlar.map(function (e) { return e.h; }), gr = [];
    var H = D().havuzTum().filter(function (h) { return !h.gizli && var_.indexOf(h.id) < 0; });
    H.forEach(function (h) { var g = h.ozel ? 'Benim talimatlarım' : h.grup; if (gr.indexOf(g) < 0) gr.push(g); });
    return '<div class="sy-ekle tk-kart"><h4 class="sb-ara" style="margin-top:0">Talimat ekle</h4><div class="grid">' +
      '<div class="f full"><label>Hazır talimatlardan seçin</label><select id="sy-hz"><option value="">— Listede yok, kendim yazacağım —</option>' +
      gr.map(function (g) { return '<optgroup label="' + esc(g) + '">' + H.filter(function (h) { return (h.ozel ? 'Benim talimatlarım' : h.grup) === g; }).map(function (h) { return '<option value="' + h.id + '">' + esc(h.ad) + '</option>'; }).join('') + '</optgroup>'; }).join('') + '</select></div>' +
      '<div class="f full" id="sy-yeni-f"><label>Savcının talimatı</label><textarea class="inp" id="sy-ym" rows="2" placeholder="Ör. [AD] isimli şahsın alkol muayenesi yaptırılsın"></textarea><div class="hint">Kişiye aitse <b>[AD]</b> yazın; tahkikatta oraya kişinin adı gelir.</div></div>' +
      '<div class="f" id="sy-rol-f"><label>Kime ait?</label><select id="sy-rol"><option value="">Olaya ait (kişi yok)</option>' + Object.keys(D().ROL).map(function (r) { return '<option value="' + r + '">' + esc(D().ROL[r].ad) + '</option>'; }).join('') + '</select></div>' +
      '<label class="chk full"><input type="checkbox" id="sy-on" checked> Sık verilen talimat (tahkikatta listenin üstünde gelir)</label></div>' +
      '<div class="sy-btns"><span class="spacer"></span><button type="button" class="btn" data-sy="ekvaz">Vazgeç</button><button type="button" class="btn primary" data-sy="ekle" data-s="' + s.id + '">Ekle</button></div></div>';
  }

  function sucKart(s, i) {
    return '<details class="card sb-bol sy-suc" data-sid="' + s.id + '"' + (acik[s.id] ? ' open' : '') + '><summary><span class="sb-no">' + (i + 1) + '</span>' +
      '<span class="sb-bb"><b data-syad="' + s.id + '">' + esc(s.ad || '(adsız)') + '</b><small data-syoz="' + s.id + '">' + esc(ozet(s)) + '</small></span><span class="sb-ok" aria-hidden="true">›</span></summary>' +
      '<div class="body"><div class="grid">' +
      '<div class="f"><label>Suç tasnifinin adı</label><input data-sf="ad" data-s="' + s.id + '" value="' + esc(s.ad) + '" placeholder="Ör. Kasten yaralama"></div>' +
      '<div class="f"><label>Kanun maddesi</label><input data-sf="kanun" data-s="' + s.id + '" value="' + esc(s.kanun) + '" placeholder="Ör. TCK 86"></div>' +
      '<div class="f full"><label>Açıklama (isteğe bağlı)</label><textarea data-sf="aciklama" data-s="' + s.id + '" rows="2" placeholder="Tahkikatta talimat listesinin üstünde hatırlatma olarak görünür">' + esc(s.aciklama) + '</textarea></div></div>' +
      '<h4 class="sb-ara">Savcı talimatları</h4><p class="hint" style="margin-top:0">Kutusu işaretli olanlar tahkikatta “sık” etiketiyle en üstte gelir; hiçbiri kendiliğinden seçilmez. Sırayı ↑ ile değiştirin.</p>' +
      '<div class="sy-liste">' + (s.talimatlar.length ? s.talimatlar.map(function (e, j) { return talimatSatiri(s, e, j); }).join('') : '<p class="hint">Bu suç tasnifinde henüz talimat yok.</p>') + '</div>' +
      ekleFormu(s) +
      '<div class="if-sil"><button type="button" class="linkbtn" data-sy="ssil" data-s="' + s.id + '">Bu suç tasnifini sil</button></div></div></details>';
  }

  SY.sayfa = function () {
    var main = $('#main'), L = D().suclar(), eksikHazir = D().hazirSuclar().filter(function (h) { return !L.some(function (x) { return x.id === h.id; }); });
    var y = window.scrollY;
    main.innerHTML = '<div class="view sabit suclar"><h1>Suç Tasnifleri ve Savcı Talimatları</h1>' +
      '<p class="lead">Tahkikatta seçilecek suç tasniflerini ve her birinde savcının verebileceği talimatları burada hazırlayın. Tahkikatta yaptığınız değişiklikler bu şablonları değiştirmez. Bilgiler yalnız bu cihazda saklanır.</p>' +
      '<div class="if-ust"><button type="button" class="btn primary tk-btn" data-sy="yeni">+ Yeni suç tasnifi</button></div>' +
      (L.length ? L.map(sucKart).join('') : '<div class="empty bn-empty">Henüz suç tasnifi yok. “+ Yeni suç tasnifi” ile ekleyin.</div>') +
      (eksikHazir.length ? '<div class="if-sil"><button type="button" class="linkbtn" data-sy="hazir">Hazır suç tasniflerini geri ekle (' + esc(eksikHazir.map(function (x) { return x.ad; }).join(', ')) + ')</button></div>' : '') +
      '</div>';
    window.scrollTo(0, y);
    var v = $('.suclar', main);
    v.addEventListener('toggle', function (e) { var d = e.target; if (d.dataset && d.dataset.sid) acik[d.dataset.sid] = d.open; }, true);
    v.addEventListener('input', function (e) {
      var t = e.target, s = t.dataset.sf && D().sucBul(t.dataset.s); if (!s) return;
      s[t.dataset.sf] = t.value; kaydet();
      var a = $('[data-syad="' + s.id + '"]', v), o = $('[data-syoz="' + s.id + '"]', v);
      if (a) a.textContent = s.ad || '(adsız)'; if (o) o.textContent = ozet(s);
    });
    v.addEventListener('change', function (e) {
      var t = e.target;
      if (t.dataset.syon != null) { var s = D().sucBul(t.dataset.s); s.talimatlar[+t.dataset.syon].on = t.checked; kaydet(); SY.sayfa(); }
      if (t.id === 'sy-hz') { $('#sy-yeni-f', v).hidden = !!t.value; $('#sy-rol-f', v).hidden = !!t.value; }
    });
    v.addEventListener('click', function (e) {
      var b = e.target.closest('[data-sy]'); if (!b) return;
      var a = b.dataset.sy, s = b.dataset.s ? D().sucBul(b.dataset.s) : null, i = +b.dataset.i, A = App();
      if (a === 'yeni') {
        A.modal('<h2>Yeni suç tasnifi</h2><div class="mbody"><div class="grid"><div class="f full"><label>Suç tasnifinin adı</label><input class="inp" id="ys-ad" placeholder="Ör. Kasten yaralama" autocomplete="off"></div>' +
          '<div class="f full"><label>Kanun maddesi (isteğe bağlı)</label><input class="inp" id="ys-kn" placeholder="Ör. TCK 86" autocomplete="off"></div></div></div>' +
          '<div class="mfoot"><button class="btn" data-x="0">Vazgeç</button><button class="btn primary" data-x="1">Ekle</button></div>', function (el) {
          var gonder = function () {
            var ad = U.trim($('#ys-ad', el).value); if (!ad) { A.toast('Suç tasnifinin adını yazın.', 'err'); $('#ys-ad', el).focus(); return; }
            var y2 = { id: 's' + U.uid(), ad: ad, kanun: U.trim($('#ys-kn', el).value), aciklama: '', talimatlar: [] };
            D().suclar().push(y2); kaydet(); acik[y2.id] = true; ekle = y2.id; A.closeModal(); SY.sayfa();
            var k = $('[data-sid="' + y2.id + '"]'); if (k) k.scrollIntoView({ block: 'start', behavior: 'smooth' });
            A.toast('Suç tasnifi eklendi. Şimdi savcının talimatlarını ekleyin.', 'ok');
          };
          el.addEventListener('click', function (ev) { var x = ev.target.closest('[data-x]'); if (!x) return; if (x.dataset.x === '1') gonder(); else A.closeModal(); });
          el.addEventListener('keydown', function (ev) { if (ev.key === 'Enter') { ev.preventDefault(); gonder(); } });
          setTimeout(function () { $('#ys-ad', el).focus(); }, 50);
        });
      }
      else if (a === 'hazir') { var L2 = D().suclar(); D().hazirSuclar().forEach(function (h) { if (!L2.some(function (x) { return x.id === h.id; })) L2.push(h); }); kaydet(); SY.sayfa(); A.toast('Hazır suç tasnifleri geri eklendi.', 'ok'); }
      else if (a === 'ssil') {
        A.confirm('Suç tasnifini sil', '<p><b>' + esc(s.ad || 'Bu suç tasnifi') + '</b> ve şablondaki ' + s.talimatlar.length + ' talimatı silinecek. Daha önce açılmış tahkikat dosyaları etkilenmez.</p>', 'Sil', true).then(function (ok) {
          if (!ok) return; var L3 = D().suclar(); L3.splice(L3.indexOf(s), 1); kaydet(); SY.sayfa(); A.toast('Suç tasnifi silindi.');
        });
      }
      else if (a === 'tyuk') { var t = s.talimatlar.splice(i, 1)[0]; s.talimatlar.splice(i - 1, 0, t); kaydet(); SY.sayfa(); }
      else if (a === 'tsil') { s.talimatlar.splice(i, 1); duzen = null; kaydet(); SY.sayfa(); A.toast('Talimat bu suç tasnifinden çıkarıldı.'); }
      else if (a === 'tduz') { duzen = { s: s.id, i: i }; ekle = null; SY.sayfa(); var ta = $('#sy-dm'); if (ta) { ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length); } }
      else if (a === 'tvaz') { duzen = null; SY.sayfa(); }
      else if (a === 'tilk') { delete s.talimatlar[i].metin; duzen = null; kaydet(); SY.sayfa(); }
      else if (a === 'tkay') {
        var m = D().metinAl($('#sy-dm').value), h = D().havuzBul(s.talimatlar[i].h);
        if (!m) { A.toast('Talimatı yazın.', 'err'); return; }
        if (h && m === h.metin) delete s.talimatlar[i].metin; else s.talimatlar[i].metin = m;
        duzen = null; kaydet(); SY.sayfa(); A.toast('Talimat güncellendi.', 'ok');
      }
      else if (a === 'ekac') { ekle = s.id; duzen = null; SY.sayfa(); var hz = $('#sy-hz'); if (hz) hz.focus(); }
      else if (a === 'ekvaz') { ekle = null; SY.sayfa(); }
      else if (a === 'ekle') {
        var hid = $('#sy-hz').value, on = $('#sy-on').checked, h2;
        if (hid) h2 = D().havuzBul(hid);
        else {
          var ym = $('#sy-ym').value, rol = $('#sy-rol').value;
          if (!U.trim(ym)) { A.toast('Talimatı yazın ya da listeden seçin.', 'err'); $('#sy-ym').focus(); return; }
          h2 = D().ozelTalimat(D().metinAl(ym), rol, true);
        }
        if (!h2) return;
        if (s.talimatlar.some(function (x) { return x.h === h2.id; })) { A.toast('Bu talimat listede zaten var.', 'err'); return; }
        s.talimatlar.push({ h: h2.id, on: on }); kaydet(); SY.sayfa(); A.toast('Talimat eklendi.', 'ok');
        var hz2 = $('#sy-hz'); if (hz2) hz2.focus();
      }
    });
  };
})(window);
