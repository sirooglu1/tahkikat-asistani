/* Tahkikat dosyası: bir olay, birden fazla kişi (şüpheli, mağdur, müşteki, tanık) ve savcının talimatları.
   Talimata göre her kişinin evrakı seçilir; evrak mevcut kalıplardan (belgeler.js) her kişi için ayrı üretilir,
   ifadeler ifade modülünde dosyaya bağlı alınır, üst yazının ek listesi kendiliğinden kurulur. */
(function (root) {
  'use strict';
  var T = root.T = root.T || {};
  var U = T.U, S = T.Store, D = T.Docs;
  var DS = T.Dosya = {};
  function App() { return T.App; }
  function esc(s) { return U.esc(s); }
  function $(s, el) { return (el || document).querySelector(s); }
  function st() { return S.data.settings; }
  var SAAT = 3600000, BOS = '……………';

  var ROL = {
    supheli: { ad: 'Şüpheli', ifade: 'supheli', beyan: 'şüpheli', renk: 'suc' },
    magdur: { ad: 'Mağdur', ifade: 'magdur', beyan: 'mağdur', renk: 'auto' },
    musteki: { ad: 'Müşteki', ifade: 'musteki', beyan: 'müşteki', renk: 'auto' },
    tanik: { ad: 'Tanık', ifade: 'bilgi', beyan: 'tanık', renk: 'edit' }
  };
  DS.ROL = ROL;
  var OLAY_IS = [
    ['gorgu', 'Olay yeri görgü tespit tutanağı tutulsun'],
    ['kamera', 'Kamera ve tanık araştırma tutanağı tutulsun'],
    ['arastirma', 'Olaya ilişkin araştırma tutanağı tutulsun'],
    ['kroki', 'Olay yeri krokisi çizilsin'],
    ['zarar', 'Zarar tespit tutanağı tutulsun'],
    ['elkoyma', 'Olay yerinde ele geçirilen delillere el konularak muhafaza altına alınsın']
  ];

  /* ---------- Yardımcılar ---------- */
  /* Şüphelinin ifade türü (akış şeması): Şüpheli, Şüpheli/Müşteki, Müşteki/Şüpheli */
  var SUP_TUR = ['supheli', 'supmus', 'mussup'];
  function ifTur(k) { return k.rol === 'supheli' && SUP_TUR.indexOf(k.ifadeTur) >= 0 ? k.ifadeTur : ROL[k.rol].ifade; }
  function sifat(k) { var t = ifTur(k); return k.rol === 'supheli' && t !== 'supheli' ? T.Ifade.TUR[t].ad : ROL[k.rol].ad; }
  /* Mağdur gibi adli doktor raporu aldırılabilenler (karşılıklı şikâyette şüpheli de müştekidir) */
  function mustekiMi(k) { return k.rol === 'magdur' || k.rol === 'musteki' || (k.rol === 'supheli' && ifTur(k) !== 'supheli'); }
  DS.ifTur = ifTur; DS.sifat = sifat;
  /* Yaş: doğum tarihinden, olay tarihine göre (yoksa bugün) */
  DS.yas = function (d, k) {
    var m = /^(\d{2})\.(\d{2})\.(\d{4})$/.exec(U.normDate(k.dogumTarihi || '')); if (!m) return null;
    var r = U.parse(d.olay.zaman) || new Date(), y = r.getFullYear() - (+m[3]);
    if (r.getMonth() + 1 < +m[2] || (r.getMonth() + 1 === +m[2] && r.getDate() < +m[1])) y--;
    return y >= 0 && y < 130 ? y : null;
  };
  /* 18 yaşından küçük mü: doğum tarihi yoksa kartta verilen cevap (k.resit), o da yoksa bilinmiyor (null) */
  function cocuk(d, k) { var y = DS.yas(d, k); return y != null ? y < 18 : k.resit === false ? true : k.resit === true ? false : null; }
  /* Çocuk şüpheliye müdafi (CMK 150/2), çocuk mağdur/müşteki'ye vekil (CMK 234/2) istemi aranmaksızın görevlendirilir;
     akış şemasına göre 18 yaşından küçük bilgi sahibinin (tanık) ifadesi de avukatlı matbu ile alınır */
  function avZorunlu(d, k) { return cocuk(d, k) === true; }
  DS.cocuk = cocuk;
  function ad(k) { return U.formatName(k.ad) || (U.trim(k.gecici || '') ? '“' + U.trim(k.gecici) + '” (adı bilinmiyor)' : '(adı yazılmadı)'); }
  function adli(d) { return d.kisiler.filter(function (k) { return U.trim(k.ad); }); }
  function rolde(d, r) { return adli(d).filter(function (k) { return k.rol === r; }); }
  function liste(a) { return a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' ve ' + a[a.length - 1]; }
  function savcilik(d) { return (U.trim(d.savci.yer) ? U.safe(U.trim(d.savci.yer)) : BOS) + ' Cumhuriyet Başsavcılığı'; }
  function sevkEdilen(d) { return rolde(d, 'supheli').filter(function (k) { return k.gozalti && (k.gz.sekil || 'B') === 'B'; }); }
  DS.ifadeBul = function (d, k) { return S.data.ifadeler.filter(function (f) { return f.dosyaId === d.id && f.kisiId === k.id; })[0] || null; };
  DS.baslik = function (d) {
    var sb = D.sucBirlestir(d.olay.suc);
    return [sb.ad || 'Olay', U.trim(d.olay.yer), d.olay.zaman ? U.d(d.olay.zaman) : ''].filter(Boolean).join(' · ');
  };

  /* Olay özeti: tutanakların ve üst yazının açılış paragrafı */
  DS.ozet = function (d) {
    var o = d.olay, z = o.zaman;
    var s = (z ? U.d(z) : BOS) + ' günü saat:' + (z ? U.t(z, '.') : BOS) + ' sıralarında Komutanlığımız sorumluluk sahasında bulunan ' +
      (o.yer ? U.locative(U.safe(o.yer)) : BOS) + ' ' + (D.FAALIYET_S[o.faaliyet] || D.FAALIYET_S.ihbar) + ';';
    var an = U.trim(U.safe(o.anlatim || '')).replace(/[.\s]+$/, '');
    if (an) s += ' ' + an + (/[dt][ıiuü]ğ[ıiuü]$/.test(U.low(an)) ? ' tespit edilmiştir.' : '.');
    var sup = rolde(d, 'supheli'), sb = D.sucBirlestir(o.suc);
    if (sup.length) {
      s += (an ? ' Olayla' : ' olayla') + ' ilgili ' + (sb.ad ? U.safe(sb.ad) + ' ' + sb.ek + ' ' : '') + (sup.length > 1 ? 'şüpheliler ' : 'şüpheli ') +
        liste(sup.map(ad)) + (sup.length > 1 ? ' isimli şahısların kimlikleri' : ' isimli şahsın kimliği') + ' tespit edilmiştir.';
      sup.filter(function (k) { return k.yakalama || k.gozalti; }).forEach(function (k) {
        var y = k.yakZaman;
        s += ' Şüpheli ' + ad(k) + ' ' + (y ? (U.d(y) === U.d(z) ? '' : U.d(y) + ' günü ') + 'saat ' + U.t(y, '.') + ' sıralarında ' : '') +
          'suçüstü ' + (k.mukavemet ? '' : 'mukavemet göstermeden ') + 'yakalanmıştır.';
      });
    } else if (!an) s += ' olay meydana gelmiştir.';
    return s;
  };

  /* Savcının talimatları: dosyadaki seçimlerden (elle değiştirilebilir) */
  DS.talimatOto = function (d) {
    var t = [], dr = [], dl = [];
    adli(d).forEach(function (k) {
      var R = ROL[k.rol];
      if (k.rol === 'supheli' && k.gozalti) t.push(ad(k) + ' isimli şüpheli gözaltına alınsın, adli muayenesi yaptırılsın,');
      if (k.ifade) t.push(ad(k) + ' isimli şahsın ' + (k.rol === 'supheli' ? U.low(sifat(k)) : R.beyan) + ' beyanı alınsın,');
      if (mustekiMi(k) && k.doktor && !(k.rol === 'supheli' && k.gozalti)) dr.push(sifat(k) + ' ' + ad(k) + ' isimli şahsa adli doktor raporu aldırılsın,');
      if (U.trim(k.deliller)) dl.push(sifat(k) + ' ' + ad(k) + ' isimli şahsın sunduğu deliller dosyaya eklensin,');
    });
    t = t.concat(dr, dl);
    OLAY_IS.forEach(function (o) { if (d.olayIs[o[0]]) t.push(o[1] + ','); });
    var sv = sevkEdilen(d);
    t.push(sv.length ? (sv.length > 1 ? 'Şüpheliler ' : 'Şüpheli ') + liste(sv.map(ad)) + ' hazırlanan tahkikat evrakları ile birlikte ' + savcilik(d) + 'na mevcutlu olarak sevk edilsin.'
      : 'Tahkikat evrakı ikmalen gönderilsin.');
    return t.join('\n');
  };
  /* ---------- Talimat havuzu ----------
     rol: talimatın ait olduğu kişi türleri (seçilince kişi sorulur); etki: kişinin kartında işaretlenecek evrak; olay: olay tutanağı */
  var HAVUZ = [
    { id: 'mbeyan', grup: 'Beyanlar', rol: ['magdur'], ad: 'Mağdur beyanı alınsın', metin: '{AD} isimli şahsın mağdur beyanı alınsın', etki: { ifade: true } },
    { id: 'msbeyan', grup: 'Beyanlar', rol: ['musteki'], ad: 'Müşteki beyanı alınsın', metin: '{AD} isimli şahsın müşteki beyanı alınsın', etki: { ifade: true } },
    { id: 'sbeyan', grup: 'Beyanlar', rol: ['supheli'], ad: 'Şüpheli beyanı alınsın', metin: '{AD} isimli şahsın şüpheli beyanı alınsın', etki: { ifade: true, haklar: true, sevk: true } },
    { id: 'tbeyan', grup: 'Beyanlar', rol: ['tanik'], ad: 'Tanık beyanı alınsın', metin: '{AD} isimli şahsın tanık beyanı alınsın', etki: { ifade: true } },
    { id: 'gozalti', grup: 'Şüpheli', rol: ['supheli'], ad: 'Gözaltına alınsın, adli muayenesi yaptırılsın', metin: '{AD} isimli şüpheli gözaltına alınsın, adli muayenesi yaptırılsın', etki: { gozalti: true, yakalama: true, haklar: true, sevk: true } },
    { id: 'serbest', grup: 'Şüpheli', rol: ['supheli'], ad: 'İfadesi alınarak serbest bırakılsın', metin: 'Şüpheli {AD} ifadesi alınarak serbest bırakılsın', etki: { ifade: true, haklar: true, sevk: true } },
    { id: 'sevk', grup: 'Şüpheli', rol: ['supheli'], ad: 'Mevcutlu sevk edilsin', metin: 'Şüpheli {AD} hazırlanan tahkikat evrakları ile birlikte {SAVCILIK}na mevcutlu olarak sevk edilsin', etki: { gozalti: true, yakalama: true, haklar: true, sevk: true, sekil: 'B' } },
    { id: 'doktor', grup: 'Mağdur / müşteki', rol: ['magdur', 'musteki'], ad: 'Adli doktor raporu aldırılsın', metin: '{SIFAT} {AD} isimli şahsa adli doktor raporu aldırılsın', etki: { doktor: true } },
    { id: 'delil', grup: 'Mağdur / müşteki', rol: ['magdur', 'musteki', 'tanik'], ad: 'Deliller, dokümanlar dosyaya eklensin', metin: '{SIFAT} {AD} isimli şahsın sunduğu deliller ve dokümanlar dosyaya eklensin', etki: {} },
    { id: 'gorgu', grup: 'Olay', ad: 'Olay yeri görgü tespit tutanağı tutulsun', metin: 'Olay yeri görgü tespit tutanağı tutulsun', olay: 'gorgu' },
    { id: 'kamera', grup: 'Olay', ad: 'Kamera ve tanık araştırma tutanağı tutulsun', metin: 'Kamera ve tanık araştırma tutanağı tutulsun', olay: 'kamera' },
    { id: 'arastirma', grup: 'Olay', ad: 'Olaya ilişkin araştırma tutanağı tutulsun', metin: 'Olaya ilişkin araştırma tutanağı tutulsun', olay: 'arastirma' },
    { id: 'kroki', grup: 'Olay', ad: 'Olay yeri krokisi çizilsin', metin: 'Olay yeri krokisi çizilsin', olay: 'kroki' },
    { id: 'zarar', grup: 'Olay', ad: 'Zarar tespit tutanağı tutulsun', metin: 'Zarar tespit tutanağı tutulsun', olay: 'zarar' },
    { id: 'elkoyma', grup: 'Olay', ad: 'Delillere el konulsun', metin: 'Olay yerinde ele geçirilen delillere el konularak muhafaza altına alınsın', olay: 'elkoyma' },
    /* is: yapılacaklara "yapıldı" kutusuyla girer; ek: yapıldı işaretlenince üst yazının ek listesine girer */
    { id: 'foto', grup: 'Dosyaya eklenecekler', ad: 'Olay yeri fotoğrafları çekilsin', metin: 'Olay yeri fotoğrafları çekilerek dosyaya eklensin', is: true, ek: 'Olay Yeri Fotoğrafları' },
    { id: 'kayit', grup: 'Dosyaya eklenecekler', ad: 'Belge ve kamera kayıtları eklensin', metin: 'Olayla ilgili belge ve kamera kayıtları varsa dosyaya eklensin', is: true },
    { id: 'kaza', grup: 'Dosyaya eklenecekler', ad: 'Kaza tespit raporu eklensin', metin: 'Kaza tespit raporu dosyaya eklensin', is: true, ek: 'Kaza Tespit Raporu' },
    /* Hakaret / tehdit (Suç Tipi Kontrol Listesi'ndeki yapılacak işlemlerden) */
    { id: 'ekran', grup: 'Hakaret / tehdit', ad: 'Yazışmaların ekran görüntüleri eklensin', metin: 'Suça konu yazışma ve mesajların ekran görüntüleri alınarak dosyaya eklensin', is: true, ek: 'Ekran Görüntüleri' },
    { id: 'telinc', grup: 'Hakaret / tehdit', ad: 'Müştekinin rızasıyla telefonu incelensin', metin: 'Müştekinin rızasıyla telefonu/bilgisayarı incelenerek suça konu yazışmalar tutanağa bağlansın', is: true },
    { id: 'seskayit', grup: 'Hakaret / tehdit', ad: 'Ses / video kayıtları incelensin', metin: 'Müştekinin sunduğu ses ve video kayıtları incelenerek tutanağa bağlansın', is: true },
    { id: 'aleniyet', grup: 'Hakaret / tehdit', ad: 'Olay yerinin herkese açık olup olmadığı yazılsın', metin: 'Olay yerinin herkese açık bir yer olup olmadığı ifade ve tutanaklarda açıkça belirtilsin' },
    { id: 'aramael', grup: 'Hakaret / tehdit', ad: 'Arama ve elkoyma kararı talep edilsin', metin: 'Suç delillerinin tespiti için arama ve elkoyma kararı talep edilsin, bulunan suç unsurlarına el konulsun', is: true },
    { id: 'kriminal', grup: 'Hakaret / tehdit', ad: 'Silah ve svaplar kriminale gönderilsin', metin: 'Olay yerinde sistematik inceleme yapılsın; şüphelinin el-yüz svapları, ele geçen silah ve deliller kriminal incelemeye gönderilsin', is: true },
    { id: 'muzekkere', grup: 'Hakaret / tehdit', ad: 'Yer sağlayıcıya ve BTK’ya müzekkere yazılsın', metin: 'Suç internet ortamında işlendiğinden yer sağlayıcıya ve BTK’ya müzekkere yazılsın', is: true },
    { id: 'tedbir', grup: 'Hakaret / tehdit', ad: '6284 s. Kanun tedbirleri uygulansın', metin: '6284 sayılı Kanun kapsamında koruyucu ve önleyici tedbirlere ilişkin işlemler yapılsın', is: true },
    { id: 'ikmalen', grup: 'Evrak', ad: 'Evrak ikmalen gönderilsin', metin: 'Tahkikat evrakı ikmalen gönderilsin' }
  ];
  DS.HAVUZ = HAVUZ;
  function ozelHavuz() { var s = st(); if (!Array.isArray(s.talimatHavuzu)) s.talimatHavuzu = []; return s.talimatHavuzu; }
  function havuzTum() { return HAVUZ.concat(ozelHavuz()); }
  function havuzBul(id) { return havuzTum().filter(function (h) { return h.id === id; })[0] || null; }
  function kisiBul(d, id) { return d.kisiler.filter(function (k) { return k.id === id; })[0] || null; }
  /* Talimatı dosyaya yazar: kişiye aitse kişinin evrakı (etki), olay işiyse olay tutanağı işaretlenir */
  function talimatKoy(d, h, k, metin) {
    /* Metin dosyaya kopyalanır: şablon sonradan değişse de açılmış dosya değişmez; dosyada düzenlenen metin de şablonu etkilemez */
    var t = { id: U.uid(), h: h.id, k: k ? k.id : null, metin: metin || h.metin };
    liste_t(d).push(t);
    if (k && h.etki) Object.keys(h.etki).forEach(function (x) { if (x === 'sekil') { if (k.gz) k.gz.sekil = h.etki[x]; } else k[x] = h.etki[x]; });
    if (k && (k.gozalti || k.yakalama) && !k.yakZaman) k.yakZaman = d.olay.zaman || '';
    if (h.olay) d.olayIs[h.olay] = true;
    return t;
  }
  /* Suç tasnifinden seçilen talimatlarla dosyayı hazırlar. secim: [{ h: havuz id, ad: kişinin adı (kişiye aitse) }] */
  /* Listede olmayan (kendi yazılan) talimat. Havuza girer; “kaydet” denmezse havuzda gizli kalır, yalnız eklendiği dosyada görünür. */
  DS.ozelTalimat = function (metin, rol, kaydet) {
    var m = U.trim(metin || '').replace(/\[\s*ad\s*\]/gi, '{AD}').replace(/[\s,.;]+$/, '');
    if (!m) return null;
    if (rol && m.indexOf('{AD}') < 0) m = '{AD} hakkında: ' + m;
    var L = ozelHavuz(), h = L.filter(function (x) { return x.metin === m && String(x.rol || '') === String(rol || ''); })[0];
    if (!h) { h = { id: 'o' + U.uid(), ozel: true, ad: m.replace('{AD}', '…'), metin: m }; if (rol) h.rol = [rol]; if (!kaydet) h.gizli = true; L.push(h); }
    else if (kaydet) delete h.gizli;
    App().saveSettings();
    return h;
  };
  DS.hazirla = function (d, secim) {
    secim.forEach(function (s) {
      var h = havuzBul(s.h); if (!h) return;
      var k = null;
      if (h.rol) {
        var adi = U.formatName(s.ad || '');
        /* Aynı sıfatta aynı adlı kişi (ya da ikisi de adsız) zaten eklendiyse o kullanılır */
        k = d.kisiler.filter(function (x) { return DS.rolUyar(x, h.rol) && x.ad === adi; })[0] || null;
        if (!k) {
          k = S.yeniKisi(h.rol[0]); k.ad = adi; k.ifade = false;
          if (k.rol === 'supheli') { k.haklar = false; k.sevk = false; }
          d.kisiler.push(k);
        }
      }
      talimatKoy(d, h, k, s.metin);
    });
    return d;
  };
  DS.havuzBul = function (id) { return havuzBul(id); };
  DS.havuzTum = function () { return havuzTum(); };
  /* Metindeki yer tutucular kullanıcıya [AD] biçiminde gösterilir */
  DS.metinGoster = function (m) { return String(m || '').split('{AD}').join('[AD]').split('{SIFAT}').join('[SIFAT]').split('{SAVCILIK}').join('[SAVCILIK]'); };
  DS.metinAl = function (s) { return U.trim(String(s || '')).replace(/\[\s*ad\s*\]/gi, '{AD}').replace(/\[\s*s[ıi]fat\s*\]/gi, '{SIFAT}').replace(/\[\s*savc[ıi]l[ıi]k\s*\]/gi, '{SAVCILIK}').replace(/\s+/g, ' ').replace(/[\s,.;]+$/, ''); };
  /* ---------- Suç tasnifi şablonları (Sabit bilgilerle birlikte cihazda kalıcı saklanır) ----------
     { id, ad, kanun, aciklama, kontrol: Suç Tipi Kontrol Listesi kimliği, talimatlar: [{ h: havuz id, on: sık verilen (üstte, işaretsiz gelir), metin: şablona özel metin }] } */
  function hazirSuclar() {
    var ek = st().sucTalimat || {};
    return T.Kontrol.SUCLAR.filter(function (x) { return x.talimatlar; }).map(function (x) {
      return { id: x.id, ad: x.ad, kanun: x.kanun || '', aciklama: x.ozet || '', kontrol: x.id,
        talimatlar: x.talimatlar.map(function (y) { return { h: y[0], on: !!y[1] }; }).concat((ek[x.id] || []).map(function (id) { return { h: id, on: false }; })) };
    });
  }
  DS.hazirSuclar = hazirSuclar;
  DS.suclar = function () { var s = st(); if (!Array.isArray(s.sucTasnif)) { s.sucTasnif = hazirSuclar(); App().saveSettings(); } return s.sucTasnif; };
  DS.sucBul = function (id) { return DS.suclar().filter(function (x) { return x.id === id; })[0] || null; };
  DS.talimatYaz = function (d, t) {
    var h = havuzBul(t.h), k = t.k ? kisiBul(d, t.k) : null;
    return String(t.metin || (h && h.metin) || '').split('{AD}').join(k ? ad(k) : BOS).split('{SIFAT}').join(k ? ROL[k.rol].ad : '').split('{SAVCILIK}').join(savcilik(d)).replace(/\s+/g, ' ').trim();
  };
  function liste_t(d) { return Array.isArray(d.talimatlar) ? d.talimatlar : (d.talimatlar = []); }
  function talimatHavuzdan(d, gId) {
    var L = liste_t(d).filter(function (t) { return !gId || (t.g || 'g1') === gId || (gId === ilkG(d) && !t.g); }).map(function (t) { return DS.talimatYaz(d, t).replace(/[,.]+$/, ''); }).filter(Boolean);
    return L.map(function (x, i) { return x + (i === L.length - 1 ? '.' : ','); }).join('\n');
  }
  function ilkG(d) { var g = (d.gorusmeler || [])[0]; return g ? g.id : 'g1'; }
  function talimat(d) { return d.talimat != null ? d.talimat : liste_t(d).length ? talimatHavuzdan(d) : DS.talimatOto(d); }
  DS.talimat = talimat;

  /* ---------- Mevcut evrak kalıplarına uyarlama ---------- */
  function bosKayit(d) {
    var c = S.newCase('mevcutlu');
    c.id = 'dosya-' + d.id; c.neden = 'sucustu'; c.tur = 'mevcutlu';
    c.emir.suc = d.olay.suc; c.emir.dosya = d.olay.sorusturma;
    c.olay.yer = d.olay.yer; c.olay.faaliyet = d.olay.faaliyet; c.olay.anlatim = d.olay.anlatim;
    c.olay.olayZamani = d.olay.zaman; c.olay.yakalama = d.olay.zaman; c.olay.ozet = DS.ozet(d); c.olay.yakalanmadi = true;
    c.savci = { ad: d.savci.ad, yer: d.savci.yer, gorusme: d.savci.gorusme, talimat: talimat(d) };
    c.pers = U.clone(d.pers); c.gozalti.yok = true; c.gozalti.sekil = 'A'; c.belgeler = null; c.nusha = {}; c.ust.ekler = '';
    return c;
  }
  function kimlikYaz(c, k) {
    c.kisi = { tc: k.tc, ad: k.ad, baba: k.baba, anne: k.anne, dogumYeri: k.dogumYeri, dogumTarihi: k.dogumTarihi, nufus: k.nufus, adres: k.adres, telefon: k.telefon };
  }
  function supheliKayit(d, k) {
    var c = bosKayit(d); kimlikYaz(c, k); c.id += '-' + k.id;
    var yak = k.yakalama || k.gozalti;
    c.olay.yakalanmadi = !yak; c.olay.yakalama = (yak && k.yakZaman) || d.olay.zaman;
    c.olay.sekil = k.mukavemet ? 'Mukavemetli' : 'Mukavemetsiz';
    if (k.gozalti) { Object.keys(k.gz).forEach(function (x) { c.gozalti[x] = U.clone(k.gz[x]); }); c.gozalti.yok = false; }
    else { c.gozalti.yok = true; c.gozalti.sekil = 'A'; c.gozalti.esya = ''; }
    return c;
  }
  function magdurKayit(d, k) {
    var c = bosKayit(d); c.id += '-' + k.id;
    c.magdur = { ad: k.ad, tc: k.tc, baba: k.baba, anne: k.anne, telefon: k.telefon, doktor: k.doktorMadde || ['1', '2', '4d'], doktorDiger: '' };
    return c;
  }
  function ifadeSayfa(f) { var n = (U.trim(f.beyan.metin).match(/\S+/g) || []).length; return n <= 330 ? 1 : 1 + Math.ceil((n - 330) / 620); }

  /* Dosyanın tüm evrakı: [{ doc, ek }] — sıra: savcı, olay yeri, her şüpheli, mağdur raporları, üst yazı */
  /* ---------- Matbu tutanaklar (talimat sayfasında doldurulur, önizlenir; doldurulan evraka girer) ---------- */
  var KAPANIS = 'İş bu tutanak tarafımızdan tanzim edilerek müştereken imza altına alınmıştır.';
  var MATBU = {
    kamera: { ad: 'Kamera ve Tanık Araştırma Tutanağı', giris: 'Cumhuriyet Savcısının talimatı doğrultusunda olay yeri ve çevresinde kamera ve tanık araştırması yapılmıştır.',
      alan: [['yerler', 'Araştırılan yerler ve kameralar', 'Ör. Olay yerine bakan Kaya Market ile Hükümet Caddesi üzerindeki güvenlik kameraları'], ['kamera', 'Kamera kayıtlarına ilişkin sonuç', 'Ör. Olay anına ait görüntüler 1 adet CD’ye alınmıştır / olay anını gösteren kayda rastlanmamıştır'], ['tanik', 'Tanık araştırmasının sonucu', 'Ör. Olayı gören kişiye rastlanmamıştır']] },
    arastirma: { ad: 'Araştırma Tutanağı', giris: 'Cumhuriyet Savcısının talimatı doğrultusunda araştırma yapılmıştır.',
      alan: [['konu', 'Araştırılan husus', 'Ör. Şüphelinin olay saatinde nerede bulunduğu'], ['sonuc', 'Araştırmanın sonucu', '']] },
    ekran: { ad: 'Ekran Görüntüsü Tespit Tutanağı', kisi: ['musteki', 'magdur', 'tanik'], giris: '{KISI} isimli şahsın ibraz ettiği cihazda suça konu yazışma ve mesajlar incelenmiş, ekran görüntüleri alınmıştır.',
      alan: [['cihaz', 'Cihaz ve uygulama', 'Ör. Şahsa ait cep telefonundaki WhatsApp uygulaması'], ['gonderen', 'Gönderen numara / kullanıcı adı', 'Ör. 0532 000 00 00 numaralı hat'], ['icerik', 'Tespit edilen mesajlar (tarih-saat ve içerik)', ''], ['adet', 'Alınan ekran görüntüsü', 'Ör. 4 adet']],
      kapanis: 'Alınan ekran görüntülerinin çıktıları tutanağa eklenmiş olup iş bu tutanak ilgili ile birlikte müştereken imza altına alınmıştır.' },
    telinc: { ad: 'Rıza ve Telefon İnceleme Tutanağı', kisi: ['musteki', 'magdur', 'tanik', 'supheli'], giris: '{KISI} isimli şahsa cep telefonunun incelenmesine rızası olup olmadığı sorulmuş, şahıs telefonunun incelenmesine kendi rızası ile izin verdiğini beyan etmiştir.',
      alan: [['cihaz', 'İncelenen cihaz (marka, model, hat numarası)', ''], ['sonuc', 'İnceleme sonucu', '']],
      kapanis: 'İnceleme şahsın gözü önünde yapılmış olup iş bu tutanak ilgili ile birlikte müştereken imza altına alınmıştır.' },
    seskayit: { ad: 'Teslim Tesellüm Tutanağı', kisi: ['musteki', 'magdur', 'tanik', 'supheli'], giris: '{KISI} isimli şahıs olaya ilişkin aşağıda belirtilen kaydı rızası ile teslim etmiştir.',
      alan: [['kayit', 'Teslim alınan kayıt ve ortam', 'Ör. 1 adet USB bellek içinde 2 adet ses kaydı'], ['elde', 'Kaydın nasıl ve ne zaman elde edildiği (teslim edenin beyanı)', '']],
      kapanis: 'Teslim alınan kayıt muhafaza altına alınmış olup iş bu tutanak teslim eden ile birlikte müştereken imza altına alınmıştır.' },
    kayit: { ad: 'Teslim Tesellüm Tutanağı', kisi: ['musteki', 'magdur', 'tanik', 'supheli'], giris: '{KISI} isimli şahıs olaya ilişkin aşağıda belirtilen belge ve kayıtları rızası ile teslim etmiştir.',
      alan: [['kayit', 'Teslim alınan belge ve kayıtlar', 'Ör. 1 adet CD içinde işyeri kamera kayıtları'], ['elde', 'Kayıtların kaynağı', 'Ör. Teslim edenin işyerindeki güvenlik kamerası']],
      kapanis: 'Teslim alınan belge ve kayıtlar muhafaza altına alınmış olup iş bu tutanak teslim eden ile birlikte müştereken imza altına alınmıştır.' },
    tedbir: { ad: '6284 Sayılı Kanun Bilgilendirme Tutanağı', kisi: ['magdur', 'musteki'], giris: '{KISI} isimli şahsa 6284 sayılı Ailenin Korunması ve Kadına Karşı Şiddetin Önlenmesine Dair Kanun kapsamında talep edebileceği koruyucu ve önleyici tedbirler anlatılmıştır.',
      alan: [['talep', 'Şahsın talebi', 'Ör. Şüphelinin konutuna yaklaşmaması tedbirini talep ettiğini beyan etmiştir']],
      kapanis: 'İş bu tutanak ilgili ile birlikte müştereken imza altına alınmıştır.' },
    aramael: { ad: 'Arama ve El Koyma Tutanağı', giris: 'Aşağıda belirtilen karar veya emir doğrultusunda arama yapılmıştır.',
      alan: [['karar', 'Arama kararı / yazılı emir (merci, tarih, sayı)', ''], ['yer', 'Aranan yer veya kişi', ''], ['hazir', 'Hazır bulunanlar', 'Savcı yoksa ihtiyar heyetinden veya komşulardan iki kişi (CMK 119/4)'], ['sonuc', 'Arama sonucu ve el konulan eşya', '']],
      kapanis: 'El konulan eşya ambalajlanıp etiketlenerek muhafaza altına alınmış olup iş bu tutanak hazır bulunanlarla birlikte müştereken imza altına alınmıştır.' }
  };
  var OZEL_MATBU = { ad: 'Tutanak', alan: [['sonuc', 'Yapılan işlem ve sonucu', '']] };
  function matbuSpec(h) { return h ? MATBU[h.id] || (h.ozel ? OZEL_MATBU : null) : null; }
  function tutVeri(d, t) { if (!d.tutanak) d.tutanak = {}; return d.tutanak[t.id] || (d.tutanak[t.id] = {}); }
  function tutKisi(d, t, sp) {
    var v = tutVeri(d, t), k = v.kisi ? kisiBul(d, v.kisi) : null;
    if (!k && t.k) k = kisiBul(d, t.k);
    return k;   /* kişi kendiliğinden seçilmez: yanlış kişinin adı ve imzası tutanağa girmesin */
  }
  /* Tutanaktaki ilgili kişi: dosyadaki kişi ya da dosyada kayıtlı olmayan biri (ör. işyeri sahibi) → [ad, sıfat] */
  function tutKisiAd(d, t, sp) {
    var k = tutKisi(d, t, sp); if (k && U.trim(k.ad)) return [U.formatName(k.ad), ROL[k.rol].ad];
    var v = tutVeri(d, t); if (U.trim(v.disAd || '')) return [U.formatName(v.disAd), U.trim(v.disSifat || '') || 'İlgili'];
    return null;
  }
  DS.tutKisiAd = function (d, t) { return tutKisiAd(d, t, matbuSpec(havuzBul(t.h))); };
  function tutDolu(d, t, sp) { var v = (d.tutanak || {})[t.id] || {}; return sp.alan.some(function (a) { return U.trim(v[a[0]] || ''); }); }
  DS.matbu = function (h) { return matbuSpec(h); };
  DS.matbuDoc = function (d, t) {
    var h = havuzBul(t.h), sp = matbuSpec(h); if (!sp) return null;
    var v = tutVeri(d, t), ka = sp.kisi || h.rol ? tutKisiAd(d, t, sp) : null, c = bosKayit(d);
    var kAd = ka ? U.safe(ka[0]) : '……………………';
    var giris = sp.giris || ('Cumhuriyet Savcısının “' + U.safe(DS.talimatYaz(d, t)) + '” talimatı doğrultusunda işlem yapılmıştır.');
    c._tut = {
      baslik: U.up(sp.ad), giris: giris.split('{KISI}').join(kAd), zaman: v.zaman || '',
      maddeler: sp.alan.map(function (a) { return [a[1], U.safe(v[a[0]] || '')]; }),
      kapanis: sp.kapanis || KAPANIS,
      imza: ka ? [kAd, ka[1]] : null
    };
    var doc = D.buildAll(c, ['tutanak'])[0]; doc.title = sp.ad; return doc;
  };
  DS.evrak = function (d) {
    var out = [], dc = bosKayit(d);
    function ekle(c, ids, ekAd) {
      D.buildAll(c, ids).forEach(function (doc) {
        var m = D.LIST.filter(function (x) { return x.id === doc.id; })[0];
        out.push({ doc: doc, ek: m.ek ? m.ek + (ekAd ? ' (' + ekAd + ')' : '') : null });
      });
    }
    /* Savcı görüşme tutanağı: her görüşme kendi saati ve kendi talimatlarıyla ayrı tutanak (elle yazılmış talimat metni varsa tek tutanak) */
    var GL = d.talimat == null && liste_t(d).length ? DS.gorusmeler(d) : [];
    if (GL.length > 1) {
      GL.forEach(function (g, i) {
        var tx = talimatHavuzdan(d, g.id); if (!tx && i > 0) return;
        var gc = i === 0 ? dc : bosKayit(d);
        gc.savci.talimat = tx;
        if (i > 0) { gc.savci.ad = g.savci || d.savci.ad; gc.savci.gorusme = g.zaman || ''; gc._ekGorusme = i + 1; if (g.pers) gc.pers.p1 = g.pers; }
        else if (g.pers) gc.pers.p1 = g.pers;
        D.buildAll(gc, ['savci']).forEach(function (doc) {
          if (i > 0) doc.title = 'Savcı Görüşme Tutanağı (' + (i + 1) + '. görüşme)';
          out.push({ doc: doc, ek: i > 0 ? 'Savcı Görüşme Tutanağı (' + (i + 1) + '. görüşme, ek talimat)' : 'Savcı Görüşme Tutanağı' });
        });
      });
    } else ekle(dc, ['savci']);
    var oi = d.olayIs;
    /* “Olay yerinin herkese açıklığı yazılsın” talimatında yazılan tespit, görgü tespit tutanağıyla evraka girer */
    var aleniyet = liste_t(d).some(function (t) { return t.h === 'aleniyet'; }) && U.trim(oi.tespit);
    if (oi.gorgu || oi.elkoyma || aleniyet) {
      var ec = bosKayit(d);
      ec.elkoyma = { tespit: oi.tespit, esya: oi.elkoyma ? oi.esya : '', zaman: oi.zaman, hazirAd: oi.hazirAd, hazirSifat: oi.hazirSifat };
      ec._supheliler = rolde(d, 'supheli').map(ad); ec._elBaslik = 'OLAY YERİ GÖRGÜ TESPİT TUTANAĞI';
      /* “Rastlanmamış” cümlesi yalnız el koyma talimatında açıkça işaretlenince yazılır; bilinmiyorsa hiçbir şey söylenmez */
      ec._elkoymaYok = !oi.elkoyma || (!U.trim(oi.esya) && !oi.esyaYok); ec._tutZamanYok = true;
      var esya = oi.elkoyma && U.trim(oi.esya);
      D.buildAll(ec, ['elkoyma']).forEach(function (doc) { doc.title = esya ? 'Olay Yeri Tespit ve El Koyma Tutanağı' : 'Olay Yeri Görgü Tespit Tutanağı'; out.push({ doc: doc, ek: doc.title }); });
    }
    if (oi.zarar) {
      var zc = bosKayit(d);
      zc.elkoyma = { tespit: oi.zararTespit || '', esya: '', zaman: oi.zaman, hazirAd: oi.hazirAd, hazirSifat: oi.hazirSifat };
      zc._supheliler = rolde(d, 'supheli').map(ad); zc._elBaslik = 'ZARAR TESPİT TUTANAĞI'; zc._elkoymaYok = true; zc._tutZamanYok = true;
      D.buildAll(zc, ['elkoyma']).forEach(function (doc) { doc.title = 'Zarar Tespit Tutanağı'; out.push({ doc: doc, ek: doc.title }); });
    }
    if (oi.kroki) {
      var kc = bosKayit(d);
      kc._tutZamanYok = true;
      kc._kroki = { aciklama: String(oi.krokiAciklama || '').split(/\r?\n/).map(U.trim).filter(Boolean), zaman: oi.zaman };
      D.buildAll(kc, ['kroki']).forEach(function (doc) { out.push({ doc: doc, ek: 'Olay Yeri Krokisi' }); });
    }
    /* Doldurulmuş matbu tutanaklar */
    liste_t(d).forEach(function (t) { var sp = matbuSpec(havuzBul(t.h)); if (sp && tutDolu(d, t, sp)) { var md = DS.matbuDoc(d, t); out.push({ doc: md, ek: md.title }); } });
    rolde(d, 'supheli').forEach(function (k) {
      var ids = [];
      if (k.yakalama || k.gozalti) ids.push('yakalama');
      if (k.haklar) ids.push('haklar');
      if (k.gozalti) ids.push('ustarama', 'haber', 'doktor', 'cdoktor');
      if (k.sevk && k.gozalti) ids.push('sevk');   /* Sevk / serbest bırakma tutanağı gözaltına alınanlar içindir */
      if (ids.length) ekle(supheliKayit(d, k), ids, ad(k));
    });
    adli(d).filter(function (k) { return mustekiMi(k) && k.doktor && !(k.rol === 'supheli' && k.gozalti); }).forEach(function (k) {
      D.buildAll(magdurKayit(d, k), ['mdoktor']).forEach(function (doc) { out.push({ doc: doc, ek: 'Adli Doktor Raporu (' + ad(k) + ')' }); });
    });
    /* Üst yazı: ek listesi dosyadan kurulur */
    var ek = out.filter(function (e) { return e.ek; }).map(function (e) { return e.ek + '|1'; });
    adli(d).forEach(function (k) {
      var f = DS.ifadeBul(d, k);
      if (k.ifade && f && U.trim(f.beyan.metin)) ek.push(T.Ifade.TUR[f.tur].ad + ' İfade Tutanağı (' + ad(k) + ')|' + ifadeSayfa(f));
    });
    adli(d).forEach(function (k) {
      String(k.deliller || '').split(/\r?\n/).forEach(function (l) { l = U.trim(l); if (!l) return; var p = l.split('|'); ek.push(U.trim(p[0]) + ' (' + ROL[k.rol].ad + ' ' + ad(k) + ')|' + (+(p[1] || 1) || 1)); });
    });
    if (!d.yapildi) d.yapildi = {};
    liste_t(d).forEach(function (t) { var h = havuzBul(t.h); if (h && h.ek && d.yapildi[t.id]) ek.push(h.ek + '|1'); });
    String(d.ekler || '').split(/\r?\n/).forEach(function (l) { if (U.trim(l)) ek.push(U.trim(l)); });
    ek = ek.filter(function (l) { return !ekHaric(d, l); });
    var uc = bosKayit(d), sb = D.sucBirlestir(d.olay.suc), sv = sevkEdilen(d);
    var serbest = rolde(d, 'supheli').filter(function (k) { return sv.indexOf(k) < 0 && (k.ifade || k.gozalti); });
    uc.belgeler = { ustyazi: 1 }; uc.ust.ekler = ek.join('\n'); uc.ust.tarih = U.now();
    uc.ust.konu = sv.length ? (sv.length > 1 ? 'Şüpheliler ' : 'Şüpheli ') + liste(sv.map(ad)) + ' MEVCUDEN Gönderildiği.' : (sb.ad ? U.safe(sb.ad) + ' Olayı Hk.' : 'Olay Hk.');
    var son = [];
    if (sv.length) son.push((sv.length > 1 ? 'Şüpheliler ' : 'Şüpheli ') + liste(sv.map(ad)) + ' Cumhuriyet Savcısının talimatı doğrultusunda tahkikat evrakı ile birlikte ' + savcilik(d) + 'na MEVCUDEN gönderilmiştir.');
    if (serbest.length) son.push((serbest.length > 1 ? 'Şüpheliler ' : 'Şüpheli ') + liste(serbest.map(ad)) + ' Cumhuriyet Savcısının talimatı doğrultusunda ' + (serbest.length > 1 ? 'ifadeleri' : 'ifadesi') + ' alınarak serbest bırakılmıştır.');
    uc.ust.metin = DS.ozet(d) + (son.length ? ' ' + son.join(' ') : '') + ' Olaya ilişkin tahkikat evrakının ekte gönderildiğini arz ederim.';
    D.buildAll(uc, ['ustyazi']).forEach(function (doc) { out.push({ doc: doc, ek: null }); });
    return out;
  };
  /* Dosyanın Word çıktısı: ifade yoksa tek .docx; ifade varsa evrak .docx'i ile her ifadenin .docx'i sıra numaralı olarak tek ZIP içinde */
  DS.wordPaket = function (d) {
    var DOCX = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
    var temiz = function (x) { return String(x).replace(/[·]/g, '-').replace(/[\\\/:*?"<>|]+/g, '-').replace(/\s+/g, ' ').trim(); };
    var ad = 'Tahkikat Dosyasi - ' + temiz(DS.baslik(d));
    try {
      var ev = T.Docx.build(DS.evrak(d).map(function (x) { return x.doc; }), st(), null);
      var fs = DS.ifadeler(d).filter(function (f) { return U.trim(f.beyan && f.beyan.metin); });
      if (!fs.length) return Promise.resolve({ blob: ev instanceof Blob ? ev : new Blob([ev], { type: DOCX }), ad: ad + '.docx', mime: DOCX, zip: false });
      var no = function (i) { return (i < 9 ? '0' : '') + (i + 1); };
      var P = [[no(0) + ' Evrak.docx', ev]].concat(fs.map(function (f, i) { return [no(i + 1) + ' ' + temiz(T.Ifade.dosyaAdi(f)) + '.docx', T.Ifade.docx(f)]; }));
      var bayt = function (x) { return x instanceof Blob ? x.arrayBuffer() : Promise.resolve(x instanceof Uint8Array ? x.buffer.slice(x.byteOffset, x.byteOffset + x.byteLength) : new TextEncoder().encode(String(x)).buffer); };
      return Promise.all(P.map(function (p) { return bayt(p[1]); })).then(function (B) {
        return { blob: T.Ifade.zip(P.map(function (p, i) { return [p[0], new Uint8Array(B[i])]; })), ad: ad + '.zip', mime: 'application/zip', zip: true, adlar: P.map(function (p) { return p[0]; }) };
      });
    } catch (er) { return Promise.reject(er); }
  };
  DS.ifadeler = function (d) {
    return adli(d).map(function (k) { return k.ifade && DS.ifadeBul(d, k); }).filter(function (f) { return f && U.trim(f.beyan.metin); });
  };

  /* ---------- Yapılacaklar ve kontroller ---------- */
  function gzKalan(k) {
    var bas = U.parse(k.yakZaman || k.gz.giris); if (!bas) return null;
    return bas.getTime() + 24 * SAAT * (1 + (+k.gz.uzatma || 0)) - Date.now();
  }
  function sure(ms) { var m = Math.round(Math.abs(ms) / 60000); return (Math.floor(m / 60) ? Math.floor(m / 60) + ' sa ' : '') + (m % 60) + ' dk'; }
  DS.isler = function (d) {
    var L = [];
    adli(d).forEach(function (k, i) {
      var R = ROL[k.rol], ki = d.kisiler.indexOf(k);
      if (k.ifade) { var f = DS.ifadeBul(d, k); L.push({ ad: sifat(k) + ' ifadesi · ' + ad(k), d: f && U.trim(f.beyan.metin) ? 'tamam' : f ? 'yarım' : 'yapılacak', ifade: ki, not: (k.av ? 'avukatlı' : 'avukatsız') + ' matbu' + (cocuk(d, k) === true ? ' · 18 yaşından küçük' : '') }); }
      if (k.rol === 'supheli' && k.gozalti) { var kl = gzKalan(k); L.push({ ad: 'Gözaltı · ' + ad(k), d: k.gz.cikis ? 'tamam' : kl != null && kl < 2 * SAAT ? 'acil' : 'devam', not: k.gz.cikis ? 'Çıkış ' + U.dt(k.gz.cikis, ' ') : kl == null ? 'Yakalama saati yok' : kl > 0 ? sure(kl) + ' kaldı' : 'Süre doldu' }); }
      if (mustekiMi(k) && k.doktor && !(k.rol === 'supheli' && k.gozalti)) L.push({ ad: 'Adli doktor raporu · ' + ad(k), d: U.trim(k.raporNo) ? 'tamam' : 'bekliyor', not: U.trim(k.raporNo) ? k.raporNo : 'Rapor gelince numarasını kişi kartına yazın' });
    });
    var oi = d.olayIs;
    if (oi.gorgu || oi.elkoyma) L.push({ ad: oi.elkoyma ? 'Olay yeri tespit ve el koyma' : 'Olay yeri görgü tespit', d: U.trim(oi.tespit) || U.trim(oi.esya) ? 'tamam' : 'yapılacak' });
    if (oi.zarar) L.push({ ad: 'Zarar tespit tutanağı', d: U.trim(oi.zararTespit) ? 'tamam' : 'yapılacak', not: U.trim(oi.zararTespit) ? '' : 'Tespit edilen zararı yazın' });
    if (!oi.yapildi) oi.yapildi = {};
    if (oi.kroki) L.push({ ad: 'Olay yeri krokisi', d: oi.yapildi.kroki ? 'tamam' : 'yapılacak', elle: 'kroki', not: 'Yazdırıp olay yerinde elle çizin' });
    if (!d.yapildi) d.yapildi = {};
    liste_t(d).forEach(function (t) {
      var h = havuzBul(t.h); if (h && !h.ozel && !h.is) return;
      L.push({ ad: DS.talimatYaz(d, t), d: d.yapildi[t.id] ? 'tamam' : 'yapılacak', elleT: t.id, not: h && h.is ? (h.ek ? 'Yapıldı işaretlenince ek listesine girer' : '') : 'Kendi talimatın' });
    });
    ['kamera', 'arastirma'].forEach(function (x) {
      if (oi[x]) L.push({ ad: x === 'kamera' ? 'Kamera ve tanık araştırma tutanağı' : 'Araştırma tutanağı', d: oi.yapildi[x] ? 'tamam' : 'yapılacak', elle: x, not: 'Kendi matbunla; uygulamaya yükleme 3. aşamada' });
    });
    return L;
  };
  DS.uyarilar = function (d) {
    var u = [];
    if (!U.trim(d.olay.suc)) u.push(['err', 'Suç yazılmadı.']);
    if (!d.olay.zaman || !U.trim(d.olay.yer)) u.push(['warn', 'Olay saati ve yeri yazılmalı.']);
    if (!U.trim(d.savci.ad)) u.push(['warn', 'Görüşülen Cumhuriyet savcısı yazılmadı.']);
    if (!rolde(d, 'supheli').length) u.push(['warn', 'Dosyada şüpheli yok.']);
    d.kisiler.forEach(function (k, i) {
      if (!U.trim(k.ad)) u.push(['warn', (i + 1) + '. kişinin (' + ROL[k.rol].ad + ') adı yazılmadı; evraka girmez.']);
      else if (U.trim(k.tc) && !U.tcValid(U.trim(k.tc))) u.push(['err', ad(k) + ': T.C. Kimlik No geçersiz görünüyor.']);
      if (k.rol === 'supheli' && (k.gozalti || k.yakalama) && !k.yakZaman) u.push(['warn', ad(k) + ': yakalama saati yazılmadı.']);
      if (k.rol === 'supheli' && k.gozalti && !U.trim(k.gz.yakinAd)) u.push(['warn', ad(k) + ': haber verilen yakını yazılmadı.']);
      if (!U.trim(k.ad)) return;
      var ck = cocuk(d, k);
      if (k.ifade && ck == null) u.push(['warn', ad(k) + ': 18 yaşından büyük mü? Doğum tarihini yazın ya da kişi kartında cevaplayın.']);
      if (ck === true && k.rol === 'supheli') u.push(['warn', ad(k) + ' 18 yaşından küçük: soruşturma Cumhuriyet savcısınca bizzat yapılır (5395 s. ÇKK m.15/1); müdafii yoksa istemi aranmaksızın müdafi görevlendirilir (CMK 150/2).']);
      else if (ck === true && (k.rol === 'magdur' || k.rol === 'musteki')) u.push(['info', ad(k) + ' 18 yaşından küçük: vekili yoksa istemi aranmaksızın vekil görevlendirilir (CMK 234/2). İfade avukatlı matbu ile alınır.']);
      else if (ck === true && k.rol === 'tanik' && k.ifade) u.push(['info', ad(k) + ' 18 yaşından küçük: bilgi sahibi ifadesi avukatlı matbu ile alınır.']);
    });
    if (d.olayIs.elkoyma && U.trim(d.olayIs.esya)) u.push(['info', 'El koyma: hâkim kararı olmadan yapılan el koyma 24 saat içinde hâkim onayına sunulur (CMK 127/3).']);
    if (!u.length) u.push(['ok', 'Zorunlu bilgiler tamam.']);
    return u;
  };

  /* Talimatın işten gelen durumu (dosya ekranı ve görev listesi aynı kuralı kullanır) */
  DS.talimatDurum = function (d, t) {
    var h = havuzBul(t.h), k = t.k ? kisiBul(d, t.k) : null, oi = d.olayIs;
    if (!d.yapildi) d.yapildi = {};
    if (!oi.yapildi) oi.yapildi = {};
    if (h && h.rol) {
      if (!k) return 'yapılacak';
      if (h.id === 'gozalti' || h.id === 'sevk') return k.gz && k.gz.cikis ? 'tamam' : k.gozalti && k.yakZaman ? 'devam' : 'yapılacak';
      if (h.id === 'doktor') return U.trim(k.raporNo) ? 'tamam' : 'bekliyor';
      if (h.etki && h.etki.ifade) {
        var f = DS.ifadeBul(d, k), fd = f && U.trim(f.beyan.metin);
        /* serbest bırakma: ifade yetmez, serbest bırakılma saati de yazılmalı */
        if (h.id === 'serbest') return fd && k.serbestZaman ? 'tamam' : f ? 'yarım' : 'yapılacak';
        return fd ? 'tamam' : f ? 'yarım' : 'yapılacak';
      }
      if (h.id === 'delil') return U.trim(k.deliller) || d.yapildi[t.id] ? 'tamam' : 'yapılacak';
      return d.yapildi[t.id] ? 'tamam' : 'yapılacak';
    }
    if (h && h.olay) {
      var x = h.olay;
      if (x === 'gorgu') return U.trim(oi.tespit) || U.trim(oi.esya) ? 'tamam' : 'yapılacak';
      if (x === 'elkoyma') return U.trim(oi.esya) || oi.esyaYok ? 'tamam' : 'yapılacak';   /* el koyma: eşya listesi ya da “eşyaya rastlanmadı” işareti */
      if (x === 'zarar') return U.trim(oi.zararTespit) ? 'tamam' : 'yapılacak';
      return oi.yapildi[x] ? 'tamam' : 'yapılacak';
    }
    if (h && h.id === 'aleniyet') return U.trim(oi.tespit) || d.yapildi[t.id] ? 'tamam' : 'yapılacak';
    return d.yapildi[t.id] ? 'tamam' : 'yapılacak';
  };

  /* Görev durumu: talimatın işten gelen durumu + kullanıcının işaretledikleri (iptal, cevap bekleniyor).
     Evrak taslağının açılması tamamlandı sayılmaz; tamamlanma talimatın kendi kontrolüne veya kullanıcının “Yapıldı” işaretine dayanır. */
  DS.gorevDurum = function (d, t) {
    if (t.iptal) return 'iptal';
    var x = DS.talimatDurum(d, t);
    if (x === 'tamam') return 'tamam';
    if (t.cevap || x === 'bekliyor') return 'cevap';
    return x;
  };
  DS.ilerleme = function (d) {
    var L = liste_t(d).filter(function (t) { return !t.iptal; }), tm;
    if (L.length) { tm = L.filter(function (t) { return DS.talimatDurum(d, t) === 'tamam'; }).length; }
    else { L = DS.isler(d); tm = L.filter(function (x) { return x.d === 'tamam'; }).length; }
    return { tamam: tm, toplam: L.length, yuzde: L.length ? Math.round(100 * tm / L.length) : 0 };
  };
  /* Bütün dosyalardaki görevler (talimatlar). grup: gecti | bugun | cevap | acik | tamam | iptal */
  DS.gorevler = function (hepsi) {
    var simdi = Date.now(), bugun = U.toDateStr(new Date()), L = [];
    (S.data.dosyalar || []).forEach(function (d) {
      if (d.tamamlandi && !hepsi) return;   /* tamamlanan tahkikatın işleri takipten çıkar */
      liste_t(d).forEach(function (t) {
        var du = DS.gorevDurum(d, t), hz = t.hatirlat ? U.parse(t.hatirlat) : null, grup;
        if (du === 'tamam' || du === 'iptal') { if (!hepsi) return; grup = du; }
        else if (hz && hz.getTime() < simdi) grup = 'gecti';
        else if (hz && U.toDateStr(hz) === bugun) grup = 'bugun';
        else if (du === 'cevap') grup = 'cevap';
        else grup = 'acik';
        L.push({ d: d, t: t, durum: du, grup: grup, ad: DS.talimatYaz(d, t), gorevli: t.gorevli || '', hatirlat: t.hatirlat || '', zaman: hz ? hz.getTime() : null });
      });
    });
    var SIRA = { gecti: 0, bugun: 1, cevap: 2, acik: 3, tamam: 4, iptal: 5 };
    return L.sort(function (a, b) { return SIRA[a.grup] - SIRA[b.grup] || (a.zaman || 9e15) - (b.zaman || 9e15); });
  };
  /* ---------- Tahkikat çalışma alanı yardımcıları ---------- */
  /* İşlem geçmişi: gerçek işlem zamanı (z) ve kayıt zamanı (k) ayrı tutulur */
  DS.log = function (d, m, z) { if (!Array.isArray(d.gecmis)) d.gecmis = []; d.gecmis.push({ z: z || U.now(), k: U.now(), m: m }); };
  /* Savcı görüşmeleri. Eski dosyalarda tek görüşme vardır: dosyanın savcı bilgisinden kurulur, talimatlar ona bağlanır (geriye uyumlu) */
  DS.gorusmeler = function (d) {
    if (!Array.isArray(d.gorusmeler)) {
      d.gorusmeler = [];
      if (U.trim(d.savci.ad) || d.savci.gorusme || liste_t(d).length) d.gorusmeler.push({ id: 'g1', savci: d.savci.ad || '', zaman: d.savci.gorusme || '', pers: '', not: '' });
    }
    var g1 = d.gorusmeler[0];
    liste_t(d).forEach(function (t) { if (!t.g && g1) t.g = g1.id; });
    return d.gorusmeler;
  };
  DS.gorusmeEkle = function (d, g) {
    var L = DS.gorusmeler(d), n = { id: 'g' + (L.length + 1) + '-' + U.uid().slice(0, 4), savci: g.savci || '', zaman: g.zaman || U.now(), pers: g.pers || '', not: g.not || '' };
    L.push(n);
    if (L.length === 1) { d.savci.ad = n.savci; d.savci.gorusme = n.zaman; }
    DS.log(d, (L.length === 1 ? 'Savcı ile görüşüldü' : L.length + '. savcı görüşmesi (ek talimat)') + (n.savci ? ': ' + U.formatName(n.savci) : ''), n.zaman);
    return n;
  };
  /* Dışarıdan çağrılabilen talimat ekleme (sihirbaz ve ek talimat ekranı) */
  DS.talimatKoy = function (d, hId, k, metin, gId) {
    var h = havuzBul(hId); if (!h) return null;
    var t = talimatKoy(d, h, k, metin); if (gId) t.g = gId;
    DS.log(d, 'Talimat eklendi: ' + DS.talimatYaz(d, t));
    return t;
  };
  DS.talimatSil = function (d, t) {
    var L = liste_t(d), i = L.indexOf(t); if (i < 0) return;
    L.splice(i, 1);
    if (!Array.isArray(d.silinen)) d.silinen = [];
    d.silinen.push({ t: t, metin: DS.talimatYaz(d, t), z: U.now() });
    var hs = havuzBul(t.h); if (hs && hs.olay && !L.some(function (x) { return x.h === hs.id; })) d.olayIs[hs.olay] = false;
    DS.log(d, 'Talimat kaldırıldı: ' + DS.talimatYaz(d, t));
  };
  DS.talimatGeriAl = function (d, j) {
    var s = (d.silinen || [])[j]; if (!s) return;
    d.silinen.splice(j, 1); liste_t(d).push(s.t);
    var h = havuzBul(s.t.h); if (h && h.olay) d.olayIs[h.olay] = true;
    DS.log(d, 'Kaldırılan talimat geri alındı: ' + s.metin);
  };
  /* Şahıs sıfatı (ekranda): bilgi sahibi / diğer etiketi, müşteki-şüpheli gibi çift sıfat */
  DS.sifatAd = function (k) { return k.etiket || sifat(k); };
  DS.kisiAd = function (k) { return U.formatName(k.ad) || (k.gecici || 'Adı bilinmiyor'); };
  /* Talimat türüne göre işlem düğmesi */
  DS.eylem = function (d, t) {
    var h = havuzBul(t.h); if (!h) return ['İşlem Sonucu Gir', 'tac'];
    if (h.etki && h.etki.ifade) return ['İfade Al', 'tifade'];
    if (h.id === 'doktor') return ['Rapor Ekle', 'tac'];
    if (h.id === 'ikmalen') return ['Üst Yazı Hazırla', 'tevrak'];
    if (h.id === 'kamera') return ['İnceleme Tutanağı', 'tac'];
    if (h.id === 'muzekkere') return ['Yazı Hazırla', 'tac'];
    if (h.id === 'gozalti' || h.id === 'sevk' || h.id === 'serbest') return ['Gözaltı İşlemleri', 'tac'];
    if (h.olay || matbuSpec(h)) return ['Tutanak Hazırla', 'tac'];
    return ['İşlem Sonucu Gir', 'tac'];
  };
  /* Talimat kategorisi (akıllı seçim ekranı) */
  DS.kategori = function (h) {
    if (!h) return 'diger';
    if (h.rol) return 'sahis';
    if (h.olay || ['ekran', 'telinc', 'seskayit', 'aleniyet', 'aramael', 'kriminal'].indexOf(h.id) >= 0) return 'arastirma';
    if (h.is || h.ek || h.id === 'ikmalen' || h.id === 'muzekkere') return 'evrak';
    return 'diger';
  };
  /* Şahıs kartı durum satırları: [durum, metin] durum = ok | warn | bad */
  DS.sahisDurum = function (d, k) {
    var L = [], eks = ['tc', 'baba', 'anne', 'dogumTarihi', 'adres'].filter(function (x) { return !U.trim(k[x]); });
    if (!U.trim(k.ad)) L.push(['bad', 'Adı soyadı bilinmiyor (geçici kayıt)']);
    L.push(eks.length ? ['warn', 'Kimlik bilgileri eksik (' + eks.length + ')'] : ['ok', 'Kimlik bilgileri tamam']);
    if (k.ifade) { var f = DS.ifadeBul(d, k); L.push(f && U.trim(f.beyan.metin) ? ['ok', 'İfadesi alındı'] : f ? ['warn', 'İfadesi yarım'] : ['bad', 'İfadesi alınmadı']); }
    if (k.doktor || (k.rol === 'supheli' && k.gozalti)) L.push(U.trim(k.raporNo) ? ['ok', 'Doktor raporu geldi (' + k.raporNo + ')'] : ['warn', 'Doktor raporu bekleniyor']);
    if (k.rol === 'supheli' && k.gozalti) L.push(k.gz && k.gz.cikis ? ['ok', 'Gözaltından çıkış ' + U.dt(k.gz.cikis, ' ')] : ['warn', 'Gözaltında']);
    return L;
  };
  /* Dosya kontrolü: [durum, metin, git] durum = ok | warn | err; git = { dsk, i } ilgili işleme yönlendirir */
  DS.kontrol = function (d) {
    var L = [], o = d.olay;
    var olayEks = [!o.zaman && 'olay zamanı', !U.trim(o.yer) && 'olay yeri', !U.trim(o.suc) && 'suç', !U.trim(o.anlatim) && 'olay özeti'].filter(Boolean);
    L.push(olayEks.length ? ['err', 'Olay bilgileri eksik: ' + olayEks.join(', '), { dsk: 'sekme', s: 'genel' }] : ['ok', 'Olay bilgileri tamam.']);
    L.push(U.trim(d.savci.ad) && d.savci.gorusme ? ['ok', 'Savcı görüşmesi mevcut.'] : ['err', 'Savcı görüşmesi bilgisi eksik (savcı adı veya görüşme saati).', { dsk: 'sekme', s: 'genel' }]);
    var gruplar = [['musteki', 'Müşteki / mağdur'], ['supheli', 'Şüpheli'], ['tanik', 'Tanık / bilgi sahibi']];
    gruplar.forEach(function (g) {
      var K = d.kisiler.filter(function (k) { return k.ifade && (g[0] === 'musteki' ? (k.rol === 'musteki' || k.rol === 'magdur') : k.rol === g[0]); });
      if (!K.length) return;
      var eks = K.filter(function (k) { var f = DS.ifadeBul(d, k); return !(f && U.trim(f.beyan.metin)); });
      if (!eks.length) L.push(['ok', g[1] + ' ifadeleri tamam.']);
      else eks.forEach(function (k) { L.push(['err', g[1] + ' ifadesi eksik: ' + DS.kisiAd(k), { dsk: 'ifade', i: d.kisiler.indexOf(k) }]); });
    });
    d.kisiler.filter(function (k) { return !U.trim(k.ad); }).forEach(function (k) { L.push(['err', DS.sifatAd(k) + ' kaydının adı soyadı yazılmadı.', { dsk: 'sekme', s: 'sahislar' }]); });
    d.kisiler.filter(function (k) { return U.trim(k.ad) && k.ifade && !U.trim(k.tc); }).forEach(function (k) { L.push(['warn', DS.kisiAd(k) + ': T.C. kimlik no yazılmadı.', { dsk: 'sekme', s: 'sahislar' }]); });
    d.kisiler.filter(function (k) { return k.doktor && !U.trim(k.raporNo); }).forEach(function (k) { L.push(['warn', 'Doktor raporu bekleniyor: ' + DS.kisiAd(k), { dsk: 'sekme', s: 'raporlar' }]); });
    var T_ = liste_t(d).filter(function (t) { return !t.iptal; });
    T_.forEach(function (t, j) {
      var du = DS.gorevDurum(d, t); if (du === 'tamam') return;
      var h = havuzBul(t.h); if (h && h.etki && h.etki.ifade) return;   /* ifadeler yukarıda sayıldı */
      if (h && h.id === 'doktor') return;
      L.push([du === 'cevap' ? 'warn' : 'err', (du === 'cevap' ? 'Cevap bekleniyor: ' : 'Tamamlanmadı: ') + DS.talimatYaz(d, t), { dsk: 'tac', i: liste_t(d).indexOf(t) }]);
    });
    if (!T_.length && !d.taslak) L.push(['warn', 'Dosyada savcı talimatı yok.', { dsk: 'sekme', s: 'talimatlar' }]);
    DS.uyarilar(d).filter(function (u) { return u[0] === 'err'; }).forEach(function (u) { if (!L.some(function (x) { return x[1] === u[1]; })) L.push(['err', u[1]]); });
    L.push(['ok', 'Üst yazı ve ek listesi dosyadan kendiliğinden hazırlanır.']);
    var ok = L.filter(function (x) { return x[0] === 'ok'; }).length;
    return { L: L, oran: Math.round(100 * ok / L.length), hata: L.filter(function (x) { return x[0] === 'err'; }).length, uyari: L.filter(function (x) { return x[0] === 'warn'; }).length };
  };
  /* Evrak klasörleri (01–09) */
  var KLASOR = [['savci', '01 – Savcı Görüşmeleri'], ['olay', '02 – Olay Tutanakları'], ['musteki', '03 – Müşteki / Mağdur İfadeleri'], ['supheli', '04 – Şüpheli İfadeleri'], ['tanik', '05 – Tanık / Bilgi Sahibi İfadeleri'], ['arastirma', '06 – Araştırma Tutanakları'], ['rapor', '07 – Raporlar'], ['diger', '08 – Diğer Belgeler'], ['ust', '09 – Üst Yazı ve Ek Listesi']];
  DS.KLASOR = KLASOR;
  DS.evrakKlasor = function (d) {
    var K = {}; KLASOR.forEach(function (x) { K[x[0]] = []; });
    DS.evrak(d).forEach(function (e, j) {
      var id = e.doc.id || '', ti = e.doc.title || '', yer;
      if (id === 'savci') yer = 'savci';
      else if (id === 'ustyazi') yer = 'ust';
      else if (id === 'elkoyma' || id === 'kroki' || /Olay Yeri|Zarar Tespit/.test(ti)) yer = 'olay';
      else if (id === 'doktor' || id === 'cdoktor' || id === 'mdoktor') yer = 'rapor';
      else if (id === 'tutanak' || /Araştırma|İnceleme|Ekran Görüntüsü|Teslim|Arama|Bilgilendirme/.test(ti)) yer = 'arastirma';
      else yer = 'diger';
      K[yer].push({ tur: 'doc', j: j, ad: ti, ek: e.ek, doc: e.doc });
    });
    adli(d).forEach(function (k) {
      if (!k.ifade) return; var f = DS.ifadeBul(d, k), yer = k.rol === 'supheli' ? 'supheli' : k.rol === 'tanik' ? 'tanik' : 'musteki';
      K[yer].push({ tur: 'ifade', k: k, f: f, ad: (f ? T.Ifade.TUR[f.tur].ad : sifat(k)) + ' İfade Tutanağı (' + ad(k) + ')', durum: f && U.trim(f.beyan.metin) ? 'tamam' : f ? 'yarım' : 'alınmadı' });
    });
    d.kisiler.filter(function (k) { return U.trim(k.raporNo); }).forEach(function (k) { K.rapor.push({ tur: 'bilgi', ad: 'Adli Doktor Raporu (' + ad(k) + ') · No ' + k.raporNo }); });
    String(d.ekler || '').split(/\r?\n/).forEach(function (l) { if (U.trim(l)) K.diger.push({ tur: 'dis', ad: U.trim(l.split('|')[0]), satir: U.trim(l) }); });
    return K;
  };
  /* Sıfatlar: dört kayıt türüne (rol) eşlenir. Bilgi sahibi ve diğer, tanık kaydıdır; müşteki-şüpheli, şüpheli kaydının ifade türüdür */
  /* Talimatın kişi türlerine uyan kişi mi? Karşılıklı şikâyette şüpheli aynı zamanda müştekidir. */
  DS.rolUyar = function (k, roller) { if (!roller || !k) return false; return roller.indexOf(k.rol) >= 0 || (roller.indexOf('musteki') >= 0 && k.rol === 'supheli' && ifTur(k) !== 'supheli'); };
  /* Dosyaya bağlanmamış (İfade Tutanakları'ndan ayrıca alınmış) ve bu kişiye ait görünen ifadeler: T.C. ya da ad soyad tutar */
  function adNorm(x) { return U.low(U.trim(String(x || ''))).replace(/\s+/g, ' '); }
  DS.bagsizIfadeler = function (d, k) {
    var tc = U.trim(k.tc || ''), an = adNorm(U.formatName(k.ad || ''));
    return S.data.ifadeler.filter(function (f) {
      if (f.dosyaId && S.al('dosyalar', f.dosyaId)) return false;
      var fk = f.kisi || {}, ftc = U.trim(fk.tc || '');
      if (tc && ftc) return tc === ftc;
      return !!an && an === adNorm(T.Ifade.kisiAd(f));
    });
  };
  /* Bağsız ifadeyi dosyadaki kişiye bağlar; kişinin boş kimlik alanları ifadeden doldurulur (dolu alanlara dokunulmaz) */
  DS.ifadeBagla = function (d, k, f) {
    var p = f.kisi || {}, n = 0;
    [['tc', 'tc'], ['baba', 'baba'], ['anne', 'anne'], ['cins', 'cins'], ['dogumYeri', 'dyer'], ['dogumTarihi', 'dtar'], ['adres', 'adres'], ['telefon', 'tel']].forEach(function (x) {
      if (!U.trim(k[x[0]] || '') && U.trim(p[x[1]] || '')) { k[x[0]] = p[x[1]]; n++; }
    });
    if (!U.trim(k.nufus || '') && (p.nil || p.nilce)) { k.nufus = [p.nil, p.nilce, p.nmah].filter(function (y) { return U.trim(y || ''); }).join(' / '); n++; }
    f.dosyaId = d.id; f.kisiId = k.id; k.ifade = true;
    S.yaz('ifadeler', f);
    DS.log(d, T.Ifade.kisiAd(f) + ' için kayıtlı ifade dosyaya bağlandı');
    return n;
  };
  DS.SIFAT = [['supheli', 'Şüpheli'], ['musteki', 'Müşteki'], ['magdur', 'Mağdur'], ['tanik', 'Tanık'], ['bilgi', 'Bilgi Sahibi'], ['diger', 'Diğer'], ['supmus', 'Şüpheli / Müşteki'], ['mussup', 'Müşteki / Şüpheli']];
  var SIF_ROL = { supheli: 'supheli', musteki: 'musteki', magdur: 'magdur', tanik: 'tanik', bilgi: 'tanik', diger: 'tanik', supmus: 'supheli', mussup: 'supheli' };
  DS.sifatKod = function (k) {
    if (k.rol === 'supheli') return k.ifadeTur === 'supmus' || k.ifadeTur === 'mussup' ? k.ifadeTur : 'supheli';
    if (k.rol === 'tanik') return k.etiket === 'Bilgi sahibi' ? 'bilgi' : k.etiket === 'Diğer' ? 'diger' : 'tanik';
    return k.rol;
  };
  var KIMLIK = ['id', 'ad', 'tc', 'baba', 'anne', 'dogumYeri', 'dogumTarihi', 'nufus', 'adres', 'telefon', 'cins', 'gecici', 'meslek', 'resit', 'raporNo', 'raporTarih', 'raporSonuc'];
  /* Sıfat değişince kimlik bilgileri korunur; kayıt türü değiştiyse türe özgü alanlar yeniden kurulur. Yeni kayıt nesnesi döner */
  DS.sifatUygula = function (k, kod) {
    var r = SIF_ROL[kod] || 'tanik', y = k;
    if (k.rol !== r) {
      y = S.yeniKisi(r); y.ifade = false; if (r === 'supheli') { y.haklar = false; y.sevk = false; }
      KIMLIK.forEach(function (x) { if (k[x] !== undefined) y[x] = k[x]; });
    }
    delete y.etiket;
    if (kod === 'bilgi') y.etiket = 'Bilgi sahibi';
    if (kod === 'diger') y.etiket = 'Diğer';
    if (r === 'supheli') y.ifadeTur = kod === 'supmus' || kod === 'mussup' ? kod : 'supheli';
    return y;
  };
  DS.yeniSahis = function (kod, ad) { var k = S.yeniKisi(SIF_ROL[kod] || 'tanik'); k.ifade = false; if (k.rol === 'supheli') { k.haklar = false; k.sevk = false; } k = DS.sifatUygula(k, kod); k.ad = ad || ''; return k; };
  DS.havuzTum = function () { return havuzTum(); };
  /* Ek listesinden çıkarılan kalemler: üst yazının ek listesine girmez (evrakın kendisi üretilmeye devam eder) */
  function ekHaric(d, satir) { var ad_ = U.trim(String(satir).split('|')[0]); return !!(d.ekHaric && d.ekHaric[ad_]); }
  DS.ekHaric = ekHaric;
  /* "Tamam mı?": bitmemiş işler ve hatalar (gözaltı süresi işleyen iş sayılmaz) */
  DS.acikIsler = function (d) {
    var L = DS.isler(d).filter(function (x) { return ['yapılacak', 'yarım', 'bekliyor'].indexOf(x.d) >= 0; }).map(function (x) { return x.ad + (x.d === 'yarım' ? ' (yarım)' : x.d === 'bekliyor' ? ' (bekliyor)' : ''); });
    DS.uyarilar(d).forEach(function (u) { if (u[0] === 'err') L.push(u[1]); });
    return L;
  };

  /* ---------- Kayıt ---------- */
  var bekleyen = null, zmn = null;
  DS.flush = function () { clearTimeout(zmn); if (bekleyen) { var d = bekleyen; bekleyen = null; S.yaz('dosyalar', d); } };
  function kaydet(d) { bekleyen = d; clearTimeout(zmn); zmn = setTimeout(DS.flush, 500); }
  root.addEventListener('pagehide', function () { DS.flush(); });

  /* ---------- Liste ---------- */
  DS.liste = function () {
    var A = App(), main = $('#main');
    var L = S.data.dosyalar.slice().sort(function (a, b) { return (b.olay.zaman || b.olusturma || '').localeCompare(a.olay.zaman || a.olusturma || ''); });
    main.innerHTML = '<div class="view"><h1>Tahkikat Dosyaları</h1><p class="lead">Bir olay, kişileri ve savcının talimatları tek dosyada. Talimata göre her kişinin evrakı seçilir, ifadeler dosyaya bağlanır, üst yazı ve ek listesi kendiliğinden hazırlanır.</p>' +
      '<div class="row" style="gap:8px;margin-bottom:18px"><button class="btn suc" data-ds="yeni">+ Yeni tahkikat dosyası</button></div>' +
      (L.length ? '<div class="bn-list">' + L.map(function (d) {
        var is = DS.isler(d), tm = is.filter(function (x) { return x.d === 'tamam'; }).length, TL = liste_t(d);
        return '<div class="bn-item" data-dsac="' + d.id + '"><div class="bn-main"><b>' + esc(DS.baslik(d)) + '</b>' + (d.taslak ? ' <span class="tag edit">Taslak · savcıya arz bekliyor</span>' : '') +
          '<div class="hint">' + esc(adli(d).map(function (k) { return sifat(k) + ': ' + ad(k); }).join(' · ') || 'Kişi eklenmedi') + '</div>' +
          '<div class="hint">' + (TL.length ? TL.length + ' talimat · ' : '') + tm + '/' + is.length + ' iş tamam</div></div>' +
          '<div class="acts"><button class="btn sm danger" data-dssil="' + d.id + '">Sil</button></div></div>';
      }).join('') + '</div>' : '<div class="empty bn-empty">Henüz tahkikat dosyası yok. Savcıyı aradığınızda “+ Yeni tahkikat dosyası” ile başlayın.</div>') + '</div>';
    main.querySelector('.view').addEventListener('click', function (e) {
      var b;
      if (e.target.closest('[data-ds=yeni]')) { A.go('dosya'); return; }
      if ((b = e.target.closest('[data-dssil]'))) {
        var d = S.al('dosyalar', b.dataset.dssil);
        A.confirm('Dosyayı sil', '<p><b>' + esc(DS.baslik(d)) + '</b> silinecek. Bağlı ifadeler İfade Tutanakları ekranında kalır.</p>', 'Sil', true).then(function (ok) { if (ok) S.sil('dosyalar', d.id).then(DS.liste); });
        return;
      }
      if ((b = e.target.closest('[data-dsac]'))) { var dd = S.al('dosyalar', b.dataset.dsac); A.go(dd && dd.taslak ? 'olay' : 'dosya', b.dataset.dsac); }
    });
  };

  /* 5N1K bilgi notundan dosya: olay ve kişiler aktarılır */
  DS.nottan = function (cv) {
    var d = S.newDosya(), R = { supheli: 'supheli', magdur: 'magdur', yarali: 'magdur', musteki: 'musteki', tanik: 'tanik' };
    d.olay.zaman = cv.tarih || ''; d.olay.yer = U.trim(cv.yer); d.olay.suc = U.trim(cv.konu).replace(/\s+(olayı|olay)$/i, '');
    d.olay.anlatim = String(cv.nasil || '').split(/\r?\n/).map(U.trim).filter(Boolean).join(' ').replace(/[.\s]+$/, '');
    if (cv.islem && U.trim(cv.islem.savciYer)) d.savci.yer = U.titleCase(cv.islem.savciYer);
    (cv.kisiler || []).forEach(function (p) {
      if (!U.trim(p.ad) || !R[p.rol]) return;
      var k = S.yeniKisi(R[p.rol]), y = U.normDate(U.trim(p.yas || ''));
      k.ad = U.formatName(p.ad); k.tc = U.trim(p.tc); k.dogumYeri = U.titleCase(p.dyeri || ''); if (/^\d{2}\.\d{2}\.\d{4}$/.test(y)) k.dogumTarihi = y;
      if (p.rol === 'yarali') k.doktor = true;
      d.kisiler.push(k);
    });
    return d;
  };

  /* ---------- Düzenleyici ---------- */
  DS.ac = function (arg) {
    var A = App(), main = $('#main');
    var d = typeof arg === 'string' ? S.al('dosyalar', arg) : (arg && arg.kisiler ? arg : null);
    if (!d) d = S.newDosya();
    if (S.al('dosyalar', d.id) && st().tkSon !== d.id) { st().tkSon = d.id; A.saveSettings(); }   /* Tahkikatlarım: “son çalışılan dosya” */
    var acik = {};   /* açık kişi kimlik bölümleri ve dosya bölümleri */
    var odak = null; /* açık talimatın id'si (talimat sayfası) */
    var sekme = 'genel', duzK = null, geri = null, EV = [];   /* açık sekme, düzenlenen şahıs, son işlemi geri alma, evrak listesi */
    if (DS.donus && DS.donus.d === d.id) { odak = DS.donus.t; sekme = DS.donus.s || sekme; DS.donus = null; }
    if (DS.sekmeAc) { sekme = DS.sekmeAc; DS.sekmeAc = null; }
    function f(lbl, path, o) {
      o = o || {}; var v = U.get(d, path); v = v == null ? '' : v;
      return '<div class="f ' + (o.cls || '') + '"><label>' + lbl + '</label>' + (o.ta
        ? '<textarea data-d="' + path + '" rows="' + (o.rows || 3) + '"' + (o.ph ? ' placeholder="' + esc(o.ph) + '"' : '') + '>' + esc(v) + '</textarea>'
        : '<input data-d="' + path + '"' + (o.type ? ' type="' + o.type + '"' : '') + ' value="' + esc(v) + '"' + (o.ph ? ' placeholder="' + esc(o.ph) + '"' : '') + (o.fmt ? ' data-fmt="' + o.fmt + '"' : '') + (o.attrs || '') + ' autocomplete="off">') +
        (o.hint ? '<div class="hint">' + o.hint + '</div>' : '') + '</div>';
    }
    function cb(lbl, path, o) { o = o || {}; return '<label class="chk' + (o.cls ? ' ' + o.cls : '') + '"><input type="checkbox" data-d="' + path + '"' + (U.get(d, path) ? ' checked' : '') + '> ' + lbl + '</label>'; }
    function sel(lbl, path, opts) { var v = String(U.get(d, path) || ''); return '<div class="f"><label>' + lbl + '</label><select data-d="' + path + '">' + opts.map(function (o) { return '<option value="' + o[0] + '"' + (o[0] === v ? ' selected' : '') + '>' + esc(o[1]) + '</option>'; }).join('') + '</select></div>'; }
    function persOpt(empty) { return [['', empty || '— Seçiniz —']].concat(st().personel.map(function (p) { return [p.id, p.ad + ' — ' + p.rutbe]; })); }
    function maddeler(sec, attr, i, hepsi) {
      sec = (sec || []).map(String);
      return D.DOKTOR.filter(function (it) { return hepsi || ['6', '7', '8', '9', '10'].indexOf(it[0]) >= 0; }).map(function (it) {
        return it[0] === '4' || it[0] === '5' ? '<div class="hint" style="margin-top:4px"><b>' + esc(it[1] + ' ' + it[2]) + '</b></div>'
          : '<label class="chk" style="' + (/[a-e]$/.test(it[0]) ? 'margin-left:18px' : '') + '"><input type="checkbox" ' + attr + '="' + it[0] + '" data-ki="' + i + '"' + (sec.indexOf(it[0]) >= 0 ? ' checked' : '') + '> ' + esc(it[1] + ' ' + it[2]) + '</label>';
      }).join('');
    }
    function kisiKart(k, i) {
      var R = ROL[k.rol], p = 'kisiler.' + i + '.', fi = k.ifade && DS.ifadeBul(d, k);
      var ifDurum = !k.ifade ? '' : fi && U.trim(fi.beyan.metin) ? '<span class="tag ok">Yazıldı</span>' : fi ? '<span class="tag edit">Yarım</span>' : '<span class="tag bad">Alınmadı</span>';
      var h = '<section class="card ds-kisi" data-ki="' + i + '"><h3><span class="tag ' + R.renk + '">' + esc(sifat(k)) + '</span> <span class="ds-ad">' + esc(U.formatName(k.ad) || 'Yeni ' + U.low(R.ad)) + '</span>' +
        '<span class="right"><button type="button" class="btn sm danger" data-dsk="sil" data-i="' + i + '">Kaldır</button></span></h3><div class="body">' +
        '<div class="grid">' + f('Adı Soyadı', p + 'ad', { fmt: 'name', ph: 'Ahmet YILMAZ' }) + f('T.C. Kimlik No', p + 'tc', { attrs: ' inputmode="numeric" maxlength="11"' }) + '</div>' +
        '<div class="row" style="gap:8px;margin:8px 0"><button type="button" class="btn sm blue" data-dsk="kps" data-i="' + i + '">KPS metninden doldur</button></div>' +
        '<details class="mdk"' + (acik[k.id] ? ' open' : '') + ' data-acik="' + k.id + '"><summary>Kimlik bilgileri (baba-anne, doğum, nüfus, adres, telefon)</summary><div class="grid">' +
        f('Baba adı', p + 'baba', { fmt: 'title' }) + f('Anne adı', p + 'anne', { fmt: 'title' }) + f('Doğum yeri', p + 'dogumYeri', { fmt: 'title' }) + f('Doğum tarihi', p + 'dogumTarihi', { ph: 'gg.aa.yyyy', fmt: 'date' }) +
        f('Nüfusa kayıtlı olduğu yer', p + 'nufus', { cls: 'full', ph: 'Antalya - Kaş - Andifli' }) + f('Adres', p + 'adres', { cls: 'full' }) + f('Telefon', p + 'telefon', { fmt: 'tel' }) +
        sel('Cinsiyeti', p + 'cins', [['', '— Seçiniz —'], ['E', 'Erkek'], ['K', 'Kadın']]) + '</div></details>' +
        '<div class="ds-evr"><b>Talimata göre evraklar</b>' +
        '<div class="ds-satir">' + cb('İfade tutanağı', p + 'ifade') + (k.ifade ? ifDurum + '<button type="button" class="btn sm" data-dsk="ifade" data-i="' + i + '">' + (fi ? 'İfadeyi aç' : 'İfade al') + '</button>' : '') + '</div>' +
        (k.ifade ? akisHtml(k, i) : '');
      if (k.rol === 'supheli') {
        h += cb('Şüpheli ve sanık hakları formu', p + 'haklar') + cb('Sevk / serbest bırakma tutanağı', p + 'sevk') + cb('Yakalama tutanağı (yakalandıysa)', p + 'yakalama');
        if (k.yakalama || k.gozalti) h += '<div class="grid ds-alt">' + '<div class="f"><label>Yakalama tarih ve saati</label><div class="row"><input type="datetime-local" data-d="' + p + 'yakZaman" value="' + esc(k.yakZaman) + '"><button type="button" class="btn sm" data-simdi="' + p + 'yakZaman">Şimdi</button></div></div>' + cb('Mukavemetli', p + 'mukavemet') + '</div>';
        h += cb('<b>Gözaltına alındı</b> (haber, üst arama, giriş ve çıkış doktoru, süre takibi)', p + 'gozalti');
        if (k.gozalti) {
          var g = 'kisiler.' + i + '.gz.', kl = gzKalan(k);
          h += '<div class="ds-alt">' + (kl != null && !k.gz.cikis ? '<div class="banner' + (kl < 2 * SAAT ? ' warn' : '') + '" style="margin:6px 0">Gözaltı süresi: <b>' + (kl > 0 ? sure(kl) + ' kaldı' : 'doldu, ' + sure(kl) + ' geçti') + '</b>' + (+k.gz.uzatma ? ' · ' + k.gz.uzatma + ' gün uzatıldı' : '') + '</div>' : '') +
            '<div class="grid">' + '<div class="f"><label>Gözaltına alınma</label><input type="datetime-local" data-d="' + g + 'giris" value="' + esc(k.gz.giris) + '"></div>' +
            '<div class="f"><label>Gözaltından çıkış</label><div class="row"><input type="datetime-local" data-d="' + g + 'cikis" value="' + esc(k.gz.cikis) + '"><button type="button" class="btn sm" data-simdi="' + g + 'cikis">Şimdi</button></div></div>' +
            sel('Çıkarılma şekli', g + 'sekil', [['B', 'Savcılığa mevcutlu sevk'], ['A', 'Karakoldan serbest'], ['C', 'Diğer']]) + sel('Uzatma (savcının yazılı emri)', g + 'uzatma', [['0', 'Yok'], ['1', '1 gün'], ['2', '2 gün'], ['3', '3 gün']]) +
            f('Haber verilen yakını', g + 'yakinAd', { fmt: 'name' }) + f('Yakınlığı', g + 'yakinlik', { ph: 'Babası' }) + f('Yakınının telefonu', g + 'yakinTel', { fmt: 'tel' }) +
            '<div class="f"><label>Haber verme saati</label><input type="datetime-local" data-d="' + g + 'haber" value="' + esc(k.gz.haber) + '"></div>' +
            f('Üst aramada alınan eşya (her satır bir kalem)', g + 'esya', { ta: 1, cls: 'full', rows: 2 }) + f('Giriş raporu tarih ve no', g + 'raporNo', { cls: 'full' }) + '</div>' +
            '<details class="mdk"><summary>Giriş muayenesi maddeleri</summary>' + maddeler(k.gz.doktor, 'data-gd', i) + '</details>' +
            '<details class="mdk"><summary>Çıkış muayenesi maddeleri</summary>' + maddeler(k.gz.cikisDoktor, 'data-cd', i) + '</details></div>';
        }
      }
      if (mustekiMi(k) && !(k.rol === 'supheli' && k.gozalti)) {
        h += cb('Adli doktor raporu aldırılsın' + (k.rol === 'supheli' ? ' (müşteki olarak)' : ''), p + 'doktor');
        if (k.doktor) h += '<div class="ds-alt">' + f('Rapor tarih ve no (gelince)', p + 'raporNo', { hint: 'Boşken “bekliyor” görünür.' }) +
          '<details class="mdk"><summary>Muayene maddeleri (' + (k.doktorMadde || []).length + ' seçili)</summary>' + maddeler(k.doktorMadde, 'data-md', i, true) + '</details></div>';
      }
      h += f('Deliller / dokümanlar (ek olarak; “Belge adı|sayfa”)', p + 'deliller', { ta: 1, rows: 2, ph: 'WhatsApp yazışma ekran görüntüleri|3', cls: 'full' });
      return h + '</div></div></section>';
    }
    /* Akış şeması: ifade türü → 18 yaşından büyük mü? → avukatlı / avukatsız → matbu */
    function akisHtml(k, i) {
      var p = 'kisiler.' + i + '.', y = DS.yas(d, k), zor = avZorunlu(d, k), TU = T.Ifade.TUR;
      var h = '<div class="ds-akis">';
      if (k.rol === 'supheli') h += sel('İfade türü', p + 'ifadeTur', SUP_TUR.map(function (t) { return [t, TU[t].ad]; }));
      h += '<div class="ds-soru"><span class="ds-sl">18 yaşından büyük mü?</span>' + (y != null
        ? '<span class="tag ' + (y < 18 ? 'bad' : 'ok') + '">' + (y < 18 ? 'Hayır' : 'Evet') + ' · ' + y + ' yaşında</span><span class="hint">doğum tarihinden</span>'
        : '<div class="seg"><button type="button" data-dsk="resit" data-i="' + i + '" data-v="1"' + (k.resit === true ? ' class="on"' : '') + '>Evet</button><button type="button" data-dsk="resit" data-i="' + i + '" data-v="0"' + (k.resit === false ? ' class="on"' : '') + '>Hayır</button></div>' +
          (k.resit == null ? '<span class="hint">Doğum tarihi yazılınca kendiliğinden hesaplanır</span>' : '')) + '</div>';
      h += '<div class="ds-soru"><span class="ds-sl">' + (k.rol === 'supheli' ? 'Müdafi' : k.rol === 'tanik' ? 'Avukat' : 'Vekil') + '</span><div class="seg">' +
        '<button type="button" data-dsk="av" data-i="' + i + '" data-v="0"' + (!k.av ? ' class="on"' : '') + (zor ? ' disabled' : '') + '>Avukatsız</button>' +
        '<button type="button" data-dsk="av" data-i="' + i + '" data-v="1"' + (k.av ? ' class="on"' : '') + '>Avukatlı</button></div></div>';
      if (zor) h += '<div class="ds-not">' + (k.rol === 'supheli'
        ? '18 yaşından küçük: müdafii yoksa istemi aranmaksızın müdafi görevlendirilir (CMK 150/2). Çocuk hakkındaki soruşturma Cumhuriyet savcısınca bizzat yapılır (5395 s. ÇKK m.15/1); ifade için savcının talimatını alın.'
        : k.rol === 'tanik' ? '18 yaşından küçük: akışa göre bilgi sahibinin ifadesi avukatlı matbu ile alınır.'
        : '18 yaşından küçük: vekili yoksa istemi aranmaksızın baro tarafından vekil görevlendirilir (CMK 234/2).') + '</div>';
      h += '<div class="ds-matbu">Matbu: <b>' + esc(TU[ifTur(k)].ad + ' İfade Tutanağı · ' + (k.av ? 'avukatlı' : 'avukatsız')) + '</b></div>';
      return h + '</div>';
    }
    /* Avukat seçimi dosyada ve bağlı ifadede aynı tutulur */
    function avYaz(k, v) {
      k.av = !!v;
      var f = DS.ifadeBul(d, k);
      if (f && T.Ifade.TUR[f.tur].av && !!f.av.var !== k.av) { f.av.var = k.av; S.yaz('ifadeler', f); }
    }
    /* İfade ekranında yapılan değişiklikler dosyaya alınır; 18 yaş altında avukat zorunlu */
    function esitle() {
      var dg = false;
      d.kisiler.forEach(function (k) {
        var f = k.ifade && DS.ifadeBul(d, k);
        if (f) {
          if (T.Ifade.TUR[f.tur].av && !!k.av !== !!f.av.var) { k.av = !!f.av.var; dg = true; }
          if (k.rol === 'supheli' && SUP_TUR.indexOf(f.tur) >= 0 && k.ifadeTur !== f.tur) { k.ifadeTur = f.tur; dg = true; }
        }
        if (k.ifade && avZorunlu(d, k) && !k.av) { avYaz(k, true); dg = true; }
      });
      if (dg) kaydet(d);
    }
    function tamamMi(devam) {
      var L = DS.acikIsler(d);
      if (!L.length) { devam(); return; }
      App().confirm('Tamam mı?', '<p style="margin-top:0">Şu işler henüz bitmedi:</p><ul class="ds-acik">' + L.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul><p class="hint">Eksik bilgiler evrakta noktalı boşluk olarak çıkar.</p>', 'Yine de devam et').then(function (ok) { if (ok) devam(); });
    }
    function isHtml() {
      var L = DS.isler(d), C = { tamam: 'ok', 'yarım': 'edit', yapılacak: 'bad', bekliyor: 'edit', devam: 'auto', acil: 'bad' }, acikN = DS.acikIsler(d).length;
      return L.length ? '<div class="ds-tamam' + (acikN ? '' : ' ok') + '">' + (acikN ? 'Tamam mı? <b>' + acikN + ' iş açık</b><span class="hint"> · yazdırırken tekrar sorulur</span>' : '✓ Tamam: bütün işler bitti') + '</div>' + L.map(function (x) {
        return '<div class="ds-is"><span class="tag ' + C[x.d] + '">' + x.d + '</span><span class="ds-is-ad">' + esc(x.ad) + (x.not ? '<span class="hint"> · ' + esc(x.not) + '</span>' : '') + '</span>' +
          (x.ifade != null ? '<button type="button" class="btn sm" data-dsk="ifade" data-i="' + x.ifade + '">Aç</button>' : '') +
          (x.elle ? '<label class="chk"><input type="checkbox" data-yap="' + x.elle + '"' + (d.olayIs.yapildi[x.elle] ? ' checked' : '') + '> yapıldı</label>' : '') +
          (x.elleT ? '<label class="chk"><input type="checkbox" data-yapt="' + x.elleT + '"' + (d.yapildi && d.yapildi[x.elleT] ? ' checked' : '') + '> yapıldı</label>' : '') + '</div>';
      }).join('') : '<div class="hint">Kişi ve talimat ekledikçe işler burada görünür.</div>';
    }
    function uyariHtml() { var L = { err: 'Hata', warn: 'Uyarı', info: 'Bilgi', ok: 'Tamam' }; return DS.uyarilar(d).map(function (u) { return '<div class="issue ' + u[0] + '"><b>' + L[u[0]] + '</b><span>' + esc(u[1]) + '</span></div>'; }).join(''); }
    function evrakOzet() {
      var E = DS.evrak(d), fs = DS.ifadeler(d);
      return '<b>' + E.length + ' evrak, ' + fs.length + ' ifade</b>: ' + esc(E.map(function (e) { return e.doc.title; }).join(', '));
    }
    /* ---------- Talimat odaklı düzen ----------
       Ana ekran: savcının talimatları listesi. Talimata dokununca o talimatın sayfası açılır (alta açılmaz);
       gereken bilgiler orada doldurulur, “← Talimatlar” ile listeye dönülür. */
    var DUR_C = { tamam: 'ok', 'yarım': 'edit', yapılacak: 'auto', bekliyor: 'bekle', 'cevap bekleniyor': 'bekle', iptal: 'bekle', devam: 'auto', acil: 'bad' };
    function odakT() { return odak ? liste_t(d).filter(function (t) { return t.id === odak; })[0] || null : null; }
    function tDurum(t) { var g = DS.gorevDurum(d, t); return g === 'cevap' ? (DS.talimatDurum(d, t) === 'bekliyor' ? 'bekliyor' : 'cevap bekleniyor') : g; }
    /* Olay tutanağının evraktaki karşılığı (talimat sayfasından tek başına yazdırmak için) */
    var OLAY_EK = { gorgu: /Olay Yeri (Görgü )?Tespit/, elkoyma: /Olay Yeri (Görgü )?Tespit/, zarar: /Zarar Tespit/, kroki: /Krokisi/ };
    function olayDoc(x) { var re = OLAY_EK[x]; if (!re) return []; return DS.evrak(d).filter(function (e) { return e.ek && re.test(e.ek); }).map(function (e) { return e.doc; }); }
    function bolum(id, baslik, icerik, varsayilanAcik) {
      var a = acik['bol-' + id]; if (a == null) a = !!varsayilanAcik;
      return '<details class="card ds-bolum"' + (a ? ' open' : '') + ' data-acik="bol-' + id + '"><summary>' + baslik + '</summary><div class="body">' + icerik + '</div></details>';
    }
    function uyariKisa() {
      var U2 = DS.uyarilar(d), hata = U2.filter(function (u) { return u[0] === 'err'; }), diger = U2.filter(function (u) { return u[0] !== 'err' && u[0] !== 'ok'; });
      var L = { err: 'Hata', warn: 'Uyarı', info: 'Bilgi' }, sat = function (u) { return '<div class="issue ' + u[0] + '"><b>' + L[u[0]] + '</b><span>' + esc(u[1]) + '</span></div>'; };
      return hata.map(sat).join('') + (diger.length ? '<details class="mdk ds-uyd"' + (acik['bol-uyari'] ? ' open' : '') + ' data-acik="bol-uyari"><summary>' + diger.length + ' uyarı / bilgi</summary>' + diger.map(sat).join('') + '</details>' : '');
    }
    /* ---------- Tahkikat dosyası çalışma ekranı: başlık, ilerleme, sekmeler ----------
       Genel: hızlı işlemler, bekleyen ve tamamlanan işlemler, olay / savcı / personel bilgileri.
       Şahıslar: şahıs kartları. Talimatlar: görüşmelere göre işlem kartları. Evraklar: 01–09 klasörleri.
       Raporlar: doktor raporları ve beklenen cevaplar. Geçmiş: işlem geçmişi. */
    function persAd(id) { var p = (st().personel || []).filter(function (x) { return x.id === id; })[0]; return p ? U.formatName(p.ad) + (p.rutbe ? ' ' + p.rutbe : '') : ''; }
    function tBaslik(t) { var h = havuzBul(t.h); return h && h.ad && h.ad.indexOf('{') < 0 && (!t.metin || t.metin === h.metin) ? h.ad : DS.talimatYaz(d, t); }
    function basBaslik() { return (U.trim(d.no) ? U.trim(d.no) + ' · ' : '') + U.up(D.sucBirlestir(d.olay.suc).ad || 'Olay'); }
    function basAlt() { return [d.olay.zaman ? U.dt(d.olay.zaman, ' ') : '', U.trim(d.olay.yer), U.trim(d.savci.ad) ? 'Savcı ' + U.formatName(d.savci.ad) : ''].filter(Boolean).join(' • ') || 'Olay bilgileri henüz girilmedi'; }
    function gecisHtml() {
      var O_ = S.data.dosyalar.filter(function (x) { return x.id !== d.id && !x.tamamlandi && !x.sihirbaz; });
      if (!O_.length) return '';
      return '<select class="ds-gecis" data-gecis aria-label="Başka dosyaya geç"><option value="">Dosyaya geç…</option>' + O_.map(function (x) { return '<option value="' + x.id + '">' + esc((U.trim(x.no) ? x.no + ' · ' : '') + DS.baslik(x)) + '</option>'; }).join('') + '</select>';
    }
    function hb(a, ad, alt) { return '<button type="button" class="ds-hb" data-dsk="' + a + '"><b>' + ad + '</b><span>' + alt + '</span></button>'; }
    function isSatir(t) {
      var i = liste_t(d).indexOf(t), du = tDurum(t), k = t.k ? kisiBul(d, t.k) : null, e = DS.eylem(d, t), bit = du === 'tamam';
      return '<div class="ds-isr' + (bit ? ' bitti' : '') + '"><span class="ds-isr-k" aria-hidden="true">' + (bit ? '☑' : '☐') + '</span>' +
        '<button type="button" class="ds-isr-m" data-dsk="tac" data-i="' + i + '"><b>' + esc(tBaslik(t)) + '</b><small>' + esc((k ? DS.kisiAd(k) : 'Olaya ait') + (t.gorevli ? ' · ' + persAd(t.gorevli) : '')) + ' · <span class="tag ' + DUR_C[du] + '">' + du + '</span></small></button>' +
        (bit ? '' : '<button type="button" class="btn sm" data-dsk="' + e[1] + '" data-i="' + i + '">' + (du === 'cevap bekleniyor' || du === 'bekliyor' ? 'Takip' : 'Başlat') + '</button>') + '</div>';
    }
    function genelHtml() {
      var L = liste_t(d).filter(function (t) { return !t.iptal; }), bek = L.filter(function (t) { return tDurum(t) !== 'tamam'; }), tam = L.filter(function (t) { return tDurum(t) === 'tamam'; });
      var FA = D.FAALIYET_S_AD;
      return '<div class="issues" id="ds-uyari">' + uyariKisa() + '</div>' +
        '<section class="card ds-hizlik"><h3>⚡ Hızlı işlemler</h3><div class="body"><div class="ds-hizli">' +
          hb('ifadeal', 'İfade Al', 'Şahsı seç, form dolu açılır') + hb('tutanak', 'Tutanak Hazırla', 'Talimata bağlı matbu') + hb('sahisekle', 'Şahıs Ekle', 'Ad ve sıfat yeter') +
          hb('ektalimat', 'Ek Talimat Al', 'Yeni savcı görüşmesi') + hb('bilgi', 'Bilgi Notu', 'Makama arz') + hb('rapor', 'Rapor Ekle', 'Doktor raporu, cevaplar') + '</div></div></section>' +
        '<section class="card"><h3>🔴 Bekleyen işlemler' + (bek.length ? '<span class="right tag bad">' + bek.length + '</span>' : '') + '</h3><div class="body">' +
          (bek.length ? bek.map(isSatir).join('') : '<p class="hint" style="margin:0">' + (L.length ? '✓ Bekleyen işlem yok.' : 'Henüz talimat yok. “Ek Talimat Al” ile savcının talimatlarını girin.') + '</p>') +
          (tam.length ? '<details class="mdk ds-tamd"' + (acik['bol-tam'] ? ' open' : '') + ' data-acik="bol-tam"><summary>🟢 Tamamlanan işlemler (' + tam.length + ')</summary>' + tam.map(isSatir).join('') + '</details>' : '') + '</div></section>' +
        GENEL_BOLUM() +
        '<section class="card"><h3>Özel notlar ve hatırlatma</h3><div class="body"><div class="grid">' +
          f('Özel notlar', 'not', { ta: 1, rows: 2, cls: 'full', ph: 'Yalnız sizin göreceğiniz notlar; evraka yazılmaz' }) +
          '<div class="f"><label>Dosya hatırlatması</label><input type="datetime-local" data-d="hatirlat" value="' + esc(d.hatirlat || '') + '"></div>' +
          f('Hatırlatma konusu', 'hatirlatNot', { ph: 'Ör. Kamera kaydını kontrol et' }) + '</div></div></section>' +
        bolum('isler', 'Tüm işler (ayrıntılı liste)', '<div id="ds-isler">' + isHtml() + '</div>') +
        '<div class="ds-son"><button type="button" class="btn" data-dsk="kontrol">Dosyayı Kontrol Et</button><button type="button" class="btn" data-dsk="ustyazi">Üst Yazı ve Ek Listesi</button>' +
          '<button type="button" class="btn primary" data-dsk="tamamla">' + (d.tamamlandi ? 'Tahkikatı yeniden aç' : 'Tahkikatı Tamamla') + '</button></div>' +
        '<p class="ol-silp"><button type="button" class="linkbtn ds-sil" data-dsk="dsil">' + (S.al('dosyalar', d.id) ? 'Dosyayı sil' : 'Vazgeç') + '</button></p>';
    }
    function sahisHtml() {
      var ek = '<div class="tks-ekle">' + DS.SIFAT.slice(0, 6).map(function (s) { return '<button type="button" class="btn sm' + (s[0] === 'supheli' ? ' suc' : '') + '" data-dsk="ekle2" data-s="' + s[0] + '">＋ ' + s[1] + '</button>'; }).join('') + '</div>';
      if (!d.kisiler.length) return ek + '<p class="hint">Henüz şahıs yok. Yukarıdaki düğmelerle ekleyin; ad ve sıfat yeterli, kimlik bilgilerini sonra tamamlarsınız.</p>';
      return ek + d.kisiler.map(function (k, i) {
        if (duzK === k.id) {
          return '<div class="ds-kduz"><div class="f ds-sif"><label>Sıfatı</label><select data-sif="' + i + '">' + DS.SIFAT.map(function (s) { return '<option value="' + s[0] + '"' + (DS.sifatKod(k) === s[0] ? ' selected' : '') + '>' + s[1] + '</option>'; }).join('') + '</select></div>' +
            (U.trim(k.ad) ? '' : f('Adı bilinmiyorsa kısa tanım (geçici kayıt)', 'kisiler.' + i + '.gecici', { ph: 'Ör. kırmızı montlu şahıs' })) +
            kisiKart(k, i) + '<button type="button" class="btn primary" data-dsk="kkapat">✓ Bitti, kartlara dön</button></div>';
        }
        var R = ROL[k.rol];
        return '<section class="card ds-sk"><div class="ds-sk-u"><b>' + esc(DS.kisiAd(k)) + '</b><span class="tag ' + R.renk + '">' + esc(DS.sifatAd(k)) + '</span></div>' +
          '<ul class="ds-sk-d">' + DS.sahisDurum(d, k).map(function (x) { return '<li class="' + x[0] + '">' + esc(x[1]) + '</li>'; }).join('') + '</ul>' +
          '<div class="ds-sk-b"><button type="button" class="btn sm primary" data-dsk="ifade" data-i="' + i + '">İfade Al</button><button type="button" class="btn sm" data-dsk="kevr" data-i="' + i + '">Evrak</button><button type="button" class="btn sm" data-dsk="kduz" data-i="' + i + '">Düzenle</button></div></section>';
      }).join('');
    }
    function tKart(t) {
      var i = liste_t(d).indexOf(t), du = tDurum(t), k = t.k ? kisiBul(d, t.k) : null, e = DS.eylem(d, t), h = havuzBul(t.h);
      return '<div class="ds-tk2' + (du === 'tamam' ? ' bitti' : '') + (t.iptal ? ' iptal' : '') + '"><div class="ds-tk2-u"><span aria-hidden="true">' + (du === 'tamam' ? '☑' : '☐') + '</span><b>' + esc(DS.talimatYaz(d, t)) + '</b></div>' +
        '<dl class="ds-tk2-b"><dt>Şahıs</dt><dd>' + esc(k ? DS.kisiAd(k) : h && h.rol ? 'seçilmedi' : 'Olaya ait') + '</dd><dt>Görevli</dt><dd>' + esc(persAd(t.gorevli) || 'atanmadı') + '</dd><dt>Durum</dt><dd><span class="tag ' + DUR_C[du] + '">' + du + '</span></dd></dl>' +
        (U.trim(t.not) ? '<p class="ds-tk2-n">Not: ' + esc(t.not) + '</p>' : '') +
        '<div class="ds-tk2-a"><button type="button" class="btn sm' + (du === 'tamam' ? '' : ' primary') + '" data-dsk="' + e[1] + '" data-i="' + i + '">' + (du === 'tamam' ? (e[1] === 'tifade' ? 'İfadeyi Aç' : 'Aç') : e[0]) + '</button><button type="button" class="btn sm" data-dsk="tnot" data-i="' + i + '">Not Ekle</button><button type="button" class="btn sm" data-dsk="tduz" data-i="' + i + '">Düzenle</button><button type="button" class="btn sm" data-dsk="tac" data-i="' + i + '">Aç ›</button></div></div>';
    }
    function silinenHtml() {
      var L = d.silinen || []; if (!L.length) return '';
      return '<details class="card ds-bolum"' + (acik['bol-sil'] ? ' open' : '') + ' data-acik="bol-sil"><summary>Kaldırılan talimatlar (' + L.length + ')</summary><div class="body">' + L.map(function (x, j) {
        return '<div class="ds-is"><span class="ds-is-ad">' + esc(x.metin) + '<span class="hint"> · kaldırıldı ' + U.dt(x.z, ' ') + '</span></span><button type="button" class="btn sm" data-dsk="tgeri2" data-i="' + j + '">Geri al</button></div>';
      }).join('') + '</div></details>';
    }
    function talimatHtml() {
      var G = DS.gorusmeler(d), L = liste_t(d);
      var bagsiz = L.filter(function (t) { return !G.some(function (g) { return g.id === t.g; }); });
      return (G.length ? '' : '<div class="banner">Savcı görüşmesi kaydı yok. <button type="button" class="linkbtn" data-dsk="ektalimat">Savcı görüşmesi ve talimatları gir ›</button></div>') +
        G.map(function (g, gi) {
          var T_ = L.filter(function (t) { return t.g === g.id; }), tm = T_.filter(function (t) { return tDurum(t) === 'tamam'; }).length;
          return '<section class="card ds-gor"><h3>' + (gi + 1) + '. GÖRÜŞME' + (g.zaman ? ' — ' + U.t(g.zaman, '.') : '') + '<span class="right">' + T_.length + ' talimat · ' + tm + ' tamamlandı</span></h3><div class="body">' +
            '<p class="hint" style="margin-top:0">' + esc([g.zaman ? U.dt(g.zaman, ' ') : '', U.trim(g.savci) ? 'Savcı ' + U.formatName(g.savci) : '', persAd(g.pers) ? 'Görüşen ' + persAd(g.pers) : ''].filter(Boolean).join(' · ') || 'Görüşme bilgisi girilmedi') + (U.trim(g.not) ? '<br>Not: ' + esc(g.not) : '') + '</p>' +
            (T_.length ? T_.map(tKart).join('') : '<p class="hint">Bu görüşmede talimat yok.</p>') + '</div></section>';
        }).join('') +
        (bagsiz.length ? '<section class="card"><h3>Görüşmeye bağlanmamış talimatlar</h3><div class="body">' + bagsiz.map(tKart).join('') + '</div></section>' : '') +
        '<div class="row ds-tekle"><button type="button" class="btn primary" data-dsk="ektalimat">＋ Ek savcı görüşmesi / ek talimat</button><button type="button" class="btn suc" data-dsk="havuz">＋ Talimat havuzundan ekle</button><button type="button" class="btn" data-dsk="ozel">＋ Manuel talimat ekle</button></div>' +
        silinenHtml() + tutMetin();
    }
    function evSatir(x) {
      var n = EV.push(x) - 1, ekA = x.ek ? U.trim(String(x.ek).split('|')[0]) : '';
      var ekCb = ekA ? '<label class="chk ds-ekh"><input type="checkbox" data-ekh="' + esc(ekA) + '"' + (d.ekHaric && d.ekHaric[ekA] ? '' : ' checked') + '> Ek listesinde</label>' : '';
      if (x.tur === 'doc') return '<div class="ds-ev"><span class="ds-ev-a">📄 ' + esc(x.ad) + '</span><span class="ds-ev-b"><button type="button" class="btn sm" data-dsk="evon" data-e="' + n + '">Ön izle</button><button type="button" class="btn sm" data-dsk="evyaz" data-e="' + n + '">Yazdır</button><button type="button" class="btn sm" data-dsk="evword" data-e="' + n + '">Word</button>' + ekCb + '</span></div>';
      if (x.tur === 'ifade') {
        var ia = x.ad, ec = '<label class="chk ds-ekh"><input type="checkbox" data-ekh="' + esc(ia) + '"' + (d.ekHaric && d.ekHaric[ia] ? '' : ' checked') + '> Ek listesinde</label>';
        return '<div class="ds-ev"><span class="ds-ev-a">📝 ' + esc(x.ad) + ' <span class="tag ' + (x.durum === 'tamam' ? 'ok' : x.durum === 'yarım' ? 'edit' : 'bad') + '">' + x.durum + '</span></span><span class="ds-ev-b"><button type="button" class="btn sm" data-dsk="ifade" data-i="' + d.kisiler.indexOf(x.k) + '">' + (x.f ? 'Aç' : 'İfade al') + '</button>' + (x.durum === 'tamam' ? ec : '') + '</span></div>';
      }
      return '<div class="ds-ev"><span class="ds-ev-a">📎 ' + esc(x.ad) + (x.tur === 'dis' ? ' <small class="hint">dışarıdan</small>' : '') + '</span></div>';
    }
    function evrakHtml() {
      var K = DS.evrakKlasor(d); EV = [];
      return '<p class="hint" style="margin-top:0">Evrak dosyadaki bilgilerden kendiliğinden hazırlanır. “Ek listesinde” işaretini kaldırdığınız belge üst yazının ek listesine girmez.</p>' +
        DS.KLASOR.map(function (kl) {
          var L = K[kl[0]], ac = acik['kl-' + kl[0]]; if (ac == null) ac = L.length > 0;
          return '<details class="card ds-kl" data-kl="' + kl[0] + '"' + (ac ? ' open' : '') + ' data-acik="kl-' + kl[0] + '"><summary>📂 ' + kl[1] + ' <span class="hint">(' + L.length + ')</span></summary><div class="body">' +
            (L.length ? L.map(evSatir).join('') : '<p class="hint" style="margin:0">Bu klasörde belge yok.</p>') +
            (kl[0] === 'diger' ? f('Dışarıdan eklenecek belgeler (her satıra “Belge adı|sayfa”)', 'ekler', { ta: 1, rows: 2, hint: 'Ör. “Nüfus Kayıt Örneği|1”. Evrak, ifadeler ve kişilerin delilleri ek listesine kendiliğinden girer.' }) : '') + '</div></details>';
        }).join('') +
        '<section class="card"><h3>Toplu çıktı</h3><div class="body"><p id="ds-evrak" class="hint" style="margin-top:0">' + evrakOzet() + '</p>' +
        '<div class="row" style="gap:8px;flex-wrap:wrap"><button type="button" class="btn primary" data-dsk="yazdir">Tümünü yazdır</button><button type="button" class="btn" data-dsk="word">Evrakı Word indir</button><button type="button" class="btn" data-dsk="onizle">Ön izleme</button></div>' +
        '<div class="hint" style="margin-top:6px">Yazdırmada evrak ve dosyaya bağlı ifadeler birlikte çıkar. İfadelerin Word dosyası İfade Tutanakları ekranından alınır.</div>' +
        '<div id="ds-onizle" hidden class="prev-scroll" style="margin-top:12px"><div class="prev-pages" id="ds-pages"></div></div></div></section>';
    }
    function raporHtml() {
      var R_ = []; d.kisiler.forEach(function (k, i) { if (k.doktor) R_.push([k, i, 'kisiler.' + i + '.raporNo', 'Adli doktor raporu']); if (k.rol === 'supheli' && k.gozalti) R_.push([k, i, 'kisiler.' + i + '.gz.raporNo', 'Gözaltı doktor raporu']); });
      var cev = liste_t(d).filter(function (t) { return !t.iptal && DS.gorevDurum(d, t) === 'cevap'; }), B = Array.isArray(d.beklenen) ? d.beklenen : [];
      return '<section class="card"><h3>Doktor raporları</h3><div class="body">' + (R_.length ? R_.map(function (x) {
          var gel = U.trim(U.get(d, x[2]));
          return '<div class="ds-rap"><div class="ds-rap-u"><b>' + esc(DS.kisiAd(x[0])) + '</b> · ' + x[3] + ' <span class="tag ' + (gel ? 'ok' : 'bekle') + '">' + (gel ? 'geldi' : 'bekleniyor') + '</span></div><div class="grid">' +
            f('Rapor sayısı / no', x[2], { ph: 'Rapor gelince yazın' }) + f('Rapor tarihi', 'kisiler.' + x[1] + '.raporTarih', { type: 'date' }) + f('Rapor sonucu (kısaca)', 'kisiler.' + x[1] + '.raporSonuc', { cls: 'full', ph: 'Ör. Basit tıbbi müdahale ile giderilebilir' }) + '</div></div>';
        }).join('') : '<p class="hint" style="margin:0">Doktor raporu gerektiren talimat yok. “Doktor raporu alınsın” talimatı ya da gözaltı eklenince burada görünür.</p>') + '</div></section>' +
        '<section class="card"><h3>Beklenen kurum cevapları</h3><div class="body">' +
          cev.map(function (t) { return isSatir(t); }).join('') +
          B.map(function (x, j) {
            var p = 'beklenen.' + j + '.';
            return '<div class="ds-bek' + (x.geldi ? ' bitti' : '') + '"><div class="grid">' + f('Beklenen yazı / kayıt', p + 'ad', { ph: 'Ör. Hastane raporu, kamera kaydı' }) + f('Kurum', p + 'kurum', { ph: 'Ör. Kaş Devlet Hastanesi' }) +
              '<div class="f"><label>Hatırlatma</label><input type="datetime-local" data-d="' + p + 'hatirlat" value="' + esc(x.hatirlat || '') + '"></div></div>' +
              '<div class="row" style="gap:10px;align-items:center">' + cb('Cevap geldi', p + 'geldi') + '<span class="spacer"></span><button type="button" class="linkbtn ds-sil" data-dsk="bsil" data-i="' + j + '">Kaldır</button></div></div>';
          }).join('') +
          (!cev.length && !B.length ? '<p class="hint" style="margin-top:0">Beklenen cevap yok.</p>' : '') +
          '<button type="button" class="btn sm" data-dsk="bekle">＋ Beklenen cevap ekle</button></div></section>';
    }
    function gecmisHtml() {
      var G = (d.gecmis || []).slice();
      if (d.olay.ihbar) G.push({ z: d.olay.ihbar, m: 'İhbar alındı' + (d.olay.ihbarSekli ? ' (' + U.low(d.olay.ihbarSekli) + ')' : '') });
      if (d.olay.intikal) G.push({ z: d.olay.intikal, m: 'Olay yerine intikal edildi' });
      if (d.olay.zaman) G.push({ z: d.olay.zaman, m: 'Olay meydana geldi' });
      if (!(d.gecmis || []).length) { if (d.savci.gorusme) G.push({ z: d.savci.gorusme, m: 'Savcı ile görüşüldü' + (U.trim(d.savci.ad) ? ': ' + U.formatName(d.savci.ad) : '') }); G.push({ z: d.olusturma, m: 'Dosya oluşturuldu' }); }
      DS.ifadeler(d).forEach(function (f0) { if (U.trim(f0.beyan && f0.beyan.metin)) G.push({ z: f0.tarih ? f0.tarih + 'T' + (f0.saat || '00:00') : f0.olusturma, k: f0.guncelleme, m: T.Ifade.TUR[f0.tur].ad + ' ifadesi alındı: ' + (T.Ifade.kisiAd(f0) || '') }); });
      G.sort(function (a, b) { return String(b.z || '').localeCompare(String(a.z || '')); });
      return '<section class="card"><h3>İşlem geçmişi</h3><div class="body"><p class="hint" style="margin-top:0">Saat, işlemin gerçek zamanıdır; uygulamaya sonradan girilen işlemlerde kayıt zamanı ayrıca yazılır.</p><ol class="ds-gec">' + G.map(function (x) {
        var kz = x.k && String(x.k).slice(0, 16) !== String(x.z).slice(0, 16);
        return '<li><time>' + (x.z ? U.dt(x.z, ' ') : '—') + '</time><span>' + esc(x.m) + (kz ? '<small class="hint"> · kayıt ' + U.dt(x.k, ' ') + '</small>' : '') + '</span></li>';
      }).join('') + '</ol></div></section>' + silinenHtml();
    }
    function kontrolAc() {
      var K = DS.kontrol(d), I = { ok: '✅', warn: '⚠️', err: '❌' }, A = App();
      A.modal('<h2>Tahkikat dosyası kontrol sonucu</h2><div class="mbody"><div class="ds-kon">' + K.L.map(function (x, j) {
        return '<div class="ds-kon-s ' + x[0] + '"><span aria-hidden="true">' + I[x[0]] + '</span><span class="ds-kon-m">' + esc(x[1]) + '</span>' + (x[2] && x[0] !== 'ok' ? '<button type="button" class="btn sm" data-kg="' + j + '">Tamamla</button>' : '') + '</div>';
      }).join('') + '</div><p class="ds-kon-o">Dosya tamamlanma oranı <b>%' + K.oran + '</b>' + (K.hata ? ' · ' + K.hata + ' eksik' : '') + (K.uyari ? ' · ' + K.uyari + ' uyarı' : '') + '</p><div class="ds-bar"><i style="width:' + K.oran + '%"></i></div></div>' +
        '<div class="mfoot"><button class="btn primary" data-x="0">Kapat</button></div>', function (el) {
        el.addEventListener('click', function (e) { var b = e.target.closest('[data-kg],[data-x]'); if (!b) return; A.closeModal(); if (b.dataset.kg != null) git(K.L[+b.dataset.kg][2]); });
      });
    }
    function git(g) {
      if (!g) return;
      if (g.dsk === 'tac') { var t = liste_t(d)[g.i]; if (t) { odak = t.id; ciz(); bagla(); window.scrollTo(0, 0); } return; }
      if (g.dsk === 'ifade') { var k = d.kisiler[g.i]; if (k) { k.ifade = true; ifadeAc(k); } return; }
      sekme = g.s || 'genel'; odak = null; if (sekme === 'genel') acik['bol-olay'] = true; ciz(); bagla(); window.scrollTo(0, 0);
    }
    function sekmeGit(s, sec) { sekme = s; odak = null; ciz(); bagla(); var el = sec ? $(sec) : $('.ds-sek'); if (el) el.scrollIntoView({ block: 'start' }); }
    function anlik(m) { geri = { m: m, snap: JSON.stringify(d) }; }
    function ciz() {
      esitle();
      var kayitli = !!S.al('dosyalar', d.id);
      var meta = '<span class="meta" id="ds-meta">' + (kayitli ? 'Kayıtlı · ' + U.dt(d.guncelleme, ' ') : 'Yazmaya başlayınca kendiliğinden kaydedilir') + '</span>';
      var t0 = odakT();
      if (t0) { main.innerHTML = '<div class="view ds ds-dt">' + detayHtml(t0, meta) + '</div>'; setTimeout(olcekle, 0); return; }
      odak = null;
      var L = liste_t(d), il = DS.ilerleme(d), top = L.filter(function (t) { return !t.iptal; }).length;
      var tmN = L.filter(function (t) { return !t.iptal && tDurum(t) === 'tamam'; }).length;
      DS.gorusmeler(d);
      var SEK = [['genel', 'Genel'], ['sahislar', 'Şahıslar (' + d.kisiler.length + ')'], ['talimatlar', 'Talimatlar (' + top + ')'], ['evraklar', 'Evraklar'], ['raporlar', 'Raporlar'], ['gecmis', 'Geçmiş']];
      var govde = sekme === 'sahislar' ? sahisHtml() : sekme === 'talimatlar' ? talimatHtml() : sekme === 'evraklar' ? evrakHtml() : sekme === 'raporlar' ? raporHtml() : sekme === 'gecmis' ? gecmisHtml() : genelHtml();
      main.innerHTML = '<div class="view ds ds-cal"><div class="bn-top"><button class="btn sm" data-nav="tahkikat">← Tahkikatlarım</button>' + gecisHtml() + meta + '</div>' +
        '<div class="ds-bas"><div class="ds-bas-u"><h1>' + esc(basBaslik()) + '</h1><button type="button" class="tkl-fav' + (d.favori ? ' on' : '') + '" data-dsk="fav" aria-pressed="' + !!d.favori + '" title="Favorilere ekle">' + (d.favori ? '★' : '☆') + '</button></div>' +
        '<p class="ds-bas-m ds-ozet">' + esc(basAlt()) + '</p>' +
        (top ? '<div class="ds-bar" aria-hidden="true"><i style="width:' + il.yuzde + '%"></i></div><p class="ds-bas-o">%' + il.yuzde + ' · ' + top + ' talimat • ' + tmN + ' tamamlandı</p>' : '') + '</div>' +
        (d.taslak ? '<div class="banner">Bu olay henüz savcıya arz edilmedi. <button type="button" class="linkbtn" data-dsk="arz">Savcı görüşmesini gir ›</button></div>' : '') +
        (d.tamamlandi ? '<div class="banner ds-bitti-b">✓ Tahkikat ' + U.dt(d.tamamlandi, ' ') + ' tarihinde tamamlandı. <button type="button" class="linkbtn" data-dsk="tamamla">Yeniden aç</button></div>' : '') +
        (geri ? '<div class="banner ds-geri">' + esc(geri.m) + ' <button type="button" class="linkbtn" data-dsk="geriAl">Geri al</button></div>' : '') +
        '<div class="ds-sek" role="tablist">' + SEK.map(function (x) { return '<button type="button" role="tab" data-dsk="sekme" data-s="' + x[0] + '" aria-selected="' + (sekme === x[0]) + '" class="' + (sekme === x[0] ? 'on' : '') + '">' + x[1] + '</button>'; }).join('') + '</div>' +
        '<div class="ds-govde">' + govde + '</div></div>';
    }
    function GENEL_BOLUM() {
      var FA = D.FAALIYET_S_AD;
      return '' + bolum('olay', 'Olay bilgileri' + (U.trim(d.olay.yer) ? '' : ' <span class="tag bad">eksik</span>'), '<div class="grid">' +
          '<div class="f"><label>Olay / ihbar saati</label><div class="row"><input type="datetime-local" data-d="olay.zaman" value="' + esc(d.olay.zaman) + '"><button type="button" class="btn sm" data-simdi="olay.zaman">Şimdi</button></div></div>' +
          f('Tahkikat numarası', 'no', { ph: 'Ör. 2026/125' }) + f('Olay yeri', 'olay.yer', { ph: 'Andifli Mahallesi' }) + sel('Nasıl müdahale edildi?', 'olay.faaliyet', Object.keys(FA).map(function (x) { return [x, FA[x]]; })) +
          f('Suç (birden fazlaysa virgülle)', 'olay.suc', { ph: 'Kasten Yaralama, Tehdit' }) + f('Soruşturma No (varsa)', 'olay.sorusturma') +
          f('Olayın kısa anlatımı', 'olay.anlatim', { ta: 1, cls: 'full', ph: 'Ör. şahıslar arasında çıkan tartışmanın kavgaya dönüşmesi sonucu Ahmet KOPER isimli şahsın yaralandığı', hint: '“…yaralandığı” gibi bitirirseniz “…tespit edilmiştir” diye tamamlanır.' }) +
          '</div>') +
        bolum('savci', 'Nöbetçi Cumhuriyet savcısı' + (U.trim(d.savci.ad) ? '' : ' <span class="tag bad">eksik</span>'), '<div class="grid">' +
          f('Savcının adı soyadı', 'savci.ad', { fmt: 'name' }) + f('Savcılık yeri (ilçe)', 'savci.yer', { fmt: 'title' }) +
          '<div class="f"><label>Görüşme saati</label><div class="row"><input type="datetime-local" data-d="savci.gorusme" value="' + esc(d.savci.gorusme) + '"><button type="button" class="btn sm" data-simdi="savci.gorusme">Şimdi</button></div></div>' +
          '</div>') +
bolum('pers', 'Personel ve ekler', '<div class="grid g3">' +
          sel('Düzenleyen (1. imza)', 'pers.p1', persOpt()) + sel('2. imza', 'pers.p2', persOpt()) + sel('Hazır bulunan', 'pers.p3', persOpt('— 2. imza ile aynı —')) + '</div>' +
          '<div class="row" style="margin:4px 0 10px" id="ds-tim">' + A.timDugmesi(d.pers, 'data-dsk') + '</div>') +
        '';
    }
    /* Savcı görüşme tutanağına yazılacak talimat metni */
    function tutMetin() {
      return '<section class="card"><div class="body">' +
        '<details class="mdk" style="margin-top:0"><summary>Tutanağa yazılacak metin <span class="tag ' + (d.talimat == null ? 'auto' : 'edit') + '" id="ds-tdur">' + (d.talimat == null ? 'Otomatik' : 'Elle düzenlendi') + '</span></summary>' +
        '<textarea id="ds-talimat" rows="7" class="inp" style="width:100%">' + esc(talimat(d)) + '</textarea>' +
        '<div class="row" style="gap:8px;align-items:center"><span class="hint" style="flex:1">Savcı görüşme tutanağına madde madde yazılır. Elle değiştirirseniz sabitlenir.</span><button type="button" class="linkbtn" data-dsk="toto"' + (d.talimat == null ? ' hidden' : '') + '>Otomatiğe döndür</button></div></details></div></section>';
    }
    /* ---------- Talimat sayfası: sırasıyla yapılacaklar ve ifade önizlemesi ---------- */
    var ADIM = {
      foto: ['Olay yerini önce genel, sonra yakın planda fotoğraflayın; delil ve izleri ölçekle birlikte çekin.', 'Fotoğrafları çıktı alıp açıklamalarını yazın.', 'Dosyaya “Olay Yeri Fotoğrafları” olarak ekleyin.'],
      kayit: ['Olayla ilgili belge ve kamera kayıtlarını toplayın.', 'Kayıtları CD/USB belleğe aktarın; kimden, ne zaman alındığını tutanağa yazın.', 'Dosyaya ekleyin.'],
      kaza: ['Kaza tespit tutanağını/raporunu düzenleyin veya ilgili birimden temin edin.', 'Dosyaya “Kaza Tespit Raporu” olarak ekleyin.'],
      ekran: ['Müştekinin telefonundaki ilgili yazışma ve mesajları açtırın.', 'Gönderen numara veya kullanıcı adı, tarih ve saat görünecek şekilde ekran görüntülerini alın.', 'Görüntülerin çıktısını alıp müştekiye imzalatın.', 'Dosyaya “Ekran Görüntüleri” olarak ekleyin.'],
      telinc: ['Telefonun sahibine incelemeye rızası olup olmadığını sorun.', 'Rıza varsa rızasını ve inceleme sonucunu tutanağa bağlayın.', 'Rıza yoksa incelemeye geçmeyin; durumu savcıya bildirip talimat alın (CMK 134).'],
      seskayit: ['Kaydı sunan kişiye kaydın nasıl ve ne zaman elde edildiğini sorup ifadesine yazın.', 'Kaydı CD/USB belleğe aktarın ve teslim alma tutanağı düzenleyin.', 'Kaydın dökümünü yazın ya da savcının talimatına göre bilirkişiye gönderin.'],
      aramael: ['Arama için hâkim kararı ya da gecikmesinde sakınca varsa savcının yazılı emri olmalı (CMK 119).', 'Savcı yoksa konut, işyeri ve kapalı yerlerde ihtiyar heyetinden veya komşulardan iki kişiyi hazır bulundurun (CMK 119/4).', 'Arama ve el koyma tutanağını düzenleyin; el konulan eşyayı tek tek yazın.', 'Hâkim kararı olmadan yapılan el koymayı 24 saat içinde hâkim onayına sunmak üzere savcıya bildirin (CMK 127/3).'],
      kriminal: ['Eşyayı ayrı ayrı ambalajlayıp mühürleyin.', 'Delil zinciri (muhafaza) belgesini düzenleyin.', 'Üst yazı ile kriminal laboratuvarına gönderin; gönderim tarih ve sayısını not alın.'],
      muzekkere: ['Aşağıdaki örneklerden uygun olanı kopyalayıp kendi bilgilerinizle düzenleyin.', 'Müzekkereyi savcının onayına sunun.', 'Gönderim tarihini not alın; cevap gelince dosyaya ekleyin.'],
      tedbir: ['Mağdura 6284 sayılı Kanun kapsamındaki koruyucu tedbirleri anlatın.', 'Tedbir isteyip istemediğini ve gerekçesini ifadesine yazın.', 'Talebi savcıya bildirin; talimata göre aile mahkemesi veya mülki amire iletin.'],
      aleniyet: ['Olay yerinin herkese açık bir yer olup olmadığını tespit edin.', 'Olay sırasında orada başka kişilerin bulunup bulunmadığını öğrenin.', 'Bunu aşağıdaki tespitlere ve ifadelere açıkça yazın.'],
      kamera: ['Olay yeri çevresindeki işyeri, konut ve yol kameralarını belirleyin.', 'Kayıtları inceleyip olayla ilgili görüntüleri CD/USB belleğe alın.', 'Olayı gören tanık olup olmadığını araştırın.', 'Kamera ve tanık araştırma tutanağını düzenleyin.'],
      arastirma: ['Savcının istediği hususu araştırın.', 'Sonucu araştırma tutanağına yazın.']
    };
    function dolu(v) { return !!U.trim(v || ''); }
    function adimlar(t) {
      var h = havuzBul(t.h), k = t.k ? kisiBul(d, t.k) : null, oi = d.olayIs, A2 = [];
      function a(ad, ok, not) { A2.push({ ad: ad, ok: ok, not: not || '' }); }
      if (h && h.rol && k) {
        var tc = U.trim(k.tc), kim = dolu(k.ad) && !!tc && U.tcValid(tc);
        a('Adı soyadı ve T.C. kimlik no', kim, !dolu(k.ad) ? 'Adı yazılmadı.' : !tc ? 'T.C. kimlik no boş. “KPS metninden doldur” ile yapıştırabilirsiniz.' : !U.tcValid(tc) ? 'T.C. kimlik no hatalı görünüyor.' : '');
        if (h.etki && h.etki.ifade) {
          var eks = [['baba', 'baba adı'], ['anne', 'anne adı'], ['dogumYeri', 'doğum yeri'], ['dogumTarihi', 'doğum tarihi'], ['adres', 'adres'], ['cins', 'cinsiyet']].filter(function (x) { return !dolu(k[x[0]]); }).map(function (x) { return x[1]; });
          a('Baba-anne adı, doğum yeri ve tarihi, adres, cinsiyet', !eks.length, eks.length ? 'Eksik: ' + eks.join(', ') + '.' : '');
          var ck = cocuk(d, k);
          a('18 yaş kontrolü ve avukat', ck === false || (ck === true && !!k.av), ck == null ? 'Doğum tarihini yazın ya da “18 yaşından büyük mü?” sorusunu cevaplayın.' : ck === true && !k.av ? '18 yaşından küçük: ifade avukatlı matbu ile alınmalı.' : ck === true ? 'Avukatlı matbu seçildi.' : '');
          if (k.rol === 'supheli') a('Şüpheli ve sanık hakları formu', undefined, 'Evrakla birlikte basılır; ifadeden önce okutup imzalatın.');
          var fx = DS.ifadeBul(d, k);
          a('İfadeyi alın (beyanı yazın)', !!(fx && dolu(fx.beyan.metin)), fx ? (dolu(fx.beyan.metin) ? '' : 'İfade açıldı, beyan henüz yazılmadı.') : '“İfadeyi al” düğmesine basın.');
          a('Önizlemeden kontrol edin, yazdırıp imzalatın', undefined, 'Önizleme aşağıda; eksikler kırmızı ve sarı kutularda.');
          if (h.id === 'serbest') a('Serbest bırakılma saati', !!k.serbestZaman, 'İfade bitince şüpheliyi serbest bıraktığınız saati yazın.');
        } else if (h.id === 'gozalti' || h.id === 'sevk') {
          a('Yakalama saati', !!k.yakZaman);
          a('Haklar formu ve yakalama tutanağı', undefined, 'Evrakla birlikte kendiliğinden basılır; şüpheliye okutup imzalatın.');
          a('Yakınına haber verme', !!(k.gz && dolu(k.gz.yakinAd)), 'Haber verilen yakının adını ve saatini yazın.');
          a('Gözaltına alınma saati', !!(k.gz && k.gz.giris));
          a('Adli muayene', undefined, 'Doktor istem yazısı evrakla basılır; muayene maddelerini aşağıdan seçin.');
          a(h.id === 'sevk' ? 'Sevk: çıkış saati ve çıkış muayenesi' : 'Gözaltından çıkış saati', !!(k.gz && k.gz.cikis), 'Gözaltı süresi kendiliğinden takip edilir.');
        } else if (h.id === 'doktor') {
          a('Muayene maddeleri', !!(k.doktorMadde && k.doktorMadde.length), 'Doktor istem yazısına yazılacak maddeleri seçin.');
          a('Doktor istem yazısı', undefined, 'Evrakla birlikte basılır.');
          a('Rapor tarihi ve numarası', dolu(k.raporNo), 'Rapor gelince yazın.');
        } else if (h.id === 'delil') a('Delil ve dokümanlar', dolu(k.deliller), 'En alttaki kutuya “Belge adı|sayfa” diye yazın.');
        else a('Yapıldı olarak işaretleyin', !!(d.yapildi && d.yapildi[t.id]));
      } else if (h && h.olay) {
        var x = h.olay;
        if (ADIM[x]) ADIM[x].forEach(function (s) { a(s); });
        if (x === 'gorgu' || x === 'elkoyma') { a('Olay yerinde yapılan tespitler', dolu(oi.tespit)); if (x === 'elkoyma') a('El konulan eşya listesi', dolu(oi.esya) || !!oi.esyaYok, oi.esyaYok && !dolu(oi.esya) ? 'El konulacak eşyaya rastlanmadı olarak işaretlendi.' : 'Eşyaya rastlanmadıysa aşağıdan işaretleyin. Hâkim kararı olmadan yapılan el koyma 24 saat içinde hâkim onayına sunulur (CMK 127/3).'); }
        if (x === 'zarar') a('Zarar tespiti', dolu(oi.zararTespit));
        if (x === 'kroki') { a('Kroki açıklamaları', dolu(oi.krokiAciklama)); a('Krokiyi olay yerinde çizin', !!(oi.yapildi && oi.yapildi.kroki)); }
        if (x !== 'kamera' && x !== 'arastirma') a('Tutanak saati', !!oi.zaman);
        else a('Yapıldı olarak işaretleyin', !!(oi.yapildi && oi.yapildi[x]));
      } else if (h && h.id === 'ikmalen') {
        a('Diğer talimatlar tamamlansın', undefined, 'Aşağıdaki talimatlar bitince evrak üst yazı ile gönderilir.');
        liste_t(d).forEach(function (o, j) { if (o !== t) a((j + 1) + '. ' + DS.talimatYaz(d, o), tDurum(o) === 'tamam'); });
      } else {
        if (h && ADIM[h.id]) ADIM[h.id].forEach(function (s) { a(s); });
        a('Yapıldı olarak işaretleyin', !!(d.yapildi && d.yapildi[t.id]));
      }
      var spA = matbuSpec(h);
      if (spA && !(h.rol && !k)) {
        var son = A2.length && /^Yapıldı/.test(A2[A2.length - 1].ad) ? A2.pop() : null;
        a('Matbu tutanağı doldurun', tutDolu(d, t, spA), 'Önizlemede eksikleri görürsünüz; boş bıraktığınız alanlar noktalı kalır.');
        if (son) A2.push(son);
      }
      return A2;
    }
    function adimIc(t) {
      var L = adimlar(t); if (!L.length) return '';
      var kalan = L.filter(function (s) { return s.ok === false; }).length;
      return '<h3>Sırasıyla yapılacaklar' + (L.some(function (s) { return s.ok != null; }) ? '<span class="right ' + (kalan ? 'ds-acik' : 'ds-bitti') + '">' + (kalan ? kalan + ' eksik' : '✓ Tamam') + '</span>' : '') + '</h3><div class="body"><ol class="ds-adimlar">' +
        L.map(function (s, j) {
          var c = s.ok === true ? 'ok' : s.ok === false ? 'eksik' : 'bilgi';
          return '<li class="' + c + '"><span class="ds-ai">' + (s.ok === true ? '✓' : j + 1) + '</span><span><b>' + esc(s.ad) + '</b>' + (s.not && s.ok !== true ? '<small>' + esc(s.not) + '</small>' : '') + '</span></li>';
        }).join('') + '</ol></div>';
    }
    /* İfade önizlemesi: alınmış ifade varsa o (kimlikteki boş alanlar kişi kartından tamamlanır), yoksa kişi kartından taslak */
    function ifadeTaslak(k) {
      var f = DS.ifadeBul(d, k), kk = DS.ifadeKimlik(d, k);
      if (f) {
        if (!f.kisi.elle) { var ch = false; Object.keys(kk).forEach(function (x) { if (x !== 'cins' && !dolu(f.kisi[x]) && dolu(kk[x])) { f.kisi[x] = kk[x]; ch = true; } }); if (ch) S.yaz('ifadeler', f); }
        return f;
      }
      f = T.Ifade.yeni(ifTur(k)); f.kisi = kk; f.av.var = !!k.av;
      var ds = T.Kontrol.esle(d.olay.suc); if (ds) f.suc = ds.id;
      return f;
    }
    function onizIc(k) {
      var f = ifadeTaslak(k), ks = T.Ifade.kontrol(f), LB = { err: 'Hata', warn: 'Eksik' };
      return '<h3>İfade önizlemesi' + (DS.ifadeBul(d, k) ? '' : ' <span class="tag auto">taslak</span>') + '<span class="right ' + (ks.length ? 'ds-acik' : 'ds-bitti') + '">' + (ks.length ? ks.length + ' eksik' : '✓ Eksik yok') + '</span></h3><div class="body">' +
        '<div class="issues">' + (ks.length ? ks.map(function (u) { return '<div class="issue ' + u[0] + '"><b>' + LB[u[0]] + '</b><span>' + esc(u[1]) + '</span></div>'; }).join('') : '<div class="issue ok"><b>Tamam</b><span>Eksik görünmüyor.</span></div>') + '</div>' +
        '<div class="prev-scroll ds-prev"><div class="prev-pages" id="ds-ifprev">' + T.Ifade.sayfa(f, false) + '</div></div></div>';
    }
    /* Matbu tutanak alanları (talimat sayfasında) */
    function matbuForm(t, sp) {
      var v = tutVeri(d, t), yol = 'tutanak.' + t.id + '.', sec = '';
      if (sp.kisi) {
        var ad_ = d.kisiler.filter(function (x) { return sp.kisi.indexOf(x.rol) >= 0; }), cur = tutKisi(d, t, sp);
        sec = '<div class="f"><label>İlgili kişi</label><select data-d="' + yol + 'kisi"><option value="">— Seçiniz —</option>' +
          ad_.map(function (x) { return '<option value="' + x.id + '"' + (cur === x ? ' selected' : '') + '>' + esc(ad(x)) + ' (' + ROL[x.rol].ad + ')</option>'; }).join('') + '</select></div>' +
          f('Dosyada kayıtlı değilse adı soyadı', yol + 'disAd', { ph: 'Ör. Hasan KAYA', fmt: 'name', hint: 'Kişi seçilmezse buraya yazılan ad tutanağa ve imza yerine yazılır.' }) +
          f('Sıfatı', yol + 'disSifat', { ph: 'Ör. İşyeri Sahibi' });
      }
      return '<h4 class="sub-h ds-mt-h">Matbu tutanak: ' + esc(sp.ad) + '</h4><p class="hint" style="margin:0 0 8px">Doldurduğunuz alanlar tutanağa yazılır; boş bıraktıklarınız noktalı kalır, elle doldurursunuz. Doldurulan tutanak evraka ve ek listesine girer.</p><div class="grid">' + sec +
        sp.alan.map(function (a) { return f(a[1], yol + a[0], { ta: 1, cls: 'full', rows: 2, ph: a[2] || '' }); }).join('') +
        '<div class="f"><label>Tutanak saati</label><div class="row"><input type="datetime-local" data-d="' + yol + 'zaman" value="' + esc(v.zaman || '') + '"><button type="button" class="btn sm" data-simdi="' + yol + 'zaman">Şimdi</button></div></div></div>';
    }
    function tutDocs(t) {
      var h = havuzBul(t.h), sp = matbuSpec(h);
      if (sp) return [DS.matbuDoc(d, t)];
      if (h && h.id === 'aleniyet') return olayDoc('gorgu');
      return h && h.olay ? olayDoc(h.olay) : [];
    }
    function tutOnizIc(t) {
      var docs = tutDocs(t); if (!docs.length) return '';
      var h = havuzBul(t.h), sp = matbuSpec(h), eks = [], oi = d.olayIs;
      if (sp) {
        var v = tutVeri(d, t);
        if (sp.kisi && !tutKisiAd(d, t, sp)) eks.push('İlgili kişi seçilmedi; tutanakta adı ve imzası noktalı kalır.');
        sp.alan.forEach(function (a) { if (!dolu(v[a[0]])) eks.push(a[1] + ' boş; tutanakta noktalı kalır.'); });
        if (!v.zaman) eks.push('Tutanak saati yazılmadı.');
      } else if (h && h.id === 'aleniyet') {
        if (!dolu(oi.tespit)) eks.push('Olay yerinde yapılan tespitler boş.');
        if (!oi.zaman) eks.push('Tutanak saati yazılmadı.');
      } else if (h && h.olay) {
        var x = h.olay;
        if ((x === 'gorgu' || x === 'elkoyma') && !dolu(oi.tespit)) eks.push('Olay yerinde yapılan tespitler boş.');
        if (x === 'elkoyma' && !dolu(oi.esya) && !oi.esyaYok) eks.push('El konulan eşya yazılmadı; eşyaya rastlanmadıysa “El konulacak eşyaya rastlanmadı” kutusunu işaretleyin.');
        if (x === 'zarar' && !dolu(oi.zararTespit)) eks.push('Zarar tespiti boş.');
        if (x === 'kroki' && !dolu(oi.krokiAciklama)) eks.push('Kroki açıklamaları boş; noktalı satırlar basılır.');
        if (!oi.zaman) eks.push('Tutanak saati yazılmadı.');
      }
      if (!d.pers || !d.pers.p1) eks.push('Düzenleyen personel seçilmedi (ana ekran → Personel ve ekler).');
      return '<h3>Tutanak önizlemesi<span class="right ' + (eks.length ? 'ds-acik' : 'ds-bitti') + '">' + (eks.length ? eks.length + ' eksik' : '✓ Eksik yok') + '</span></h3><div class="body">' +
        '<div class="issues">' + (eks.length ? eks.map(function (e) { return '<div class="issue warn"><b>Eksik</b><span>' + esc(e) + '</span></div>'; }).join('') : '<div class="issue ok"><b>Tamam</b><span>Eksik görünmüyor.</span></div>') + '</div>' +
        '<div class="prev-scroll ds-prev"><div class="prev-pages" id="ds-ifprev">' + T.Html.pages(docs, st()) + '</div></div>' +
        '<div class="ds-dt-eylem" style="margin-top:10px"><button type="button" class="btn primary" data-dsk="tyazdir">Bu tutanağı yazdır</button></div></div>';
    }
    function olcekle() {
      var pv = $('#ds-ifprev'), sc = pv && pv.parentNode; if (!pv || !sc.clientWidth) return;
      var cs = getComputedStyle(sc), w = sc.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
      pv.style.zoom = Math.max(0.3, Math.min(1, w / (21 / 2.54 * 96))).toFixed(3);
    }
    function dtTazele() {
      var t = odakT(); if (!t) return;
      var ad = $('#ds-adim'); if (ad) ad.innerHTML = adimIc(t);
      var oz = $('#ds-oniz'), k = t.k ? kisiBul(d, t.k) : null; if (oz && (k || oz.dataset.tur === 'tut')) { var y = oz.querySelector('.prev-scroll'), st0 = y ? y.scrollTop : 0; oz.innerHTML = oz.dataset.tur === 'tut' ? tutOnizIc(t) : onizIc(k); olcekle(); var y2 = oz.querySelector('.prev-scroll'); if (y2) y2.scrollTop = st0; }
    }
    /* Talimatın kendi sayfası */
    /* Görev takibi: talimatı tim personeline atama, hatırlatma, cevap bekleniyor, iptal, sonuç notu */
    function gorevKart(t, i) {
      var P = st().personel || [], p = 'talimatlar.' + i + '.', dolu = t.gorevli || t.hatirlat || t.cevap || t.iptal || U.trim(t.sonuc);
      var a = acik['bol-gorev']; if (a == null) a = !!dolu;
      var oz = [t.gorevli && S.person(t.gorevli) ? U.formatName(S.person(t.gorevli).ad) : '', t.hatirlat ? 'hatırlatma ' + U.dt(t.hatirlat, ' ') : '', t.cevap ? 'cevap bekleniyor' : '', t.iptal ? 'iptal' : ''].filter(Boolean).join(' · ');
      return '<details class="card ds-gorev"' + (a ? ' open' : '') + ' data-acik="bol-gorev"><summary><b>Görev takibi</b><span class="hint">' + esc(oz || 'Personel, hatırlatma, cevap bekleniyor') + '</span></summary><div class="body"><div class="grid">' +
        '<div class="f"><label>Görevli personel</label><select data-d="' + p + 'gorevli"><option value="">Atanmadı</option>' + P.map(function (x) { return '<option value="' + x.id + '"' + (t.gorevli === x.id ? ' selected' : '') + '>' + esc(U.formatName(x.ad)) + (x.rutbe ? ' (' + esc(x.rutbe) + ')' : '') + '</option>'; }).join('') + '</select>' +
          (P.length ? '' : '<div class="hint">Personel Sabit Bilgiler → Timim bölümünden gelir.</div>') + '</div>' +
        '<div class="f"><label>Hatırlatma (son işlem) zamanı</label><input type="datetime-local" data-d="' + p + 'hatirlat" value="' + esc(t.hatirlat || '') + '"><div class="hint">Bu zaman gelince Ana Sayfa’da ve Görevler’de “acil” görünür.</div></div>' +
        '<label class="chk full"><input type="checkbox" data-d="' + p + 'cevap"' + (t.cevap ? ' checked' : '') + '> Cevap bekleniyor (rapor, kurum yazısı, kamera kaydı…)</label>' +
        '<label class="chk full"><input type="checkbox" data-d="' + p + 'iptal"' + (t.iptal ? ' checked' : '') + '> İptal edildi (yapılmayacak)</label>' +
        '<div class="f full"><label>Sonuç / not</label><textarea rows="2" data-d="' + p + 'sonuc" placeholder="Ör. Kamera kaydı yok, işyeri sahibi kaydın 3 gün tutulduğunu beyan etti">' + esc(t.sonuc || '') + '</textarea></div>' +
        '</div></div></details>';
    }
    function detayHtml(t, meta) {
      var L = liste_t(d), i = L.indexOf(t), h = havuzBul(t.h), k = t.k ? kisiBul(d, t.k) : null, du = tDurum(t), oi = 'olayIs.';
      var ne = '', govde = '', onz = '';
      if (h && h.rol) {
        if (!k) govde = '<div class="issue warn"><b>Uyarı</b><span>Bu talimatın kişisi dosyadan çıkarılmış. Talimatı listeden silebilirsiniz.</span></div>';
        else {
          var ki = d.kisiler.indexOf(k);
          if (acik[k.id] == null) acik[k.id] = true;
          if (h.etki && h.etki.ifade) {
            var fx = DS.ifadeBul(d, k);
            ne = 'Kişinin kimliğini doldurun (KPS metninden doldurabilirsiniz), sonra ifadesini alın.';
            govde += '<div class="ds-dt-eylem"><button type="button" class="btn primary" data-dsk="ifade" data-i="' + ki + '">' + (fx ? 'İfadeyi aç' : 'İfadeyi al') + '</button></div>';
            if (h.id === 'serbest') {
              ne = 'Şüphelinin ifadesini alın, sonra serbest bırakıldığı saati yazın.';
              govde += '<div class="grid"><div class="f"><label>Serbest bırakılma saati</label><div class="row"><input type="datetime-local" data-d="kisiler.' + ki + '.serbestZaman" value="' + esc(k.serbestZaman || '') + '"><button type="button" class="btn sm" data-simdi="kisiler.' + ki + '.serbestZaman">Şimdi</button></div><div class="hint">Gözaltına alınmadıysa Sevk / Serbest Bırakma Tutanağı basılmaz.</div></div></div>';
            }
            onz = '<section class="card ds-oniz" id="ds-oniz" data-tur="ifade">' + onizIc(k) + '</section>';
          } else if (h.id === 'gozalti' || h.id === 'sevk') ne = 'Yakalama ve gözaltı saatlerini, haber verilen yakını ve üst aramayı doldurun. Gözaltı süresi kendiliğinden takip edilir; çıkışta çıkış saatini yazın.';
          else if (h.id === 'doktor') ne = 'Kişinin kimliğini doldurun ve muayene maddelerini seçin; doktor istem yazısı evrakla basılır. Rapor gelince tarih ve numarasını yazın.';
          else if (h.id === 'delil') ne = 'Kişinin sunduğu delil ve dokümanları en alttaki kutuya “Belge adı|sayfa” diye yazın; ek listesine girer.';
          else {
            ne = 'Talimatın gereğini yapın; isterseniz aşağıdaki matbu tutanağı doldurun. Bitince “Yapıldı” işaretleyin.';
            var spk = matbuSpec(h);
            if (spk) { govde += matbuForm(t, spk); onz = '<section class="card ds-oniz" id="ds-oniz" data-tur="tut">' + tutOnizIc(t) + '</section>'; }
            govde += '<label class="chk ds-yapildi"><input type="checkbox" data-yapt="' + t.id + '"' + (d.yapildi && d.yapildi[t.id] ? ' checked' : '') + '> <b>Yapıldı</b></label>';
          }
          govde += kisiKart(k, ki);
        }
      } else if (h && h.olay) {
        var x = h.olay, doc = olayDoc(x);
        if (x === 'gorgu' || x === 'elkoyma') {
          ne = 'Olay yerinde yaptığınız tespitleri yazın' + (x === 'elkoyma' ? ', el konulan eşyayı satır satır girin' : '') + '. Tutanak bu bilgilerle hazırlanır.';
          govde += '<div class="grid">' + f('Olay yerinde yapılan tespitler', oi + 'tespit', { ta: 1, cls: 'full', rows: 4, ph: 'Ör. olay yerinin herkese açık bir cadde olduğu, kaldırımda kan lekeleri bulunduğu görülmüştür' }) +
            (x === 'elkoyma' ? f('El konulan eşya (her satır bir kalem)', oi + 'esya', { ta: 1, cls: 'full', rows: 3 }) + cb('El konulacak eşyaya rastlanmadı', oi + 'esyaYok', { cls: 'full' }) : '');
        } else if (x === 'zarar') {
          ne = 'Olay yerinde tespit ettiğiniz zararı yazın.';
          govde += '<div class="grid">' + f('Zarar tespiti', oi + 'zararTespit', { ta: 1, cls: 'full', rows: 4, ph: 'Ör. işyerinin vitrin camının kırıldığı, kapı kilidinin zorlandığı görülmüştür', hint: 'Tutanağa “Olay yerinde yapılan incelemede; …” diye girer.' });
        } else if (x === 'kroki') {
          ne = 'Kroki boş bir çizim alanıyla basılır, olay yerinde elle çizilir. Numaralı açıklamaları buraya yazın; çizince “Yapıldı” işaretleyin.';
          govde += '<div class="grid">' + f('Kroki açıklamaları (her satır bir numara)', oi + 'krokiAciklama', { ta: 1, cls: 'full', rows: 4, ph: 'Mağdurun aracı\nKırık cam parçaları\nGüvenlik kamerası' });
        } else {
          ne = (x === 'kamera' ? 'Olay yeri çevresindeki kameraları ve tanıkları araştırın; sonucu aşağıdaki matbu tutanağa yazın.' : 'Araştırmanın sonucunu aşağıdaki matbu tutanağa yazın.') + ' Bitince “Yapıldı” işaretleyin.';
          govde += '<div class="grid">';
        }
        if (x !== 'kamera' && x !== 'arastirma') govde += '<div class="f"><label>Tutanak saati</label><input type="datetime-local" data-d="' + oi + 'zaman" value="' + esc(d.olayIs.zaman) + '"></div>' +
          f('Hazır bulunan (isteğe bağlı)', oi + 'hazirAd', { fmt: 'name' }) + f('Sıfatı', oi + 'hazirSifat', { ph: 'İşyeri Sahibi' });
        govde += '</div>';
        if (matbuSpec(h)) govde += matbuForm(t, matbuSpec(h));
        if (x === 'kroki' || x === 'kamera' || x === 'arastirma') govde += '<label class="chk ds-yapildi"><input type="checkbox" data-yap="' + x + '"' + (d.olayIs.yapildi && d.olayIs.yapildi[x] ? ' checked' : '') + '> <b>Yapıldı</b></label>';
        if (doc.length || matbuSpec(h)) onz = '<section class="card ds-oniz" id="ds-oniz" data-tur="tut">' + tutOnizIc(t) + '</section>';
      } else {
        ne = h && h.ozel ? 'Kendi eklediğiniz talimat. Gereğini yapınca “Yapıldı” işaretleyin.' : 'Talimatın gereğini yapın, bitince “Yapıldı” işaretleyin.' + (h && h.ek ? ' İşaretleyince “' + h.ek + '” ek listesine girer.' : '');
        if (h && h.id === 'aleniyet') {
          govde += '<div class="grid">' + f('Olay yerinde yapılan tespitler', 'olayIs.tespit', { ta: 1, cls: 'full', rows: 3, ph: 'Ör. olay yerinin herkese açık bir cadde olduğu, olay sırasında çevrede başka kişilerin bulunduğu', hint: 'Bu metin Olay Yeri Görgü Tespit Tutanağına yazılır; tutanak evraka girer.' }) +
            '<div class="f"><label>Tutanak saati</label><div class="row"><input type="datetime-local" data-d="olayIs.zaman" value="' + esc(d.olayIs.zaman) + '"><button type="button" class="btn sm" data-simdi="olayIs.zaman">Şimdi</button></div></div></div>';
          onz = '<section class="card ds-oniz" id="ds-oniz" data-tur="tut">' + tutOnizIc(t) + '</section>';
        }
        if (h && h.id === 'muzekkere' && T.Kontrol && T.Kontrol.INTERNET) {
          var IN = T.Kontrol.INTERNET;
          govde += '<p>' + esc(IN.aciklama) + '</p><ol>' + IN.adimlar.map(function (a) { return '<li><b>' + esc(a[0]) + ':</b> ' + esc(a[1]) + '</li>'; }).join('') + '</ol>' +
            IN.ornekler.map(function (o, j) { return '<details class="mdk"><summary>Örnek müzekkere: ' + esc(o[0]) + '</summary><pre class="ds-pre">' + esc(o[1]) + '</pre><button type="button" class="btn sm" data-dsk="tkopya" data-j="' + j + '">Metni kopyala</button></details>'; }).join('');
        }
        if (matbuSpec(h)) { govde += matbuForm(t, matbuSpec(h)); onz = '<section class="card ds-oniz" id="ds-oniz" data-tur="tut">' + tutOnizIc(t) + '</section>'; }
        govde += '<label class="chk ds-yapildi"><input type="checkbox" data-yapt="' + t.id + '"' + (d.yapildi && d.yapildi[t.id] ? ' checked' : '') + '> <b>Yapıldı</b></label>' +
          f('Not (isteğe bağlı; yalnız sizin için)', 'talimatlar.' + i + '.not', { ta: 1, rows: 2, cls: 'full', ph: 'Ör. müzekkere 12.12 tarihinde yazıldı, cevap bekleniyor' });
      }
      return '<div class="bn-top"><button class="btn sm" data-dsk="tgeri">← Talimatlar</button>' + meta + '</div>' +
        '<div class="ds-dt-bas"><span class="ds-tno">' + (i + 1) + '/' + L.length + '</span><span class="tag ' + DUR_C[du] + '" id="ds-dt-dur">' + du + '</span></div>' +
        '<h1 class="ds-dt-h">' + esc(DS.talimatYaz(d, t)) + '</h1>' +
        (ne ? '<div class="ds-dt-ne"><small>Yapılacak</small>' + esc(ne) + '</div>' : '') +
        '<section class="card ds-adim" id="ds-adim">' + adimIc(t) + '</section>' +
        (onz ? '<div class="ds-dt-iki"><section class="card"><div class="body">' + govde + '</div></section>' + onz + '</div>' : '<section class="card"><div class="body">' + govde + '</div></section>') +
        gorevKart(t, i) +
        '<div class="row ds-dt-yonet"><button type="button" class="linkbtn" data-dsk="tduz" data-i="' + i + '">✎ Metni bu dosya için düzenle</button>' + (i ? '<button type="button" class="linkbtn" data-dsk="tyuk" data-i="' + i + '">↑ Sırada bir üste al</button>' : '') +
        '<button type="button" class="linkbtn ds-sil" data-dsk="tsil" data-i="' + i + '">Talimatı sil</button></div>' +
        '<div class="tk-alt yan ds-dt-alt"><button type="button" class="btn tk-btn tk-ikincil" data-dsk="tgeri">‹ Talimatlar</button>' +
        (i < L.length - 1 ? '<button type="button" class="btn primary tk-btn" data-dsk="tac" data-i="' + (i + 1) + '">Sonraki talimat ›</button>' : '<button type="button" class="btn primary tk-btn" data-dsk="tgeri">Bitti, talimatlara dön</button>') + '</div>';
    }
    /* Havuzdan talimat ekle; kişiye aitse kişi sorulur. Pencere açık kalır, sırayla birden fazla talimat eklenir. */
    function talimatEkle(h, k, kapat) {
      var t = talimatKoy(d, h, k);
      degisti(true);
      if (kapat) { App().closeModal(); App().toast('Talimat eklendi: ' + DS.talimatYaz(d, t), 'ok'); }
      else havuzAc(DS.talimatYaz(d, t));
    }
    function havuzAc(son) {
      var A = App(), H = havuzTum().filter(function (h) { return !h.gizli; }), gr = [];
      H.forEach(function (h) { var g = h.ozel ? 'Benim talimatlarım' : h.grup; if (gr.indexOf(g) < 0) gr.push(g); });
      A.modal('<h2>Talimat havuzu</h2><div class="mbody">' + (son ? '<div class="banner" style="margin:0 0 10px"><b>Eklendi:</b> ' + esc(son) + '</div>' : '') +
        gr.map(function (g) {
          return '<div class="ds-hg"><b>' + esc(g) + '</b>' + H.filter(function (h) { return (h.ozel ? 'Benim talimatlarım' : h.grup) === g; }).map(function (h) {
            var var_ = h.olay || h.is ? liste_t(d).some(function (t) { return t.h === h.id; }) : false;
            return '<div class="ds-hi"><button type="button" class="as-tile" data-h="' + h.id + '"' + (var_ ? ' disabled' : '') + '><b>' + esc(h.ad) + '</b><span>' + (h.rol ? h.rol.map(function (r) { return ROL[r].ad; }).join(' / ') + ' seçilir' : var_ ? 'Eklendi' : h.is ? 'Yapılacaklara girer' : 'Olay') + '</span></button>' +
              (h.ozel ? '<button type="button" class="btn sm danger" data-hsil="' + h.id + '">Sil</button>' : '') + '</div>';
          }).join('') + '</div>';
        }).join('') +
        '<div class="ds-hg"><b>Listede yok mu?</b><button type="button" class="btn suc" data-hy="1">+ Listede olmayan talimat yaz</button></div>' +
        '</div><div class="mfoot"><button class="btn primary" data-x="0">Bitti</button></div>', function (el) {
        el.addEventListener('click', function (e) {
          var b = e.target.closest('[data-h],[data-hsil],[data-hy],[data-x]'); if (!b) return;
          if (b.dataset.x) { A.closeModal(); return; }
          if (b.dataset.hsil) { var L = ozelHavuz(); L.splice(L.findIndex(function (x) { return x.id === b.dataset.hsil; }), 1); A.saveSettings(); havuzAc(); return; }
          if (b.dataset.hy) { ozelYaz(); return; }
          var h = havuzBul(b.dataset.h); if (!h) return;
          if (!h.rol) { talimatEkle(h, null); return; }
          kisiSec(h);
        });
      }, true);
    }
    /* Listede olmayan talimatı yazıp dosyaya ekleme penceresi */
    function ozelYaz() {
      var A = App();
      A.modal('<h2>Listede olmayan talimat</h2><div class="mbody"><p class="hint" style="margin-top:0">Savcının verdiği talimatı yazın. Kişiye aitse kişiyi bir sonraki adımda seçer ya da adını yazarsınız.</p><div class="grid">' +
        '<div class="f full"><label>Savcının talimatı</label><input id="oy-metin" autocomplete="off" placeholder="Ör. Olay yerindeki işyeri sahibinin beyanı alınsın"><div class="hint">Kişiye aitse adın geleceği yere [AD] yazabilirsiniz; yazmazsanız ad başa eklenir.</div></div>' +
        '<div class="f"><label>Kime ait?</label><select id="oy-rol"><option value="">Olaya ait (kişi yok)</option>' + Object.keys(ROL).map(function (r) { return '<option value="' + r + '">' + ROL[r].ad + '</option>'; }).join('') + '</select></div>' +
        '<label class="chk full"><input type="checkbox" id="oy-kaydet"> Havuza da kaydet (sonraki dosyalarda “Benim talimatlarım” altında çıksın)</label></div></div>' +
        '<div class="mfoot"><button class="btn" data-x="0">Vazgeç</button><button class="btn primary" data-oy="1">Dosyaya ekle</button></div>', function (el) {
        var m = $('#oy-metin', el); setTimeout(function () { m.focus(); }, 50);
        el.addEventListener('click', function (e) {
          var b = e.target.closest('[data-oy],[data-x]'); if (!b) return;
          if (b.dataset.x) { A.closeModal(); return; }
          var h = DS.ozelTalimat(m.value, $('#oy-rol', el).value, $('#oy-kaydet', el).checked);
          if (!h) { A.toast('Talimatı yazın.', 'err'); m.focus(); return; }
          if (h.rol) { kisiSec(h, true); return; }
          talimatEkle(h, null, true);
        });
        el.addEventListener('keydown', function (e) { if (e.key === 'Enter' && e.target.id === 'oy-metin') { e.preventDefault(); $('[data-oy]', el).click(); } });
      });
    }
    function kisiSec(h, kapat) {
      var A = App(), adaylar = d.kisiler.filter(function (k) { return DS.rolUyar(k, h.rol); });
      A.modal('<h2>' + esc(h.ad) + '</h2><div class="mbody"><p class="hint" style="margin-top:0">Kime? Dosyadaki kişiyi seçin ya da yeni kişinin adını yazın.</p>' +
        (adaylar.length ? '<div class="as-sec">' + adaylar.map(function (k) { return '<button type="button" class="as-tile" data-kid="' + k.id + '"><b>' + esc(ad(k)) + '</b><span>' + ROL[k.rol].ad + '</span></button>'; }).join('') + '</div>' : '') +
        '<div class="grid" style="margin-top:12px"><div class="f full"><label>Yeni kişinin adı soyadı</label><input id="ks-ad" placeholder="Adı SOYADI" autocomplete="off"></div>' +
        (h.rol.length > 1 ? '<div class="f"><label>Sıfatı</label><select id="ks-rol">' + h.rol.map(function (r) { return '<option value="' + r + '">' + ROL[r].ad + '</option>'; }).join('') + '</select></div>' : '') +
        '<div class="f"><label>&nbsp;</label><button type="button" class="btn primary" data-ks="1">Ekle</button></div></div></div>' +
        '<div class="mfoot"><button class="btn" data-x="0">' + (kapat ? 'Vazgeç' : '← Havuza dön') + '</button></div>', function (el) {
        el.addEventListener('click', function (e) {
          var b = e.target.closest('[data-kid],[data-ks],[data-x]'); if (!b) return;
          if (b.dataset.x) { if (kapat) A.closeModal(); else havuzAc(); return; }
          if (b.dataset.kid) { talimatEkle(h, kisiBul(d, b.dataset.kid), kapat); return; }
          var a = U.formatName($('#ks-ad', el).value); if (!a) { A.toast('Adını yazın ya da listeden seçin.', 'err'); return; }
          var r = $('#ks-rol', el) ? $('#ks-rol', el).value : h.rol[0], k = S.yeniKisi(r); k.ad = a; k.ifade = false; if (k.rol === 'supheli') { k.haklar = false; k.sevk = false; }
          d.kisiler.push(k); talimatEkle(h, k, kapat);
        });
        el.addEventListener('keydown', function (e) { if (e.key === 'Enter' && e.target.id === 'ks-ad') { e.preventDefault(); $('[data-ks]', el).click(); } });
      });
    }
    function tazele() {
      var u = $('#ds-uyari'); if (u) u.innerHTML = uyariKisa();
      var oz0 = $('.ds-ozet'); if (oz0 && !odak) oz0.textContent = basAlt(); var bh = $('.ds-bas h1'); if (bh) bh.textContent = basBaslik();
      var dt = $('#ds-dt-dur'), ot = odakT(); if (dt && ot) { var du = tDurum(ot); dt.className = 'tag ' + DUR_C[du]; dt.textContent = du; dtTazele(); }
      var is = $('#ds-isler'); if (is) is.innerHTML = isHtml();
      var ta = $('#ds-talimat'); if (ta && d.talimat == null && document.activeElement !== ta) ta.value = talimat(d);
      var ev = $('#ds-evrak'); if (ev) ev.innerHTML = evrakOzet();
      var tm = $('#ds-tim'); if (tm) tm.innerHTML = A.timDugmesi(d.pers, 'data-dsk');
      $$('.ds-kisi').forEach(function (s) { var k = d.kisiler[+s.dataset.ki]; if (k) s.querySelector('.ds-ad').textContent = U.formatName(k.ad) || 'Yeni ' + U.low(ROL[k.rol].ad); });
      $$('.ds-tl-m').forEach(function (m, i) { var t = liste_t(d)[i]; if (t) m.textContent = DS.talimatYaz(d, t); });
    }
    function $$(s) { return Array.prototype.slice.call(main.querySelectorAll(s)); }
    function degisti(yeniden) { kaydet(d); var m = $('#ds-meta'); if (m) m.textContent = 'Otomatik kaydedildi · ' + U.t(U.now()); if (yeniden) { var y = window.scrollY; ciz(); bagla(); window.scrollTo(0, y); } else tazele(); }
    function fmt(t) {
      var x = t.dataset.fmt; if (!x || !t.value) return;
      var v = x === 'name' ? U.formatName(t.value) : x === 'title' ? U.titleCase(t.value) : x === 'date' ? U.normDate(t.value) : x === 'tel' ? telFmt(t.value) : t.value;
      if (v !== t.value) { t.value = v; U.set(d, t.dataset.d, v); degisti(); }
    }
    function telFmt(s) { var g = String(s).replace(/\D/g, ''); if (g.length === 10) g = '0' + g; return g.length === 11 ? g.slice(0, 4) + ' ' + g.slice(4, 7) + ' ' + g.slice(7, 9) + ' ' + g.slice(9) : s; }
    function madde(arr, v, on) { arr = (arr || []).map(String).filter(function (x) { return x !== v; }); if (on) arr.push(v); return arr; }
    function bagla() {
      var v = main.querySelector('.view');
      v.addEventListener('input', function (e) {
        var t = e.target;
        if (t.id === 'ds-talimat') { d.talimat = t.value; $('#ds-tdur').className = 'tag edit'; $('#ds-tdur').textContent = 'Elle düzenlendi'; $('[data-dsk=toto]').hidden = false; kaydet(d); return; }
        if (!t.dataset.d || t.type === 'checkbox' || t.tagName === 'SELECT') return;
        var val = t.value; if (/\.tc$/.test(t.dataset.d)) { val = val.replace(/\D/g, '').slice(0, 11); if (t.value !== val) t.value = val; }
        U.set(d, t.dataset.d, val); degisti();
      });
      v.addEventListener('focusout', function (e) { if (e.target.dataset && e.target.dataset.fmt) fmt(e.target); });
      v.addEventListener('toggle', function (e) { var t = e.target; if (t.dataset && t.dataset.acik) acik[t.dataset.acik] = t.open; }, true);
      v.addEventListener('change', function (e) {
        var t = e.target, ki = t.dataset.ki != null ? d.kisiler[+t.dataset.ki] : null;
        if (t.hasAttribute('data-gecis')) { if (t.value) { DS.flush(); App().go('dosya', t.value); } return; }
        if (t.dataset.sif != null) { var si = +t.dataset.sif, sk = d.kisiler[si], yk2 = DS.sifatUygula(sk, t.value); d.kisiler[si] = yk2; duzK = yk2.id; DS.log(d, DS.kisiAd(yk2) + ': sıfatı ' + DS.sifatAd(yk2) + ' olarak değiştirildi'); degisti(true); return; }
        if (t.dataset.ekh != null) { if (!d.ekHaric) d.ekHaric = {}; if (t.checked) delete d.ekHaric[t.dataset.ekh]; else d.ekHaric[t.dataset.ekh] = true; degisti(); return; }
        if (t.dataset.gd) { ki.gz.doktor = madde(ki.gz.doktor, t.dataset.gd, t.checked); degisti(); return; }
        if (t.dataset.cd) { ki.gz.cikisDoktor = madde(ki.gz.cikisDoktor, t.dataset.cd, t.checked); degisti(); return; }
        if (t.dataset.md) { ki.doktorMadde = madde(ki.doktorMadde, t.dataset.md, t.checked); degisti(); return; }
        if (t.dataset.yap) { d.olayIs.yapildi[t.dataset.yap] = t.checked; degisti(); return; }
        if (t.dataset.yapt) { if (!d.yapildi) d.yapildi = {}; d.yapildi[t.dataset.yapt] = t.checked; degisti(); return; }
        var itm = /^kisiler\.(\d+)\.ifadeTur$/.exec(t.dataset.d || '');
        if (itm) {
          var ik = d.kisiler[+itm[1]], fx = DS.ifadeBul(d, ik);
          ik.ifadeTur = t.value;
          if (t.value !== 'supheli' && !ik.doktorMadde) ik.doktorMadde = ['1', '2', '4d'];
          if (fx && fx.tur !== t.value) { fx.tur = t.value; S.yaz('ifadeler', fx); }
          degisti(true); return;
        }
        /* Doğum tarihi değişince yaş ve avukat akışı yeniden çizilir; alan odağını bırakırken çizmemek için bir sonraki adımda */
        if (/^kisiler\.\d+\.dogumTarihi$/.test(t.dataset.d || '')) { U.set(d, t.dataset.d, U.normDate(t.value)); kaydet(d); setTimeout(function () { degisti(true); }, 0); return; }
        var oim = /^olayIs\.(gorgu|kamera|arastirma|kroki|zarar|elkoyma)$/.exec(t.dataset.d || '');
        if (oim && t.type === 'checkbox') {
          d.olayIs[oim[1]] = t.checked;
          if (t.checked && !liste_t(d).some(function (x) { return x.h === oim[1]; })) liste_t(d).push({ id: U.uid(), h: oim[1], k: null });
          if (!t.checked) d.talimatlar = liste_t(d).filter(function (x) { return x.h !== oim[1]; });
          degisti(true); return;
        }
        if (!t.dataset.d) return;
        if (t.type === 'checkbox') {
          U.set(d, t.dataset.d, t.checked);
          var k = /^kisiler\.(\d+)\.gozalti$/.exec(t.dataset.d);
          if (k && t.checked) { var kk = d.kisiler[+k[1]]; kk.yakalama = true; if (!kk.yakZaman) kk.yakZaman = d.olay.zaman || ''; }
          degisti(true); return;
        }
        if (t.tagName === 'SELECT') { U.set(d, t.dataset.d, /uzatma$/.test(t.dataset.d) ? +t.value : t.value); degisti(/sekil$/.test(t.dataset.d)); }
      });
      v.addEventListener('click', function (e) {
        var b = e.target.closest('[data-nav],[data-dsk],[data-simdi]'); if (!b) return;
        if (b.dataset.nav) { App().go(b.dataset.nav); return; }
        if (b.dataset.simdi) { var inp = b.parentNode.querySelector('input'); inp.value = U.now(); U.set(d, b.dataset.simdi, inp.value); degisti(); return; }
        var a = b.dataset.dsk, i = +b.dataset.i, k = d.kisiler[i];
        if (a === 'ekle') { var nk = S.yeniKisi(b.dataset.rol); d.kisiler.push(nk); acik[nk.id] = false; degisti(true); var son = main.querySelector('.ds-kisi[data-ki="' + (d.kisiler.length - 1) + '"]'); if (son) { son.scrollIntoView({ block: 'start' }); var ai = son.querySelector('input[data-d$=".ad"]'); if (ai && !matchMedia('(pointer: coarse)').matches) ai.focus(); } }
        else if (a === 'sil') { A.confirm('Kişiyi kaldır', '<p><b>' + esc(ad(k)) + '</b> dosyadan çıkarılacak. Alınmış ifadesi İfade Tutanakları ekranında kalır.</p>', 'Kaldır', true).then(function (ok) { if (ok) { anlik(ad(k) + ' dosyadan kaldırıldı.'); DS.log(d, 'Şahıs kaldırıldı: ' + ad(k)); d.kisiler.splice(i, 1); degisti(true); } }); }
        else if (a === 'kps') kps(k);
        else if (a === 'sekme') sekmeGit(b.dataset.s);
        else if (a === 'fav') { d.favori = !d.favori; degisti(true); }
        else if (a === 'geriAl') { if (!geri) return; var o_ = JSON.parse(geri.snap); Object.keys(d).forEach(function (x) { delete d[x]; }); Object.keys(o_).forEach(function (x) { d[x] = o_[x]; }); geri = null; odak = null; degisti(true); A.toast('Son işlem geri alındı.', 'ok'); }
        else if (a === 'tifade') { var ti = liste_t(d)[i], tk = ti && ti.k ? kisiBul(d, ti.k) : null; if (tk) { tk.ifade = true; ifadeAc(tk); } else if (ti) { odak = ti.id; ciz(); bagla(); window.scrollTo(0, 0); } }
        else if (a === 'tevrak' || a === 'ustyazi') { acik['kl-ust'] = true; sekmeGit('evraklar', '.ds-kl[data-kl="ust"]'); }
        else if (a === 'rapor') sekmeGit('raporlar');
        else if (a === 'sahisekle') sekmeGit('sahislar');
        else if (a === 'ektalimat') { DS.flush(); S.yaz('dosyalar', d); App().go('tahkikat-yeni', { id: d.id, ek: true }); }
        else if (a === 'bilgi') { DS.flush(); App().go('bilgi-sihirbaz'); }
        else if (a === 'kontrol') kontrolAc();
        else if (a === 'tamamla') {
          if (d.tamamlandi) { d.tamamlandi = null; DS.log(d, 'Tahkikat yeniden açıldı'); degisti(true); return; }
          var KN = DS.kontrol(d), bitir = function (ok) { if (!ok) return; d.tamamlandi = U.now(); DS.log(d, 'Tahkikat tamamlandı'); degisti(true); A.toast('Tahkikat tamamlandı olarak işaretlendi. Evraka dokunulmadı; istediğinizde yeniden açabilirsiniz.', 'ok'); };
          A.confirm('Tahkikatı tamamla', KN.hata ? '<p style="margin-top:0">Dosyada <b>' + KN.hata + ' eksik</b> var. Önce “Dosyayı Kontrol Et” ile bakmanız önerilir.</p>' : '<p style="margin-top:0">Dosya tamamlandı olarak işaretlenecek ve görev takibinden çıkacak. Evraka dokunulmaz.</p>', KN.hata ? 'Yine de tamamla' : 'Tamamla').then(bitir);
        }
        else if (a === 'ifadeal') {
          var KK = d.kisiler.filter(function (x) { return U.trim(x.ad); });
          if (!KK.length) { A.toast('Önce şahıs ekleyip adını yazın.', 'err'); sekmeGit('sahislar'); return; }
          if (KK.length === 1) { KK[0].ifade = true; ifadeAc(KK[0]); return; }
          A.modal('<h2>Kimin ifadesi alınacak?</h2><div class="mbody"><div class="as-sec">' + KK.map(function (x) { var f0 = DS.ifadeBul(d, x); return '<button type="button" class="as-tile" data-kid="' + x.id + '"><b>' + esc(DS.kisiAd(x)) + '</b><span>' + esc(DS.sifatAd(x)) + (f0 ? (U.trim(f0.beyan.metin) ? ' · alındı' : ' · yarım') : '') + '</span></button>'; }).join('') + '</div></div><div class="mfoot"><button class="btn" data-x="0">Vazgeç</button></div>', function (el) {
            el.addEventListener('click', function (e) { var bb = e.target.closest('[data-kid],[data-x]'); if (!bb) return; A.closeModal(); if (bb.dataset.kid) { var kk = kisiBul(d, bb.dataset.kid); kk.ifade = true; ifadeAc(kk); } });
          });
        }
        else if (a === 'tutanak') {
          var TT = liste_t(d).filter(function (x) { return !x.iptal && /Tutanak|İnceleme/.test(DS.eylem(d, x)[0]); });
          if (!TT.length) { A.toast('Tutanak gerektiren talimat yok. Havuzdan talimat ekleyin.', ''); havuzAc(); return; }
          if (TT.length === 1) { odak = TT[0].id; ciz(); bagla(); window.scrollTo(0, 0); return; }
          A.modal('<h2>Hangi tutanak?</h2><div class="mbody"><div class="as-sec">' + TT.map(function (x) { return '<button type="button" class="as-tile" data-tid="' + x.id + '"><b>' + esc(tBaslik(x)) + '</b><span>' + tDurum(x) + '</span></button>'; }).join('') + '</div></div><div class="mfoot"><button class="btn" data-x="0">Vazgeç</button></div>', function (el) {
            el.addEventListener('click', function (e) { var bb = e.target.closest('[data-tid],[data-x]'); if (!bb) return; A.closeModal(); if (bb.dataset.tid) { odak = bb.dataset.tid; ciz(); bagla(); window.scrollTo(0, 0); } });
          });
        }
        else if (a === 'ekle2') { var yk = DS.yeniSahis(b.dataset.s); d.kisiler.push(yk); duzK = yk.id; DS.log(d, 'Şahıs eklendi (' + DS.sifatAd(yk) + ')'); degisti(true); var ai = main.querySelector('.ds-kduz input[data-d$=".ad"]'); if (ai) { ai.focus(); ai.scrollIntoView({ block: 'center' }); } }
        else if (a === 'kduz' || a === 'kevr') { duzK = k.id; acik[k.id] = a === 'kduz'; ciz(); bagla(); var kd = main.querySelector(a === 'kevr' ? '.ds-kduz .ds-evr' : '.ds-kduz'); if (kd) kd.scrollIntoView({ block: 'start' }); }
        else if (a === 'kkapat') { duzK = null; ciz(); bagla(); }
        else if (a === 'tnot') {
          var tn = liste_t(d)[i]; if (!tn) return;
          A.modal('<h2>Talimata not</h2><div class="mbody"><p class="hint" style="margin-top:0">' + esc(DS.talimatYaz(d, tn)) + '</p><textarea class="inp" id="tn-m" rows="4">' + esc(tn.not || '') + '</textarea></div><div class="mfoot"><button class="btn" data-x="0">Vazgeç</button><button class="btn primary" data-x="1">Kaydet</button></div>', function (el) {
            setTimeout(function () { $('#tn-m', el).focus(); }, 30);
            el.addEventListener('click', function (e) { var bb = e.target.closest('[data-x]'); if (!bb) return; if (bb.dataset.x === '1') { tn.not = $('#tn-m', el).value; A.closeModal(); degisti(true); } else A.closeModal(); });
          });
        }
        else if (a === 'tgeri2') { DS.talimatGeriAl(d, i); degisti(true); A.toast('Talimat geri alındı.', 'ok'); }
        else if (a === 'bekle') { if (!Array.isArray(d.beklenen)) d.beklenen = []; d.beklenen.push({ id: U.uid(), ad: '', kurum: '', hatirlat: '', geldi: false }); degisti(true); var bi = main.querySelectorAll('.ds-bek input'); if (bi.length) bi[bi.length - 3 > 0 ? bi.length - 4 : 0].focus(); }
        else if (a === 'bsil') { d.beklenen.splice(i, 1); degisti(true); }
        else if (a === 'evon' || a === 'evyaz' || a === 'evword') {
          var ex = EV[+b.dataset.e]; if (!ex || !ex.doc) return; DS.flush();
          if (a === 'evyaz') A.printHtml(T.Html.pages([ex.doc], st()));
          else if (a === 'evword') { try { A.download(T.Docx.build([ex.doc], st(), null), ex.ad.replace(/[\\/:*?"<>|]/g, '-') + '.docx', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'); } catch (er) { A.toast('Word dosyası hazırlanamadı.', 'err'); } }
          else A.modal('<h2>' + esc(ex.ad) + '</h2><div class="mbody"><div class="prev-scroll"><div class="prev-pages" id="ev-pv">' + T.Html.pages([ex.doc], st()) + '</div></div></div><div class="mfoot"><button class="btn" data-x="y">Yazdır</button><button class="btn primary" data-x="0">Kapat</button></div>', function (el) {
            var pv = $('#ev-pv', el); setTimeout(function () { var w = pv.parentNode.clientWidth - 16; pv.style.zoom = Math.max(0.35, Math.min(1, w / (21 / 2.54 * 96))).toFixed(3); }, 0);
            el.addEventListener('click', function (e) { var bb = e.target.closest('[data-x]'); if (!bb) return; A.closeModal(); if (bb.dataset.x === 'y') A.printHtml(T.Html.pages([ex.doc], st())); });
          }, true);
        }
        else if (a === 'arz') App().go('olay', d.id);
        else if (a === 'ifade') { if (!k.ifade) k.ifade = true; ifadeAc(k); }
        else if (a === 'toto') { d.talimat = null; degisti(true); }
        else if (a === 'havuz') havuzAc();
        else if (a === 'ozel') ozelYaz();
        else if (a === 'tac') { var tt = liste_t(d)[i]; if (!tt) return; odak = tt.id; ciz(); bagla(); window.scrollTo(0, 0); }
        else if (a === 'tgeri') { odak = null; ciz(); bagla(); window.scrollTo(0, 0); }
        else if (a === 'tyazdir') { var ot = odakT(), ds = ot ? tutDocs(ot) : []; if (ds.length) { DS.flush(); A.printHtml(T.Html.pages(ds, st())); } }
        else if (a === 'tkopya') { var ox = T.Kontrol.INTERNET.ornekler[+b.dataset.j]; if (ox) { A.copyText(ox[1]); A.toast('Örnek metin kopyalandı.', 'ok'); } }
        else if (a === 'av') { if (b.dataset.v === '0' && avZorunlu(d, k)) { A.toast('18 yaşından küçük: ifade avukatsız alınamaz.', 'err'); return; } avYaz(k, b.dataset.v === '1'); degisti(true); }
        else if (a === 'resit') { k.resit = b.dataset.v === '1'; if (avZorunlu(d, k)) avYaz(k, true); degisti(true); }
        else if (a === 'timyaz') { d.pers = S.timPers(); degisti(true); A.toast('Timiniz yazıldı.', 'ok'); }
        else if (a === 'sabit') { DS.flush(); App().go('sabit'); }
        else if (a === 'tsil') { var ts = liste_t(d)[i]; if (!ts) return; anlik('Talimat kaldırıldı: ' + DS.talimatYaz(d, ts)); DS.talimatSil(d, ts); odak = null; degisti(true); A.toast('Talimat kaldırıldı. İşlem geçmişinde ve Talimatlar sekmesinde geri alınabilir.', 'ok'); }
        else if (a === 'tduz') {
          var td = liste_t(d)[i], hd = havuzBul(td.h); if (!td) return;
          A.modal('<h2>Talimatın metni</h2><div class="mbody"><p class="hint" style="margin-top:0">Yalnız bu tahkikat dosyasında değişir; Suç Tasnifleri sayfasındaki şablon aynı kalır. <b>[AD]</b> yazan yere kişinin adı gelir.</p>' +
            '<textarea class="inp" id="tduz-m" rows="4">' + esc(DS.metinGoster(td.metin || (hd && hd.metin))) + '</textarea></div><div class="mfoot">' +
            (hd && td.metin && td.metin !== hd.metin ? '<button class="btn" data-x="eski">Şablondaki hâline döndür</button><span class="spacer"></span>' : '') +
            '<button class="btn" data-x="0">Vazgeç</button><button class="btn primary" data-x="1">Kaydet</button></div>', function (el) {
            el.addEventListener('click', function (ev) {
              var x = ev.target.closest('[data-x]'); if (!x) return;
              if (x.dataset.x === '1') { var m = DS.metinAl($('#tduz-m', el).value); if (!m) { A.toast('Talimatı yazın.', 'err'); return; } td.metin = m; }
              else if (x.dataset.x === 'eski') td.metin = hd.metin;
              A.closeModal(); if (x.dataset.x !== '0') { degisti(true); A.toast('Talimat bu dosyada güncellendi.', 'ok'); }
            });
          });
        }
        else if (a === 'tyuk') { var L2 = liste_t(d), t2 = L2.splice(i, 1)[0]; L2.splice(i - 1, 0, t2); degisti(true); }
        else if (a === 'yazdir') tamamMi(function () { DS.flush(); A.printHtml(DS.evrak(d).map(function (x) { return T.Html.pages([x.doc], st()); }).join('') + DS.ifadeler(d).map(function (fx) { return T.Ifade.sayfa(fx, false); }).join('')); });
        else if (a === 'word') tamamMi(function () {
          DS.flush();
          DS.wordPaket(d).then(function (r) { A.download(r.blob, r.ad, r.mime); A.toast(r.zip ? 'Evrak ve ifade tutanakları tek ZIP dosyası olarak İndirilenler klasörüne kaydedildi.' : 'Word dosyası İndirilenler klasörüne kaydedildi.', 'ok'); })
            .catch(function (er) { A.toast('Word dosyası oluşturulamadı: ' + er.message, 'err'); });
        });
        else if (a === 'onizle') {
          var box = $('#ds-onizle'); box.hidden = !box.hidden; if (box.hidden) return;
          var pv = $('#ds-pages'); pv.innerHTML = DS.evrak(d).map(function (x) { return T.Html.pages([x.doc], st()); }).join('') + DS.ifadeler(d).map(function (fx) { return T.Ifade.sayfa(fx, false); }).join('');
          var w = box.clientWidth - 16; pv.style.zoom = Math.max(0.35, Math.min(1, w / (21 / 2.54 * 96))).toFixed(3);
        }
        else if (a === 'dsil') {
          if (!S.al('dosyalar', d.id) && !bekleyen) { App().go('dosyalar'); return; }
          A.confirm('Dosyayı sil', '<p>Bu tahkikat dosyası silinecek. Bağlı ifadeler İfade Tutanakları ekranında kalır.</p>', 'Sil', true).then(function (ok) { if (ok) { clearTimeout(zmn); bekleyen = null; S.sil('dosyalar', d.id).then(function () { App().go('dosyalar'); }); } });
        }
      });
    }
    function kps(k) {
      var A = App();
      A.modal('<h2>' + esc(ROL[k.rol].ad) + ': KPS metninden doldur</h2><div class="mbody"><p class="hint" style="margin-top:0">KPS sorgusunu kopyalayıp yapıştırın. Bulunan bilgiler yazılır, boş kalanlara dokunulmaz.</p><textarea class="inp" id="dsk-t" rows="9"></textarea></div>' +
        '<div class="mfoot"><button class="btn" data-x="0">Vazgeç</button><button class="btn primary" data-x="1">Doldur</button></div>', function (el) {
        el.addEventListener('click', function (e) {
          var b = e.target.closest('[data-x]'); if (!b) return;
          if (b.dataset.x !== '1') { A.closeModal(); return; }
          var p = T.Parse.parse($('#dsk-t', el).value), n = 0;
          function yaz(x, v) { if (U.trim(v)) { k[x] = v; n++; } }
          yaz('ad', p.ad && U.formatName(p.ad)); yaz('tc', p.tc); yaz('baba', p.baba && U.titleCase(p.baba)); yaz('anne', p.anne && U.titleCase(p.anne));
          yaz('dogumYeri', p.dogumYeri && U.titleCase(p.dogumYeri)); yaz('dogumTarihi', p.dogumTarihi && U.normDate(p.dogumTarihi));
          yaz('nufus', p.nufus && U.titleCase(p.nufus)); yaz('adres', p.adres); yaz('telefon', p.telefon && telFmt(p.telefon)); yaz('cins', p.cins);
          if (!n) { A.toast('Metinde kimlik bilgisi bulunamadı.', 'err'); return; }
          A.closeModal(); acik[k.id] = true; degisti(true); A.toast(n + ' bilgi yazıldı. Lütfen kontrol edin.', 'ok');
        });
      });
    }
    function ifadeAc(k) {
      if (!U.trim(k.ad)) { App().toast('Önce kişinin adını yazın.', 'err'); if (!odakT()) { duzK = k.id; sekmeGit('sahislar'); var ai = $('[data-d="kisiler.' + d.kisiler.indexOf(k) + '.ad"]'); if (ai) ai.focus(); } return; }
      DS.flush(); S.yaz('dosyalar', d);
      DS.donus = { d: d.id, t: odak, s: sekme };
      var f = DS.ifadeBul(d, k);
      if (f) { T.Ifade.ac(f.id); return; }
      var B = DS.bagsizIfadeler(d, k), yeni = function () { T.Ifade.ac({ tur: ifTur(k), dosyaId: d.id, kisiId: k.id }); };
      if (!B.length) { yeni(); return; }
      var A = App(), TU = T.Ifade.TUR;
      A.modal('<h2>' + esc(DS.kisiAd(k)) + ' için kayıtlı ifade var</h2><div class="mbody"><p class="hint" style="margin-top:0">İfade Tutanakları’nda bu kişiye ait, henüz bir dosyaya bağlanmamış ifade bulundu. Bağlarsanız ifade bu dosyada görünür ve talimat ona göre işaretlenir; ifadenin metnine dokunulmaz.</p><div class="as-sec">' +
        B.map(function (x) { var t = TU[x.tur] || TU.supheli, tm = U.trim((x.beyan && x.beyan.metin) || ''); return '<button type="button" class="as-tile" data-bf="' + x.id + '"><b>' + esc(T.Ifade.kisiAd(x) || '(isimsiz)') + ' · ' + esc(t.ad) + '</b><span>' + esc(U.trim(String(x.tarih || '').split('-').reverse().join('.') + ' ' + (x.saat || ''))) + (tm ? ' · beyan yazılı' : ' · beyan boş') + ' — bu ifadeyi bağla ve aç</span></button>'; }).join('') +
        '</div></div><div class="mfoot"><button class="btn" data-x="0">Vazgeç</button><button class="btn primary" data-yeni="1">Yeni ifade al</button></div>', function (el) {
        el.addEventListener('click', function (e) {
          var b = e.target.closest('[data-bf],[data-yeni],[data-x]'); if (!b) return;
          A.closeModal(); if (b.dataset.x) return;
          if (b.dataset.yeni) { yeni(); return; }
          var x = S.al('ifadeler', b.dataset.bf); if (!x) return;
          var n = DS.ifadeBagla(d, k, x); DS.flush(); S.yaz('dosyalar', d);
          A.toast('İfade dosyaya bağlandı' + (n ? '; kişinin boş ' + n + ' kimlik bilgisi ifadeden yazıldı' : '') + '.', 'ok');
          T.Ifade.ac(x.id);
        });
      });
    }
    ciz(); bagla();
    /* "Tahkikat → Savcı ile görüştün mü? → Evet" ile gelindiyse talimat havuzu hemen açılır */
    if (DS.havuzAcilsin) { DS.havuzAcilsin = false; havuzAc(); }
  };

  /* İfade ekranı için: dosyadaki kişiden kimlik */
  DS.ifadeKimlik = function (d, k) {
    var p = T.Ifade.bosKisi(), nm = U.splitName(U.formatName(k.ad)), nf = String(k.nufus || '').split(/\s*[-–\/]\s*/);
    p.ad = nm.ad; p.soyad = nm.soyad; p.tc = k.tc || ''; p.baba = k.baba || ''; p.anne = k.anne || ''; p.cins = k.cins || '';
    p.dyer = k.dogumYeri || ''; p.dtar = U.normDate(k.dogumTarihi || ''); p.nil = nf[0] || ''; p.nilce = nf[1] || ''; p.nmah = nf[2] || ''; p.adres = k.adres || ''; p.tel = k.telefon || '';
    return p;
  };
})(window);
