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
          Kanıtlar laboratuvar sayfalarında burada listelenir: bir soruyu çalıştırdığında, kanıt
          aralıkları ve sistemin sunduğu parçalar. Bu sayfanın gösterecek kanıtı yok.
        </p>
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
        <p>Parçalama ve getirim ayarları laboratuvar sayfalarında bu panelde yer alır.</p>
      </Section>

      <Section id="inspector-notes" title="Açıklamalar">
        <p>
          Laboratuvarda, incelediğin aşamanın ne yaptığı ve sonuçların nasıl okunacağı burada
          açıklanır.
        </p>
      </Section>
    </div>
  );
}
