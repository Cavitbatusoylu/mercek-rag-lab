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

      <LessonSection id="tokens-explain" title="Açıklama">
        <p>
          Tokenizer’ın bir <strong className="font-semibold">sözlüğü</strong> vardır: tanıdığı token’ların listesi. Her token
          sözlükte bir numarayla tutulur ve model aslında bu numaraları işler. Sözlüğü kurmanın üç temel yolu var:
        </p>
        <ul className="list-disc space-y-2 pl-6">
          <li>
            <strong className="font-semibold">Kelime tabanlı:</strong> her sözcük bir token. Sözlük çok büyür ve hiç
            görülmemiş bir sözcük “sözlük dışı” kalır.
          </li>
          <li>
            <strong className="font-semibold">Karakter tabanlı:</strong> her harf bir token. Sözlük çok küçüktür ve her şey
            yazılabilir, ama bir sözcük çok sayıda token’a bölünür.
          </li>
          <li>
            <strong className="font-semibold">Alt sözcük (örneğin BPE):</strong> sık görülen harf dizileri tek token olur.
            Sık kökler ve ekler bütün kalır, nadir sözcükler parçalara bölünür. Büyük dil modellerinde yaygın olarak alt
            sözcük yöntemleri kullanılır; bu laboratuvar o tokenizer’ların hiçbirini içermez.
          </li>
        </ul>
        <p>
          Türkçe eklemeli bir dildir: “kovan”, “kovanlar”, “kovanlarımızdaki” aynı kökten türer. Kelime tabanlı bir sözlükte
          bunların her biri ayrı giriştir; alt sözcük tokenizer’ı ise kökü ve ekleri ayrı token’lar olarak öğrenebilir. Bir
          sözcüğün ortalama kaç token’a bölündüğüne <strong className="font-semibold">doğurganlık</strong> denir.
        </p>
        <p className="rounded-md bg-sunken px-3 py-2 text-sm">
          Buradaki tokenizer’lar eğitim amaçlı simülasyonlardır: algoritmalar gerçekten çalışır, ama yalnızca uygulamadaki{' '}
          {SOURCES.length} örnek belge üzerinde eğitilir. Hiçbiri gerçek bir dil modelinin tokenizer’ı değildir.
        </p>
      </LessonSection>

      <LessonSection id="tokens-example" title="Etkileşimli örnek">
        <p className="text-ink-muted">
          Yazdığın metin üç tokenizer’la bölünür. Komşu token’lar farklı tonla gösterilir; kesik çerçeveli ve “?” işaretli
          token’lar sözlükte yoktur.
        </p>
        <TokenExample />
      </LessonSection>

      <LessonSection id="tokens-points" title="Akılda kalacaklar">
        <KeyPoints
          points={[
            'Token, bir modelin işlediği metin birimidir; bir sözcük, bir sözcük parçası ya da tek bir harf olabilir.',
            'Sözlük küçüldükçe bir sözcük daha çok token’a bölünür; sözlük büyüdükçe görülmemiş biçimler sorun olur.',
            'Türkçede ekler yüzünden sözcük biçimi çok fazladır; bu, kelime tabanlı sözlükleri şişirir ve sözlük dışı biçimleri artırır. Alt sözcük tokenizer’ında ise ekli bir sözcük birden çok token’a bölünür. (Bu laboratuvar başka dillerle karşılaştırma yapmaz.)',
            <>
              Sözcük tabanlı aramada (BM25) benzer bir sorun vardır: “kovan” ile “kovanda” farklı terimlerdir. Etkisini{' '}
              <LessonLink path="/lab/turkish">Türkçe katmanında</LessonLink> ölçebilirsin.
            </>,
          ]}
        />
      </LessonSection>

      <LessonSection id="tokens-exercise" title="Alıştırma">
        <p className="text-sm text-ink-muted">Doğru cevaplar tokenizer’lar bu sayfada çalıştırılarak hesaplanır.</p>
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
