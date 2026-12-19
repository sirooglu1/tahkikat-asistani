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

## Aşama T – Tahkikat modülünün yeniden tasarımı (kullanıcı isteği, 18.12.2026)
Analiz: Dosya ekranı tek uzun sayfa (talimatlar, olay, savcı, kişiler, işler, personel, çıktı alt alta). Talimat sayfası, kişi kartı, KPS, ifade bağlantısı, matbu tutanaklar ve evrak üretimi (`DS.evrak`) sağlam; bunlar yeniden kullanılır, evrak biçimleri değişmez. Müşteki-şüpheli gibi çift sıfat mevcut `ifadeTur` (supmus/mussup) ile zaten karşılanıyor.
- [x] T1 Tahkikatlarım ekranı: Yeni Tahkikat Başlat, arama (dosya no, şahıs, suç, yer, tarih, savcı), Devam eden / Savcıya arz bekleyen / Tamamlanan sayaçları, kart ve liste görünümü, favori, son çalışılan dosyaya devam
- [x] T2 Yeni tahkikat sihirbazı: ① Olay ② Şahıslar ③ Savcı görüşmesi ④ Talimatlar; her adımda otomatik kayıt, istenen adımda çıkıp devam; eksik bilgi taslağı engellemez
- [x] T3 Olay adımı: tahkikat no, olay/ihbar zamanı, yer, birden fazla suç tasnifi (aramalı, ekrandan çıkmadan yeni suç ekleme), özet, personel, özel notlar
- [x] T4 Şahıs adımı: 6 sıfat düğmesi (Şüpheli, Müşteki, Mağdur, Tanık, Bilgi sahibi, Diğer), yalnız ad ile ekleme, adı bilinmeyen geçici kayıt, müşteki-şüpheli çift sıfat
- [x] T5 Savcı adımı: “Henüz görüşmedim” (taslak + arz metni) / “Görüştüm” (Sabit Bilgiler’den savcı seçimi veya yeni savcı, tarih-saat, görüşen personel, notlar)
- [x] T6 Akıllı talimat seçimi: seçili suçların talimatları birleşik ve mükerrersiz, kategoriler (sık, şahıs, araştırma, evrak, diğer), arama, işaretsiz başlangıç, şahsa bağlı talimatta şahıs alt seçimi (her şahıs ayrı görev), dosyaya özel metin, manuel ve havuzdan ekleme, sabit alt çubuk (N talimat · M görev, Ön izle, Dosyayı oluştur)
- [x] T7 Dosya çalışma ekranı: başlık + ilerleme, sekmeler (Genel, Şahıslar, Talimatlar, Evraklar, Raporlar, Geçmiş), hızlı işlemler, bekleyen/tamamlanan işlemler, talimat türüne göre işlem düğmesi
- [x] T8 Şahıs kartları: kimlik / ifade / rapor durum satırları, İfade Al – Evrak – Düzenle
- [x] T9 Ek savcı görüşmesi: görüşmeler listesi, talimatın hangi görüşmede verildiği; silinen talimat geçmişte korunur ve geri alınabilir
- [x] T10 Evrak klasörleri (01–09), evrak başına önizle / yazdır / Word, ek listesine dahil et-çıkar, dışarıdan belge ekleme
- [x] T11 Dosya kontrolü (✅ ⚠️ ❌, oran, “Tamamla” ile ilgili işleme gitme) ve Tahkikatı Tamamla
- [x] T12 Geriye uyumlu geçiş (eski dosyalar: görüşme 1’e bağlanır), testler, kurgusal olayla uçtan uca deneme, kılavuz
**Durum (19.12.2026):** T1–T12 tamamlandı, denendi ve kullanıcı onayıyla yayınlandı (commit f12af2a, önbellek sürümü `tahkikat-v17`; sonraki yayında `tahkikat-v18`).
- Yeni dosya `uygulama/js/tahkikat.js` (Tahkikatlarım + 4 adımlı sihirbaz + ek görüşme). `dosya.js`: sekmeli çalışma ekranı, DS.kontrol, DS.evrakKlasor, DS.gorusmeler, talimat sil/geri al, DS.SIFAT, DS.rolUyar, DS.bagsizIfadeler/ifadeBagla. `uygulama.css`: Aşama T stilleri (telefon öncelikli).
- Eski akış kaldırıldı: uygulama.js’teki tahkikatSoru/tahkikatSuc/tahkikatTalimat, olay.js’teki O.form. Asistan “Olay oldu, savcıyı aradım” → yeni tahkikat. Kılavuz güncellendi.
- Uçtan uca deneme (19.12.2026, kurgusal olay: Ayşe KAYA, Mehmet DEMİR, adı bilinmeyen tanık; telefon 375 px ve 1280 px): yeni suç tasnifi ekleme, çoklu suç, şahıs ekleme ve geçici kayıt, taslak kaydedip devam etme, arz metni, savcı seçimi, talimat seçimi (şahıs alt listesi, manuel, havuz), ön izleme, dosya oluşturma, Başlat → ifade → geri dönüş, tutanak ve rapor sayfaları, not ekleme, talimat silme / geri alma, ek savcı görüşmesi, evrak klasörleri, kontrol ve “Tamamla”, tahkikatı tamamlama, arama, kart/liste, son çalışılan dosya. Taşma ve konsol hatası yok.
- Denemede bulunup düzeltilenler: talimat satırının kenarına dokununca işaretlenmemesi; adı bilinmeyen şahsın talimatta “(adı yazılmadı)” görünmesi (artık geçici tanım yazılır); dosya başlığının alt satırla çakışması; “son çalışılan dosya”nın hiç kaydedilmemesi; adı yazılmamış şahısta İfade Al’ın bir şey yapmaması (artık şahıs kartı açılır); geçmişte ifade satırında yalnız ilk adın yazılması; tamamlanan talimatta “İfade Al” yerine “İfadeyi Aç”.
- Otomatik testler 36/36 (Aşama T için 11 yeni test).

Bilinen sınırlamalar (sonraki iş): evrakların ek listesinde sıra değiştirme; ek savcı görüşmesi için ayrı görüşme tutanağı (şimdilik bütün talimatlar tek tutanakta, görüşme başlıklarıyla değil).

- [x] Düzeltme (19.12.2026): Talimattan “İfade Al” denince İfade Tutanakları’nda ayrıca alınmış, dosyaya bağlanmamış ifade (T.C. ya da ad soyad tutan) bulunur; “bu ifadeyi bağla ve aç” ya da “yeni ifade al” sorulur. Bağlanınca kişinin boş kimlik alanları ifadeden yazılır. Müşteki/Şüpheli (çift sıfatlı) kişi müşteki talimatlarında da listelenir (`DS.rolUyar`, `DS.bagsizIfadeler`, `DS.ifadeBagla`). Tarayıcıda denendi.

## Simülasyon bulguları (19.12.2026) – düzeltilecekler
Kurgusal olay: kahvehanede kasten yaralama ve tehdit; müşteki Ahmet YILMAZ, şüpheli Mehmet DEMİR (suçüstü yakalandı, ifadesi alınıp serbest), tanık Zeynep ARSLAN ve adı sonradan öğrenilen tanık Burak AKSOY; 2 savcı görüşmesi, 13 talimat. Çıktı: `cikti/Ornek Tahkikat Dosyasi 2026-001 (kurgusal).pdf`.
### Yanlış bilgi üreten hatalar
- [x] S1 Teslim tesellüm tutanağı: teslim eden seçilmeyince ilk müşteki yazılıyor ve imzaya konuyor, önizleme “eksik yok” diyor; dosyada olmayan kişi (ör. işletmeci) teslim eden olarak yazılamıyor
- [x] S2 El koyma talimatı, eşya listesi boşken görgü tespiti yazılınca “tamam” görünüyor (`DS.talimatDurum`: gorgu/elkoyma aynı koşul)
- [x] S3 Savcı görüşme tutanağı: 2. görüşmede alınan talimat 1. görüşmenin saatiyle aynı listede
- [x] S4 “İfadesi alınarak serbest bırakılsın”: ifade yazılınca tamam; serbest bırakma saati sorulmuyor. Gözaltı yokken Sevk/Serbest Bırakma Tutanağı “Alınmadı” alanlarıyla basılıyor (suçüstü modülünde bu durumda basılmıyor)
- [x] S5 Görgü tespit tutanağı: tutanak saati boşsa olay saati basılıyor (ihbardan önce); tespit cümlesi yüklemsiz bitiyor (“… olduğu.”)
- [x] S6 Dosyanın Word çıktısına ifade tutanakları girmiyor (yazdırmaya giriyor)
Düzeltildi ve yayınlandı (20.12.2026, commit dcc69f6): kişiye bağlı matbu tutanakta kişi kendiliğinden seçilmiyor, dosya dışı kişi adı/sıfatı yazılabiliyor (`tutKisiAd`); el koyma `esya` ya da `esyaYok` ile tamam; savcı görüşme tutanağı görüşme başına ayrı (`_ekGorusme`); serbest bırakma `k.serbestZaman` ister, sevk tutanağı yalnız gözaltında; olay yeri tutanaklarında `_tutZamanYok`, tespit cümlesi “tespit edilmiştir” ile biter; Word çıktısı ifade varsa ZIP (`DS.wordPaket`, `T.Ifade.zip`). Testler 42/42. Önbellek `tahkikat-v18` (yayında); sonraki yayında `tahkikat-v19` olmalı.

### Eksikler
- [ ] S7 Yeni suç tasnifi (Kasten yaralama) 0 talimatla, kanun maddesi sorulmadan, küçük harfle evraka geçiyor; suç sırası seçim sırasına göre (“Tehdit ve Kasten yaralama”); manuel talimatın “şablona da ekle”si yalnız ilk suça ekliyor
- [ ] S8 İfadede suç yalnız ilk suç tasnifi (soru havuzu yalnız tehdit)
- [ ] S9 Doktor raporu sonucu alanı yok (basit tıbbi müdahale, kemik kırığı, hayati tehlike)
- [ ] S10 Ses/video “incelensin” talimatında izleme/inceleme tutanağı yok; talimat metni “müştekinin sunduğu” diye sabit
- [ ] S11 “Müşteki/Mağdur” sıfatı yok
- [ ] S12 Arz ekranındaki “şüpheli yakalandı” şüpheli kartına (yakalama, saat) işlenmiyor
- [ ] S13 Kişi kartında meslek / iş yeri yok; ifadelerde “İŞİ: ---”
- [ ] S14 Olay adımında intikal saati ve ihbar şekli yok
- [ ] S15 Sihirbazda seçilen personel talimatlara görevli olarak dağıtılmıyor
- [ ] S16 Dosya kontrolü: tarih-saat tutarlılığı, teslim eden, rapor sonucu denetlenmiyor
- [ ] S17 Yazdırma sırası: üst yazı ortada, hastane istem yazısı evrak setinin içinde, sonda boş sayfa
- [ ] S18 Metin pürüzleri: arz metninde “tehdit, kasten yaralama olayıyla”; adı bilinmeyen tanık taraflarda yok; “… hakkında:” önekli manuel talimat; adı bilinmeyen şahıs için talimat metni; el koymada USB için “suçta kullanıldığı değerlendirilen”, “1-1 adet”; genel tutanak ek listesinde yalnız “Tutanak” adıyla

## Aşama D – Tahkikat modülünün sadeleştirilmesi (kullanıcı isteği, 20.12.2026)
Hedef: dosya açılınca ilk 5 saniyede eksik işler, sıradaki iş ve basılacak düğme görülsün. Yeni modül yok; mevcut işlevler korunur.
### D1 – Merkezi hesaplamalar ve hatalar
- [x] D1.1 Tek ilerleme: her ekranda “X/Y talimat tamamlandı” (`DS.ilerleme`); kontrol ekranında ayrı yüzde yok, “N eksik · M uyarı”
- [x] D1.2 Savcı bilgisi eksikse dosya “savcı görüşmesi doğrulanmadı” uyarısıyla açılır; sihirbaz oluştururken uyarır; kontrol eksik sayar
- [x] D1.3 Evrak durumu (`DS.evrakDurum`): başlanmadı / taslak / eksik (kullanıcı onayıyla ek listesinde) / hazır / tamamlandı; taslak evrak ek listesine kendiliğinden girmez
- [x] D1.4 Merkezi eksik kontrolü (`DS.tutEksik`): zorunlu ve isteğe bağlı eksikler ayrı adla; talimat sayfası, önizleme, evrak listesi ve kontrol aynı listeyi kullanır
- [x] D1.5 Tahkikatlarım: dosya durumları (Devam eden / Taslak / Tamamlanan dosya) ile işlem sayıları (yapılacak, cevap bekleniyor) ayrı gösterilir
- [x] D1.6 Sihirbaz adım işaretleri girilen veriye göre (✓ yalnız bilgi girilmişse)
- [x] D1.7 Talimattan geri dönüş: geldiği sekme ve kaydırma konumu
### D2 – Dosya ekranı
- [x] D2.1 Dört sekme: İşlemler, Şahıslar, Evraklar, Dosya Bilgileri; boş bölümler kapalı
- [x] D2.2 İşlemler: Yapılacaklar (iş adıyla düğme), Cevap beklenenler, ＋ Yeni İşlem (alttan menü), kapalı Tamamlananlar
- [x] D2.3 Alt çubuk: Dosyayı Kontrol Et, Evrak Hazırla; sil ve tamamla ⋯ menüsünde, silme geri alınabilir
### D3 – Talimat sayfası
- [x] D3.1 Ad, şahıs, durum, form; alt çubukta Kaydet / Ön İzle / İşlemi Tamamla; açıklamalar, görev, eksikler, geçmiş kapalı bölümlerde; önizleme istenince
### D4 – Şahıslar, Evraklar, Kontrol
- [x] D4.1 Şahıs kartı: Kimlik / İfade / Rapor satırları, İfade Al ve Bilgileri Düzenle, genişletince evrak ve rapor
- [x] D4.2 Evraklar duruma göre: Hazırlanacaklar, Taslaklar, Hazır evraklar, Üst yazı ve ekler (ek listesi düzenleme ve sıra, toplu Word ve yazdırma); tek ana düğme + ⋯
- [x] D4.3 Kontrol: önce eksik işlemler, sonra uyarılar, tamamlananlar kapalı; düğme ilgili alana götürür, işlemden sonra kontrole dönülür
### D5 – Yeni tahkikat
- [x] D5.1 Olay adımında yalnız sık alanlar; diğerleri “Ayrıntılı bilgiler”; ihbar saati kendiliğinden yazılmaz
- [x] D5.2 Hızlı şahıs ekleme (sıfat + ad, Enter)
- [x] D5.3 Talimat grupları: Sık kullanılanlar, Şahsa bağlı, Olaya bağlı, Diğer; emoji yerine sade başlık
### D6 – Görünüm ve test
- [x] D6.1 Emoji yerine sade SVG ikon, 44 px dokunma alanı, belirgin aktif sekme, Kaydediliyor/Kaydedildi
- [x] D6.2 Otomatik testler ve 6 senaryonun tarayıcıda denenmesi (telefon ve masaüstü)

Test sonucu (20.12.2026): otomatik testler 49/49 (7'si Aşama D için). Tarayıcıda telefon (375 px) ve geniş ekranda 6 senaryo denendi: 1 müşteki-1 şüpheli-3 talimat; 2 müşteki-2 şüpheli (4 ayrı ifade işi, bir şahıs kaldırılınca görev sayısı 4→3); savcıyla görüşülmemiş taslak; sonradan ek savcı görüşmesi; eksik tutanak (taslak, ek listesine girmedi); bütün işleri tamamlanmış dosya (kontrol “müdahale gereken eksik yok”, ZIP 3 Word dosyası, Tamamlanan kutusuna geçti). Silme ve Geri al, sayfa yenileme sonrası kayıtların korunması denendi.
Test sırasında bulunup düzeltilenler: savcı görüşme saati ve ek görüşme saati kendiliğinden “şimdi” yazılıyordu; yeni dosya önceki dosyanın savcısını alıp görüşülmemiş taslağı görüşülmüş gibi gösteriyordu (artık yalnız öneri: `d.savciOneri`); olay saati girilmeyen taslak kartında oluşturma saati olay saati gibi görünüyordu; talimat sayfasında “İşlemi Tamamla” adımı eksik bilgi sayılıyordu; tutanak hazır ama onaylanmamışsa kontrolde düğme artık “Tamamla”.
Düzeltilemeyen / yapılmayan: uygulamada koyu tema yok (yeni modül eklememek için eklenmedi); emoji kaldırması Tahkikat modülüyle sınırlı.

## Aşama U – Genel arayüz sadeleştirmesi (kullanıcı isteği, 20.12.2026; yeni özellik yok)
- [x] U1 Menü 20 düğmeden 5 başlığa indi: Ana Sayfa, Tahkikatlarım, Evrak İşlemleri, Görev ve Takip, Ayarlar (açılır gruplar; yalnız bulunulan grup açık; kapalı Görev ve Takip başlığında acil iş sayısı); renkli büyük menü düğmeleri kaldırıldı, tek tip satır ve sade SVG ikon
- [x] U2 Ana Sayfa: 4 sayaç kartı ve 8 kısayol kaldırıldı; tek büyük “＋ Yeni Tahkikat”, altında 3 ikincil düğme (suçüstü, ifade, bilgi notu); “Bekleyen işler” listesi (acil → bugün → cevap → açık, kısa başlık + kişi + dosya no); “Son dosyalar” (yalnız devam edenler, “X/Y talimat tamamlandı”, savcı eksikse yazılır); yedek uyarısı yalnız gerektiğinde; geniş ekranda iki sütun
- [x] U3 “Yeni Olay” adı “Yeni Tahkikat” oldu (aynı sihirbaz); taslak dosyalar her yerden sihirbazda açılır
- [x] U4 Geri düğmesi: dosya ve sihirbaz, gelinen listeye (Ana Sayfa / Görevler / Tahkikatlarım) döner (`App.kaynak`)
- [x] U5 Tahkikatlarım: adım şeması satırı, boş Favoriler düğmesi ve ayrı yüzde kaldırıldı; kartta “X/Y talimat tamamlandı”; sayaç notu kısaldı
- [x] U6 Dosya ekranı: 4 sekme telefonda tek satıra sığar (“Bilgileri”)
- [x] U7 Görevler ve Ana Sayfa’da talimatın kısa başlığı (`DS.tKisa`), emoji yerine düz metin, gereksiz “Yapılacak” etiketi yok
- [x] U8 Kayıtlar: taahhüt sayaçları kaldırıldı (Taahhüt Takibi’nde var); yalnız süresi geçen varsa uyarı; yedek bandı Ana Sayfa’da
- [x] U9 Yakalama formu: Üst Yazı ve Evraklar/Nüsha bölümleri kendiliğinden dolduğu için kapalı tek satır (Görevli Personel gibi)
- [x] U10 Ekran açıklamaları tek kısa cümleye indi (Kayıtlar, İfadeler, Bilgi Notları, Taahhüt Takibi, Asistan, Suç Tasnifleri, Görevler)
- [x] U11 Test: otomatik testler 49/49; tarayıcıda telefon ve masaüstünde kurgusal dosya (2 suç, müşteki + şüpheli, savcı, 3 talimat, ifade, taslak tutanak, evraklar, üst yazı ve ek listesi, kontrol, yenileme sonrası kayıt) denendi. Önceki tutarsızlıklar (oran, taslak tutanağın ek listesine girmesi, adım işaretleri, eksik sayıları, sayaçlar, geri dönüş, savcı eksik) yeniden doğrulandı.
- Yapılmayan: koyu tema yok (yeni özellik olurdu); emojiler yalnız menü, Ana Sayfa, Tahkikat ve Görevler’den kaldırıldı.

## Aşama K – Bozuk kayıt koruması (20.12.2026)
- [x] K1 Depodaki kayıt okunamazsa (bozuk JSON, beklenmeyen biçim, taşıma hatası) uygulama boş açılır ama eski veri silinmez: önce `tahkikat.v1.bozuk` anahtarına aynen kopyalanır (önceki kopya varsa o da korunur)
- [x] K2 Kopya alınamazsa (cihazda yer yok) kaydetme kapanır; eski verinin üzerine yazılmaz. Kullanıcı eski kaydı indirince açılır
- [x] K3 Açılışta “Kayıtlar okunamadı” penceresi: Eski kaydı indir, yedekten geri yükleme yönlendirmesi
- [x] K4 Yedek ve Gizlilik’te saklanan eski kayıt için İndir / Sil (silme onaylı); Tüm verileri sil bu kopyayı da siler
- [x] K5 Test: 3 yeni otomatik test (bellekte sahte depo; test sayfası gerçek depoya yazmaz) → 52/52; tarayıcıda uydurma bozuk kayıtla pencere, Tamam sonrası kaydetme, İndir/Sil bandı ve sağlam kayıtla uyarısız açılış denendi

## Aşama M – Yeni matbu tutanaklar (20.12.2026)
- [x] M1 Fotoğraf Çekim Tutanağı (“Olay yeri fotoğrafları çekilsin”; fotoğraf sayısı isteğe bağlı)
- [x] M2 Teslim Tesellüm Tutanağı (“Deliller, dokümanlar dosyaya eklensin”; delil listesi boşsa kişinin delil kaydından yazılır, kaynak isteğe bağlı)
- [x] M3 Svap Alma ve Delil Muhafaza Tutanağı (“Silah ve svaplar kriminale gönderilsin”; şüpheli seçilir)
- [x] M4 Yeni talimat “Adres araştırması yapılsın” (her sıfattan kişi) ve Adres Araştırma Tutanağı (adres boşsa kişinin kayıtlı adresi yazılır)
- [x] M5 Kişiye bağlı bütün matbu tutanaklarda “İlgilinin imzası: İmzadan imtina etti” seçeneği (imza yerine ve kapanışa yazılır)
- [x] M6 Kayıttan gelen öneriler tutanağı “başlandı” saymaz; yalnız kullanıcının yazdığı alan, saat veya imza durumu sayar
- [x] M7 Test: 3 yeni otomatik test → 55/55; tarayıcıda uydurma dosyada dört tutanak, imtina, otomatik adres ve telefon görünümü denendi
- Not: Tutanak metinleri örnek alınmadan yazıldı; kullanıcı birliğinin matbularıyla karşılaştırmalı.

## Aşama Y – Kişi yok / başka adreste tutanağı (20.12.2026)
- [x] Y1 Kişiye bağlı talimat sayfasında “Kişi durumu”: Kişi var / Böyle bir [sıfat] yok / Burada değil, başka adreste (adres araştırması talimatı hariç)
- [x] Y2 “Yok” → sıfata göre tutanak (Tanık Bulunmadığına Dair, Müşteki/Mağdur Bulunmadığına Dair, Şüphelinin Tespit Edilemediğine Dair); zorunlu alan: yapılan araştırma; imza satırında kişi yok
- [x] Y3 “Başka adreste” → Şahsın Bulunamadığına Dair Tutanak; zorunlu: şahsın adı, bulunduğu yer, bilginin kaynağı; iletişim isteğe bağlı
- [x] Y4 Talimat durumu: “yok” tutanağı tamamlanınca tamam; “başka adreste” tutanağı tamamlanınca cevap bekleniyor; tutanak eksikken yarım
- [x] Y5 Dosya kontrolü bu kişilerden ifade/kimlik istemez; kişi kartında “Kişi yok (tutanak)” / “Başka yerde (tutanak)”; tutanaklar evrak ve ek listesine girer; alt düğme “Tutanağı Kontrol Et”
- [x] Y6 Test: 3 yeni otomatik test → 58/58; tarayıcıda telefon görünümünde tanık yok ve müşteki başka adreste denendi (seçenek metinleri kısaltıldı, alt düğme düzeltildi)
- Not: Tutanak metinleri örnek alınmadan yazıldı; kullanıcı birliğinin matbularıyla karşılaştırmalı.

## Aşama A – Baştan sona sistem analizi (19.12.2026)
Uygulama boş bir profilde, kurgusal verilerle kullanıcı gibi baştan sona kullanıldı (yerel test adresi; gerçek kayıtlara dokunulmadı).

Denenip sorunsuz bulunanlar:
- [x] İlk kurulum: Kaş Merkez düğmesi, komutan, personel ekleme, 1./2. imza; “Kaydet ve başla” Ana Sayfa’ya götürüyor
- [x] Suçüstü evrakı: KPS metninden kimlik doldurma, “Şimdi” düğmeleri, 9 belgelik set, eksik uyarıları, Word çıktısı (≈170 KB .docx)
- [x] Yeni tahkikat: iki suç (biri ekrandan yeni eklenen), hızlı şahıs ekleme, adı bilinmeyen tanık, savcıya arz metni, ekrandan yeni savcı, talimat seçimi ve kişi eşleşmesi, “4 talimat · 4 görev” sayacı
- [x] Dosya: Yapılacaklar, İfade Al → kişi adı dolu ifade formu → dosyaya dönüş, talimatın tamam olması, Dosyayı Kontrol Et (4 eksik, 2 uyarı), Word indirme
- [x] Ana Sayfa, Görevler, Tahkikatlarım ve Devir Teslim aynı sayıları gösteriyor (3 açık iş, 1 dosya)
- [x] Boş bırakılan yeni tahkikat kayıt bırakmıyor
- [x] 21 ekranın hepsi hatasız açılıyor; telefonda (375 px) ve masaüstünde taşma yok
- [x] Güvenlik: zararlı metin (`<img onerror>`) hiçbir ekranda çalışmadı; CSP dışarıya bağlantıyı kapatıyor; PIN ile kayıt şifreli (ham depoda ad görünmüyor), yanlış PIN reddediliyor; yedek al → sil → yedekten yükle kayıpsız
- [x] Otomatik testler 58/58

Düzeltilenler:
- [x] A1 Yeni savcının adı yazılıp “Ekle”ye basılmadan “İleri” / “Dosyayı Oluştur”a basılınca ad uyarısız kayboluyordu → artık kendiliğinden kaydediliyor ve bildiriliyor
- [x] A2 Tarayıcının ayırdığı kayıt yeri dolunca yalnız birkaç saniyelik İngilizce hata çıkıyordu (değişiklik kaydedilmediği hâlde) → kalıcı Türkçe “Kayıt yeri doldu” penceresi ve “Yedek al” düğmesi
- [x] A3 Menünün altındaki sayaç yalnız yakalama kayıtlarını sayıyordu (“1 kayıt”) → “1 tahkikat · 1 yakalama · şifresiz”
- [x] Tarayıcıda denendi (yer dolu taklidi, Ekle’siz savcı); testler 58/58

Açık kalan bulgular (öncelik sırasıyla):
- [ ] A4 Suçüstü / mevcutlu yakalama kaydı ile tahkikat dosyası birbirine bağlı değil: aynı şüpheli, olay, yer ve savcı iki kez yazılıyor; yakalama evrakında KPS’den doldurulan kimlik dosyaya geçmiyor. “Bir defa gir” ilkesine en büyük aykırılık.
- [ ] A5 Gözaltı çıkış saati giriş saatiyle aynı girilince (iki “Şimdi”) uyarı yok; 0 dakikalık gözaltı takipten düşüyor.
- [ ] Simülasyon bulguları S7–S18 (yukarıda) hâlâ açık.
- [ ] Tutanak metinleri ve kanun maddeleri birliğin matbularıyla karşılaştırılmadı.
- Not: Kayıt boyutu küçük (dosya başına ≈3 KB, ayarlar ≈5 KB); tarayıcı sınırına (≈5 MB) yüzlerce dosyadan sonra ulaşılır. Eski kayıtları kendiliğinden silme varsayılan olarak kapalı.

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
- Kullanıcı onayıyla GitHub'a yüklendi ve canlı sitede (commit 7a91913, önbellek sürümü `tahkikat-v16`). Sonraki yayında sürüm `tahkikat-v17` olmalı.
- Aşama T (Tahkikat modülü) tamamlandı ve canlı sitede (19.12.2026, commit f12af2a, `tahkikat-v17`).
- Aşama D (sadeleştirme) tamamlandı ve test edildi ve canlı sitede (20.12.2026, commit 77af248, `tahkikat-v19`). Sonraki yayında sürüm `tahkikat-v20` olmalı.
- Aşama U (genel arayüz sadeleştirmesi) tamamlandı ve test edildi ve canlı sitede (20.12.2026, commit 8ae7736, `tahkikat-v20`). Sonraki yayında sürüm `tahkikat-v21` olmalı.
- Sıradaki iş: simülasyon bulguları S7–S18 ve Aşama 5’in kalanı (tarih-saat tutarlılığı, evrak sırası) — dosya kontrolü ve çoklu sıfat/suç/görüşme Aşama T ile geldi.

### Bu oturumda değişen dosyalar
- 19.12.2026: Aşama A (baştan sona analiz) tamamlandı; A1–A3 düzeltildi (`js/tahkikat.js`, `js/store.js`, `js/uygulama.js`, `sw.js` → `tahkikat-v24`); yayınlanmadı; testler 58/58.
- Yeni: `uygulama/js/ana.js` (Ana Sayfa, Görevler, Devir Teslim), `uygulama/js/olay.js` (Yeni Olay, arz metni), `testler/` (testler.html, testler.js, testler-asamalar.js, calistir.ps1)
- Değişen: `dosya.js` (DS.talimatDurum, DS.gorevDurum, DS.ilerleme, DS.gorevler; görev takibi kartı; taslak dosya bandı), `uygulama.js` (yeni ekranlar, Yeni Olay → savcı akışı, kılavuz), `store.js` (açılış ekranı varsayılanı `ana` ve geçiş), `asistan.js`, `suclar.js` (metin), `index.html` (menü), `sw.js`, `uygulama.css`, `README.md`

### Veri modeline eklenen alanlar (hepsi isteğe bağlı, eski kayıtlar olduğu gibi çalışır)
- Talimat (`dosya.talimatlar[]`): `gorevli`, `hatirlat`, `cevap`, `iptal`, `sonuc`
- Dosya: `taslak` (savcıya arz edilmemiş olay), `arz` {yarali, sikayet, yakalandi, delil, kamera, belirsiz}, `olay.ihbar`, `olay.ihbarSekli`, `olay.intikal`, `olay.sucId`
- Ayarlar: `varsayilan.acilis` artık `ana` olabilir; `anaSayfa` geçiş işareti

### Davranış değişikliği
- Suç tasnifinden sonra talimatlar artık **kendiliğinden işaretli gelmez**; sık verilenler üstte ve “sık” etiketli gelir (kullanıcının kapsamlı geliştirme isteği gereği).

## Değişiklik günlüğü
- 20.12.2026: Aşama Y (kişi yok / başka adreste tutanağı) tamamlandı ve canlı sitede (commit 4c5421d, `tahkikat-v23`; sonraki yayında `tahkikat-v24`); testler 58/58.
- 20.12.2026: Aşama M (fotoğraf, delil teslimi, svap, adres araştırması tutanakları; imzadan imtina) tamamlandı ve canlı sitede (commit e4b5513, `tahkikat-v22`; sonraki yayında `tahkikat-v23`); testler 55/55.
- 20.12.2026: Aşama K (bozuk kayıt koruması) tamamlandı ve canlı sitede (commit 1896bf5, `tahkikat-v21`; sonraki yayında `tahkikat-v22`); testler 52/52.
- 20.12.2026: Aşama U tamamlandı (5 başlıklı menü, sade Ana Sayfa, geri dönüş, kısa başlıklar, kapalı otomatik bölümler); testler 49/49.
- 20.12.2026: Aşama D tamamlandı (4 sekme, Yapılacaklar, ＋ Yeni işlem, evrak durumları, merkezi eksik kontrolü, tek ilerleme, savcı doğrulama, veriye göre adım işaretleri); testler 49/49.
- 19.12.2026: Aşama T tamamlandı (Tahkikatlarım, 4 adımlı yeni tahkikat, sekmeli dosya ekranı, kontrol, ek görüşme, bağsız ifadeyi bağlama); testler 36/36.
- 18.12.2026: Plan oluşturuldu. Aşama 0 (testler), 1 (Ana Sayfa), 2 (görevler), 3 (Yeni Olay ve arz metni), 4 (devir teslim) tamamlandı.
