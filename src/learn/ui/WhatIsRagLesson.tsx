import { useState, type ReactNode } from 'react';
import { resolveConfig } from '../../core/pipeline/config';
import { buildPrompt } from '../../core/generators/prompt';
import { describeChunk, formatScore, formatScorePair } from '../../core/pipeline/format';
import { writePipelineState } from '../../lab/labState';
import { getQueryTrace, getQuestion, REGISTRIES } from '../../lab/runs';
import { formatHash } from '../../lib/router/hash';
import { PageHeader } from '../../pages/PageParts';
import { Button } from '../../ui/Button';
import { ImplementationBadge } from '../../ui/ImplementationBadge';
import { Exercise, KeyPoints, LessonLink, LessonProgressPanel, LessonSection, LINK } from './LessonParts';

export const LESSON_ID = 'what-is-rag';
const EXERCISES = ['abstain', 'retrieval-first'] as const;

/** Two answerable questions and one whose answer is not in the sources. */
const EXAMPLE_QUESTIONS = ['q11', 'q05', 'q29'] as const;
const EXAMPLE_CONFIG = resolveConfig(REGISTRIES, { chunker: { id: 'structural' }, k: 3 });

const STEP_COUNT = 3;
const STEP_NAMES = ['Getirim', 'Zenginleştirme', 'Üretme'] as const;

/** One numbered step of the example; later steps stay hidden until the reader opens them. */
function Step({ n, title, kind, children }: { n: number; title: string; kind: 'real' | 'simulation'; children: ReactNode }) {
  return (
    <li className="mk-panel-in relative space-y-2 border-l-2 border-accent pl-6">
      <span
        aria-hidden="true"
        className="absolute top-0 -left-[0.8rem] grid size-6 place-items-center rounded-full bg-accent text-xs font-bold text-on-accent"
      >
        {n}
      </span>
      <h3 className="flex flex-wrap items-center gap-2 font-semibold">
        {title}
        <ImplementationBadge kind={kind} />
      </h3>
      {children}
    </li>
  );
}

function RagExample() {
  const [questionId, setQuestionId] = useState<string>(EXAMPLE_QUESTIONS[0]);
  const [shown, setShown] = useState(1);
  const question = getQuestion(questionId)!;
  const trace = getQueryTrace(EXAMPLE_CONFIG, question.question);
  const { presented, abstained, topScore } = trace.ranking.output;
  const answer = trace.generation.output;
  const pipelineLink = formatHash(
    '/lab/pipeline',
    writePipelineState({ config: EXAMPLE_CONFIG, query: { kind: 'question', questionId }, stage: 'evaluation' }),
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap gap-2" role="group" aria-label="Örnek soru">
        {EXAMPLE_QUESTIONS.map((id) => (
          <Button
            key={id}
            size="sm"
            variant={id === questionId ? 'primary' : 'secondary'}
            aria-pressed={id === questionId}
            onClick={() => {
              setQuestionId(id);
              setShown(1);
            }}
          >
            {getQuestion(id)!.question}
          </Button>
        ))}
      </div>

      <ol key={questionId} className="ml-3 space-y-7">
        <Step n={1} title="Getirim: ilgili parçaları bul" kind="real">
          <p className="text-sm text-ink-muted">
            Sorudaki sözcükler kaynaklarda aranır (BM25). “Varroa” gibi nadir bir sözcük, “ve” gibi her yerde geçen bir
            sözcükten çok daha fazla puan kazandırır. En iyi {EXAMPLE_CONFIG.k} parça seçilir.
          </p>
          {abstained ? (
            <p className="rounded-md bg-warning-soft px-3 py-2 text-sm text-warning">
              {topScore === null
                ? 'Hiçbir parça soruyla ortak terim içermiyor. Sistem “yeterli bilgi yok” dedi.'
                : (([score, threshold]) => `En iyi skor (${score}) eşiğin (${threshold}) altında. Sistem “yeterli bilgi yok” dedi.`)(
                    formatScorePair(topScore, EXAMPLE_CONFIG.minScore),
                  )}
            </p>
          ) : (
            <ol className="space-y-2">
              {presented.map((candidate) => (
                <li key={candidate.chunk.id} className="space-y-1 rounded-md border border-line bg-raised p-3 text-sm">
                  <p className="flex flex-wrap gap-x-3 text-ink-muted">
                    <span className="font-medium text-ink">{candidate.rank}.</span>
                    <span>{describeChunk(candidate.chunk)}</span>
                    <span className="tabular-nums">skor {formatScore(candidate.score)}</span>
                  </p>
                  <p className="line-clamp-3 whitespace-pre-wrap">{candidate.chunk.text}</p>
                </li>
              ))}
            </ol>
          )}
        </Step>

        {shown >= 2 && (
          <Step n={2} title="Zenginleştirme: soruya bağlam ekle" kind="simulation">
          <p className="text-sm text-ink-muted">
            Bulunan parçalar soruyla birlikte tek bir metne, isteme (prompt) yerleştirilir. Bu, modele “cevabı şu notlara
            bakarak yaz” demektir. Aşağıdaki istem gerçekten bu parçalardan kuruldu; Mercek onu hiçbir yere göndermez,
            yalnızca gösterir.
          </p>
          {abstained ? (
            <p className="text-sm">Sunulan parça olmadığı için istem kurulmadı. Bir dil modeli bu durumda bağlamsız kalırdı.</p>
          ) : (
            <pre tabIndex={0} aria-label="Dil modeline gidecek istem" className="relative max-h-72 overflow-auto rounded-md bg-sunken p-3 font-mono text-xs whitespace-pre-wrap">
              {buildPrompt(question.question, presented)}
            </pre>
          )}
          </Step>
        )}

        {shown >= 3 && (
          <Step n={3} title="Üretme: cevabı yaz, kaynağını göster" kind="simulation">
          <p className="text-sm text-ink-muted">
            Mercek’in yanıt üreticisi cevabı yalnızca parçalardaki cümlelerden seçerek kurar ve her cümleye [1], [2] gibi
            kaynak numarası ekler. Yeni cümle yazmadığı için kaynakta olmayan bir şey söyleyemez; uygun cümle bulamazsa
            “yeterli bilgi yok” der.
          </p>
          <p
            className={
              'rounded-md px-3 py-2 text-sm ' + (answer.abstained ? 'bg-warning-soft text-warning' : 'border border-line bg-raised')
            }
          >
            {answer.abstained ? (
              <>
                <strong>Yeterli bilgi yok.</strong>{' '}
                {answer.reason === 'no-context' ? 'Sunulan parça yok.' : 'Sunulan parçalar soruyu yeterince desteklemiyor.'}
              </>
            ) : (
              answer.text
            )}
          </p>
          <p className="text-sm text-ink-muted">
            Karşılaştırma için değerlendirme setindeki elle yazılmış referans cevap:{' '}
            <span className="text-ink">{question.answer ?? 'cevap kaynaklarda yok.'}</span>
          </p>
          </Step>
        )}
      </ol>
      <div className="flex flex-wrap items-center gap-3">
        {shown < STEP_COUNT ? (
          <>
            <Button size="sm" variant="primary" onClick={() => setShown((n) => n + 1)}>
              Sonraki adım: {STEP_NAMES[shown]} →
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setShown(STEP_COUNT)}>
              Hepsini göster
            </Button>
          </>
        ) : (
          <Button size="sm" variant="secondary" onClick={() => setShown(1)}>
            Baştan izle
          </Button>
        )}
        <span className="text-sm text-ink-muted tabular-nums" role="status">
          Adım {shown} / {STEP_COUNT}
        </span>
      </div>
      <p className="text-sm">
        <a href={pipelineLink} className={LINK}>
          Bu soruyu boru hattında aşama aşama incele →
        </a>
      </p>
    </div>
  );
}

const RAG_STEPS = [
  ['Getirim', 'Soruyla ilgili parçalar kaynaklardan bulunur.'],
  ['Zenginleştirme', 'Parçalar soruyla birlikte modele verilecek metne eklenir.'],
  ['Üretme', 'Cevap bu parçalara dayanarak yazılır ve kaynağı gösterilir.'],
] as const;

export function WhatIsRagLesson() {
  return (
    <article className="space-y-10">
      <PageHeader
        title="RAG nedir?"
        lead="Getirme destekli üretim (Retrieval-Augmented Generation): bir dil modeline cevap yazdırmadan önce, ilgili bilgiyi senin kaynaklarından bulup ona vermek."
      />

      <LessonSection id="rag-explain" title="Önce bir benzetme">
        <p>
          Bir dil modeli, çok kitap okumuş ama sınava kitapsız giren bir öğrenci gibidir. Eğitildiği metinlerden
          öğrendiklerini bilir; senin kooperatifinin el kitabını ya da dün girilen kovan denetim kayıtlarını bilmez.
          Bilmediği bir şey sorulunca da çoğu zaman susmaz, kulağa doğru gelen ama yanlış bir cevap uydurabilir.
        </p>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1.5 rounded-lg border border-line bg-raised p-4">
            <p className="font-semibold">Kapalı kitap sınavı</p>
            <p className="text-sm text-ink-muted">
              Yalnızca dil modeli. Cevap modelin belleğinden gelir; nereden öğrendiğini gösteremez, güncel ya da sana özel
              bilgiyi bilmez.
            </p>
          </div>
          <div className="space-y-1.5 rounded-lg border border-accent bg-accent-soft p-4">
            <p className="font-semibold">Açık kitap sınavı = RAG</p>
            <p className="text-sm">
              Cevaplamadan önce senin belgelerinden ilgili sayfalar bulunup modelin önüne konur. Cevap bu sayfalara dayanır
              ve hangi sayfadan geldiği gösterilebilir.
            </p>
          </div>
        </div>
        <p>RAG (Retrieval-Augmented Generation, “getirme destekli üretim”) bu açık kitap düzenini üç adımla kurar:</p>
        <ol className="grid gap-3 sm:grid-cols-3">
          {RAG_STEPS.map(([title, text], index) => (
            <li key={title} className="space-y-1 rounded-lg border border-line bg-surface p-4">
              <p className="flex items-center gap-2 font-semibold">
                <span aria-hidden="true" className="grid size-6 place-items-center rounded-full bg-accent text-xs font-bold text-on-accent">
                  {index + 1}
                </span>
                {title}
              </p>
              <p className="text-sm text-ink-muted">{text}</p>
            </li>
          ))}
        </ol>
        <p>
          En kritik adım ilkidir: doğru sayfa bulunmazsa en iyi model bile onu kullanamaz. Bu yüzden Mercek her adımı ayrı
          ayrı gösterir. Cevabı bir dil modeli yerine, bulunan cümleleri kaynak numarasıyla alıntılayan açıklanabilir bir
          üretici yazar; böylece cevabın her cümlesinin nereden geldiğini görebilirsin.
        </p>
      </LessonSection>

      <LessonSection id="rag-example" title="Kendin dene">
        <p className="text-ink-muted">
          Örnek kaynaklar arıcılık üzerine: bal arısı kolonisini anlatan bir metin, bir kooperatifin üye el kitabı ve kovan
          denetim kayıtları. Bir soru seç ve adımları sırayla aç; her şey şu anda bu tarayıcıda gerçekten çalışıyor. Üçüncü
          soru bilerek seçildi: cevabı kaynaklarda yok. Sistemin ne yaptığına bak.
        </p>
        <RagExample />
      </LessonSection>

      <LessonSection id="rag-points" title="Akılda kalacaklar">
        <KeyPoints
          points={[
            'RAG = getirim + zenginleştirme + üretme. Model cevabı kendi belleğinden değil, getirilen parçalardan yazmaya yönlendirilir.',
            'Getirim yanlış parçayı bulursa model yanlış bağlamla çalışır. Cevap kaynaklarda yoksa “yeterli bilgi yok” demek doğru davranıştır; cevap kaynaklarda varken susmak ise bir hatadır.',
            'Dikkat: cevabı kaynaklarda olmayan bir soru da kaynaklarla aynı sözcükleri paylaşabilir (“varroa”, “kovan” …). Basit bir puan eşiği bunu her zaman yakalayamaz.',
            <>
              Getirimin kalitesi ölçülebilir: doğru parça ilk sonuçlarda mı? Bunu{' '}
              <LessonLink path="/lab/pipeline">boru hattında</LessonLink> ve{' '}
              <LessonLink path="/lab/compare">yan yana deneyde</LessonLink> görebilirsin.
            </>,
          ]}
        />
      </LessonSection>

      <LessonSection id="rag-exercise" title="Kendini sına">
        <Exercise
          lessonId={LESSON_ID}
          id={EXERCISES[0]}
          prompt="Cevabı kaynaklarda olmayan bir soru geldiğinde iyi bir RAG sistemi ne yapmalı?"
          options={[
            { id: 'closest', label: 'En yüksek skorlu parçayı yine de kanıt olarak sunmalı.' },
            { id: 'abstain', label: '“Yeterli bilgi yok” demeli.' },
            { id: 'memory', label: 'Dil modelinin kendi bilgisiyle bir cevap yazdırmalı.' },
          ]}
          correctId="abstain"
          explanation="Kaynakta olmayan bir bilgi için parça sunmak kullanıcıyı yanlış kanıta yönlendirir. Mercek bunu “yanlış kanıt sunuldu” olarak teşhis eder."
          hint="Sistemin dayanabileceği bir kaynak olmadığında hangi davranış kullanıcıyı yanıltmaz?"
        />
        <Exercise
          lessonId={LESSON_ID}
          id={EXERCISES[1]}
          prompt="Doğru cevabı içeren parça getirim aşamasında bulunamadıysa ne olur?"
          options={[
            { id: 'fixed', label: 'Dil modeli eksik bilgiyi tamamlar, sonuç etkilenmez.' },
            { id: 'retrieval-first', label: 'Model o parçayı göremez; cevap bu parçaya dayanamaz.' },
            { id: 'rerank', label: 'Sıralama aşaması parçayı sonradan ekler.' },
          ]}
          correctId="retrieval-first"
          explanation="Sıralama yalnızca getirilen adayları dizer; aday listesinde olmayan bir parça sonraki hiçbir adımda ortaya çıkmaz."
          hint="Sıralama ve üretme hangi parçalar üzerinde çalışır?"
        />
      </LessonSection>

      <LessonProgressPanel lessonId={LESSON_ID} exerciseIds={EXERCISES} />
    </article>
  );
}
