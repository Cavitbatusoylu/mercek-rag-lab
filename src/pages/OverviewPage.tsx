import { IMPLEMENTATION_COPY, ImplementationBadge, type ImplementationKind } from '../ui/ImplementationBadge';
import { PageHeader, PageSection } from './PageParts';

const KINDS: readonly ImplementationKind[] = ['real', 'simulation'];

export function OverviewPage() {
  return (
    <article className="space-y-10">
      <PageHeader
        title="Genel bakış"
        lead="Mercek, RAG (getirme destekli üretim) sistemlerini parçalarına ayırıp her aşamada ne olduğunu gösteren, Türkçe odaklı bir eğitim laboratuvarı. Her şey bu tarayıcıda çalışır."
      />

      <PageSection id="overview-status" title="Şu an ne hazır?">
        <p>
          Bu, uygulamanın iskelet sürümü. Panel düzeni, gezinme ve tema seçimi çalışıyor. Dersler
          ve laboratuvar henüz yok: soldaki menüde “hazırlanıyor” olarak görünüyorlar ve
          tıklanamıyorlar.
        </p>
      </PageSection>

      <PageSection id="overview-labels" title="Etiketler ne anlama geliyor?">
        <p>
          Laboratuvardaki her bileşenin üzerinde, nasıl uygulandığını söyleyen iki etiketten biri
          bulunacak:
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
            Üretimde kullanılan bir tokenizer yok. Gösterilecek tokenizer’lar, algoritmanın küçük
            bir örnek metin üzerinde çalışan eğitim amaçlı uygulamaları olacak.
          </li>
        </ul>
      </PageSection>

      <PageSection id="overview-data" title="Verilerin nerede?">
        <p>
          Hesap, sunucu, analitik ya da izleyici yok; sayfa çalışırken dış bir servise istek
          göndermez. Tema tercihin (ve ileride ders ilerlemen) yalnızca bu tarayıcının
          localStorage alanında tutulur. Tarayıcı verilerini sildiğinde bunlar da silinir.
        </p>
      </PageSection>
    </article>
  );
}
