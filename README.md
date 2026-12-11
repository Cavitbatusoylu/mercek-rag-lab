<div align="center">

# Mercek RAG Lab

**RAG sistemlerini parça parça açıp içine bakmanı sağlayan, Türkçe odaklı, tamamen tarayıcıda çalışan
açık kaynak eğitim laboratuvarı.**

[![CI](https://github.com/Cavitbatusoylu/mercek-rag-lab/actions/workflows/ci.yml/badge.svg)](https://github.com/Cavitbatusoylu/mercek-rag-lab/actions/workflows/ci.yml)
![Sürüm](https://img.shields.io/badge/s%C3%BCr%C3%BCm-v1.1.0-0f766e)
![Node](https://img.shields.io/badge/node-%E2%89%A522.12-339933?logo=node.js&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178c6?logo=typescript&logoColor=white)
[![Lisans: MIT](https://img.shields.io/badge/lisans-MIT-blue)](LICENSE)

[Canlı demo](https://mercek-rag-lab.vercel.app) ·
[Kurulum](#kurulum-ve-çalıştırma) ·
[Özellikler](#özellikler) ·
[Nasıl çalışır?](#nasıl-çalışır) ·
[Katkı](CONTRIBUTING.md) ·
[Sürüm notları](CHANGELOG.md)

<!-- Yer tutucu: docs/media/hero.gif (bkz. docs/media/README.md) -->
![Mercek RAG Lab: bir sorunun belgeden kaynaklı cevaba yolculuğu](docs/media/hero.gif)

</div>

> **English summary.** Mercek RAG Lab is an interactive, Turkish-first, MIT-licensed learning lab that
> takes Retrieval-Augmented Generation apart so you can inspect every stage: loading, cleaning,
> chunking, retrieval (BM25, TF-IDF, LSA vectors, hybrid RRF), reranking, the top-k / abstention
> decision, cited answer generation and evaluation. Everything runs in the browser: no account, no
> backend, no analytics, no model downloads. Live demo: <https://mercek-rag-lab.vercel.app>.

## İçindekiler

- [Mercek nedir?](#mercek-nedir)
- [Neden var?](#neden-var)
- [Özellikler](#özellikler)
- [Canlı demo](#canlı-demo)
- [Kurulum ve çalıştırma](#kurulum-ve-çalıştırma)
- [Nasıl çalışır?](#nasıl-çalışır)
- [Değerlendirme](#değerlendirme)
- [Proje yapısı](#proje-yapısı)
- [Bilinen sınırlılıklar](#bilinen-sınırlılıklar)
- [Katkıda bulunma](#katkıda-bulunma)
- [Lisans](#lisans)

## Mercek nedir?

Mercek, bir sorunun belgeden kaynaklı cevaba giden yolunu **aşama aşama görünür kılan** bir
laboratuvardır. Bir belgenin nasıl temizlenip parçalandığını, getiricinin hangi parçaya neden
yüksek skor verdiğini, doğru kanıtın neden bulunduğunu ya da kaçırıldığını ve cevabın hangi
cümleye dayandığını gösterir. Bunu Türkçenin kendine özgü sorunlarıyla (ekler, I/İ dönüşümü,
aksanlar) birlikte yapar. Sunucu yoktur; her şey tarayıcında, gerçek zamanlı hesaplanır.

## Neden var?

**Halüsinasyon problemi.** Dil modelleri akıcı ama doğrulanmamış cümleler üretebilir: kaynakta
olmayan bir sayıyı, yanlış bir tarihi ya da hiç var olmayan bir kuralı kendinden emin bir dille
söyleyebilir. Retrieval-Augmented Generation (RAG) bunu, cevabı önce **ilgili belgelerden
getirilen kanıta** bağlayarak azaltmayı hedefler. Ama RAG de hata yapar ve hatalar çoğu zaman
görünmez: yanlış parçalanmış bir belge, Türkçe eklere takılan bir arama ya da gevşek bir eşik,
modele yanlış bağlam verip “kaynaklı” görünen yanlış bir cevaba yol açar.

Mercek, RAG’i şu **11 adıma** ayırır ve her birini ayrı ayrı incelenebilir kılar:

| # | Adım | Ne olur? | Mercek’te nerede? |
| ---: | --- | --- | --- |
| 1 | Belge toplama | TXT, Markdown, CSV, HTML, Word, PDF yüklenir | Yükleme |
| 2 | Temizleme | Metin çıkarılır, boşluk ve satır sonları normalleştirilir | Yükleme |
| 3 | Parçalama | Belge sabit boyutlu ya da yapısal parçalara bölünür | Parçalama |
| 4 | Metin analizi | Küçük harf (Türkçe I/İ), aksan katlama, ek kırpma, durak sözcükler | Türkçe katmanı |
| 5 | Temsil (embedding) | Parçalar terim ağırlıklarına ya da LSA vektörlerine dönüşür | Getirim |
| 6 | Dizinleme | Temsiller aranabilir bir dizine yazılır | Getirim |
| 7 | Getirme | Soru aynı biçimde temsil edilip en yakın parçalar bulunur | Getirim |
| 8 | Yeniden sıralama | Adaylar terim yakınlığına göre yeniden dizilir | Sıralama |
| 9 | Seçim ve eşik | İlk k parça alınır; skor eşiğin altındaysa “yeterli bilgi yok” | Sıralama |
| 10 | Kaynaklı cevap | Cevap yalnızca bulunan parçalardaki cümlelerle, `[n]` kaynak numarasıyla kurulur | Yanıt üretimi |
| 11 | Ölçüm | Recall@k, MRR, nDCG@k, hata teşhisi ve cevap denetimi | Değerlendirme |

Amaç “en iyi RAG’i” kurmak değil, **hangi ayarın neyi değiştirdiğini** kendi gözünle görmektir.

## Özellikler

- **Tamamen tarayıcıda.** Kurulum, hesap, sunucu ve model indirme yok; belgelerin hiçbir yere
  yüklenmez. Uygulama telefona kurulabilir ve çevrimdışı çalışır.
- **Dürüst etiketler.** Her bileşen _Gerçek algoritma_ ya da _Simülasyon_ olarak işaretlidir;
  ekrandaki her sayı o anda hesaplanır.
- **Uydurmayan cevaplar.** Alıntılayan yanıt üretici yalnızca bulunan parçalardaki cümleleri seçer
  ve kaynağını gösterir; destek yoksa “yeterli bilgi yok” der.
- **Birden çok getirici.** BM25, TF-IDF kosinüs, LSA yoğun vektör ve ikisini Karşılıklı Sıra
  Birleştirme (RRF) ile birleştiren hibrit mod.
- **Türkçe katmanı.** I/İ tuzağı, aksan katlama, ek kırpma ve token/sözcük oranının getirime etkisi.
- **Ölçülebilir.** Kanıt aralıkları karakter düzeyinde işaretli 30 soruluk Türkçe set ve koddan
  üretilen rapor.
- **Paylaşılabilir deneyler.** Laboratuvar durumu adres çubuğunda tutulur; bağlantıyı kopyalamak
  aynı deneyi paylaşmak demektir. Sonuçlar JSON ve Markdown olarak dışa aktarılabilir.

| Bölüm | Adres | Ne sunar? |
| --- | --- | --- |
| **Proje alanı** | `#/lab/workspace` | Kendi belgelerinle küçük bir RAG projesi, kaynaklı cevap, istem önizlemesi |
| **Boru hattı** | `#/lab/pipeline` | Bir soruyu tüm aşamalar boyunca izleme; skorlar, terim katkıları, metrikler, hata teşhisi |
| **Yan yana deney** | `#/lab/compare` | İki yapılandırmayı aynı soruda ve tüm sette karşılaştırma |
| **Türkçe katmanı** | `#/lab/turkish` | Eklerin, I/İ dönüşümünün ve aksanların getirime etkisi |
| **Dersler** | `#/learn/what-is-rag`, `#/learn/tokens` | Açıklamalar, çalışan örnekler, alıştırmalar |
| **Kavram haritası** | `#/learn/concept-map` | Kavramları uygulamadaki yerlerine bağlayan harita |

<!-- Yer tutucular: docs/media/ altındaki dosyalar henüz eklenmedi (bkz. docs/media/README.md) -->
| Boru hattı | Yan yana deney |
| --- | --- |
| ![Boru hattı, getirim aşaması](docs/media/boru-hatti.png) | ![Yan yana deney](docs/media/yan-yana-deney.png) |
| **Türkçe katmanı** | **Proje alanı** |
| ![Türkçe katmanı](docs/media/turkce-katmani.png) | ![Proje alanında kaynaklı cevap](docs/media/proje-alani.png) |

## Canlı demo

**[mercek-rag-lab.vercel.app](https://mercek-rag-lab.vercel.app)**: kurulum gerektirmez.

İlk beş dakika için öneri:

1. **Proje alanı**nda “Örnek projeyi yükle”ye bas ve “Ana arı günde kaç yumurta bırakır?” diye sor.
   Cevabı, cümlenin geldiği parçayı ve her aşamanın ayrıntısını gör.
2. Ayarlardan getiriciyi **LSA** ya da **Hibrit** yap, yeniden sıralamayı aç; sonucun nasıl
   değiştiğine bak.
3. **Boru hattı**nda kaynaklarda cevabı olmayan bir soru seç (ör. “Yıllık aidat kredi kartıyla
   ödenebilir mi?”) ve sistemin neden “yeterli bilgi yok” dediğini incele.

## Kurulum ve çalıştırma

Gereksinim: **Node.js 22.12 veya üstü** (`.nvmrc`) ve npm.

```bash
git clone https://github.com/Cavitbatusoylu/mercek-rag-lab.git
cd mercek-rag-lab
npm install
npm run dev        # http://localhost:5173
```

| Komut | Ne yapar? |
| --- | --- |
| `npm run dev` | Geliştirme sunucusu |
| `npm run check` | Tip denetimi + testler + derleme (katkı göndermeden önce çalıştır) |
| `npm test` | Vitest birim testleri |
| `npm run build` / `npm run preview` | Üretim derlemesi (`dist/`) ve yerel önizleme (http://localhost:4173) |
| `npm run eval:sync` / `eval:check` | Değerlendirme setindeki karakter aralıklarını hesapla / denetle |
| `npm run eval:report` / `eval:report:check` | `docs/evaluation.md` raporunu üret / denetle |

`dist/` tamamen statiktir; yönlendirme hash tabanlı olduğu için herhangi bir statik sunucuda ek
ayar olmadan çalışır.

## Nasıl çalışır?

```mermaid
flowchart LR
  A["📄 Belge<br/>TXT · MD · CSV · HTML · DOCX · PDF"] --> B["🧹 Temizleme<br/>metin çıkarma · normalleştirme"]
  B --> C["✂️ Parçalama<br/>sabit boyut · yapısal"]
  C --> D["🔢 Embedding / dizin<br/>BM25 · TF-IDF · LSA"]
  Q(["❓ Soru"]) --> E
  D --> E["🔎 Getirme ve sıralama<br/>hibrit RRF · yeniden sıralama · top-k · eşik"]
  E --> F["💬 Kaynaklı cevap<br/>alıntı + [n] kaynak no<br/>ya da “yeterli bilgi yok”"]
  F --> G["📏 Ölçüm<br/>Recall@k · MRR · nDCG@k · teşhis"]
```

| Aşama | Bileşenler | Etiket |
| --- | --- | --- |
| Yükleme ve temizleme | Düz metin, Markdown, CSV (RFC 4180); HTML, Word ve PDF metne çevrilir | Gerçek algoritma |
| Parçalama | Sabit boyut + örtüşme; yapısal (başlık, paragraf, CSV satır grubu) | Gerçek algoritma |
| Getirim | BM25; TF-IDF kosinüs; LSA yoğun vektör (belgelerden öğrenilen embedding’ler); hibrit BM25 + LSA (RRF) | Gerçek algoritma |
| Yeniden sıralama | Yok (varsayılan) ya da terim yakınlığı | Simülasyon |
| Sıralama | İlk k sonuç; en iyi skor eşiğin altındaysa “yeterli bilgi yok” | Boru hattı mantığı |
| Yanıt üretimi | Alıntılayan üretici: en iyi destekleyen cümleler, `[n]` kaynak numarasıyla | Simülasyon |
| Değerlendirme | Recall@k, MRR, nDCG@k; kanıt başına hata teşhisi; cevap denetimi | Gerçek algoritma |

Her aşamanın girdisi, çıktısı, parametreleri ve süresi bir trace nesnesine yazılır; arayüz bu
trace’i gösterir. **Yanıt üretici bir dil modeli değildir:** yeni cümle yazmaz, yalnızca sunulan
parçalardaki cümleleri seçip alıntılar. Bir dil modeline gidecek istem de aynı parçalardan kurulup
gösterilir ama hiçbir yere gönderilmez. Ayrıntılar: [`docs/architecture.md`](docs/architecture.md).

## Değerlendirme

Arıcılık konulu üç özgün kaynak üzerinde 30 soru (25 cevaplanabilir, 5 cevapsız). Seçilmiş
sonuçlar:

| Yapılandırma | Recall@k | MRR | nDCG@k |
| --- | ---: | ---: | ---: |
| Sabit boyut + BM25 (varsayılan) | 0,820 | 0,655 | 0,688 |
| Yapısal + BM25 | 0,860 | 0,807 | 0,811 |
| Yapısal + BM25 + ek kırpma + aksan katlama | **0,920** | **0,860** | **0,861** |
| Yapısal + hibrit (BM25 + LSA) | 0,900 | 0,853 | 0,856 |

Set bilerek küçüktür; farklar genelleme için değil, neyin neyi değiştirdiğini görmek içindir.
Tam rapor ve soru soru sonuçlar koddan üretilir: [`docs/evaluation.md`](docs/evaluation.md).

## Proje yapısı

```text
src/
  core/        sözleşmeler, yükleyiciler, parçalayıcılar, metin analizi, getiriciler,
               yeniden sıralayıcılar, yanıt üretici, metrikler, pipeline ve trace
  data/        örnek kaynaklar ve değerlendirme seti
  lab/         laboratuvar mantığı (URL durumu, karşılaştırma, dışa aktarma) ve arayüzü
  workspace/   proje alanı: belge içe aktarma, saklama, çalıştırma, arayüz
  learn/       dersler ve kavram haritası
  pages/       tanıtım ve diğer sayfalar
  app/         kabuk, yönlendirme, sürüm
  ui/          ortak bileşenler ve hareket (motion) araçları
  design/      renk jetonları ve kontrast hesabı
docs/          mimari, değerlendirme raporu, ekran görüntüleri
scripts/       değerlendirme aralığı eşitleme ve rapor üretimi
```

Yeni bir bileşen eklemek için ilgili arayüzü (`Loader`, `Chunker`, `Retriever`, `Reranker`,
`Generator`, `Evaluator`) `src/core/components.ts`’ten uygulayıp `src/core/defaults.ts` içindeki
kayda eklemek yeterlidir; ayar formları ve paylaşım bağlantıları parametre tanımlarından üretilir.

**Teknoloji:** Vite · React 19 · TypeScript (strict) · Tailwind CSS 4 · Radix UI · Motion ·
pdf.js · Vitest. Backend yoktur.

## Bilinen sınırlılıklar

- **Yanıt üretici çıkarımsaldır**; cümleleri birleştirmez, yeniden yazmaz, sayı hesaplamaz.
- **LSA vektörleri yalnızca eklenen belgelerden öğrenilir**; önceden eğitilmiş bir embedding
  modeli kadar anlam bilgisi taşımaz.
- **Ek kırpma heuristiktir**, tam morfolojik analiz değildir (ör. “kovanında” → “kov”).
- PDF’lerden yalnızca seçilebilir metin çıkarılır (OCR yok); eski `.doc` biçimi desteklenmez.
- Veri kümesi küçüktür; kooperatif ve kovan kayıtları kurgusaldır.

Ayrıntılı liste: [`docs/architecture.md`](docs/architecture.md#bilinen-sınırlılıklar).

**Gizlilik:** sunucu, hesap, analitik ya da dış servis çağrısı yoktur. Yalnızca tema tercihi,
ders ilerlemesi ve proje alanındaki belgeler tarayıcının `localStorage` alanında tutulur ve
arayüzden silinebilir. **Erişilebilirlik:** tam klavye erişimi, “hareketi azalt” desteği ve
WCAG AA için testli renk çiftleri.

## Katkıda bulunma

Hata bildirimleri, öneriler ve pull request’ler memnuniyetle karşılanır. Başlamadan önce
[`CONTRIBUTING.md`](CONTRIBUTING.md) dosyasını oku; ilk katkı için küçük görevler
[`docs/good-first-issues.md`](docs/good-first-issues.md) içinde. Güvenlik açıkları için:
[`SECURITY.md`](SECURITY.md).

## Lisans

[MIT](LICENSE) © Cavit Batu Soylu
