<div align="center">

# Mercek RAG Lab

**RAG sistemlerini parça parça açıp içine bakmayı sağlayan, Türkçe odaklı etkileşimli eğitim laboratuvarı.**

[![CI](https://github.com/Cavitbatusoylu/mercek-rag-lab/actions/workflows/ci.yml/badge.svg)](https://github.com/Cavitbatusoylu/mercek-rag-lab/actions/workflows/ci.yml)
![Sürüm](https://img.shields.io/badge/s%C3%BCr%C3%BCm-v0.1.0-0f766e)
![Node](https://img.shields.io/badge/node-%E2%89%A522.12-339933?logo=node.js&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178c6?logo=typescript&logoColor=white)
[![Lisans: MIT](https://img.shields.io/badge/lisans-MIT-blue)](LICENSE)

[Hızlı başlangıç](#hızlı-başlangıç) ·
[Özellikler](#özellikler) ·
[Sonuçlar](#değerlendirme-sonuçları) ·
[Mimari](docs/architecture.md) ·
[Sürüm notları](CHANGELOG.md)

![Mercek RAG Lab tanıtım sayfası](docs/screenshots/01-tanitim-acik.png)

</div>

> **English summary.** Mercek RAG Lab is an interactive, Turkish-first learning lab that takes
> Retrieval-Augmented Generation (RAG) systems apart so you can look inside each stage. It runs
> entirely in the browser: no account, no backend, no analytics, no model downloads. Every
> component is labelled either _Simulation_ or _Real algorithm_, and every number on screen is
> computed live. Version 0.1 contains **no language model and no production tokenizer**; it
> focuses on retrieval. This is an educational product, not a research tool. Evaluation results:
> [`docs/evaluation.md`](docs/evaluation.md) · Architecture: [`docs/architecture.md`](docs/architecture.md).

## Neden Mercek?

RAG sistemleri çoğu zaman kara kutu gibi kullanılır: bir soru girer, bir cevap çıkar, aradaki
her şey görünmez. Mercek bu aradaki adımları görünür kılar. Bir sorunun kaynaklardan nasıl
yüklendiğini, nasıl parçalandığını, BM25’in hangi terimlere ne kadar puan verdiğini, doğru
kanıtın neden bulunduğunu ya da neden kaçırıldığını **aşama aşama** gösterir. Bunu Türkçenin
kendine özgü sorunlarıyla (ekler, I/İ dönüşümü, aksanlar) birlikte yapar.

- **Tamamen tarayıcıda:** kurulum, hesap, sunucu ve model indirme yok.
- **Dürüst:** her bileşen _Gerçek algoritma_ ya da _Simülasyon_ olarak etiketlidir. Ekrandaki
  her sayı o anda hesaplanır.
- **Ölçülebilir:** 30 soruluk, kanıt aralıkları karakter düzeyinde işaretlenmiş bir
  değerlendirme seti ve koddan üretilen, testlerle güncel tutulan bir değerlendirme raporu.
- **Türkçe öncelikli:** arayüz, dersler ve analiz katmanı Türkçe için tasarlandı.

## Özellikler

| Bölüm | Adres | Ne sunar? |
| --- | --- | --- |
| **Tanıtım** | `#/` | Sayfa açılırken gerçekten çalışan canlı bir örnek: sorgu terimleri, ilk sonuçlar, metrikler, teşhis |
| **Proje alanı** | `#/lab/workspace` | Kendi belgelerinle (.txt, .md, .csv) küçük bir RAG projesi: solda girdi, ortada her aşamanın ayrıntısı, sağda sonuçlar, istem ve dışa aktarma |
| **Boru hattı** | `#/lab/pipeline` | Bir soruyu yükleme → parçalama → getirim → sıralama → değerlendirme boyunca izleme; skorlar, terim katkıları, hata teşhisi |
| **Yan yana deney** | `#/lab/compare` | İki yapılandırmayı aynı soruda ve tüm sette karşılaştırma; JSON ve Markdown dışa aktarma |
| **Türkçe katmanı** | `#/lab/turkish` | Tokenizer doğurganlığı, I/İ tuzağı, ek kırpma ve aksan katlamanın BM25’e etkisi |
| **Dersler** | `#/learn/what-is-rag`, `#/learn/tokens` | Açıklama, çalışan örnek, cevapları hesaplanan alıştırmalar, ilerleme takibi |
| **Kavram haritası** | `#/learn/concept-map` | Klavyeyle gezilebilir, kavramları uygulamadaki yerlerine bağlayan harita |
| **Tasarım sistemi** | `#/design-system` | Renk jetonları ve canlı WCAG kontrast hesabı |

Laboratuvarın tüm durumu adres çubuğunda tutulur: bir bağlantıyı kopyalamak, aynı deneyi aynı
ayarlarla paylaşmak demektir.

### Ekran görüntüleri

| Boru hattı | Yan yana deney |
| --- | --- |
| ![Boru hattı, getirim aşaması](docs/screenshots/05-boru-hatti.png) | ![Yan yana deney, koyu tema](docs/screenshots/06-yan-yana-deney.png) |
| **Türkçe katmanı** | **Kavram haritası** |
| ![Türkçe katmanı](docs/screenshots/07-turkce-katmani.png) | ![Kavram haritası](docs/screenshots/08-kavram-haritasi.png) |

Diğerleri (koyu tema, mobil, ders sayfası): [`docs/screenshots/`](docs/screenshots/).

## Hızlı başlangıç

Gereksinim: **Node.js 22.12 veya üstü** (`.nvmrc`) ve npm.

```bash
git clone https://github.com/Cavitbatusoylu/mercek-rag-lab.git
cd mercek-rag-lab
npm install
npm run dev        # http://localhost:5173
```

Derlenmiş sürümü denemek için `npm run build && npm run preview` (http://localhost:4173).
Her sürümde derlenmiş site, GitHub sürüm sayfasına `.tar.gz` olarak da eklenir; herhangi bir
statik sunucuyla açılabilir.

## Nasıl çalışır?

```mermaid
flowchart LR
  A[Yükleme<br/>TXT · MD · CSV] --> B[Parçalama<br/>sabit · yapısal]
  B --> C[Dizinleme]
  C --> D[Getirim<br/>BM25]
  D --> E[Sıralama<br/>top-k · yeterli bilgi yok]
  E --> F[Değerlendirme<br/>Recall · MRR · nDCG]
  F --> G[Hata teşhisi]
```

1. **Yükleme ve parçalama:** düz metin, Markdown ve CSV kaynakları kanonik metne çevrilir ve
   sabit boyutlu ya da yapısal (başlık tabanlı) parçalara ayrılır. Her parça kaynaktaki
   karakter aralığını bilir.
2. **Getirim:** sıfırdan yazılmış BM25; Türkçe küçük harf, aksan katlama ve heuristik ek kırpma
   seçenekleriyle.
3. **Sıralama:** ilk k sonuç sunulur. En iyi skor eşiğin altındaysa sistem
   **“yeterli bilgi yok”** der.
4. **Değerlendirme:** Recall@k, MRR ve nDCG@k, parçaların kanıt aralıklarını ne kadar
   kapsadığına göre hesaplanır.
5. **Hata teşhisi:** her kanıt için kural tabanlı tek bir neden verilir: _kesilmiş kanıt_,
   _getirilmemiş_, _gereksiz “yeterli bilgi yok”_, _sıralamada düşmüş_ ya da _bulundu_.

Her aşamanın girdisi, çıktısı, parametreleri ve süresi bir trace nesnesine yazılır; laboratuvar
bu trace’i gösterir. Ayrıntılar: [`docs/architecture.md`](docs/architecture.md).

## Değerlendirme sonuçları

Arıcılık konulu üç özgün kaynak üzerinde, 30 soruluk set (25 cevaplanabilir, 29 kanıt aralığı,
5 cevapsız):

| Yapılandırma | Recall@k | MRR | nDCG@k | Bulunan kanıt |
| --- | ---: | ---: | ---: | ---: |
| Sabit boyut (varsayılan) | 0,820 | 0,655 | 0,688 | 24 / 29 |
| Sabit boyut + ek kırpma | 0,920 | 0,747 | 0,783 | 26 / 29 |
| Yapısal | 0,860 | 0,807 | 0,811 | 25 / 29 |
| Yapısal + ek kırpma | 0,900 | 0,847 | 0,845 | 25 / 29 |
| Yapısal + ek kırpma + aksan katlama | **0,920** | **0,860** | **0,861** | **26 / 29** |
| Yapısal + JavaScript küçük harf | 0,860 | 0,807 | 0,814 | 25 / 29 |

**Öne çıkanlar:**

- Yapısal parçalama MRR’ı belirgin biçimde artırıyor (0,655 → 0,807).
- Ek kırpma, ekli ve farklı ifadeli sorularda kazandırırken tablo ve çok kanıtlı sorularda
  kaybettiriyor.
- Hiçbir yapılandırmada “yeterli bilgi yok” eşiği cevapsız soruları cevaplanabilirlerden tam
  ayıramıyor. Basit bir skor eşiğinin sınırı, laboratuvarda açıkça görülebiliyor.

Set bilerek küçüktür. Bu farklar genelleme için değil, neyin neyi değiştirdiğini görmek içindir.
Soru soru sonuçlar ve etiket kırılımları [`docs/evaluation.md`](docs/evaluation.md) dosyasında.
Rapor koddan üretilir ve bir test onu güncel tutar.

## İlkeler

**Dürüstlük**

- Arayüzdeki her özellik gerçekten çalışır; uydurma metrik, sahte yorum ya da sahte sayaç yoktur.
- **Gerçek algoritma:** standart tanıma uygun, eksiksiz uygulama.
- **Simülasyon:** üretimdeki bir bileşenin eğitim amaçlı, küçültülmüş karşılığı. Hesaplar
  gerçekten yapılır ama üretimdeki bileşenle aynı sonucu vermez.

**Gizlilik**

- Sunucu, hesap, analitik, izleyici ya da dış servis çağrısı yoktur. Yazı tipleri de
  uygulamayla birlikte paketlenir.
- Yalnızca tema tercihi (`mercek:v1:theme`), ders ilerlemesi (`mercek:v1:progress`) ve proje
  alanındaki belgeler, sorular ve ayarlar (`mercek:v1:workspace`) tarayıcının `localStorage`
  alanında tutulur ve arayüzden silinebilir. Eklediğin belgeler hiçbir yere yüklenmez.
- Laboratuvar ayarları yalnızca adres çubuğundaki bağlantıda durur. Dışa aktarılan dosyalar
  tarayıcıda oluşturulur.

**Erişilebilirlik**

- axe-core denetiminde on rotanın tamamı, iki temada, masaüstü ve mobil genişlikte ihlalsiz.
- Lighthouse: erişilebilirlik, en iyi uygulamalar ve SEO 100; masaüstü performansı 100.
- Tam klavye erişimi. “Hareketi azalt” ayarı her yerde geçerlidir. Her renk çifti WCAG AA
  için testlidir.

## v0.1 kapsamı ve sınırlılıklar

- **Dil modeli yok.** Yanıt üretilmez; laboratuvar getirme (retrieval) aşamasını inceler.
  “RAG nedir?” dersinde dil modeline gidecek istem kurulur ama hiçbir yere gönderilmez.
- **Üretim tokenizer’ı yok.** Kelime, karakter ve küçük BPE tokenizer’ları örnek belgeler
  üzerinde eğitilen eğitim amaçlı uygulamalardır (_Simülasyon_) ve getirimde kullanılmaz.
- **Ek kırpma heuristiktir**, tam morfolojik analiz değildir. Örneğin “kovanında” sözcüğü
  “kov”a iner.
- Veri kümesi küçüktür; kooperatif ve kovan kayıtları **kurgusaldır**.

Diğer bilinen sınırlılıklar: [`docs/architecture.md`](docs/architecture.md#bilinen-sınırlılıklar).

## Teknoloji

[Vite](https://vite.dev) · [React 19](https://react.dev) · TypeScript · [Tailwind CSS 4](https://tailwindcss.com) ·
[Radix UI](https://www.radix-ui.com) · [Motion](https://motion.dev) · [Vitest](https://vitest.dev)

Backend yoktur. Yönlendirme hash tabanlıdır (`#/lab/pipeline`), bu yüzden GitHub Pages gibi
statik barındırmada sunucu ayarı gerekmez. Laboratuvar kodu ayrı bir paket olarak sonradan
yüklenir; ilk yükte JavaScript 113 KB’tır (gzip).

```text
src/
  core/    sözleşmeler, yükleyiciler, parçalayıcılar, tokenizer’lar, BM25, metrikler, pipeline
  data/    örnek kaynaklar ve değerlendirme seti
  lab/     laboratuvar mantığı ve arayüzü
  workspace/ proje alanı: kullanıcı belgeleri, saklama, çalıştırma ve üç sütunlu arayüz
  learn/   dersler ve kavram haritası
  pages/   tanıtım ve diğer sayfalar
  design/  kontrast hesabı ve renk jetonu kataloğu
```

## Geliştirme

| Komut | Ne yapar? |
| --- | --- |
| `npm run dev` | Geliştirme sunucusu (http://localhost:5173) |
| `npm run check` | Tip denetimi + testler + derleme |
| `npm run typecheck` | TypeScript denetimi |
| `npm test` | Vitest birim testleri |
| `npm run build` / `npm run preview` | Üretim derlemesi (`dist/`) ve yerel önizleme |
| `npm run eval:sync` / `eval:check` | Değerlendirme setindeki karakter aralıklarını alıntılardan hesapla / denetle |
| `npm run eval:report` / `eval:report:check` | `docs/evaluation.md` dosyasını koddan üret / denetle |

Yeni bir bileşen (yükleyici, parçalayıcı, getirici, metrik, teşhis kuralı) eklemek için ilgili
arayüzü `src/core/components.ts`’ten uygulayıp `src/core/defaults.ts` içindeki kayda eklemek
yeterlidir. Ayar formları bileşenin parametre tanımlarından otomatik üretilir.

### Sürekli entegrasyon ve sürüm

- Her gönderimde ve pull request’te GitHub Actions tip denetimini, testleri ve derlemeyi
  çalıştırır (`.github/workflows/ci.yml`).
- `vX.Y.Z` etiketi gönderildiğinde `.github/workflows/release.yml` etiketin `package.json` ve
  `CHANGELOG.md` ile uyuştuğunu denetler, tüm denetimleri yeniden çalıştırır ve derlenmiş siteyi
  ekleyerek bir GitHub sürümü oluşturur.
- Yeni sürüm için `package.json` ve `src/app/version.ts` içindeki sürümü artırın,
  `CHANGELOG.md`’ye bölüm ekleyin, sonra `git tag -a vX.Y.Z -m "…" && git push origin vX.Y.Z`.
- GitHub Pages yayını isteğe bağlıdır ve şu an kapalıdır. Açmak için **Settings → Pages →
  Source: GitHub Actions** seçin ve `PAGES_ENABLED` depo değişkenini `true` yapın.

## Yol haritası

v0.1’de bilerek **olmayan**, sonraki sürümler için düşünülenler:

- [ ] Embedding tabanlı (vektör) arama ve hibrit arama
- [ ] Yeniden sıralama (reranker arayüzü hazır)
- [ ] Yanıt üretimi ve dil modeli entegrasyonu
- [ ] PDF, Word ve web sayfası ayrıştırma

Hesap sistemi, backend ve bulut bağlayıcıları kapsam dışıdır.

## Lisans

[MIT](LICENSE) © Cavit Batu Soylu
