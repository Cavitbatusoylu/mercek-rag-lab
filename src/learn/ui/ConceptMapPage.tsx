import { useRef, useState, type KeyboardEvent } from 'react';
import { formatHash } from '../../lib/router/hash';
import { PageHeader } from '../../pages/PageParts';
import { Button } from '../../ui/Button';
import { CONCEPT_EDGES, CONCEPTS, GROUP_LABEL, neighbours, TOUR, type ConceptNode } from '../conceptMap';
import { LINK } from './LessonParts';

const NODE_W = 160;
const NODE_H = 48;
const byId = new Map(CONCEPTS.map((node) => [node.id, node]));
/** Drawing and tab order follow the picture: top to bottom, then left to right. */
const ORDERED = [...CONCEPTS].sort((a, b) => a.y - b.y || a.x - b.x);

/** Point where the segment from the node centre towards (tx, ty) leaves the node's box. */
function exitPoint(node: ConceptNode, tx: number, ty: number, pad = 6): { x: number; y: number } {
  const dx = tx - node.x;
  const dy = ty - node.y;
  const sx = dx === 0 ? Infinity : (NODE_W / 2 + pad) / Math.abs(dx);
  const sy = dy === 0 ? Infinity : (NODE_H / 2 + pad) / Math.abs(dy);
  const s = Math.min(sx, sy);
  return { x: node.x + dx * s, y: node.y + dy * s };
}

type EdgeState = 'normal' | 'active' | 'dim';

function Edge({ from, to, state }: { from: ConceptNode; to: ConceptNode; state: EdgeState }) {
  const start = exitPoint(from, to.x, to.y);
  const end = exitPoint(to, from.x, from.y);
  return (
    <g className="mk-concept-fade" style={{ opacity: state === 'dim' ? 0.25 : 1 }}>
      <line
        x1={start.x}
        y1={start.y}
        x2={end.x}
        y2={end.y}
        strokeWidth={state === 'active' ? 2.2 : 1.3}
        className={state === 'active' ? 'stroke-accent' : 'stroke-line-strong'}
        strokeDasharray={from.inLab && to.inLab ? undefined : '5 4'}
        markerEnd={state === 'active' ? 'url(#concept-arrow-active)' : 'url(#concept-arrow)'}
      />
    </g>
  );
}

/** Edge labels are drawn only for the selected concept, on top of the nodes, so they never collide. */
function EdgeLabel({ from, to, label }: { from: ConceptNode; to: ConceptNode; label: string }) {
  const start = exitPoint(from, to.x, to.y);
  const end = exitPoint(to, from.x, from.y);
  // Horizontal edges between neighbouring nodes leave little room: put the label above the row.
  const horizontal = Math.abs(from.y - to.y) < 1;
  const mid = { x: (start.x + end.x) / 2, y: horizontal ? from.y - NODE_H / 2 - 16 : (start.y + end.y) / 2 };
  const width = label.length * 7.6 + 14;
  return (
    <g className="mk-fade">
      <rect x={mid.x - width / 2} y={mid.y - 12} width={width} height={24} rx={4} strokeWidth={1} className="fill-raised stroke-accent" />
      <text x={mid.x} y={mid.y + 5} textAnchor="middle" className="fill-ink text-[13px]">
        {label}
      </text>
    </g>
  );
}

function Details({ node, onSelect }: { node: ConceptNode | null; onSelect: (id: string) => void }) {
  if (!node) {
    return (
      <p className="text-ink-muted">
        Nereden başlayacağını bilmiyorsan “Akışı adım adım izle” düğmesine bas: bir belgenin cevaba dönüşene kadar
        geçtiği yolu kavram kavram gezersin. Ya da haritadan istediğin kavrama tıkla; tanımı ve bağlantıları burada
        açılır.
      </p>
    );
  }
  const outgoing = CONCEPT_EDGES.filter((edge) => edge.from === node.id);
  const incoming = CONCEPT_EDGES.filter((edge) => edge.to === node.id);
  return (
    <div className="space-y-4">
      <div className="space-y-1">
        <h2 id="concept-details-title" className="text-xl font-semibold">
          {node.label}
        </h2>
        <p className="text-sm text-ink-muted">
          {GROUP_LABEL[node.group]}
          {node.inLab ? '' : '. Mercek’te yok.'}
        </p>
      </div>
      <p>{node.definition}</p>
      {(incoming.length > 0 || outgoing.length > 0) && (
        <div className="space-y-2">
          <h3 className="text-sm font-semibold">Bağlantılar</h3>
          <ul className="space-y-1 text-sm">
            {incoming.map((edge) => (
              <li key={`in-${edge.from}`}>
                <button type="button" onClick={() => onSelect(edge.from)} className={LINK}>
                  {byId.get(edge.from)!.label}
                </button>{' '}
                → {edge.label} → {node.label}
              </li>
            ))}
            {outgoing.map((edge) => (
              <li key={`out-${edge.to}`}>
                {node.label} → {edge.label} →{' '}
                <button type="button" onClick={() => onSelect(edge.to)} className={LINK}>
                  {byId.get(edge.to)!.label}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
      <div className="space-y-2">
        <h3 className="text-sm font-semibold">Uygulamada</h3>
        <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
          {node.links.map((link) => (
            <li key={link.path}>
              <a href={formatHash(link.path)} className={LINK}>
                {link.label}
              </a>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

export function ConceptMapPage() {
  const [selected, setSelected] = useState<string | null>(null);
  const [focused, setFocused] = useState<string | null>(null);
  const tourIndex = selected === null ? -1 : TOUR.indexOf(selected);
  const related = new Set(selected ? [selected, ...neighbours(selected)] : []);
  const node = selected ? (byId.get(selected) ?? null) : null;

  const nodeRefs = useRef(new Map<string, SVGGElement>());
  // Pressing a selected concept again clears the selection (it is a toggle, as aria-pressed says).
  const toggle = (id: string) => setSelected((current) => (current === id ? null : id));
  /** From the details panel: select, and move focus to the concept on the map. */
  const jumpTo = (id: string) => {
    setSelected(id);
    nodeRefs.current.get(id)?.focus();
  };
  const onKey = (event: KeyboardEvent<SVGGElement>, id: string) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      toggle(id);
    }
  };

  return (
    <article className="space-y-8">
      <PageHeader
        title="Kavram haritası"
        lead="Bir RAG sisteminin parçaları ve aralarındaki ilişkiler, bu laboratuvarda kurulduğu hâliyle. Bir kavrama tıkla: bağlantıları vurgulanır ve ayrıntısı açılır."
      />

      <div className="space-y-6">
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Akış turu">
          {tourIndex === -1 ? (
            <Button size="sm" variant="primary" onClick={() => setSelected(TOUR[0]!)}>
              Akışı adım adım izle →
            </Button>
          ) : (
            <>
              <Button size="sm" variant="secondary" disabled={tourIndex === 0} onClick={() => setSelected(TOUR[tourIndex - 1]!)}>
                ← Önceki
              </Button>
              {tourIndex < TOUR.length - 1 ? (
                <Button size="sm" variant="primary" onClick={() => setSelected(TOUR[tourIndex + 1]!)}>
                  Sonraki: {byId.get(TOUR[tourIndex + 1]!)!.label} →
                </Button>
              ) : (
                <Button size="sm" variant="primary" onClick={() => setSelected(TOUR[0]!)}>
                  Baştan başla
                </Button>
              )}
              <span className="text-sm text-ink-muted tabular-nums">
                {tourIndex + 1} / {TOUR.length}
              </span>
            </>
          )}
        </div>
        <div
          role="region"
          aria-label="Kavram haritası çizimi; yatay kaydırılabilir"
          tabIndex={-1}
          className="relative overflow-x-auto rounded-lg border border-line bg-canvas"
        >
          <svg viewBox="0 0 1000 640" className="block w-full min-w-[40rem]" role="group" aria-label="Kavramlar">
            <defs>
              <marker id="concept-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
                <path d="M0 0 10 5 0 10z" className="fill-line-strong" />
              </marker>
              <marker id="concept-arrow-active" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
                <path d="M0 0 10 5 0 10z" className="fill-accent" />
              </marker>
            </defs>
            <g aria-hidden="true">
              {CONCEPT_EDGES.map((edge) => {
                const active = selected !== null && (edge.from === selected || edge.to === selected);
                return (
                  <Edge
                    key={`${edge.from}-${edge.to}`}
                    from={byId.get(edge.from)!}
                    to={byId.get(edge.to)!}
                    state={selected === null ? 'normal' : active ? 'active' : 'dim'}
                  />
                );
              })}
            </g>
            {ORDERED.map((concept) => {
              const isSelected = concept.id === selected;
              const dim = selected !== null && !related.has(concept.id);
              return (
                <g
                  key={concept.id}
                  ref={(element) => {
                    if (element) nodeRefs.current.set(concept.id, element);
                    else nodeRefs.current.delete(concept.id);
                  }}
                  role="button"
                  tabIndex={0}
                  aria-pressed={isSelected}
                  aria-label={`${concept.label}${concept.inLab ? '' : ' (uygulamada yok)'}`}
                  onClick={() => toggle(concept.id)}
                  onKeyDown={(event) => onKey(event, concept.id)}
                  onFocus={() => setFocused(concept.id)}
                  onBlur={() => setFocused((current) => (current === concept.id ? null : current))}
                  className="cursor-pointer outline-none transition-transform duration-300 ease-(--mk-ease-standard)"
                  style={{ transformBox: 'fill-box', transformOrigin: 'center', transform: isSelected ? 'scale(1.06)' : 'scale(1)' }}
                >
                  {focused === concept.id && (
                    <rect
                      x={concept.x - NODE_W / 2 - 5}
                      y={concept.y - NODE_H / 2 - 5}
                      width={NODE_W + 10}
                      height={NODE_H + 10}
                      rx={10}
                      fill="none"
                      strokeWidth={2}
                      className="stroke-focus"
                    />
                  )}
                  <rect
                    x={concept.x - NODE_W / 2}
                    y={concept.y - NODE_H / 2}
                    width={NODE_W}
                    height={NODE_H}
                    rx={6}
                    strokeWidth={isSelected ? 2 : 1.3}
                    strokeDasharray={concept.inLab ? undefined : '5 4'}
                    // Only the box fades; the label keeps AA contrast (ink-muted on the canvas).
                    style={{ opacity: dim ? 0.4 : 1 }}
                    className={'mk-concept-fade ' + (isSelected ? 'fill-accent stroke-accent' : related.has(concept.id) ? 'fill-accent-soft stroke-accent' : 'fill-raised stroke-line-strong')}
                  />
                  <text
                    x={concept.x}
                    y={concept.y + (concept.inLab ? 6 : -2)}
                    textAnchor="middle"
                    className={'text-[16px] font-medium ' + (isSelected ? 'fill-on-accent' : dim ? 'fill-ink-muted' : 'fill-ink')}
                  >
                    {concept.label}
                  </text>
                  {!concept.inLab && (
                    <text x={concept.x} y={concept.y + 16} textAnchor="middle" className={'text-[12px] ' + (isSelected ? 'fill-on-accent' : 'fill-ink-muted')}>
                      uygulamada yok
                    </text>
                  )}
                </g>
              );
            })}
            <g aria-hidden="true">
              {CONCEPT_EDGES.filter((edge) => edge.from === selected || edge.to === selected).map((edge) => (
                <EdgeLabel key={`${edge.from}-${edge.to}`} from={byId.get(edge.from)!} to={byId.get(edge.to)!} label={edge.label} />
              ))}
            </g>
          </svg>
        </div>

        <p role="status" className="sr-only">
          {node ? `${node.label} seçildi. Ayrıntısı haritanın altında.` : ''}
        </p>
        <aside aria-labelledby={node ? 'concept-details-title' : undefined} className="space-y-4 rounded-lg border border-line bg-surface p-5">
          <div key={node?.id ?? 'none'} className="mk-panel-in">
            <Details node={node} onSelect={jumpTo} />
          </div>
          {node && (
            <button type="button" onClick={() => setSelected(null)} className="text-sm text-ink-muted underline underline-offset-2">
              Seçimi kaldır
            </button>
          )}
        </aside>
      </div>

      <section aria-labelledby="concept-legend" className="space-y-2 text-sm text-ink-muted">
        <h2 id="concept-legend" className="text-base font-semibold text-ink">
          Nasıl okunur?
        </h2>
        <p>
          Oklar verinin yönünü gösterir: bir kavramın çıktısı diğerinin girdisidir. Üst sıra, belgeler için bir kez yapılan
          hazırlıktır (dizinleme). Orta sıra her soru geldiğinde sağdan sola çalışır. Alt sırada cevabı yazan üretici ve
          sonuçları puanlayan değerlendirme yer alır. Ayrıntıdaki “Uygulamada” bağlantıları, kavramı canlı gösteren sayfayı
          açar. Seçili kavrama yeniden basarsan seçim kalkar.
        </p>
      </section>
    </article>
  );
}
