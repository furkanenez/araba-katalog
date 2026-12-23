# fecspec

- **Canlı site:** https://furkanenez.github.io/araba-katalog/
- **GitHub deposu:** https://github.com/furkanenez/araba-katalog

CEN303 Web Mobil Programlama final projesi. Yalnızca HTML, CSS ve JavaScript ile yazıldı; hiçbir çerçeve veya kütüphane kullanılmadı.

## Sitenin amacı

Araç bakan birinin seçenekleri adım adım daraltıp iki aracı yan yana kıyaslayabildiği bir katalog. 22 marka, 124 seri ve 2016-2026 arası 3466 araç kaydı içerir.

## Sayfalar

| Sayfa | Dosya | Ne yapar? |
|---|---|---|
| Ana Sayfa | `index.html` | Üç slaytlı giriş, popüler modeller, siteye kısa bakış |
| Katalog | `katalog.html` | Marka, seri, kasa, motor, paket ve yıl seçerek daraltma; arama; favoriler |
| Karşılaştır | `karsilastir.html` | İki aracın teknik özelliklerini tabloda kıyaslar, önde olan değeri vurgular |
| Marka Keşfet | `markalar.html` | Markanın katalogdaki serilerini `data.json`'dan, ABD'deki diğer modellerini canlı API'den gösterir; içinde arama yapar |
| İletişim | `iletisim.html` | JavaScript ile doğrulanan iletişim formu, yarım kalan mesajı hatırlar |

Bütün sayfalarda koyu ve açık tema vardır, seçim tarayıcıda saklanır.

## Gereksinimler nerede karşılandı?

### HTML

| Gereksinim | Nerede |
|---|---|
| En az 3 sayfa | `index.html`, `katalog.html`, `karsilastir.html`, `markalar.html`, `iletisim.html` |
| Ortak gezinme menüsü | 5 sayfada aynı, örnek: `index.html`, 27. satır |
| Anlamsal etiketler | `index.html`: `header` 20, `nav` 27, `main` 43, `section` 44, `article` 45, `footer` 175. satır |
| Meta viewport | 5 sayfada, örnek: `index.html`, 5. satır |
| Formda doğrulama nitelikleri | `iletisim.html`: `required` ve `minlength` 53, `type="email"` 59. satır |
| Anlamlı alt metinleri | `index.html`, 48. satır; JS ile eklenen logolar: `js/katalog.js`, 100. satır |

### CSS

| Gereksinim | Nerede |
|---|---|
| Tek harici stil dosyası | `css/style.css` |
| CSS değişkenleri (`:root`) | `css/style.css`, 11. satır |
| Flexbox | `css/style.css`, 129. satır (menü) |
| CSS Grid | `css/style.css`, 688. satır (araç satırı), 577. satır (katalog düzeni) |
| En az iki kırılma noktası | `css/style.css`: tablet 768px 1001. satır, masaüstü 1024px 1127. satır |
| Mobilde açılıp kapanan menü | `css/style.css`, 190. satır; `js/main.js`, 10. satır |
| Geçiş ve animasyon | `css/style.css`: `transition` 1263. satır, `@keyframes` 1354. satır |
| `:hover` ve `:focus` | `css/style.css`: 1283. ve 1334. satır |

### JavaScript: DOM ve olaylar

| Gereksinim | Nerede |
|---|---|
| Harici dosyalar, satır içi olay yok | `js/` klasöründeki 7 dosya |
| En az 3 farklı olay | `click` `js/katalog.js`, 394. satır; `input` `js/katalog.js`, 437. satır; `submit` `js/iletisim.js`, 98. satır; `change` `js/markalar.js`, 233. satır; `keydown` `js/main.js`, 25. satır |
| JSON verisinden `createElement` | `js/katalog.js`, 316. satır; `js/markalar.js`, 131. satır |
| Arama ve filtreleme | `js/katalog.js`, 349. satır; adım adım seçim: 150. satır |
| `classList` ile görünüm değiştirme | karanlık mod: `js/main.js`, 51. satır; menü: 11. satır |

### JavaScript: veri

| Gereksinim | Nerede |
|---|---|
| `fetch` ve `async/await` | `data.json`: `js/katalog.js`, 468. satır; API: `js/markalar.js`, 92. satır |
| Yükleniyor ve hata durumları | `js/katalog.js`: 120. ve 134. satır; `js/markalar.js`: 35. ve 50. satır |
| `localStorage` | favoriler: `js/katalog.js`, 54. satır; tema: `js/main.js`, 40. satır; son karşılaştırma: `js/karsilastir.js`, 317. satır; form taslağı: `js/iletisim.js`, 59. satır |

### JavaScript: form

| Gereksinim | Nerede |
|---|---|
| Gönderimde doğrulama (`preventDefault`) | `js/iletisim.js`, 99. satır |
| Hata mesajı ilgili alanın altında | `js/iletisim.js`, 44. satır |
| Başarılı gönderimde geri bildirim | `js/iletisim.js`, 114. satır |

### Güvenli kodlama

| Gereksinim | Nerede |
|---|---|
| Kullanıcı girdisi `textContent` ile yazılır, `innerHTML` hiç kullanılmaz | örnek: `js/iletisim.js`, 114. satır |
| API anahtarı yok | Kullanılan API anahtarsızdır: `js/markalar.js`, 9. satır |

### Kod yönetimi

Düzenli ve anlamlı commit'ler GitHub deposundadır. Klasör yapısı:

```
araba-katalog/
├── index.html, katalog.html, karsilastir.html, markalar.html, iletisim.html
├── data.json          araç verileri
├── css/style.css      tek stil dosyası
├── js/                tema, main, slider, katalog, karsilastir, markalar, iletisim
└── img/               fecspec logosu, slayt görselleri, logos/ (marka logoları), ekran/ (ekran görüntüleri)
```

## Kullanılan veri kaynakları

- **NHTSA vPIC API** (https://vpic.nhtsa.dot.gov/api/): Marka Keşfet sayfasında kullanılır. Ücretsizdir ve anahtar istemez. Kullanılan adres: `GetModelsForMakeYear/make/{marka}/vehicletype/{tür}?format=json`. ABD'de kayıtlı model adlarını verir, motor ve güç gibi teknik değerleri vermez; bu yüzden bu modeller katalogda yer almaz. Servise ulaşılamazsa hata mesajı çıkar, katalogdaki seriler görünmeye devam eder.
- **data.json:** Katalog, Karşılaştır ve Marka Keşfet sayfalarının verisi. Türkiye'de yaygın modellere öncelik verildi. **Değerler temsilidir, resmi veri değildir;** yapay zekâ yardımıyla yaklaşık olarak derlenmiştir.

## Yapay zekâ kullanımı beyanı

Bu projede yapay zekâ araçlarından yararlanıldı. Kodun büyük bölümü Claude tarafından yazıldı. Konu, tasarım kararları, istenen özellikler, deneme ve onay bana aittir.

| Araç | Nerede? | Nasıl? |
|---|---|---|
| Claude (Anthropic) | HTML, CSS ve JavaScript dosyaları | Kod, istek ve geri bildirimlerim doğrultusunda adım adım Claude tarafından yazıldı; sonuçları tarayıcıda deneyip onayladım |
| Claude (Anthropic) | `data.json` | Araç kayıtları ve yaklaşık teknik değerler oluşturuldu |
| Claude (Anthropic) | `README.md` ve ekran görüntüleri | Metin hazırlandı, sayfa görüntüleri alındı |
| Gemini (Google) | `img/hero-*.webp` | Üç slaytın araç görselleri üretildi; yazıların temizlenmesi ve büyütme işlemi Claude ile yapıldı |
| Claude (Anthropic) | `img/logo-*.svg`, `img/favicon.svg` | Verdiğim fecspec logo görseli vektöre (SVG) çevrildi |

Hazır şablon, eğitim videosu veya başka birinin projesi kullanılmadı.

## Diğer kaynaklar

- **Yazı tipi:** Archivo, Google Fonts. Logodaki fecspec yazısı Inter Display harfleriyle çizildi (SIL Open Font License).
- **Marka logoları:** Car Logos Dataset, https://filippofilip95.github.io/car-logos-dataset-web/#/logos (depo: https://github.com/filippofilip95/car-logos-dataset, ayrıntı: `img/logos/README.txt`). Togg logosu bu sette olmadığı için şu haberdeki görselden eklendi: https://egirisim.com/2021/12/18/yerli-mobilite-markasi-togg-yeni-logosunu-duyurdu/ . Logolar ve marka adları ilgili firmaların tescilli markasıdır, yalnızca markayı tanıtmak için kullanılmıştır.

## Yerelde çalıştırma

Veriler `fetch` ile okunduğu için dosyaya çift tıklamak yeterli olmaz. Klasörü VS Code ile açıp `index.html` üzerinde **Open with Live Server** seçeneğini kullanın.

## Ekran görüntüleri

### Ana Sayfa

| Masaüstü | Telefon |
|---|---|
| ![Ana Sayfa sayfasının masaüstü görünümü](img/ekran/ana-sayfa-masaustu.webp) | ![Ana Sayfa sayfasının telefon görünümü](img/ekran/ana-sayfa-telefon.webp) |

### Katalog

| Masaüstü | Telefon |
|---|---|
| ![Katalog sayfasının masaüstü görünümü](img/ekran/katalog-masaustu.webp) | ![Katalog sayfasının telefon görünümü](img/ekran/katalog-telefon.webp) |

### Karşılaştır

| Masaüstü | Telefon |
|---|---|
| ![Karşılaştır sayfasının masaüstü görünümü](img/ekran/karsilastir-masaustu.webp) | ![Karşılaştır sayfasının telefon görünümü](img/ekran/karsilastir-telefon.webp) |

### Marka Keşfet

| Masaüstü | Telefon |
|---|---|
| ![Marka Keşfet sayfasının masaüstü görünümü](img/ekran/marka-kesfet-masaustu.webp) | ![Marka Keşfet sayfasının telefon görünümü](img/ekran/marka-kesfet-telefon.webp) |

### İletişim

| Masaüstü | Telefon |
|---|---|
| ![İletişim sayfasının masaüstü görünümü](img/ekran/iletisim-masaustu.webp) | ![İletişim sayfasının telefon görünümü](img/ekran/iletisim-telefon.webp) |
