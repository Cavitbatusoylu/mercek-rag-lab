# Sürüm notları

Biçim [Keep a Changelog](https://keepachangelog.com/tr/1.1.0/) düzenini, sürüm numaraları
[Anlamsal Sürümleme](https://semver.org/lang/tr/) kurallarını izler.

## v1.1.0 (2026-12-01)

Açıklamalar sadeleşti ve etkileşimli hâle geldi.

### Öğrenme
- Boru hattının her aşamasında yeni **“Basitçe anlat”** kartı: günlük hayattan bir benzetme, aşamanın
  neden önemli olduğu ve sayfada hemen denenebilecek küçük deneyler. Kart katlanabilir; tercih bu
  tarayıcıda hatırlanır. Proje alanında yalnızca açıklama gösterilir.
- **RAG nedir?** dersi açık kitap / kapalı kitap benzetmesiyle yeniden yazıldı; etkileşimli örnek
  artık adım adım açılır (“Sonraki adım”, “Hepsini göster”, “Baştan izle”).
- **Tokenizer** dersi Lego benzetmesi, üç yöntemi yan yana gösteren kartlar ve tıklanabilir örnek
  sözcüklerle güncellendi. “Doğurganlık” yerine **token/sözcük oranı** kullanılıyor (Türkçe katmanı
  sayfasında da).
- **Kavram haritasında** “Akışı adım adım izle” turu: veri belgeden değerlendirmeye kadar kavram
  kavram takip edilir.
- **Genel bakış** sayfasında “Nereden başlamalıyım?” kartları.

### Paylaşım
- Bağlantı önizlemesi: `og:image` (1200 × 630), `og:url` ve `twitter:card` eklendi; bağlantı
  LinkedIn ve benzeri sitelerde görselli bir kartla görünür.

## v1.0.0 (2026-11-30)

İlk tam sürüm. RAG boru hattının bütün aşamaları artık uygulamada çalışır: yükleme, parçalama,
getirim, yeniden sıralama, sıralama, yanıt üretimi ve değerlendirme. Uygulama hâlâ tamamen
tarayıcıda çalışır; hesap, sunucu, analitik ve dış servis çağrısı yoktur, hiçbir model indirilmez.

### Yanıt üretimi
- Yeni **alıntılayan yanıt üretici** (_Simülasyon_): cevabı yalnızca sunulan parçalardaki cümlelerden
  kurar, her cümleye kaynak numarası (`[1]`) ekler ve cümlenin kaynaktaki karakter aralığını bilir.
  Cümleler, sorgu terimlerini (nadirliğe göre ağırlıklı) ne kadar desteklediklerine göre seçilir;
  Türkçe soru ve bağlaç sözcükleri (“kaç”, “nedir”, “hangi”…) yok sayılır, isteğe bağlı ek kırpma
  çekimli biçimleri eşleştirir. Hiçbir cümle yeterince desteklemiyorsa “yeterli bilgi yok” der.
- Boru hattında yeni **Yanıt üretimi** aşaması: cevap, cümlelerin kaynağı (“Kaynakta göster”),
  değerlendirme sorularında kanıtla karşılaştırma ve bir dil modeline gidecek istem.
- Değerlendirmede cevap denetimi: kanıta dayalı, kısmen kanıta dayalı, kanıt dışı, gereksiz / doğru
  “yeterli bilgi yok”, uydurma riski. `docs/evaluation.md` yeni “Yanıt üretimi” tablosunu içerir.
- Proje alanında cevap kartı, dışa aktarmada (JSON ve Markdown) cevap ve kaynakları; yan yana
  deneyde iki tarafın cevabı; “RAG nedir?” dersinde üçüncü adım (üretme) artık çalışır.

### Getirim ve yeniden sıralama
- **TF-IDF vektör araması** (kosinüs benzerliği, alt doğrusal tf seçeneği, terim katkıları).
- **LSA yoğun vektör araması**: parça × terim matrisinin rastgeleleştirilmiş tekil değer ayrışımıyla
  belgelerden öğrenilen embedding’ler; ortak sözcük olmadan da eşleşme bulabilir; sabit tohumla
  her seferinde aynı sonuç.
- **Hibrit arama**: BM25 ve LSA sıraları Karşılıklı Sıra Birleştirme (RRF) ile birleştirilir;
  her adayın iki listedeki sırası gösterilir.
- **Terim yakınlığı yeniden sıralayıcısı** (_Simülasyon_): sorgu terimleri birbirine yakın geçen
  adayları öne alır; sıralama aşamasında önceki/yeni sıra ve çarpan tablosu.
- “Yeterli bilgi yok” eşiği artık getiricinin skor ölçeğine uyar (BM25 0–20, diğerleri 0–1);
  getirici değişince eşik o getiricinin varsayılanına döner, paylaşılan bağlantılarda taşınmaz.

### Belge içe aktarma
- Proje alanı **HTML (web sayfası)**, **Word (.docx)** ve **PDF** dosyalarını da kabul eder.
  HTML ve Word kütüphanesiz dönüştürülür (başlıklar bölüm, listeler ve tablolar satır olur);
  PDF metni Mozilla pdf.js ile, yalnızca PDF eklendiğinde yüklenen ayrı bir paketle çıkarılır ve
  her sayfa “Sayfa n” bölümü olur. Word ve PDF için dosya sınırı 15 MB.
- “Metin yaz” alanında yapıştırılan HTML kaynağı da metne çevrilebilir.

### Tutarlılık
- “v0.1’de yok” ifadeleri kaldırıldı; boru hattı panelindeki “kendi dosyanı yükleme yok” ve
  “Türkçe katmanı hazırlanıyor” gibi artık doğru olmayan notlar düzeltildi.
- Kavram haritasındaki “Dil modeli (yok)” düğümü çalışan “Yanıt üretici” kavramı oldu.
- Tanıtım ve genel bakış sayfalarında altı aşamalı yolculuk ve “bilinçli tercihler” bölümü;
  sürüm rozeti `APP_VERSION`’dan okunur.

### Testler
- Yeni testler: TF-IDF (elle hesaplanmış örnek), LSA (tam rankta kosinüsün korunması, ortak sözcük
  olmadan eşleşme, belirlenimcilik), doğrusal cebir yardımcıları, RRF (elle hesaplanmış örnek),
  yakınlık yeniden sıralayıcısı, yanıt üretici (cümle bölme, CSV satırları, durak sözcükler,
  çekilme nedenleri, yinelenen cümle), cevap denetimi, aşama trace’leri, yapılandırma ölçekleri,
  bağlantı kodlaması, HTML/Word/ZIP/PDF içe aktarma, proje alanı dışa aktarması.

### Proje alanı
- Yeni `#/lab/workspace` sayfası: kendi belgelerinle (.txt, .md, .csv dosyası ya da yapıştırılan metin) küçük bir
  RAG projesi kurulur. Solda girdi (belgeler, soru, ayarlar), ortada yedi aşamanın ayrıntısı (yükleme, parçalama,
  dizinleme, sorgu analizi, getirim, sıralama, yanıt üretimi), sağda çıktılar (karar, vurgulu sonuç parçaları,
  istem önizlemesi, JSON ve Markdown dışa aktarma). Dar ekranda üç bölüm sekmeye dönüşür.
- Sorgu analizi her terimin kaç parçada geçtiğini ve BM25 idf değerini gösterir; sonuçlarda BM25’in eşleştirdiği
  sözcükler, getiricinin kendi analiziyle işaretlenir.
- Küçük belge setlerinde skorlar düşük olduğu için proje alanında “yeterli bilgi yok” eşiği 1,0’dan başlar;
  sistem susarsa eşiği tek tıkla en iyi skorun altına indiren bir düğme vardır.
- Belgeler, sorular ve ayarlar yalnızca bu tarayıcıda (`mercek:v1:workspace`) tutulur ve tek düğmeyle silinir.
- Tanıtım sayfasındaki “Laboratuvarı aç” düğmeleri artık proje alanını açar.
- Girdi sütununda her zaman açık bir “Metin yaz” alanı vardır: metin yazılır ya da yapıştırılır, biçimi (düz
  metin, Markdown, CSV) seçilir; başlık boş bırakılırsa ilk satırdan alınır.

- Proje alanında hareket: “Çalıştır”a basınca aşamalar sırayla yanar (ilerleme çizgisi dolar, çalışan aşamanın
  kenarında ışık dolaşır); cevap bulununca karar kartından renkli parçacıklar saçılır, “yeterli bilgi yok”ta kart
  hafifçe sallanır; sonuç kartları sırayla gelir, skor çubukları büyür, eşleşen sözcükler sırayla boyanır. Aşama
  kartları yükseklik animasyonuyla açılır, eklenen belgeler kayarak girer, kaldırılanlar daralarak çıkar, değişen
  sayılar bir an parlar, dar ekranda sekme göstergesi kayar. Animasyon yalnızca aşamaların sırasını gösterir;
  ekrandaki süreler ölçülen sürelerdir. “Hareketi azalt” açıkken hareket yoktur.

### Logo, mobil ve telefona kurulum
- Yeni logo: metin satırlarının üzerinde duran bir mercek; merceğin altındaki satır bal sarısıyla işaretli
  (kaynakta kanıtı vurgulamak). Üst çubuk, sekme ikonu ve ana ekran ikonları aynı logoyu kullanır
  (`public/logo.svg`, `public/logo-maskable.svg`, `public/icons/`).
- Uygulama telefona kurulabilir: web uygulaması bildirimi (`manifest.webmanifest`), Android için maskelenebilir
  ikonlar, iOS için `apple-touch-icon`. Kurulan uygulama kendi penceresinde, Mercek adıyla açılır.
- Çevrimdışı açılış: bir kez açılan sayfalar service worker ile önbelleğe alınır; bağlantı yokken uygulama yine
  açılır. Yalnızca aynı kaynaktan gelen GET istekleri önbelleğe alınır, hiçbir veri gönderilmez.
- Dar ekranlar: telefonda form alanları 16 px yazıyla gösterilir (iOS odaklanınca sayfayı büyütmez), dokunmada
  çift dokunma gecikmesi yoktur, üst çubukta marka adı 360 px genişlikte iki satıra bölünmez, tanıtım sayfasında
  telefonda da uygulamayı açan bir bağlantı vardır, aşama kartlarındaki “Aşamayı aç” ipucu dokunmatik ekranda
  görünür.
- Bazı sayfalarda (proje alanı, tokens dersi, Türkçe katmanı, yan yana deney) sayfanın tamamı fazladan kayıyor
  ve altta boş alan kalıyordu: kaydırılan bölmelerdeki ekran okuyucu metinleri bölmeden taşıp belgeyi uzatıyordu.
  Kaydırılan ve kırpılan bütün bölmeler artık içeriklerini kendi içinde tutar; bir test bunu korur.
- Proje alanında belge eklenmeden değiştirilen ayarlar artık sayfa yenilenince kaybolmaz.
- Vercel yayını için `vercel.json`: derlenmiş dosyalar kalıcı önbelleğe alınır, sayfa ve service worker her
  ziyarette yenilenir; temel güvenlik başlıkları eklenir.
- Yeni testler: proje alanı deposu, laboratuvar URL durumu, Türkçe sayı biçimleri, yapılandırma açıklamaları,
  manifest/ikon/service worker/Vercel tutarlılığı.

### Hareket (uygulamanın tamamı)
- Sayfa başlıkları yükselerek gelir, bölümler kaydırınca belirir, düğmeler basınca hafifçe küçülür.
- Tema değişince yeni tema seçilen düğmeden daire hâlinde yayılır; tema ikonları seçilince döner.
- Dersler: doğru cevapta parçacık ve dönen onay işareti, yanlış cevapta sallanma; seçilen seçenek kayar;
  alıştırma ilerleme çubuğu dolar; ders tamamlanınca kutlama; “RAG nedir?” örneği değişince sonuç yeniden gelir;
  akılda kalacaklar sırayla belirir.
- Laboratuvar: boru hattında aşama içeriği sekmenin yönünden kayar, skor çubukları büyür, değişen aşama
  özetleri ve metrikler parlar; yan yana deneyde değişen sayılar parlar; Türkçe katmanında token’lar sırayla
  belirir; kavram haritasında seçilen kavram büyür, ayrıntı ve bağlantı etiketleri belirerek gelir.
- Ortak hareket parçaları `src/ui/motion/kit.tsx` içinde toplandı. “Hareketi azalt” açıkken hareket yoktur.

### Düzeltmeler
- Derslerdeki “Cevabı kontrol et”, proje alanındaki “Belge olarak ekle” ve “Çalıştır” düğmeleri artık hiçbir
  zaman pasif durmaz: eksik bir şey varsa basıldığında ne yapılması gerektiğini söyler.
- Kaynak penceresinde işareti kaldırmak ya da başka belgeye geçmek pencereyi kapatmaz.
- Tanıtım sayfasının alt bilgisindeki GitHub bağlantıları kaldırıldı: depo özel olduğu için ziyaretçilere 404 veriyordu.

### Tasarım
- Renk paleti genişletildi: etkileşim vurgusunun yanına bal, süsen ve gök spektrum tonları (açık ve
  koyu tema, tüm metin/zemin çiftleri WCAG AA testli).
- Tanıtım sayfası yeniden tasarlandı: kayan renk alanları, geçişli başlık, ışık izi dolaşan canlı
  örnek kartı, büyüyen skor çubukları, sayan rakamlar, kavram şeridi, imleci izleyen kartlar,
  akan aşama çizgisi, koyu kapanış paneli.
- Uygulama: üstte geçişli çizgi, sayfa geçiş animasyonu, menüde ve aşama sekmelerinde kayan seçili
  gösterge, renkli bölüm işaretleri, başlık altında geçişli çizgi, düğmelerde gölge.
- Motion özellikleri sonradan yüklenir (`LazyMotion`); “hareketi azalt” her yerde geçerlidir.

## v0.1.0 (2026-11-29)

İlk sürüm. Tamamen tarayıcıda çalışır; hesap, sunucu, analitik ve dil modeli yoktur.

### Öğrenme
- Tanıtım sayfası (`#/`): bir değerlendirme sorusunu sayfa açılırken gerçekten çalıştıran canlı
  örnek, paketlenmiş veriden sayılan veri özetleri, Türkçe I/İ dönüşümü karşılaştırması.
- Genel bakış, “RAG nedir?” ve “Tokenizer ve token kavramı” dersleri; cevapları hesaplanan
  alıştırmalar; ilerleme yalnızca `localStorage`’da.
- Etkileşimli, klavyeyle gezilebilir kavram haritası.

### Laboratuvar
- Boru hattı: yükleme → parçalama → getirim → sıralama → değerlendirme, aşama aşama trace.
- Yan yana deney: iki yapılandırma, metrik farkları, teşhis değişimleri, JSON ve Markdown dışa aktarma.
- Türkçe katmanı: tokenizer doğurganlığı, büyük/küçük harf ve ek kırpma adımları, sekiz analiz
  seçeneğinin BM25’e etkisi.
- Tüm laboratuvar durumu paylaşılabilir bağlantıda.

### Çekirdek
- Düz metin, Markdown ve CSV yükleyicileri; sabit boyut ve yapısal parçalayıcılar.
- Kelime, karakter ve BPE tokenizer’ları (Simülasyon).
- Sıfırdan BM25; Türkçe küçük harf, aksan katlama ve heuristik ek kırpma seçenekleri.
- Recall@k, MRR, nDCG@k; kanıt kapsamasına dayalı alaka; kural tabanlı hata teşhisi.

### Veri ve değerlendirme
- Arıcılık konulu üç özgün kaynak, 30 soruluk değerlendirme seti (25 cevaplanabilir, 29 kanıt aralığı).
- `docs/evaluation.md`: altı yapılandırmanın sonuçları; koddan üretilir ve testle güncel tutulur.

### Kalite
- WCAG AA kontrastı testlerle denetlenen tasarım jetonları, açık ve koyu tema, hareketi azaltma desteği.
- axe-core ile on rotada ihlal yok; Lighthouse erişilebilirlik, en iyi uygulamalar ve SEO 100.
- Etiketle tetiklenen sürüm iş akışı: sürüm/changelog denetimi, tüm testler, paketlenmiş site.
