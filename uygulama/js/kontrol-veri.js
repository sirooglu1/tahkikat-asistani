/* Suç tiplerine göre kontrol listesi.
   Kaynak: kullanıcının "Suç tiplerine göre kontrol listesi" dokümanı (Adli Tahkikat Rehberi, 5. bölüm,
   s. 259–266; TCK 106, 125, 130, 131). Kitabın diğer sayfaları geldikçe yeni suç tipleri buraya eklenir. */
(function (root) {
  'use strict';
  var T = root.T = root.T || {};
  var K = T.Kontrol = {};

  K.GENEL = 'Her ifade 5N1K’ye göre alınır: ne oldu, nerede, ne zaman, nasıl, neden, kim yaptı. Her ifadenin sonunda tutanak birlikte imza altına alınır.';

  /* Sorular sıfata göre: musteki (müşteki/mağdur), bilgi (bilgi sahibi/tanık), supheli */
  K.SUCLAR = [
    {
      id: 'hakaret', ad: 'Hakaret', kanun: 'TCK 125, 130', anahtar: ['hakaret', 'sövme'],
      ozet: 'Kamu görevlisine görevinden dolayı edilen hakaret resen soruşturulur. Diğer hakaretlerde şikâyet yoksa adli evrak düzenlenmez.',
      bilgiler: [
        ['Suç', 'Onur, şeref ve saygınlığı zedeleyecek somut bir fiil ya da olgu isnadı (örneğin hırsızlık yaptı demek) veya sövme. Söz, yazı ya da davranışla işlenir. Ceza 3 ay–2 yıl hapis veya adli para cezası.'],
        ['Mağdur yokken', 'Suç olması için şüpheli ve mağdur dışında en az 3 kişinin duymuş olması gerekir.'],
        ['İletiyle hakaret (125/2)', 'Mağduru muhatap alan sesli, yazılı veya görüntülü iletiyle işlenirse aynı ceza uygulanır.'],
        ['Nitelikli haller (alt sınır 1 yıl)', 'Kamu görevlisine görevinden dolayı; dini, siyasi, sosyal, felsefi inanç ve düşüncesi ya da dinin emirlerine uyması yüzünden; kişinin kutsal saydığı değerlerden bahisle.'],
        ['Aleniyet', 'Herkese açık yerde işlenirse ceza altıda bir artar.'],
        ['Kurul hâlinde çalışan kamu görevlileri', 'Suç kurulun her üyesine karşı işlenmiş sayılır, zincirleme suç hükümleri uygulanır.'],
        ['Ölmüş kişinin hatırasına hakaret (130)', 'En az 3 kişiyle ihtilat gerekir. Ceset veya kemiklere tahkir de bu maddededir.'],
        ['Şikâyet hakkı', 'Mağdurda. Mağdur şikâyetten önce ölmüşse ya da suç ölünün hatırasına işlenmişse, ikinci dereceye kadar üstsoy ve altsoy, eş veya kardeşler şikâyet eder.'],
        ['Şikâyet süresi', 'Fiili ve faili öğrenmeden itibaren 6 ay. 14.11.2024 sonrasında işlenen hakarette, fiilden itibaren 2 yılı da geçemez (TCK 73/2, 7531 s.K.; kitapta yok).'],
        ['Karşılıklı hakaret', 'Tarafların sıfatını, şikâyetçi olup olmamalarına göre “müşteki-şüpheli” ya da “mağdur-şüpheli” olarak yaz.'],
        ['ABD kaynaklı platformlar', '(Facebook, X, Instagram, Skype, Telegram): ABD bu fiilleri suç saymadığı için IP vermiyor, istinabe talebi geri çevriliyor. Kimlik ve adresi açık kaynak araştırması ve müştekinin sunduğu bilgilerle tespit et.']
      ],
      islemler: [
        'Müştekinin beyanını al, şikâyetçi olup olmadığını sor.',
        'Bilgi sahibi ve tanık beyanlarını al, kamera görüntülerini incele.',
        'Hakaret içerikli yazışma varsa ekran görüntülerini dosyaya ekle.',
        'Müştekinin rızasıyla telefonunu ya da bilgisayarını incele, yazışmaları tutanağa bağla.',
        'Müşteki ses veya video kaydı verdiyse incele, tutanağa bağla.',
        'Olay yerinin herkese açık olup olmadığını ifadelerde ve tutanaklarda açıkça yaz.',
        'İnternette işlendiyse yer sağlayıcıya ve BTK’ya müzekkere yaz.',
        '6284 sayılı Kanun kapsamındaysa koruyucu ve önleyici tedbirleri uygula.',
        'Şüphelinin ifadesini al, evrakı (genellikle) ikmalen gönder.',
        'Tutanakları dosyaya ekle; savcının talimatına göre diğer işlem ve yazışmaları yap.'
      ],
      sorular: {
        musteki: ['Hakaret içerikli sözler, sansürlenmeden, tam olarak neler?', 'Delilleri neler, olayın tanıkları kimler?', 'Suç telefonla işlendiyse iletişimin tespitine rıza gösteriyor mu?', 'Olay sırasında kendisinin ve şüphelinin kullandığı telefon numaraları neler?', 'Şikâyetçi mi?'],
        bilgi: ['Olayla ilgili ne biliyor, ne gördü?', 'Olay nerede, ne zaman, kim tarafından yapıldı, nasıl başladı? Tarafları tanıyor mu? Olay yerinde başka kimler vardı?', 'Suça konu sözler tam olarak neler?'],
        supheli: ['Hakkındaki iddia ve delillere karşı ne diyor?', 'Müştekiye hakaret etti mi, ettiyse neden?', 'Delilleri neler, olayın tanıkları kimler?']
      },
      internet: true,
      talimatlar: [['msbeyan', 1], ['sbeyan', 1], ['tbeyan', 0], ['kamera', 1], ['ekran', 1], ['telinc', 0], ['seskayit', 0], ['aleniyet', 1], ['muzekkere', 0], ['tedbir', 0], ['ikmalen', 1]]
    },
    {
      id: 'tehdit', ad: 'Tehdit', kanun: 'TCK 106', anahtar: ['tehdit'],
      ozet: 'Tehdit kural olarak resen soruşturulur. Yalnız malvarlığına büyük zarar ya da “sair bir kötülük” tehdidi şikâyete bağlıdır.',
      bilgiler: [
        ['Suç', 'Kişiyi, kendisine ya da yakınına kötülük yapılacağını söyleyerek korkutmak. Hedef hayat (“seni öldürürüm”), vücut (“kemiklerini kırarım”), cinsel dokunulmazlık, malvarlığı (“arabanı yakarım”) ya da başka bir kötülük (“göreceksin”) olabilir. Söz, yazı veya hareketle işlenir; hürriyete karşı suçtur.'],
        ['Ceza (106/1)', 'Hayat, vücut veya cinsel dokunulmazlığa yönelik tehdit 6 ay–2 yıl hapis. Kadına karşı işlenirse alt sınır 9 ay (7406 s.K., 2022; kitaptaki madde metninde yok).'],
        ['Şikâyete bağlı hal', 'Malvarlığına büyük zarar ya da sair kötülük tehdidi. Şikâyet süresi fiil ve faili öğrenmeden itibaren 6 ay.'],
        ['Nitelikli haller (106/2)', '4.6.2025’ten beri 2–7 yıl hapis (7550 s.K.; kitapta 2–5 yıl yazıyor). Silahla (örneğin tartışmada beldeki tabancayı göstermek); kendini tanınmaz hale koyarak, imzasız mektupla ya da özel işaretlerle (örneğin maskeyle); birden fazla kişinin birlikte işleme iradesiyle; var olan ya da var sayılan bir suç örgütünün korkutucu gücüne dayanarak.'],
        ['Arama ve elkoyma', 'Nitelikli hallerde delil için arama ve elkoyma gerekiyorsa savcıdan karar talep et.'],
        ['Birlikte işlenen suçlar', 'Tehdit amacıyla kasten öldürme, yaralama ya da mala zarar verme işlenirse şüpheli ayrıca bu suçlardan da cezalandırılır.'],
        ['Karşılıklı tehdit', 'Tarafların sıfatını, şikâyetçi olup olmamalarına göre “müşteki-şüpheli” ya da “mağdur-şüpheli” olarak yaz.'],
        ['ABD kaynaklı platformlar', 'Hakarette olduğu gibi IP alınamaz; kimlik ve adresi açık kaynak araştırmasıyla tespit et.']
      ],
      islemler: [
        'Müştekinin beyanını al, şikâyetini sor.',
        'Bilgi sahibi ve tanık beyanlarını al, kamera görüntülerini incele.',
        'Tehdit içerikli yazışmaların ekran görüntülerini dosyaya ekle.',
        'Müştekinin rızasıyla telefonunu ya da bilgisayarını incele, suça konu yazışmaları tutanağa bağla.',
        'Müşteki ses veya video kaydı verdiyse incele, tutanağa bağla.',
        'Suç delillerinin tespiti için arama ve elkoyma talep et; bulunursa suç unsurlarına elkoy.',
        'Ateşli silah kullanıldıysa olay yerinde sistematik inceleme yap. Şüphelinin el-yüz svaplarını, teslim alınan silahı ve delilleri kriminale gönder.',
        'İnternette işlendiyse yer sağlayıcıya ve BTK’ya müzekkere yaz.'
      ],
      eksikNot: 'Yapılacak işlemler listesinin devamı kitabın 267. sayfasında; sayfa gelince eklenecek.',
      sorular: {
        musteki: ['Tehdit içerikli sözler tam olarak neler?', 'Delilleri neler, olayın tanıkları kimler?', 'Suç telefonla işlendiyse iletişimin tespitine rıza gösteriyor mu? Olayda kendisinin ve şüphelinin kullandığı numaralar neler?', 'Olay nedeniyle şikâyetçi mi?'],
        bilgi: ['Olayla ilgili ne gördü, ne duydu?', 'Olay nerede, ne zaman, kimler tarafından yapıldı, nasıl başladı? Tarafları tanıyor mu? Olay yerinde başka kimler vardı?', 'Suça konu sözler tam olarak neler?', 'Olayda bir alet ya da silah kullanıldı mı?'],
        supheli: ['Hakkındaki iddia ve delillere karşı ne diyor?', 'Müştekiyi tehdit etti mi, ettiyse neden?', 'Delilleri neler, olayın tanıkları kimler?']
      },
      internet: true,
      talimatlar: [['msbeyan', 1], ['sbeyan', 1], ['tbeyan', 0], ['kamera', 1], ['ekran', 1], ['telinc', 0], ['seskayit', 0], ['aramael', 0], ['kriminal', 0], ['muzekkere', 0], ['tedbir', 0], ['ikmalen', 1]]
    }
  ];

  /* İnternetten işlenen hakaret ve tehdit: müzekkereler */
  K.INTERNET = {
    aciklama: 'Faili bulmak iki adımlı: önce yer sağlayıcıdan IP, sonra BTK’dan o IP’nin sahibi. Bu yol yalnız yurt içinde faaliyet gösteren ya da yurt içinde temsilciliği olan sitelerde işler (Ekşi Sözlük, yerel haber siteleri ve bloglar, Microsoft/Outlook, Mynet gibi). ABD kaynaklı platformlarda açık kaynak araştırmasına geç.',
    adimlar: [
      ['Yer sağlayıcıya müzekkere', 'Kullanıcının üyelik bilgileri, üyelik ve paylaşım anındaki IP, port ve tam zaman bilgisi istenir.'],
      ['BTK’ya ya da erişim sağlayıcıya müzekkere', 'Cevapta IP geldiyse, o IP’yi kullanan kişinin açık kimlik ve adres bilgisi istenir.']
    ],
    ornekler: [
      ['Yer sağlayıcıya', '[ŞİRKETİN UNVANI]NA\n\nEkteki tahkikat evrakı kapsamında [suç] suçundan yürütülen soruşturmada kullanılmak üzere; [tarih] tarihinde “[rumuz]” rumuzlu kullanıcının yaptığı paylaşıma ilişkin olarak bu kullanıcının:\n- üye olurken verdiği kimlik ve iletişim bilgileri ile üyelik anına ait IP, port ve zaman bilgisi,\n- suça konu paylaşımı yaptığı ana ait IP, port ve zaman bilgisi\nivedilikle gönderilmesi rica olunur. [tarih]\n\nEk: Araştırma tutanağı'],
      ['BTK’ya', 'BİLGİ TEKNOLOJİLERİ VE İLETİŞİM KURUMUNA\n\n[suç] suçundan yürütülen soruşturmada kullanılmak üzere; ekteki belgede zaman aralığı ve ayrıntıları belirtilen IP adresinin tahsis edildiği kişinin açık kimlik ve adres bilgilerinin ivedilikle gönderilmesi rica olunur. [tarih]\n\nEk: Yer sağlayıcının cevap yazısı (1 adet)']
    ]
  };

  K.bul = function (id) { return K.SUCLAR.filter(function (s) { return s.id === id; })[0] || null; };
  /* Suç adından (ör. kayıttaki "Tehdit", "Silahla Tehdit") kontrol listesini bulur */
  K.esle = function (suc) {
    var s = T.U.low(suc || '');
    return K.SUCLAR.filter(function (x) { return x.anahtar.some(function (a) { return s.indexOf(a) >= 0; }); })[0] || null;
  };
  /* İfade türüne göre hangi soru grupları gösterilir */
  K.soruGruplari = function (tur) {
    return { supheli: ['supheli'], musteki: ['musteki'], magdur: ['musteki'], supmus: ['supheli', 'musteki'], mussup: ['musteki', 'supheli'], bilgi: ['bilgi'] }[tur] || [];
  };
  K.GRUP_AD = { musteki: 'Müştekiye / mağdura', bilgi: 'Bilgi sahibine', supheli: 'Şüpheliye' };
})(window);
