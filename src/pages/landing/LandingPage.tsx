import { lazy, Suspense, type ReactNode } from 'react';
import { naiveLowerCase, turkishLowerCase } from '../../core/text/normalize';
import { formatHash } from '../../lib/router/hash';
import { IMPLEMENTATION_COPY, ImplementationBadge } from '../../ui/ImplementationBadge';

const LiveExample = lazy(() => import('./LiveExample').then((m) => ({ default: m.LiveExample })));
const CorpusFacts = lazy(() => import('./LiveExample').then((m) => ({ default: m.CorpusFacts })));

const STAGES = [
  { id: 'loading', title: 'Yükleme', text: 'Düz metin, Markdown ve CSV kaynakları okunur; satır, başlık ve tablo satırı konumları çıkarılır.' },
  { id: 'chunking', title: 'Parçalama', text: 'Kaynaklar sabit boyutlu ya da başlık tabanlı parçalara bölünür. Kanıtı ikiye bölen parça burada fark edilir.' },
  { id: 'retrieval', title: 'Getirim', text: 'Sıfırdan yazılmış BM25, Türkçe küçük harf, aksan katlama ve ek kırpma seçenekleriyle parçaları skorlar.' },
  { id: 'ranking', title: 'Sıralama', text: 'İlk k sonuç seçilir; en iyi skor eşiğin altındaysa sistem “yeterli bilgi yok” der.' },
  { id: 'evaluation', title: 'Değerlendirme', text: 'Recall@k, MRR ve nDCG@k ayrı ayrı hesaplanır; her kanıt için kural tabanlı bir teşhis verilir.' },
] as const;

const FEATURES: readonly {
  title: string;
  text: string;
  path: string;
  cta: string;
  icon: ReactNode;
}[] = [
  {
    title: 'Boru hattı',
    text: 'Bir soruyu aşama aşama izle: parçalar, sorgu terimleri, BM25 skorları ve terim katkıları, eşik kararı, metrikler ve teşhis.',
    path: '/lab/pipeline',
    cta: 'Boru hattını aç',
    icon: <path d="M4 7h4v4H4zM10 13h4v4h-4zM16 7h4v4h-4zM8 9h2v6M14 15h2V9" />,
  },
  {
    title: 'Yan yana deney',
    text: 'Aynı soruyu iki ayarla çalıştır; metrik farkını, değişen teşhisleri ve tüm setteki etkiyi gör, JSON ya da Markdown olarak indir.',
    path: '/lab/compare',
    cta: 'Deney kur',
    icon: <path d="M4 5h7v14H4zM13 5h7v14h-7zM6.5 9h2M15.5 9h2M6.5 13h2M15.5 13h2" />,
  },
  {
    title: 'Türkçe katmanı',
    text: 'Eklerin tokenizer’ları nasıl şişirdiğini, I/İ dönüşümünün terimleri nasıl bozduğunu ve sekiz analiz seçeneğinin aramaya etkisini ölç.',
    path: '/lab/turkish',
    cta: 'Türkçeyi incele',
    icon: <path d="M5 19 10 5l5 14M7 14h6M17 9v10M17 5.5v.5" />,
  },
  {
    title: 'Dersler',
    text: '“RAG nedir?” ve “Tokenizer ve token kavramı”: kısa açıklamalar, gerçekten çalışan örnekler ve cevapları hesaplanan alıştırmalar.',
    path: '/learn/what-is-rag',
    cta: 'Derse başla',
    icon: <path d="M4 6c3-1.5 5.5-1.5 8 0v13c-2.5-1.5-5-1.5-8 0zM12 6c2.5-1.5 5-1.5 8 0v13c-3-1.5-5.5-1.5-8 0" />,
  },
  {
    title: 'Kavram haritası',
    text: 'Chunk, token, BM25, eşik, Recall… Kavramların birbirine nasıl bağlandığını ve uygulamada nerede göründüğünü keşfet.',
    path: '/learn/concept-map',
    cta: 'Haritayı aç',
    icon: <path d="M6 6.5a2 2 0 1 0 0 .01M18 6.5a2 2 0 1 0 0 .01M12 17.5a2 2 0 1 0 0 .01M7.7 7.6l3.2 8.2M16.3 7.6l-3.2 8.2M8 6.5h8" />,
  },
  {
    title: 'Tasarım sistemi',
    text: 'Renk jetonları o anki temadan okunur ve kontrastları canlı hesaplanır; her izinli renk çifti testlerle WCAG AA’ya göre denetlenir.',
    path: '/design-system',
    cta: 'Jetonlara bak',
    icon: <path d="M12 4a8 8 0 1 0 0 16c1 0 1.5-.7 1.5-1.5 0-1.2-1-1.5-1-2.5s.8-1.5 2-1.5H17a3 3 0 0 0 3-3c0-4-3.6-7.5-8-7.5zM8 11h.01M10 7.5h.01M14.5 7.5h.01" />,
  },
];

const CASING_WORDS = ['İLAÇLAMA', 'ISI'] as const;

const codePoints = (text: string) =>
  Array.from(text, (char) => `U+${char.codePointAt(0)!.toString(16).toUpperCase().padStart(4, '0')}`);

const LINK = 'rounded-sm font-medium text-accent underline decoration-1 underline-offset-2 hover:decoration-2';

export function LandingPage() {
  return (
    <>
      <Hero />
      <Section id="landing-facts" eyebrow="Veri" title="Küçük, özgün ve denetlenebilir bir veri seti">
        <p className="max-w-[62ch] text-ink-muted">
          Konu arıcılık. Metinler bu proje için yazıldı; kooperatif ve kovan kayıtları kurgusal.
          Aşağıdaki sayılar paketlenmiş veriden şu an sayıldı.
        </p>
        <Suspense fallback={<div className="h-32 rounded-lg border border-line bg-surface" aria-hidden="true" />}>
          <CorpusFacts />
        </Suspense>
      </Section>

      <Section id="landing-journey" eyebrow="Nasıl çalışır?" title="Bir sorunun beş aşamalık yolculuğu">
        <p className="max-w-[62ch] text-ink-muted">
          Laboratuvar her aşamanın girdisini, çıktısını, kullanılan bileşeni ve ölçülen süreyi
          gösterir. Bir aşamaya tıkla, o aşamayı örnek bir soruyla aç.
        </p>
        <ol className="grid gap-3 md:grid-cols-5">
          {STAGES.map((stage, index) => (
            <li key={stage.id} className="relative">
              <a
                href={formatHash('/lab/pipeline', { stage: stage.id })}
                className="group flex h-full flex-col gap-2 rounded-lg border border-line bg-raised p-4 transition-[border-color,transform] duration-(--mk-duration-base) ease-(--mk-ease-standard) hover:-translate-y-0.5 hover:border-accent"
              >
                <span className="flex items-center gap-2">
                  <span className="grid size-6 place-items-center rounded-full bg-accent-soft font-mono text-xs font-medium text-accent">
                    {index + 1}
                  </span>
                  <span className="font-semibold group-hover:text-accent">{stage.title}</span>
                </span>
                <span className="text-sm text-ink-muted">{stage.text}</span>
              </a>
            </li>
          ))}
        </ol>
      </Section>

      <Section id="landing-features" eyebrow="İçerik" title="Neler var?">
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((feature) => (
            <li key={feature.path}>
              <a
                href={formatHash(feature.path)}
                className="group flex h-full flex-col gap-3 rounded-lg border border-line bg-raised p-5 transition-[border-color,box-shadow] duration-(--mk-duration-base) ease-(--mk-ease-standard) hover:border-accent hover:shadow-[0_8px_30px_-16px_var(--mk-accent)]"
              >
                <svg
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                  focusable="false"
                  className="size-9 rounded-md bg-accent-soft p-1.5 text-accent"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={1.6}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  {feature.icon}
                </svg>
                <span className="text-lg font-semibold">{feature.title}</span>
                <span className="flex-1 text-sm text-ink-muted">{feature.text}</span>
                <span className="text-sm font-medium text-accent">
                  {feature.cta} <span aria-hidden="true" className="inline-block transition-transform duration-(--mk-duration-base) group-hover:translate-x-0.5">→</span>
                </span>
              </a>
            </li>
          ))}
        </ul>
      </Section>

      <Section id="landing-turkish" eyebrow="Türkçe" title="Türkçe neden ayrı bir katman?">
        <div className="grid gap-8 lg:grid-cols-2">
          <div className="space-y-4 text-ink-muted">
            <p>
              Türkçe sondan eklemeli bir dil: “kovan”, “kovanlarımızdaki” ve “kovanından” aynı
              sözcüğün biçimleri. Sözcük tabanlı arama bunları farklı terimler sayar; küçük bir
              tokenizer da onları çok sayıda parçaya böler.
            </p>
            <p>
              Bir de harf sorunu var. JavaScript’in varsayılan <code>toLowerCase</code> dönüşümü
              Türkçe “I” ve “İ” harflerini yanlış küçültür. Yandaki sonuçlar bu tarayıcıda, iki
              dönüşüm de çalıştırılarak üretildi.
            </p>
            <p>
              <a href={formatHash('/lab/turkish')} className={LINK}>Türkçe katmanında</a> bunların
              aramaya etkisi tüm değerlendirme setiyle ölçülür.
            </p>
          </div>
          <div className="overflow-x-auto rounded-lg border border-line bg-raised">
            <table className="w-full text-left text-sm">
              <caption className="sr-only">Varsayılan JavaScript ve Türkçe küçük harf dönüşümünün karşılaştırması</caption>
              <thead className="border-b border-line text-xs text-ink-muted">
                <tr>
                  <th scope="col" className="px-4 py-3 font-semibold">Sözcük</th>
                  <th scope="col" className="px-4 py-3 font-semibold">JavaScript</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Türkçe</th>
                </tr>
              </thead>
              <tbody>
                {CASING_WORDS.map((word) => {
                  const naive = naiveLowerCase(word);
                  const turkish = turkishLowerCase(word);
                  return (
                    <tr key={word} className="border-b border-line last:border-b-0 align-top">
                      <th scope="row" className="px-4 py-3 font-mono font-medium">{word}</th>
                      <td className="px-4 py-3">
                        <span className="font-mono text-danger">{naive}</span>
                        <span className="mt-1 block font-mono text-xs text-ink-muted">{codePoints(naive).slice(0, 2).join(' ')} …</span>
                      </td>
                      <td className="px-4 py-3">
                        <span className="font-mono text-success">{turkish}</span>
                        <span className="mt-1 block font-mono text-xs text-ink-muted">{codePoints(turkish).slice(0, 2).join(' ')} …</span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            <p className="border-t border-line px-4 py-3 text-xs text-ink-muted">
              “İ” JavaScript’te “i” ile birleşik bir noktaya (U+0307) dönüşür; “I” noktasız “ı” yerine “i” olur.
            </p>
          </div>
        </div>
      </Section>

      <Section id="landing-honesty" eyebrow="İlkeler" title="Dürüst bir laboratuvar">
        <div className="grid gap-4 md:grid-cols-3">
          {(['real', 'simulation'] as const).map((kind) => (
            <div key={kind} className="space-y-3 rounded-lg border border-line bg-raised p-5">
              <ImplementationBadge kind={kind} />
              <p className="text-sm text-ink-muted">{IMPLEMENTATION_COPY[kind].definition}</p>
            </div>
          ))}
          <div className="space-y-3 rounded-lg border border-dashed border-line-strong p-5">
            <p className="text-sm font-semibold">v0.1’de olmayanlar</p>
            <ul className="list-disc space-y-1.5 pl-5 text-sm text-ink-muted marker:text-ink-muted">
              <li>Dil modeli ve yanıt üretimi</li>
              <li>Üretimde kullanılan bir tokenizer</li>
              <li>Embedding (vektör) ve hibrit arama</li>
              <li>Hesap, sunucu, analitik</li>
            </ul>
          </div>
        </div>
        <p className="max-w-[62ch] text-sm text-ink-muted">
          Uydurma metrik, sahte kullanıcı yorumu ya da sayaç yok. Tema tercihin ve ders ilerlemen
          yalnızca bu tarayıcının localStorage alanında durur; laboratuvar ayarları yalnızca
          adres çubuğundaki bağlantıdadır.
        </p>
      </Section>

      <section aria-labelledby="landing-cta" className="px-4 pb-20 md:px-8">
        <div className="mx-auto flex max-w-(--mk-wide) flex-col items-start gap-5 rounded-lg border border-line bg-accent-soft px-6 py-10 md:flex-row md:items-center md:justify-between md:px-10">
          <div className="space-y-2">
            <h2 id="landing-cta" className="text-2xl font-semibold tracking-tight">Kurulum yok. Hemen dene.</h2>
            <p className="text-ink-muted">Her şey bu sekmede çalışır; hiçbir şey indirilmez ya da gönderilmez.</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <CtaLink href={formatHash('/lab/pipeline')} primary>Laboratuvarı aç</CtaLink>
            <CtaLink href={formatHash('/learn/what-is-rag')}>İlk derse başla</CtaLink>
          </div>
        </div>
      </section>
    </>
  );
}

function Hero() {
  return (
    <section aria-labelledby="page-title" className="relative overflow-hidden border-b border-line">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(60rem_30rem_at_85%_-10%,var(--mk-accent-soft),transparent_70%)]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-60 [background-image:linear-gradient(var(--mk-line)_1px,transparent_1px)] [background-size:100%_2rem] [mask-image:linear-gradient(to_bottom,black,transparent_85%)]"
      />
      <div className="relative mx-auto grid max-w-(--mk-wide) gap-12 px-4 py-14 md:px-8 md:py-20 lg:grid-cols-[1.05fr_1fr] lg:items-center">
        <div className="space-y-7">
          <p className="inline-flex items-center gap-2 rounded-full border border-line-strong bg-raised px-3 py-1 text-xs font-medium">
            <span aria-hidden="true" className="size-1.5 rounded-full bg-accent" />
            v0.1 · açık kaynak · tamamen tarayıcıda
          </p>
          <h1 id="page-title" className="text-3xl font-semibold tracking-tight text-balance md:text-4xl">
            RAG’in içine <span className="mk-range">mercekle</span> bak.
          </h1>
          <p className="max-w-[54ch] text-lg text-ink-muted">
            Mercek, getirme destekli üretim (RAG) sistemlerini parçalarına ayıran, Türkçe odaklı bir
            eğitim laboratuvarı. Bir sorunun parçalamadan sıralamaya kadar her adımda neye
            dönüştüğünü gör, ayarları değiştir, sonucun neden değiştiğini öğren.
          </p>
          <div className="flex flex-wrap gap-3">
            <CtaLink href={formatHash('/lab/pipeline')} primary>Laboratuvarı aç</CtaLink>
            <CtaLink href={formatHash('/learn/what-is-rag')}>RAG nedir?</CtaLink>
          </div>
          <ul className="flex flex-wrap gap-x-5 gap-y-2 text-sm text-ink-muted">
            {['Hesap yok', 'Sunucu yok', 'İzleyici yok', 'Model indirme yok'].map((item) => (
              <li key={item} className="flex items-center gap-1.5">
                <svg viewBox="0 0 16 16" aria-hidden="true" focusable="false" className="size-4 text-accent" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                  <path d="m3.5 8.5 3 3 6-7" />
                </svg>
                {item}
              </li>
            ))}
          </ul>
        </div>

        <div className="mk-rise mk-rise-late relative">
          <div aria-hidden="true" className="absolute -inset-3 rounded-[14px] border border-line bg-surface/60" />
          <section
            aria-labelledby="landing-live"
            className="relative rounded-lg border border-line bg-raised p-5 shadow-drawer md:p-6"
          >
            <h2 id="landing-live" className="mb-4 flex items-center gap-2 text-sm font-semibold">
              <span aria-hidden="true" className="relative flex size-2">
                <span className="mk-pulse absolute inline-flex size-full rounded-full bg-accent" />
                <span className="relative inline-flex size-2 rounded-full bg-accent" />
              </span>
              Canlı örnek: bu tarayıcıda şu an hesaplandı
            </h2>
            <Suspense fallback={<LiveSkeleton />}>
              <LiveExample />
            </Suspense>
          </section>
        </div>
      </div>
    </section>
  );
}

function LiveSkeleton() {
  return (
    <div role="status" className="space-y-3">
      <span className="sr-only">Örnek hesaplanıyor…</span>
      {[80, 60, 95, 70, 85].map((width, index) => (
        <div key={index} aria-hidden="true" className="h-4 rounded-sm bg-sunken" style={{ width: `${width}%` }} />
      ))}
    </div>
  );
}

function Section({ id, eyebrow, title, children }: { id: string; eyebrow: string; title: string; children: ReactNode }) {
  return (
    <section aria-labelledby={id} className="px-4 py-16 md:px-8 md:py-20">
      <div className="mx-auto max-w-(--mk-wide) space-y-6">
        <div className="space-y-2">
          <p className="text-xs font-semibold tracking-wide text-accent uppercase">{eyebrow}</p>
          <h2 id={id} className="text-2xl font-semibold tracking-tight md:text-3xl">
            {title}
          </h2>
        </div>
        {children}
      </div>
    </section>
  );
}

function CtaLink({ href, primary = false, children }: { href: string; primary?: boolean; children: ReactNode }) {
  return (
    <a
      href={href}
      className={
        'inline-flex h-11 items-center justify-center gap-2 rounded-md px-5 text-sm font-medium transition-colors duration-(--mk-duration-fast) ' +
        (primary
          ? 'bg-accent text-on-accent hover:bg-[color-mix(in_oklab,var(--mk-accent)_84%,var(--mk-ink))]'
          : 'border border-line-strong bg-raised text-ink hover:bg-sunken')
      }
    >
      {children}
    </a>
  );
}
