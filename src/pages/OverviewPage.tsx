import { formatHash } from '../lib/router/hash';
import { IMPLEMENTATION_COPY, ImplementationBadge, type ImplementationKind } from '../ui/ImplementationBadge';
import { PageHeader, PageSection } from './PageParts';

const KINDS: readonly ImplementationKind[] = ['real', 'simulation'];

/** Suggested order for a newcomer; every entry is a working page. */
const START_HERE: readonly { path: string; title: string; text: string }[] = [
  { path: '/learn/what-is-rag', title: 'RAG nedir?', text: 'Açık kitap benzetmesiyle temel fikir ve üç adımı adım adım izleyebileceğin bir örnek.' },
  { path: '/learn/tokens', title: 'Tokenizer ve token kavramı', text: 'Bir dil modeli metni nasıl parçalara böler? Kendi sözcüğünü yaz, üç yöntemi karşılaştır.' },
  { path: '/learn/concept-map', title: 'Kavram haritası', text: 'Bütün parçaları tek resimde gör; “Akışı adım adım izle” ile veriyi baştan sona takip et.' },
  { path: '/lab/pipeline', title: 'Boru hattı', text: 'Bir soruyu yüklemeden değerlendirmeye kadar her aşamada aç ve ayarlarla oyna.' },
  { path: '/lab/compare', title: 'Yan yana deney', text: 'İki farklı ayarı aynı sorular üzerinde çalıştır; hangisi daha iyi, sayılarla gör.' },
  { path: '/lab/turkish', title: 'Türkçe katmanı', text: 'Ekler, I/İ harfleri ve aksanlar aramayı nasıl etkiliyor? Ölç ve karşılaştır.' },
  { path: '/lab/workspace', title: 'Proje alanı', text: 'Kendi belgelerini (TXT, Markdown, CSV, web sayfası, Word, PDF) ekle ve onlara soru sor.' },
];

export function OverviewPage() {
  return (
    <article className="space-y-10">
      <PageHeader
        title="Genel bakış"
        lead="Mercek, RAG (getirme destekli üretim) sistemlerini parçalarına ayırıp her aşamada ne olduğunu gösteren, Türkçe odaklı bir eğitim laboratuvarı. Her şey bu tarayıcıda çalışır."
      />

      <PageSection id="overview-start" title="Nereden başlamalıyım?">
        <p className="text-ink-muted">
          RAG’e yeniysen yukarıdan aşağıya git. Biliyorsan doğrudan laboratuvara atla.
        </p>
        <ol className="grid gap-3 sm:grid-cols-2">
          {START_HERE.map((item, index) => (
            <li key={item.path}>
              <a
                href={formatHash(item.path)}
                className="group flex h-full gap-3 rounded-lg border border-line bg-raised p-4 transition-[border-color,translate] duration-200 hover:-translate-y-0.5 hover:border-accent"
              >
                <span
                  aria-hidden="true"
                  className="grid size-7 shrink-0 place-items-center rounded-full bg-accent-soft text-sm font-bold text-accent"
                >
                  {index + 1}
                </span>
                <span className="space-y-1">
                  <span className="block font-semibold group-hover:text-accent">{item.title}</span>
                  <span className="block text-sm text-ink-muted">{item.text}</span>
                </span>
              </a>
            </li>
          ))}
        </ol>
      </PageSection>

      <PageSection id="overview-labels" title="Etiketler ne anlama geliyor?">
        <p>
          Laboratuvarda her bileşenin yanında, onun gerçekten ne olduğunu söyleyen iki etiketten biri bulunur. Böylece
          neyin gerçek bir algoritma, neyin öğretmek için sadeleştirilmiş bir sürüm olduğunu her zaman bilirsin:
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

      <PageSection id="overview-choices" title="Bilinçli tercihler">
        <ul className="list-disc space-y-2 pl-5 marker:text-ink-muted">
          <li>
            Cevabı bir bulut dil modeli değil, alıntılayan bir yanıt üretici yazar: cevap yalnızca sunulan parçalardaki
            cümlelerden kurulur ve her cümle kaynağını gösterir. Bir dil modeline gidecek istem de görülebilir ve
            kopyalanabilir, ama hiçbir yere gönderilmez.
          </li>
          <li>
            Yoğun vektörler (LSA) indirilen bir modelden değil, belgelerin kendisinden öğrenilir; sayfa hiçbir model
            dosyası indirmez.
          </li>
          <li>
            Uygulamadaki tokenizer’lar, algoritmanın küçük bir örnek metin üzerinde çalışan eğitim amaçlı
            uygulamalarıdır; üretimde kullanılan bir tokenizer değildir.
          </li>
        </ul>
      </PageSection>

      <PageSection id="overview-data" title="Verilerin nerede?">
        <p>
          Hesap, sunucu, analitik ya da izleyici yok; sayfa çalışırken dış bir servise istek
          göndermez. Tema tercihin, ders ilerlemen, “Basitçe anlat” kartlarının açık ya da kapalı oluşu ve proje
          alanındaki belgelerin yalnızca bu tarayıcının localStorage alanında tutulur. Tarayıcı verilerini sildiğinde bunlar da silinir.
          Laboratuvar ayarların hiç saklanmaz; yalnızca adres çubuğundaki bağlantıda durur, bu
          yüzden bağlantıyı paylaşırsan aynı deney açılır.
        </p>
      </PageSection>
    </article>
  );
}
