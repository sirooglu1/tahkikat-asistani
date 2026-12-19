/* İfade tutanakları. Kalıplar kullanıcının kendi örnek formlarından (Matbu ifade modülü) alınmıştır:
   Şüpheli, Müşteki, Mağdur, Şüpheli/Müşteki, Müşteki/Şüpheli, Bilgi Sahibi.
   Önizleme, yazdırma ve Word aynı modelden üretilir. Word: Arial 11, A4, kütüphanesiz. */
(function (root) {
  'use strict';
  var T = root.T = root.T || {};
  var U = T.U, S = T.Store;
  var I = T.Ifade = {};
  var NOK = '..........................';

  /* ---------- Tutanak türleri ---------- */
  var TUR = I.TUR = {
    supheli: { ad: 'Şüpheli', baslik: 'ŞÜPHELİ İFADE TUTANAĞI', alt: '(5271 sayılı CMK m.147)', kimlik: 'ŞÜPHELİ KİMLİĞİ', beyan: 'ŞÜPHELİ SAVUNMA VE DELİLLERİNDE;', ye: 'Şüpheliye', nin: 'Şüphelinin', den: 'şüpheliden', haklar: ['147'], av: 'mudafi' },
    musteki: { ad: 'Müşteki', baslik: 'MÜŞTEKİ İFADE TUTANAĞI', alt: '(5271 sayılı CMK m.234)', kimlik: 'MÜŞTEKİ KİMLİĞİ', beyan: 'MÜŞTEKİ BEYANINDA;', ye: 'Müştekiye', nin: 'Müştekinin', den: 'müştekiden', haklar: ['234'], av: 'vekil' },
    magdur: { ad: 'Mağdur', baslik: 'MAĞDUR İFADE TUTANAĞI', alt: '(5271 sayılı CMK m.234)', kimlik: 'MAĞDUR KİMLİĞİ', beyan: 'MAĞDUR BEYANINDA;', ye: 'Mağdura', nin: 'Mağdurun', den: 'mağdurdan', haklar: ['234'], av: 'vekil', son234: true },
    supmus: { ad: 'Şüpheli/Müşteki', baslik: 'ŞÜPHELİ/MÜŞTEKİ İFADE TUTANAĞI', alt: '(5271 sayılı CMK m.147-234)', kimlik: 'İFADEYİ VERENİN KİMLİĞİ', isyeri: 'İŞ VE YERLEŞİM YERİ', beyan: 'ŞÜPHELİ / MÜŞTEKİ SAVUNMA VE DELİLLERİNDE;', ye: 'Şüpheli/Müştekiye', kapYe: 'Müştekiye/Şüpheliye', nin: 'Şüpheli/Müştekinin', den: 'şüpheliden', haklar: ['147'], av: 'mudafi' },
    mussup: { ad: 'Müşteki/Şüpheli', dosya: 'MÜŞTEKİ-ŞÜPHELİ', baslik: 'MÜŞTEKİ/ŞÜPHELİ İFADE TUTANAĞI', alt: '(5271 sayılı CMK m.234-147)', kimlik: 'İFADEYİ VERENİN KİMLİĞİ', isyeri: 'İŞ VE YERLEŞİM YERİ', beyan: 'MÜŞTEKİ / ŞÜPHELİ BEYAN VE SAVUNMASINDA;', ye: 'Müşteki/Şüpheliye', nin: 'Müşteki/Şüphelinin', den: 'müşteki/şüpheliden', haklar: ['234', '147'], av: 'mudafi', avBas: 'MÜDAFİ/VEKİL AVUKATTAN SORULDU:' },
    bilgi: { ad: 'Bilgi Sahibi', dosya: 'BİLGİ ALMA', baslik: 'BİLGİ ALMA İFADE TUTANAĞI', alt: '', kimlik: 'TANIK KİMLİĞİ', isyeri: 'İŞ VE YERLEŞİM YERİ', beyan: 'TANIK BEYANINDA;', ye: 'Tanığa', nin: 'Tanığın', den: 'tanıktan', haklar: [], av: 'avukat', avBas: 'AVUKATTAN SORULDU:' }
  };
  I.SIRA = ['supheli', 'musteki', 'magdur', 'supmus', 'mussup', 'bilgi'];

  var VARS = {
    m147: '{sıfata} yüklenen suç anlatıldı, müdafi seçme hakkının bulunduğu ve onun hukuki yardımından yararlanabileceği, müdafinin ifade veya sorgusunda hazır bulunabileceği, şüpheliden kendisine bir müdafi seçmesi talep edilerek, müdafi seçecek durumda olmadığı ve bir müdafi yardımından faydalanmak istediği takdirde kendisine baro tarafından bir müdafi görevlendirileceği, yakınlarından istediğine yakalandığının derhal bildirileceği, yüklenen suç hakkında açıklamada bulunmamasının kanuni hakkı olduğu, şüpheden kurtulması için somut delillerin toplanmasını isteyebileceği, kendisi aleyhine var olan şüphe nedenlerini ortadan kaldırmak ve lehine olan hususları ileri sürmek olanağının bulunduğu hatırlatılıp açıklandı.',
    m234: '{sıfat} CMK m.234 uyarınca; delillerin toplanmasını isteme, soruşturmanın gizlilik ve amacını bozmamak koşulu ile Cumhuriyet savcısından belge örneği isteme, vekili bulunmaması halinde cinsel saldırı, çocukların cinsel istismarı veya ısrarlı takip suçları ile kadına karşı işlenen kasten yaralama, işkence veya eziyet suçlarında ve alt sınırı beş yıldan fazla hapis cezasını gerektiren suçlarda baro tarafından kendisine bir avukat görevlendirilmesini isteme, 153’üncü maddeye uygun olmak koşulu ile vekili aracılığı ile soruşturma belgelerini ve el konulan ve muhafazaya alınan eşyayı inceletme, Cumhuriyet savcısının kovuşturmaya yer olmadığı yönündeki kararına kanunda yazılı usule göre itiraz hakkını kullanma hakları hatırlatılıp açıklandı.',
    giris: 'Yukarıda vermiş olduğum kimlik bilgileri doğrudur ve bana aittir. Halen beyan ettiğim adreste ikamet etmekteyim.',
    kapanis: '{sıfata} başka bir diyeceği olup olmadığı soruldu, olmadığını beyan etmesi üzerine okunan ve okutulan ifadesinin doğruluğunu imzası ile tasdik etti.'
  };
  I.MEDENI = ['Bekâr', 'Evli', 'Boşanmış', 'Dul'];
  I.EGITIM = ['Okuryazar değil', 'Okuryazar', 'İlkokul', 'Ortaokul', 'Lise', 'Önlisans', 'Lisans', 'Yüksek Lisans', 'Doktora'];

  /* ---------- Yardımcılar ---------- */
  function tr(s) { return U.trim(s); }
  function cap(s) { return tr(s).split(/\s+/).filter(Boolean).map(U.cap).join(' '); }
  function up(s) { return U.up(tr(s)); }
  function adFmt(s) { return U.formatName(s); }
  function fill(s, t) { return String(s || '').split('{sıfata}').join(t.ye).split('{sıfatın}').join(t.nin).split('{sıfat}').join(t.ad); }
  function trTarih(iso) { var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || ''); return m ? m[3] + '.' + m[2] + '.' + m[1] : (iso || ''); }
  I.kisiAd = function (f) { return [cap(f.kisi.ad), up(f.kisi.soyad)].filter(Boolean).join(' '); };
  function telFmt(t) {
    var d = String(t || '').replace(/\D/g, ''), n = d.length === 10 && d[0] === '5' ? '0' + d : d.length === 12 && d.indexOf('905') === 0 ? d.slice(1) : d;
    return /^05\d{9}$/.test(n) ? '0 ' + n.slice(1, 4) + ' ' + n.slice(4, 7) + ' ' + n.slice(7, 9) + ' ' + n.slice(9) : tr(t);
  }
  /* Beyan için noktalı satır sayısı (boş matbu) [avukatsız, avukatlı] */
  var BOS_SATIR = { supheli: [9, 39], musteki: [9, 39], magdur: [39, 36], supmus: [9, 39], mussup: [38, 36], bilgi: [13, 13] };
  function CIZ(n) { return ['', 0, 0, n]; }

  /* ---------- Yeni kayıt ---------- */
  I.bosKisi = function () { return { ad: '', soyad: '', tc: '', cins: '', baba: '', anne: '', dyer: '', dtar: '', nil: '', nilce: '', nmah: '', adres: '', medeni: '', cocuk: '', egitim: '', is: '', isadres: '', tel: '', elle: false, metin: '' }; };
  I.yeni = function (tur) {
    var st = S.data.settings, v = st.ifade || {}, d = new Date();
    var f = {
      id: U.uid(), olusturma: U.now(), guncelleme: U.now(), tur: TUR[tur] ? tur : 'supheli',
      tarih: U.toDateStr(d), saat: U.t(U.toLocal(d)), suc: '', caseId: null,
      alan: { ad: '', rutbe: '', gorev: v.gorev || '' }, hazir: { ad: '', rutbe: '', gorev: v.hgorev || '' },
      yer: v.yer || st.birim.karakolUzun || '',
      kisi: I.bosKisi(), av: { var: false, ad: '', baro: 'Antalya', sicil: '', beyan: '' }, beyan: { giris: true, dedi: true, metin: '' }
    };
    var tm = S.timPers(), pa = S.person(v.alan || tm.p1), ph = S.person(v.hazir || tm.p2);
    if (pa) { f.alan.ad = pa.ad; f.alan.rutbe = pa.rutbe; }
    if (ph) { f.hazir.ad = ph.ad; f.hazir.rutbe = ph.rutbe; }
    return f;
  };
  /* Mağdur/müşteki ifadesinde, suçüstü kaydında mağdur yazılıysa kimlik mağdurdan gelir */
  function magdurdanMi(c, tur) { return (tur === 'magdur' || tur === 'musteki') && c.magdur && U.trim(c.magdur.ad); }
  /* Yakalama kaydındaki şahıstan (ya da mağdurdan) kimlik */
  I.kisiKayittan = function (c, tur) {
    if (magdurdanMi(c, tur)) {
      var m = c.magdur, mn = U.splitName(U.formatName(m.ad)), q = I.bosKisi(), mnf = String(m.nufus || '').split(/\s*[-–\/]\s*/);
      q.ad = mn.ad; q.soyad = mn.soyad; q.tc = m.tc || ''; q.baba = m.baba || ''; q.anne = m.anne || ''; q.tel = m.telefon || '';
      q.dyer = m.dogumYeri || ''; q.dtar = U.normDate(m.dogumTarihi || ''); q.nil = mnf[0] || ''; q.nilce = mnf[1] || ''; q.nmah = mnf[2] || ''; q.adres = m.adres || '';
      return q;
    }
    var k = c.kisi, nm = U.splitName(U.formatName(k.ad)), nf = String(k.nufus || '').split(/\s*[-–\/]\s*/);
    var p = I.bosKisi();
    p.ad = nm.ad; p.soyad = nm.soyad; p.tc = k.tc || ''; p.baba = k.baba || ''; p.anne = k.anne || '';
    p.dyer = k.dogumYeri || ''; p.dtar = U.normDate(k.dogumTarihi || ''); p.nil = nf[0] || ''; p.nilce = nf[1] || ''; p.nmah = nf[2] || '';
    p.adres = k.adres || ''; p.tel = k.telefon || '';
    return p;
  };
  /* UYAP / KPS metninden kimlik (yalnız bulunan alanlar doldurulur) */
  I.kisiMetinden = function (p, metin) {
    var f = T.Parse.parse(metin || ''), n = 0;
    if (f.ad) { var nm = U.splitName(U.formatName(f.ad)); p.ad = nm.ad; p.soyad = nm.soyad; n++; }
    [['tc', 'tc'], ['baba', 'baba'], ['anne', 'anne'], ['dogumYeri', 'dyer'], ['adres', 'adres'], ['telefon', 'tel']].forEach(function (x) { if (f[x[0]]) { p[x[1]] = f[x[0]]; n++; } });
    if (f.dogumTarihi) { p.dtar = U.normDate(f.dogumTarihi); n++; }
    if (f.nufus) { var nf = String(f.nufus).split(/\s*[-–\/]\s*/); p.nil = nf[0] || p.nil; p.nilce = nf[1] || p.nilce; p.nmah = nf[2] || p.nmah; n++; }
    return n;
  };

  /* ---------- Model: önizleme ve Word aynı yerden ---------- */
  function avVarMi(f) { return !!TUR[f.tur].av && f.av.var; }
  function avAdi(f, bos) {
    var V = f.av;
    if (bos) return 'Av. ' + NOK + ' (' + (tr(V.baro) ? cap(V.baro) + ' Barosu' : NOK + ' Barosu') + ')';
    return 'Av. ' + (adFmt(V.ad) || NOK) + ' (' + (tr(V.baro) ? cap(V.baro) + ' Barosu' : 'Baro') + (tr(V.sicil) ? '-' + tr(V.sicil) : '') + ')';
  }
  function avBeyanVars(t) {
    return t.av === 'mudafi' ? t.nin + ' ifadesi huzurumda alınmıştır. Beyanlarına katılıyoruz. Ekleyecek başka husus yoktur dedi.'
      : t.av === 'avukat' ? t.nin + ' ifadesi huzurumda alınmıştır. Ekleyecek başka husus yoktur dedi.'
      : t.nin + ' ifadesine iştirak ediyoruz. Ekleyecek başka husus yoktur dedi.';
  }
  function kimlikRuns(f) {
    var K = f.kisi, ad = I.kisiAd(f) || NOK;
    if (K.elle) return [[ad, 1], [' ' + (tr(K.metin) || NOK)]];
    var v = function (x) { return (x && tr(String(x))) || '.........'; };
    var s = ' (T.C. No: ' + v(K.tc) + ') kimlik numaralı, ' + v(cap(K.baba)) + ' ve ' + v(cap(K.anne)) + ' ' + (K.cins === 'K' ? 'kızı' : K.cins === 'E' ? 'oğlu' : 'oğlu/kızı') + ', ' +
      v(U.normDate(K.dtar)) + ' ' + v(cap(K.dyer)) + ' doğumlu, ' + v(cap(K.nil)) + ' İli ' + v(cap(K.nilce)) + ' İlçesi ' + v(K.nmah) +
      ' nüfusuna kayıtlı olup halen ' + v(String(K.adres || '').replace(/\s*\n\s*/g, ' ')) + ' adresinde ikamet eder.';
    var ek = [];
    if (K.medeni) ek.push(K.medeni);
    if (tr(String(K.cocuk)) !== '') ek.push(+K.cocuk ? K.cocuk + ' Çocuklu' : 'Çocuğu Yok');
    if (K.egitim) ek.push(/okuryazar/i.test(K.egitim) ? K.egitim : K.egitim + ' Mezunu');
    if (ek.length) s += ' ' + ek.join(', ') + '.';
    return [[ad, 1], [s]];
  }
  function kabul(k, t, av) {
    if (!t.haklar.length) return null;
    if (k === 'musteki') return av
      ? [['Müşteki haklarını anladığını, ifadesini vekili '], [av, 1], [' eşliğinde vereceğini beyan etmesi üzerine ifadesine geçildi.']]
      : [['Müşteki haklarını anladığını, avukat istemediğini beyan etmesi üzerine ifadesine geçildi.']];
    if (k === 'mussup') return av
      ? [['Müşteki/Şüpheli yasal haklarını anladığını, ifade ve savunmasını '], [av, 1], [' ile birlikte yapacağını beyan etmekle, müşteki/şüpheliden şikâyet, savunma ve delilleri soruldu.']]
      : [['Müşteki/Şüpheli yasal haklarını anladığını, avukat istemediğini beyan etmekle, müşteki/şüpheliden şikâyet, savunma ve delilleri soruldu.']];
    if (k === 'magdur') return av
      ? [['Mağdur haklarını anladığını, ifadesini vekili '], [av, 1], [' eşliğinde vereceğini beyan etmekle, mağdurdan olayla ilgili şikâyet ve delilleri soruldu.']]
      : [['Mağdur haklarını anladığını, baro tarafından kendisine bir avukat görevlendirilmesini istemediğini beyan etmekle, mağdurdan olayla ilgili şikâyet ve delilleri soruldu.']];
    return av
      ? [[t.ad + ' yasal haklarını anladığını, savunmasını '], [av, 1], [' ile birlikte yapacağını beyan etmekle, ' + t.den + ' savunma ve delilleri soruldu.']]
      : [[t.ad + ' yasal haklarını anladığını, müdafi istemediğini beyan etmekle, ' + t.den + ' savunma ve delilleri soruldu.']];
  }
  function beyanSon(f) {
    /* Satır sonları korunur (SORULDU / CEVABEN ayrı satırda kalsın); satır içi fazla boşluk ve boş satırlar atılır. */
    var m = String(f.beyan.metin || '').split(/\r?\n/).map(function (x) { return x.replace(/[ \t]+/g, ' ').trim(); }).filter(Boolean).join('\n');
    if (!m) return '';
    if (f.beyan.dedi && !/\bdedi\s*\.?\s*$/i.test(m)) m = m.replace(/[\s.]+$/, '') + ' dedi.';
    return m;
  }
  /* bos: elle doldurmak için boş matbu */
  I.model = function (f, bos) {
    var t = TUR[f.tur], A = f.alan, H = f.hazir, K = f.kisi;
    var avv = avVarMi(f), av = avv ? avAdi(f, bos) : '';
    var tarih = bos ? NOK : trTarih(f.tarih) || NOK, saat = bos ? '.........' : f.saat || '.....';
    var ts = ' ' + tarih + ' saat ' + saat;
    var B = [{ k: 'title', t: t.baslik }];
    if (t.alt) B.push({ k: 'sub', t: t.alt });
    B.push({ k: 'gap' });
    B.push({ k: 'rows', rows: [
      ['İFADEYİ ALAN', [[adFmt(A.ad) || NOK]]],
      ['RÜTBESİ', [[tr(A.rutbe) || NOK]]],
      ['İFADENİN ALINDIĞI YER', [[tr(f.yer) || NOK]]],
      ['İFADENİN ALINDIĞI TARİH', [[tarih]]],
      [t.kimlik, bos ? [CIZ(5)] : kimlikRuns(f)],
      ['İŞİ', bos ? [CIZ(1)] : [[tr(K.is) || '---']]],
      [t.isyeri || 'İŞ YERİ ADRESİ', bos ? [CIZ(2)] : [[tr(K.isadres) || '---']]],
      ['TELEFON NUMARASI', bos ? [CIZ(1)] : [[telFmt(K.tel) || '---']]]
    ] });
    B.push({ k: 'gap' });
    if (t.haklar.length) {
      t.haklar.forEach(function (h) { B.push({ k: 'small', r: [[fill(VARS['m' + h], t)]] }); });
      B.push({ k: 'small', r: kabul(f.tur, t, av) });
      B.push({ k: 'gap' });
    }
    var r = [[t.beyan + ' ', 1]];
    if (f.beyan.giris) {
      r.push([tr(fill(VARS.giris, t)) + ' ']);
      if (avv) r.push(['İfademi '], [av, 1], [' eşliğinde vermek istiyorum. ']);
    }
    var tk = t.kapYe ? { ad: t.ad, ye: t.kapYe, nin: t.nin } : t;
    var kap = tr(fill(VARS.kapanis, tk)) + ts;
    if (bos) { r.push(CIZ(BOS_SATIR[f.tur][avv ? 1 : 0])); B.push({ k: 'para', r: r }, { k: 'para', r: [[kap]] }); }
    else {
      var m = beyanSon(f);
      if (!m) { r.push(['............... '.repeat(6), 0, 1], [kap]); B.push({ k: 'para', r: r }); }
      else {
        /* Her satır ayrı paragraf: Word, satır sonu olan iki yana yaslı satırı gerdiği için <br> kullanılmaz. */
        var sat = m.split('\n');
        sat.forEach(function (x, i) {
          var son = i === sat.length - 1, pr = i === 0 ? r : [];
          pr.push([x + (son ? ' ' : '')]);
          if (son) pr.push([kap]);
          B.push({ k: 'para', r: pr, sik: !son });
        });
      }
    }
    if (avv) {
      var bas = t.avBas || (t.av === 'mudafi' ? 'MÜDAFİ AVUKATTAN SORULDU:' : U.up(t.ad) + ' VEKİLİ;');
      B.push({ k: 'para', r: [[bas + ' ', 1], [((!bos && tr(f.av.beyan)) || avBeyanVars(t)) + ts]] });
    }
    if (t.son234) B.push({ k: 'para', r: [['Ceza Muhakemesi Kanununun 234’üncü maddesinde yazılı hususların yerine getirilmesinden sonra tutanak okunup, ifade veren ve hazır bulunanlarca imza altına alınmıştır.' + ts]] });
    B.push({ k: 'gap', keep: 1 }, { k: 'gap', keep: 1 });
    var cols = [[adFmt(A.ad) || NOK, tr(A.rutbe), tr(A.gorev)]];
    if (tr(H.ad)) cols.push([adFmt(H.ad), tr(H.rutbe), tr(H.gorev)]);
    cols.push([(!bos && I.kisiAd(f)) || NOK, t.ad, '']);
    if (avv) cols.push([(!bos && adFmt(f.av.ad)) || NOK, 'Av.' + (!bos && tr(f.av.sicil) ? ' (' + tr(f.av.sicil) + ')' : ''), '']);
    B.push({ k: 'sign', cols: cols });
    return B;
  };

  /* ---------- HTML sayfa ---------- */
  function runsH(r) {
    return r.map(function (x) {
      if (x[3]) return new Array(x[3] + 1).join('<span class="ln"></span>');
      var h = U.esc(x[0]).replace(/\n/g, '<br>');
      return x[1] ? '<b>' + h + '</b>' : x[2] ? '<span class="bos">' + h + '</span>' : h;
    }).join('');
  }
  I.sayfa = function (f, bos) {
    return '<div class="page ifade-page">' + I.model(f, bos).map(function (b) {
      if (b.k === 'title') return '<p class="tt">' + U.esc(b.t) + '</p>';
      if (b.k === 'sub') return '<p class="st">' + U.esc(b.t) + '</p>';
      if (b.k === 'gap') return '<p class="gp"></p>';
      if (b.k === 'rows') return '<table class="hr">' + b.rows.map(function (x) { return '<tr><td>' + U.esc(x[0]) + '</td><td>:</td><td>' + runsH(x[1]) + '</td></tr>'; }).join('') + '</table>';
      if (b.k === 'small') return '<p class="sm">' + runsH(b.r) + '</p>';
      if (b.k === 'para') return '<p class="pa' + (b.sik ? ' sik' : '') + '">' + runsH(b.r) + '</p>';
      if (b.k === 'sign') return '<table class="sg"><tr>' + b.cols.map(function (c) { return '<td>' + c.filter(Boolean).map(U.esc).join('<br>') + '</td>'; }).join('') + '</tr></table>';
      return '';
    }).join('') + '</div>';
  };

  /* ---------- Word (.docx): her yazıya yazı tipi ve boyut açıkça verilir; hizalama sekmeyle ---------- */
  function xe(s) { return String(s).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g, '').replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  var FONT = '<w:rFonts w:ascii="Arial" w:hAnsi="Arial" w:eastAsia="Arial" w:cs="Arial"/>';
  function rpr(o) { o = o || {}; var sz = o.sz || 22; return '<w:rPr>' + FONT + (o.b ? '<w:b/><w:bCs/>' : '') + '<w:sz w:val="' + sz + '"/><w:szCs w:val="' + sz + '"/>' + (o.u ? '<w:u w:val="single"/>' : '') + '<w:lang w:val="tr-TR"/></w:rPr>'; }
  function wr(t, o) {
    var rp = rpr(o);
    return String(t).split('\n').map(function (satir, i) {
      return (i ? '<w:r>' + rp + '<w:br/></w:r>' : '') + satir.split('\t').map(function (x, j) {
        return (j ? '<w:r>' + rp + '<w:tab/></w:r>' : '') + (x ? '<w:r>' + rp + '<w:t xml:space="preserve">' + xe(x) + '</w:t></w:r>' : '');
      }).join('');
    }).join('');
  }
  function wp(runs, o) {
    o = o || {};
    var tabs = o.tabs ? '<w:tabs>' + o.tabs.map(function (x) { return '<w:tab w:val="' + (x[1] || 'left') + '"' + (x[2] ? ' w:leader="' + x[2] + '"' : '') + ' w:pos="' + x[0] + '"/>'; }).join('') + '</w:tabs>' : '';
    var ind = o.ind ? '<w:ind' + (o.ind.left != null ? ' w:left="' + o.ind.left + '"' : '') + (o.ind.hanging != null ? ' w:hanging="' + o.ind.hanging + '"' : '') + (o.ind.first != null ? ' w:firstLine="' + o.ind.first + '"' : '') + '/>' : '';
    return '<w:p><w:pPr>' + (o.keep ? '<w:keepNext/><w:keepLines/>' : '') + tabs + '<w:spacing w:before="0" w:after="' + (o.after || 0) + '" w:line="' + (o.line || 240) + '" w:lineRule="auto"/>' + ind + '<w:jc w:val="' + (o.jc || 'both') + '"/>' + rpr({ sz: o.sz }) + '</w:pPr>' + runs + '</w:p>';
  }
  function rr(r, sz) { return r.map(function (x) { return x[3] ? wr('\t' + new Array(x[3]).join('\n\t'), { sz: sz }) : wr(x[0], { b: x[1], sz: sz }); }).join(''); }
  var GEN = 10204, IKI = 3150, DEG = 3380, NOKTA = [GEN, 'right', 'dot'];
  function docxXml(f, bos) {
    var body = I.model(f, bos).map(function (b) {
      if (b.k === 'title') return wp(wr(b.t, { b: 1, u: 1, sz: 24 }), { jc: 'center', sz: 24 });
      if (b.k === 'sub') return wp(wr(b.t, { b: 1 }), { jc: 'center' });
      if (b.k === 'gap') return wp('', { keep: b.keep });
      if (b.k === 'rows') return b.rows.map(function (x) { var r = x[1]; return wp(wr(x[0] + '\t:\t') + rr(r), { tabs: bos ? [[IKI], [DEG], NOKTA] : [[IKI], [DEG]], ind: { left: DEG, hanging: DEG }, jc: r.length > 1 ? 'both' : 'left', after: bos ? 60 : 20, line: bos && r[0][3] ? 400 : 240 }); }).join('');
      if (b.k === 'small') return wp(rr(b.r, 18), { ind: { first: 567 }, after: 60, sz: 18 });
      if (b.k === 'para') return wp(rr(b.r), { ind: { first: 567 }, after: b.sik ? 40 : 160, line: bos && b.r.some(function (x) { return x[3]; }) ? 440 : 264, tabs: bos ? [NOKTA] : null });
      if (b.k === 'sign') {
        var n = b.cols.length, w = GEN / n, tabs = b.cols.map(function (_, i) { return [Math.round(w * (i + 0.5)), 'center']; });
        var satirlar = [0, 1, 2].filter(function (k) { return b.cols.some(function (c) { return c[k]; }); });
        return satirlar.map(function (k, j) { return wp(wr(b.cols.map(function (c) { return '\t' + (c[k] || ''); }).join('')), { tabs: tabs, jc: 'left', keep: j < satirlar.length - 1 }); }).join('');
      }
      return '';
    }).join('');
    return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><w:body>' + body + '<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="709" w:right="851" w:bottom="709" w:left="851" w:header="0" w:footer="0" w:gutter="0"/></w:sectPr></w:body></w:document>';
  }
  var STY = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial" w:eastAsia="Arial" w:cs="Arial"/><w:sz w:val="22"/><w:szCs w:val="22"/><w:lang w:val="tr-TR" w:eastAsia="tr-TR" w:bidi="ar-SA"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="0" w:line="240" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:qFormat/><w:pPr><w:spacing w:after="0" w:line="240" w:lineRule="auto"/></w:pPr><w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial" w:eastAsia="Arial" w:cs="Arial"/><w:sz w:val="22"/><w:szCs w:val="22"/><w:lang w:val="tr-TR"/></w:rPr></w:style></w:styles>';
  var CT = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/></Types>';
  var RELS = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>';
  var DRELS = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>';
  var CRC = (function () { var t = new Uint32Array(256); for (var n = 0; n < 256; n++) { var c = n; for (var k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  function crc32(u) { var c = 0xFFFFFFFF; for (var i = 0; i < u.length; i++) c = CRC[(c ^ u[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
  function zip(files, mime) {
    var enc = new TextEncoder(), parts = [], cen = [], off = 0;
    files.forEach(function (f) {
      var nm = enc.encode(f[0]), d = typeof f[1] === 'string' ? enc.encode(f[1]) : f[1], c = crc32(d);
      var h = new DataView(new ArrayBuffer(30));
      h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x0800, true); h.setUint16(12, 0x21, true);
      h.setUint32(14, c, true); h.setUint32(18, d.length, true); h.setUint32(22, d.length, true); h.setUint16(26, nm.length, true);
      parts.push(new Uint8Array(h.buffer), nm, d);
      var e = new DataView(new ArrayBuffer(46));
      e.setUint32(0, 0x02014b50, true); e.setUint16(4, 20, true); e.setUint16(6, 20, true); e.setUint16(8, 0x0800, true); e.setUint16(14, 0x21, true);
      e.setUint32(16, c, true); e.setUint32(20, d.length, true); e.setUint32(24, d.length, true); e.setUint16(28, nm.length, true); e.setUint32(42, off, true);
      cen.push(new Uint8Array(e.buffer), nm);
      off += 30 + nm.length + d.length;
    });
    var cs = cen.reduce(function (a, b) { return a + b.length; }, 0), z = new DataView(new ArrayBuffer(22));
    z.setUint32(0, 0x06054b50, true); z.setUint16(8, files.length, true); z.setUint16(10, files.length, true); z.setUint32(12, cs, true); z.setUint32(16, off, true);
    return new Blob(parts.concat(cen, [new Uint8Array(z.buffer)]), { type: mime || 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' });
  }
  /* Sıkıştırmasız ZIP: [[ad, metin ya da Uint8Array], …] → Blob (tahkikat dosyasının toplu Word paketi de kullanır) */
  I.zip = function (files) { return zip(files, 'application/zip'); };
  I.docx = function (f, bos) { return zip([['[Content_Types].xml', CT], ['_rels/.rels', RELS], ['word/_rels/document.xml.rels', DRELS], ['word/styles.xml', STY], ['word/document.xml', docxXml(f, bos)]]); };
  I.dosyaAdi = function (f, bos) {
    var t = TUR[f.tur], ad = t.dosya || U.up(t.ad).replace('/', '-');
    return (bos ? 'BOŞ ' + ad + ' İFADE TUTANAĞI' : ad + ' İFADE - ' + (I.kisiAd(f) || 'Tutanak')).replace(/[\\\/:*?"<>|]+/g, '-');
  };

  /* ---------- Kontroller ---------- */
  I.kontrol = function (f) {
    var k = f.kisi, out = [];
    if (!tr(k.ad) || !tr(k.soyad)) out.push(['err', 'İfadeyi verenin adı ve soyadı yazılmalı.']);
    if (!k.elle) {
      if (!tr(k.tc)) out.push(['warn', 'T.C. kimlik no boş.']);
      else if (!U.tcValid(tr(k.tc))) out.push(['err', 'T.C. kimlik no hatalı görünüyor (kontrol hanesi tutmuyor).']);
      if (!tr(k.baba) || !tr(k.anne)) out.push(['warn', 'Baba ve anne adı tutanakta “.........” olarak kalacak.']);
      if (!tr(k.adres)) out.push(['warn', 'İkamet adresi boş.']);
      if (k.cins !== 'E' && k.cins !== 'K') out.push(['warn', 'Cinsiyet seçilmedi; tutanakta “oğlu/kızı” diye çıkar.']);
    }
    if (!tr(f.alan.ad)) out.push(['warn', 'İfadeyi alanın adı boş.']);
    if (!tr(f.yer)) out.push(['warn', 'İfadenin alındığı yer boş.']);
    if (!tr(f.beyan.metin)) out.push(['warn', 'Beyan henüz yazılmadı.']);
    if (avVarMi(f) && !tr(f.av.ad)) out.push(['warn', 'Avukatın adı boş.']);
    /* 18 yaşından küçükse avukat zorunlu (şüpheli: CMK 150/2, mağdur/müşteki: CMK 234/2) */
    var dm = /^(\d{2})\.(\d{2})\.(\d{4})$/.exec(U.normDate(k.dtar || '')), tm = /^(\d{4})-(\d{2})-(\d{2})$/.exec(f.tarih || '');
    if (dm && TUR[f.tur].av && !k.elle) {
      var r = tm ? [+tm[1], +tm[2], +tm[3]] : [new Date().getFullYear(), new Date().getMonth() + 1, new Date().getDate()];
      var yas = r[0] - (+dm[3]) - (r[1] < +dm[2] || (r[1] === +dm[2] && r[2] < +dm[1]) ? 1 : 0);
      if (yas >= 0 && yas < 18 && !f.av.var) out.push(['warn', '18 yaşından küçük (' + yas + '): ' + (TUR[f.tur].av === 'mudafi'
        ? 'müdafii yoksa istemi aranmaksızın müdafi görevlendirilir (CMK 150/2); çocuk hakkındaki soruşturma Cumhuriyet savcısınca bizzat yapılır (5395 s. ÇKK m.15/1).'
        : TUR[f.tur].av === 'avukat' ? 'tahkikat akışına göre bilgi sahibinin ifadesi avukatlı matbu ile alınır.'
        : 'vekili yoksa istemi aranmaksızın vekil görevlendirilir (CMK 234/2).') + ' İfade avukatlı alınmalı.']);
    }
    return out;
  };

  /* ================= Ekranlar ================= */
  function App() { return T.App; }
  function esc(s) { return U.esc(s); }
  function $(s, el) { return (el || document).querySelector(s); }
  function $$(s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); }

  /* Bekleyen kaydı yaz (ekran değişirken çağrılır) */
  var bekleyen = null, zaman = null;
  I.flush = function () { clearTimeout(zaman); if (bekleyen) { var f = bekleyen; bekleyen = null; S.yaz('ifadeler', f); } };
  function kaydet(f) {
    var dolu = tr(f.kisi.ad) || tr(f.kisi.soyad) || tr(f.kisi.tc) || tr(f.beyan.metin);
    if (!dolu && !S.al('ifadeler', f.id)) return;
    bekleyen = f; clearTimeout(zaman); zaman = setTimeout(I.flush, 500);
  }
  window.addEventListener('pagehide', function () { I.flush(); });

  /* Yeni ifade: tür seçimi ve kaynak */
  I.yeniSor = function (onSecim) {
    var A = App(), kayitlar = S.data.cases.slice().sort(function (a, b) { return (b.olay.yakalama || '').localeCompare(a.olay.yakalama || ''); }).slice(0, 15);
    A.modal('<h2>Yeni ifade tutanağı</h2><div class="mbody"><p class="hint" style="margin-top:0">İfadeyi verenin sıfatı:</p><div class="if-turler">' +
      I.SIRA.map(function (k) { return '<button type="button" class="chip" data-tur="' + k + '">' + esc(TUR[k].ad) + '</button>'; }).join('') + '</div>' +
      (kayitlar.length ? '<div class="f" style="margin-top:14px"><label>Kimlik bir yakalama kaydından gelsin mi? (isteğe bağlı)</label><select id="if-kayit"><option value="">Hayır, boş başla</option>' +
        kayitlar.map(function (c) { return '<option value="' + c.id + '">' + esc((U.formatName(c.kisi.ad) || '(isimsiz)') + ' · ' + (U.d(c.olay.yakalama) || '') + ' · ' + (c.emir.suc || '')) + '</option>'; }).join('') + '</select><div class="hint">Mağdur veya müşteki ifadesinde, suçüstü kaydına mağdur yazıldıysa kimlik mağdurdan alınır.</div></div>' : '') +
      '</div><div class="mfoot"><button class="btn" data-x="0">Vazgeç</button></div>', function (el) {
      el.addEventListener('click', function (e) {
        var b = e.target.closest('[data-tur]'); if (b) { var c = $('#if-kayit', el); var cid = c ? c.value : ''; A.closeModal(); (onSecim || I.ac)({ tur: b.dataset.tur, caseId: cid || null }); return; }
        if (e.target.closest('[data-x]')) A.closeModal();
      });
    }, true);
  };
  I.ac = function (arg) { App().go('ifade', arg); };

  /* Liste */
  I.liste = function () {
    var A = App(), main = $('#main');
    var L = S.data.ifadeler.slice().sort(function (a, b) { return ((b.tarih || '') + (b.saat || '')).localeCompare((a.tarih || '') + (a.saat || '')); });
    main.innerHTML = '<div class="view"><h1>İfade Tutanakları</h1><p class="lead">Şüpheli, müşteki, mağdur ve bilgi sahibi ifadeleri, kendi matbu kalıplarınızla. Kimlik bir yakalama kaydından veya UYAP/KPS metninden gelebilir; yazdırın ya da Word olarak alın.</p>' +
      '<div class="if-ust"><button class="btn primary tk-btn" data-if="yeni">+ Yeni ifade</button><button class="btn tk-btn tk-ikincil" data-if="bos">Boş matbu yazdır</button></div>' +
      (L.length ? (function () {
        function eks(f) { var E = I.bolumEksik(f); return Object.keys(E).reduce(function (n, k) { return n + E[k].length; }, 0); }
        function satir(f) {
          var t = TUR[f.tur] || TUR.supheli, n = eks(f);
          return '<div class="if-satir' + (n ? '' : ' bitti') + '" data-ifac="' + f.id + '" role="button" tabindex="0"><div class="if-s-m"><b>' + esc(I.kisiAd(f) || '(isimsiz)') + '</b>' +
            '<small>' + esc([t.ad, U.trim(trTarih(f.tarih) + ' ' + (f.saat || ''))].filter(Boolean).join(' · ')) + '</small></div>' +
            (n ? '<span class="tag bad">' + n + ' eksik</span>' : '<span class="tag ok">tamam</span>') +
            '<span class="if-s-acts"><button class="btn sm" data-ifword="' + f.id + '">Word</button><button class="btn sm danger" data-ifsil="' + f.id + '">Sil</button></span><span class="sb-ok" aria-hidden="true">›</span></div>';
        }
        var Y = L.filter(function (f) { return eks(f); }), B = L.filter(function (f) { return !eks(f); });
        return (Y.length ? '<h2 class="tk-h2">Devam eden <span class="if-say">' + Y.length + '</span></h2><div class="if-liste">' + Y.map(satir).join('') + '</div>' : '') +
          (B.length ? '<details class="if-bitenler"' + (Y.length ? '' : ' open') + '><summary>Tamamlanan ifadeler <span class="if-say">' + B.length + '</span><span class="sb-ok" aria-hidden="true">›</span></summary><div class="if-liste">' + B.map(satir).join('') + '</div></details>' : '');
      })() : '<div class="empty bn-empty">Henüz ifade tutanağı yok. “+ Yeni ifade” ile başlayın.</div>') + '</div>';
    main.querySelector('.view').addEventListener('click', function (e) {
      var b;
      if (e.target.closest('[data-if=yeni]')) { I.yeniSor(); return; }
      if (e.target.closest('[data-if=bos]')) {
        I.yeniSor(function (a) { var f = I.yeni(a.tur); A.printHtml(I.sayfa(f, true)); });
        return;
      }
      if ((b = e.target.closest('[data-ifword]'))) { var f = S.al('ifadeler', b.dataset.ifword); if (f) A.download(I.docx(f), I.dosyaAdi(f) + '.docx'); return; }
      if ((b = e.target.closest('[data-ifsil]'))) {
        var fs = S.al('ifadeler', b.dataset.ifsil); if (!fs) return;
        A.confirm('İfadeyi sil', '<p><b>' + esc(I.kisiAd(fs) || 'Bu ifade') + '</b> kalıcı olarak silinecek. Bu işlem geri alınamaz.</p>', 'Sil', true).then(function (ok) {
          if (ok) S.sil('ifadeler', fs.id).then(function () { A.toast('İfade silindi.'); I.liste(); });
        });
        return;
      }
      if ((b = e.target.closest('[data-ifac]'))) I.ac(b.dataset.ifac);
    });
    main.querySelector('.view').addEventListener('keydown', function (e) { var b = e.target.closest && e.target.closest('[data-ifac]'); if (b && e.target === b && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); I.ac(b.dataset.ifac); } });
  };

  /* Bağlanabilecek evrak dosyaları: son kayıtlar, bağlı olan her zaman listede */
  function dosyalar(secili) {
    var L = S.data.cases.slice().sort(function (a, b) { return (b.olay.yakalama || b.olusturma || '').localeCompare(a.olay.yakalama || a.olusturma || ''); }).slice(0, 20);
    if (secili && !L.some(function (c) { return c.id === secili; })) { var c = S.getCase(secili); if (c) L.unshift(c); }
    return L;
  }
  /* Düzenleyici */
  /* ---------- İfade formu: bölüm bölüm açılır kartlar; biten bölüm özet satırına küçülür ---------- */
  var IF_BOL = [['tutanak', 'Tutanak'], ['alan', 'İfadeyi alan'], ['kimlik', 'Kimlik'], ['avukat', 'Avukat'], ['beyan', 'Beyan']];
  var ifAcik = {};
  I.bolumEksik = function (f) {
    var k = f.kisi, E = { tutanak: [], alan: [], kimlik: [], avukat: [], beyan: [] }, p = function (b, yol, ad) { E[b].push([yol, ad]); };
    if (!f.tarih) p('tutanak', 'tarih', 'Tarih'); if (!f.saat) p('tutanak', 'saat', 'Saat');
    if (!tr(f.alan.ad)) p('alan', 'alan.ad', 'İfadeyi alanın adı'); if (!tr(f.yer)) p('alan', 'yer', 'Alındığı yer');
    if (!tr(k.ad)) p('kimlik', 'kisi.ad', 'Adı'); if (!tr(k.soyad)) p('kimlik', 'kisi.soyad', 'Soyadı');
    if (k.elle) { if (!tr(k.metin)) p('kimlik', 'kisi.metin', 'Kimlik cümlesi'); }
    else {
      if (!tr(k.tc)) p('kimlik', 'kisi.tc', 'T.C. no'); else if (!U.tcValid(tr(k.tc))) p('kimlik', 'kisi.tc', 'T.C. no hatalı');
      if (k.cins !== 'E' && k.cins !== 'K') p('kimlik', '#if-cins', 'Cinsiyet');
      if (!tr(k.baba)) p('kimlik', 'kisi.baba', 'Baba adı'); if (!tr(k.anne)) p('kimlik', 'kisi.anne', 'Anne adı');
      if (!tr(k.adres)) p('kimlik', 'kisi.adres', 'Adres');
    }
    if (TUR[f.tur].av) {
      if (avVarMi(f) && !tr(f.av.ad)) p('avukat', 'av.ad', 'Avukatın adı');
      if (!f.av.var && I.kontrol(f).some(function (x) { return /^18 yaşından küçük/.test(x[1]); })) p('avukat', 'av.var', 'Avukat gerekli (18 yaş altı)');
    }
    if (!tr(f.beyan.metin)) p('beyan', 'beyan.metin', 'Beyan');
    return E;
  };
  function bolAlt(f, b) {
    var k = f.kisi, s;
    if (b === 'tutanak') { s = f.suc && T.Kontrol.bul(f.suc); return [TUR[f.tur].ad, U.trim(trTarih(f.tarih) + ' ' + (f.saat || '')), s && s.ad].filter(Boolean).join(' · '); }
    if (b === 'alan') return [U.trim(adFmt(f.alan.ad) + ' ' + (f.alan.rutbe || '')), f.yer].filter(Boolean).join(' · ') || 'Yazılmadı';
    if (b === 'kimlik') return (I.kisiAd(f) || 'Adı soyadı yazılmadı') + (tr(k.tc) ? ' · T.C. ' + tr(k.tc) : '');
    if (b === 'avukat') return f.av.var ? 'Avukat eşliğinde' + (tr(f.av.ad) ? ': Av. ' + adFmt(f.av.ad) : '') : 'Avukatsız';
    var n = (tr(f.beyan.metin).match(/\S+/g) || []).length; return n ? n + ' kelime' : 'Henüz yazılmadı';
  }
  function bolGorunur(f) { return IF_BOL.filter(function (b) { return b[0] !== 'avukat' || TUR[f.tur].av; }); }
  var mob = 'form';
  I.duzenle = function (arg) {
    var A = App(), st = S.data.settings, main = $('#main');
    var f = typeof arg === 'string' ? S.al('ifadeler', arg) : (arg && arg.id && arg.kisi ? arg : null);
    if (!f) {
      arg = arg && typeof arg === 'object' ? arg : {};
      f = I.yeni(arg.tur || 'supheli');
      if (arg.suc) f.suc = arg.suc;
      if (arg.dosyaId) {
        var dd = S.al('dosyalar', arg.dosyaId), dk = dd && dd.kisiler.filter(function (x) { return x.id === arg.kisiId; })[0];
        if (dk) { f.kisi = T.Dosya.ifadeKimlik(dd, dk); f.dosyaId = dd.id; f.kisiId = dk.id; f.av.var = !!dk.av; var ds = T.Kontrol.esle(dd.olay.suc); if (ds) f.suc = ds.id; }
      }
      if (arg.caseId) {
        var c = S.getCase(arg.caseId);
        if (c) { f.kisi = I.kisiKayittan(c, f.tur); f.caseId = c.id; var ks = T.Kontrol.esle(c.emir.suc); if (ks && !f.suc) f.suc = ks.id; }
      }
    }
    mob = 'form';
    var t = TUR[f.tur];
    function fld(lbl, inner, cls, hint) { return '<div class="f' + (cls ? ' ' + cls : '') + '"><label>' + lbl + '</label>' + inner + (hint ? '<div class="hint">' + hint + '</div>' : '') + '</div>'; }
    function inp(p, v, ek) { return '<input data-f="' + p + '" value="' + esc(v == null ? '' : v) + '"' + (ek || '') + '>'; }
    function persSec(k) { return '<select data-pers="' + k + '"><option value="">Listeden seç…</option>' + st.personel.map(function (p) { return '<option value="' + p.id + '">' + esc(p.ad + (p.rutbe ? ' · ' + p.rutbe : '')) + '</option>'; }).join('') + '</select>'; }
    var K = f.kisi, acik = ifAcik[f.id];
    if (!acik) { var E0 = I.bolumEksik(f), ilk = bolGorunur(f).filter(function (b) { return E0[b[0]].length; })[0]; acik = ifAcik[f.id] = {}; if (ilk) acik[ilk[0]] = true; }
    function bol(k, body) {
      var ad = IF_BOL.filter(function (b) { return b[0] === k; })[0][1], son = k === 'beyan';
      return '<details class="card sb-bol if-bol" data-ifb="' + k + '"' + (acik[k] ? ' open' : '') + (k === 'avukat' && !t.av ? ' hidden' : '') + '><summary>' +
        '<span class="sb-no" id="if-no-' + k + '"></span><span class="sb-bb"><b>' + (k === 'kimlik' ? '<span id="if-kimlik-bas">' + esc(U.cap(t.kimlik)) + '</span>' : ad) + '</b><small id="if-alt-' + k + '"></small></span>' +
        '<span id="if-tag-' + k + '"></span><span class="sb-ok" aria-hidden="true">›</span></summary><div class="body">' + body +
        (son ? '' : '<button type="button" class="btn tk-btn tk-ikincil if-devam" data-ifdevam="' + k + '">Tamam, sonraki bölüm ›</button>') + '</div></details>';
    }
    var html = '<div class="editor ifade-ed" data-mob="form">' +
      '<div class="ed-switch"><button type="button" data-m="form" class="on">Form</button><button type="button" data-m="prev">Önizleme <span class="cnt" id="if-cnt" hidden></span></button></div>' +
      '<div class="form-col" id="iform">' +
      (f.dosyaId && S.al('dosyalar', f.dosyaId) ? '<div class="bn-top"><button type="button" class="btn sm" data-if="dosya">← Tahkikat dosyasına dön</button></div>' : '') +
      '<div class="ed-head"><h1 id="if-baslik">' + esc(t.ad) + ' İfade Tutanağı</h1><span class="meta" id="if-meta">' + (S.al('ifadeler', f.id) ? 'Kayıtlı · ' + U.dt(f.guncelleme) : 'Yazmaya başlayınca kendiliğinden kaydedilir') + '</span></div>' +
      '<div class="tk-kart sb-ozet if-ozet" id="if-ozet"></div>' +
      bol('tutanak',
      '<div class="if-turler">' + I.SIRA.map(function (k) { return '<button type="button" class="chip' + (f.tur === k ? ' on' : '') + '" data-tur="' + k + '">' + esc(TUR[k].ad) + '</button>'; }).join('') + '</div>' +
      '<div class="grid g3" style="margin-top:12px">' + fld('Tarih', '<input type="date" data-f="tarih" value="' + esc(f.tarih) + '">') +
      fld('Saat', '<div class="row"><input type="time" data-f="saat" value="' + esc(f.saat) + '"><button type="button" class="btn sm" data-if="simdi">Şimdi</button></div>') +
      fld('Suç tipi (sorular için)', '<select data-f="suc"><option value="">Seçilmedi</option>' + T.Kontrol.SUCLAR.map(function (s) { return '<option value="' + s.id + '"' + (f.suc === s.id ? ' selected' : '') + '>' + esc(s.ad) + '</option>'; }).join('') + '</select>') + '</div>' +
      fld('Evrak dosyası (üst yazının ek listesine girer)', '<select data-f="caseId"><option value="">Bağlı değil</option>' + dosyalar(f.caseId).map(function (c) {
        return '<option value="' + c.id + '"' + (f.caseId === c.id ? ' selected' : '') + '>' + esc([U.formatName(c.kisi.ad) || '(isimsiz)', c.emir.suc, U.d(c.olay.yakalama)].filter(Boolean).join(' · ')) + '</option>';
      }).join('') + '</select>', 'full', 'Kimliği bir kayıttan aldığınızda o kayda kendiliğinden bağlanır.')) +
      bol('alan', '<div class="grid">' +
      fld('İfadeyi alan', persSec('alan'), 'full') + fld('Adı Soyadı', inp('alan.ad', f.alan.ad)) + fld('Rütbesi', inp('alan.rutbe', f.alan.rutbe)) +
      fld('Görevi (imzada)', inp('alan.gorev', f.alan.gorev, ' placeholder="Ör. Karakol Komutan Yrd."')) + fld('İfadenin alındığı yer', inp('yer', f.yer, ' placeholder="Ör. Kaş Merkez Jandarma Karakol Komutanlığı"')) +
      '</div><h4 class="sb-ara">Hazır bulunan (isteğe bağlı)</h4><div class="grid">' +
      fld('Listeden seç', persSec('hazir'), 'full') + fld('Adı Soyadı', inp('hazir.ad', f.hazir.ad)) + fld('Rütbesi', inp('hazir.rutbe', f.hazir.rutbe)) + fld('Görevi', inp('hazir.gorev', f.hazir.gorev)) +
      '</div>') +
      bol('kimlik',
      '<div class="if-kaynak"><button type="button" class="btn tk-btn tk-ikincil" data-if="kps">UYAP / KPS metninden doldur</button>' + (S.data.cases.length ? '<button type="button" class="btn tk-btn tk-ikincil" data-if="kayit">Yakalama kaydından al</button>' : '') + '</div>' +
      '<div class="grid">' + fld('Adı', inp('kisi.ad', K.ad, ' autocomplete="off"')) + fld('Soyadı', inp('kisi.soyad', K.soyad, ' autocomplete="off"')) +
      fld('T.C. Kimlik No <span id="if-tc"></span>', inp('kisi.tc', K.tc, ' inputmode="numeric" maxlength="11"')) +
      fld('Cinsiyeti', '<div class="seg" id="if-cins" tabindex="-1"><button type="button" data-cins="E" class="' + (K.cins === 'E' ? 'on' : '') + '">Erkek (oğlu)</button><button type="button" data-cins="K" class="' + (K.cins === 'K' ? 'on' : '') + '">Kadın (kızı)</button></div>') +
      '</div><label class="chk" style="margin-top:10px"><input type="checkbox" data-f="kisi.elle"' + (K.elle ? ' checked' : '') + '> Kimlik cümlesini elle yazacağım (yabancı uyruklu vb.)</label>' +
      '<div id="if-elle"' + (K.elle ? '' : ' hidden') + '>' + fld('Kimlik cümlesi', '<textarea data-f="kisi.metin" rows="3" placeholder="Ör. (Pasaport No: …) Suriye uyruklu, 01.01.1990 doğumlu…">' + esc(K.metin) + '</textarea>') + '</div>' +
      '<div id="if-kimlik"' + (K.elle ? ' hidden' : '') + '><h4 class="sb-ara">Nüfus bilgileri</h4><div class="grid">' +
      fld('Baba adı', inp('kisi.baba', K.baba)) + fld('Anne adı', inp('kisi.anne', K.anne)) + fld('Doğum yeri', inp('kisi.dyer', K.dyer)) + fld('Doğum tarihi', inp('kisi.dtar', K.dtar, ' placeholder="gg.aa.yyyy"')) +
      fld('Nüfus ili', inp('kisi.nil', K.nil)) + fld('Nüfus ilçesi', inp('kisi.nilce', K.nilce)) + fld('Nüfus mahalle/köyü', inp('kisi.nmah', K.nmah, ' placeholder="Ör. Andifli Mahallesi"'), 'full') +
      '</div><h4 class="sb-ara">Adres ve durum</h4><div class="grid">' +
      fld('İkamet adresi', '<textarea data-f="kisi.adres" rows="2">' + esc(K.adres) + '</textarea>', 'full') +
      fld('Medeni hâli', '<select data-f="kisi.medeni"><option value="">—</option>' + I.MEDENI.map(function (x) { return '<option' + (K.medeni === x ? ' selected' : '') + '>' + x + '</option>'; }).join('') + '</select>') +
      fld('Çocuk sayısı', inp('kisi.cocuk', K.cocuk, ' inputmode="numeric"')) +
      fld('Öğrenimi', '<select data-f="kisi.egitim"><option value="">—</option>' + I.EGITIM.map(function (x) { return '<option' + (K.egitim === x ? ' selected' : '') + '>' + x + '</option>'; }).join('') + '</select>') +
      '</div></div><h4 class="sb-ara">İş ve iletişim</h4><div class="grid">' + fld('İşi', inp('kisi.is', K.is)) + fld('Telefonu', inp('kisi.tel', K.tel, ' inputmode="tel"')) + fld(esc(t.isyeri ? 'İş ve yerleşim yeri' : 'İş yeri adresi'), inp('kisi.isadres', K.isadres), 'full') + '</div>') +
      bol('avukat',
      '<label class="chk"><input type="checkbox" data-f="av.var"' + (f.av.var ? ' checked' : '') + '> İfade avukat eşliğinde alınıyor</label>' +
      '<div class="grid" id="if-av"' + (f.av.var ? '' : ' hidden') + ' style="margin-top:10px">' + fld('Avukatın adı soyadı', inp('av.ad', f.av.ad)) + fld('Barosu', inp('av.baro', f.av.baro)) + fld('Baro sicil no', inp('av.sicil', f.av.sicil)) +
      fld('Avukatın beyanı (boşsa kalıp yazılır)', '<textarea data-f="av.beyan" rows="2" placeholder="' + esc(avBeyanVars(t)) + '">' + esc(f.av.beyan) + '</textarea>', 'full') + '</div>') +
      bol('beyan',
      '<label class="chk"><input type="checkbox" data-f="beyan.giris"' + (f.beyan.giris ? ' checked' : '') + '> Başa “Yukarıda vermiş olduğum kimlik bilgileri doğrudur…” cümlesini ekle</label>' +
      '<label class="chk"><input type="checkbox" data-f="beyan.dedi"' + (f.beyan.dedi ? ' checked' : '') + '> Sonuna “dedi.” ekle</label>' +
      '<div id="if-sorular"></div>' +
      fld('Beyan <span class="hint" id="if-say"></span>' + (T.YZ && T.YZ.acik() ? ' <button type="button" class="linkbtn" data-if="yz">Yazımı düzelt (yapay zekâ)</button>' : ''),
        '<textarea data-f="beyan.metin" id="if-beyan" rows="12" placeholder="İfadeyi verenin anlatımı. Klavyedeki mikrofona basarak konuşarak da yazabilirsiniz.">' + esc(f.beyan.metin) + '</textarea>')) +
      '<div class="if-sil"><button type="button" class="linkbtn" data-if="sil">Bu ifadeyi sil</button></div>' +
      '<div class="tk-alt yan if-alt"><button type="button" class="btn tk-btn tk-ikincil" data-if="word">Word indir</button><button type="button" class="btn primary tk-btn" data-if="yazdir">Yazdır</button></div>' +
      '</div>' +
      '<div class="prev-col"><div class="prev-bar"><button class="btn primary" data-if="yazdir">Yazdır</button><button class="btn" data-if="word">Word indir</button><span class="spacer"></span><button class="btn sm" data-if="bosyaz">Boş matbu yazdır</button></div>' +
      '<div class="issues" id="if-issues"></div><div class="prev-scroll" id="if-scroll"><div class="prev-pages" id="if-prev"></div></div></div></div>';
    main.innerHTML = html;
    var root = $('.ifade-ed');

    function onizle() {
      var pv = $('#if-prev'), sc = $('#if-scroll');
      pv.innerHTML = I.sayfa(f, false);
      if (sc.clientWidth) {
        var cs = getComputedStyle(sc), w = sc.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
        pv.style.zoom = Math.max(0.35, Math.min(1, w / (21 / 2.54 * 96))).toFixed(3);
      }
      var ks = I.kontrol(f), LBL = { err: 'Hata', warn: 'Uyarı' };
      $('#if-issues').innerHTML = ks.length ? ks.map(function (i) { return '<div class="issue ' + i[0] + '"><b>' + LBL[i[0]] + '</b><span>' + esc(i[1]) + '</span></div>'; }).join('') : '<div class="issue ok"><b>Tamam</b><span>Eksik görünmüyor.</span></div>';
      var cnt = $('#if-cnt'); cnt.hidden = !ks.length; cnt.textContent = ks.length; cnt.classList.toggle('err', ks.some(function (i) { return i[0] === 'err'; }));
      var tc = tr(f.kisi.tc); $('#if-tc').innerHTML = tc ? (U.tcValid(tc) ? '<span class="tag ok">Geçerli</span>' : '<span class="tag bad">Hatalı</span>') : '';
      var sy = (tr(f.beyan.metin).match(/\S+/g) || []).length; $('#if-say').textContent = sy ? '· ' + sy + ' kelime' : '';
    }
    function sorular() {
      var el = $('#if-sorular'), s = f.suc && T.Kontrol.bul(f.suc);
      if (!s) { el.innerHTML = ''; return; }
      var gr = T.Kontrol.soruGruplari(f.tur);
      el.innerHTML = '<details class="if-sor" open><summary>' + esc(s.ad) + ' · ifadede sorulacaklar</summary>' + gr.map(function (g) {
        return '<div class="if-sor-g"><b>' + esc(T.Kontrol.GRUP_AD[g]) + '</b>' + (s.sorular[g] || []).map(function (q) { return '<button type="button" class="if-q" data-q="' + esc(q) + '"><span>+</span>' + esc(q) + '</button>'; }).join('') + '</div>';
      }).join('') + '<div class="hint">Soruya dokunun: beyana “SORULDU: … CEVABEN:” olarak eklenir.</div></details>';
    }
    function bolTazele() {
      var E = I.bolumEksik(f), G = bolGorunur(f), tm = 0, L = [];
      G.forEach(function (b, i) {
        var k = b[0], n = E[k].length, d = $('details[data-ifb="' + k + '"]', root);
        if (!n) tm++; E[k].forEach(function (x) { L.push([k, x]); });
        if (d) d.classList.toggle('bitti', !n);
        var no = $('#if-no-' + k); if (no) { no.textContent = n ? i + 1 : '✓'; no.classList.toggle('tamam', !n); }
        var tg = $('#if-tag-' + k); if (tg) tg.innerHTML = n ? '<span class="tag bad">' + n + ' eksik</span>' : k === 'avukat' && !f.av.var ? '<span class="tag bekle">avukatsız</span>' : '<span class="tag ok">tamam</span>';
        var al = $('#if-alt-' + k); if (al) al.textContent = bolAlt(f, k);
      });
      var oz = $('#if-ozet'), hep = tm === G.length;
      if (oz) oz.innerHTML = '<div class="sb-oz-bas"><b>' + (hep ? 'Tutanak hazır' : 'Doldurulacaklar') + '</b><span class="' + (hep ? 'ds-bitti' : 'ds-oran') + '">' + (hep ? '✓ Hepsi tamam' : tm + '/' + G.length + ' bölüm tamam') + '</span></div>' +
        '<div class="ds-bar" aria-hidden="true"><i style="width:' + Math.round(tm * 100 / G.length) + '%"></i></div>' +
        (L.length ? '<div class="sb-cipler"><span class="hint">Eksik:</span>' + L.map(function (x) { return '<button type="button" class="sb-cip" data-ifgit="' + esc(x[1][0]) + '" data-ifbol="' + x[0] + '">' + esc(x[1][1]) + '</button>'; }).join('') + '</div>'
          : '<p class="hint" style="margin:0">Önizlemeyi kontrol edip yazdırın veya Word olarak alın.</p>');
    }
    function degisti(yeniden) { kaydet(f); bolTazele(); if (yeniden) { sorular(); } onizle(); $('#if-meta').textContent = 'Değişiklikler kaydediliyor…'; setTimeout(function () { if ($('#if-meta')) $('#if-meta').textContent = 'Otomatik kaydedildi · ' + U.t(U.now()); }, 700); }
    function turAyarla(k) {
      f.tur = k; t = TUR[k];
      $$('.if-turler [data-tur]', root).forEach(function (b) { b.classList.toggle('on', b.dataset.tur === k); });
      $('#if-baslik').textContent = t.ad + ' İfade Tutanağı';
      $('#if-kimlik-bas').textContent = U.cap(t.kimlik);
      $('details[data-ifb="avukat"]', root).hidden = !t.av;
      degisti(true);
    }
    /* Sabit Bilgiler’de yazılı olanı değiştirmez; bu ifade açıldığında boş olan alanları öğrenir (ilk kullanım) */
    var ogren = {};
    ['alan', 'gorev', 'yer', 'hazir', 'hgorev'].forEach(function (k) { if (!U.trim((st.ifade || {})[k] || '')) ogren[k] = 1; });
    function hatirla() {
      var v = st.ifade, p = function (ad) { var x = st.personel.filter(function (q) { return U.low(q.ad) === U.low(ad); })[0]; return x ? x.id : ''; };
      var yeni = { alan: p(f.alan.ad), gorev: f.alan.gorev, yer: f.yer, hazir: p(f.hazir.ad), hgorev: f.hazir.gorev }, dg = false;
      Object.keys(ogren).forEach(function (k) { if (v[k] !== yeni[k]) { v[k] = yeni[k]; dg = true; } });
      if (dg) A.saveSettings();
    }
    onizle(); sorular(); bolTazele();
    root.addEventListener('toggle', function (e) { var d = e.target; if (d.dataset && d.dataset.ifb) acik[d.dataset.ifb] = d.open; }, true);
    root.addEventListener('click', function (e) {
      var g = e.target.closest('[data-ifgit],[data-ifdevam]'); if (!g) return;
      var hedefBol, hedef;
      if (g.dataset.ifdevam) {
        var E = I.bolumEksik(f), L = bolGorunur(f).map(function (b) { return b[0]; }), i = L.indexOf(g.dataset.ifdevam);
        var su = $('details[data-ifb="' + g.dataset.ifdevam + '"]', root); su.open = false; acik[g.dataset.ifdevam] = false;
        hedefBol = L.slice(i + 1).filter(function (b) { return E[b].length; })[0] || L[i + 1];
      } else { hedefBol = g.dataset.ifbol; hedef = g.dataset.ifgit.charAt(0) === '#' ? $(g.dataset.ifgit, root) : $('[data-f="' + g.dataset.ifgit + '"]', root); }
      var d = hedefBol && $('details[data-ifb="' + hedefBol + '"]', root); if (!d) return;
      d.open = true; acik[hedefBol] = true;
      (hedef || d).scrollIntoView({ block: hedef ? 'center' : 'start', behavior: 'smooth' });
      if (hedef) setTimeout(function () { hedef.focus({ preventScroll: true }); }, 250);
    });

    root.addEventListener('input', function (e) {
      var el = e.target, p = el.dataset.f; if (!p || el.type === 'checkbox') return;
      U.set(f, p, el.value);
      if (/^(alan|hazir)\.|^yer$/.test(p)) hatirla();
      degisti(p === 'suc');
    });
    root.addEventListener('change', function (e) {
      var el = e.target;
      if (el.dataset.f && el.type === 'checkbox') {
        U.set(f, el.dataset.f, el.checked);
        if (el.dataset.f === 'kisi.elle') { $('#if-elle').hidden = !el.checked; $('#if-kimlik').hidden = el.checked; }
        if (el.dataset.f === 'av.var') $('#if-av').hidden = !el.checked;
        degisti(); return;
      }
      if (el.dataset.f === 'suc' || el.tagName === 'SELECT' && el.dataset.f) { U.set(f, el.dataset.f, el.value); degisti(el.dataset.f === 'suc'); return; }
      if (el.dataset.pers) {
        var pr = S.person(el.value); if (!pr) return;
        var k = el.dataset.pers; f[k].ad = pr.ad; f[k].rutbe = pr.rutbe;
        $('[data-f="' + k + '.ad"]', root).value = pr.ad; $('[data-f="' + k + '.rutbe"]', root).value = pr.rutbe;
        el.value = ''; hatirla(); degisti();
      }
    });
    root.addEventListener('click', function (e) {
      var b = e.target.closest('[data-tur],[data-cins],[data-q],[data-m],[data-if]'); if (!b) return;
      if (b.dataset.tur) { turAyarla(b.dataset.tur); return; }
      if (b.dataset.cins) { f.kisi.cins = b.dataset.cins; $$('#if-cins button').forEach(function (x) { x.classList.toggle('on', x === b); }); degisti(); return; }
      if (b.dataset.q) {
        var ta = $('#if-beyan'), ek = 'SORULDU: ' + b.dataset.q + '\nCEVABEN: ';
        ta.value = (tr(ta.value) ? ta.value.replace(/\s+$/, '') + '\n' : '') + ek;
        f.beyan.metin = ta.value; ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length); degisti(); return;
      }
      if (b.dataset.m) {
        mob = b.dataset.m; root.dataset.mob = mob;
        $$('.ed-switch [data-m]', root).forEach(function (x) { x.classList.toggle('on', x === b); });
        if (mob === 'prev') onizle();
        window.scrollTo(0, 0); return;
      }
      var a = b.dataset.if;
      if (a === 'dosya') { I.flush(); A.go('dosya', f.dosyaId); return; }
      if (a === 'simdi') { var d = new Date(); f.tarih = U.toDateStr(d); f.saat = U.t(U.toLocal(d)); $('[data-f=tarih]', root).value = f.tarih; $('[data-f=saat]', root).value = f.saat; degisti(); }
      else if (a === 'yazdir') { I.flush(); A.printHtml(I.sayfa(f, false)); }
      else if (a === 'bosyaz') A.printHtml(I.sayfa(f, true));
      else if (a === 'word') { I.flush(); A.download(I.docx(f), I.dosyaAdi(f) + '.docx'); A.toast('Word dosyası İndirilenler klasörüne kaydedildi.', 'ok'); }
      else if (a === 'sil') {
        if (!S.al('ifadeler', f.id) && !bekleyen) { A.go('ifadeler'); return; }
        A.confirm('İfadeyi sil', '<p><b>' + esc(I.kisiAd(f) || 'Bu ifade') + '</b> kalıcı olarak silinecek. Bu işlem geri alınamaz.</p>', 'Sil', true).then(function (ok) {
          if (!ok) return; clearTimeout(zaman); bekleyen = null; S.sil('ifadeler', f.id).then(function () { A.toast('İfade silindi.'); A.go('ifadeler'); });
        });
      }
      else if (a === 'kps') {
        A.modal('<h2>UYAP / KPS metninden doldur</h2><div class="mbody"><p class="hint" style="margin-top:0">KPS sorgusunu veya UYAP kaydını kopyalayıp yapıştırın. Bulunan bilgiler forma aktarılır; boş kalanlara dokunulmaz.</p><textarea class="inp" id="kps-t" rows="9"></textarea></div>' +
          '<div class="mfoot"><button class="btn" data-x="0">Vazgeç</button><button class="btn primary" data-x="1">Doldur</button></div>', function (el) {
          el.addEventListener('click', function (ev) {
            var x = ev.target.closest('[data-x]'); if (!x) return;
            if (x.dataset.x === '1') {
              var n = I.kisiMetinden(f.kisi, $('#kps-t', el).value);
              if (!n) { A.toast('Metinde kimlik bilgisi bulunamadı.', 'err'); return; }
              A.closeModal(); kaydet(f); I.duzenle(f); A.toast(n + ' bilgi forma aktarıldı. Lütfen kontrol edin.', 'ok');
            } else A.closeModal();
          });
        });
      }
      else if (a === 'kayit') {
        var kl = S.data.cases.slice().sort(function (x, y) { return (y.olay.yakalama || '').localeCompare(x.olay.yakalama || ''); }).slice(0, 20);
        A.modal('<h2>Yakalama kaydından al</h2><div class="mbody"><div class="bn-list">' + kl.map(function (c) {
          var mg = magdurdanMi(c, f.tur);
          return '<div class="bn-item" data-cid="' + c.id + '"><div class="bn-main"><b>' + esc(mg ? U.formatName(c.magdur.ad) : U.formatName(c.kisi.ad) || '(isimsiz)') + '</b>' + (mg ? ' <span class="tag suc">Mağdur</span>' : '') + '<div class="hint">' + esc([U.dt(c.olay.yakalama, ' '), c.emir.suc, mg ? 'şüpheli: ' + U.formatName(c.kisi.ad) : ''].filter(Boolean).join(' · ')) + '</div></div></div>';
        }).join('') + '</div></div><div class="mfoot"><button class="btn" data-x="0">Vazgeç</button></div>', function (el) {
          el.addEventListener('click', function (ev) {
            var it = ev.target.closest('[data-cid]');
            if (it) { var c = S.getCase(it.dataset.cid); f.kisi = I.kisiKayittan(c, f.tur); f.caseId = c.id; var ks = T.Kontrol.esle(c.emir.suc); if (ks && !f.suc) f.suc = ks.id; A.closeModal(); kaydet(f); I.duzenle(f); A.toast('Kimlik bilgileri kayıttan alındı.', 'ok'); return; }
            if (ev.target.closest('[data-x]')) A.closeModal();
          });
        }, true);
      }
      else if (a === 'yz') {
        var adlar = [I.kisiAd(f), adFmt(f.av.ad), adFmt(f.alan.ad), adFmt(f.hazir.ad)];
        T.YZ.duzelt({ baslik: 'Beyanın yazımını düzelt', tur: 'yazim', metin: f.beyan.metin, adlar: adlar, uygula: function (yeni) { f.beyan.metin = yeni; $('#if-beyan').value = yeni; degisti(); } });
      }
    });
  };
})(window);
