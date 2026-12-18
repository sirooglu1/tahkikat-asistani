/* UYAP / KPS / MERNİS ekranlarından kopyalanan metinden kimlik ve yakalama bilgilerini çıkarır.
   Tamamen yerel çalışır; sonuçlar kullanıcıya onaylatılarak forma aktarılır. */
(function (root) {
  'use strict';
  var T = root.T = root.T || {};
  var U = T.U;
  var A = T.Parse = {};

  function norm(s) {
    return U.low(s).replace(/[ıİ]/g, 'i').replace(/ğ/g, 'g').replace(/ü/g, 'u').replace(/ş/g, 's').replace(/ö/g, 'o').replace(/ç/g, 'c')
      .replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
  }
  /* Alan -> etiket eş anlamlıları (normalize edilmiş) */
  var LABELS = {
    tc: ['tc kimlik no', 'tc kimlik numarasi', 'tc no', 'kimlik no', 'tckn', 't c kimlik no', 'tc'],
    adSoyad: ['adi soyadi', 'ad soyad', 'adi soyad', 'ad soyadi', 'isim soyisim', 'sahis', 'aranan sahis', 'kisi'],
    ad: ['adi', 'ad', 'isim'],
    soyad: ['soyadi', 'soyad', 'soyisim'],
    baba: ['baba adi', 'baba'],
    anne: ['anne adi', 'ana adi', 'anne'],
    babaAnne: ['baba ve anne adi', 'baba anne adi', 'baba ana adi', 'anne baba adi', 'baba ve ana adi'],
    dogumYeri: ['dogum yeri', 'dogum yer'],
    dogumTarihi: ['dogum tarihi', 'dog tarihi', 'dogum tar'],
    dogumYT: ['dogum yeri ve tarihi', 'dogum yeri tarihi', 'dogum yeri ve tarih'],
    nufusIl: ['il', 'nufus il', 'nufusa kayitli il', 'kayitli oldugu il'],
    nufusIlce: ['ilce', 'nufus ilce', 'nufusa kayitli ilce', 'kayitli oldugu ilce'],
    nufusMah: ['mahalle koy', 'mahalle', 'koy', 'mahalle koy adi', 'cilt adi'],
    nufus: ['nufusa kayitli oldugu yer', 'nufus kayit yeri', 'nufusa kayitli yer'],
    adres: ['adres', 'yerlesim yeri adresi', 'ikamet adresi', 'adres bilgisi', 'acik adres'],
    telefon: ['telefon', 'telefon no', 'tel', 'gsm', 'cep telefonu', 'cep tel', 'iletisim'],
    mahkeme: ['karar veren mahkeme', 'karar veren birim', 'birim', 'mahkeme', 'birim adi', 'arayan birim', 'talep eden birim', 'yakalama karari veren', 'karari veren', 'karar veren', 'dosya birimi'],
    dosya: ['dosya no', 'dosya numarasi', 'karar no', 'karar numarasi', 'esas no', 'sorusturma no', 'dosya', 'esas karar no', 'karar'],
    suc: ['suc', 'suc adi', 'suc turu', 'sucu', 'suc tipi', 'suc bilgisi'],
    cins: ['cinsiyet', 'cinsiyeti', 'cins']
  };
  var ALL = {};
  Object.keys(LABELS).forEach(function (k) { LABELS[k].forEach(function (l) { ALL[l] = k; }); });

  /* Bir satırda tek boşlukla yan yana yazılmış etiketleri ayırır: "İl: ANTALYA İlçe: KAŞ" → "İl: ANTALYA<TAB>İlçe: KAŞ" */
  function satirBol(line) {
    if ((line.match(/:/g) || []).length < 2) return line;
    var re = /:/g, m, kes = [];
    while ((m = re.exec(line))) {
      var once = line.slice(0, m.index).replace(/\s+$/, ''), w = once.split(/\s+/);
      for (var n = Math.min(4, w.length); n >= 1; n--) {
        var lbl = w.slice(w.length - n).join(' ');
        if (ALL[norm(lbl)]) { var c = once.length - lbl.length; if (c > 0 && /\s/.test(once.charAt(c - 1))) kes.push(c); break; }
      }
    }
    kes.sort(function (a, b) { return b - a; }).forEach(function (c) { line = line.slice(0, c).replace(/\s+$/, '') + '\t' + line.slice(c); });
    return line;
  }
  function pairs(text) {
    var out = [];
    var lines = String(text || '').replace(/\r/g, '').split('\n').map(satirBol);
    for (var i = 0; i < lines.length; i++) {
      var line = lines[i];
      /* "Etiket : Değer" veya "Etiket<TAB>Değer" (bir satırda birden çok olabilir) */
      var cells = line.split(/\t+| {3,}/).map(U.trim).filter(Boolean);
      var j = 0;
      while (j < cells.length) {
        var c = cells[j];
        var m = /^([^:]{1,40}?)\s*:\s*(.*)$/.exec(c);
        if (m && ALL[norm(m[1])]) {
          var val = m[2];
          if (!val && cells[j + 1] && !ALL[norm(cells[j + 1].replace(/:$/, ''))]) { val = cells[j + 1]; j++; }
          out.push([ALL[norm(m[1])], val]);
        } else if (ALL[norm(c.replace(/:$/, ''))] && cells[j + 1] !== undefined && !ALL[norm(cells[j + 1].replace(/:$/, ''))]) {
          out.push([ALL[norm(c.replace(/:$/, ''))], cells[j + 1].replace(/^:\s*/, '')]); j++;
        } else if (ALL[norm(c.replace(/:$/, ''))] && j === cells.length - 1 && lines[i + 1] !== undefined) {
          /* etiket satırda tek başına, değer alt satırda */
          var nx = U.trim(lines[i + 1]);
          if (nx && !ALL[norm(nx.replace(/:$/, ''))] && !/:/.test(nx.slice(0, 25))) { out.push([ALL[norm(c.replace(/:$/, ''))], nx.replace(/^:\s*/, '')]); i++; }
        }
        j++;
      }
    }
    return out;
  }

  var COURT = /([A-ZÇĞİÖŞÜa-zçğıöşü]+(?:\s+[A-ZÇĞİÖŞÜa-zçğıöşü]+)?\s+(?:\d+\s*\.\s*)?(?:Sulh Ceza Hakimliği|Sulh Ceza Hâkimliği|Asliye Ceza Mahkemesi|Ağır Ceza Mahkemesi|Çocuk Mahkemesi|Çocuk Ağır Ceza Mahkemesi|İcra Ceza Mahkemesi|İcra Hukuk Mahkemesi|Cumhuriyet Başsavcılığı|Asliye Hukuk Mahkemesi|Aile Mahkemesi|İnfaz Hakimliği))/i;

  /* Ana fonksiyon: { alan: değer } döndürür; değerler forma yazılacak biçimdedir */
  A.parse = function (text) {
    var r = {}, ps = pairs(text);
    ps.forEach(function (p) { var k = p[0], v = U.trim(p[1]); if (v && r[k] == null) r[k] = v; });
    var out = {};
    var flat = String(text || '');

    /* T.C. Kimlik No: etiketten ya da metindeki geçerli 11 haneli sayıdan */
    var tcCand = (r.tc || '').replace(/\D/g, '');
    if (!U.tcValid(tcCand)) {
      var all = flat.match(/\b[1-9]\d{10}\b/g) || [];
      tcCand = all.filter(U.tcValid)[0] || tcCand;
    }
    if (tcCand) out.tc = tcCand;

    var ad = r.adSoyad || ((r.ad || '') + ' ' + (r.soyad || ''));
    if (U.trim(ad)) out.ad = U.formatName(ad);
    if (r.babaAnne) {
      var ba = r.babaAnne.split(/\s*[-\/,]\s*/);
      if (ba[0]) out.baba = U.titleCase(ba[0]);
      if (ba[1]) out.anne = U.titleCase(ba[1]);
    }
    if (r.baba) out.baba = U.titleCase(r.baba);
    if (r.anne) out.anne = U.titleCase(r.anne);
    if (r.dogumYT) {
      var mt = /(\d{1,2}[.\/-]\d{1,2}[.\/-]\d{4})/.exec(r.dogumYT);
      if (mt) out.dogumTarihi = U.normDate(mt[1]);
      var yr = U.trim(r.dogumYT.replace(mt ? mt[1] : '', '').replace(/[-\/,]+\s*$/, '').replace(/^\s*[-\/,]+/, ''));
      if (yr) out.dogumYeri = U.titleCase(yr);
    }
    if (r.dogumYeri) out.dogumYeri = U.titleCase(r.dogumYeri);
    if (r.dogumTarihi) out.dogumTarihi = U.normDate(r.dogumTarihi.split(' ')[0]);
    if (r.nufus) out.nufus = U.titleCase(r.nufus);
    else if (r.nufusIl || r.nufusIlce || r.nufusMah) {
      out.nufus = [r.nufusIl, r.nufusIlce, r.nufusMah].filter(Boolean).map(U.titleCase).join(' - ');
    }
    if (r.adres) {
      /* "…/ANTALYA" -> "…/ANTALYA" (il büyük), diğer kısımlar baş harfi büyük */
      out.adres = r.adres.split('/').map(function (part, i, arr) {
        return i === arr.length - 1 && i > 0 ? U.up(U.trim(part)) : U.titleCase(part);
      }).join('/');
    }
    var tel = r.telefon || (flat.match(/\b0?5\d{2}[\s-]?\d{3}[\s-]?\d{2}[\s-]?\d{2}\b/) || [])[0];
    if (tel) {
      var d = tel.replace(/\D/g, '');
      if (d.length === 10) d = '0' + d;
      out.telefon = d.length === 11 ? d.slice(0, 4) + ' ' + d.slice(4, 7) + ' ' + d.slice(7, 9) + ' ' + d.slice(9) : tel;
    }
    var mh = r.mahkeme || (COURT.exec(flat) || [])[1];
    if (mh) out.mahkeme = U.titleCase(mh).replace(/(\d+)\s*\.\s*/g, '$1. ');
    var dn = (r.dosya || '').match(/(19|20)\d{2}\s*\/\s*[\w.-]+/);
    if (!dn) dn = flat.match(/\b(?:19|20)\d{2}\s*\/\s*\d+\b/);
    if (dn) out.dosya = dn[0].replace(/\s+/g, '');
    if (r.cins) { var cn = norm(r.cins); if (/^(k|kadin|kiz)/.test(cn)) out.cins = 'K'; else if (/^(e|erkek)/.test(cn)) out.cins = 'E'; }
    if (r.suc) out.suc = U.titleCase(r.suc.replace(/\s*suçu?(ndan)?\s*$/i, ''));
    return out;
  };

  A.FIELDS = {
    tc: 'T.C. Kimlik No', ad: 'Adı Soyadı', baba: 'Baba Adı', anne: 'Anne Adı', dogumYeri: 'Doğum Yeri', dogumTarihi: 'Doğum Tarihi',
    nufus: 'Nüfusa Kayıtlı Olduğu Yer', adres: 'Adres', telefon: 'Telefon', mahkeme: 'Karar Veren Mahkeme', dosya: 'Dosya / Karar No', suc: 'Suç'
  };
})(window);
