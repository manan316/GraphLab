/** Traverse mechanic: click vertices in BFS or DFS order, with a live queue / stack. */
import { useEffect, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import type { TraverseStep } from '../../../types/puzzle';
import { edgesBetween, nextBfsCandidates, nextDfsCandidates } from '../../../engine/graph';
import { GraphCanvas, type EdgeVisual, type NodeVisual } from '../../graph/GraphCanvas';
import { label, type StepViewProps } from '../types';

export function TraverseStepView(p: StepViewProps<TraverseStep>) {
  const { step, graph, puzzle, theme, submit, say, oops, hintLevel, locked, play, reduced } = p;
  const [order, setOrder] = useState<string[]>([step.start]);
  const [treeEdges, setTreeEdges] = useState<string[]>([]);
  const isBfs = step.algorithm === 'bfs';
  const info = isBfs ? nextBfsCandidates(graph, step.start, order) : nextDfsCandidates(graph, step.start, order);
  const candidates = info.candidates;
  const frontier = isBfs ? (info as { queue: string[] }).queue : (info as { stack: string[] }).stack;
  const explorer = isBfs ? frontier[0] : frontier[frontier.length - 1];

  const [pendingCheck, setPendingCheck] = useState<string[] | null>(null);
  useEffect(() => {
    if (pendingCheck) {
      submit({ mechanic: 'traverse', order: pendingCheck });
      setPendingCheck(null);
    }
  }, [pendingCheck, submit]);

  const visit = (id: string) => {
    if (locked) return;
    if (order.includes(id)) {
      say(`${label(graph, id)} has already been visited.`, 'info');
      return;
    }
    if (!candidates.includes(id)) {
      oops(
        isBfs
          ? `Not yet! BFS is still exploring around ${label(graph, explorer)} — its unvisited neighbours come first.`
          : `DFS keeps going deeper from ${label(graph, explorer)}. Pick one of its unvisited neighbours.`,
      );
      return;
    }
    const parentEdge = edgesBetween(graph, explorer, id)[0];
    const next = [...order, id];
    setOrder(next);
    if (parentEdge) setTreeEdges((t) => [...t, parentEdge.id]);
    play('step');
    const after = isBfs ? nextBfsCandidates(graph, step.start, next) : nextDfsCandidates(graph, step.start, next);
    if (after.candidates.length === 0) setPendingCheck(next);
  };

  const nodeVisuals: Record<string, NodeVisual> = {};
  order.forEach((id, i) => (nodeVisuals[id] = { tone: 'visited', badge: i + 1 }));
  if (explorer && !locked) nodeVisuals[explorer] = { ...nodeVisuals[explorer], tone: 'current' };
  if (hintLevel >= 3 && candidates[0] && !locked) nodeVisuals[candidates[0]] = { tone: 'hint' };
  const edgeVisuals: Record<string, EdgeVisual> = {};
  treeEdges.forEach((id) => (edgeVisuals[id] = { tone: 'active' }));

  const canvas = (
    <GraphCanvas
      nodes={graph.nodes}
      edges={graph.edges}
      directed={graph.directed}
      theme={theme}
      nodeVisuals={nodeVisuals}
      edgeVisuals={edgeVisuals}
      onNodeTap={visit}
      token={order[order.length - 1]}
      reduced={reduced}
      ariaLabel={`${puzzle.title}: tap vertices in ${isBfs ? 'breadth-first' : 'depth-first'} order`}
      nodeAria={(n) => `${n.label}${order.includes(n.id) ? `, visited ${order.indexOf(n.id) + 1}` : ''}`}
    />
  );

  const controls = (
    <div className="space-y-3">
      <div>
        <p className="mb-1 text-sm font-extrabold">{isBfs ? 'Queue (first in, first out)' : 'Stack (the trail you are on)'}</p>
        <div className="flex min-h-11 flex-wrap items-center gap-1.5 rounded-2xl border-[3px] border-dashed border-sky-deep bg-sky/60 p-2" aria-live="polite">
          {frontier.length === 0 && <span className="text-sm text-ink-soft">Empty — exploration finished!</span>}
          {(isBfs ? frontier : [...frontier].reverse()).map((id, i) => (
            <span key={id} className={`chip !bg-white ${i === 0 ? 'ring-[3px] ring-sun' : ''}`}>
              {label(graph, id)}
            </span>
          ))}
        </div>
        <p className="mt-1 text-xs text-ink-soft">
          {isBfs ? 'The highlighted one is being explored: visit its new neighbours.' : 'The highlighted one is on top: go deeper from it, or backtrack when it has no new neighbours.'}
        </p>
      </div>
      <span className="chip">
        Visited {order.length} / {graph.nodes.length}
      </span>
      <div>
        <button className="btn btn-white" disabled={locked || order.length <= 1} onClick={() => { setOrder([step.start]); setTreeEdges([]); }}>
          <RotateCcw size={20} aria-hidden="true" /> Restart
        </button>
      </div>
    </div>
  );
  return <>{p.layout(canvas, controls)}</>;
}
