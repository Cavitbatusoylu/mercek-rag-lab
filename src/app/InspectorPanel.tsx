import type { ReactNode } from 'react';
import { useTheme } from '../lib/theme/ThemeProvider';
import type { ThemePreference } from '../lib/theme/theme';
import { usePrefersReducedMotion } from '../ui/motion/MotionProvider';

const PREFERENCE_LABEL: Record<ThemePreference, string> = {
  system: 'Sistem ayarını izliyor',
  light: 'Açık',
  dark: 'Koyu',
};

function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section aria-labelledby={id} className="space-y-3 px-5 py-5">
      <h2 id={id} className="text-sm font-semibold">
        {title}
      </h2>
      <div className="space-y-3 text-sm text-ink-muted">{children}</div>
    </section>
  );
}

/** Default right-panel content, shown when a route has no Inspector of its own. */
export function InspectorPanel() {
  const { preference, resolved, persisted } = useTheme();
  const reducedMotion = usePrefersReducedMotion();

  return (
    <div className="divide-y divide-line">
      <Section id="inspector-evidence" title="Kanıtlar">
        <p>
          Laboratuvarda bir soru çalıştırdığında getirilen parçalar ve kaynak metindeki karakter
          aralıkları burada listelenecek.
        </p>
        <p className="rounded-md bg-sunken px-3 py-2">Bu bölüm henüz hazır değil.</p>
      </Section>

      <Section id="inspector-settings" title="Ayarlar">
        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5">
          <dt>Tema</dt>
          <dd className="text-ink">
            {PREFERENCE_LABEL[preference]}
            {preference === 'system' ? ` (şu an ${resolved === 'dark' ? 'koyu' : 'açık'})` : ''}
          </dd>
          <dt>Hareket</dt>
          <dd className="text-ink">
            {reducedMotion ? 'Azaltılmış (sistem ayarı)' : 'Normal (sistem ayarı)'}
          </dd>
        </dl>
        {!persisted && (
          <p role="status" className="rounded-md bg-warning-soft px-3 py-2 text-warning">
            Tarayıcı bu tercihi saklamaya izin vermedi. Sayfayı yenilediğinde sistem ayarına
            dönülür.
          </p>
        )}
        <p>Parçalama, tokenizer ve getirim ayarları laboratuvarla birlikte burada yer alacak.</p>
      </Section>

      <Section id="inspector-notes" title="Açıklamalar">
        <p>
          İncelediğin aşamanın ne yaptığı ve sonuçların nasıl okunacağı burada açıklanacak.
        </p>
      </Section>
    </div>
  );
}
