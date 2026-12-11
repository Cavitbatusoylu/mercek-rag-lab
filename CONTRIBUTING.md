# Katkıda bulunma

Mercek RAG Lab’e katkı vermek istediğin için teşekkürler! Bu belge, değişikliğinin hızlı ve
sorunsuz birleşmesi için gerekenleri özetler.

## Başlamadan önce

- Küçük düzeltmeler (yazım hatası, belge, küçük hata) için doğrudan pull request açabilirsin.
- Daha büyük bir değişiklik (yeni bileşen, yeni sayfa, mimari değişiklik) için önce bir issue aç
  ve yaklaşımı konuşalım.
- İlk katkı için küçük görevler: [`docs/good-first-issues.md`](docs/good-first-issues.md).
- Güvenlik açıklarını issue olarak değil, [`SECURITY.md`](SECURITY.md)’deki yolla bildir.

## Geliştirme ortamı

Gereksinim: Node.js 22.12+ (`.nvmrc`) ve npm.

```bash
git clone https://github.com/<kullanıcı-adın>/mercek-rag-lab.git
cd mercek-rag-lab
npm install
npm run dev
```

Göndermeden önce her şeyin geçtiğinden emin ol:

```bash
npm run check        # tip denetimi + testler + derleme
npm run eval:check   # değerlendirme setindeki aralıklar güncel mi?
```

Değerlendirme sonuçlarını etkileyen bir değişiklik yaptıysan `npm run eval:report` ile
`docs/evaluation.md` dosyasını yeniden üret ve değişikliğe ekle.

## İlkeler

- **Dürüstlük:** arayüzdeki her sayı gerçekten hesaplanmalı. Yeni bir bileşen standart tanıma
  tam uyuyorsa _Gerçek algoritma_, küçültülmüş bir eğitim karşılığıysa _Simülasyon_ olarak
  etiketlenmeli.
- **Tarayıcıda kal:** sunucu, analitik ya da dış servis çağrısı ekleme.
- **Bağımlılıklar:** yeni bir bağımlılık yalnızca gerçekten gerekiyorsa eklenmeli; PR açıklamasında
  nedenini yaz.
- **Türkçe öncelikli:** arayüz metinleri Türkçedir; kod, tanımlayıcılar ve kod yorumları
  İngilizcedir.
- **Erişilebilirlik:** klavyeyle kullanılabilirlik, “hareketi azalt” ayarı ve renk kontrastı korunmalı.

## Yeni bir bileşen eklemek

`src/core/components.ts` içindeki ilgili arayüzü (`Loader`, `Chunker`, `Retriever`, `Reranker`,
`Generator`, `Evaluator`) uygula ve `src/core/defaults.ts`’teki kayda ekle. Ayar formları ve
paylaşım bağlantıları parametre tanımlarından otomatik üretilir. Bileşenin yanına birim testi yaz
(`*.test.ts`).

## Commit ve pull request

- Commit mesajları [Conventional Commits](https://www.conventionalcommits.org/) biçimindedir,
  İngilizce, kısa ve emir kipindedir:
  - `feat(lab): add a scenario picker`
  - `fix(layout): keep the inspector inside the viewport`
  - `docs: explain the hybrid retriever`
  - `test(core): cover empty documents in BM25`
- Bir pull request tek bir konuya odaklansın; ilgisiz düzenlemeleri ayrı gönder.
- PR şablonundaki kontrol listesini doldur; arayüz değişikliklerinde ekran görüntüsü ekle.

## Davranış

Saygılı, yapıcı ve sabırlı ol. Herkes bir yerden başlar; soru sormak her zaman serbest.

Katkıların projenin [MIT lisansı](LICENSE) altında yayımlanır.
