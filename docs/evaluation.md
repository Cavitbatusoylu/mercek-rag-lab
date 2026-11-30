# Değerlendirme sonuçları

> Bu dosya `npm run eval:report` ile üretilir; elle düzenlemeyin. Testler dosyanın koddan
> hesaplanan sonuçlarla birebir aynı olduğunu denetler (`src/lab/evaluationReport.test.ts`).
> Laboratuvarda aynı sayılar tarayıcıda yeniden hesaplanır.

Değerlendirme seti 30 sorudan oluşur: 25 sorunun cevabı kaynaklarda
vardır (29 kanıt aralığı), 5 sorunun yoktur. Getirim
(retrieval) metriklerle ve kanıt teşhisiyle, üretilen cevap ise kanıt aralıklarından alıntı yapıp
yapmadığıyla değerlendirilir. Cevaplar, sunulan parçalardaki cümleleri alıntılayan üreticiyle kurulur.
Set küçüktür ve tek bir konuyu (arıcılık) kapsar; buradaki farklar genelleme için değil, laboratuvarda
neyin neyi değiştirdiğini görmek içindir.

## Yapılandırmalar

Belirtilmeyen her ayar varsayılandır: k = 5, yeterli kapsama %80, Türkçe küçük harf, BM25 k1 = 1,2 ve
b = 0,75, LSA 24 boyut, RRF k = 60. “Yeterli bilgi yok” eşiği getiricinin skor ölçeğine göre değişir:
BM25 için 3, TF-IDF için 0,1, LSA ve hibrit için 0,5. Yanıt üretici en fazla 2 cümle alır, cümle
desteği eşiği 0,4’tür.

| Yapılandırma | Parçalayıcı | Getirici | Analiz | Yeniden sıralama | Parça sayısı | Sözlük |
| --- | --- | --- | --- | --- | ---: | ---: |
| Sabit boyut (varsayılan) | Sabit boyut + örtüşme | BM25 | küçük harf: Türkçe, aksan katlama: kapalı, ek kırpma: kapalı | Yok (getirim sırası korunur) | 27 | 553 |
| Sabit boyut + ek kırpma | Sabit boyut + örtüşme | BM25 | küçük harf: Türkçe, aksan katlama: kapalı, ek kırpma: açık | Yok (getirim sırası korunur) | 27 | 457 |
| Yapısal | Yapısal (başlık tabanlı) | BM25 | küçük harf: Türkçe, aksan katlama: kapalı, ek kırpma: kapalı | Yok (getirim sırası korunur) | 40 | 553 |
| Yapısal + ek kırpma | Yapısal (başlık tabanlı) | BM25 | küçük harf: Türkçe, aksan katlama: kapalı, ek kırpma: açık | Yok (getirim sırası korunur) | 40 | 457 |
| Yapısal + ek kırpma + aksan katlama | Yapısal (başlık tabanlı) | BM25 | küçük harf: Türkçe, aksan katlama: açık, ek kırpma: açık | Yok (getirim sırası korunur) | 40 | 453 |
| Yapısal + JavaScript küçük harf | Yapısal (başlık tabanlı) | BM25 | küçük harf: JavaScript, aksan katlama: kapalı, ek kırpma: kapalı | Yok (getirim sırası korunur) | 40 | 555 |
| Yapısal + terim yakınlığı | Yapısal (başlık tabanlı) | BM25 | küçük harf: Türkçe, aksan katlama: kapalı, ek kırpma: kapalı | Terim yakınlığı | 40 | 553 |
| Yapısal + TF-IDF | Yapısal (başlık tabanlı) | TF-IDF vektör (kosinüs) | küçük harf: Türkçe, aksan katlama: kapalı, ek kırpma: kapalı | Yok (getirim sırası korunur) | 40 | 553 |
| Yapısal + LSA | Yapısal (başlık tabanlı) | LSA yoğun vektör (gizli anlam) | küçük harf: Türkçe, aksan katlama: kapalı, ek kırpma: kapalı | Yok (getirim sırası korunur) | 40 | 553 |
| Yapısal + hibrit (BM25 + LSA) | Yapısal (başlık tabanlı) | Hibrit (BM25 + LSA, RRF) | küçük harf: Türkçe, aksan katlama: kapalı, ek kırpma: kapalı | Yok (getirim sırası korunur) | 40 | 553 |

## Metrikler

Ortalamalar metriğin tanımlı olduğu sorular üzerinden alınır; metrikler tek bir puanda birleştirilmez.

| Yapılandırma | Recall@k | MRR | nDCG@k | Bulunan kanıt |
| --- | ---: | ---: | ---: | ---: |
| Sabit boyut (varsayılan) | 0,820 | 0,655 | 0,688 | 24 / 29 |
| Sabit boyut + ek kırpma | 0,920 | 0,747 | 0,783 | 26 / 29 |
| Yapısal | 0,860 | 0,807 | 0,811 | 25 / 29 |
| Yapısal + ek kırpma | 0,900 | 0,847 | 0,845 | 25 / 29 |
| Yapısal + ek kırpma + aksan katlama | 0,920 | 0,860 | 0,861 | 26 / 29 |
| Yapısal + JavaScript küçük harf | 0,860 | 0,807 | 0,814 | 25 / 29 |
| Yapısal + terim yakınlığı | 0,860 | 0,807 | 0,814 | 25 / 29 |
| Yapısal + TF-IDF | 0,900 | 0,849 | 0,854 | 26 / 29 |
| Yapısal + LSA | 0,900 | 0,852 | 0,856 | 26 / 29 |
| Yapısal + hibrit (BM25 + LSA) | 0,900 | 0,853 | 0,856 | 26 / 29 |

## Hata teşhisi

Cevaplanabilir sorularda kanıt aralığı başına, cevapsız sorularda soru başına bir sonuç.

| Yapılandırma | Bulundu | Kesilmiş kanıt | Getirilmemiş | Sıralamada düşmüş | Gereksiz “yeterli bilgi yok” | Doğru “yeterli bilgi yok” | Yanlış kanıt sunuldu |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Sabit boyut (varsayılan) | 24 | 0 | 3 | 0 | 2 | 1 | 4 |
| Sabit boyut + ek kırpma | 26 | 0 | 1 | 1 | 1 | 0 | 5 |
| Yapısal | 25 | 0 | 1 | 1 | 2 | 2 | 3 |
| Yapısal + ek kırpma | 25 | 0 | 0 | 3 | 1 | 0 | 5 |
| Yapısal + ek kırpma + aksan katlama | 26 | 0 | 0 | 2 | 1 | 1 | 4 |
| Yapısal + JavaScript küçük harf | 25 | 0 | 1 | 1 | 2 | 2 | 3 |
| Yapısal + terim yakınlığı | 25 | 0 | 1 | 1 | 2 | 2 | 3 |
| Yapısal + TF-IDF | 26 | 0 | 1 | 2 | 0 | 0 | 5 |
| Yapısal + LSA | 26 | 0 | 2 | 1 | 0 | 0 | 5 |
| Yapısal + hibrit (BM25 + LSA) | 26 | 0 | 1 | 2 | 0 | 0 | 5 |

## Yanıt üretimi

Soru başına bir sonuç. Cevaptaki bir cümle bir kanıt aralığıyla örtüşüyorsa o kanıt cevapta alıntılanmış
sayılır. Üretici, sıralama parça sunsa bile hiçbir cümle soruyu yeterince desteklemiyorsa “yeterli bilgi
yok” der; cevapsız sorularda bu ikinci bir güvenlik ağıdır.

| Yapılandırma | Kanıta dayalı | Kısmen kanıta dayalı | Kanıt dışı | Gereksiz “yeterli bilgi yok” | Doğru “yeterli bilgi yok” | Uydurma riski: cevap verildi |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Sabit boyut (varsayılan) | 14 | 2 | 3 | 6 | 5 | 0 |
| Sabit boyut + ek kırpma | 16 | 2 | 2 | 5 | 5 | 0 |
| Yapısal | 14 | 2 | 4 | 5 | 5 | 0 |
| Yapısal + ek kırpma | 16 | 2 | 3 | 4 | 3 | 2 |
| Yapısal + ek kırpma + aksan katlama | 16 | 2 | 3 | 4 | 4 | 1 |
| Yapısal + JavaScript küçük harf | 14 | 1 | 4 | 6 | 5 | 0 |
| Yapısal + terim yakınlığı | 14 | 2 | 4 | 5 | 5 | 0 |
| Yapısal + TF-IDF | 15 | 2 | 4 | 4 | 3 | 2 |
| Yapısal + LSA | 15 | 2 | 4 | 4 | 4 | 1 |
| Yapısal + hibrit (BM25 + LSA) | 15 | 2 | 4 | 4 | 4 | 1 |

## Soru etiketlerine göre bulunan kanıtlar

| Etiket | Sabit boyut (varsayılan) | Sabit boyut + ek kırpma | Yapısal | Yapısal + ek kırpma | Yapısal + ek kırpma + aksan katlama | Yapısal + JavaScript küçük harf | Yapısal + terim yakınlığı | Yapısal + TF-IDF | Yapısal + LSA | Yapısal + hibrit (BM25 + LSA) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| sözcük eşleşmesi (`lexical`) | 11 / 12 | 11 / 12 | 12 / 12 | 12 / 12 | 12 / 12 | 12 / 12 | 12 / 12 | 12 / 12 | 12 / 12 | 12 / 12 |
| ekler (`morphology`) | 14 / 17 | 16 / 17 | 15 / 17 | 16 / 17 | 16 / 17 | 15 / 17 | 15 / 17 | 16 / 17 | 16 / 17 | 16 / 17 |
| büyük/küçük harf (`casing`) | 4 / 4 | 4 / 4 | 4 / 4 | 3 / 4 | 3 / 4 | 4 / 4 | 4 / 4 | 4 / 4 | 4 / 4 | 4 / 4 |
| Türkçe karakterler (`diacritics`) | 0 / 1 | 1 / 1 | 0 / 1 | 0 / 1 | 0 / 1 | 0 / 1 | 0 / 1 | 0 / 1 | 0 / 1 | 0 / 1 |
| farklı ifade (`paraphrase`) | 7 / 11 | 9 / 11 | 7 / 11 | 8 / 11 | 9 / 11 | 7 / 11 | 7 / 11 | 8 / 11 | 8 / 11 | 8 / 11 |
| sayı (`numeric`) | 12 / 12 | 12 / 12 | 12 / 12 | 11 / 12 | 11 / 12 | 12 / 12 | 12 / 12 | 12 / 12 | 12 / 12 | 12 / 12 |
| tablo (`table`) | 8 / 9 | 7 / 9 | 8 / 9 | 6 / 9 | 7 / 9 | 8 / 9 | 8 / 9 | 8 / 9 | 8 / 9 | 8 / 9 |
| birden çok kanıt (`multi-evidence`) | 7 / 8 | 6 / 8 | 7 / 8 | 5 / 8 | 6 / 8 | 7 / 8 | 7 / 8 | 7 / 8 | 7 / 8 | 7 / 8 |
| kaynaklar arası (`cross-source`) | 2 / 2 | 2 / 2 | 2 / 2 | 2 / 2 | 2 / 2 | 2 / 2 | 2 / 2 | 2 / 2 | 2 / 2 | 2 / 2 |

## “Yeterli bilgi yok” eşiği

Eşik tek bir skordur. Cevapsız soruların en yüksek skoru cevaplanabilir soruların en düşük skorundan
büyükse hiçbir eşik iki grubu tam ayıramaz. Skorlar getiriciye göre farklı ölçektedir; satırlar yalnızca
kendi içinde karşılaştırılmalıdır.

| Yapılandırma | Cevapsız soruların en yüksek skoru | Cevaplanabilir soruların en düşük skoru | Tam ayrılabilir mi? |
| --- | ---: | ---: | --- |
| Sabit boyut (varsayılan) | 5,972 | 1,404 | hayır |
| Sabit boyut + ek kırpma | 6,823 | 2,667 | hayır |
| Yapısal | 7,918 | 0,805 | hayır |
| Yapısal + ek kırpma | 8,960 | 1,552 | hayır |
| Yapısal + ek kırpma + aksan katlama | 8,960 | 1,089 | hayır |
| Yapısal + JavaScript küçük harf | 7,918 | 0,805 | hayır |
| Yapısal + terim yakınlığı | 9,237 | 0,805 | hayır |
| Yapısal + TF-IDF | 0,362 | 0,180 | hayır |
| Yapısal + LSA | 0,950 | 0,541 | hayır |
| Yapısal + hibrit (BM25 + LSA) | 1,000 | 0,992 | hayır |

## Soru soru sonuçlar: Yapısal

| Soru | Metin | En iyi skor | Recall@k | MRR | nDCG@k | Teşhis | Cevap |
| --- | --- | ---: | ---: | ---: | ---: | --- | --- |
| q01 | Yazın güçlü bir kolonide kaç arı bulunur? | 10,632 | 1,000 | 1,000 | 1,000 | Bulundu | Kanıta dayalı |
| q02 | Ana arı bir günde kaç yumurta bırakabilir? | 14,415 | 1,000 | 1,000 | 1,000 | Bulundu | Kanıta dayalı |
| q03 | İşçi arılar yaz döneminde ne kadar yaşar? | 9,340 | 1,000 | 1,000 | 1,000 | Bulundu | Kanıta dayalı |
| q04 | Erkek arıların kovandaki görevi nedir? | 6,697 | 1,000 | 1,000 | 1,000 | Bulundu | Kanıta dayalı |
| q05 | Bal olgunlaştığında nem oranı ne kadardır? | 5,045 | 1,000 | 0,500 | 0,631 | Bulundu | Kanıta dayalı |
| q06 | Arılar uzaktaki çiçeklerin yerini birbirine nasıl bildirir? | 11,641 | 1,000 | 1,000 | 1,000 | Bulundu | Kanıt dışı |
| q07 | Propolis ne işe yarar? | 3,339 | 1,000 | 1,000 | 1,000 | Bulundu | Kanıt dışı |
| q08 | Oğul verirken kovandan kimler ayrılır? | 4,317 | 1,000 | 0,333 | 0,500 | Bulundu | Gereksiz “yeterli bilgi yok” |
| q09 | Arılar kışın nasıl ısınır? | 2,006 | 0,000 | 0,000 | 0,000 | Gereksiz “yeterli bilgi yok” | Gereksiz “yeterli bilgi yok” |
| q10 | varroa arilara nasil zarar verir | 0,805 | 0,000 | 0,000 | 0,000 | Gereksiz “yeterli bilgi yok” | Gereksiz “yeterli bilgi yok” |
| q11 | Yıllık üyelik aidatı ne kadar? | 15,128 | 1,000 | 1,000 | 1,000 | Bulundu | Kanıta dayalı |
| q12 | Kooperatife kimler üye olabilir? | 10,690 | 1,000 | 1,000 | 1,000 | Bulundu | Kanıt dışı |
| q13 | Bal teslim haftaları ne zaman? | 8,063 | 1,000 | 1,000 | 1,000 | Bulundu | Kanıta dayalı |
| q14 | Nemi yüksek olan bala ne olur? | 3,471 | 0,000 | 0,000 | 0,000 | Getirilmemiş | Kanıt dışı |
| q15 | Etiketsiz kaplar teslim alınır mı? | 5,789 | 1,000 | 1,000 | 1,000 | Bulundu | Kanıta dayalı |
| q16 | Denetim sonuçları kaç gün içinde kayıt defterine işlenmeli? | 12,914 | 1,000 | 1,000 | 1,000 | Bulundu | Kanıta dayalı |
| q17 | Amerikan yavru çürüklüğü görülürse ne yapılmalı? | 8,997 | 1,000 | 1,000 | 1,000 | Bulundu | Kanıta dayalı |
| q18 | Ekipman temizlenmeden iade edilirse ne kadar ücret alınır? | 12,537 | 1,000 | 1,000 | 1,000 | Bulundu | Kanıta dayalı |
| q19 | KOOPERATİF GENEL KURULU HANGİ GÜN TOPLANIR? | 10,757 | 1,000 | 1,000 | 1,000 | Bulundu | Kanıta dayalı |
| q20 | Varroa oranı yüzde 3'ü geçen kovanlar için kooperatif ne yapar? | 15,114 | 1,000 | 1,000 | 1,000 | Bulundu | Kanıta dayalı |
| q21 | YK-08 kovanından haziran denetiminde kaç kilo bal bekleniyordu? | 4,215 | 1,000 | 1,000 | 1,000 | Bulundu | Gereksiz “yeterli bilgi yok” |
| q22 | Denetimlerde ana arısı olmadığı görülen kovanlar hangileri? | 4,491 | 0,500 | 0,333 | 0,307 | Bulundu, Sıralamada düşmüş | Gereksiz “yeterli bilgi yok” |
| q23 | YK-07 kovanı oğul verdi mi? | 9,601 | 1,000 | 1,000 | 0,920 | Bulundu, Bulundu | Kanıta dayalı |
| q24 | YK-05 kovanında ilaçlamadan sonra varroa oranı ne oldu? | 3,667 | 1,000 | 1,000 | 1,000 | Bulundu, Bulundu | Kısmen kanıta dayalı |
| q25 | YK-09 kovanı için neden ilaçlama takvimi istendi? | 12,385 | 1,000 | 1,000 | 0,920 | Bulundu, Bulundu | Kısmen kanıta dayalı |
| q26 | Yıllık aidat kredi kartıyla ödenebilir mi? | 7,918 | tanımsız | tanımsız | tanımsız | Yanlış kanıt sunuldu | Doğru “yeterli bilgi yok” |
| q27 | Bir işçi arı kaç kez sokabilir? | 7,117 | tanımsız | tanımsız | tanımsız | Yanlış kanıt sunuldu | Doğru “yeterli bilgi yok” |
| q28 | Kooperatif üyelerden balın kilosunu kaç liraya alıyor? | 2,837 | tanımsız | tanımsız | tanımsız | Doğru “yeterli bilgi yok” | Doğru “yeterli bilgi yok” |
| q29 | Dere Boyu'ndaki kovanlarda hangi varroa ilacı kullanıldı? | 2,380 | tanımsız | tanımsız | tanımsız | Doğru “yeterli bilgi yok” | Doğru “yeterli bilgi yok” |
| q30 | Ana arı kaç yıl yaşar? | 3,750 | tanımsız | tanımsız | tanımsız | Yanlış kanıt sunuldu | Doğru “yeterli bilgi yok” |

## Okurken akılda tutulacaklar

- Ek kırpma heuristiktir; bazı sorularda sonucu iyileştirir, bazılarında kötüleştirir.
- JavaScript’in varsayılan küçük harf dönüşümü Türkçe için hatalıdır. Bu küçük sette metrikleri
  düşürmemesi onu doğru yapmaz: “I/İ” içeren sözcükler farklı terimlere dönüşür, sadece bu sorularda
  sonucu değiştirmez.
- Recall@k ve nDCG@k sunulan ilk k sonuca, MRR tüm aday listesine bakar. Sistem “yeterli bilgi yok”
  dediğinde sunulan liste boştur ve üç metrik de 0 olur.
- Örtüşen parçalarda aynı kanıtı iki parça kapsayabilir; teşhis “bulundu” derken Recall@k 1’in altında
  kalabilir.
- LSA vektörleri bu üç kaynaktan öğrenilir; bu kadar küçük bir derlemde “anlamsal” eşleşme sınırlıdır ve
  sonuçlar TF-IDF’e yakındır. Hibrit getirimin skoru sıralara dayandığı için eşik burada neredeyse hiç
  ayırt edici değildir; cevapsız soruları ayırmada yanıt üreticinin cümle desteği eşiği daha etkilidir.
- Yanıt üretici yalnızca alıntı yapar: “kanıta dayalı” bir cevap, kanıt cümlesini içerir ama soruyu
  her zaman tam cümleyle cevaplamaz.
