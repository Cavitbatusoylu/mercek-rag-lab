import { useState } from 'react';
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

function RagExample() {
  const [questionId, setQuestionId] = useState<string>(EXAMPLE_QUESTIONS[0]);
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
          <Button key={id} size="sm" variant={id === questionId ? 'primary' : 'secondary'} aria-pressed={id === questionId} onClick={() => setQuestionId(id)}>
            {getQuestion(id)!.question}
          </Button>
        ))}
      </div>

      <ol key={questionId} className="mk-panel-in space-y-5">
        <li className="space-y-2">
          <h3 className="flex flex-wrap items-center gap-2 font-semibold">
            1. Getirim
            <ImplementationBadge kind="real" />
          </h3>
          <p className="text-sm text-ink-muted">
            BM25, soru terimlerini içeren parçaları bulur; nadir terimlere daha çok ağırlık verir. Yapısal parçalama, en
            fazla {EXAMPLE_CONFIG.k} sonuç.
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
        </li>

        <li className="space-y-2">
          <h3 className="flex flex-wrap items-center gap-2 font-semibold">
            2. Zenginleştirme
            <ImplementationBadge kind="simulation" />
          </h3>
          <p className="text-sm text-ink-muted">
            Bulunan parçalar soruyla birlikte bir istem (prompt) hâline getirilir. Aşağıdaki istem gerçekten bu parçalardan
            kuruldu; bir dil modeli kullanılsaydı ona bu metin verilirdi. Mercek istemi hiçbir yere göndermez.
          </p>
          {abstained ? (
            <p className="text-sm">Sunulan parça olmadığı için istem kurulmadı. Bir dil modeli bu durumda bağlamsız kalırdı.</p>
          ) : (
            <pre tabIndex={0} aria-label="Dil modeline gidecek istem" className="relative max-h-72 overflow-auto rounded-md bg-sunken p-3 font-mono text-xs whitespace-pre-wrap">
              {buildPrompt(question.question, presented)}
            </pre>
          )}
        </li>

        <li className="space-y-2">
          <h3 className="flex flex-wrap items-center gap-2 font-semibold">
            3. Üretme
            <ImplementationBadge kind="simulation" />
          </h3>
          <p className="text-sm text-ink-muted">
            Mercek’in yanıt üreticisi cevabı yalnızca sunulan parçalardaki cümlelerden kurar ve her cümleye kaynak numarası
            ekler. Bir dil modeli gibi yeni cümle yazmaz; bu yüzden kaynakta olmayan bir şey söyleyemez. Hiçbir cümle soruyu
            yeterince desteklemiyorsa “yeterli bilgi yok” der.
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
        </li>
      </ol>
      <p className="text-sm">
        <a href={pipelineLink} className={LINK}>
          Bu soruyu boru hattında aşama aşama incele
        </a>
      </p>
    </div>
  );
}

export function WhatIsRagLesson() {
  return (
    <article className="space-y-10">
      <PageHeader
        title="RAG nedir?"
        lead="Getirme destekli üretim (Retrieval-Augmented Generation): bir dil modeline cevap yazdırmadan önce, ilgili bilgiyi senin kaynaklarından bulup ona vermek."
      />

      <LessonSection id="rag-explain" title="Açıklama">
        <p>
          Bir dil modeli eğitildiği metinlerden öğrendiklerini bilir; senin kooperatifinin el kitabını, dün girilen denetim
          kayıtlarını bilmez. Bilmediği bir şey sorulduğunda da çoğu zaman susmaz, akla yatkın ama yanlış bir cevap
          yazabilir.
        </p>
        <p>RAG bunu üç adımla çözmeye çalışır:</p>
        <ol className="list-decimal space-y-2 pl-6">
          <li>
            <strong className="font-semibold">Getirim:</strong> Soruyla ilgili parçalar kaynaklardan bulunur.
          </li>
          <li>
            <strong className="font-semibold">Zenginleştirme:</strong> Bu parçalar soruyla birlikte modele verilecek isteme
            eklenir.
          </li>
          <li>
            <strong className="font-semibold">Üretme:</strong> Model cevabı bu parçalara dayanarak yazar ve hangi parçayı
            kullandığını gösterebilir.
          </li>
        </ol>
        <p>
          Getirim, sonraki adımların sınırını belirler: doğru parça bulunmazsa en iyi model bile onu kullanamaz. Mercek bu
          yüzden yükleme, parçalama, arama, sıralama, cevap üretme ve değerlendirmenin her adımını ayrı ayrı gösterir.
          Cevabı bir dil modeli yerine, sunulan cümleleri kaynak numarasıyla alıntılayan açıklanabilir bir üretici yazar.
        </p>
      </LessonSection>

      <LessonSection id="rag-example" title="Etkileşimli örnek">
        <p className="text-ink-muted">
          Bir soru seç. Üç adım da örnek kaynaklar üzerinde, şu anda bu tarayıcıda çalışır: getirim parçaları bulur, istem
          bu parçalardan kurulur, cevap bu parçaların cümlelerinden yazılır.
        </p>
        <RagExample />
      </LessonSection>

      <LessonSection id="rag-points" title="Akılda kalacaklar">
        <KeyPoints
          points={[
            'RAG = getirim + zenginleştirme + üretme. Model cevabı kendi belleğinden değil, getirilen parçalardan yazmaya yönlendirilir.',
            'Getirim yanlış parçayı bulursa model yanlış bağlamla çalışır. Cevap kaynaklarda yoksa “yeterli bilgi yok” demek doğru davranıştır; cevap kaynaklarda varken susmak ise bir hatadır.',
            'Cevabı kaynaklarda olmayan bir soru da kaynaklarla sözcük paylaşabilir; basit bir skor eşiği bunu her zaman yakalayamaz.',
            <>
              Getirimin kalitesi ölçülebilir: doğru parça ilk sonuçlarda mı? Bunu{' '}
              <LessonLink path="/lab/pipeline">boru hattında</LessonLink> ve{' '}
              <LessonLink path="/lab/compare">yan yana deneyde</LessonLink> görebilirsin.
            </>,
          ]}
        />
      </LessonSection>

      <LessonSection id="rag-exercise" title="Alıştırma">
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
