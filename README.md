# Mercek RAG Lab

> **English summary.** Mercek RAG Lab is an interactive, Turkish-first learning lab that takes
> Retrieval-Augmented Generation (RAG) systems apart so you can look inside each stage. It runs
> entirely in the browser: no account, no backend, no analytics, no model downloads. Every
> component is labelled either _Simulation_ or _Real algorithm_. Version 0.1 contains **no
> language model and no production tokenizer**. This is an educational product, not a research
> tool. Status: early scaffold (stage 0 of 7).

RAG sistemlerini bileşenlerine ayırıp içine bakmayı sağlayan, Türkçe odaklı, tamamen tarayıcıda
çalışan, hesap ve kurulum gerektirmeyen etkileşimli bir eğitim laboratuvarı.

Bu bir araştırma aracı değil, bir **eğitim ürünüdür**.

> **Durum:** Aşama 0 (iskelet). Uygulama kabuğu, tasarım sistemi, temalar ve yayın hattı hazır.
> Dersler ve laboratuvar henüz yok; arayüzde “hazırlanıyor” olarak işaretli ve tıklanamıyorlar.

## v0.1’de olmayanlar

- **Gerçek bir dil modeli yok.** Yanıt üretilmez; laboratuvar getirme (retrieval) aşamasını
  inceler.
- **Üretim tokenizer’ı yok.** Laboratuvardaki tokenizer’lar (kelime, karakter, küçük BPE),
  algoritmaların küçük bir örnek metin üzerinde çalışan eğitim amaçlı uygulamalarıdır ve
  “Simülasyon” olarak etiketlenir.

## Dürüstlük ilkeleri

- Arayüzdeki her özellik gerçekten çalışır. Hazır olmayan bölümler açıkça “hazırlanıyor” olarak
  gösterilir.
- Her bileşenin üzerinde bir etiket bulunur:
  - **Gerçek algoritma:** Algoritmanın standart tanımına uygun, eksiksiz uygulaması. Sonuçlar
    gerçekten hesaplanır.
  - **Simülasyon:** Üretimde kullanılan bir bileşenin eğitim amaçlı, küçültülmüş karşılığı.
    Hesaplar gerçekten yapılır, ama üretimdeki bileşenle aynı sonucu vermez.
- Uydurma metrik, sahte kullanıcı yorumu ya da sahte sayaç yoktur. Gösterilen tüm sayılar o anda
  hesaplanır.

## Veriler ve gizlilik

- Hesap, sunucu, analitik, izleyici ya da dış servis çağrısı yoktur.
- Yazı tipleri uygulamayla birlikte paketlenir; Google Fonts gibi bir CDN kullanılmaz.
- Tema tercihi ve (ileride) ders ilerlemesi yalnızca tarayıcının `localStorage` alanında tutulur.
  Tarayıcı verileri silindiğinde bunlar da silinir.

## Geliştirme

Gereksinim: Node.js 22.12 veya üstü (`.nvmrc`), npm.

```bash
npm install        # bağımlılıkları kur
npm run dev        # geliştirme sunucusu (http://localhost:5173)
npm run typecheck  # TypeScript denetimi
npm test           # Vitest birim testleri
npm run build      # üretim derlemesi (dist/)
npm run preview    # derlenmiş sürümü yerelde sun (http://localhost:4173)
npm run check      # typecheck + test + build
```

### Teknik temel

Vite, React, TypeScript, Tailwind CSS, Radix UI (erişilebilir bileşenler), Motion (animasyon),
Vitest (test). Backend yoktur. Yönlendirme hash tabanlıdır (`#/learn`), bu yüzden GitHub Pages
gibi statik barındırmada sunucu ayarı gerekmez.

### Klasör yapısı (şimdilik)

```text
src/
  app/        uygulama kabuğu, gezinme kaydı, rota tablosu
  design/     WCAG kontrast hesabı ve renk jetonu kataloğu
  lib/        hash yönlendirici, tema, güvenli localStorage, medya sorgusu
  pages/      sayfalar (genel bakış, tasarım sistemi, bulunamadı)
  styles/     tasarım jetonları (tokens.css) ve Tailwind eşlemesi (index.css)
  ui/         temel bileşenler (düğme, çekmece, etiket, tema seçici, hareket)
```

Çekirdek RAG arayüzleri (`src/core`: Loader, Chunker, Tokenizer, Retriever, Reranker, Evaluator,
DiagnosisRule) sonraki aşamada eklenecek.

### Tasarım sistemi

- Renkler `src/styles/tokens.css` içinde açık ve koyu tema için tanımlıdır. Tailwind’in varsayılan
  paleti kapatılmıştır; yalnızca anlamsal jetonlar (`bg-canvas`, `text-ink`, `border-line` …)
  kullanılabilir.
- Tek vurgu rengi vardır. Durum renkleri (başarılı/uyarı/hata) yalnızca hata teşhisi için
  ayrılmıştır.
- İzin verilen her renk çifti WCAG AA için **test edilir** (`src/design/tokens.test.ts`): bir renk
  değişikliği kontrastı bozarsa testler başarısız olur.
- Uygulamadaki `#/design-system` sayfası jetonları o anki temadan canlı okuyup kontrastı hesaplar.

### Erişilebilirlik ve hareket

- Tam klavye erişimi, görünür odak halkası, “Ana içeriğe geç” bağlantısı, sayfa değişiminde
  odağın içeriğe taşınması, ekran okuyucu etiketleri.
- İşletim sistemindeki “hareketi azalt” ayarı açıkken CSS animasyonları kapanır, Motion
  bileşenleri yer değiştirme animasyonu yapmaz.

## Yayın

Her gönderimde ve pull request’te GitHub Actions; tip denetimi, testler ve derlemeyi çalıştırır
(`.github/workflows/ci.yml`).

GitHub Pages’e yayın isteğe bağlıdır ve şu an **kapalıdır**. Açmak için:

1. **Settings → Pages → Build and deployment → Source: GitHub Actions**
2. **Settings → Secrets and variables → Actions → Variables** altında `PAGES_ENABLED` değişkenini
   `true` olarak ekleyin.

Bundan sonra `main` dalına yapılan her gönderim `dist/` klasörünü Pages’e yayınlar.

## Aşamalar

| Aşama | Kapsam                                                                    | Durum        |
| ----- | ------------------------------------------------------------------------- | ------------ |
| 0     | İskelet: kurulum, tasarım jetonları, temalar, üç panelli kabuk, CI, Pages | Tamamlandı   |
| 1     | Veri ve sözleşmeler: örnek kaynaklar, 30 soruluk değerlendirme seti, tipler | Planlandı    |
| 2     | Çekirdek: tokenizer’lar, normalizasyon, parçalayıcılar, BM25, metrikler   | Planlandı    |
| 3     | Pipeline trace ve hata teşhisi                                            | Planlandı    |
| 4     | Laboratuvar arayüzü, kanıt paneli, yan yana deney, dışa aktarma, paylaşım | Planlandı    |
| 5     | Türkçe katmanı görünümleri, 2 ders modülü, kavram haritası                | Planlandı    |
| 6     | Landing page, cilalama, erişilebilirlik ve Lighthouse kontrolü            | Planlandı    |
| 7     | Dokümantasyon, değerlendirme sonuçları, v0.1 sürümü                        | Planlandı    |

## Yol haritası (v0.1 kapsamı dışında)

Aşağıdakiler v0.1’de **yoktur** ve bilerek kapsam dışında bırakılmıştır:

- Embedding tabanlı (vektör) arama
- Hibrit arama
- Yeniden sıralama (reranker yalnızca arayüz olarak tanımlanacak)
- Yanıt üretimi ve LLM entegrasyonu
- PDF, Word ve web sayfası ayrıştırma
- E-posta ve bulut bağlayıcıları
- Hesap sistemi ve backend

## Lisans

MIT. Lisans dosyası v0.1 sürümüyle eklenecek.
