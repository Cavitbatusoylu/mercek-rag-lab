# İyi başlangıç görevleri (taslak)

Aşağıdakiler GitHub’da `good first issue` etiketiyle açılmak üzere hazırlanmış taslaklardır. Her biri
küçük, tek bir dosya çevresinde ve mevcut testlerle doğrulanabilir.

---

## 1. Ek kırpıcıya yapım ekleri için test örnekleri ekle

**Etiketler:** `good first issue`, `türkçe`, `test`

`src/core/text/stem.ts` yalnızca çekim eklerini kırpar; `-lık`, `-sız`, `-cı` gibi yapım eklerini
bilerek bırakır. Bu sınırı belgeleyen birim testler eksik.

- [ ] `src/core/text/text.test.ts` içine `bal-cı-lık`, `şeker-siz` gibi örneklerle bugünkü
      davranışı sabitleyen testler ekle.
- [ ] Testin adı davranışın bilinçli olduğunu söylesin (ör. “keeps derivational suffixes”).

**Kabul:** `npm test` geçer; `stem.ts` değişmez.

---

## 2. Türkçe durak sözcük listesini genişlet ve test et

**Etiketler:** `good first issue`, `türkçe`

`src/core/text/stopwords.ts` kısa bir liste içeriyor. Sık geçen birkaç bağlaç ve edat
(“ancak”, “yani”, “üzere”, “dolayı” vb.) eksik.

- [ ] Listeye en fazla 10 sözcük ekle; her birinin neden durak sözcük olduğunu PR’da kısaca yaz.
- [ ] `npm run eval:report` ile değerlendirme sonuçlarının nasıl değiştiğine bak ve raporu ekle.

**Kabul:** `npm run check` ve `npm run eval:report:check` geçer.

---

## 3. CSV yükleyicide noktalı virgül ayırıcı desteği

**Etiketler:** `good first issue`, `yükleme`

Türkiye’de Excel’den dışa aktarılan CSV dosyaları çoğunlukla `;` ile ayrılır.
`src/core/loaders/csv.ts` bugün yalnızca virgülü tanıyor.

- [ ] İlk satıra bakarak ayırıcıyı (`,` ya da `;`) tahmin eden küçük bir fonksiyon ekle.
- [ ] `src/core/loaders/loaders.test.ts` içine iki ayırıcı için de test ekle.

**Kabul:** mevcut CSV testleri bozulmadan yeni testler geçer.

---

## 4. Kaynak görüntüleyicide klavye kısayolu

**Etiketler:** `good first issue`, `erişilebilirlik`, `arayüz`

`src/lab/ui/SourceViewer.tsx` içinde vurgulanan kanıt aralıkları arasında yalnızca fareyle
geçiş yapılabiliyor.

- [ ] `n` / `p` (sonraki / önceki) tuşlarıyla vurgular arasında gezinmeyi ekle.
- [ ] Kısayolu görüntüleyicinin altında küçük bir ipucu metniyle göster.

**Kabul:** klavyeyle denenmiş; “hareketi azalt” açıkken kaydırma animasyonsuz.

---

## 5. Karşılaştırma dışa aktarımında dosya adına tarih ekle

**Etiketler:** `good first issue`, `laboratuvar`

Proje alanı dışa aktarımları dosya adına zaman damgası ekliyor, ama yan yana deney
(`src/lab/ui/ComparePage.tsx`) yalnızca `mercek-karsilastirma-<soru>` adını kullanıyor; aynı soruyu
farklı ayarlarla iki kez indirince dosyalar karışıyor.

- [ ] Dosya adını üreten saf bir fonksiyon yaz (ör. `src/lab/format.ts` içinde) ve sonuna yerel
      tarih-saat ekle.
- [ ] Sabit bir `Date` ile çalışan birim test yaz.

**Kabul:** `npm run check` geçer.

---

## 6. README’deki ekran görüntülerini yenile

**Etiketler:** `good first issue`, `belgeler`

`docs/media/README.md` hangi ekranların çekilmesi gerektiğini listeliyor.

- [ ] Listedeki görselleri çek ve aynı adlarla `docs/media/` altına ekle.
- [ ] GIF 2 MB’ı geçmesin.

**Kabul:** README GitHub’da kırık görsel göstermez.
