/**
 * Concept map of a RAG system as built in this lab. Plain data, so the
 * structure can be tested (every edge connects existing nodes, every link
 * points at a real page) and drawn as an SVG.
 *
 * Coordinates are in a 1000 × 640 viewBox.
 */

export type ConceptGroup = 'indexing' | 'query' | 'evaluation' | 'model' | 'generation';

export interface ConceptNode {
  readonly id: string;
  readonly label: string;
  readonly group: ConceptGroup;
  readonly x: number;
  readonly y: number;
  readonly definition: string;
  /** False for parts of a full RAG system the app does not contain (drawn dashed). Every current concept is in the lab. */
  readonly inLab: boolean;
  /** Where the concept can be seen or learned in the app. */
  readonly links: readonly { readonly path: string; readonly label: string }[];
}

export interface ConceptEdge {
  readonly from: string;
  readonly to: string;
  readonly label: string;
}

export const GROUP_LABEL: Record<ConceptGroup, string> = {
  indexing: 'Dizinleme (bir kez)',
  query: 'Soru başına',
  evaluation: 'Değerlendirme',
  model: 'Modelin girdisi',
  generation: 'Üretim',
};

const LAB = { path: '/lab/pipeline', label: 'Boru hattı' };
const TURKISH = { path: '/lab/turkish', label: 'Türkçe katmanı' };
const RAG_LESSON = { path: '/learn/what-is-rag', label: 'Ders: RAG nedir?' };
const TOKEN_LESSON = { path: '/learn/tokens', label: 'Ders: Tokenizer ve token kavramı' };
const COMPARE = { path: '/lab/compare', label: 'Yan yana deney' };
const WORKSPACE = { path: '/lab/workspace', label: 'Proje alanı' };

export const CONCEPTS: readonly ConceptNode[] = [
  {
    id: 'source',
    label: 'Kaynak belge',
    group: 'indexing',
    x: 90,
    y: 90,
    inLab: true,
    definition:
      'Sistemin bilgi aldığı metin. Örnek veride bir düz metin, bir Markdown belgesi ve bir CSV tablosu vardır; proje alanında kendi TXT, Markdown, CSV, HTML, Word ve PDF belgelerini ekleyebilirsin.',
    links: [LAB, WORKSPACE],
  },
  {
    id: 'loader',
    label: 'Yükleyici',
    group: 'indexing',
    x: 290,
    y: 90,
    inLab: true,
    definition: 'Belgeyi biçimine göre okur, metni standart biçime getirir ve yapısını (satırlar, başlıklar, tablo satırları) çıkarır.',
    links: [LAB],
  },
  {
    id: 'chunk',
    label: 'Parça',
    group: 'indexing',
    x: 490,
    y: 90,
    inLab: true,
    definition: 'Getirimin birimi. Belge sabit boyutlu ya da yapısal olarak parçalara bölünür; sistem bütün belgeyi değil parçaları bulur ve sunar.',
    links: [LAB, COMPARE],
  },
  {
    id: 'analysis',
    label: 'Sözcük analizi',
    group: 'indexing',
    x: 690,
    y: 90,
    inLab: true,
    definition: 'Metni arama terimlerine çevirir: sözcüklere ayırma, Türkçe küçük harf, isteğe bağlı aksan katlama ve ek kırpma. Parçalar ve sorular aynı analizden geçer.',
    links: [TURKISH, LAB],
  },
  {
    id: 'index',
    label: 'Dizin',
    group: 'indexing',
    x: 890,
    y: 90,
    inLab: true,
    definition:
      'Hangi terimin hangi parçada kaç kez geçtiğini ve ne kadar nadir olduğunu tutar (BM25, TF-IDF); LSA’da her parçanın öğrenilmiş yoğun vektörünü de saklar. Sorgu geldiğinde skorlar buradan hesaplanır.',
    links: [LAB],
  },
  {
    id: 'question',
    label: 'Soru',
    group: 'query',
    x: 90,
    y: 300,
    inLab: true,
    definition: 'Kullanıcının sorusu. Laboratuvarda değerlendirme setinden seçilir ya da serbestçe yazılır.',
    links: [LAB, RAG_LESSON],
  },
  {
    id: 'retrieval',
    label: 'Getirim',
    group: 'query',
    x: 890,
    y: 300,
    inLab: true,
    definition:
      'Sorunun terimleriyle ya da vektörüyle dizini arar ve adayları skoruyla döndürür: BM25 ve TF-IDF sözcük eşleşmesine, LSA yoğun vektör benzerliğine dayanır; hibrit getirim ikisini birleştirir.',
    links: [LAB, RAG_LESSON],
  },
  {
    id: 'ranking',
    label: 'Sıralama ve top-k',
    group: 'query',
    x: 690,
    y: 300,
    inLab: true,
    definition: 'Adayları skora göre dizer ve ilk k tanesini sunar. İsteğe bağlı yeniden sıralama (terim yakınlığı) bu sırayı önce günceller.',
    links: [LAB],
  },
  {
    id: 'threshold',
    label: '“Yeterli bilgi yok”',
    group: 'query',
    x: 490,
    y: 300,
    inLab: true,
    definition: 'En iyi skor eşiğin altındaysa sistem hiçbir parça sunmaz. Basit bir kuraldır ve hata yapabilir.',
    links: [LAB],
  },
  {
    id: 'tokenizer',
    label: 'Tokenizer',
    group: 'model',
    x: 290,
    y: 470,
    inLab: true,
    definition: 'Metni bir dil modelinin işlediği birimlere (token) böler. Laboratuvardaki tokenizer’lar eğitim amaçlı simülasyonlardır; getirim kendi sözcük analizini kullanır.',
    links: [TOKEN_LESSON, TURKISH],
  },
  {
    id: 'generator',
    label: 'Yanıt üretici',
    group: 'generation',
    x: 90,
    y: 470,
    inLab: true,
    definition:
      'Sunulan parçaları bağlam olarak alıp cevabı yazar. Üretim sistemlerinde bu bir dil modelidir; Mercek’teki üretici cevabı yalnızca sunulan parçalardaki cümlelerden, kaynak numarasıyla kurar ve destek yetersizse “yeterli bilgi yok” der.',
    links: [LAB, WORKSPACE, RAG_LESSON],
  },
  {
    id: 'evidence',
    label: 'Kanıt aralığı',
    group: 'evaluation',
    x: 490,
    y: 560,
    inLab: true,
    definition: 'Değerlendirme setinde, cevabın kaynakta geçtiği karakter aralığı. Bir parça bu aralığın yeterli kısmını içeriyorsa ilgilidir.',
    links: [LAB],
  },
  {
    id: 'metrics',
    label: 'Metrikler',
    group: 'evaluation',
    x: 690,
    y: 470,
    inLab: true,
    definition: 'Recall@k, MRR ve nDCG@k: ilgili parçaların sunulup sunulmadığını ve ne kadar üstte olduğunu ölçer. Ayrı ayrı okunur.',
    links: [LAB, COMPARE],
  },
  {
    id: 'diagnosis',
    label: 'Hata teşhisi',
    group: 'evaluation',
    x: 890,
    y: 560,
    inLab: true,
    definition: 'Her kanıt için hatanın hangi aşamada olduğunu kural tabanlı olarak söyler: kesilmiş, getirilmemiş, sıralamada düşmüş, gereksiz “yeterli bilgi yok” ya da bulundu.',
    links: [LAB, COMPARE],
  },
];

export const CONCEPT_EDGES: readonly ConceptEdge[] = [
  { from: 'source', to: 'loader', label: 'okunur' },
  { from: 'loader', to: 'chunk', label: 'parçalanır' },
  { from: 'chunk', to: 'analysis', label: 'terimlere çevrilir' },
  { from: 'analysis', to: 'index', label: 'dizine eklenir' },
  { from: 'question', to: 'analysis', label: 'aynı analizden geçer' },
  { from: 'index', to: 'retrieval', label: 'aranır' },
  { from: 'retrieval', to: 'ranking', label: 'adaylar' },
  { from: 'ranking', to: 'threshold', label: 'en iyi skor' },
  { from: 'threshold', to: 'generator', label: 'sunulan parçalar' },
  { from: 'tokenizer', to: 'generator', label: 'girdiyi böler' },
  { from: 'ranking', to: 'metrics', label: 'sıralama' },
  { from: 'evidence', to: 'metrics', label: 'neyin ilgili olduğu' },
  { from: 'evidence', to: 'diagnosis', label: 'beklenen yer' },
  { from: 'ranking', to: 'diagnosis', label: 'sıra ve karar' },
];

/**
 * Order of the guided tour: the data's path from a source document to an
 * evaluated answer, followed by the side concepts.
 */
export const TOUR: readonly string[] = [
  'source',
  'loader',
  'chunk',
  'analysis',
  'index',
  'question',
  'retrieval',
  'ranking',
  'threshold',
  'generator',
  'tokenizer',
  'evidence',
  'metrics',
  'diagnosis',
];

export function neighbours(id: string): string[] {
  return CONCEPT_EDGES.flatMap((edge) => (edge.from === id ? [edge.to] : edge.to === id ? [edge.from] : []));
}
