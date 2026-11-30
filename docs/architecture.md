# Mimari ve teknik ayrıntılar

Bu belge, Mercek RAG Lab’in iç yapısını anlatır: çekirdek sözleşmeler, bileşenler, pipeline ve
trace, yanıt üretimi, hata teşhisi, laboratuvar, proje alanı, Türkçe katmanı, tasarım sistemi ve
erişilebilirlik denetimi.
Genel tanıtım ve kurulum için [README](../README.md), ölçülen sonuçlar için
[evaluation.md](evaluation.md).

## İçindekiler

- [Klasör yapısı](#klasör-yapısı)
- [Çekirdek sözleşmeler](#çekirdek-sözleşmeler)
- [Çekirdek bileşenler](#çekirdek-bileşenler)
- [Pipeline ve trace](#pipeline-ve-trace)
- [Getirim yöntemleri](#getirim-yöntemleri)
- [Yanıt üretimi ve cevap denetimi](#yanıt-üretimi-ve-cevap-denetimi)
- [Hata teşhisi](#hata-teşhisi)
- [Laboratuvar](#laboratuvar)
- [Proje alanı](#proje-alanı)
- [Türkçe katmanı, dersler ve kavram haritası](#türkçe-katmanı-dersler-ve-kavram-haritası)
- [Tanıtım sayfası](#tanıtım-sayfası)
- [Değerlendirme seti](#değerlendirme-seti)
- [Tasarım sistemi](#tasarım-sistemi)
- [Erişilebilirlik, performans ve hareket](#erişilebilirlik-performans-ve-hareket)

## Klasör yapısı

```text
src/
  app/        uygulama kabuğu, gezinme kaydı, rota tablosu
  core/       veri modeli tipleri, bileşen arayüzleri, kayıt (registry) yapısı
    text/       sözcük bölme, Türkçe normalizasyon, ek kırpma, analiz
    loaders/    düz metin, Markdown ve CSV yükleyicileri
    chunkers/   sabit boyut + örtüşme, yapısal parçalayıcı
    tokenizers/ kelime, karakter ve BPE tokenizer’ları, doğurganlık
    retrievers/ BM25, TF-IDF, LSA (yoğun vektör), hibrit (RRF), doğrusal cebir yardımcıları
    rerankers/  “yok” ve terim yakınlığı yeniden sıralayıcıları
    generators/ alıntılayan yanıt üretici ve istem kurucu
    evaluators/ Recall@k, MRR, nDCG@k
    pipeline/   yapılandırma, alaka değerlendirmesi, hata teşhisi, cevap denetimi, trace
  data/       örnek kaynaklar, değerlendirme seti, ayrıştırma ve doğrulama
  lab/        URL durumu, önbellek, karşılaştırma, dışa aktarma, Türkçe katmanı hesapları
    ui/         boru hattı, yan yana deney ve Türkçe katmanı sayfaları, aşama görünümleri
  workspace/  proje alanı: belge doğrulama, HTML/Word/PDF içe aktarma, saklama, çalıştırma, dışa aktarma
    ui/         girdi, aşamalar ve çıktılar sütunları
  learn/      ders ilerlemesi, kavram haritası verisi, hesaplanan alıştırma cevapları
    ui/         dersler ve kavram haritası
  design/     WCAG kontrast hesabı ve renk jetonu kataloğu
  lib/        hash yönlendirici, tema, güvenli localStorage, medya sorgusu
  pages/      sayfalar (genel bakış, tasarım sistemi, bulunamadı)
    landing/    tanıtım sayfası ve tarayıcıda hesaplanan canlı örnek
  styles/     tasarım jetonları (tokens.css) ve Tailwind eşlemesi (index.css)
  ui/         temel bileşenler (düğme, çekmece, etiket, tema seçici, hareket)
scripts/      değerlendirme seti ofset betiği ve değerlendirme raporu üreticisi
docs/         değerlendirme raporu, bu belge, ekran görüntüleri
```

## Çekirdek sözleşmeler

`src/core/components.ts` sekiz bileşen arayüzünü tanımlar: **Loader**, **Chunker**,
**Tokenizer**, **Retriever**, **Reranker**, **Generator**, **Evaluator** ve **DiagnosisRule**. Her bileşen kimliğini, Türkçe adını ve açıklamasını, “Simülasyon” ya da
“Gerçek algoritma” etiketini ve ayarlarını (`params`) kendisi taşır. Bileşenler bir kayda
(`Registry`) eklenir; varsayılan kayıtlar `createDefaultRegistries()` (`src/core/defaults.ts`)
ile kurulur. Yeni bir bileşen eklemek, mevcut bileşenleri ya da arayüz kodunu değiştirmeyi
gerektirmez.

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

## Çekirdek bileşenler

| Bileşen                              | Etiket           | Not                                                                     |
| ------------------------------------ | ---------------- | ----------------------------------------------------------------------- |
| Düz metin / Markdown / CSV yükleyici | Gerçek algoritma | Satırlar; Markdown’da `#` başlıkları ve başlık yolu; CSV’de RFC 4180     |
| Sabit boyut + örtüşme                | Gerçek algoritma | Karakter cinsinden; isteğe bağlı olarak sözcük ortasından bölmez         |
| Yapısal (başlık tabanlı)             | Gerçek algoritma | Markdown bölümleri, düz metin paragrafları, CSV satır grupları          |
| Kelime / karakter tokenizer’ı        | Simülasyon       | Örnek korpustan sözlük kurar; sözlük dışı token’ları işaretler          |
| BPE tokenizer’ı                      | Simülasyon       | Örnek korpus üzerinde tarayıcıda eğitilir; üretim tokenizer’ı değildir  |
| BM25                                 | Gerçek algoritma | Sıfırdan yazıldı; Türkçe küçük harf, aksan katlama, ek kırpma seçenekli |
| TF-IDF vektör (kosinüs)              | Gerçek algoritma | Yumuşatılmış idf, alt doğrusal tf; terim katkıları kosinüsü verir        |
| LSA yoğun vektör                     | Gerçek algoritma | Rastgeleleştirilmiş SVD ile belgelerden öğrenilen embedding’ler         |
| Hibrit (BM25 + LSA, RRF)             | Gerçek algoritma | Sıra birleştirme; skor 0–1’e normalleştirilir                            |
| Yeniden sıralama: yok                | Gerçek algoritma | Getirim sırasını aynen geçirir (varsayılan)                             |
| Yeniden sıralama: terim yakınlığı    | Simülasyon       | Cross-encoder yeniden sıralayıcıların küçük, açıklanabilir karşılığı    |
| Alıntılayan yanıt üretici            | Simülasyon       | Dil modelinin yerine; cevabı yalnızca kaynak cümlelerinden kurar        |
| Recall@k, MRR, nDCG@k                | Gerçek algoritma | Ayrı ayrı hesaplanır; tanımsızsa 0 değil “tanımsız”                      |

Proje alanının içe aktarıcıları (`src/workspace/importers.ts`) HTML’i ve Word belgelerini
kütüphanesiz Markdown’a çevirir (Word dosyası bir ZIP arşividir; `word/document.xml` tarayıcının
`DecompressionStream` desteğiyle açılır). PDF metni Mozilla pdf.js ile çıkarılır; bu paket yalnızca
bir PDF eklendiğinde yüklenir. Çevrilen metin Markdown yükleyicisiyle okunur.

### Bilinen sınırlılıklar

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
- LSA vektörleri yalnızca eklenen belgelerden öğrenilir. Küçük bir derlemde “anlamsal”
  eşleşme sınırlıdır; boyut sayısı parça sayısına yaklaştıkça LSA, TF-IDF ile aynı sonucu verir
  (tam rankta kosinüs benzerliği korunur; bunu bir test doğrular).
- Hibrit getirimin skoru sıralara dayanır; en iyi aday neredeyse her soruda iki listede de
  birincidir. Bu yüzden “yeterli bilgi yok” eşiği hibritte neredeyse hiç ayırt edici değildir.
- Yanıt üretici çıkarımsaldır: cümleleri birleştirmez, yeniden yazmaz, sayı hesaplamaz. Kanıt
  cümlesini bulur ama soruyu her zaman tam bir cümleyle cevaplamaz.
- PDF’den yalnızca seçilebilir metin çıkarılır; taranmış sayfalarda metin tanıma (OCR) yapılmaz.
  Çok sütunlu PDF’lerde satır sırası bozulabilir. HTML dönüştürücü küçük ve kurala dayalıdır;
  tam bir ayrıştırıcı değildir.

## Pipeline ve trace

```mermaid
flowchart LR
  A[Yükleme] --> B[Parçalama]
  B --> C[Dizinleme]
  C --> D["Getirim<br/>BM25 · TF-IDF · LSA · hibrit"]
  D --> R[Yeniden sıralama]
  R --> E["Sıralama<br/>top-k · yeterli bilgi yok"]
  E --> G["Yanıt üretimi<br/>alıntı + kaynak no"]
  G --> F["Değerlendirme<br/>metrikler · teşhis · cevap denetimi"]
```

Her aşamanın girdisi, çıktısı, kullanılan bileşen, parametreleri ve süresi bir trace nesnesinde
tutulur (`src/core/pipeline/trace.ts`); laboratuvar arayüzü bu trace’i gösterir. Yükleme,
parçalama ve dizinleme bir yapılandırma için bir kez yapılır (`prepareCorpus`); getirim, yeniden
sıralama, sıralama ve yanıt üretimi her soru için ayrı çalışır (`runQuery`), değerlendirme
sorularında ardından metrikler, teşhis ve cevap denetimi gelir (`runQuestion`, `evaluateAll`).
Yapılandırma düz veridir (parçalayıcı, getirici, yeniden sıralayıcı ve üretici kimlikleri,
parametreleri, k, eşik, kapsama) ve bozuk ya da eksik girdi `resolveConfig` ile varsayılanlarla
onarılır.

Tanımlar:

- **Kapsama:** Bir parçanın bir kanıt aralığının ne kadarını içerdiği (0–1). Kapsama en az
  “yeterli kapsama oranı” (varsayılan %80) ise parça o kanıtı **kapsar**.
- **İlgili parça ve kazanç:** En az bir kanıtı kapsayan parça ilgilidir. Kazancı, kapsadığı
  kanıtlar içindeki en yüksek kapsamadır (nDCG’de kısmi alaka).
- **Kesilmiş kanıt metrikleri düşürür:** Hiçbir parça bir kanıtı yeterince kapsamıyorsa, o
  kanıt “hiçbir sıralamada bulunamayacak bir ilgili öğe” olarak sayılır. Böylece parçalamanın
  böldüğü kanıt, sorunun sessizce “tanımsız” olmasına değil, metriklerin düşmesine yol açar.
- **“Yeterli bilgi yok”:** En iyi adayın skoru eşiğin altındaysa sistem hiç parça sunmaz. Eşik
  getiricinin skor ölçeğine bağlıdır (`Retriever.scoreScale`): BM25 için 0–20 aralığında,
  varsayılan 3,0; TF-IDF için 0–1, varsayılan 0,1; LSA ve hibrit için 0–1, varsayılan 0,5.
  Getirici değiştiğinde eşik yeni getiricinin varsayılanına döner. Bu basit bir skor eşiğidir ve hatasız değildir: örnek veride, hem varsayılan
  ayarlarla hem yapısal parçalamayla, cevapsız soruların en yüksek skoru cevaplanabilir
  soruların en düşük skorundan büyüktür. Yani hiçbir eşik iki grubu tam ayıramaz (bunu
  `src/core/pipeline/pipeline.test.ts` doğrular). Laboratuvarın sıralama sekmesi en iyi skoru
  eşikle birlikte gösterir.
- **Recall@k ve nDCG@k** sistemin sunduğu ilk k sonuca bakar. **MRR** k ile sınırlı değildir:
  tüm aday listesine bakar ve ilgili parçanın ne kadar aşağıda kaldığını gösterir. Sistem
  “yeterli bilgi yok” dediyse sunulan liste boştur ve üçü de 0 olur. Ortalamalar, metriğin
  tanımlı olduğu sorular üzerinden alınır ve her metrik ayrı raporlanır.
- **Teşhis kanıta, Recall parçalara bakar.** Örtüşen parçalarda aynı kanıtı iki parça birden
  kapsayabilir; ikisi de ilgili sayılır. Bu yüzden teşhis bir kanıt için “bulundu” derken
  Recall@k 1’in altında kalabilir: öteki kapsayan parça ilk k sonucun dışındadır.
- Sorgu analizi (küçük harf, aksan katlama, ek kırpma) getirim aşamasının içinde yapılır; sonucu
  getirim çıktısındaki sorgu terimleridir. Dizinleme de getirim aşamasının parçası olarak
  kaydedilir ve dizin istatistiklerini (parça sayısı, ortalama terim sayısı, sözlük büyüklüğü)
  içerir.

## Getirim yöntemleri

Bütün getiriciler aynı sözcük analizini (Türkçe küçük harf, aksan katlama, ek kırpma) ayar
olarak sunar; böylece yöntemler aynı terimler üzerinde karşılaştırılabilir.

- **BM25** (`retrievers/bm25.ts`): Okapi BM25, Lucene’deki gibi negatif olmayan idf ile.
- **TF-IDF** (`retrievers/tfidf.ts`): ağırlık `tf · idf`, idf = ln((1 + N) / (1 + df)) + 1;
  isteğe bağlı alt doğrusal tf (1 + ln tf). Skor, L2-normalleştirilmiş vektörlerin kosinüsüdür
  (0–1). Aday kümesi BM25’inkiyle aynıdır; yalnızca sıralama değişir. Her terimin katkısı
  ayrı ayrı gösterilir ve toplamları skoru verir.
- **LSA** (`retrievers/lsa.ts`): parça × terim TF-IDF matrisinin kesik tekil değer ayrışımı,
  Halko–Martinsson–Tropp rastgeleleştirilmiş algoritmasıyla (Gauss çizimi, iki kuvvet
  yinelemesi, küçük matrisin Jacobi öz ayrışımı; `retrievers/linalg.ts`). Parçanın embedding’i
  satırının gizli r boyuta izdüşümüdür; sorgu aynı biçimde izdüşürülür ve kosinüs benzerliği
  alınır. Her parçanın bir skoru olduğundan, benzerliği “aday eşiği”nin altında kalanlar aday
  sayılmaz; böylece teşhisteki “getirilmemiş / sıralamada düşmüş” ayrımı korunur. Rastgele
  çizim sabit tohumludur; aynı belgeler her zaman aynı vektörleri verir.
- **Hibrit** (`retrievers/hybrid.ts`): BM25 ve LSA ayrı ayrı çalışır; sıralar Karşılıklı Sıra
  Birleştirme ile birleşir: `Σ 1 / (k + sıra)`, olası en yüksek değere bölünerek 0–1 aralığına
  getirilir. Her aday iki listedeki sırasını ve katkısını (`fusion`) taşır.
- **Terim yakınlığı yeniden sıralayıcısı** (`rerankers/rerankers.ts`): parçada eşleşen sorgu
  terimlerinin hepsini içeren en küçük sözcük penceresi bulunur; yakınlık = eşleşen terim sayısı
  / pencere genişliği. Çarpan = 1 + ağırlık × yakınlık × kapsama. Her aday önceki skorunu, sırasını
  ve çarpanın gerekçesini (`rerank`) taşır; sıralama, metrikler ve teşhis yeni sıraya bakar.

## Yanıt üretimi ve cevap denetimi

Üretici (`generators/extractive.ts`) bir dil modelinin yerini alır ama yeni cümle yazmaz:

1. Sunulan her parça cümlelere bölünür (CSV parçalarında her satır “sütun: değer” çiftlerine
   çevrilir); Markdown başlıkları atlanır. Her cümle kaynaktaki karakter aralığını bilir.
2. Soru getiricinin analiziyle (ve isteğe bağlı ek kırpmayla) terimlere çevrilir; Türkçe soru
   ve bağlaç sözcükleri (`text/stopwords.ts`) çıkarılır.
3. Her terim cümleler arasında ne kadar nadir olduğuna göre ağırlıklanır:
   `w(t) = ln(1 + (S + 1) / (sf(t) + 1))`. Bir cümlenin **desteği**, içerdiği terimlerin
   ağırlıkları toplamının tüm terimlerin ağırlıkları toplamına oranıdır (0–1).
4. Desteği eşiğin (varsayılan 0,4) üstündeki cümlelerden en iyisi ve en iyinin en az %60’ı kadar
   destekli olanlar (en fazla 2) seçilir; örtüşen parçalardaki aynı cümle bir kez sayılır.
   Cümleler kaynak sırasıyla, sunulan parçanın numarasıyla (`[1]`) yazılır.
5. Hiçbir cümle eşiğe ulaşmazsa cevap “yeterli bilgi yok”tur (`reason: 'no-support'`);
   sıralama hiç parça sunmadıysa da öyledir (`reason: 'no-context'`).

Bir dil modeline verilecek istem (`generators/prompt.ts`) aynı parçalardan, aynı numaralarla
kurulur; gösterilir ve kopyalanabilir ama hiçbir yere gönderilmez.

**Cevap denetimi** (`checkAnswer`, `pipeline/pipeline.ts`): değerlendirme sorularında her kanıt
aralığı için cevaptaki bir cümlenin onunla örtüşüp örtüşmediğine bakılır. Sonuç soru başına
tektir: kanıta dayalı (her kanıt alıntılandı), kısmen kanıta dayalı, kanıt dışı, gereksiz
“yeterli bilgi yok”; cevapsız sorularda doğru “yeterli bilgi yok” ya da uydurma riski (cevap
verildi). Rapordaki “Yanıt üretimi” tablosu bu sonuçları sayar.

## Hata teşhisi

Kural tabanlıdır, dil modeli kullanmaz. Cevaplanabilir sorularda her kanıt aralığı için tam
olarak bir sonuç verilir. Kurallar pipeline sırasıyla denenir, böylece en erken neden
raporlanır:

| Sonuç                        | Koşul                                                                | Vurgulanan aşama |
| ---------------------------- | -------------------------------------------------------------------- | ---------------- |
| Kesilmiş kanıt               | Kanıtı yeterince kapsayan hiçbir parça yok                           | Parçalama        |
| Getirilmemiş                 | Kapsayan parça var ama aday listesinde yok                           | Getirim          |
| Gereksiz “yeterli bilgi yok” | Kapsayan parça aday listesinde, ama en iyi skor eşiğin altında kaldı | Sıralama         |
| Sıralamada düşmüş            | Kapsayan parça aday listesinde ama ilk k sonucun dışında             | Sıralama         |
| Bulundu                      | Kapsayan parça ilk k sonuç içinde                                    | Değerlendirme    |

Cevabı kaynaklarda olmayan sorularda sonuç ya **doğru biçimde “yeterli bilgi yok”** ya da
**yanlış kanıt sunuldu** olur. “Gereksiz ‘yeterli bilgi yok’” bilerek ayrı bir sınıftır;
aksi halde cevaplanabilir bir soruda sistemin yanlışlıkla susması başka bir hata gibi
görünürdü. Her teşhis, dayandığı hesaplanmış değerleri (kapsama oranı, sıra, skor, eşik) ve
Türkçe bir açıklamayı taşır.

## Laboratuvar

İki sayfadan oluşur. İkisi de aynı pipeline’ı çalıştırır; gösterilen her sayı o anda
tarayıcıda hesaplanır.

- **Boru hattı** (`#/lab/pipeline`): değerlendirme setinden bir soru ya da serbest bir soru
  seçilir; yükleme, parçalama, getirim, sıralama (yeniden sıralama dahil), yanıt üretimi ve
  değerlendirme aşamaları sekme olarak gezilir. Her sekme ölçülen süreyi ve çıktıyı gösterir; aşamayı bir bileşen çalıştırıyorsa
  onun etiketini de (Simülasyon / Gerçek algoritma). Sıralama kararı ve değerlendirme düzeni
  bileşen değil, boru hattının kendi mantığıdır ve öyle yazılır. Gösterilenler: belgeler,
  parçalar ve kanıtla örtüşmeleri, sorgu terimleri, skorlar ve terim katkıları (hibritte iki
  listedeki sıralar), yeniden sıralamanın önceki/yeni sırası ve çarpanı, eşik ve k kararı,
  kaynak numaralı cevap ve cümlelerinin kaynağı, metrikler, teşhis ve cevap denetimi. Serbest soruda doğru kanıt bilinmediği için metrik ve teşhis
  hesaplanmaz; uydurma puan gösterilmez.
- **Yan yana deney** (`#/lab/compare`): aynı soru iki yapılandırmayla (A ve B) çalıştırılır.
  Metrik farkları (B − A), kanıt başına teşhis değişimi ve iki tarafın sunduğu sonuçlar yan
  yana gösterilir; aynı iki yapılandırma tüm değerlendirme setinde de karşılaştırılır. İki
  taraf kaynakları aynı biçimde parçalıyorsa her parçanın diğer taraftaki sırası gösterilir.
  Parçalama farklıysa aynı kimlikli parçalar farklı metinler olduğu için sıra eşleştirmesi
  yapılmaz ve bu açıkça yazılır.
- **Kanıt paneli:** sağ panel sorunun kanıt aralıklarını ve sistemin sunduğu parçaları
  listeler. Bir kanıta, parçaya ya da sonuca tıklandığında kaynak görüntüleyici o kaynağa
  geçer, aralığı işaretler, ekranı oraya kaydırır ve klavye odağını işarete taşır. Dar
  ekranlarda sağ panel çekmecedir; tıklama çekmeceyi kapatır ve odağı işarete verir.
- **Ayarlar:** formlar elle yazılmaz; kayıtlı bileşenlerin parametre tanımlarından
  (`ParamSpec`) ve `PIPELINE_PARAMS`’tan üretilir. Her değer `resolveConfig`’ten geçer.
- **Paylaşım bağlantısı:** laboratuvarın bütün durumu (soru, aşama, A ve B yapılandırmalarının
  her değeri) adresteki hash sorgusunda tutulur; örneğin
  `#/lab/pipeline?q=q14&stage=retrieval&ch=structural&ch.maxChars=1200&…&rt.stemming=1&rr=none&gen=extractive&…&k=5`.
  Eşik, yalnızca getirici aynı kaldıkça temel yapılandırmadan devralınır.
  Sayfa açılınca eksik değerler tamamlanıp adrese yazılır, böylece kopyalanan bağlantı
  varsayılanlar ileride değişse bile aynı çalıştırmayı açar. Bozuk ya da elle değiştirilmiş
  değerler hata vermez, onarılır.
- **Dışa aktarma:** yan yana deney JSON (iki yapılandırma, ham sayılar, sunulan parçalar,
  teşhisler, tüm setin özeti) ve Markdown (aynı içerik Türkçe tablolar hâlinde) olarak
  indirilir.
- Süreler bir yapılandırma ilk kez çalıştırıldığında `performance.now()` ile ölçülür; aynı
  ayarlara dönüldüğünde önbellekteki o çalıştırma gösterilir.
- Laboratuvar kodu ilk ziyarette ayrı bir paket olarak yüklenir; okuma sayfaları onu indirmez.

## Proje alanı

`#/lab/workspace` (`src/workspace/`), ziyaretçinin kendi belgeleriyle aynı pipeline’ı çalıştırır.
Uygulama kabuğu bu sayfada `fill` düzeninde açılır: üst çubuk kalır, gezinme bir çekmeceye taşınır
ve sayfa kendi üç sütununu çizer (64 rem altında sekmeler).

- **Girdi** (`ui/InputPanel.tsx`): dosya bırakma/seçme (.txt, .md, .markdown, .csv, .html, .htm,
  .docx, .pdf; metin dosyası başına 1 MB, Word/PDF başına 15 MB, en fazla 20 belge, toplam
  2 milyon karakter), metin ya da HTML kaynağı yapıştırma, örnek projeyi yükleme,
  belgeleri yeniden adlandırma ve kaldırma, soru ve son sorular, ayar formu (`ConfigForm`).
  Her belge `createDocument` ile doğrulanır ve kanonik metne çevrilir; neyin değiştiği (BOM,
  satır sonları, NFC) kaydedilir ve yükleme aşamasında gösterilir.
- **Aşamalar** (`ui/StagesPanel.tsx`): yükleme, parçalama, dizinleme, sorgu analizi, getirim,
  sıralama ve yanıt üretimi açılır kartlar hâlindedir. Yükleme, parçalama, getirim, sıralama ve
  yanıt üretimi laboratuvarın kendi görünümleridir (`LoadingView`, `ChunkingView`,
  `RetrievalView`, `RankingView`, `GenerationView`); kaynak listesi parametre olarak verilir.
  Sorgu analizi her terim için geçtiği parça sayısını ve idf’i verir (`queryTermStats`); bu değer
  parçalar getiricinin analiziyle yeniden okunarak sayılır, bu yüzden terim dökümü olmayan
  getiricilerde (LSA, hibrit) de kesindir.
- **Çıktılar** (`ui/OutputPanel.tsx`): karar, kaynak numaralı cevap (her cümle için “Kaynakta
  göster”), sunulan parçalar (eşleşen sözcükler getiricinin `analyze` çıktısıyla işaretlenir;
  hibritte liste sıraları, yeniden sıralamada çarpan), istem önizlemesi (Simülasyon, hiçbir yere
  gönderilmez), JSON ve Markdown dışa aktarma (cevap ve kaynakları dahil). Doğru kanıt bilinmediği için metrik ve teşhis hesaplanmaz.
- **Saklama** (`store.ts`): belgeler, soru, son sorular ve ayarlar `mercek:v1:workspace`
  anahtarında tutulur; okunurken her kayıt doğrulanır, bozuk olan atılır. Tarayıcı yazmaya izin
  vermezse arayüz projenin yenilemede kaybolacağını söyler.
- Proje alanında BM25 için “yeterli bilgi yok” eşiği 1,0’dan başlar (`WORKSPACE_MIN_SCORE`): az
  parçalı bir sette idf, dolayısıyla skorlar düşüktür. 0–1 ölçekli getiricilere geçildiğinde
  kendi varsayılanları kullanılır (`workspaceMinScore`).

## Türkçe katmanı, dersler ve kavram haritası

**Türkçe katmanı** (`#/lab/turkish`):

- **Tokenizer doğurganlığı:** yazılan metin üç tokenizer’la bölünür; sözcük başına token
  sayısı, sözlük dışı token’lar ve sözlük boyutu gösterilir. BPE birleştirme sayısı
  değiştirildikçe tarayıcıda yeniden eğitilir. Örnek kaynakların tamamı için doğurganlık
  tablosu da verilir.
- **Büyük/küçük harf, ek kırpma ve aksan katlama:** her sözcüğün analizdeki her adımı;
  JavaScript’in varsayılan küçük harf dönüşümünün Türkçe I/İ ile ürettiği farklı karakterler
  kod noktalarıyla.
- **BM25 üzerindeki etki:** küçük harf (Türkçe / JavaScript) × ek kırpma × aksan katlama;
  sekiz seçeneğin her biri için değerlendirme setinin tamamı yeniden çalıştırılır. Metrikler,
  bulunan kanıt sayısı, “ekler”, “büyük/küçük harf” ve “Türkçe karakterler” etiketli soruların
  sonucu ve dizin sözlüğü boyutu gösterilir. Büyük harf içeren sorular için iki dönüşümün
  farklı ürettiği terimler ve teşhis ayrıca listelenir.
- **Gözlem** (yapısal parçalama, varsayılan BM25 ayarları): bu küçük sette, ek kırpma ve aksan
  katlamanın dört birleşiminin hiçbirinde JavaScript dönüşümünün metrikleri Türkçe
  dönüşümünkinin altında kalmıyor; ek kırpma açık, aksan katlama kapalıyken bir kanıt aralığını
  fazladan buluyor. Bunu `src/lab/turkish.test.ts` doğrular. Sayfa bunu gizlemez; setin
  genelleme için çok küçük olduğunu ve yanlış bir dönüşümün sonucu değiştirmemesinin onu doğru
  yapmadığını yazar.

**Dersler** (`#/learn/what-is-rag`, `#/learn/tokens`): açıklama, etkileşimli örnek, akılda
kalacaklar ve çoktan seçmeli alıştırmalar. “RAG nedir?” dersinde getirme gerçekten çalışır;
dil modeline gidecek istem gerçekten bulunan parçalardan kurulur ama hiçbir yere gönderilmez;
üretme adımında alıntılayan üreticinin cevabı, elle yazılmış referans cevapla yan yana
gösterilir (Simülasyon). Tokenizer dersindeki
alıştırmaların doğru cevapları tokenizer’lar çalıştırılarak hesaplanır
(`src/learn/tokenExercises.ts`). İlerleme `localStorage`’da `mercek:v1:progress` anahtarında
tutulur.

**Kavram haritası** (`#/learn/concept-map`): SVG; her kavram klavyeyle seçilebilir bir
düğmedir. Seçilen kavramın bağlantıları ve adları vurgulanır, tanımı ve uygulamada nerede
görüldüğü açılır. Yanıt üretici de haritada çalışan bir kavramdır; uygulamada bulunmayan bir
kavram eklenirse kesik çizgiyle gösterilir. Harita verisi
testlidir: her bağlantı var olan kavramları birleştirir, her sayfa bağlantısı açık bir sayfaya
gider.

## Tanıtım sayfası

`#/` adresindeki tanıtım sayfası yan panelleri olmayan, tek sütunlu bir sayfadır. İçindeki her
sayı hesaplanır, hiçbiri elle yazılmaz:

- **Canlı örnek:** değerlendirme setinden büyük harfle yazılmış bir soru (`q19`) yapısal
  parçalama ve BM25 ile sayfa açılırken çalıştırılır. Sorgu terimleri, ilk üç sonuç ve
  skorları, birinci sonuçtaki işaretli kanıt aralığı, üç metrik, teşhis ve ölçülen süre
  gösterilir. Örneğin seçildiği gibi çalıştığını (kanıt ilk sonuçta, teşhis “bulundu”) bir
  test doğrular.
- **Veri sayıları** (kaynak, soru, kanıt aralığı, teşhis kuralı) paketlenmiş veriden sayılır.
- **I/İ tablosu** iki küçük harf dönüşümünü o anda çalıştırır ve kod noktalarını gösterir.
- Laboratuvar kodu sayfa çizildikten sonra ayrı paket olarak yüklenir; bu sırada iskelet
  gösterilir.

## Değerlendirme seti

`src/data/eval/questions.json` 30 soru içerir: 25’inin cevabı kaynaklarda vardır, 5’inin
yoktur. Cevabı olmayan sorular, kaynaklardaki sözcüklerle bilerek örtüşecek biçimde
yazılmıştır; böylece sistemin “yeterli bilgi yok” diyip diyemediği sınanabilir.

Her cevaplanabilir sorunun bir ya da birkaç **kanıt aralığı** vardır: kaynak kimliği, karakter
aralığı ve o aralıktaki metnin birebir alıntısı. Aralıklar parçalara değil kaynak metne göre
tanımlandığı için parçalama ayarları değişse de geçerli kalır. Aralıklar elle yazılmaz;
`npm run eval:sync` alıntılardan hesaplar, testler her alıntının aralıktaki metinle birebir
aynı olduğunu doğrular.

| Etiket           | Anlamı                                                     |
| ---------------- | ---------------------------------------------------------- |
| `lexical`        | Soruda kaynaktaki sözcüklerin aynısı geçer                  |
| `morphology`     | Aynı sözcük soruda ve kaynakta farklı eklerle geçer         |
| `casing`         | Büyük harf ya da İ/ı dönüşümü sonucu etkiler                |
| `diacritics`     | Soru Türkçe karakterler kullanılmadan yazılmıştır            |
| `paraphrase`     | Soru, kaynaktaki bilgiyi farklı sözcüklerle sorar            |
| `numeric`        | Cevap bir sayıdır                                           |
| `table`          | Kanıt CSV tablosundadır                                     |
| `multi-evidence` | Birden fazla kanıt aralığı vardır                           |
| `cross-source`   | Kanıtlar birden fazla kaynaktadır                           |
| `unanswerable`   | Cevap kaynaklarda yoktur                                    |

Son dört etiket veriden türetilebildiği için testler bunların veriyle tutarlı olduğunu
denetler. Rapor [evaluation.md](evaluation.md) `src/lab/evaluationReport.ts` tarafından
üretilir (`npm run eval:report`); bir test dosyanın koddan hesaplanan sonuçla birebir aynı
olduğunu denetler.

## Tasarım sistemi

- Renkler `src/styles/tokens.css` içinde açık ve koyu tema için tanımlıdır. Tailwind’in
  varsayılan paleti kapatılmıştır; yalnızca anlamsal jetonlar (`bg-canvas`, `text-ink`,
  `border-line` …) kullanılabilir.
- **Etkileşim için tek vurgu rengi** (petrol, `accent`) vardır: bağlantılar, düğmeler, seçili
  öğeler. Bölümlere, ikonlara ve süslemelere renk veren üç **spektrum** tonu vardır: bal
  (`honey`), süsen (`iris`) ve gök (`sky`); her birinin açık ve koyu temada metin ve zemin
  (`-soft`) değeri tanımlıdır. Spektrum tonları bağlantı ya da kontrol için kullanılmaz.
- İmza geçişi vurgu → süsen → bal sırasıyla akar; yalnızca büyük başlıklarda, ince çizgilerde
  ve süslemede kullanılır, gövde metni her zaman düz renktir.
- Durum renkleri (başarılı/uyarı/hata) yalnızca hata teşhisi için ayrılmıştır.
- İzin verilen her renk çifti WCAG AA için **test edilir** (`src/design/tokens.test.ts`): bir
  renk değişikliği kontrastı bozarsa testler başarısız olur.
- `#/design-system` sayfası jetonları o anki temadan canlı okuyup kontrastı hesaplar.
- Yazı tipleri (IBM Plex Sans ve Mono) uygulamayla birlikte paketlenir.

## Erişilebilirlik, performans ve hareket

v0.1.0 sürümünde yapılan denetim (`npm run build && npm run preview` üzerinde, Chromium). v1.0.0’da
eklenen ekranlar aynı bileşenlerle ve aynı kurallarla yazıldı, ancak bu ölçümler yeniden
çalıştırılmadı:

- **axe-core** (WCAG 2.0/2.1 A ve AA ile en iyi uygulama kuralları): on rotanın tamamı, açık
  ve koyu temada, 1440 px ve 390 px genişlikte **ihlalsiz**. Hiçbir sayfada yatay kaydırma
  yok.
- **Lighthouse 12** (tanıtım sayfası, animasyonlu tasarımla): erişilebilirlik 100, en iyi
  uygulamalar 100, SEO 100; performans masaüstünde 100, mobil simülasyonda (yavaş 4G, 4× CPU)
  86–87. Düzen kayması (CLS) 0: geç yüklenen bölümlerin yer tutucuları gerçek içerik kadar yer
  ayırır.
- Denetimde düzeltilenler: kaydırılabilir istem kutusu klavyeyle odaklanabilir oldu; logo
  bağlantısının erişilebilir adı görünen metinle başlıyor; tasarım sistemi sayfası ayrı pakete
  alındı; `robots.txt` eklendi.
- İlk yükte JavaScript yaklaşık 115 KB’tır (gzip). PDF desteği (pdf.js) yalnızca bir PDF
  eklendiğinde yüklenen ayrı pakettir. Motion’un düzen ve jest özellikleri (`domMax`) ilk
  çizimden sonra ayrı bir paket olarak yüklenir (`LazyMotion`); sayaç animasyonu Motion yerine
  küçük bir `requestAnimationFrame` döngüsüdür.
- Tam klavye erişimi, görünür odak halkası, “Ana içeriğe geç” bağlantısı, sayfa değişiminde
  odağın içeriğe taşınması, ekran okuyucu etiketleri.

Hareket dili:

- Tanıtım sayfasında bölümler görünüme girerken bir kez belirir; sayılar sıfırdan sayar; canlı
  örnekte skor çubukları büyür; kartlar fare imlecini izleyen bir ışık alır; arka planda
  yavaşça kayan renk alanları ve kavram adlarının aktığı bir şerit vardır.
- Uygulamada sayfa değişiminde içerik yumuşakça girer; menüdeki ve boru hattı aşamalarındaki
  seçili gösterge yeni öğeye kayar.
- Ortak hareket parçaları `src/ui/motion/kit.tsx` içindedir: `Burst` (renkli parçacıklar),
  `GrowBar` (büyüyen çubuk), `Collapse` (yükseklik animasyonuyla açılan alan), `Flash`
  (değişen değerin bir an parlaması) ve ortak yay (`SPRING`).
- Her sayfada başlık yükselerek gelir, bölümler kaydırınca belirir; düğmeler basınca hafifçe
  küçülür. Tema değişince yeni tema seçilen düğmeden daire hâlinde yayılır (View Transitions
  API; desteklemeyen tarayıcıda ve “hareketi azalt”ta doğrudan değişir).
- Derslerde doğru cevap parçacık ve dönen onay işaretiyle, yanlış cevap sallanmayla karşılanır;
  alıştırma ilerleme çubuğu dolar, ders tamamlanınca kutlama yapılır.
- Laboratuvarda aşama değişince içerik sekmenin yönünden kayar; skor çubukları büyür; değişen
  metrik ve özetler parlar; Türkçe katmanında token’lar yazarken sırayla belirir; kavram
  haritasında seçilen kavram büyür, ayrıntısı ve bağlantı etiketleri belirerek gelir.
- Proje alanında çalıştırma akışı aşamaları sırayla yakar (yalnızca sırayı gösterir; süreler
  ölçülen sürelerdir), sonuçlar sırayla gelir ve eşleşen sözcükler tek tek boyanır.
- İşletim sistemindeki “hareketi azalt” ayarı açıkken CSS animasyonları durur, Motion
  bileşenleri yer değiştirme animasyonu yapmaz, sayılar doğrudan son değerle gösterilir.
  Ekran okuyucular sayacın yalnızca son değerini duyar; kayan şerit süslemedir ve gizlidir
  (kavram haritası onun erişilebilir karşılığıdır).
