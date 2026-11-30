import { lazy, Suspense, type CSSProperties, type PointerEvent, type ReactNode } from 'react';
import { APP_VERSION } from '../../app/version';
import { naiveLowerCase, turkishLowerCase } from '../../core/text/normalize';
import { CONCEPTS } from '../../learn/conceptMap';
import { formatHash } from '../../lib/router/hash';
import { IMPLEMENTATION_COPY, ImplementationBadge } from '../../ui/ImplementationBadge';
import { Reveal } from '../../ui/motion/Reveal';
import { HUES, type Hue } from './hues';

const LiveExample = lazy(() => import('./LiveExample').then((m) => ({ default: m.LiveExample })));
const CorpusFacts = lazy(() => import('./LiveExample').then((m) => ({ default: m.CorpusFacts })));

const STAGES: readonly { id: string; title: string; text: string; hue: Hue }[] = [
  { id: 'loading', title: 'Yükleme', hue: 'sky', text: 'Düz metin, Markdown, CSV, web sayfası, Word ve PDF okunur; satır, başlık ve tablo satırı konumları çıkarılır.' },
  { id: 'chunking', title: 'Parçalama', hue: 'accent', text: 'Sabit boyutlu ya da başlık tabanlı parçalar. Kanıtı ikiye bölen parça burada fark edilir.' },
  { id: 'retrieval', title: 'Getirim', hue: 'iris', text: 'Sıfırdan yazılmış BM25, TF-IDF, LSA yoğun vektörleri ve hibrit (RRF) arama; Türkçe analiz seçenekleri.' },
  { id: 'ranking', title: 'Sıralama', hue: 'honey', text: 'İsteğe bağlı yeniden sıralama, ilk k sonuç; en iyi skor eşiğin altındaysa “yeterli bilgi yok” denir.' },
  { id: 'generation', title: 'Yanıt üretimi', hue: 'sky', text: 'Cevap, sunulan parçaların cümlelerinden kaynak numarasıyla kurulur; destek yoksa susar.' },
  { id: 'evaluation', title: 'Değerlendirme', hue: 'accent', text: 'Recall@k, MRR, nDCG@k ayrı ayrı; her kanıt için teşhis, her cevap için kanıt denetimi.' },
];

const FEATURES: readonly { title: string; text: string; path: string; cta: string; hue: Hue; icon: ReactNode; wide?: boolean }[] = [
  {
    title: 'Boru hattı',
    text: 'Bir soruyu aşama aşama izle: parçalar, sorgu terimleri, skorlar ve terim katkıları, yeniden sıralama, eşik kararı, kaynak numaralı cevap, metrikler ve teşhis. Her ayar değişikliği bütün hattı yeniden çalıştırır.',
    path: '/lab/pipeline',
    cta: 'Boru hattını aç',
    hue: 'accent',
    wide: true,
    icon: <path d="M4 7h4v4H4zM10 13h4v4h-4zM16 7h4v4h-4zM8 9h2v6M14 15h2V9" />,
  },
  {
    title: 'Yan yana deney',
    text: 'Aynı soru, iki ayar. Metrik farkı, değişen teşhisler, tüm setteki etki; JSON ya da Markdown olarak indir.',
    path: '/lab/compare',
    cta: 'Deney kur',
    hue: 'iris',
    icon: <path d="M4 5h7v14H4zM13 5h7v14h-7zM6.5 9h2M15.5 9h2M6.5 13h2M15.5 13h2" />,
  },
  {
    title: 'Türkçe katmanı',
    text: 'Eklerin tokenizer’ları nasıl şişirdiğini, I/İ dönüşümünün terimleri nasıl bozduğunu ölç.',
    path: '/lab/turkish',
    cta: 'Türkçeyi incele',
    hue: 'honey',
    icon: <path d="M5 19 10 5l5 14M7 14h6M17 9v10M17 5.5v.5" />,
  },
  {
    title: 'Kavram haritası',
    text: 'Kavramların birbirine nasıl bağlandığını ve uygulamada nerede göründüğünü keşfet: chunk, token, BM25, eşik, metrikler ve hata teşhisi tek bir haritada.',
    path: '/learn/concept-map',
    cta: 'Haritayı aç',
    hue: 'iris',
    wide: true,
    icon: <path d="M6 6.5a2 2 0 1 0 0 .01M18 6.5a2 2 0 1 0 0 .01M12 17.5a2 2 0 1 0 0 .01M7.7 7.6l3.2 8.2M16.3 7.6l-3.2 8.2M8 6.5h8" />,
  },
  {
    title: 'Dersler',
    text: 'Kısa açıklamalar, gerçekten çalışan örnekler ve cevapları hesaplanan alıştırmalar.',
    path: '/learn/what-is-rag',
    cta: 'Derse başla',
    hue: 'sky',
    icon: <path d="M4 6c3-1.5 5.5-1.5 8 0v13c-2.5-1.5-5-1.5-8 0zM12 6c2.5-1.5 5-1.5 8 0v13c-3-1.5-5.5-1.5-8 0" />,
  },
  {
    title: 'Tasarım sistemi',
    text: 'Renk jetonları o anki temadan okunur, kontrastları canlı hesaplanır ve her izinli renk çifti testlerle WCAG AA’ya göre denetlenir. Açık ve koyu tema, hareketi azaltma desteği.',
    path: '/design-system',
    cta: 'Jetonlara bak',
    hue: 'honey',
    wide: true,
    icon: <path d="M12 4a8 8 0 1 0 0 16c1 0 1.5-.7 1.5-1.5 0-1.2-1-1.5-1-2.5s.8-1.5 2-1.5H17a3 3 0 0 0 3-3c0-4-3.6-7.5-8-7.5zM8 11h.01M10 7.5h.01M14.5 7.5h.01" />,
  },
];

const MARQUEE_HUES: readonly Hue[] = ['accent', 'iris', 'honey', 'sky'];
const CASING_WORDS = ['İLAÇLAMA', 'ISI'] as const;

const codePoints = (text: string) =>
  Array.from(text, (char) => `U+${char.codePointAt(0)!.toString(16).toUpperCase().padStart(4, '0')}`);

const LINK = 'rounded-sm font-medium text-accent underline decoration-1 underline-offset-2 hover:decoration-2';

/** Cards light up under the pointer. */
function trackPointer(event: PointerEvent<HTMLElement>) {
  const rect = event.currentTarget.getBoundingClientRect();
  event.currentTarget.style.setProperty('--mk-x', `${event.clientX - rect.left}px`);
  event.currentTarget.style.setProperty('--mk-y', `${event.clientY - rect.top}px`);
}

export function LandingPage() {
  return (
    <>
      <Hero />
      <ConceptMarquee />

      <Section id="landing-facts" eyebrow="Veri" hue="honey" title="Küçük, özgün ve denetlenebilir bir veri seti">
        <Reveal>
          <p className="max-w-[62ch] text-lg text-ink-muted">
            Konu arıcılık. Metinler bu proje için yazıldı; kooperatif ve kovan kayıtları kurgusal.
            Aşağıdaki sayılar paketlenmiş veriden şu an sayıldı.
          </p>
        </Reveal>
        <Suspense fallback={<div className="h-[45rem] rounded-lg border border-line bg-surface sm:h-[22rem] lg:h-[12rem]" aria-hidden="true" />}>
          <CorpusFacts />
        </Suspense>
      </Section>

      <Section id="landing-journey" eyebrow="Nasıl çalışır?" hue="iris" title="Bir sorunun altı aşamalık yolculuğu">
        <Reveal>
          <p className="max-w-[62ch] text-lg text-ink-muted">
            Laboratuvar her aşamanın girdisini, çıktısını, kullanılan bileşeni ve ölçülen süreyi
            gösterir. Bir aşamaya tıkla, o aşamayı örnek bir soruyla aç.
          </p>
        </Reveal>
        <div className="relative">
          <svg
            aria-hidden="true"
            className="pointer-events-none absolute top-9 right-[8%] left-[8%] hidden h-2 xl:block"
            preserveAspectRatio="none"
            viewBox="0 0 100 2"
          >
            <defs>
              <linearGradient id="journey-line" x1="0" x2="1">
                <stop offset="0" stopColor="var(--mk-sky)" />
                <stop offset="0.35" stopColor="var(--mk-accent)" />
                <stop offset="0.6" stopColor="var(--mk-iris)" />
                <stop offset="1" stopColor="var(--mk-honey)" />
              </linearGradient>
            </defs>
            <line x1="0" y1="1" x2="100" y2="1" stroke="url(#journey-line)" strokeWidth="2" vectorEffect="non-scaling-stroke" className="mk-dash" />
          </svg>
          <ol className="relative grid gap-4 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-6">
            {STAGES.map((stage, index) => {
              const hue = HUES[stage.hue];
              return (
                <li key={stage.id}>
                  <Reveal delay={index * 0.08} className="h-full">
                    <a
                      href={formatHash('/lab/pipeline', { stage: stage.id })}
                      onPointerMove={trackPointer}
                      style={{ '--mk-hue': hue.css } as CSSProperties}
                      className={
                        'mk-spotlight group flex h-full flex-col items-start gap-3 rounded-lg border border-line bg-raised p-5 shadow-card ' +
                        'transition-[border-color,transform,box-shadow] duration-(--mk-duration-base) ease-(--mk-ease-standard) hover:-translate-y-1 ' +
                        hue.hoverBorder
                      }
                    >
                      <span
                        className={
                          'grid size-9 place-items-center rounded-full font-mono text-sm font-semibold ring-4 ring-canvas ' +
                          hue.soft + ' ' + hue.text
                        }
                      >
                        {index + 1}
                      </span>
                      <span className="text-base font-semibold">{stage.title}</span>
                      <span className="text-sm text-ink-muted">{stage.text}</span>
                      <span className={'mt-auto text-xs font-medium opacity-0 transition-opacity duration-(--mk-duration-base) group-hover:opacity-100 group-focus-visible:opacity-100 [@media(hover:none)]:opacity-100 ' + hue.text}>
                        Aşamayı aç →
                      </span>
                    </a>
                  </Reveal>
                </li>
              );
            })}
          </ol>
        </div>
      </Section>

      <Section id="landing-features" eyebrow="İçerik" hue="accent" title="Neler var?">
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((feature, index) => {
            const hue = HUES[feature.hue];
            return (
              <li key={feature.path} className={feature.wide ? 'lg:col-span-2' : ''}>
                <Reveal delay={(index % 3) * 0.08} className="h-full">
                  <a
                    href={formatHash(feature.path)}
                    onPointerMove={trackPointer}
                    style={{ '--mk-hue': hue.css } as CSSProperties}
                    className={
                      'mk-spotlight group relative flex h-full flex-col gap-4 overflow-hidden rounded-lg border border-line bg-raised p-6 shadow-card ' +
                      'transition-[border-color,transform] duration-(--mk-duration-base) ease-(--mk-ease-standard) hover:-translate-y-1 ' +
                      hue.hoverBorder
                    }
                  >
                    <span
                      aria-hidden="true"
                      className={'absolute -top-16 -right-16 size-40 rounded-full opacity-60 blur-2xl transition-opacity duration-(--mk-duration-slow) group-hover:opacity-100 ' + hue.soft}
                    />
                    <svg
                      viewBox="0 0 24 24"
                      aria-hidden="true"
                      focusable="false"
                      className={'relative size-11 rounded-lg p-2 transition-transform duration-(--mk-duration-base) group-hover:scale-110 group-hover:-rotate-3 ' + hue.soft + ' ' + hue.text}
                      fill="none"
                      stroke="currentColor"
                      strokeWidth={1.6}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      {feature.icon}
                    </svg>
                    <span className="relative text-xl font-semibold">{feature.title}</span>
                    <span className="relative flex-1 text-ink-muted">{feature.text}</span>
                    <span className={'relative text-sm font-semibold ' + hue.text}>
                      {feature.cta}{' '}
                      <span aria-hidden="true" className="inline-block transition-transform duration-(--mk-duration-base) group-hover:translate-x-1">
                        →
                      </span>
                    </span>
                  </a>
                </Reveal>
              </li>
            );
          })}
        </ul>
      </Section>

      <Section id="landing-turkish" eyebrow="Türkçe" hue="sky" title="Türkçe neden ayrı bir katman?">
        <div className="grid gap-10 lg:grid-cols-2 lg:items-center">
          <Reveal className="space-y-4 text-lg text-ink-muted">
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
          </Reveal>
          <Reveal delay={0.1}>
            <div className="relative overflow-x-auto rounded-lg border border-line bg-raised shadow-card">
              <table className="w-full text-left text-sm">
                <caption className="sr-only">Varsayılan JavaScript ve Türkçe küçük harf dönüşümünün karşılaştırması</caption>
                <thead className="bg-sky-soft text-xs">
                  <tr>
                    <th scope="col" className="px-5 py-3 font-semibold text-ink">Sözcük</th>
                    <th scope="col" className="px-5 py-3 font-semibold text-ink">JavaScript</th>
                    <th scope="col" className="px-5 py-3 font-semibold text-ink">Türkçe</th>
                  </tr>
                </thead>
                <tbody>
                  {CASING_WORDS.map((word) => {
                    const naive = naiveLowerCase(word);
                    const turkish = turkishLowerCase(word);
                    return (
                      <tr key={word} className="border-t border-line align-top">
                        <th scope="row" className="px-5 py-4 font-mono text-base font-semibold">{word}</th>
                        <td className="px-5 py-4">
                          <span className="inline-flex items-center gap-1.5 rounded-sm bg-danger-soft px-2 py-0.5 font-mono text-base text-danger">
                            <span aria-hidden="true">✗</span> {naive}
                          </span>
                          <span className="mt-1.5 block font-mono text-xs text-ink-muted">{codePoints(naive).slice(0, 2).join(' ')} …</span>
                        </td>
                        <td className="px-5 py-4">
                          <span className="inline-flex items-center gap-1.5 rounded-sm bg-success-soft px-2 py-0.5 font-mono text-base text-success">
                            <span aria-hidden="true">✓</span> {turkish}
                          </span>
                          <span className="mt-1.5 block font-mono text-xs text-ink-muted">{codePoints(turkish).slice(0, 2).join(' ')} …</span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              <p className="border-t border-line px-5 py-3 text-xs text-ink-muted">
                “İ” JavaScript’te “i” ile birleşik bir noktaya (U+0307) dönüşür; “I” noktasız “ı” yerine “i” olur.
              </p>
            </div>
          </Reveal>
        </div>
      </Section>

      <Section id="landing-honesty" eyebrow="İlkeler" hue="honey" title="Dürüst bir laboratuvar">
        <div className="grid gap-4 md:grid-cols-3">
          {(['real', 'simulation'] as const).map((kind, index) => (
            <Reveal key={kind} delay={index * 0.08} className="h-full">
              <div className={'h-full space-y-3 rounded-lg border border-line bg-raised p-6 shadow-card border-t-4 ' + (kind === 'real' ? 'border-t-accent' : 'border-t-iris')}>
                <ImplementationBadge kind={kind} />
                <p className="text-ink-muted">{IMPLEMENTATION_COPY[kind].definition}</p>
              </div>
            </Reveal>
          ))}
          <Reveal delay={0.16} className="h-full">
            <div className="h-full space-y-3 rounded-lg border border-line bg-honey-soft p-6">
              <p className="font-semibold text-honey">Bilinçli tercihler</p>
              <ul className="list-disc space-y-1.5 pl-5 text-ink marker:text-honey">
                <li>Cevaplar uydurulmaz: kaynaktan, kaynak numarasıyla alıntılanır</li>
                <li>Model indirilmez: vektörler senin belgelerinden öğrenilir</li>
                <li>Tokenizer’lar eğitim amaçlıdır, üretim tokenizer’ı değildir</li>
                <li>Hesap, sunucu, analitik yok</li>
              </ul>
            </div>
          </Reveal>
        </div>
        <p className="max-w-[62ch] text-ink-muted">
          Uydurma metrik, sahte kullanıcı yorumu ya da sayaç yok. Tema tercihin ve ders ilerlemen
          yalnızca bu tarayıcının localStorage alanında durur; laboratuvar ayarları yalnızca
          adres çubuğundaki bağlantıdadır.
        </p>
      </Section>

      <section aria-labelledby="landing-cta" className="px-4 pb-24 md:px-8">
        <Reveal className="mx-auto max-w-(--mk-wide)">
          <div className="relative overflow-hidden rounded-[20px] bg-ink px-6 py-14 text-canvas md:px-14 md:py-16">
            <div aria-hidden="true" className="mk-aurora -top-24 -left-10 size-80 bg-accent" />
            <div aria-hidden="true" className="mk-aurora -right-16 -bottom-28 size-96 bg-iris [animation-delay:-6s]" />
            <div aria-hidden="true" className="mk-aurora top-10 right-1/3 size-56 bg-honey [animation-delay:-11s]" />
            <div className="relative flex flex-col items-start gap-8 md:flex-row md:items-center md:justify-between">
              <div className="space-y-3">
                <h2 id="landing-cta" className="text-3xl font-semibold tracking-tight md:text-4xl">
                  Kurulum yok. Hemen dene.
                </h2>
                <p className="max-w-[46ch] text-lg opacity-90">
                  Her şey bu sekmede çalışır; hiçbir şey indirilmez ya da gönderilmez.
                </p>
              </div>
              <div className="flex flex-wrap gap-3">
                <CtaLink href={formatHash('/lab/workspace')} primary>Proje alanını aç</CtaLink>
                <a
                  href={formatHash('/learn/what-is-rag')}
                  className="inline-flex h-12 items-center justify-center rounded-md border border-current/40 px-6 text-sm font-semibold transition-colors duration-(--mk-duration-fast) hover:bg-canvas/10"
                >
                  İlk derse başla
                </a>
              </div>
            </div>
          </div>
        </Reveal>
      </section>
    </>
  );
}

function Hero() {
  return (
    <section aria-labelledby="page-title" className="relative overflow-hidden">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <div className="mk-aurora -top-40 right-[-10%] size-[34rem] bg-accent-soft" />
        <div className="mk-aurora top-24 right-[22%] size-[26rem] bg-iris-soft [animation-delay:-7s]" />
        <div className="mk-aurora -bottom-40 -left-24 size-[30rem] bg-honey-soft [animation-delay:-12s]" />
        <div className="absolute inset-0 opacity-70 [background-image:linear-gradient(var(--mk-line)_1px,transparent_1px),linear-gradient(90deg,var(--mk-line)_1px,transparent_1px)] [background-size:3rem_3rem] [mask-image:radial-gradient(ellipse_at_30%_20%,black,transparent_70%)]" />
      </div>
      <div className="relative mx-auto grid max-w-(--mk-wide) gap-14 px-4 pt-14 pb-20 md:px-8 md:pt-20 md:pb-28 lg:grid-cols-[1.05fr_1fr] lg:items-center">
        <div className="space-y-8">
          <Reveal y={10}>
            <p className="inline-flex items-center gap-2 rounded-full border border-line bg-raised/80 py-1 pr-3 pl-1 text-xs font-medium shadow-card backdrop-blur">
              <span className="rounded-full bg-accent px-2 py-0.5 font-semibold text-on-accent">{APP_VERSION}</span>
              açık kaynak · tamamen tarayıcıda
            </p>
          </Reveal>
          <Reveal delay={0.05}>
            <h1 id="page-title" className="text-4xl font-semibold tracking-tight text-balance md:text-5xl xl:text-6xl">
              RAG’in içine <span className="mk-gradient-text">mercekle</span> bak.
            </h1>
          </Reveal>
          <p className="max-w-[52ch] text-lg text-ink-muted md:text-xl md:leading-relaxed">
            Mercek, getirme destekli üretim (RAG) sistemlerini parçalarına ayıran, Türkçe odaklı bir
            eğitim laboratuvarı. Bir sorunun parçalamadan cevaba kadar her adımda neye dönüştüğünü
            gör, ayarları değiştir, sonucun neden değiştiğini öğren.
          </p>
          <Reveal delay={0.15} className="flex flex-wrap gap-3">
            <CtaLink href={formatHash('/lab/workspace')} primary>Proje alanını aç</CtaLink>
            <CtaLink href={formatHash('/learn/what-is-rag')}>RAG nedir?</CtaLink>
          </Reveal>
          <Reveal delay={0.22}>
            <ul className="flex flex-wrap gap-2 text-sm">
              {(
                [
                  ['Hesap yok', 'accent'],
                  ['Sunucu yok', 'iris'],
                  ['İzleyici yok', 'honey'],
                  ['Model indirme yok', 'sky'],
                ] as const
              ).map(([item, hue]) => (
                <li key={item} className={'flex items-center gap-1.5 rounded-full px-3 py-1 font-medium ' + HUES[hue].soft + ' ' + HUES[hue].text}>
                  <svg viewBox="0 0 16 16" aria-hidden="true" focusable="false" className="size-3.5" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
                    <path d="m3.5 8.5 3 3 6-7" />
                  </svg>
                  {item}
                </li>
              ))}
            </ul>
          </Reveal>
        </div>

        <Reveal delay={0.12} y={28} className="relative">
          <FloatingTag className="mk-float -top-5 -left-4 hidden sm:flex" hue="iris">BM25 · Gerçek algoritma</FloatingTag>
          <FloatingTag className="mk-float-slow -right-3 -bottom-5 hidden sm:flex" hue="honey">İ → i · I → ı</FloatingTag>
          <section
            aria-labelledby="landing-live"
            className="mk-border-glow relative rounded-[16px] bg-raised p-5 shadow-drawer md:p-7"
          >
            <h2 id="landing-live" className="mb-5 flex items-center gap-2 text-sm font-semibold">
              <span aria-hidden="true" className="relative flex size-2.5">
                <span className="mk-pulse absolute inline-flex size-full rounded-full bg-accent" />
                <span className="relative inline-flex size-2.5 rounded-full bg-accent" />
              </span>
              Canlı örnek: bu tarayıcıda şu an hesaplandı
            </h2>
            <Suspense fallback={<LiveSkeleton />}>
              <LiveExample />
            </Suspense>
          </section>
        </Reveal>
      </div>
    </section>
  );
}

function FloatingTag({ children, className, hue }: { children: ReactNode; className: string; hue: Hue }) {
  return (
    <span
      aria-hidden="true"
      className={'absolute z-10 items-center gap-1.5 rounded-full border border-line bg-raised px-3 py-1.5 text-xs font-semibold shadow-card ' + HUES[hue].text + ' ' + className}
    >
      <span className={'size-1.5 rounded-full ' + HUES[hue].solid} />
      {children}
    </span>
  );
}

/** The real concept names from the concept map, scrolling past. Decorative: the map itself is the accessible version. */
function ConceptMarquee() {
  const items = CONCEPTS.map((concept, index) => ({ label: concept.label, hue: MARQUEE_HUES[index % MARQUEE_HUES.length]! }));
  return (
    <div aria-hidden="true" className="mk-marquee-host relative overflow-hidden border-y border-line bg-surface py-4 [mask-image:linear-gradient(90deg,transparent,black_8%,black_92%,transparent)]">
      <div className="mk-marquee flex w-max gap-3">
        {[...items, ...items].map((item, index) => (
          <span key={index} className={'flex shrink-0 items-center gap-2 rounded-full px-4 py-1.5 text-sm font-medium ' + HUES[item.hue].soft + ' ' + HUES[item.hue].text}>
            <span className={'size-1.5 rounded-full ' + HUES[item.hue].solid} />
            {item.label}
          </span>
        ))}
      </div>
    </div>
  );
}

function LiveSkeleton() {
  return (
    <div role="status" className="min-h-[41rem] space-y-3 sm:min-h-[33rem] lg:min-h-[35rem]">
      <span className="sr-only">Örnek hesaplanıyor…</span>
      {[80, 60, 95, 70, 85].map((width, index) => (
        <div key={index} aria-hidden="true" className="h-4 animate-pulse rounded-sm bg-sunken" style={{ width: `${width}%` }} />
      ))}
    </div>
  );
}

function Section({ id, eyebrow, hue, title, children }: { id: string; eyebrow: string; hue: Hue; title: string; children: ReactNode }) {
  return (
    <section aria-labelledby={id} className="px-4 py-20 md:px-8 md:py-28">
      <div className="mx-auto max-w-(--mk-wide) space-y-8">
        <Reveal className="space-y-3">
          <p className={'inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-semibold tracking-wide uppercase ' + HUES[hue].soft + ' ' + HUES[hue].text}>
            <span className={'size-1.5 rounded-full ' + HUES[hue].solid} />
            {eyebrow}
          </p>
          <h2 id={id} className="text-3xl font-semibold tracking-tight text-balance md:text-4xl">
            {title}
          </h2>
        </Reveal>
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
        'group inline-flex h-12 items-center justify-center gap-2 rounded-md px-6 text-sm font-semibold transition-[background-color,transform,box-shadow] duration-(--mk-duration-base) hover:-translate-y-0.5 ' +
        (primary
          ? 'bg-accent text-on-accent shadow-glow hover:bg-[color-mix(in_oklab,var(--mk-accent)_84%,var(--mk-ink))]'
          : 'border border-line-strong bg-raised text-ink shadow-card hover:bg-sunken')
      }
    >
      {children}
      <span aria-hidden="true" className="transition-transform duration-(--mk-duration-base) group-hover:translate-x-1">→</span>
    </a>
  );
}
