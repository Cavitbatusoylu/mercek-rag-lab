# Güvenlik politikası

> **English summary.** Please report vulnerabilities privately through GitHub's
> [private vulnerability reporting](https://github.com/Cavitbatusoylu/mercek-rag-lab/security/advisories/new),
> not in public issues. Only the latest release is supported.

## Desteklenen sürümler

Yalnızca en son sürüm (ve `main` dalı) güvenlik düzeltmesi alır.

## Açık bildirme

Bir güvenlik açığı bulduysan lütfen **herkese açık bir issue açma**. Bunun yerine GitHub'ın gizli
bildirim formunu kullan:
[Güvenlik açığı bildir](https://github.com/Cavitbatusoylu/mercek-rag-lab/security/advisories/new).

Bildirimde şunlar yardımcı olur: etkilenen sayfa ya da dosya, açığı yeniden üretme adımları ve
olası etkisi. Bildirimlere birkaç gün içinde dönüş yapılır; düzeltme yayımlandıktan sonra
bildirene (istersen) teşekkür edilir.

## Kapsam

Mercek tamamen tarayıcıda çalışan statik bir uygulamadır: sunucu, veritabanı, hesap ya da analitik
yoktur ve kullanıcı belgeleri yalnızca tarayıcının `localStorage` alanında tutulur. Bu yüzden en
olası açık türleri şunlardır:

- İçe aktarılan belgelerden (HTML, Word, PDF, CSV) kaynaklanan betik çalıştırma (XSS)
- Paylaşılan laboratuvar bağlantılarındaki (adres çubuğundaki ayarlar) zararlı girdiler
- Bağımlılıklardaki bilinen açıklar

Bağımlılıklar Dependabot ile haftalık olarak denetlenir.
