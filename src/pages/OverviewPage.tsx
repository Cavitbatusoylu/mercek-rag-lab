import { formatHash } from '../lib/router/hash';
import { IMPLEMENTATION_COPY, ImplementationBadge, type ImplementationKind } from '../ui/ImplementationBadge';
import { PageHeader, PageSection } from './PageParts';

const KINDS: readonly ImplementationKind[] = ['real', 'simulation'];
const LINK = 'rounded-sm font-medium text-accent underline decoration-1 underline-offset-2 hover:decoration-2';

export function OverviewPage() {
  return (
    <article className="space-y-10">
      <PageHeader
        title="Genel bakış"
        lead="Mercek, RAG (getirme destekli üretim) sistemlerini parçalarına ayırıp her aşamada ne olduğunu gösteren, Türkçe odaklı bir eğitim laboratuvarı. Her şey bu tarayıcıda çalışır."
      />

      <PageSection id="overview-status" title="Şu an ne hazır?">
        <p>
          Laboratuvar çalışıyor. <a href={formatHash('/lab/workspace')} className={LINK}>Proje alanında</a>{' '}
          kendi belgelerini (.txt, .md, .csv) ekleyip onlara soru sorabilir, her aşamayı ve sonuçları yan yana
          görebilirsin. Örnek veriyle çalışan <a href={formatHash('/lab/pipeline')} className={LINK}>boru hattı</a>{' '}
          sayfasında bir soruyu yükleme, parçalama, getirim, sıralama ve değerlendirme aşamalarından
          geçirip her adımın çıktısını görebilirsin.{' '}
          <a href={formatHash('/lab/compare')} className={LINK}>Yan yana deney</a> sayfası aynı soruyu
          iki farklı ayarla çalıştırıp farkları gösterir.{' '}
          <a href={formatHash('/lab/turkish')} className={LINK}>Türkçe katmanı</a>, eklerin ve Türkçe
          harflerin tokenizer’ları ve aramayı nasıl etkilediğini ölçer. Yeni başlıyorsan{' '}
          <a href={formatHash('/learn/what-is-rag')} className={LINK}>RAG nedir?</a> ve{' '}
          <a href={formatHash('/learn/tokens')} className={LINK}>Tokenizer ve token kavramı</a>{' '}
          derslerinden, bütünü görmek için{' '}
          <a href={formatHash('/learn/concept-map')} className={LINK}>kavram haritasından</a> başla.
        </p>
      </PageSection>

      <PageSection id="overview-labels" title="Etiketler ne anlama geliyor?">
        <p>
          Laboratuvardaki her bileşenin üzerinde, nasıl uygulandığını söyleyen iki etiketten biri
          bulunur:
        </p>
        <dl className="space-y-4">
          {KINDS.map((kind) => (
            <div key={kind} className="space-y-1.5">
              <dt>
                <ImplementationBadge kind={kind} />
              </dt>
              <dd className="text-ink-muted">{IMPLEMENTATION_COPY[kind].definition}</dd>
            </div>
          ))}
        </dl>
      </PageSection>

      <PageSection id="overview-missing" title="Bu sürümde olmayanlar">
        <ul className="list-disc space-y-2 pl-5 marker:text-ink-muted">
          <li>
            Gerçek bir dil modeli yok ve yanıt üretilmez. Laboratuvar, getirme (retrieval)
            aşamasını inceler.
          </li>
          <li>
            Üretimde kullanılan bir tokenizer yok. Uygulamadaki tokenizer’lar, algoritmanın küçük
            bir örnek metin üzerinde çalışan eğitim amaçlı uygulamalarıdır.
          </li>
        </ul>
      </PageSection>

      <PageSection id="overview-data" title="Verilerin nerede?">
        <p>
          Hesap, sunucu, analitik ya da izleyici yok; sayfa çalışırken dış bir servise istek
          göndermez. Tema tercihin ve ders ilerlemen yalnızca bu tarayıcının
          localStorage alanında tutulur. Tarayıcı verilerini sildiğinde bunlar da silinir.
          Laboratuvar ayarların hiç saklanmaz; yalnızca adres çubuğundaki bağlantıda durur, bu
          yüzden bağlantıyı paylaşırsan aynı deney açılır.
        </p>
      </PageSection>
    </article>
  );
}
