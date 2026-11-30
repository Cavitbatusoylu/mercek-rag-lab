import type { AnswerVerdict } from '../core/pipeline/trace';
import type { DiagnosisCode, PipelineStageId, QuestionTag } from '../core/types';

/** Turkish names shared by the lab views and the exports. */

export const STAGE_LABEL: Record<PipelineStageId, string> = {
  loading: 'Yükleme',
  chunking: 'Parçalama',
  tokenization: 'Belirteçleme',
  retrieval: 'Getirim',
  reranking: 'Yeniden sıralama',
  ranking: 'Sıralama',
  generation: 'Yanıt üretimi',
  evaluation: 'Değerlendirme',
};

export type Tone = 'success' | 'warning' | 'danger';

export const DIAGNOSIS_COPY: Record<DiagnosisCode, { readonly label: string; readonly tone: Tone }> = {
  found: { label: 'Bulundu', tone: 'success' },
  truncated: { label: 'Kesilmiş kanıt', tone: 'danger' },
  'not-retrieved': { label: 'Getirilmemiş', tone: 'danger' },
  'ranked-out': { label: 'Sıralamada düşmüş', tone: 'warning' },
  'wrongly-abstained': { label: 'Gereksiz “yeterli bilgi yok”', tone: 'warning' },
  'correctly-abstained': { label: 'Doğru “yeterli bilgi yok”', tone: 'success' },
  'false-evidence': { label: 'Yanlış kanıt sunuldu', tone: 'danger' },
};

export const ANSWER_COPY: Record<AnswerVerdict, { readonly label: string; readonly tone: Tone; readonly explanation: string }> = {
  grounded: { label: 'Kanıta dayalı', tone: 'success', explanation: 'Cevap, sorunun her kanıt aralığından alıntı içeriyor.' },
  partial: { label: 'Kısmen kanıta dayalı', tone: 'warning', explanation: 'Cevap kanıt aralıklarının yalnızca bir kısmından alıntı içeriyor.' },
  'off-evidence': { label: 'Kanıt dışı', tone: 'danger', explanation: 'Cevaptaki cümlelerin hiçbiri sorunun kanıt aralıklarından gelmiyor.' },
  'wrong-abstention': { label: 'Gereksiz “yeterli bilgi yok”', tone: 'warning', explanation: 'Cevap kaynaklarda var, ama yanıt “yeterli bilgi yok” oldu.' },
  'correct-abstention': { label: 'Doğru “yeterli bilgi yok”', tone: 'success', explanation: 'Cevap kaynaklarda yok ve yanıt doğru biçimde “yeterli bilgi yok” oldu.' },
  'false-answer': { label: 'Uydurma riski: cevap verildi', tone: 'danger', explanation: 'Cevap kaynaklarda yok, ama bir cevap verildi.' },
};

export const DIAGNOSIS_ORDER: readonly DiagnosisCode[] = [
  'found',
  'truncated',
  'not-retrieved',
  'ranked-out',
  'wrongly-abstained',
  'correctly-abstained',
  'false-evidence',
];

export const TAG_LABEL: Record<QuestionTag, string> = {
  lexical: 'sözcük eşleşmesi',
  morphology: 'ekler',
  casing: 'büyük/küçük harf',
  diacritics: 'Türkçe karakterler',
  paraphrase: 'farklı ifade',
  numeric: 'sayı',
  table: 'tablo',
  'multi-evidence': 'birden çok kanıt',
  'cross-source': 'kaynaklar arası',
  unanswerable: 'cevabı kaynaklarda yok',
};
