# Sürüm notları

## Yayımlanmamış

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
