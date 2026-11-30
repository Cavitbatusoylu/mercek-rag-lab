import type { ReactNode } from 'react';
import { describeChunk, formatScore } from '../../core/pipeline/format';
import { chunkGain } from '../../core/pipeline/relevance';
import { getSource } from '../../data/sources';
import { STAGE_LABEL } from '../copy';
import type { LabStage } from '../labState';
import { DEFAULT_CONFIG } from '../runs';
import { ConfigForm } from './ConfigForm';
import { CopyLinkButton } from './CopyLinkButton';
import { DiagnosisBadge, RelevanceBadge, RevealChunkButton, RevealEvidenceButton } from './parts';
import { usePipelineLab } from './usePipelineLab';

function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section aria-labelledby={id} className="space-y-4 px-5 py-5">
      <h2 id={id} className="text-sm font-semibold">
        {title}
      </h2>
      {children}
    </section>
  );
}

export const STAGE_NOTES: Record<LabStage, readonly string[]> = {
  loading: [
    'Yükleyiciler her kaynağı biçimine göre okur: düz metin satırlara, Markdown başlıklara, CSV satır ve hücrelere ayrılır.',
    'Boru hattı, kanıt aralıkları işaretli üç örnek kaynakla çalışır; teşhis ve metrikler bu işaretlere dayanır. Kendi belgelerin (TXT, Markdown, CSV, HTML, Word, PDF) için Proje alanını kullan.',
  ],
  chunking: [
    'Sabit boyutlu parçalama metni belirli uzunlukta, isteğe bağlı örtüşen pencerelere böler; belgenin yapısını bilmez.',
    'Yapısal parçalama Markdown başlıklarını, paragrafları ve CSV satırlarını sınır olarak kullanır. Bağlam ön eki (örneğin başlık yolu) parçayla birlikte dizine eklenir.',
    'Parça çok küçükse kanıt bölünür; çok büyükse ilgisiz metin de gelir ve skor sulanır.',
  ],
  retrieval: [
    'BM25 ve TF-IDF sözcük tabanlıdır: anlamı değil, ortak terimleri görür. Aynı şeyi farklı sözcüklerle soran bir soru (farklı ifade) bu yüzden kaçabilir.',
    'LSA her parçaya belgelerden öğrenilen yoğun bir vektör verir; ortak sözcük olmadan da eşleşebilir ama ayrıntıda bulanıklaşır. Hibrit getirim BM25 ile LSA’nın sıralarını RRF ile birleştirir.',
    'Türkçede ekler aynı sözcüğü farklı terimlere dönüştürür (“kovan”, “kovanda”, “kovanların”). Ek kırpma bunu kısmen giderir, ama sezgisel bir yöntemdir ve hata yapar.',
    'Bu boru hattında belirteçleme, getiricinin kendi sözcük analizidir. BPE gibi alt sözcük tokenizer’ları Türkçe katmanında ayrıca incelenir.',
  ],
  ranking: [
    'İsteğe bağlı yeniden sıralama (terim yakınlığı), sorgu terimleri birbirine yakın geçen adayları öne alır; sıralama aşaması bu yeni sıraya bakar.',
    'Sunulan sonuç sayısı k ile, “yeterli bilgi yok” kararı eşikle belirlenir. Eşiği yükseltmek yanlış kanıt sunmayı azaltır, ama cevabı olan sorularda da susmaya yol açar.',
    'Örnek veride, varsayılan ayarlarla da yapısal parçalamayla da hiçbir eşik değeri cevaplanabilir ve cevapsız soruları tam olarak ayırmıyor (bunu bir test doğrular). Bu, sözcük tabanlı skorun bir sınırıdır.',
  ],
  generation: [
    'Üretici cevabı yalnızca sunulan parçalardaki cümlelerden kurar ve her cümleye kaynak numarası ekler; kaynakta olmayan bir şey söyleyemez.',
    'Sunulan parçaların hiçbir cümlesi soruyu yeterince desteklemiyorsa üretici de “yeterli bilgi yok” der. Bu, skor eşiğinden sonra ikinci bir güvenlik ağıdır.',
    'Değerlendirme sorularında cevabın kanıt aralıklarından alıntı yapıp yapmadığı ayrıca denetlenir.',
  ],
  evaluation: [
    'Recall@k: ilgili parçaların ne kadarı ilk k sonuçta. MRR: ilk ilgili parçanın sırasının tersi (k ile sınırlı değil). nDCG@k: ilgili parçalar ne kadar üstte.',
    'Teşhis her kanıt için tek bir sonuç verir ve en erken aşamadaki nedeni bildirir: kesilmiş, getirilmemiş, gereksiz “yeterli bilgi yok”, sıralamada düşmüş ya da bulundu.',
    'Recall parçalara, teşhis kanıta bakar. Örtüşen parçalarda kanıt “bulundu” iken Recall 1’in altında kalabilir.',
  ],
};

export function PipelineInspector() {
  const { state, update, trace, questionTrace } = usePipelineLab();
  const question = questionTrace?.question;
  const presented = trace.ranking.output.presented;

  return (
    <div className="divide-y divide-line">
      <Section id="lab-evidence" title="Kanıtlar">
        {question ? (
          question.evidence.length > 0 ? (
            <ol className="space-y-2">
              {question.evidence.map((span, index) => {
                const diagnosis = questionTrace.evaluation.output.diagnoses.find((d) => d.evidenceIndex === index);
                return (
                  <li key={`${span.sourceId}-${span.start}`}>
                    <RevealEvidenceButton span={span} index={index}>
                      <span className="block space-y-1.5 px-2 py-2 text-sm">
                        <span className="flex flex-wrap items-center gap-2">
                          <span className="font-medium">{index + 1}. kanıt</span>
                          {diagnosis && <DiagnosisBadge code={diagnosis.code} />}
                        </span>
                        <span className="block">“{span.quote}”</span>
                        <span className="block text-xs text-ink-muted">
                          {getSource(span.sourceId)?.title}, karakter {span.start}–{span.end}. Kaynakta göster.
                        </span>
                      </span>
                    </RevealEvidenceButton>
                  </li>
                );
              })}
            </ol>
          ) : (
            <p className="text-sm text-ink-muted">
              Bu sorunun cevabı kaynaklarda yok, dolayısıyla kanıt aralığı da yok. Sistem bir parça sunduysa bu yanlış
              kanıttır.
            </p>
          )
        ) : (
          <p className="text-sm text-ink-muted">Kendi sorunda doğru kanıt bilinmiyor. Aşağıda sistemin sunduğu sonuçlar var.</p>
        )}

        <h3 className="pt-2 text-xs font-semibold text-ink-muted">Sistemin sunduğu sonuçlar</h3>
        {presented.length === 0 ? (
          <p className="text-sm text-ink-muted">Hiçbiri: sistem “yeterli bilgi yok” dedi.</p>
        ) : (
          <ol className="space-y-2">
            {presented.map((candidate) => (
              <li key={candidate.chunk.id} className="grid grid-cols-[1.5rem_1fr] gap-x-1 text-sm">
                <span className="font-medium tabular-nums">{candidate.rank}.</span>
                <span className="min-w-0 space-y-1">
                  <span className="block">{describeChunk(candidate.chunk)}</span>
                  <span className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-muted">
                    {question && <RelevanceBadge gain={chunkGain(candidate.chunk, question, state.config.minCoverage)} />}
                    skor {formatScore(candidate.score)}
                    <RevealChunkButton chunk={candidate.chunk} />
                  </span>
                </span>
              </li>
            ))}
          </ol>
        )}
      </Section>

      <Section id="lab-settings" title="Ayarlar">
        <p className="text-sm text-ink-muted">
          Her değişiklik bütün boru hattını yeniden çalıştırır. Ayarlar adres çubuğundaki bağlantıda saklanır, tarayıcıda
          saklanmaz.
        </p>
        <CopyLinkButton />
        <ConfigForm idPrefix="pipeline" config={state.config} defaults={DEFAULT_CONFIG} onChange={(config) => update({ config })} />
      </Section>

      <Section id="lab-notes" title={`Açıklamalar: ${STAGE_LABEL[state.stage]}`}>
        <div className="space-y-3 text-sm text-ink-muted">
          {STAGE_NOTES[state.stage].map((note) => (
            <p key={note}>{note}</p>
          ))}
        </div>
      </Section>
    </div>
  );
}
