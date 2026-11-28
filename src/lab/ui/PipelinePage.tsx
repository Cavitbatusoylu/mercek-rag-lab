import { useEffect, useRef, type ReactNode } from 'react';
import { PageHeader } from '../../pages/PageParts';
import { clearSourceMark } from '../sourceMark';
import type { LabStage } from '../labState';
import { QuestionPicker } from './QuestionPicker';
import { SourceViewer } from './SourceViewer';
import { STAGE_PANEL_ID, StageRail, stageTabId } from './StageRail';
import { ChunkingView } from './stages/ChunkingView';
import { EvaluationView } from './stages/EvaluationView';
import { LoadingView } from './stages/LoadingView';
import { RankingView } from './stages/RankingView';
import { RetrievalView } from './stages/RetrievalView';
import { usePipelineLab } from './usePipelineLab';

export function PipelinePage() {
  const { state, update, trace, questionTrace } = usePipelineLab();
  const pickerRef = useRef<HTMLDivElement>(null);
  const queryKey = state.query.kind === 'question' ? `q:${state.query.questionId}` : `free:${state.query.text}`;

  // A marked range belongs to the question it was chosen for.
  useEffect(() => clearSourceMark(), [queryKey]);

  const views: Record<LabStage, ReactNode> = {
    loading: <LoadingView trace={trace} />,
    chunking: <ChunkingView trace={trace} questionTrace={questionTrace} />,
    retrieval: <RetrievalView trace={trace} questionTrace={questionTrace} />,
    ranking: <RankingView trace={trace} questionTrace={questionTrace} />,
    evaluation: (
      <EvaluationView
        trace={trace}
        questionTrace={questionTrace}
        onPickQuestion={() => pickerRef.current?.querySelector('select')?.focus()}
      />
    ),
  };

  return (
    <article className="space-y-8">
      <PageHeader
        title="Boru hattı"
        lead="Bir soru seç ve her aşamada ne olduğunu incele. Bütün sayılar şu anda bu tarayıcıda, örnek kaynaklar üzerinde hesaplanır. Dil modeli yoktur ve cevap üretilmez: laboratuvar getirimi inceler."
      />

      <div ref={pickerRef} className="max-w-3xl">
        <QuestionPicker idPrefix="pipeline" value={state.query} onChange={(query) => update({ query })} />
      </div>

      <div className="space-y-6">
        <StageRail stage={state.stage} onChange={(stage) => update({ stage })} trace={trace} questionTrace={questionTrace} />
        <div id={STAGE_PANEL_ID} role="tabpanel" aria-labelledby={stageTabId(state.stage)} tabIndex={0} className="rounded-sm">
          {views[state.stage]}
        </div>
      </div>

      <SourceViewer />
    </article>
  );
}
