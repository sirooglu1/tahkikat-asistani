/* Veri katmanı: ayarlar + kayıtlar. Tüm veri yalnızca bu tarayıcının yerel deposunda (localStorage) tutulur.
   İsteğe bağlı PIN ile AES-GCM şifreleme (WebCrypto, cihaz içinde). Ağ isteği YOKTUR. */
(function (root) {
  'use strict';
  var T = root.T = root.T || {};
  var U = T.U;
  var KEY = 'tahkikat.v1';
  var KEY_BOZUK = 'tahkikat.v1.bozuk';   /* okunamayan eski kaydın el değmemiş kopyası */
  var S = T.Store = {};

  S.DEFAULT_HOLIDAYS = [
    '# Her yıl tekrarlayan resmî tatiller (AA-GG Açıklama)',
    '01-01 Yılbaşı',
    '04-23 Ulusal Egemenlik ve Çocuk Bayramı',
    '05-01 Emek ve Dayanışma Günü',
    '05-19 Atatürk\'ü Anma, Gençlik ve Spor Bayramı',
    '07-15 Demokrasi ve Millî Birlik Günü',
    '08-30 Zafer Bayramı',
    '10-29 Cumhuriyet Bayramı',
    '# Dinî bayramlar (YYYY-AA-GG Açıklama) — her yıl Diyanet takviminden kontrol ediniz.',
    '2025-03-30 Ramazan Bayramı', '2025-03-31 Ramazan Bayramı', '2025-04-01 Ramazan Bayramı',
    '2025-06-06 Kurban Bayramı', '2025-06-07 Kurban Bayramı', '2025-06-08 Kurban Bayramı', '2025-06-09 Kurban Bayramı',
    '2026-03-20 Ramazan Bayramı', '2026-03-21 Ramazan Bayramı', '2026-03-22 Ramazan Bayramı',
    '2026-05-27 Kurban Bayramı', '2026-05-28 Kurban Bayramı', '2026-05-29 Kurban Bayramı', '2026-05-30 Kurban Bayramı',
    '2027-03-09 Ramazan Bayramı', '2027-03-10 Ramazan Bayramı', '2027-03-11 Ramazan Bayramı',
    '2027-05-16 Kurban Bayramı', '2027-05-17 Kurban Bayramı', '2027-05-18 Kurban Bayramı', '2027-05-19 Kurban Bayramı',
    '# 2028 ve sonrası: Diyanet takvimi yayımlanınca buraya ekleyiniz.'
  ].join('\n');

  S.DEFAULT_TEXTS = {
    kanun943:
      'İfadesi alınmak amacıyla düzenlenen yakalama emri üzerine mesai saatleri dışında yakalanan ve belirlenen tarihte yargı mercii önünde hazır bulunmayı taahhüt eden kişinin serbest bırakılması, Cumhuriyet savcısı tarafından emredilebilir. Bu hüküm her yakalama emri için ancak bir kez uygulanabilir. Taahhüdünü yerine getirmeyen kişiye, yakalama emrinin düzenlendiği yer Cumhuriyet savcısı tarafından üçbin otuzbeş Türk lirası idari para cezası verilir.',
    haklar: [
      'Kimliğinizle ilgili sorulara doğru cevap vermek zorundasınız. Kimliğiniz ile ilgili bilgileri vermemeniz veya yanlış bilgi vermeniz suç teşkil edecektir.',
      'İsnat edilen suç hakkında açıklamada bulunmama yani susma hakkına sahipsiniz.',
      'Yakalandığınızı ve/veya gözaltına alındığınızı yakınlarınıza haber verme hakkınız vardır. Haber vermek istediğiniz yakınınıza veya belirlediğiniz bir kişiye veya yazılı olarak karşı çıkmadığınız takdirde büyükelçiliğinize, konsolosluğunuza durum derhal bildirilecektir.',
      'Aleyhinize var olan şüpheleri ortadan kaldırmak için lehinize olan hususları öne sürebilirsiniz.',
      'Müdafi tayin hakkınız vardır. Müdafi tayin edebilecek durumunuz yoksa baro tarafından tayin edilebilecek bir müdafiin hukuki yardımından yararlanabilirsiniz. Müdafi ile görüşme ve konuşma hakkınız vardır. Müdafiiniz ifade alma esnasında hazır bulunabilir.',
      'Yakalama, gözaltına alma işlemine veya gözaltı süresinin uzatılmasına ilişkin Cumhuriyet Savcısının yazılı emrine karşı, hemen serbest bırakılmanızı sağlamak için Sulh Ceza Hâkimine başvurabilirsiniz.'
    ].join('\n'),
    taahhutNot: '(İş bu tutanak CMK 161/3 maddesi uyarınca nöbetçi Cumhuriyet Savcısının sözlü talimatı ile hazırlanmış olup mümkün olan en kısa sürede imzaya sunulur.)'
  };

  S.defaultSettings = function () {
    return {
      kurulumTamam: false,
      birim: {
        il: '', ilce: '',
        kaymakamlik: '',            /* ör. KEMER KAYMAKAMLIĞI */
        karakolUzun: '',            /* ör. Yeşilköy Jandarma Karakol Komutanlığı */
        karakolKisa: '',            /* ör. Yeşilköy J.Krk.K.lığı. */
        karakolImza: '',            /* ör. Yeşilköy J.Krk.K. */
        sayi: '',                   /* ör. 12345678-270.99- */
        adres: '', telefon: '', eposta: '',
        gizlilik: 'HİZMETE ÖZEL'
      },
      komutan: { ad: '', rutbe: '' },
      hazirlayan: { ad: '', unvan: '', telefon: '' },
      personel: [],                 /* {id, ad, rutbe, sicil} */
      /* Sabit tim: yeni kayıt ve dosyalarda imzalar buradan gelir (personel id) */
      tim: { p1: '', p2: '', p3: '' },
      savcilar: [],                 /* {id, ad, yer} */
      varsayilan: {
        taahhutGun: 5, gunTuru: 'is',
        mesaiBas: '08:00', mesaiBit: '17:00',
        ipc: '3.035,00 TL', ipcYil: '',
        savcilikYeri: '',           /* ör. Kemer */
        hastane: '',                /* ör. Kemer Devlet Hastanesi */
        faaliyet: 'devriye',
        duzenleyen: '',             /* personel id */
        sonGunYaz: false,
        yaziTipi: 'Arial', puntoBuyuk: 11,
        ekler: 'Uyap Çıktısı|1\nKPS Çıktısı|1',
        bnKalip: 'kisa',            /* bilgi notu kalıbı: kisa | detayli (son seçilen) */
        acilis: 'ana'               /* uygulama açılış ekranı: ana | asistan | kayitlar */
      },
      /* İfade tutanağı: son kullanılan ifadeyi alan / hazır bulunan (personel id) ve yer */
      ifade: { alan: '', gorev: '', yer: '', hazir: '', hgorev: '' },
      /* İsteğe bağlı yapay zekâ yardımı (kopyala-yapıştır; uygulama bağlanmaz) */
      yz: { acik: false },
      metinler: U.clone(S.DEFAULT_TEXTS),
      tatiller: S.DEFAULT_HOLIDAYS,
      logolar: { sol: null, sag: null, goster: true },
      guvenlik: { otoSilGun: 0, kilitDk: 15 },
      surum: 1
    };
  };

  /* Derin birleştirme: eksik ayar alanlarını varsayılandan tamamlar */
  function merge(def, val) {
    if (val == null) return def;
    if (Array.isArray(def) || typeof def !== 'object' || def === null) return val;
    var out = {};
    Object.keys(def).forEach(function (k) { out[k] = merge(def[k], val[k]); });
    Object.keys(val).forEach(function (k) { if (!(k in out)) out[k] = val[k]; });
    return out;
  }

  /* Eski sürüm ayarlarını günceller: 2027 bayram tarihleri Diyanet takvimiyle doğrulandı */
  function migrate(st) {
    /* Ana Sayfa eklendi: eski varsayılan açılış (Kayıtlar) Ana Sayfa olur; Asistan seçenler etkilenmez */
    if (st.varsayilan && !st.anaSayfa) { if (st.varsayilan.acilis === 'kayitlar') st.varsayilan.acilis = 'ana'; st.anaSayfa = 1; }
    /* Tim eklenmeden önceki sürüm: varsayılan düzenleyen 1. imza olur */
    if (st.tim && !st.tim.p1 && !st.tim.p2 && st.varsayilan && st.varsayilan.duzenleyen) st.tim.p1 = st.varsayilan.duzenleyen;
    if (typeof st.tatiller === 'string' && st.tatiller.indexOf('(tahmini)') >= 0) {
      st.tatiller = st.tatiller.replace('# 2027 tarihleri tahminîdir, resmî takvim yayımlanınca düzeltiniz:', '# 2027 (Diyanet takvimi)')
        .replace(/^(2027-0[35]-\d\d [^\n]*?) \(tahmini\)$/gm, '$1');
    }
  }

  S.data = null;          /* { settings, cases, notlar, ifadeler, kontroller } */
  /* Kayıtlarla birlikte saklanan, yedeğe ve otomatik silmeye dahil diğer listeler */
  var KOL = ['notlar', 'ifadeler', 'kontroller', 'dosyalar'];
  S.KOL = KOL;
  function veri(settings, obj) {
    var d = { settings: settings, cases: (obj && obj.cases) || [] };
    KOL.forEach(function (k) { d[k] = (obj && obj[k]) || []; });
    return d;
  }
  S.bosVeri = function () { return veri(S.defaultSettings(), null); };
  function anlik() { var d = { settings: S.data.settings, cases: S.data.cases }; KOL.forEach(function (k) { d[k] = S.data[k]; }); return d; }
  S.key = null;           /* CryptoKey (PIN etkinse) */
  S.envelope = null;      /* şifreli zarf: { enc, salt, iv, ct } */

  S.raw = function () { try { return localStorage.getItem(KEY); } catch (e) { return null; } };
  S.isEncrypted = function () {
    var r = S.raw(); if (!r) return false;
    try { return !!JSON.parse(r).enc; } catch (e) { return false; }
  };
  S.cryptoOk = function () { return !!(root.crypto && root.crypto.subtle && root.isSecureContext !== false); };

  function fromPlain(obj) {
    obj = obj || {};
    S.data = veri(merge(S.defaultSettings(), obj.settings || {}), obj);
    migrate(S.data.settings);
    S.data.cases.forEach(function (c) { S.tamamla(c); });
  }

  /* ---------- Bozuk kayıt koruması ----------
     Depodaki veri okunamazsa uygulama boş açılır; ama eski veri silinmez:
     önce ayrı bir anahtara aynen kopyalanır. Kopyalanamazsa (yer yoksa) kaydetme kapatılır,
     böylece eski verinin üzerine yazılmaz. Kullanıcı uyarılır ve eski veriyi indirebilir. */
  S.bozuk = null;         /* { saklandi: bool, hata: '...' } */
  S.saltOku = false;      /* true iken S.save depoya yazmaz */
  function bozukSakla(r) {
    try {
      var eski = localStorage.getItem(KEY_BOZUK), yeni = JSON.stringify({ tarih: new Date().toISOString(), ham: r });
      if (eski && JSON.parse(eski).ham === r) return true;
      if (eski) localStorage.setItem(KEY_BOZUK + '.' + Date.now(), eski);   /* önceki kopyayı da kaybetme */
      localStorage.setItem(KEY_BOZUK, yeni);
      return true;
    } catch (e) { return false; }
  }
  S.yuklemeHatasi = function (hata) {
    var r = S.raw();
    S.bozuk = { saklandi: r ? bozukSakla(r) : true, hata: String(hata && hata.message || hata || '') };
    if (!S.bozuk.saklandi) S.saltOku = true;
    S.envelope = null;
    S.data = S.bosVeri();
  };
  S.bozukKopya = function () { try { return localStorage.getItem(KEY_BOZUK); } catch (e) { return null; } };
  S.bozukSil = function () { try { Object.keys(localStorage).forEach(function (k) { if (k.indexOf(KEY_BOZUK) === 0) localStorage.removeItem(k); }); } catch (e) { /* yok */ } };

  /* Şifresiz yükleme. Şifreliyse false döner (önce unlock gerekir). */
  S.load = function () {
    var r = S.raw();
    if (!r) { fromPlain(null); return true; }
    var obj; try { obj = JSON.parse(r); } catch (e) { S.yuklemeHatasi('Kayıt dosyası okunamadı (' + e.message + ')'); return true; }
    if (!obj || typeof obj !== 'object' || Array.isArray(obj)) { S.yuklemeHatasi('Kayıt beklenen biçimde değil'); return true; }
    if (obj.enc) { S.envelope = obj; return false; }
    try { fromPlain(obj); } catch (e) { S.yuklemeHatasi(e); }
    return true;
  };

  /* ---------- WebCrypto ---------- */
  var te = new TextEncoder(), td = new TextDecoder();
  function b64(buf) { var s = '', a = new Uint8Array(buf); for (var i = 0; i < a.length; i++) s += String.fromCharCode(a[i]); return btoa(s); }
  function unb64(s) { var b = atob(s), a = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a; }
  function deriveKey(pin, salt) {
    return crypto.subtle.importKey('raw', te.encode(pin), 'PBKDF2', false, ['deriveKey']).then(function (base) {
      return crypto.subtle.deriveKey({ name: 'PBKDF2', salt: salt, iterations: 250000, hash: 'SHA-256' },
        base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
    });
  }
  function encryptWith(key, salt, obj) {
    var iv = crypto.getRandomValues(new Uint8Array(12));
    return crypto.subtle.encrypt({ name: 'AES-GCM', iv: iv }, key, te.encode(JSON.stringify(obj))).then(function (ct) {
      return { enc: 1, alg: 'AES-GCM/PBKDF2-SHA256-250k', salt: b64(salt), iv: b64(iv), ct: b64(ct) };
    });
  }
  S.unlock = function (pin) {
    var env = S.envelope; var salt = unb64(env.salt);
    return deriveKey(pin, salt).then(function (key) {
      return crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(env.iv) }, key, unb64(env.ct)).then(function (pt) {
        fromPlain(JSON.parse(td.decode(pt)));
        S.key = key; S.salt = salt;
        return true;
      });
    });
  };
  S.setPin = function (pin) {
    if (!pin) { S.key = null; S.salt = null; return S.save(); }
    var salt = crypto.getRandomValues(new Uint8Array(16));
    return deriveKey(pin, salt).then(function (key) { S.key = key; S.salt = salt; return S.save(); });
  };

  var saving = Promise.resolve();
  S.save = function () {
    if (S.saltOku) {
      if (root.T.App && T.App.toast) T.App.toast('Kaydedilmedi: okunamayan eski kayıt korunuyor. Önce onu indirin (uyarı penceresi).', 'err');
      return Promise.resolve();
    }
    var snapshot = anlik();
    saving = saving.then(function () {
      if (S.key) {
        return encryptWith(S.key, S.salt, snapshot).then(function (env) {
          localStorage.setItem(KEY, JSON.stringify(env)); S.envelope = env;
        });
      }
      localStorage.setItem(KEY, JSON.stringify(snapshot));
    }).then(function () { S.yerDolu = false; }).catch(function (e) {
      console.error(e);
      var dolu = e && (e.name === 'QuotaExceededError' || e.code === 22 || e.code === 1014 || /quota/i.test(e.message || ''));
      if (dolu) { S.yerDolu = true; if (root.T.App && T.App.yerDoluUyari) { T.App.yerDoluUyari(); return; } }
      if (root.T.App && T.App.toast) T.App.toast(dolu ? 'Kaydedilemedi: bu cihazda uygulamaya ayrılan yer doldu. Hemen yedek alın.' : 'Kaydedilemedi: ' + (e && e.message ? e.message : e), 'err');
    });
    return saving;
  };

  /* Yedek dosyası içeriği (şifre açıksa şifreli zarf olarak) */
  S.exportBackup = function () {
    var snapshot = anlik();
    if (S.key) return encryptWith(S.key, S.salt, snapshot).then(function (env) { env.yedek = 1; return env; });
    var y = { yedek: 1, tarih: U.now() }; Object.keys(snapshot).forEach(function (k) { y[k] = snapshot[k]; });
    return Promise.resolve(y);
  };
  /* Yedek yükleme. Şifreli yedek için pin gerekir. mode: 'replace' | 'merge' */
  S.importBackup = function (obj, pin, mode) {
    var p;
    if (obj.enc) {
      p = deriveKey(pin || '', unb64(obj.salt)).then(function (key) {
        return crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(obj.iv) }, key, unb64(obj.ct));
      }).then(function (pt) { return JSON.parse(td.decode(pt)); });
    } else p = Promise.resolve(obj);
    return p.then(function (data) {
      if (!data || !data.settings || !Array.isArray(data.cases)) throw new Error('Geçerli bir yedek dosyası değil.');
      if (mode === 'merge') {
        var ids = {}; S.data.cases.forEach(function (c) { ids[c.id] = 1; });
        data.cases.forEach(function (c) { if (!ids[c.id]) S.data.cases.push(S.tamamla(c)); });
        KOL.forEach(function (k) {
          var nids = {}; S.data[k].forEach(function (n) { nids[n.id] = 1; });
          (data[k] || []).forEach(function (n) { if (!nids[n.id]) S.data[k].push(n); });
        });
      } else {
        S.data = veri(merge(S.defaultSettings(), data.settings), data);
        migrate(S.data.settings);
        S.data.cases.forEach(function (c) { S.tamamla(c); });
      }
      return S.save();
    });
  };
  S.wipe = function () { localStorage.removeItem(KEY); S.bozukSil(); S.bozuk = null; S.saltOku = false; S.key = null; fromPlain(null); };

  /* Otomatik silme: belirtilen günden eski kayıtları temizler. Silinen sayısını döndürür. */
  S.purgeOld = function () {
    var g = +S.data.settings.guvenlik.otoSilGun;
    if (!g) return 0;
    var limit = Date.now() - g * 86400000, say = function () { return KOL.reduce(function (a, k) { return a + S.data[k].length; }, S.data.cases.length); };
    var before = say();
    var taze = function (c) { var t = U.parse(c.guncelleme || c.olusturma); return !t || t.getTime() >= limit; };
    S.data.cases = S.data.cases.filter(taze);
    KOL.forEach(function (k) { S.data[k] = S.data[k].filter(taze); });
    var n = before - say();
    if (n) S.save();
    return n;
  };

  /* ---------- Kayıt (olay) modeli ---------- */
  S.newCase = function (tur) {
    var st = S.data.settings, v = st.varsayilan;
    var c = {
      id: U.uid(), olusturma: U.now(), guncelleme: U.now(),
      tur: tur || 'taahhut',
      /* Yakalama nedeni: 'emir' aranan şahıs (yakalama emri), 'sucustu' olay yerinde suçüstü (CMK 90/1) */
      neden: 'emir',
      kisi: { tc: '', ad: '', baba: '', anne: '', dogumYeri: '', dogumTarihi: '', nufus: '', adres: '', telefon: '' },
      emir: { mahkeme: '', dosya: '', suc: '', ifade: true },
      olay: { yakalama: '', yer: '', ilceDahil: '', faaliyet: v.faaliyet || 'devriye', sekil: 'Mukavemetsiz', ozet: null, anlatim: '', olayZamani: '' },
      /* Suçüstünde mağdur/müşteki: adli muayene istem yazısı ve ifadedeki kimlik için */
      magdur: S.bosMagdur(),
      /* Suçüstünde olay yeri tespitleri ve el konulan eşya */
      elkoyma: { tespit: '', esya: '', zaman: '', hazirAd: '', hazirSifat: '' },
      savci: { ad: '', yer: v.savcilikYeri || st.birim.ilce || '', gorusme: '', talimat: null },
      pers: S.timPers(),
      taahhut: { gun: v.taahhutGun, gunTuru: v.gunTuru, yer: '', serbest: '', takip: 'bekliyor', not: '' },
      gozalti: { giris: '', cikis: '', sekil: 'B', yok: false, sekilDiger: '', yakinAd: '', yakinlik: '', yakinTel: '', haber: '', esya: '', rapor: '', raporNo: '', doktor: ['6', '10'], doktorDiger: '' },
      ust: { muhatap: null, alt: '', konu: null, metin: null, tarih: '', ekler: v.ekler || '' },
      belgeler: null, nusha: {}
    };
    /* Son 18 saat içindeki son kayıttan savcıyı (aynı nöbet) devral; tim kayıtlı değilse personeli de */
    var last = S.data.cases.slice().sort(function (a, b) { return (b.olusturma || '').localeCompare(a.olusturma || ''); })[0];
    if (last && U.diffHours(last.olusturma, U.now()) < 18) {
      if (!S.timVar()) c.pers = U.clone(last.pers);
      c.savci.ad = last.savci.ad; c.savci.yer = last.savci.yer;
    }
    return c;
  };
  S.bosMagdur = function () {
    return { ad: '', tc: '', baba: '', anne: '', telefon: '', dogumYeri: '', dogumTarihi: '', nufus: '', adres: '', doktor: ['1', '2', '4d'], doktorDiger: '' };
  };
  /* Eski kayıtlarda olmayan alanları tamamlar (suçüstü eklenmeden önceki kayıtlar) */
  S.tamamla = function (c) {
    if (!c) return c;
    if (!c.neden) c.neden = 'emir';
    if (c.olay && c.olay.anlatim == null) c.olay.anlatim = '';
    if (c.olay && c.olay.olayZamani == null) c.olay.olayZamani = '';
    if (!c.elkoyma) c.elkoyma = { tespit: '', esya: '', zaman: '', hazirAd: '', hazirSifat: '' };
    var bm = S.bosMagdur();
    if (!c.magdur) c.magdur = bm;
    else Object.keys(bm).forEach(function (k) { if (c.magdur[k] == null) c.magdur[k] = bm[k]; });
    if (c.gozalti && c.gozalti.yok == null) c.gozalti.yok = false;
    return c;
  };
  S.getCase = function (id) { return S.tamamla(S.data.cases.filter(function (c) { return c.id === id; })[0]); };
  S.upsertCase = function (c) {
    c.guncelleme = U.now();
    var i = S.data.cases.findIndex(function (x) { return x.id === c.id; });
    if (i < 0) S.data.cases.push(c); else S.data.cases[i] = c;
    return S.save();
  };
  S.deleteCase = function (id) {
    S.data.cases = S.data.cases.filter(function (c) { return c.id !== id; });
    return S.save();
  };
  /* Tahkikat dosyası: bir olay, birden fazla kişi (şüpheli, mağdur, müşteki, tanık), savcının talimatları */
  S.newDosya = function () {
    var st = S.data.settings, v = st.varsayilan;
    var d = {
      id: U.uid(), olusturma: U.now(), guncelleme: U.now(),
      olay: { zaman: '', yer: '', faaliyet: 'ihbar', suc: '', sorusturma: '', anlatim: '' },
      savci: { ad: '', yer: v.savcilikYeri || st.birim.ilce || '', gorusme: '' },
      kisiler: [],
      olayIs: { gorgu: false, kamera: false, arastirma: false, kroki: false, zarar: false, elkoyma: false, tespit: '', esya: '', zararTespit: '', krokiAciklama: '', zaman: '', hazirAd: '', hazirSifat: '', yapildi: {} },
      talimat: null, talimatlar: [], yapildi: {},
      pers: S.timPers(),
      ekler: v.ekler ? String(v.ekler).split(/\r?\n/).filter(function (l) { return !/^\s*uyap/i.test(l); }).join('\n') : ''
    };
    var last = S.data.cases.concat(S.data.dosyalar || []).sort(function (a, b) { return (b.olusturma || '').localeCompare(a.olusturma || ''); })[0];
    if (last && U.diffHours(last.olusturma, U.now()) < 18) { if (!S.timVar()) d.pers = U.clone(last.pers); if (last.savci) { d.savci.ad = last.savci.ad; d.savci.yer = last.savci.yer || d.savci.yer; } }
    return d;
  };
  S.yeniKisi = function (rol) {
    var k = { id: U.uid(), rol: rol, ad: '', tc: '', baba: '', anne: '', dogumYeri: '', dogumTarihi: '', nufus: '', adres: '', telefon: '', cins: '',
      ifade: true, av: false, deliller: '', doktor: false, raporNo: '' };
    if (rol === 'supheli') {
      k.haklar = true; k.sevk = true; k.yakalama = false; k.yakZaman = ''; k.mukavemet = false;
      k.gozalti = false; k.gz = { giris: '', cikis: '', sekil: 'B', sekilDiger: '', yakinAd: '', yakinlik: '', yakinTel: '', haber: '', esya: '', rapor: '', raporNo: '', doktor: ['6', '10'], doktorDiger: '', cikisDoktor: ['7', '10'], uzatma: 0 };
    }
    if (rol === 'magdur' || rol === 'musteki') { k.doktorMadde = ['1', '2', '4d']; }
    return k;
  };

  /* Olay bilgi notları */
  S.newNot = function () {
    return { id: U.uid(), olusturma: U.now(), guncelleme: U.now(), konu: '', tarih: '', yer: '', metin: '', kalip: S.data.settings.varsayilan.bnKalip || 'kisa', cevap: null, uretilen: null };
  };
  S.getNot = function (id) { return S.data.notlar.filter(function (n) { return n.id === id; })[0]; };
  S.upsertNot = function (n) {
    n.guncelleme = U.now();
    var i = S.data.notlar.findIndex(function (x) { return x.id === n.id; });
    if (i < 0) S.data.notlar.push(n); else S.data.notlar[i] = n;
    return S.save();
  };
  S.deleteNot = function (id) {
    S.data.notlar = S.data.notlar.filter(function (n) { return n.id !== id; });
    return S.save();
  };
  /* Genel liste işlemleri (ifadeler, kontroller) */
  S.al = function (k, id) { return S.data[k].filter(function (n) { return n.id === id; })[0]; };
  S.yaz = function (k, o) {
    o.guncelleme = U.now();
    var i = S.data[k].findIndex(function (x) { return x.id === o.id; });
    if (i < 0) S.data[k].push(o); else S.data[k][i] = o;
    return S.save();
  };
  S.sil = function (k, id) { S.data[k] = S.data[k].filter(function (n) { return n.id !== id; }); return S.save(); };
  /* Sabit tim: listede olmayan (silinmiş) personel boş sayılır */
  S.timPers = function () {
    var st = S.data.settings, t = st.tim || {}, var_ = function (id) { return id && S.person(id) ? id : ''; };
    return { p1: var_(t.p1) || var_(st.varsayilan.duzenleyen), p2: var_(t.p2), p3: var_(t.p3) };
  };
  S.timVar = function () { var t = S.timPers(); return !!(t.p1 || t.p2); };
  /* Yalnız ayarları (sabit bilgiler dahil) değiştirir; kayıtlara dokunmaz */
  S.ayarYukle = function (settings) {
    if (!settings || typeof settings !== 'object' || !settings.birim) return Promise.reject(new Error('Bu dosyada ayar yok.'));
    S.data.settings = merge(S.defaultSettings(), settings);
    migrate(S.data.settings);
    return S.save();
  };
  S.person = function (id) {
    return S.data.settings.personel.filter(function (p) { return p.id === id; })[0] || null;
  };
})(window);
