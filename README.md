# Tahkikat Asistanı

Yakalanan şahıslar için evrak hazırlama uygulaması. Tek veri girişiyle üç iş akışının tüm evrakını üretir:

- **Suçüstü yakalama (CMK 90/1, devriye):** Olay yerinde yakalanan şüpheli için Savcı Görüşme Tutanağı, Olay Yeri Tespit ve El Koyma Tutanağı (genel kalıp), Yakalama Tutanağı, Haklar Formu, Üst Arama, Yakınlarına Haber Verme, Adli Doktor Raporu İstem Yazısı (şüpheli ve isteğe bağlı mağdur), Sevk/Serbest Bırakma Tutanağı ve Üst Yazı. Savcının talimatına göre üç sonuç: mevcutlu sevk, gözaltından serbest veya gözaltına alınmadan serbest (evrak ikmalen).
- **Taahhütle serbest bırakma (CMK 94/3):** Savcı Görüşme Tutanağı, Taahhüt Belgesi, Tebliğ Tebellüğ Tutanağı, Üst Yazı. İsteğe bağlı olarak Yakalama Tutanağı, Haklar Formu, Üst Arama Tutanağı ve Doktor Raporu İstem Yazısı da eklenebilir.
- **Mevcutlu sevk / gözaltı:** Savcı Görüşme Tutanağı, Yakalama Tutanağı, Şüpheli ve Sanık Hakları Formu, Üst Arama Tutanağı, Yakınlarına Haber Verme Tutanağı, Adli Doktor Raporu İstem Yazısı, Sevk/Serbest Bırakma Tutanağı, Üst Yazı.

Çıktılar doğrudan yazdırılabilir veya Word (.docx) olarak indirilebilir.

Nöbet için ayrıca:

- **Ana Sayfa:** Acil, bugün, cevap beklenen ve açık işlerin sayısı; son dosyalar ve son yedek tarihi.
- **Yeni Olay:** Savcıyla görüşmeden önce olay taslağı ve kendiliğinden hazırlanan savcıya arz metni; talimatlar aynı dosyaya eklenir.
- **Görevler:** Talimatları tim personeline atama, hatırlatma zamanı, cevap bekleniyor ve iptal durumu.
- **Nöbet Devir Teslim:** Nöbet aralığının özeti (olaylar, devam eden işler, beklenen cevaplar, süreler); kopyala veya yazdır.

## Çalıştırma

**İnternetten açmak için:** [sirooglu1.github.io/tahkikat-asistani/uygulama](https://sirooglu1.github.io/tahkikat-asistani/uygulama/) (veriler yine yalnızca sizin tarayıcınızda tutulur).

**Bilgisayardan açmak için:** `uygulama\index.html` dosyasına çift tıklayın. Microsoft Edge veya Google Chrome ile açılması önerilir.

- Kurulum, internet bağlantısı ya da sunucu gerekmez.
- İlk açılışta **Sabit Bilgiler** sayfasını bir kez doldurun (birim, komutan, personel, tim, ifade bilgileri) ve **Kaydet**’e basın; yeni evraklar bu bilgilerle açılır. Taahhüt süresi, tatiller, logolar ve kanun metinleri **Evrak Ayarları**’ndadır.
- Kayıtlar, açıldığı tarayıcının yerel deposunda tutulur. Edge ile girilen kayıtlar Chrome'da görünmez; hep aynı tarayıcıyı kullanın.
- Kullanım adımları uygulamanın içindeki **Kullanım Kılavuzu** ekranındadır.

## Veri gizliliği

- Sayfanın güvenlik politikası (CSP) dış adreslere her türlü bağlantıyı engeller. Hiçbir veri bilgisayardan çıkmaz.
- **Yedek ve Gizlilik** ekranından şunlar yapılabilir:
  - PIN ile AES-256 şifreleme
  - Hareketsiz kalınca otomatik kilit
  - Eski kayıtların otomatik silinmesi
  - Yedek alma ve geri yükleme
- Word dosyalarına yazar veya kurum üst verisi eklenmez. İndirilen dosyaları EBYS/UYAP'a yükledikten sonra İndirilenler klasöründen silin.

## Klasör yapısı

```
uygulama/
  index.html          Uygulama (bunu açın)
  css/uygulama.css    Arayüz ve A4 sayfa stilleri
  js/util.js          Türkçe metin, tarih, T.C. doğrulama, iş günü hesabı
  js/store.js         Yerel depolama, şifreleme, yedek
  js/belgeler.js      Evrak şablonları
  js/bilgi-notu.js    Bilgi notu metinleri (WhatsApp biçimi, kısa/detaylı kalıp)
  js/kontrol-veri.js  Suç tipi kontrol listeleri (hakaret, tehdit, internet müzekkereleri)
  js/ifade.js         İfade tutanakları (matbu kalıplar, önizleme, Word)
  js/asistan.js       Asistan ekranı, gözaltı takibi, kontrol listesi, isteğe bağlı yapay zekâ
  js/cikti-html.js    Önizleme ve yazdırma çıktısı
  js/cikti-docx.js    Word (.docx) çıktısı (harici kütüphane yok)
  js/ayristir.js      UYAP/KPS metninden otomatik doldurma
  js/ana.js           Ana Sayfa, Görevler, Nöbet Devir Teslim
  js/olay.js          Yeni Olay ve savcıya arz metni
  js/uygulama.js      Ekranlar ve iş akışı
  js/logolar.js       Üst yazı logoları (Ayarlar'dan değiştirilebilir)
  sw.js               İnternetsiz açılma (dosyaları telefonda önbellekte tutar)
  manifest.webmanifest, ikon/   Ana ekrana eklenince uygulama adı ve simgesi
```

**Testler:** `testler/testler.html` dosyasını tarayıcıda açın ya da `powershell -ExecutionPolicy Bypass -File testler\calistir.ps1` çalıştırın. Testler yalnız uydurma verilerle çalışır, kayıtlara dokunmaz. Geliştirme yol haritası: `GELISTIRME_PLANI.md`.

## Yılda bir kontrol edilecekler (Ayarlar ekranı)

- **İdari para cezası tutarı:** CMK 94/3'teki tutar her yıl yeniden değerleme oranıyla güncellenir. Güncel tutarı girip "Bu yıl için doğruladım" düğmesine basın; basılmazsa taahhüt evrakında uyarı görünür.
- **Dinî bayram tarihleri:** Liste 2027 sonuna kadar Diyanet takvimine göre dolu. 2028 tarihlerini Resmî Tatiller listesine ekleyin; eksik yıl için uygulama uyarı verir.
