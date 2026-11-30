import { useDeferredValue, useState } from 'react';
import { formatInteger } from '../../lab/format';
import { REGISTRIES } from '../../lab/runs';
import { getTokenizerModel } from '../../lab/turkish';
import { TokenChips } from '../../lab/ui/TokenChips';
import { SOURCES } from '../../data/sources';
import { PageHeader } from '../../pages/PageParts';
import { ImplementationBadge } from '../../ui/ImplementationBadge';
import {
  characterCountExercise,
  LESSON_BPE_MERGES,
  smallestVocabulary,
  unseenWordOutcome,
  type UnseenWordOutcome,
} from '../tokenExercises';
import { Exercise, KeyPoints, LessonLink, LessonProgressPanel, LessonSection } from './LessonParts';

export const LESSON_ID = 'tokens';
const EXERCISES = ['char-count', 'smallest-vocabulary', 'unseen-word'] as const;
const COUNT_WORD = 'kovanlarımızdaki';
const UNSEEN_WORD = 'kovancıklarımızdan';
const TOKENIZERS = REGISTRIES.tokenizers.list();
/** Quick picks for the interactive example: one root, growing suffixes, a new form and a sentence. */
const SAMPLES = ['kovan', 'kovanlar', 'kovanlarımızdaki', 'kovancıklarımızdan', 'Arılar çiçeklerden nektar toplar.'] as const;

const UNSEEN_OPTIONS: readonly { id: UnseenWordOutcome; label: string }[] = [
  { id: 'several-known', label: 'Sözlükteki parçalara (“kovan”, “lar” …) bölünür.' },
  { id: 'one-unknown', label: 'Tek bir token olur, ama bu token sözlükte yoktur (sözlük dışı).' },
  { id: 'one-known', label: 'Tek bir token olur ve sözlükte bulunur.' },
];

/** Explanation for whichever outcome the tokenizer actually produced (the answer is computed). */
const UNSEEN_EXPLANATION: Record<UnseenWordOutcome, string> = {
  'one-unknown':
    'Kelime tabanlı sözlük yalnızca kaynaklarda görülen biçimleri içerir. Yeni bir ekli biçim, kökü bilinse bile sözlük dışı kalır; alt sözcük tokenizer’ları bu sorunu parçalara bölerek azaltır.',
  'one-known': 'Bu biçim kaynaklarda geçtiği için kelime tabanlı sözlükte bulunuyor ve tek token olarak tanınıyor.',
  'several-known': 'Bu tokenizer sözcüğü sözlükteki parçalara böldü.',
};

function TokenExample() {
  const [text, setText] = useState(COUNT_WORD);
  const deferred = useDeferredValue(text);
  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <label htmlFor="lesson-token-text" className="block text-sm font-medium">
          Bir sözcük ya da cümle yaz
        </label>
        <input
          id="lesson-token-text"
          type="text"
          value={text}
          maxLength={200}
          onChange={(event) => setText(event.currentTarget.value)}
          className="h-10 w-full rounded-md border border-line-strong bg-raised px-3 text-sm text-ink"
        />
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Hazır örnekler">
          <span className="text-sm text-ink-muted">Ya da birini seç:</span>
          {SAMPLES.map((sample) => (
            <button
              key={sample}
              type="button"
              aria-pressed={text === sample}
              onClick={() => setText(sample)}
              className={
                'rounded-full border px-3 py-1 text-sm transition-colors ' +
                (text === sample ? 'border-accent bg-accent-soft text-ink' : 'border-line bg-raised hover:bg-sunken')
              }
            >
              {sample}
            </button>
          ))}
        </div>
        <p className="text-sm text-ink-muted">
          İpucu: “kovan” → “kovanlar” → “kovanlarımızdaki” sırasıyla tıkla ve her tokenizer’da token sayısının nasıl
          değiştiğini izle.
        </p>
      </div>
      <ul className="space-y-4">
        {TOKENIZERS.map((tokenizer) => (
          <li key={tokenizer.id} className="space-y-2 rounded-md border border-line bg-raised p-4">
            <h3 className="flex flex-wrap items-center gap-2 font-semibold">
              {tokenizer.label}
              <ImplementationBadge kind={tokenizer.implementation} />
            </h3>
            <TokenChips
              model={getTokenizerModel(tokenizer.id, tokenizer.id === 'bpe' ? { merges: LESSON_BPE_MERGES } : {})}
              text={deferred}
              label={tokenizer.label}
            />
          </li>
        ))}
      </ul>
      <p className="text-sm text-ink-muted">
        BPE burada {formatInteger(LESSON_BPE_MERGES)} birleştirmeyle eğitildi. Birleştirme sayısını{' '}
        <LessonLink path="/lab/turkish">Türkçe katmanı</LessonLink> sayfasında değiştirebilirsin.
      </p>
    </div>
  );
}

const TOKENIZER_KINDS = [
  [
    'Kelime tabanlı',
    'Her sözcük için hazır, tek parça bir blok.',
    'Kutu çok büyür; kutuda olmayan yeni bir sözcük “sözlük dışı” kalır.',
  ],
  [
    'Karakter tabanlı',
    'Her harf için bir blok; kutu çok küçük.',
    'Her şey yazılabilir, ama bir sözcük çok sayıda parçadan oluşur.',
  ],
  [
    'Alt sözcük (BPE)',
    'Sık görülen harf dizileri (“kovan”, “lar”) tek blok olur.',
    'Sık sözcükler bütün kalır, nadir olanlar bilinen parçalara bölünür. Büyük dil modelleri bu yolu kullanır.',
  ],
] as const;

export function TokensLesson() {
  const count = characterCountExercise(COUNT_WORD);
  const vocabulary = smallestVocabulary();
  const unseen = unseenWordOutcome(UNSEEN_WORD);
  const label = (id: string) => REGISTRIES.tokenizers.require(id).label;

  return (
    <article className="space-y-10">
      <PageHeader
        title="Tokenizer ve token kavramı"
        lead="Bir dil modeli metni harf harf ya da sözcük sözcük değil, token adı verilen parçalar hâlinde görür. Metni bu parçalara bölen araca tokenizer denir."
      />

      <LessonSection id="tokens-explain" title="Önce bir benzetme">
        <p>
          Lego parçalarını düşün. Bir dil modeli metni harf harf ya da sözcük sözcük değil, önceden belirlenmiş parçalarla
          “kurar”. Bu parçalara <strong className="font-semibold">token</strong>, metni parçalara ayıran araca{' '}
          <strong className="font-semibold">tokenizer</strong> denir. Tokenizer’ın kullanabildiği parçaların listesi de
          onun <strong className="font-semibold">sözlüğüdür</strong>; model aslında metni değil, bu parçaların sözlükteki
          numaralarını görür.
        </p>
        <p>Parça kutusunu hazırlamanın üç yolu var:</p>
        <ul className="grid gap-3 sm:grid-cols-3">
          {TOKENIZER_KINDS.map(([title, analogy, tradeoff]) => (
            <li key={title} className="space-y-1.5 rounded-lg border border-line bg-surface p-4">
              <p className="font-semibold">{title}</p>
              <p className="text-sm">{analogy}</p>
              <p className="text-sm text-ink-muted">{tradeoff}</p>
            </li>
          ))}
        </ul>
        <p>
          Türkçe neden ilginç? Çünkü eklemeli bir dildir: “kovan”, “kovanlar”, “kovanlarımızdaki” aynı kökten türer.
          Kelime tabanlı bir sözlükte bunların her biri ayrı bir giriştir; alt sözcük tokenizer’ı ise “kovan” kökünü ve
          “lar”, “ımız” gibi ekleri ayrı parçalar olarak öğrenebilir. Bir sözcüğün ortalama kaç token’a bölündüğüne{' '}
          <strong className="font-semibold">token/sözcük oranı</strong> denir (İngilizce kaynaklarda “fertility”; Türkçede
          bazen “doğurganlık” diye çevrilir). Oran büyüdükçe aynı metin modele daha uzun görünür.
        </p>
        <p className="rounded-md bg-sunken px-3 py-2 text-sm">
          Not: Buradaki üç tokenizer’ın algoritmaları gerçekten çalışır, ama yalnızca uygulamadaki {SOURCES.length} örnek
          belgeyle eğitilmiştir. Gerçek dil modellerinin tokenizer’ları milyarlarca sözcükle eğitilir; sonuçlar onlarla
          aynı olmaz, mantık aynıdır.
        </p>
      </LessonSection>

      <LessonSection id="tokens-example" title="Kendin dene">
        <p className="text-ink-muted">
          Yazdığın metin aynı anda üç tokenizer’la bölünür. Her renkli kutu bir token’dır; kesik çerçeveli ve “?” işaretli
          kutular sözlükte olmayan, yani tokenizer’ın tanımadığı parçalardır.
        </p>
        <TokenExample />
      </LessonSection>

      <LessonSection id="tokens-points" title="Akılda kalacaklar">
        <KeyPoints
          points={[
            'Token, bir modelin işlediği metin birimidir; bir sözcük, bir sözcük parçası ya da tek bir harf olabilir.',
            'Sözlük küçüldükçe bir sözcük daha çok token’a bölünür; sözlük büyüdükçe görülmemiş biçimler sorun olur.',
            'Türkçede ekler yüzünden bir kökten çok sayıda sözcük biçimi türer. Bu, kelime tabanlı sözlükleri şişirir ve sözlük dışı sözcükleri artırır; alt sözcük tokenizer’ı ise ekli sözcüğü birkaç token’a bölerek çözer.',
            <>
              Sözcük tabanlı aramada (BM25) benzer bir sorun vardır: “kovan” ile “kovanda” farklı terimlerdir. Etkisini{' '}
              <LessonLink path="/lab/turkish">Türkçe katmanında</LessonLink> ölçebilirsin.
            </>,
          ]}
        />
      </LessonSection>

      <LessonSection id="tokens-exercise" title="Kendini sına">
        <p className="text-sm text-ink-muted">
          Cevaplar ezbere yazılmadı: tokenizer’lar bu sayfada çalıştırılarak hesaplanıyor. Takılırsan sözcüğü yukarıdaki
          kutuya yazıp kendin bak.
        </p>
        <Exercise
          lessonId={LESSON_ID}
          id={EXERCISES[0]}
          prompt={`“${count.word}” sözcüğü karakter tabanlı tokenizer ile kaç token’a bölünür?`}
          options={count.options.map((n) => ({ id: String(n), label: formatInteger(n) }))}
          correctId={String(count.answer)}
          explanation={`Karakter tabanlı tokenizer her harfi ayrı token yapar; sözcükte ${formatInteger(count.answer)} harf var.`}
          hint="Bu tokenizer metni hangi birimlere böler? Yukarıdaki örneğe sözcüğü yazıp sayabilirsin."
        />
        <Exercise
          lessonId={LESSON_ID}
          id={EXERCISES[1]}
          prompt="Örnek kaynaklar üzerinde kurulan sözlüklerden hangisi en küçüktür?"
          options={TOKENIZERS.map((tokenizer) => ({ id: tokenizer.id, label: tokenizer.label }))}
          correctId={vocabulary.id}
          explanation={`${label(vocabulary.id)} sözlüğünde ${formatInteger(vocabulary.sizes[vocabulary.id] ?? 0)} giriş var. ${TOKENIZERS.filter((t) => t.id !== vocabulary.id)
            .map((t) => `${t.label}: ${formatInteger(vocabulary.sizes[t.id] ?? 0)}`)
            .join('; ')}.`}
          hint="Bir sözlüğün en az kaç girişe ihtiyacı olur? Örnekteki “Sözlük boyutu” değerlerine bak."
        />
        <Exercise
          lessonId={LESSON_ID}
          id={EXERCISES[2]}
          prompt={`Kelime tabanlı tokenizer, kaynaklarda hiç geçmeyen “${UNSEEN_WORD}” sözcüğüyle karşılaşınca ne olur?`}
          options={UNSEEN_OPTIONS}
          correctId={unseen}
          explanation={UNSEEN_EXPLANATION[unseen]}
          hint="Bu tokenizer sözcüğü bölmez. Sözlüğünde neler var?"
        />
      </LessonSection>

      <LessonProgressPanel lessonId={LESSON_ID} exerciseIds={EXERCISES} />
    </article>
  );
}
