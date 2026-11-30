import { useDeferredValue, useMemo, useState, type ReactNode } from 'react';
import { resolveConfig, type ComponentChoice } from '../../core/pipeline/config';
import { STEMMER_DISCLAIMER } from '../../core/text/stem';
import { fertility } from '../../core/tokenizers/tokenizers';
import { SOURCES } from '../../data/sources';
import { formatHash } from '../../lib/router/hash';
import { PageHeader, PageSection } from '../../pages/PageParts';
import { Button } from '../../ui/Button';
import { ImplementationBadge } from '../../ui/ImplementationBadge';
import { DIAGNOSIS_COPY, TAG_LABEL } from '../copy';
import type { DiagnosisCode } from '../../core/types';
import { formatDecimal, formatInteger, formatMetric } from '../format';
import { writePipelineState } from '../labState';
import { REGISTRIES } from '../runs';
import {
  analysisSteps,
  casingQuestions,
  codePoints,
  getTokenizerModel,
  normalizationStudy,
  TOKENIZER_CORPUS,
  STUDIED_TAGS,
} from '../turkish';
import { TableScroll, TD, TH } from './parts';
import { TokenChips } from './TokenChips';

const TOKEN_PRESETS = [
  { label: 'Örnek cümle', text: 'Arılar kovanlarımızdaki petekleri temizledi.' },
  { label: 'Ek merdiveni', text: 'kovan kovanlar kovanlarımız kovanlarımızda kovanlarımızdaki kovanlarımızdakiler' },
  { label: 'Kaynaklarda geçmeyen sözcükler', text: 'Çekirdeksizleştiremediklerimizden misiniz?' },
] as const;

const CASE_PRESET = 'İLAÇLAMA sonrası KOVANLARIN ISISI düştü; İşçi arılar çalışıyor.';

const TOKENIZERS = REGISTRIES.tokenizers.list();
const BPE_SPEC = REGISTRIES.tokenizers.require('bpe').params.find((spec) => spec.key === 'merges');

function SectionNote({ children }: { children: ReactNode }) {
  return <p className="text-ink-muted">{children}</p>;
}

function TokenizerLab() {
  const [text, setText] = useState<string>(TOKEN_PRESETS[0].text);
  const [merges, setMerges] = useState(300);
  const deferredMerges = useDeferredValue(merges);
  const deferredText = useDeferredValue(text);
  // Training (BPE) and the corpus-wide fertility depend only on the merge count.
  const models = useMemo(
    () =>
      TOKENIZERS.map((tokenizer) => {
        const model = getTokenizerModel(tokenizer.id, tokenizer.id === 'bpe' ? { merges: deferredMerges } : {});
        return { tokenizer, model, corpus: fertility(model, TOKENIZER_CORPUS.join('\n')) };
      }),
    [deferredMerges],
  );

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <label htmlFor="token-text" className="block text-sm font-medium">
          Metin
        </label>
        <textarea
          id="token-text"
          value={text}
          rows={2}
          maxLength={400}
          onChange={(event) => setText(event.currentTarget.value)}
          className="w-full rounded-md border border-line-strong bg-raised px-3 py-2 text-sm text-ink"
        />
        <div className="flex flex-wrap gap-2" role="group" aria-label="Hazır metinler">
          {TOKEN_PRESETS.map((preset) => (
            <Button key={preset.label} size="sm" variant={text === preset.text ? 'primary' : 'secondary'} aria-pressed={text === preset.text} onClick={() => setText(preset.text)}>
              {preset.label}
            </Button>
          ))}
        </div>
      </div>

      {BPE_SPEC?.kind === 'number' && (
        <div className="max-w-md space-y-1.5">
          <div className="flex items-baseline justify-between gap-3">
            <label htmlFor="bpe-merges" className="text-sm">
              {BPE_SPEC.label} (BPE)
            </label>
            <output htmlFor="bpe-merges" className="text-sm font-medium tabular-nums">
              {formatInteger(merges)}
            </output>
          </div>
          <input
            id="bpe-merges"
            type="range"
            min={BPE_SPEC.min}
            max={BPE_SPEC.max}
            step={BPE_SPEC.step}
            value={merges}
            aria-describedby="bpe-merges-description"
            onChange={(event) => setMerges(Number(event.currentTarget.value))}
            className="block w-full accent-(--mk-accent)"
          />
          <p id="bpe-merges-description" className="text-xs text-ink-muted">
            {BPE_SPEC.description} BPE her değerde tarayıcıda yeniden eğitilir.
          </p>
        </div>
      )}

      <ul className="space-y-5">
        {models.map(({ tokenizer, model }) => (
          <li key={tokenizer.id} className="space-y-3 rounded-md border border-line bg-raised p-4">
            <div className="space-y-1">
              <h3 className="flex flex-wrap items-center gap-2 text-base font-semibold">
                {tokenizer.label}
                <ImplementationBadge kind={tokenizer.implementation} />
              </h3>
              <p className="text-sm text-ink-muted">{tokenizer.description}</p>
            </div>
            <TokenChips model={model} text={deferredText} label={tokenizer.label} />
          </li>
        ))}
      </ul>

      <TableScroll label="Örnek kaynakların tamamında token/sözcük oranı">
        <table className="w-full text-sm">
          <caption className="px-3 pt-3 pb-1 text-left text-sm text-ink-muted">
            Örnek kaynakların tamamında ({SOURCES.length} belge) sözcük başına düşen token sayısı
          </caption>
          <thead className="bg-surface">
            <tr>
              <th scope="col" className={TH}>Tokenizer</th>
              <th scope="col" className={`${TH} text-right`}>Sözcük</th>
              <th scope="col" className={`${TH} text-right`}>Token</th>
              <th scope="col" className={`${TH} text-right`}>Sözcük başına token</th>
              <th scope="col" className={`${TH} text-right`}>Sözlük boyutu</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {models.map(({ tokenizer, model, corpus: result }) => (
              <tr key={tokenizer.id}>
                <th scope="row" className={`${TD} text-left font-medium`}>{tokenizer.label}</th>
                <td className={`${TD} text-right tabular-nums`}>{formatInteger(result.words)}</td>
                <td className={`${TD} text-right tabular-nums`}>{formatInteger(result.tokens)}</td>
                <td className={`${TD} text-right tabular-nums`}>
                  {result.tokensPerWord === null ? '—' : formatDecimal(Number(result.tokensPerWord.toFixed(2)))}
                </td>
                <td className={`${TD} text-right tabular-nums`}>
                  {model.vocabularySize === undefined ? '—' : formatInteger(model.vocabularySize)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </TableScroll>
      <SectionNote>
        Bu tokenizer’lar sözlüklerini aynı küçük korpustan öğrenir, bu yüzden kaynaklarda geçen sözcükler kolay bölünür.
        Kelime tabanlı tokenizer kendi korpusunda her sözcüğü tek token sayar, ama kaynaklarda geçmeyen her biçim sözlük
        dışı kalır. Gerçek dil modellerinin tokenizer’ları çok daha büyük korpuslarda eğitilir; buradaki sayılar onların
        Türkçe davranışını göstermez.
      </SectionNote>
    </div>
  );
}

const BM25 = REGISTRIES.retrievers.require('bm25');

/** The analysis belongs to the BM25 retriever; it carries that component's label. */
function AnalysisComponent() {
  return (
    <p className="flex flex-wrap items-center gap-2 text-sm text-ink-muted">
      <span className="text-ink">{BM25.label} sözcük analizi</span>
      <ImplementationBadge kind={BM25.implementation} />
      <span>Ek kırpma: {STEMMER_DISCLAIMER}</span>
    </p>
  );
}

function CasingLab() {
  const [text, setText] = useState(CASE_PRESET);
  const steps = analysisSteps(text);
  return (
    <div className="space-y-4">
      <AnalysisComponent />
      <div className="space-y-2">
        <label htmlFor="case-text" className="block text-sm font-medium">
          Metin
        </label>
        <input
          id="case-text"
          type="text"
          value={text}
          maxLength={300}
          onChange={(event) => setText(event.currentTarget.value)}
          className="h-10 w-full rounded-md border border-line-strong bg-raised px-3 text-sm text-ink"
        />
      </div>
      {steps.length === 0 ? (
        <p className="text-sm text-ink-muted">Metinde sözcük yok.</p>
      ) : (
        <TableScroll label="Sözcük analizi adımları">
          <table className="w-full text-sm">
            <thead className="bg-surface">
              <tr>
                <th scope="col" className={TH}>Yazıldığı gibi</th>
                <th scope="col" className={TH}>Türkçe küçük harf</th>
                <th scope="col" className={TH}>JavaScript varsayılanı</th>
                <th scope="col" className={TH}>Ek kırpma</th>
                <th scope="col" className={TH}>Aksan katlama</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {steps.map((step, index) => {
                const differs = step.naiveLower !== step.turkishLower;
                return (
                  <tr key={`${step.surface}-${index}`}>
                    <td className={`${TD} font-mono`}>{step.surface}</td>
                    <td className={`${TD} font-mono`}>{step.turkishLower}</td>
                    <td className={TD}>
                      <span className={'font-mono ' + (differs ? 'font-semibold text-danger' : '')}>{step.naiveLower}</span>
                      {differs && (
                        <span className="block text-xs text-ink-muted">
                          farklı: {codePoints(step.naiveLower).join(' ')}
                        </span>
                      )}
                    </td>
                    <td className={`${TD} font-mono`}>{step.stemmed}</td>
                    <td className={`${TD} font-mono`}>{step.folded}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </TableScroll>
      )}
      <SectionNote>
        JavaScript’in varsayılan küçük harf dönüşümü Türkçeyi bilmez: “I” harfini “ı” yerine “i” yapar, “İ” harfini de “i”
        ile ayrı bir birleşik nokta işaretine (U+0307) çevirir. Böylece “İLAÇLAMA” ile “ilaçlama” farklı terim olur. Ek
        kırpma sütunu Türkçe küçük harften sonra uygulanır; aksan katlama en son gelir.
      </SectionNote>
    </div>
  );
}

const CHUNKER_OPTIONS = REGISTRIES.chunkers.list();

function pipelineLink(chunker: ComponentChoice, options: { casing: string; foldDiacritics: boolean; stemming: boolean }) {
  const config = resolveConfig(REGISTRIES, { chunker, retriever: { id: 'bm25', params: { ...options } } });
  return formatHash('/lab/pipeline', writePipelineState({ config, query: { kind: 'question', questionId: 'q14' }, stage: 'evaluation' }));
}

function NormalizationStudy() {
  const [chunkerId, setChunkerId] = useState('structural');
  const chunker = useMemo(() => ({ id: chunkerId, params: {} }), [chunkerId]);
  const study = useMemo(() => normalizationStudy(chunker), [chunker]);
  const baseline = study[0]!;
  const naiveBaseline = study.find((row) => row.options.casing === 'naive' && !row.options.stemming && !row.options.foldDiacritics)!;
  const casingRows = casingQuestions(baseline.report, naiveBaseline.report);
  const codes = (list: readonly string[]) => list.map((code) => DIAGNOSIS_COPY[code as DiagnosisCode].label).join(', ');
  const metricLabels = baseline.report.metrics.map((metric) => metric.evaluator.label);
  const onOff = (value: boolean) => (value ? 'açık' : 'kapalı');

  return (
    <div className="space-y-4">
      <AnalysisComponent />
      <div className="max-w-sm space-y-1.5">
        <label htmlFor="study-chunker" className="block text-sm font-medium">
          Parçalama (tüm satırlarda aynı)
        </label>
        <select
          id="study-chunker"
          value={chunkerId}
          onChange={(event) => setChunkerId(event.currentTarget.value)}
          className="h-9 w-full rounded-md border border-line-strong bg-raised px-2 text-sm"
        >
          {CHUNKER_OPTIONS.map((option) => (
            <option key={option.id} value={option.id}>
              {option.label}
            </option>
          ))}
        </select>
      </div>

      <TableScroll label="Analiz seçeneklerinin değerlendirme setindeki etkisi">
        <table className="w-full text-sm">
          <thead className="bg-surface">
            <tr>
              <th scope="col" className={TH}>Küçük harf</th>
              <th scope="col" className={TH}>Ek kırpma</th>
              <th scope="col" className={TH}>Aksan katlama</th>
              {metricLabels.map((label) => (
                <th key={label} scope="col" className={`${TH} text-right`}>{label}</th>
              ))}
              <th scope="col" className={`${TH} text-right`}>Bulunan kanıt</th>
              {STUDIED_TAGS.map((tag) => (
                <th key={tag} scope="col" className={`${TH} text-right`}>“{TAG_LABEL[tag]}” soruları</th>
              ))}
              <th scope="col" className={`${TH} text-right`}>Dizin sözlüğü</th>
              <th scope="col" className={TH}>İncele</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {study.map((row, index) => (
              <tr key={JSON.stringify(row.options)} className={index === 0 ? 'bg-accent-soft' : ''}>
                <td className={TD}>
                  {row.options.casing === 'turkish' ? 'Türkçe' : 'JavaScript'}
                  {index === 0 && <span className="block text-xs text-ink-muted">varsayılan</span>}
                </td>
                <td className={TD}>{onOff(row.options.stemming)}</td>
                <td className={TD}>{onOff(row.options.foldDiacritics)}</td>
                {row.report.metrics.map((metric) => (
                  <td key={metric.evaluator.id} className={`${TD} text-right tabular-nums`}>{formatMetric(metric.mean)}</td>
                ))}
                <td className={`${TD} text-right tabular-nums`}>
                  {row.found}/{row.spans}
                </td>
                {row.tags.map((tag) => (
                  <td key={tag.tag} className={`${TD} text-right tabular-nums`}>
                    {tag.found}/{tag.spans}
                  </td>
                ))}
                <td className={`${TD} text-right tabular-nums`}>{row.vocabularySize === null ? '—' : formatInteger(row.vocabularySize)}</td>
                <td className={TD}>
                  <a href={pipelineLink(chunker, row.options)} className="rounded-sm whitespace-nowrap text-accent underline underline-offset-2">
                    Boru hattında aç
                  </a>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </TableScroll>
      <SectionNote>
        Her satır, değerlendirme setinin {baseline.report.questions.length} sorusunun tamamı bu tarayıcıda yeniden
        çalıştırılarak hesaplanır; yalnızca sözcük analizi değişir. Metrikler cevabı kaynaklarda olan sorular üzerinden
        ortalamadır; “bulunan kanıt” ilk k sonuçta bulunan kanıt aralıklarının sayısıdır. Ek kırpma dizin sözlüğünü
        küçültür, çünkü aynı sözcüğün ekli biçimleri tek terimde birleşir.
      </SectionNote>
      <h3 className="text-base font-semibold">Büyük harf içeren sorular</h3>
      <SectionNote>
        “{TAG_LABEL.casing}” etiketli sorularda iki küçük harf dönüşümünün ürettiği terimler ve teşhis (diğer seçenekler
        kapalı). JavaScript seçeneğinde parçalar da aynı biçimde küçültülür; bu yüzden yanlış küçültülen bir sorgu terimi
        yalnızca kaynakta aynı büyük harfle yazılmış terimlerle eşleşir. Sorunun kalan terimleri doğru parçayı bulmaya
        yetiyorsa teşhis değişmez.
      </SectionNote>
      <TableScroll label="Büyük harf içeren sorularda küçük harf dönüşümü">
        <table className="w-full text-sm">
          <thead className="bg-surface">
            <tr>
              <th scope="col" className={TH}>Soru</th>
              <th scope="col" className={TH}>Farklı çıkan terimler (Türkçe → JavaScript)</th>
              <th scope="col" className={TH}>Teşhis: Türkçe</th>
              <th scope="col" className={TH}>Teşhis: JavaScript</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {casingRows.map((row) => (
              <tr key={row.questionId}>
                <td className={TD}>
                  <span className="text-xs text-ink-muted">{row.questionId}</span> {row.question}
                </td>
                <td className={TD}>
                  {row.differing.length === 0
                    ? 'yok'
                    : `${row.differing.length}/${row.terms}: ` + row.differing.map((d) => `${d.turkish} → ${d.naive}`).join(', ')}
                </td>
                <td className={TD}>{codes(row.turkishCodes)}</td>
                <td className={TD}>{codes(row.naiveCodes)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </TableScroll>
      <SectionNote>
        Set küçüktür ({baseline.report.questions.length} soru): birkaç soruluk farklar bir seçeneğin genel olarak daha iyi
        olduğunu göstermez. Yanlış bir dönüşümün bu sette sonucu değiştirmemesi, onu doğru yapmaz.
      </SectionNote>
    </div>
  );
}

export function TurkishPage() {
  return (
    <article className="space-y-12">
      <PageHeader
        title="Türkçe katmanı"
        lead="Türkçe sözcükler ek alarak uzar ve iki farklı “i” harfi vardır. Bu sayfa, bunun tokenizer’ları ve sözcük tabanlı aramayı nasıl etkilediğini örnek kaynaklar üzerinde gösterir. Bütün sayılar bu tarayıcıda hesaplanır."
      />
      <PageSection id="turkish-tokens" title="Bir sözcük kaç token’a bölünüyor?">
        <SectionNote>
          Token/sözcük oranı (İngilizce “fertility”), bir sözcüğün ortalama kaç token’a bölündüğüdür. Bir dil modeli metni
          token olarak görür; aynı metin daha çok token’a bölünürse model daha fazla birim işler, yani metin ona daha
          “uzun” görünür. Aşağıya ekli bir sözcük yaz ve üç tokenizer’ın onu nasıl böldüğünü karşılaştır. Buradaki üç tokenizer eğitim amaçlı simülasyondur ve
          getirimde kullanılmaz: getirim, aşağıda anlatılan sözcük analizini kullanır.
        </SectionNote>
        <TokenizerLab />
      </PageSection>
      <PageSection id="turkish-casing" title="Büyük/küçük harf, ekler ve aksanlar">
        <CasingLab />
      </PageSection>
      <PageSection id="turkish-bm25" title="BM25 üzerindeki etki">
        <NormalizationStudy />
      </PageSection>
    </article>
  );
}
