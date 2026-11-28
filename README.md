# Mercek RAG Lab

> **English summary.** Mercek RAG Lab is an interactive, Turkish-first learning lab that takes
> Retrieval-Augmented Generation (RAG) systems apart so you can look inside each stage. It runs
> entirely in the browser: no account, no backend, no analytics, no model downloads. Every
> component is labelled either _Simulation_ or _Real algorithm_. Version 0.1 contains **no
> language model and no production tokenizer**. This is an educational product, not a research
> tool. Status: stage 5 of 7 (lab, Turkish layer, two lessons and a concept map work; the landing page is not built yet).

RAG sistemlerini bileşenlerine ayırıp içine bakmayı sağlayan, Türkçe odaklı, tamamen tarayıcıda
çalışan, hesap ve kurulum gerektirmeyen etkileşimli bir eğitim laboratuvarı.

Bu bir araştırma aracı değil, bir **eğitim ürünüdür**.

> **Durum:** Aşama 5 (Türkçe katmanı ve dersler). Laboratuvar (boru hattı, kanıt paneli, yan
> yana deney, dışa aktarma, paylaşım bağlantısı), Türkçe katmanı, iki ders ve etkileşimli kavram
> haritası hazır. Tanıtım (landing) sayfası henüz yok; `#/` doğrudan öğrenme alanına açılır.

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
```

### Teknik temel

Vite, React, TypeScript, Tailwind CSS, Radix UI (erişilebilir bileşenler), Motion (animasyon),
Vitest (test). Backend yoktur. Yönlendirme hash tabanlıdır (`#/learn`), bu yüzden GitHub Pages
gibi statik barındırmada sunucu ayarı gerekmez.

### Klasör yapısı (şimdilik)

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
  styles/     tasarım jetonları (tokens.css) ve Tailwind eşlemesi (index.css)
  ui/         temel bileşenler (düğme, çekmece, etiket, tema seçici, hareket)
scripts/      değerlendirme seti ofset betiği (bağımlılıksız, Node ile çalışır)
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
| 1     | Veri ve sözleşmeler: örnek kaynaklar, 30 soruluk değerlendirme seti, tipler | Tamamlandı   |
| 2     | Çekirdek: tokenizer’lar, normalizasyon, parçalayıcılar, BM25, metrikler   | Tamamlandı   |
| 3     | Pipeline trace ve hata teşhisi                                            | Tamamlandı   |
| 4     | Laboratuvar arayüzü, kanıt paneli, yan yana deney, dışa aktarma, paylaşım | Tamamlandı   |
| 5     | Türkçe katmanı görünümleri, 2 ders modülü, kavram haritası                | Tamamlandı   |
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
