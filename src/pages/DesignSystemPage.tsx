import { motion } from 'motion/react';
import { useEffect, useState } from 'react';
import { AA_NON_TEXT, AA_TEXT, contrastRatio } from '../design/contrast';
import { COLOR_TOKENS } from '../design/tokenCatalog';
import { useTheme } from '../lib/theme/ThemeProvider';
import { Button } from '../ui/Button';
import { ImplementationBadge } from '../ui/ImplementationBadge';
import { usePrefersReducedMotion } from '../ui/motion/MotionProvider';
import { PageHeader, PageSection } from './PageParts';

/** Tokens whose contrast against the canvas is meaningful to show. */
const CONTRAST_SHOWN: Partial<Record<string, number>> = {
  ink: AA_TEXT,
  'ink-muted': AA_TEXT,
  accent: AA_TEXT,
  success: AA_TEXT,
  warning: AA_TEXT,
  danger: AA_TEXT,
  'line-strong': AA_NON_TEXT,
  focus: AA_NON_TEXT,
};

const TYPE_SCALE = [
  { className: 'text-4xl font-semibold tracking-tight', size: '48' },
  { className: 'text-3xl font-semibold tracking-tight', size: '36' },
  { className: 'text-2xl font-semibold', size: '24' },
  { className: 'text-xl font-semibold', size: '21' },
  { className: 'text-lg', size: '18' },
  { className: 'text-base', size: '16' },
  { className: 'text-sm', size: '14' },
  { className: 'text-xs', size: '12' },
] as const;

const RANGE_SAMPLE =
  'BM25, bir terimin belgede kaç kez geçtiğini ve o terimin bütün belgelerde ne kadar nadir olduğunu birlikte değerlendirir.';
const RANGE_TARGET = 'ne kadar nadir olduğunu';
const MONO_SAMPLE = 'evlerimizde';

function useLiveTokenValues(): Record<string, string> {
  const { resolved } = useTheme();
  const [values, setValues] = useState<Record<string, string>>({});
  useEffect(() => {
    const styles = getComputedStyle(document.documentElement);
    const next: Record<string, string> = {};
    for (const token of COLOR_TOKENS) {
      next[token.name] = styles.getPropertyValue(`--mk-${token.name}`).trim();
    }
    setValues(next);
  }, [resolved]);
  return values;
}

function safeContrast(fg: string | undefined, bg: string | undefined): number | null {
  if (!fg || !bg) return null;
  try {
    return contrastRatio(fg, bg);
  } catch {
    return null;
  }
}

export function DesignSystemPage() {
  const { resolved } = useTheme();
  const values = useLiveTokenValues();
  const reducedMotion = usePrefersReducedMotion();
  const [shifted, setShifted] = useState(false);

  const rangeStart = RANGE_SAMPLE.indexOf(RANGE_TARGET);
  const rangeEnd = rangeStart + RANGE_TARGET.length;

  return (
    <article className="space-y-12">
      <PageHeader
        title="Tasarım sistemi"
        lead="Arayüzün kullandığı renk, tipografi ve hareket jetonları. Bu sayfadaki değerler o anki temadan canlı olarak okunur."
      />

      <PageSection id="ds-colors" title="Renkler">
        <p className="text-ink-muted">
          Şu an {resolved === 'dark' ? 'koyu' : 'açık'} tema gösteriliyor. Kontrast oranları bu
          sayfada, zemin rengine (<code className="whitespace-nowrap">--mk-canvas</code>) göre hesaplanır; AA eşiği metin için
          4.5:1, kontrol kenarı ve odak halkası için 3:1’dir.
        </p>
        <ul className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
          {COLOR_TOKENS.map((token) => {
            const value = values[token.name];
            const threshold = CONTRAST_SHOWN[token.name];
            const ratio = threshold ? safeContrast(value, values.canvas) : null;
            return (
              <li key={token.name} className="flex items-center gap-3">
                <span
                  className="size-9 shrink-0 rounded-md border border-line"
                  style={{ backgroundColor: `var(--mk-${token.name})` }}
                  aria-hidden="true"
                />
                <span className="min-w-0 text-sm">
                  <span className="block">{token.role}</span>
                  <span className="flex flex-wrap gap-x-3 font-mono text-xs text-ink-muted">
                    <span>--mk-{token.name}</span>
                    <span>{value}</span>
                    {ratio !== null && threshold ? (
                      <span className={ratio >= threshold ? undefined : 'text-danger'}>
                        {ratio.toFixed(2)}:1 {ratio >= threshold ? 'AA' : 'AA değil'}
                      </span>
                    ) : null}
                  </span>
                </span>
              </li>
            );
          })}
        </ul>
      </PageSection>

      <PageSection id="ds-type" title="Tipografi">
        <p className="text-ink-muted">
          Metin ve arayüz için IBM Plex Sans, yalnızca veri (token, karakter aralığı, skor) için
          IBM Plex Mono. İki yazı tipi de uygulamayla birlikte gelir; dış bir sunucudan
          indirilmez.
        </p>
        <ul className="space-y-3">
          {TYPE_SCALE.map((step) => (
            <li key={step.size} className="flex items-baseline gap-4">
              <span className="w-8 shrink-0 font-mono text-xs text-ink-muted">{step.size}</span>
              <span className={`${step.className} min-w-0 truncate`}>İstanbul’da ılık bir gün</span>
            </li>
          ))}
        </ul>
        <div className="space-y-2 rounded-md bg-sunken p-4">
          <p>Pijamalı hasta yağız şoföre çabucak güvendi. IĞDIR, ılık, İzmir, iğne.</p>
          <p className="font-mono text-sm">
            "{MONO_SAMPLE}".length === {MONO_SAMPLE.length}
          </p>
          <p className="font-mono text-sm">0O 1lI İıiI ğĞ şŞ</p>
        </div>
      </PageSection>

      <PageSection id="ds-labels" title="Uygulama etiketleri">
        <p className="text-ink-muted">
          İki etiket yalnızca renkle değil biçimle de ayrılır: kesikli çerçeve ve boş nokta
          simülasyonu, düz çerçeve ve dolu nokta gerçek algoritmayı gösterir.
        </p>
        <div className="flex flex-wrap gap-3">
          <ImplementationBadge kind="real" />
          <ImplementationBadge kind="simulation" />
        </div>
      </PageSection>

      <PageSection id="ds-range" title="Kanıt aralığı işareti">
        <p className="text-ink-muted">
          Kaynak metinde bir aralığı göstermek için kullanılır. Renkli zemine ek olarak alt
          çizgisi olduğu için renk ayrımı yapamayan biri de görür.
        </p>
        <figure className="space-y-2 rounded-md bg-sunken p-4">
          <p>
            {RANGE_SAMPLE.slice(0, rangeStart)}
            <mark className="mk-range">{RANGE_SAMPLE.slice(rangeStart, rangeEnd)}</mark>
            {RANGE_SAMPLE.slice(rangeEnd)}
          </p>
          <figcaption className="font-mono text-xs text-ink-muted">
            karakter aralığı [{rangeStart}, {rangeEnd})
          </figcaption>
        </figure>
      </PageSection>

      <PageSection id="ds-focus" title="Düğmeler ve odak">
        <p className="text-ink-muted">
          Tab tuşuyla gezindiğinde her odaklanabilir öğede aynı odak halkası görünür.
        </p>
        <div className="flex flex-wrap gap-3">
          <Button variant="primary">Birincil</Button>
          <Button variant="secondary">İkincil</Button>
          <Button variant="ghost">Sade</Button>
          <Button variant="secondary" disabled>
            Devre dışı
          </Button>
        </div>
      </PageSection>

      <PageSection id="ds-motion" title="Hareket">
        <p className="text-ink-muted">
          Sistemdeki “hareketi azalt” ayarı şu an{' '}
          <strong className="font-medium text-ink">{reducedMotion ? 'açık' : 'kapalı'}</strong>.{' '}
          {reducedMotion
            ? 'Öğe yeni konumuna kaymadan, anında geçer.'
            : 'Öğe yeni konumuna kayarak geçer.'}
        </p>
        <div
          className={`flex h-12 items-center rounded-md bg-sunken px-1.5 ${shifted ? 'justify-end' : 'justify-start'}`}
        >
          <motion.span layout className="block h-9 w-20 rounded-sm bg-accent" aria-hidden="true" />
        </div>
        <Button onClick={() => setShifted((value) => !value)} aria-pressed={shifted}>
          Konumu değiştir
        </Button>
      </PageSection>
    </article>
  );
}
