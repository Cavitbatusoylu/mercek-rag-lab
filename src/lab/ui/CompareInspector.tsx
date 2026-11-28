import { EVAL_SET } from '../../data/evalSet';
import { getSource } from '../../data/sources';
import { DiagnosisBadge, RevealEvidenceButton } from './parts';
import { useCompareLab } from './useCompareLab';

export function CompareInspector() {
  const { comparison } = useCompareLab();
  const { question, diagnoses } = comparison;

  return (
    <div className="divide-y divide-line">
      <section aria-labelledby="compare-evidence" className="space-y-4 px-5 py-5">
        <h2 id="compare-evidence" className="text-sm font-semibold">
          Kanıtlar
        </h2>
        {question.evidence.length === 0 ? (
          <p className="text-sm text-ink-muted">
            Bu sorunun cevabı kaynaklarda yok. Bir taraf parça sunduysa, sunduğu her şey yanlış kanıttır.
          </p>
        ) : (
          <ol className="space-y-2">
            {question.evidence.map((span, index) => {
              const row = diagnoses.find((d) => d.evidenceIndex === index);
              return (
                <li key={`${span.sourceId}-${span.start}`}>
                  <RevealEvidenceButton span={span} index={index}>
                    <span className="block space-y-1.5 px-2 py-2 text-sm">
                      <span className="block font-medium">{index + 1}. kanıt</span>
                      {row && (
                        <span className="flex flex-wrap items-center gap-1.5 text-xs">
                          A {row.a ? <DiagnosisBadge code={row.a} /> : '—'} B {row.b ? <DiagnosisBadge code={row.b} /> : '—'}
                        </span>
                      )}
                      <span className="block">“{span.quote}”</span>
                      <span className="block text-xs text-ink-muted">{getSource(span.sourceId)?.title}. Kaynakta göster.</span>
                    </span>
                  </RevealEvidenceButton>
                </li>
              );
            })}
          </ol>
        )}
      </section>

      <section aria-labelledby="compare-notes" className="space-y-3 px-5 py-5 text-sm text-ink-muted">
        <h2 id="compare-notes" className="text-sm font-semibold text-ink">
          Nasıl okunur?
        </h2>
        <p>
          Fark her zaman B − A olarak verilir. Artı işareti B’nin o metrikte daha yüksek olduğunu söyler; bu tek başına B’nin
          daha iyi olduğu anlamına gelmez, metrikler farklı şeyleri ölçer.
        </p>
        <p>
          Bir soruda görülen fark tesadüf olabilir. Genel bir sonuca varmadan önce tüm değerlendirme setindeki ortalamalara ve
          teşhisi değişen sorulara bak. Set {EVAL_SET.length} sorudan oluşur; bu kadar az soruda küçük farklar güvenilir değildir.
        </p>
        <p>Ayarların tamamı bağlantıda saklanır; tarayıcıda saklanmaz ve hiçbir yere gönderilmez.</p>
      </section>
    </div>
  );
}
