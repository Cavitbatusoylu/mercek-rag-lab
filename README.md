<div align="center">

# Mercek RAG Lab

**RAG sistemlerini parça parça açıp içine bakmayı sağlayan, Türkçe odaklı etkileşimli eğitim laboratuvarı.**

[![CI](https://github.com/Cavitbatusoylu/mercek-rag-lab/actions/workflows/ci.yml/badge.svg)](https://github.com/Cavitbatusoylu/mercek-rag-lab/actions/workflows/ci.yml)
![Sürüm](https://img.shields.io/badge/s%C3%BCr%C3%BCm-v1.0.0-0f766e)
![Testler](https://img.shields.io/badge/testler-543%20ge%C3%A7iyor-2ea44f)
![Node](https://img.shields.io/badge/node-%E2%89%A522.12-339933?logo=node.js&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178c6?logo=typescript&logoColor=white)
[![Lisans: MIT](https://img.shields.io/badge/lisans-MIT-blue)](LICENSE)

[Canlı sürüm](https://mercek-rag-lab.vercel.app) ·
[Hızlı başlangıç](#hızlı-başlangıç) ·
[Özellikler](#özellikler) ·
[Sonuçlar](#değerlendirme-sonuçları) ·
[Mimari](docs/architecture.md) ·
[Sürüm notları](CHANGELOG.md)

![Mercek RAG Lab tanıtım sayfası](docs/screenshots/01-tanitim-acik.png)

</div>

> **English summary.** Mercek RAG Lab is an interactive, Turkish-first learning lab that takes
> Retrieval-Augmented Generation (RAG) apart so you can inspect every stage: loading, chunking,
> retrieval (BM25, TF-IDF, LSA dense vectors, hybrid RRF), reranking, the top-k / abstention
> decision, answer generation and evaluation. Answers are built by an extractive generator that
> only quotes sentences from the retrieved chunks and cites them, so it cannot state anything the
> sources do not say. Bring your own TXT, Markdown, CSV, HTML, Word or PDF files. Everything runs
> in the browser: no account, no backend, no analytics, no model downloads. Every component is
> labelled _Simulation_ or _Real algorithm_, and every number on screen is computed live.
> Results: [`docs/evaluation.md`](docs/evaluation.md) · Architecture:
> [`docs/architecture.md`](docs/architecture.md).

## İçindekiler

- [Neden Mercek?](#neden-mercek)
- [Özellikler](#özellikler)
- [Hızlı başlangıç](#hızlı-başlangıç)
- [Nasıl çalışır?](#nasıl-çalışır)
- [Değerlendirme sonuçları](#değerlendirme-sonuçları)
- [İlkeler](#i̇lkeler)
- [Bilinen sınırlılıklar](#bilinen-sınırlılıklar)
- [Geliştirme](#geliştirme)
- [Lisans](#lisans)

## Neden Mercek?

RAG sistemleri çoğu zaman kara kutu gibi kullanılır: bir soru girer, bir cevap çıkar, aradaki her
şey görünmez. Mercek bu aradaki adımları görünür kılar. Bir belgenin nasıl okunup parçalandığını,
getiricinin hangi parçaya neden yüksek skor verdiğini, doğru kanıtın neden bulunduğunu ya da
kaçırıldığını ve cevabın hangi cümleye dayandığını **aşama aşama** gösterir. Bunu Türkçenin kendine
özgü sorunlarıyla (ekler, I/İ dönüşümü, aksanlar) birlikte yapar.

| | |
| --- | --- |
| **Tamamen tarayıcıda** | Kurulum, hesap, sunucu ve model indirme yok. Belgelerin hiçbir yere yüklenmez. |
| **Dürüst** | Her bileşen _Gerçek algoritma_ ya da _Simülasyon_ olarak etiketlidir; ekrandaki her sayı o anda hesaplanır. |
| **Uydurmayan cevaplar** | Cevap yalnızca bulunan parçaların cümlelerinden kurulur ve her cümle kaynağını gösterir; destek yoksa sistem “yeterli bilgi yok” der. |
| **Ölçülebilir** | Kanıt aralıkları karakter düzeyinde işaretli 30 soruluk set; koddan üretilen ve testlerle güncel tutulan rapor. |
| **Türkçe öncelikli** | Arayüz, dersler ve analiz katmanı Türkçe için tasarlandı. |

## Özellikler

| Bölüm | Adres | Ne sunar? |
| --- | --- | --- |
| **Proje alanı** | `#/lab/workspace` | Kendi belgelerinle (TXT, Markdown, CSV, HTML, Word, PDF) küçük bir RAG projesi: girdi, her aşamanın ayrıntısı, kaynak numaralı cevap, istem önizlemesi, JSON/Markdown dışa aktarma |
| **Boru hattı** | `#/lab/pipeline` | Bir soruyu yükleme → parçalama → getirim → sıralama → yanıt üretimi → değerlendirme boyunca izleme; skorlar, terim katkıları, yeniden sıralama, cevap, metrikler, hata teşhisi |
| **Yan yana deney** | `#/lab/compare` | İki yapılandırmayı aynı soruda ve tüm sette karşılaştırma; iki tarafın cevabı; JSON ve Markdown dışa aktarma |
| **Türkçe katmanı** | `#/lab/turkish` | Tokenizer doğurganlığı, I/İ tuzağı, ek kırpma ve aksan katlamanın getirime etkisi |
| **Dersler** | `#/learn/what-is-rag`, `#/learn/tokens` | Açıklama, çalışan örnek (getirim → istem → cevap), cevapları hesaplanan alıştırmalar, ilerleme takibi |
| **Kavram haritası** | `#/learn/concept-map` | Klavyeyle gezilebilir, kavramları uygulamadaki yerlerine bağlayan harita |
| **Tanıtım** | `#/` | Sayfa açılırken gerçekten çalışan canlı örnek ve altı aşamalık yolculuk |
| **Tasarım sistemi** | `#/design-system` | Renk jetonları ve canlı WCAG kontrast hesabı |

Laboratuvarın tüm durumu adres çubuğunda tutulur: bir bağlantıyı kopyalamak, aynı deneyi aynı
ayarlarla paylaşmak demektir. Uygulama telefona kurulabilir ve bir kez açıldıktan sonra çevrimdışı
da çalışır.

### Ekran görüntüleri

| Boru hattı | Yan yana deney |
| --- | --- |
| ![Boru hattı, getirim aşaması](docs/screenshots/05-boru-hatti.png) | ![Yan yana deney, koyu tema](docs/screenshots/06-yan-yana-deney.png) |
| **Türkçe katmanı** | **Kavram haritası** |
| ![Türkçe katmanı](docs/screenshots/07-turkce-katmani.png) | ![Kavram haritası](docs/screenshots/08-kavram-haritasi.png) |

Diğerleri (koyu tema, mobil, ders sayfası): [`docs/screenshots/`](docs/screenshots/).

## Hızlı başlangıç

Doğrudan denemek için: **[mercek-rag-lab.vercel.app](https://mercek-rag-lab.vercel.app)**.

Yerelde çalıştırmak için **Node.js 22.12 veya üstü** (`.nvmrc`) ve npm gerekir:

```bash
git clone https://github.com/Cavitbatusoylu/mercek-rag-lab.git
cd mercek-rag-lab
npm install
npm run dev        # http://localhost:5173
```

Üretim derlemesini denemek için `npm run build && npm run preview` (http://localhost:4173).
Çıktı (`dist/`) tamamen statiktir; herhangi bir statik sunucuda çalışır.

**İlk beş dakika için öneri:**

1. **Proje alanı**nda “Örnek projeyi yükle”ye bas ve “Ana arı günde kaç yumurta bırakır?” diye sor.
   Cevabı, cümlenin geldiği parçayı ve her aşamanın ayrıntısını gör.
2. Ayarlardan getiriciyi **LSA** ya da **Hibrit** yap, yeniden sıralamayı aç; sonucun nasıl
   değiştiğine bak.
3. **Boru hattı**nda cevabı kaynaklarda olmayan bir soru seç (ör. “Yıllık aidat kredi kartıyla
   ödenebilir mi?”) ve sistemin neden “yeterli bilgi yok” dediğini incele.

## Nasıl çalışır?

```mermaid
flowchart LR
  A["Yükleme<br/>TXT · MD · CSV · HTML · DOCX · PDF"] --> B["Parçalama<br/>sabit · yapısal"]
  B --> C[Dizinleme]
  C --> D["Getirim<br/>BM25 · TF-IDF · LSA · hibrit"]
  D --> R["Yeniden sıralama<br/>terim yakınlığı"]
  R --> E["Sıralama<br/>top-k · yeterli bilgi yok"]
  E --> G["Yanıt üretimi<br/>alıntı + kaynak no"]
  G --> F["Değerlendirme<br/>metrikler · teşhis · cevap denetimi"]
```

| Aşama | Bileşenler | Etiket |
| --- | --- | --- |
| Yükleme | Düz metin, Markdown, CSV (RFC 4180); HTML, Word ve PDF metne çevrilir | Gerçek algoritma |
| Parçalama | Sabit boyut + örtüşme; yapısal (başlık, paragraf, CSV satır grubu) | Gerçek algoritma |
| Getirim | **BM25**; **TF-IDF** kosinüs; **LSA** yoğun vektör (belgelerden öğrenilen embedding’ler); **hibrit** BM25 + LSA, Karşılıklı Sıra Birleştirme | Gerçek algoritma |
| Yeniden sıralama | Yok (varsayılan) ya da **terim yakınlığı** | Simülasyon |
| Sıralama | İlk k sonuç; en iyi skor eşiğin altındaysa **“yeterli bilgi yok”** | Boru hattı mantığı |
| Yanıt üretimi | **Alıntılayan üretici**: en iyi destekleyen cümleler, `[n]` kaynak numarasıyla | Simülasyon |
| Değerlendirme | Recall@k, MRR, nDCG@k; kanıt başına hata teşhisi; cevap denetimi | Gerçek algoritma |

Her aşamanın girdisi, çıktısı, parametreleri ve ölçülen süresi bir trace nesnesine yazılır;
arayüz bu trace’i gösterir. **Yanıt üretici bir dil modeli değildir:** yeni cümle yazmaz,
yalnızca sunulan parçalardaki cümleleri seçip alıntılar. Bir dil modeline gidecek istem de
aynı parçalardan kurulup gösterilir ama hiçbir yere gönderilmez. Ayrıntılar:
[`docs/architecture.md`](docs/architecture.md).

## Değerlendirme sonuçları

Arıcılık konulu üç özgün kaynak üzerinde 30 soru: 25’i cevaplanabilir (29 kanıt aralığı), 5’i
cevapsız. Seçilmiş yapılandırmalar (tamamı ve soru soru sonuçlar
[`docs/evaluation.md`](docs/evaluation.md) dosyasında):

**Getirim**

| Yapılandırma | Recall@k | MRR | nDCG@k | Bulunan kanıt |
| --- | ---: | ---: | ---: | ---: |
| Sabit boyut + BM25 (varsayılan) | 0,820 | 0,655 | 0,688 | 24 / 29 |
| Yapısal + BM25 | 0,860 | 0,807 | 0,811 | 25 / 29 |
| Yapısal + BM25 + ek kırpma + aksan katlama | **0,920** | **0,860** | **0,861** | **26 / 29** |
| Yapısal + TF-IDF | 0,900 | 0,849 | 0,854 | 26 / 29 |
| Yapısal + LSA | 0,900 | 0,852 | 0,856 | 26 / 29 |
| Yapısal + hibrit (BM25 + LSA) | 0,900 | 0,853 | 0,856 | 26 / 29 |

**Yanıt üretimi** (soru başına)

| Yapılandırma | Kanıta dayalı | Kısmen | Kanıt dışı | Gereksiz susma | Doğru susma (5 cevapsız soru) | Uydurma riski |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Sabit boyut + BM25 (varsayılan) | 14 | 2 | 3 | 6 | 5 | 0 |
| Yapısal + BM25 + ek kırpma | 16 | 2 | 3 | 4 | 3 | 2 |
| Yapısal + hibrit (BM25 + LSA) | 15 | 2 | 4 | 4 | 4 | 1 |

**Öne çıkanlar**

- Yapısal parçalama MRR’ı belirgin biçimde artırır (0,655 → 0,807).
- TF-IDF, LSA ve hibrit, varsayılan BM25’e göre daha fazla kanıt bulur; bu küçük derlemde
  aralarındaki fark küçüktür, çünkü LSA’nın öğrenebileceği eş-geçme bilgisi sınırlıdır.
- Skor eşiği tek başına cevapsız soruları ayıramaz (varsayılan ayarlarda 5 cevapsız sorunun
  4’ünde parça sunulur). Yanıt üreticinin cümle desteği eşiği ikinci bir güvenlik ağıdır:
  aynı ayarlarda 5 sorunun 5’inde de “yeterli bilgi yok” der.
- Ek kırpma daha çok kanıt bulur ama cevapsız sorularda daha kolay “cevap verir”: hatırlama ile
  temkin arasındaki ödünleşim burada açıkça görülür.

Set bilerek küçüktür; bu farklar genelleme için değil, neyin neyi değiştirdiğini görmek içindir.
Rapor koddan üretilir (`npm run eval:report`) ve bir test, yayımlanan sayıların kodun
hesapladığıyla birebir aynı olduğunu denetler.

## İlkeler

**Dürüstlük**

- Arayüzdeki her özellik gerçekten çalışır; uydurma metrik, sahte yorum ya da sahte sayaç yoktur.
- **Gerçek algoritma:** standart tanıma uygun, eksiksiz uygulama.
- **Simülasyon:** üretimdeki bir bileşenin eğitim amaçlı, küçültülmüş karşılığı. Hesaplar
  gerçekten yapılır ama üretimdeki bileşenle aynı sonucu vermez (tokenizer’lar, yakınlık
  yeniden sıralayıcısı, alıntılayan yanıt üretici).
- Doğru kanıtın bilinmediği yerde (proje alanı, serbest soru) metrik gösterilmez.

**Gizlilik**

- Sunucu, hesap, analitik, izleyici ya da dış servis çağrısı yoktur. Yazı tipleri ve PDF okuyucu
  uygulamayla birlikte paketlenir.
- Yalnızca tema tercihi (`mercek:v1:theme`), ders ilerlemesi (`mercek:v1:progress`) ve proje
  alanındaki belgeler, sorular ve ayarlar (`mercek:v1:workspace`) tarayıcının `localStorage`
  alanında tutulur ve arayüzden silinebilir.
- Laboratuvar ayarları yalnızca adres çubuğundaki bağlantıda durur. Dışa aktarılan dosyalar
  tarayıcıda oluşturulur.

**Erişilebilirlik**

- v0.1.0 denetiminde axe-core ile on rotanın tamamı, iki temada, masaüstü ve mobil genişlikte
  ihlalsiz; Lighthouse erişilebilirlik, en iyi uygulamalar ve SEO 100.
- Tam klavye erişimi; “hareketi azalt” ayarı her yerde geçerlidir; her renk çifti WCAG AA için
  testlidir.

## Bilinen sınırlılıklar

- **Yanıt üretici çıkarımsaldır.** Cümleleri birleştirmez, yeniden yazmaz, sayı hesaplamaz;
  kanıt cümlesini bulur ama soruyu her zaman tam bir cümleyle cevaplamaz.
- **LSA vektörleri yalnızca eklenen belgelerden öğrenilir.** Önceden eğitilmiş bir embedding
  modeli kadar anlam bilgisi taşımaz; küçük derlemlerde TF-IDF’e yaklaşır.
- **Üretim tokenizer’ı yok.** Kelime, karakter ve küçük BPE tokenizer’ları örnek belgeler
  üzerinde eğitilen eğitim amaçlı uygulamalardır ve getirimde kullanılmaz.
- **Ek kırpma heuristiktir**, tam morfolojik analiz değildir (ör. “kovanında” → “kov”).
- PDF’lerden yalnızca seçilebilir metin çıkarılır; taranmış belgelerde metin tanıma (OCR) yoktur.
  Eski `.doc` biçimi desteklenmez.
- Veri kümesi küçüktür; kooperatif ve kovan kayıtları **kurgusaldır**.
- Hesap sistemi, sunucu ve bulut bağlayıcıları bilinçli olarak kapsam dışıdır.

Ayrıntılı liste: [`docs/architecture.md`](docs/architecture.md#bilinen-sınırlılıklar).

## Geliştirme

**Teknoloji:** [Vite](https://vite.dev) · [React 19](https://react.dev) · TypeScript (strict) ·
[Tailwind CSS 4](https://tailwindcss.com) · [Radix UI](https://www.radix-ui.com) ·
[Motion](https://motion.dev) · [pdf.js](https://mozilla.github.io/pdf.js/) ·
[Vitest](https://vitest.dev). Backend yoktur; yönlendirme hash tabanlıdır (`#/lab/pipeline`),
bu yüzden statik barındırmada sunucu ayarı gerekmez. İlk yükte JavaScript yaklaşık 115 KB’tır
(gzip); laboratuvar ve PDF okuyucu ayrı paketler olarak gerektiğinde yüklenir.

| Komut | Ne yapar? |
| --- | --- |
| `npm run dev` | Geliştirme sunucusu (http://localhost:5173) |
| `npm run check` | Tip denetimi + testler + derleme |
| `npm run typecheck` | TypeScript denetimi |
| `npm test` | Vitest birim testleri (543 test) |
| `npm run build` / `npm run preview` | Üretim derlemesi (`dist/`) ve yerel önizleme |
| `npm run eval:sync` / `eval:check` | Değerlendirme setindeki karakter aralıklarını alıntılardan hesapla / denetle |
| `npm run eval:report` / `eval:report:check` | `docs/evaluation.md` dosyasını koddan üret / denetle |

**Proje yapısı**

```text
src/
  core/       sözleşmeler, yükleyiciler, parçalayıcılar, tokenizer’lar, getiriciler,
              yeniden sıralayıcılar, yanıt üretici, metrikler, pipeline ve trace
  data/       örnek kaynaklar ve değerlendirme seti
  lab/        laboratuvar mantığı (URL durumu, karşılaştırma, dışa aktarma) ve arayüzü
  workspace/  proje alanı: belge içe aktarma (HTML, Word, PDF), saklama, çalıştırma, arayüz
  learn/      dersler ve kavram haritası
  pages/      tanıtım ve diğer sayfalar
  design/     kontrast hesabı ve renk jetonu kataloğu
```

**Yeni bileşen eklemek:** ilgili arayüzü (`Loader`, `Chunker`, `Retriever`, `Reranker`,
`Generator`, `Evaluator`, `DiagnosisRule`) `src/core/components.ts`’ten uygulayıp
`src/core/defaults.ts` içindeki kayda eklemek yeterlidir. Ayar formları, paylaşım bağlantıları ve
açıklamalar bileşenin parametre tanımlarından otomatik üretilir.

**Sürekli entegrasyon ve sürüm**

- Her gönderimde ve pull request’te GitHub Actions tip denetimini, testleri ve derlemeyi
  çalıştırır (`.github/workflows/ci.yml`).
- `vX.Y.Z` etiketi gönderildiğinde `.github/workflows/release.yml` etiketin `package.json` ve
  `CHANGELOG.md` ile uyuştuğunu denetler, tüm denetimleri yeniden çalıştırır ve derlenmiş siteyi
  ekleyerek bir GitHub sürümü oluşturur.
- Yeni sürüm için `package.json` ve `src/app/version.ts` içindeki sürümü artırın,
  `CHANGELOG.md`’ye bölüm ekleyin, sonra `git tag -a vX.Y.Z -m "…" && git push origin vX.Y.Z`.
- `main` dalına yapılan gönderimler Vercel’de otomatik yayımlanır (`vercel.json`). GitHub Pages
  yayını isteğe bağlıdır: **Settings → Pages → Source: GitHub Actions** ve `PAGES_ENABLED`
  depo değişkeni `true`.

## Lisans

[MIT](LICENSE) © Cavit Batu Soylu
