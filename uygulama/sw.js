/* Tahkikat Asistanı — internetsiz açılma (service worker).
   Ağ varken her dosya önce GitHub'dan alınır ve önbelleğe yazılır (güncellemeler hemen gelir);
   ağ yoksa ya da 2,5 saniyede cevap gelmezse önbellekteki kopya açılır.
   Kayıtlarınız bu dosyadan geçmez: onlar yalnız tarayıcının yerel deposundadır. */
var ONBELLEK = 'tahkikat-v18';
var DOSYALAR = [
  './', './index.html', './manifest.webmanifest', './css/uygulama.css',
  './js/util.js', './js/logolar.js', './js/store.js', './js/belgeler.js', './js/bilgi-notu.js',
  './js/kontrol-veri.js', './js/ifade.js', './js/asistan.js', './js/dosya.js', './js/suclar.js', './js/ana.js', './js/olay.js', './js/tahkikat.js',
  './js/cikti-html.js', './js/cikti-docx.js', './js/ayristir.js', './js/uygulama.js',
  './ikon/ikon-180.png', './ikon/ikon-192.png', './ikon/ikon-512.png'
];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(ONBELLEK).then(function (c) {
    /* Biri alınamazsa diğerleri yine önbelleğe girsin */
    return Promise.all(DOSYALAR.map(function (d) { return c.add(d).catch(function () {}); }));
  }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.filter(function (k) { return k !== ONBELLEK; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

function onbellektenAl(istek) {
  return caches.match(istek, { ignoreSearch: true }).then(function (m) {
    if (m || istek.mode !== 'navigate') return m;
    return caches.match('./index.html');
  });
}

self.addEventListener('fetch', function (e) {
  var istek = e.request;
  if (istek.method !== 'GET' || new URL(istek.url).origin !== self.location.origin) return;
  e.respondWith(new Promise(function (bitir) {
    var bitti = false;
    function ver(y) { if (!bitti && y) { bitti = true; bitir(y); } }
    var sayac = setTimeout(function () { onbellektenAl(istek).then(ver); }, 2500);
    fetch(istek).then(function (y) {
      if (y && y.ok) { var kopya = y.clone(); caches.open(ONBELLEK).then(function (c) { c.put(istek, kopya); }); }
      clearTimeout(sayac); ver(y);
    }).catch(function () {
      clearTimeout(sayac);
      onbellektenAl(istek).then(function (m) { ver(m || Response.error()); });
    });
  }));
});
