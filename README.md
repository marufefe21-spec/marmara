# Marmara · Batı İstanbul

İlk aşama, Three.js ve Vite ile çalışan tek oyunculu bir 3D keşif prototipidir. Bir oyun birimi bir metredir. Başlangıç noktası Büyükçekmece Kordonboyu Caddesi.

## Başlatma

Node.js 24 ve npm ile depo kökünde çalıştırın.

```sh
npm ci
npm run dev
```

Terminaldeki yerel adresi WebGL 2 destekleyen bir tarayıcıda açın. Aynı ağdaki telefon için `npm run dev -- --host` çalıştırın ve Network adresine gidin. İnternetsiz tek dosya için `npm run offline` çalıştırıp outputs/Marmara.html dosyasını açın.

WASD ile yürüyün, Shift ile koşun, fareyi basılı tutup sürükleyerek bakın. Telefonda sol joystick ve Koş düğmesini kullanın, boş alanda sürükleyerek bakın. M veya Haritayı aç ile dokuz konuma ışınlanabilir ve görüş mesafesini seçebilirsiniz. Minimap kuzey yönü sabit kalacak şekilde yolları, kıyıyı, oyuncuyu ve yakın hedefleri gösterir. Üstteki ok hedefe kuş uçuşu yön verir.

## Veri

Hazır public/map.json depoya dahildir. Günlük geliştirmede yeniden indirmek gerekmez. `npm run data` önce work/region.json önbelleğini kullanır. Boş önbellekte Overpass sorgusu, hata durumunda [OSM France Marmara PBF](https://download.openstreetmap.fr/extracts/europe/turkey/) kullanılır. OVERPASS_URL ile özel sunucu tanımlanabilir. Yeni bir indirme için work/region.json ve work/marmara.pbf dosyalarını başka bir konuma taşıyın. Yükseklik karoları work altında ayrı önbelleğe alınır. Veri yenilemesinden sonra testleri çalıştırın ve değişen JSON'u kodla birlikte kaydedin.

- [OpenStreetMap katkıcıları](https://www.openstreetmap.org/copyright) ve türetilmiş OSM veritabanı [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/) kapsamında. Bu sürüm OSM France Marmara kesitinden üretildi.
- [AWS Terrain Tiles](https://registry.opendata.aws/terrain-tiles/) Terrarium z12 yükselti örnekleri, EU-DEM / Copernicus. 25 m aralıklı örnekleme kaynak çözünürlüğünü artırmaz. Oyun ara değerleri çift doğrusal hesaplar.
- Merkez 41° K, 28.63° D. X doğuya, Z güneye, Y yukarıya artar. scripts/outline.js içindeki çizgi 843 × 537 referanstan elle sayısallaştırıldı. Görselde koordinat ızgarası olmadığı için konumlar yaklaşık. Kırmızı hattı aşmak ve OSM kıyısından suya yürümek engellenir. Sınırı kesen yapılar çizginin ötesinde görülebilir.
- OSM verisi eksik olabilir. Renk, kat ve yükseklik için eksik değerler sabit kurallarla tamamlanır. Bina içi veya 15 m yakınındaki isimli işletmeler en yakın uygun binaya atanır. Bu eşleşme ve tabela konumu tahminidir. Eşleşmemiş kayıtlar places içinde kalır. Cepheler, referans yapıları ve bitki örtüsü stilizedir.
- Katmanlar için 6 m düşey fark, 28 m bağlantı rampası ve basitleştirilmiş tünel geometrisi kullanılır. Gerçek portallar, her yol bağlantısı ve cephe ölçüleri saha doğrulamasından geçmedi. Özellikle eğimli kavşaklarda zemin kaplaması yola taşabilir. 150 m parçalar, uzaklık bazlı pencere ve tabela ayrıntıları ve üç görüş ayarı kullanılır.

## Doğrulama ve yayın

```sh
npm test
npm run build
npx playwright-core install chromium --only-shell
npm run browser
```

Son iki komut isteğe bağlı mobil Chromium testidir. Test dist içeriğini sanal /marmara/ adresinde açar. Gerçek cihaz testi ayrıca yapılmalıdır.

GitHub deposunda Settings → Pages → Build and deployment → Source bölümünden GitHub Actions seçin. main dalına gönderim veya Actions → Marmara Pages → Run workflow testi, derlemeyi ve dist yayınını çalıştırır. Başarılı yayının adresi Actions içindeki deploy adımında görünür. Vite göreli yollar kullanır. Veri indirme işlemi yayında çalışmaz.

## Sıradaki aşamalar

Her aşama önceki sürümün kullanıcı onayından sonra başlar. src/vehicles ve src/tuning araç, galeri, sanayi ve trafiğe ayrıldı. Ardından src/weapons, src/tycoon ve src/npc gelir. Son aşamada src/network ve ayrı server dizini oda, senkronizasyon ve kalıcı kayıtları üstlenecek. Bu dizinler şimdilik yer tutucudur. GitHub Pages statik istemciyi sunar. İleride sunucu adresi VITE_SERVER_URL ile derleme sırasında verilecek. İstemci ortam değişkenlerine gizli bilgi koymayın.
