# Tahkikat Asistanı – Geliştirme Planı

Bu dosya geliştirmenin yol haritası ve oturumlar arası devam notudur. Her oturum önce bu dosyayı okur, **Kaldığımız yer** bölümünden devam eder.

**Temel ilke:** Bilgi bir kez girilir, ilgili bütün evraka gider. Nöbette iş yükünü azaltır, unutulan işi hatırlatır.

**Kesin kurallar**
- Çalışan özellikler, mevcut kayıtlar, evrak ve Word biçimleri, çevrimdışı çalışma korunur.
- Veri cihazdan çıkmaz: CSP `connect-src 'none'` kalır; harici yapay zekâ veya ses tanıma servisine gerçek veri gönderilmez.
- Kanun maddesi ve hukuki içerik uydurulmaz. Doğrulanmamış süre hesabı yapılmaz; kaynağı ve hesap yöntemi yazılır.
- Yapılmamış işlem yapılmış gibi gösterilmez. Evrak taslağının oluşması işin bittiği anlamına gelmez.
- Veri kaybı riski olan işlemler ve yayına alma (GitHub Pages) öncesinde kullanıcıdan onay alınır.
- Depoya gerçek olay verisi, yedek veya kişisel bilgi konmaz. Testler yalnız uydurma verilerle yapılır.

**Her aşamanın sonunda:** `testler` çalıştırılır (bkz. aşağıda), tarayıcıda telefon (375 px) ve geniş ekranda denenir, bulunan hata düzeltilmeden sonraki aşamaya geçilmez, `sw.js` önbellek sürümü artırılır.

**Testleri çalıştırmak:** `testler/testler.html` dosyasını tarayıcıda açın; ya da komut satırından:
```
powershell -ExecutionPolicy Bypass -File testler\calistir.ps1
```

---

## Mevcut durum analizi (18.12.2026)

Uygulama tek sayfalık, kütüphanesiz, çevrimdışı bir web uygulaması (`uygulama/`). Veri: tarayıcı deposu (`localStorage`, anahtar `tahkikat.v1`), isteğe bağlı PIN ile AES-GCM şifreleme.

### Mevcut olan (yeniden geliştirilmeyecek)
- [x] Suçüstü yakalama, taahhütle serbest (CMK 94/3), mevcutlu sevk evrak setleri; yazdırma ve Word (.docx)
- [x] UYAP/KPS metninden kimlik doldurma
- [x] Tahkikat dosyası: olay, kişiler (şüpheli/mağdur/müşteki/tanık), savcı talimatları, kişi bazında evrak
- [x] Tahkikat akışı: Savcı ile görüştün mü? → suç tasnifi → talimat seçimi → dosya
- [x] Talimat sayfası: sırasıyla yapılacaklar, eksikler, matbu tutanak ve önizleme
- [x] Suç Tasnifleri ve Talimatlar yönetim sayfası (ekle/düzenle/sil, cihazda kalıcı; dosyaya kopyalanan metin şablondan bağımsız)
- [x] İfade tutanakları (6 tür, avukatlı/avukatsız, suç tipine göre sorular, önizleme, Word), açılır bölümler
- [x] Bilgi notu sihirbazı (5N1K, kısa/detaylı kalıp)
- [x] Gözaltı süre takibi (takvim hatırlatması), taahhüt takibi (iş günü hesabı, resmî tatiller)
- [x] Sabit Bilgiler (birim, komutan, tim, ifade varsayılanları), Evrak Ayarları
- [x] Yedek alma/geri yükleme, yedek hatırlatması, PIN kilidi, otomatik kilit, eski kayıtların silinmesi
- [x] Telefon uyumlu arayüz, ana ekrana eklenebilir (PWA), internetsiz açılma (service worker)

### Tespit edilen eksikler
- Otomatik test yok; her değişiklik elle deneniyor.
- Uygulama açılınca “bugün ne bekliyor” sorusuna tek bakışta cevap veren bir ana sayfa yok (Asistan’da kısmen var).
- Talimatlar görev gibi takip edilemiyor: personele atama, son tarih/hatırlatma, “cevap bekleniyor”, “iptal” yok; dosyalar arası toplu görev listesi yok.
- Olay, savcıyla görüşmeden önce taslak olarak açılamıyor; savcıya arz edilecek bilgiler için taslak metin yok.
- Nöbet devir teslim özeti yok.
- Bir dosyada tek suç tasnifi seçilebiliyor; kişiye birden fazla sıfat verilemiyor.
- İfade soru havuzu, bilgi notu türleri (ilk/ek/sonuç/makama arz), değişkenli evrak şablon editörü, toplu dosya hazırlama sıralaması, zaman çizelgesi, çöp kutusu, eğitim modu, koyu tema yok.

---

## Aşama 0 – Test altyapısı
- [x] `testler/testler.html`: uygulama modüllerini yükleyip saf işlevleri doğrulayan, kütüphanesiz test sayfası
- [x] `testler/calistir.ps1`: Chrome/Edge ile başsız çalıştırıp sonucu yazan betik
- [x] Kapsam: T.C. doğrulama, iş günü hesabı, ad biçimleme, KPS ayrıştırma, talimat metni kopyalama ve şablon bağımsızlığı, ifade eksik kontrolü, suç şablonu tohumlama
- [x] Testler geçti

## Aşama 1 – Ana sayfa ve iş takip paneli
- [x] Yeni “Ana Sayfa” ekranı; kurulum bittikten sonra varsayılan açılış
- [x] Büyük “+ Yeni Olay Başlat” düğmesi ve hızlı işlemler (Tahkikat, İfade Al, Bilgi Notu, Görevler, Gözaltı, Devir Teslim, Suç Tasnifleri)
- [x] Sayaç kartları: Acil (süresi geçmiş/yaklaşan), Bekleyen görevler, Cevap beklenenler, Eksik ifadeler; tıklayınca ilgili liste filtreli açılır
- [x] Son çalışılan tahkikat dosyaları, tamamlanma yüzdesiyle
- [x] Son yedek tarihi ve yedek uyarısı
- [x] Testler (19/19) + telefon/geniş ekran kontrolü

## Aşama 2 – Talimattan görev, personel ataması, Görevler sayfası
- [x] Talimat durumu dosya dışından da hesaplanabilsin (`DS.talimatDurum`)
- [x] Her talimata: görevli personel (Timim’den), hatırlatma tarihi/saati, “cevap bekleniyor”, “iptal edildi”, sonuç notu
- [x] Talimat sayfasında görev kutusu
- [x] Görevler sayfası: bütün dosyalardaki açık görevler; Süresi geçmiş / Bugün / Cevap bekleniyor / Diğer grupları; personel filtresi; tıklayınca ilgili talimat sayfası açılır
- [x] Tamamlanma kullanıcı doğrulamasına dayanır (mevcut “Yapıldı” mantığı korunur)
- [x] Testler

## Aşama 3 – Yeni olay ve savcıya arz metni
- [x] “+ Yeni Olay”: savcıdan önce taslak dosya; olay türü, ihbar zamanı, intikal saati, olay yeri, kısa özet, şahıslar, görevli personel
- [x] Savcıya arz metni: girilen bilgilerden otomatik taslak (bilinmeyen bilgi uydurulmaz, “netleşmeyen hususlar” ayrıca listelenir), kopyalanabilir
- [x] Taslak olaydan savcı görüşmesine geçiş: suç tasnifi ve talimatlar aynı dosyaya eklenir, girilen şahıslar talimatlarla eşleşir
- [x] Sık verilen talimatlar üstte ve “sık” etiketli gelir, kendiliğinden işaretli gelmez (gerçekten alınanı kullanıcı işaretler)
- [x] Testler

## Aşama 4 – Nöbet devir teslim
- [x] Devir Teslim sayfası: başlangıç–bitiş zamanı seçimi (varsayılan son 24 saat)
- [x] Otomatik başlıklar: nöbette açılan olaylar/yakalamalar, devam eden tahkikatlar, tamamlanmayan görevler, cevap beklenenler, takip edilecek süreler (gözaltı, taahhüt, hatırlatmalar), devralana notlar, devreden/devralan
- [x] Kopyala ve yazdır
- [x] Testler

## Sonraki aşamalar (henüz başlanmadı)
### Aşama 5 – Dosya kontrolü ve toplu hazırlama
- [ ] “Dosyayı Kontrol Et”: hatalar / uyarılar / tamamlananlar ayrı; tıklayınca ilgili alana gider (mevcut `DS.uyarilar` genişletilir)
- [ ] Tarih-saat tutarlılığı (ihbar ≤ intikal ≤ yakalama ≤ gözaltı ≤ sevk), mükerrer kişi, doldurulmamış alan kontrolü
- [ ] Evrak sırasını değiştirme, ek listesi ve evrak sayısı kontrolü, toplu Word (mevcut) ve toplu yazdırma (mevcut) tek ekranda
### Aşama 6 – Şahıs kartları ve çoklu tasnif
- [ ] Kişiye birden fazla sıfat (müşteki-şüpheli vb.); mevcut `rol` alanından kayıpsız geçiş
- [ ] Şahıs kartında şikâyet durumu, ifade, rapor, evrak sayısı; listelerde T.C. maskeli
- [ ] Bir dosyada birden fazla suç tasnifi; ortak talimatlar birleşir, mükerrer engellenir
- [ ] Aynı dosyada birden fazla savcı görüşmesi / ek talimat kaydı
### Aşama 7 – İfade soru havuzu ve bilgi notu türleri
- [ ] Suç tasnifi + sıfata göre düzenlenebilir soru havuzu (Suç Tasnifleri sayfasından)
- [ ] Bilgi notu: ilk / ek / sonuç / makama arz metni; önceki notu koruyarak ek not
### Aşama 8 – Evrak şablon merkezi
- [ ] Kod yazmadan tutanak şablonu; `{{OLAY_TARIHI}}` gibi değişkenler, düğmeyle ekleme, canlı önizleme
- [ ] Başlangıç şablonları: olay, araştırma, kamera, tanık araştırma, görgü-tespit, teslim tesellüm, muhafaza, imzadan imtina, telefon görüşme, adres araştırma, genel
- [ ] Şablonları kişisel veri olmadan dışa/içe aktarma
### Aşama 9 – Zaman çizelgesi, güvenlik, arayüz
- [ ] Olay işlem geçmişi (gerçek işlem zamanı ve kayıt zamanı ayrı), kronolojik özet
- [ ] Silinen kayıtlar için çöp kutusu (30 gün)
- [ ] Uydurma verilerle eğitim modu
- [ ] Menünün kategorilere ayrılması, koyu tema, genel arama
### Teknik sınırlamalar (kayıt)
- **Sesli not:** Tarayıcıların konuşma tanıma özelliği (Web Speech API) Chrome/Edge’de sesi Google/Microsoft sunucularına gönderir; veri gizliliği kuralı nedeniyle kullanılmayacak. Telefon klavyesinin kendi dikte özelliği (cihaz içi çalışabiliyorsa) metin alanlarında zaten kullanılabiliyor.
- **ZIP/PDF:** PDF için tarayıcının “PDF olarak kaydet” yazdırma seçeneği kullanılır; ZIP kütüphanesiz eklenebilir (ifade.js’teki zip yazıcı yeniden kullanılabilir).

---

## Kaldığımız yer
- Aşama 0–4 tamamlandı ve test edildi (otomatik testler 25/25; tarayıcıda telefon ve geniş ekran; bütün menü ekranları hatasız açılıyor; taahhüt evrakı ve Word çıktısı üretiliyor).
- Değişiklikler yalnız yerel klasörde; GitHub'a ve canlı siteye **yüklenmedi** (yayından önce kullanıcı onayı gerekir). Önbellek sürümü `tahkikat-v16`.
- Sıradaki iş: Aşama 5 (Dosyayı Kontrol Et ve toplu hazırlama).

### Bu oturumda değişen dosyalar
- Yeni: `uygulama/js/ana.js` (Ana Sayfa, Görevler, Devir Teslim), `uygulama/js/olay.js` (Yeni Olay, arz metni), `testler/` (testler.html, testler.js, testler-asamalar.js, calistir.ps1)
- Değişen: `dosya.js` (DS.talimatDurum, DS.gorevDurum, DS.ilerleme, DS.gorevler; görev takibi kartı; taslak dosya bandı), `uygulama.js` (yeni ekranlar, Yeni Olay → savcı akışı, kılavuz), `store.js` (açılış ekranı varsayılanı `ana` ve geçiş), `asistan.js`, `suclar.js` (metin), `index.html` (menü), `sw.js`, `uygulama.css`, `README.md`

### Veri modeline eklenen alanlar (hepsi isteğe bağlı, eski kayıtlar olduğu gibi çalışır)
- Talimat (`dosya.talimatlar[]`): `gorevli`, `hatirlat`, `cevap`, `iptal`, `sonuc`
- Dosya: `taslak` (savcıya arz edilmemiş olay), `arz` {yarali, sikayet, yakalandi, delil, kamera, belirsiz}, `olay.ihbar`, `olay.ihbarSekli`, `olay.intikal`, `olay.sucId`
- Ayarlar: `varsayilan.acilis` artık `ana` olabilir; `anaSayfa` geçiş işareti

### Davranış değişikliği
- Suç tasnifinden sonra talimatlar artık **kendiliğinden işaretli gelmez**; sık verilenler üstte ve “sık” etiketli gelir (kullanıcının kapsamlı geliştirme isteği gereği).

## Değişiklik günlüğü
- 18.12.2026: Plan oluşturuldu. Aşama 0 (testler), 1 (Ana Sayfa), 2 (görevler), 3 (Yeni Olay ve arz metni), 4 (devir teslim) tamamlandı.
