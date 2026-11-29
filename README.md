# Mercek RAG Lab

> **English summary.** Mercek RAG Lab is an interactive, Turkish-first learning lab that takes
> Retrieval-Augmented Generation (RAG) systems apart so you can look inside each stage. It runs
> entirely in the browser: no account, no backend, no analytics, no model downloads. Every
> component is labelled either _Simulation_ or _Real algorithm_. Version 0.1 contains **no
> language model and no production tokenizer**. This is an educational product, not a research
> tool. Status: **v0.1.0**, all seven stages complete. Evaluation results: [`docs/evaluation.md`](docs/evaluation.md).

RAG sistemlerini bileşenlerine ayırıp içine bakmayı sağlayan, Türkçe odaklı, tamamen tarayıcıda
çalışan, hesap ve kurulum gerektirmeyen etkileşimli bir eğitim laboratuvarı.

Bu bir araştırma aracı değil, bir **eğitim ürünüdür**.

<p>
  <a href="#hızlı-bakış">Hızlı bakış</a> ·
  <a href="docs/evaluation.md">Değerlendirme sonuçları</a> ·
  <a href="CHANGELOG.md">Sürüm notları</a> ·
  <a href="#geliştirme">Geliştirme</a> ·
  <a href="LICENSE">MIT lisansı</a>
</p>

> **Durum:** v0.1.0 yayında; yedi aşamanın tamamı bitti. Tanıtım sayfası, laboratuvar (boru
> hattı, kanıt paneli, yan yana deney, dışa aktarma, paylaşım bağlantısı), Türkçe katmanı, iki
> ders, kavram haritası ve koddan üretilen değerlendirme raporu hazır.

## Hızlı bakış

| Sayfa | Adres | Ne yapar? |
| --- | --- | --- |
| Tanıtım | `#/` | Ürünü tanıtır; bir değerlendirme sorusunu sayfa açılırken gerçekten çalıştırıp sonucu gösterir |
| Genel bakış | `#/learn` | Neyin hazır olduğu, etiketlerin anlamı, verilerin nerede durduğu |
| Dersler | `#/learn/what-is-rag`, `#/learn/tokens` | Açıklama, çalışan örnek, hesaplanmış cevaplı alıştırmalar |
| Kavram haritası | `#/learn/concept-map` | Kavramlar ve uygulamada nerede göründükleri |
| Boru hattı | `#/lab/pipeline` | Bir soruyu aşama aşama izleme, skorlar, metrikler, teşhis |
| Yan yana deney | `#/lab/compare` | İki yapılandırmayı karşılaştırma, JSON / Markdown dışa aktarma |
| Türkçe katmanı | `#/lab/turkish` | Tokenizer doğurganlığı, I/İ dönüşümü, analiz seçeneklerinin BM25’e etkisi |
| Tasarım sistemi | `#/design-system` | Renk jetonları ve canlı kontrast hesabı |

Varsayılan ayarlarla (sabit boyutlu parçalama, BM25) değerlendirme setinde Recall@5 **0,820**,
MRR **0,655**, nDCG@5 **0,688**; yapısal parçalama ve ek kırpmayla bunlar 0,900 / 0,847 / 0,845’e
çıkar. Tüm tablolar ve soru soru sonuçlar: [`docs/evaluation.md`](docs/evaluation.md).

## Ekran görüntüleri

| Tanıtım sayfası | Boru hattı |
| --- | --- |
| ![Tanıtım sayfası, açık tema](docs/screenshots/01-tanitim-acik.png) | ![Boru hattı, getirim aşaması](docs/screenshots/05-boru-hatti.png) |
| **Yan yana deney** | **Türkçe katmanı** |
| ![Yan yana deney, koyu tema](docs/screenshots/06-yan-yana-deney.png) | ![Türkçe katmanı](docs/screenshots/07-turkce-katmani.png) |

| **Neler var? (koyu tema)** | **Mobil** |
| ![Tanıtım sayfasındaki özellik kartları, koyu tema](docs/screenshots/11-tanitim-ozellikler.png) | ![Tanıtım sayfası, mobil](docs/screenshots/04-tanitim-mobil.png) |

Diğerleri (koyu tema, tam sayfa, kavram haritası, ders): [`docs/screenshots/`](docs/screenshots/).

## v0.1’de olmayanlar

- **Gerçek bir dil modeli yok.** Yanıt üretilmez; laboratuvar getirme (retrieval) aşamasını
  inceler.
- **Üretim tokenizer’ı yok.** Tokenizer’lar (kelime, karakter, küçük BPE), algoritmaların
  uygulamadaki üç örnek belge üzerinde eğitilen eğitim amaçlı uygulamalarıdır ve “Simülasyon”
  olarak etiketlenir. Türkçe katmanında ve tokenizer dersinde gösterilirler; getirimde
  kullanılmazlar. Boru hattındaki belirteçleme, BM25’in kendi sözcük analizidir.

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
- Tema tercihi (`mercek:v1:theme`) ve ders ilerlemesi (`mercek:v1:progress`: tamamlanan dersler
  ve doğru cevaplanan alıştırmalar) yalnızca tarayıcının `localStorage` alanında tutulur. Arayüz
  bunu menüde ve her dersin ilerleme bölümünde söyler; ilerleme oradan sıfırlanabilir. Tarayıcı
  yazmaya izin vermezse ilerleme o ziyaret boyunca çalışır ve arayüz kaybolacağını yazar.
- Laboratuvar ayarları hiçbir yerde saklanmaz; yalnızca adres çubuğundaki bağlantıda durur.
- Dışa aktarılan JSON ve Markdown dosyaları tarayıcıda oluşturulur ve doğrudan indirilir.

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
npm run eval:sync  # değerlendirme setindeki karakter aralıklarını alıntılardan yeniden hesapla
npm run eval:check # aralıkların güncel olduğunu yalnızca denetle
npm run eval:report       # docs/evaluation.md dosyasını koddan yeniden üret
npm run eval:report:check # raporun güncel olduğunu yalnızca denetle
```

### Teknik temel

Vite, React, TypeScript, Tailwind CSS, Radix UI (erişilebilir bileşenler), Motion (animasyon),
Vitest (test). Backend yoktur. Yönlendirme hash tabanlıdır (`#/learn`), bu yüzden GitHub Pages
gibi statik barındırmada sunucu ayarı gerekmez.

### Klasör yapısı

```text
src/
  app/        uygulama kabuğu, gezinme kaydı, rota tablosu
  core/       veri modeli tipleri, bileşen arayüzleri, kayıt (registry) yapısı
    text/       sözcük bölme, Türkçe normalizasyon, ek kırpma, analiz
    loaders/    düz metin, Markdown ve CSV yükleyicileri
    chunkers/   sabit boyut + örtüşme, yapısal parçalayıcı
    tokenizers/ kelime, karakter ve BPE tokenizer’ları, doğurganlık
    retrievers/ BM25
    evaluators/ Recall@k, MRR, nDCG@k
    pipeline/   yapılandırma, alaka değerlendirmesi, hata teşhisi, trace
  data/       örnek kaynaklar, değerlendirme seti, ayrıştırma ve doğrulama
  lab/        laboratuvar: URL durumu, önbellek, karşılaştırma, dışa aktarma, Türkçe katmanı hesapları
    ui/         boru hattı, yan yana deney ve Türkçe katmanı sayfaları, aşama görünümleri
  learn/      ders ilerlemesi, kavram haritası verisi, hesaplanan alıştırma cevapları
    ui/         dersler ve kavram haritası
  design/     WCAG kontrast hesabı ve renk jetonu kataloğu
  lib/        hash yönlendirici, tema, güvenli localStorage, medya sorgusu
  pages/      sayfalar (genel bakış, tasarım sistemi, bulunamadı)
    landing/    tanıtım sayfası ve tarayıcıda hesaplanan canlı örnek
  styles/     tasarım jetonları (tokens.css) ve Tailwind eşlemesi (index.css)
  ui/         temel bileşenler (düğme, çekmece, etiket, tema seçici, hareket)
scripts/      değerlendirme seti ofset betiği ve değerlendirme raporu üreticisi
docs/         evaluation.md: koddan üretilen değerlendirme sonuçları
```

### Çekirdek sözleşmeler

`src/core/components.ts` yedi bileşen arayüzünü tanımlar: **Loader**, **Chunker**,
**Tokenizer**, **Retriever**, **Reranker** (v0.1’de yalnızca arayüz), **Evaluator** ve
**DiagnosisRule**. Her bileşen kimliğini, Türkçe adını ve açıklamasını, “Simülasyon” ya da
“Gerçek algoritma” etiketini ve ayarlarını (`params`) kendisi taşır. Bileşenler bir kayda
(`Registry`) eklenir. Yeni bir bileşen eklemek, mevcut bileşenleri ya da arayüz kodunu
değiştirmeyi gerektirmez.

Ortak kurallar (`src/core/types.ts`):

- Tüm karakter aralıkları kaynağın kanonik metnine göredir: JavaScript dizin indeksleri
  (UTF-16), yarı açık `[start, end)`. Kanonik metin: BOM yok, satır sonları LF, Unicode NFC.
- Her parça (chunk) şu metadata’yı taşır: kaynak türü, kaynak adı, konum (satır; Markdown’da
  bölüm yolu; CSV’de satır numarası; sayfalı kaynaklar için sayfa), tarih, etiketler, karakter
  aralığı. Parçanın metni her zaman kaynaktaki aralığın birebir kopyasıdır.
- Getirim sonucu, eşleşen tüm adayları skora göre sıralı tutar; ilk k aday “top-k”dır. Böylece
  hata teşhisi “hiç getirilmedi” ile “getirildi ama k’nın dışında kaldı” durumlarını ayırabilir.
- Metrikler parçaları değil yalnızca alaka derecelerini görür. Alaka birimi parçadır: bir
  kanıt aralığını yeterince kapsayan parça ilgilidir. Bu yüzden ilgili parça sayısı parçalama
  ayarına göre değişir; her kanıt aralığının bulunup bulunmadığını ayrıca hata teşhisi söyler.
  Tanımsız olduğu durumlarda (ör. cevabı olmayan soru) değer 0 değil “tanımsız” olarak
  gösterilir.
- CSV satırlarından oluşan bir parça, getirim için sütun başlıklarını isteğe bağlı bir ön ek
  (`contextPrefix`) olarak taşıyabilir. Bu ön ek kanıt sayılmaz.

### Çekirdek bileşenler (v0.1)

| Bileşen                         | Etiket           | Not                                                                 |
| ------------------------------- | ---------------- | ------------------------------------------------------------------- |
| Düz metin / Markdown / CSV yükleyici | Gerçek algoritma | Satırlar; Markdown’da `#` başlıkları ve başlık yolu; CSV’de RFC 4180 |
| Sabit boyut + örtüşme           | Gerçek algoritma | Karakter cinsinden; isteğe bağlı olarak sözcük ortasından bölmez     |
| Yapısal (başlık tabanlı)        | Gerçek algoritma | Markdown bölümleri, düz metin paragrafları, CSV satır grupları      |
| Kelime / karakter tokenizer’ı   | Simülasyon       | Örnek korpustan sözlük kurar; sözlük dışı token’ları işaretler      |
| BPE tokenizer’ı                 | Simülasyon       | Örnek korpus üzerinde tarayıcıda eğitilir; üretim tokenizer’ı değil  |
| BM25                            | Gerçek algoritma | Sıfırdan yazıldı; Türkçe küçük harf, aksan katlama, ek kırpma seçenekli |
| Recall@k, MRR, nDCG@k           | Gerçek algoritma | Ayrı ayrı hesaplanır; tanımsızsa 0 değil “tanımsız”                  |

Bilinen sınırlılıklar:

- **Ek kırpma heuristiktir, tam morfolojik analiz değildir.** Yaygın çekim eklerini sondan
  kırpar; sözcük anlamını, ünsüz yumuşamasını ya da yapım eklerini bilmez. Örneğin “arının”
  doğru olarak “arı”ya iner, ama “kovanında” sözcüğü “kov”a iner, çünkü sözlük olmadan
  “-ın” ile “-nın” ayırt edilemez. Ek kırpma bazı sorularda sonucu iyileştirir, bazılarında
  kötüleştirir.
- Türkçe ondalık virgülü (“3,1”), CSV’deki “3.1” ile eşleşmez; sözcük bölücü yalnızca noktayı
  sayı içi ayırıcı sayar, çünkü virgül CSV’de alan ayırıcıdır.
- Varsayılan JavaScript küçük harfe çevirmesi (`toLowerCase`) Türkçe için hatalıdır
  (“I”→“i”, “İ”→“i̇”). Karşılaştırma yapılabilsin diye BM25’te ayrı bir seçenek olarak
  bırakılmıştır.
- Yapısal parçalayıcı CSV’nin sütun adları satırını ayrı bir parça yapmaz; bağlam ön eki
  açıkken her satır parçasına yalnızca getirim için ekler.
- Tokenizer doğurganlığı (kelime başına token) yalnızca sözcüklerin içindeki token’ları
  sayar; noktalama token’ları hesaba katılmaz.

### Pipeline ve trace

Bir çalıştırma şu aşamalardan geçer: **yükleme → parçalama → dizinleme → getirim → sıralama
(top-k ve “yeterli bilgi yok” kararı) → değerlendirme**. Her aşamanın girdisi, çıktısı,
kullanılan bileşen, parametreleri ve süresi bir trace nesnesinde tutulur
(`src/core/pipeline/trace.ts`); laboratuvar arayüzü bu trace’i gösterir. Yükleme, parçalama
ve dizinleme bir yapılandırma için bir kez yapılır; getirimden sonrası her soru için ayrı
çalışır. Yapılandırma düz veridir (bileşen kimlikleri ve parametreler) ve bozuk ya da eksik
girdi varsayılanlarla onarılır.

Tanımlar:

- **Kapsama:** Bir parçanın bir kanıt aralığının ne kadarını içerdiği (0–1). Kapsama en az
  “yeterli kapsama oranı” (varsayılan %80) ise parça o kanıtı **kapsar**.
- **İlgili parça ve kazanç:** En az bir kanıtı kapsayan parça ilgilidir. Kazancı, kapsadığı
  kanıtlar içindeki en yüksek kapsamadır (nDCG’de kısmi alaka).
- **Kesilmiş kanıt metrikleri düşürür:** Hiçbir parça bir kanıtı yeterince kapsamıyorsa, o
  kanıt “hiçbir sıralamada bulunamayacak bir ilgili öğe” olarak sayılır. Böylece parçalamanın
  böldüğü kanıt, sorunun sessizce “tanımsız” olmasına değil, metriklerin düşmesine yol açar.
- **“Yeterli bilgi yok”:** En iyi adayın skoru eşiğin (varsayılan 3,0) altındaysa sistem hiç
  parça sunmaz. Bu basit bir skor eşiğidir ve hatasız değildir: örnek veride, hem varsayılan
  ayarlarla hem yapısal parçalamayla, cevapsız soruların en yüksek skoru cevaplanabilir
  soruların en düşük skorundan büyüktür. Yani hiçbir eşik iki grubu tam ayıramaz (bunu bir
  test doğrular). Laboratuvarın sıralama sekmesi en iyi skoru eşikle birlikte gösterir; bu sınır orada görülebilir.
- Recall@k ve nDCG@k sistemin sunduğu ilk k sonuca bakar. MRR k ile sınırlı değildir: tüm aday
  listesine bakar ve ilgili parçanın ne kadar aşağıda kaldığını gösterir. Sistem “yeterli bilgi
  yok” dediyse sunulan liste boştur ve üçü de 0 olur. Ortalamalar, metriğin tanımlı olduğu
  sorular üzerinden alınır ve her metrik ayrı raporlanır.
- **Teşhis kanıta, Recall parçalara bakar.** Örtüşen parçalarda aynı kanıtı iki parça birden
  kapsayabilir; ikisi de ilgili sayılır. Bu yüzden teşhis bir kanıt için “bulundu” derken
  Recall@k 1’in altında kalabilir: öteki kapsayan parça ilk k sonucun dışındadır.
- Sorgu analizi (küçük harf, aksan katlama, ek kırpma) getirim aşamasının içinde yapılır; sonucu
  getirim çıktısındaki sorgu terimleridir. Dizinleme de getirim aşamasının parçası olarak
  kaydedilir ve dizin istatistiklerini (parça sayısı, ortalama terim sayısı, sözlük büyüklüğü)
  içerir.

### Hata teşhisi (kural tabanlı, dil modeli yok)

Cevaplanabilir sorularda her kanıt aralığı için tam olarak bir sonuç verilir. Kurallar pipeline
sırasıyla denenir, böylece en erken neden raporlanır:

| Sonuç                        | Koşul                                                                  | Vurgulanan aşama |
| ---------------------------- | ---------------------------------------------------------------------- | ---------------- |
| Kesilmiş kanıt               | Kanıtı yeterince kapsayan hiçbir parça yok                             | Parçalama        |
| Getirilmemiş                 | Kapsayan parça var ama aday listesinde yok                             | Getirim          |
| Gereksiz “yeterli bilgi yok” | Kapsayan parça aday listesinde, ama en iyi skor eşiğin altında kaldı   | Sıralama         |
| Sıralamada düşmüş            | Kapsayan parça aday listesinde ama ilk k sonucun dışında               | Sıralama         |
| Bulundu                      | Kapsayan parça ilk k sonuç içinde                                      | Değerlendirme    |

Cevabı kaynaklarda olmayan sorularda sonuç ya **doğru biçimde “yeterli bilgi yok”** ya da
**yanlış kanıt sunuldu** olur. Şartnamedeki dört duruma ek olarak “gereksiz ‘yeterli bilgi
yok’” ayrı sınıflanır; aksi halde cevaplanabilir bir soruda sistemin yanlışlıkla susması
başka bir hata gibi görünürdü. Her teşhis, dayandığı hesaplanmış değerleri (kapsama oranı,
sıra, skor, eşik) ve Türkçe bir açıklamayı taşır.

## Laboratuvar

İki sayfadan oluşur. İkisi de aynı pipeline’ı çalıştırır; gösterilen her sayı o anda bu
tarayıcıda hesaplanır.

- **Boru hattı** (`#/lab/pipeline`): değerlendirme setinden bir soru ya da serbest bir soru
  seçilir; yükleme, parçalama, getirim, sıralama ve değerlendirme aşamaları sekme olarak
  gezilir. Her sekme ölçülen süreyi ve çıktıyı gösterir; aşamayı bir bileşen çalıştırıyorsa
  (yükleyiciler, parçalayıcı, BM25, metrikler, teşhis kuralları) onun etiketini de
  (Simülasyon / Gerçek algoritma). Sıralama kararı ve değerlendirme düzeni bileşen değil, boru
  hattının kendi mantığıdır ve öyle yazılır. Gösterilenler: belgeler, parçalar ve kanıtla örtüşmeleri, sorgu terimleri,
  BM25 skorları ve terim katkıları, eşik ve k kararı, metrikler ve teşhis. Serbest soruda doğru
  kanıt bilinmediği için metrik ve teşhis hesaplanmaz; uydurma puan gösterilmez.
- **Yan yana deney** (`#/lab/compare`): aynı soru iki yapılandırmayla (A ve B) çalıştırılır.
  Metrik farkları (B − A), kanıt başına teşhis değişimi ve iki tarafın sunduğu sonuçlar yan
  yana gösterilir; aynı iki yapılandırma tüm değerlendirme setinde de karşılaştırılır. İki taraf
  kaynakları aynı biçimde parçalıyorsa her parçanın diğer taraftaki sırası gösterilir. Parçalama
  farklıysa aynı kimlikli parçalar farklı metinler olduğu için sıra eşleştirmesi yapılmaz ve bu
  açıkça yazılır.
- **Kanıt paneli:** sağ panel sorunun kanıt aralıklarını ve sistemin sunduğu parçaları listeler.
  Bir kanıta, parçaya ya da sonuca tıklandığında kaynak görüntüleyici o kaynağa geçer, aralığı
  işaretler, ekranı oraya kaydırır ve klavye odağını işarete taşır. Dar ekranlarda sağ panel
  çekmecedir; tıklama çekmeceyi kapatır ve odağı işarete verir.
- **Ayarlar:** formlar elle yazılmaz; kayıtlı bileşenlerin parametre tanımlarından
  (`ParamSpec`) ve `PIPELINE_PARAMS`’tan üretilir. Her değer `resolveConfig`’ten geçer.
- **Paylaşım bağlantısı:** laboratuvarın bütün durumu (soru, aşama, A ve B yapılandırmalarının
  her değeri) adresteki hash sorgusunda tutulur; örneğin
  `#/lab/pipeline?q=q14&stage=retrieval&ch=structural&ch.maxChars=1200&…&rt.stemming=1&k=5`.
  Sayfa açılınca eksik değerler tamamlanıp adrese yazılır, böylece kopyalanan bağlantı
  varsayılanlar ileride değişse bile aynı çalıştırmayı açar. Bozuk ya da elle değiştirilmiş
  değerler hata vermez, onarılır.
- **Dışa aktarma:** yan yana deney JSON (iki yapılandırma, ham sayılar, sunulan parçalar,
  teşhisler, tüm setin özeti) ve Markdown (aynı içerik Türkçe tablolar hâlinde) olarak indirilir.
- Süreler bir yapılandırma ilk kez çalıştırıldığında `performance.now()` ile ölçülür; aynı
  ayarlara dönüldüğünde önbellekteki o çalıştırma gösterilir.
- Laboratuvar kodu ilk ziyarette ayrı bir paket olarak yüklenir; okuma sayfaları onu indirmez.

## Türkçe katmanı, dersler ve kavram haritası

- **Türkçe katmanı** (`#/lab/turkish`):
  - Tokenizer doğurganlığı: yazılan metin üç tokenizer’la bölünür, sözcük başına token sayısı,
    sözlük dışı token’lar ve sözlük boyutu gösterilir. BPE birleştirme sayısı değiştirildikçe
    tarayıcıda yeniden eğitilir. Örnek kaynakların tamamı için doğurganlık tablosu da verilir.
  - Büyük/küçük harf, ek kırpma ve aksan katlama: her sözcüğün analizdeki her adımı; JavaScript’in
    varsayılan küçük harf dönüşümünün Türkçe I/İ ile ürettiği farklı karakterler kod noktalarıyla.
  - BM25 üzerindeki etki: küçük harf (Türkçe / JavaScript) × ek kırpma × aksan katlama, sekiz
    seçeneğin her biri için değerlendirme setinin tamamı yeniden çalıştırılır; metrikler, bulunan
    kanıt sayısı, “ekler”, “büyük/küçük harf” ve “Türkçe karakterler” etiketli soruların sonucu ve
    dizin sözlüğü boyutu gösterilir. Büyük harf içeren sorular için iki dönüşümün farklı ürettiği
    terimler ve teşhis ayrıca listelenir.
  - Gözlem (yapısal parçalama, varsayılan BM25 ayarları): bu küçük sette, ek kırpma ve aksan
    katlamanın dört birleşiminin hiçbirinde JavaScript dönüşümünün metrikleri Türkçe dönüşümünkinin
    altında kalmıyor; ek kırpma açık, aksan katlama kapalıyken bir kanıt aralığını fazladan buluyor.
    Bunu `src/lab/turkish.test.ts` doğrular. Sayfa bunu gizlemez; setin genelleme için çok küçük
    olduğunu ve yanlış bir dönüşümün sonucu değiştirmemesinin onu doğru yapmadığını yazar.
- **Dersler** (`#/learn/what-is-rag`, `#/learn/tokens`): açıklama, etkileşimli örnek, akılda
  kalacaklar ve çoktan seçmeli alıştırmalar. “RAG nedir?” dersinde getirme gerçekten çalışır,
  dil modeline gidecek istem gerçekten bulunan parçalardan kurulur ama hiçbir yere gönderilmez
  (Simülasyon), üretme adımı “v0.1’de yok” olarak gösterilir. Tokenizer dersindeki alıştırmaların
  doğru cevapları tokenizer’lar çalıştırılarak hesaplanır (`src/learn/tokenExercises.ts`).
- **Kavram haritası** (`#/learn/concept-map`): SVG; her kavram klavyeyle seçilebilir bir
  düğmedir. Seçilen kavramın bağlantıları ve adları vurgulanır, tanımı ve uygulamada nerede
  görüldüğü açılır. v0.1’de olmayan dil modeli kesik çizgiyle gösterilir. Harita verisi testlidir:
  her bağlantı var olan kavramları birleştirir, her sayfa bağlantısı açık bir sayfaya gider.

## Tanıtım sayfası

`#/` adresindeki tanıtım sayfası yan panelleri olmayan, tek sütunlu bir sayfadır. İçindeki her
sayı hesaplanır, hiçbiri elle yazılmaz:

- **Canlı örnek:** değerlendirme setinden büyük harfle yazılmış bir soru (`q19`) yapısal
  parçalama ve BM25 ile sayfa açılırken çalıştırılır. Sorgu terimleri, ilk üç sonuç ve skorları,
  birinci sonuçtaki işaretli kanıt aralığı, üç metrik, teşhis ve ölçülen süre gösterilir. Örneğin
  seçildiği gibi çalıştığını (kanıt ilk sonuçta, teşhis “bulundu”) bir test doğrular.
- **Veri sayıları** (kaynak, soru, kanıt aralığı, teşhis kuralı) paketlenmiş veriden sayılır.
- **I/İ tablosu** iki küçük harf dönüşümünü o anda çalıştırır ve kod noktalarını gösterir.
- Laboratuvar kodu sayfa çizildikten sonra ayrı paket olarak yüklenir; bu sırada iskelet gösterilir.

## Veri

Tüm veri, bu proje için yazılmış özgün Türkçe metinlerdir; konu arıcılıktır.
Kooperatif ve kovan kayıtları **kurgusaldır**.

| Kaynak                                        | Tür       | İçerik                                                           |
| --------------------------------------------- | --------- | ---------------------------------------------------------------- |
| `src/data/sources/bal-arisi-kolonisi.txt`     | Düz metin | Bal arısı kolonisinin yapısı, bal yapımı, oğul verme, varroa     |
| `src/data/sources/kooperatif-el-kitabi.md`    | Markdown  | Kurgusal kooperatifin üyelik, teslim, kayıt ve ekipman kuralları |
| `src/data/sources/kovan-denetimleri.csv`      | CSV       | 20 satırlık kurgusal kovan denetim tablosu                       |

Kaynakların başlık, tarih ve etiket bilgileri `src/data/sources/sources.json` dosyasındadır.

### Değerlendirme seti

`src/data/eval/questions.json` 30 soru içerir: 25’inin cevabı kaynaklarda vardır, 5’inin yoktur.
Cevabı olmayan sorular, kaynaklardaki sözcüklerle bilerek örtüşecek biçimde yazılmıştır; böylece
sistemin “yeterli bilgi yok” diyip diyemediği sınanabilir.

Her cevaplanabilir sorunun bir ya da birkaç **kanıt aralığı** vardır: kaynak kimliği, karakter
aralığı ve o aralıktaki metnin birebir alıntısı. Aralıklar parçalara değil kaynak metne göre
tanımlandığı için parçalama ayarları değişse de geçerli kalır. Aralıklar elle yazılmaz;
`npm run eval:sync` alıntılardan hesaplar, testler her alıntının aralıktaki metinle birebir
aynı olduğunu doğrular.

Sorular, neyi sınamak için yazıldıklarını gösteren etiketler taşır:

| Etiket           | Anlamı                                                                  |
| ---------------- | ----------------------------------------------------------------------- |
| `lexical`        | Soruda kaynaktaki sözcüklerin aynısı geçer                               |
| `morphology`     | Aynı sözcük soruda ve kaynakta farklı eklerle geçer                      |
| `casing`         | Büyük harf ya da İ/ı dönüşümü sonucu etkiler                             |
| `diacritics`     | Soru Türkçe karakterler kullanılmadan yazılmıştır                         |
| `paraphrase`     | Soru, kaynaktaki bilgiyi farklı sözcüklerle sorar                         |
| `numeric`        | Cevap bir sayıdır                                                        |
| `table`          | Kanıt CSV tablosundadır                                                  |
| `multi-evidence` | Birden fazla kanıt aralığı vardır                                        |
| `cross-source`   | Kanıtlar birden fazla kaynaktadır                                        |
| `unanswerable`   | Cevap kaynaklarda yoktur                                                 |

Son dört etiket veriden türetilebildiği için testler bunların veriyle tutarlı olduğunu denetler.

### Değerlendirme sonuçları

[`docs/evaluation.md`](docs/evaluation.md), altı yapılandırma için metrikleri, teşhis sayılarını,
etiket bazında bulunan kanıtları, “yeterli bilgi yok” eşiğinin ayırabildiği aralığı ve soru soru
sonuçları içerir. Dosya `src/lab/evaluationReport.ts` tarafından üretilir (`npm run
eval:report`); bir test dosyanın koddan hesaplanan sonuçla birebir aynı olduğunu denetler, yani
kod değişip rapor güncellenmezse testler başarısız olur.

| Yapılandırma | Recall@k | MRR | nDCG@k | Bulunan kanıt |
| --- | ---: | ---: | ---: | ---: |
| Sabit boyut (varsayılan) | 0,820 | 0,655 | 0,688 | 24 / 29 |
| Sabit boyut + ek kırpma | 0,920 | 0,747 | 0,783 | 26 / 29 |
| Yapısal | 0,860 | 0,807 | 0,811 | 25 / 29 |
| Yapısal + ek kırpma | 0,900 | 0,847 | 0,845 | 25 / 29 |
| Yapısal + ek kırpma + aksan katlama | 0,920 | 0,860 | 0,861 | 26 / 29 |
| Yapısal + JavaScript küçük harf | 0,860 | 0,807 | 0,814 | 25 / 29 |

Öne çıkanlar: hiçbir yapılandırmada “yeterli bilgi yok” eşiği cevapsız soruları
cevaplanabilirlerden tam ayıramıyor; ek kırpma “ekler” ve “farklı ifade” etiketli sorularda
kazandırırken tablo ve çok kanıtlı sorularda kaybettiriyor. Set 30 sorudur; bu farklar genelleme
için değil, laboratuvarda neyin neyi değiştirdiğini görmek içindir.

### Tasarım sistemi

- Renkler `src/styles/tokens.css` içinde açık ve koyu tema için tanımlıdır. Tailwind’in varsayılan
  paleti kapatılmıştır; yalnızca anlamsal jetonlar (`bg-canvas`, `text-ink`, `border-line` …)
  kullanılabilir.
- **Etkileşim için tek vurgu rengi** (petrol, `accent`) vardır: bağlantılar, düğmeler, seçili
  öğeler. Ayrıca bölümlere, ikonlara ve süslemelere renk veren üç **spektrum** tonu vardır: bal
  (`honey`), süsen (`iris`) ve gök (`sky`); her birinin açık ve koyu temada metin ve zemin
  (`-soft`) değeri tanımlıdır. Spektrum tonları bağlantı ya da kontrol için kullanılmaz.
- İmza geçişi vurgu → süsen → bal sırasıyla akar; yalnızca büyük başlıklarda, ince çizgilerde
  ve süslemede kullanılır, gövde metni her zaman düz renktir.
- Durum renkleri (başarılı/uyarı/hata) yalnızca hata teşhisi için ayrılmıştır.
- İzin verilen her renk çifti WCAG AA için **test edilir** (`src/design/tokens.test.ts`): bir renk
  değişikliği kontrastı bozarsa testler başarısız olur.
- Uygulamadaki `#/design-system` sayfası jetonları o anki temadan canlı okuyup kontrastı hesaplar.

### Erişilebilirlik, performans ve hareket

v0.1 için yapılan denetim (`npm run build && npm run preview` üzerinde, Chromium):

- **axe-core** (WCAG 2.0/2.1 A ve AA ile en iyi uygulama kuralları): on rotanın tamamı, açık ve koyu
  temada, 1440 px ve 390 px genişlikte **ihlalsiz**. Hiçbir sayfada yatay kaydırma yok.
- **Lighthouse 12** (tanıtım sayfası, animasyonlu tasarımla): erişilebilirlik 100, en iyi
  uygulamalar 100, SEO 100; performans masaüstünde 100, mobil simülasyonda (yavaş 4G, 4× CPU)
  86–87. Düzen kayması (CLS) 0: geç yüklenen bölümlerin yer tutucuları gerçek içerik kadar yer ayırır.
- Bu denetimde düzeltilenler: kaydırılabilir istem kutusu klavyeyle odaklanabilir oldu; logo
  bağlantısının erişilebilir adı görünen metinle başlıyor; tasarım sistemi sayfası ayrı pakete
  alındı; `robots.txt` eklendi.
- İlk yükte JavaScript 113 KB’tır (gzip). Motion’un düzen ve jest özellikleri (`domMax`) ilk
  çizimden sonra ayrı bir paket olarak yüklenir (`LazyMotion`); sayaç animasyonu Motion yerine
  küçük bir `requestAnimationFrame` döngüsüdür.

Hareket dili:

- Tanıtım sayfasında bölümler görünüme girerken bir kez belirir; sayılar sıfırdan sayar; canlı
  örnekte skor çubukları büyür; kartlar fare imlecini izleyen bir ışık alır; arka planda yavaşça
  kayan renk alanları ve kavram adlarının aktığı bir şerit vardır.
- Uygulamada sayfa değişiminde içerik yumuşakça girer; menüdeki ve boru hattı aşamalarındaki seçili
  gösterge yeni öğeye kayar.

- Tam klavye erişimi, görünür odak halkası, “Ana içeriğe geç” bağlantısı, sayfa değişiminde
  odağın içeriğe taşınması, ekran okuyucu etiketleri.
- İşletim sistemindeki “hareketi azalt” ayarı açıkken CSS animasyonları (renk alanları, şerit,
  geçişler) durur, Motion bileşenleri yer değiştirme animasyonu yapmaz, sayılar doğrudan son
  değerle gösterilir. Ekran okuyucular sayacın yalnızca son değerini duyar; kayan şerit
  süslemedir ve gizlidir (kavram haritası onun erişilebilir karşılığıdır).

## Yayın

Her gönderimde ve pull request’te GitHub Actions; tip denetimi, testler ve derlemeyi çalıştırır
(`.github/workflows/ci.yml`).

GitHub Pages’e yayın isteğe bağlıdır ve şu an **kapalıdır**. Açmak için:

1. **Settings → Pages → Build and deployment → Source: GitHub Actions**
2. **Settings → Secrets and variables → Actions → Variables** altında `PAGES_ENABLED` değişkenini
   `true` olarak ekleyin.

Bundan sonra `main` dalına yapılan her gönderim `dist/` klasörünü Pages’e yayınlar.

### Sürüm çıkarma

`v*.*.*` biçiminde bir etiket gönderildiğinde `.github/workflows/release.yml` çalışır:

1. Etiketin `package.json` sürümüyle aynı olduğunu ve `CHANGELOG.md`’de o sürümün bölümü
   olduğunu denetler.
2. Tip denetimi, testler, değerlendirme seti ve rapor denetimleri ile derlemeyi etiketli commit
   üzerinde yeniden çalıştırır.
3. Derlenmiş siteyi `.tar.gz` olarak paketler ve notları `CHANGELOG.md`’den alınan bir GitHub
   sürümü (release) oluşturur.

Aynı kurallar `src/app/release.test.ts` ve `src/app/version.test.ts` ile etiket gönderilmeden
önce de denetlenir. Yeni sürüm için: `package.json` sürümünü ve `src/app/version.ts`’i artırın,
`CHANGELOG.md`’ye en üste bölüm ekleyin, sonra `git tag -a vX.Y.Z -m "…" && git push origin vX.Y.Z`.

## Aşamalar

| Aşama | Kapsam                                                                    | Durum        |
| ----- | ------------------------------------------------------------------------- | ------------ |
| 0     | İskelet: kurulum, tasarım jetonları, temalar, üç panelli kabuk, CI, Pages | Tamamlandı   |
| 1     | Veri ve sözleşmeler: örnek kaynaklar, 30 soruluk değerlendirme seti, tipler | Tamamlandı   |
| 2     | Çekirdek: tokenizer’lar, normalizasyon, parçalayıcılar, BM25, metrikler   | Tamamlandı   |
| 3     | Pipeline trace ve hata teşhisi                                            | Tamamlandı   |
| 4     | Laboratuvar arayüzü, kanıt paneli, yan yana deney, dışa aktarma, paylaşım | Tamamlandı   |
| 5     | Türkçe katmanı görünümleri, 2 ders modülü, kavram haritası                | Tamamlandı   |
| 6     | Landing page, cilalama, erişilebilirlik ve Lighthouse kontrolü            | Tamamlandı   |
| 7     | Dokümantasyon, değerlendirme sonuçları, v0.1 sürümü                        | Tamamlandı   |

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

[MIT](LICENSE). Sürüm notları: [CHANGELOG.md](CHANGELOG.md).
