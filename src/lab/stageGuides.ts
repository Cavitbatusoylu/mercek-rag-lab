import type { PipelineStageId } from '../core/types';

/**
 * Plain-language guides shown above each lab stage: an everyday comparison,
 * why the stage matters for the final answer, and things to try right away.
 * The technical description of the running component stays below it.
 */
export interface StageGuide {
  /** One or two sentences with an everyday comparison. */
  readonly simply: string;
  /** What goes wrong later if this stage goes wrong. */
  readonly why: string;
  /** Small experiments the reader can do on the page. */
  readonly tryThis: readonly string[];
}

export const STAGE_GUIDES: Partial<Record<PipelineStageId, StageGuide>> = {
  loading: {
    simply:
      'Kitapları rafa dizmeden önce hepsini aynı dile çevirip sayfa numaralarını vermek gibi. Düz metin, Markdown ve CSV farklı biçimlerde gelir; yükleyici hepsini aynı düzene sokar ve başlıkları, satırları işaretler.',
    why: 'Sonraki her adım, buradaki metnin karakter konumlarını kullanır. Yükleme yanlış olursa “kanıt şu satırda” demek imkânsızlaşır.',
    tryThis: ['Tablodaki satır ve karakter sayılarına bak: hangi kaynak en büyük?', 'Bir sonraki aşamaya (Parçalama) geç ve bu metnin nasıl bölündüğünü gör.'],
  },
  chunking: {
    simply:
      'Kalın bir kitabı fotokopi sayfalarına ayırmak gibi. Arama motoru bütün kitabı değil, bu sayfaları bulup getirir. Sayfa çok küçükse cümle yarıda kalır, çok büyükse alakasız şeyler de gelir.',
    why: 'Cevap iki parçanın arasına bölünürse hiçbir parça onu tam taşımaz. Bu hataya “kesilmiş kanıt” denir ve sonraki hiçbir adım onu düzeltemez.',
    tryThis: [
      'Ayarlar panelinde “Parça boyutu”nu küçült ve örtüşmeyi 0 yap: kanıt iki parçaya bölünüyor mu?',
      '“Yalnızca bu sorunun kanıtıyla örtüşen parçalar” kutusunu işaretle.',
    ],
  },
  retrieval: {
    simply:
      'Kütüphaneciye soru sormak gibi. Kütüphaneci sorudaki önemli sözcükleri alır, bunları hangi sayfalarda gördüğüne bakar ve her sayfaya “ne kadar uygun” puanı verir. Nadir sözcükler (“varroa”) sık sözcüklerden (“bir”, “ve”) daha çok puan kazandırır.',
    why: 'Burada bulunamayan parça bir daha hiç karşına çıkmaz: sıralama ve yanıt üretimi yalnızca buradan gelen adaylarla çalışır.',
    tryThis: [
      'Bir adayın “Skor ayrıntısı” bağlantısına tıkla: puanın hangi sözcüklerden geldiğini gör.',
      'Ayarlar panelinde getiriciyi BM25’ten LSA’ya çevir: ortak sözcüğü olmayan parçalar da üste çıkıyor mu?',
    ],
  },
  ranking: {
    simply:
      'Kütüphanecinin bulduğu sayfaları puana göre dizip sana yalnızca ilk birkaçını (k tane) vermesi gibi. En iyi sayfanın puanı bile çok düşükse dürüst davranıp “bu konuda elimde bilgi yok” der.',
    why: 'Doğru parça bulunmuş ama ilk k’nın dışında kalmışsa yine kullanılamaz. Eşik çok yüksekse sistem bildiği şeyde susar, çok düşükse olmayan bilgiye kanıt sunar.',
    tryThis: ['Ayarlar panelinde k değerini 1’e indir ve doğru parçanın hâlâ sunulup sunulmadığına bak.', 'Cevabı kaynaklarda olmayan bir soru seç ve eşiği değiştir.'],
  },
  generation: {
    simply:
      'Ödev yazarken yalnızca kaynaktan alıntı yapan ve her cümlenin sonuna dipnot koyan titiz bir öğrenci gibi. Kendi cümlesini uydurmaz; uygun alıntı bulamazsa “yeterli bilgi yok” der.',
    why: 'Gerçek sistemlerde bu adımı bir dil modeli yapar ve bazen kaynakta olmayan şeyler ekler. Dipnotlar (kaynak numaraları) cevabın nereden geldiğini kontrol etmeni sağlar.',
    tryThis: ['“Cümlelerin kaynağı” listesinde “Kaynakta göster”e tıkla: alıntının belgedeki yerini gör.', 'Altta, bir dil modeline gidecek istemin tam metnini incele.'],
  },
  evaluation: {
    simply:
      'Cevap anahtarıyla sınav okumak gibi. Her sorunun cevabının kaynakta tam olarak nerede geçtiği önceden işaretlendi; sistem sunduğu parçalarda bu yeri yakalamış mı, kaçıncı sırada yakalamış, ona bakılır.',
    why: 'Ölçmeden “daha iyi oldu” denemez. Teşhis, hatanın hangi aşamada olduğunu söyler: parçalama mı, getirim mi, sıralama mı?',
    tryThis: ['Teşhis etiketine göre sorunlu aşamaya geç ve ayar değiştir.', 'Yan yana deney sayfasında iki ayarı bütün sorular üzerinde karşılaştır.'],
  },
};
