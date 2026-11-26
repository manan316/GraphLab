/** Spanning-tree mechanic: tap edges to keep them; build a (minimum) spanning tree. */
import { useMemo, useState } from 'react';
import { Check, RotateCcw } from 'lucide-react';
import type { SpanningStep } from '../../../types/puzzle';
import { connectedComponents, findCycle, kruskal } from '../../../engine/graph';
import { DEFAULT_NOUNS } from '../../../engine/validators/puzzleValidator';
import { GraphCanvas, type EdgeVisual } from '../../graph/GraphCanvas';
import { label, type StepViewProps } from '../types';

export function SpanningStepView(p: StepViewProps<SpanningStep>) {
  const { step, graph, puzzle, theme, submit, say, feedback, hintLevel, locked, play, reduced } = p;
  const nouns = puzzle.nouns ?? DEFAULT_NOUNS;
  const [chosen, setChosen] = useState<string[]>([]);
  const sub = useMemo(() => ({ ...graph, directed: false, edges: graph.edges.filter((e) => chosen.includes(e.id)) }), [graph, chosen]);
  const cycle = useMemo(() => findCycle(sub), [sub]);
  const groups = connectedComponents(sub).length;
  const cost = sub.edges.reduce((s, e) => s + (e.weight ?? 1), 0);
  const needed = graph.nodes.length - 1;

  const toggle = (id: string) => {
    if (locked) return;
    if (chosen.includes(id)) {
      setChosen((c) => c.filter((x) => x !== id));
      play('remove');
    } else {
      setChosen((c) => [...c, id]);
      play('connect');
    }
  };

  // Hint level 3: point at the next edge Kruskal's algorithm would take.
  const hintEdge = useMemo(() => {
    if (hintLevel < 3) return null;
    const k = kruskal(graph).edges;
    return k.find((id) => !chosen.includes(id)) ?? null;
  }, [hintLevel, graph, chosen]);

  const edgeVisuals: Record<string, EdgeVisual> = {};
  for (const e of graph.edges) edgeVisuals[e.id] = { tone: chosen.includes(e.id) ? 'chosen' : 'muted' };
  cycle?.edges.forEach((id) => (edgeVisuals[id] = { tone: 'cycle' }));
  if (hintEdge) edgeVisuals[hintEdge] = { tone: 'hint' };
  feedback?.highlightEdges?.forEach((id) => {
    if (!cycle) edgeVisuals[id] = { tone: 'bad' };
  });

  const canvas = (
    <GraphCanvas
      nodes={graph.nodes}
      edges={graph.edges}
      showWeights={graph.weighted}
      theme={theme}
      edgeVisuals={edgeVisuals}
      onEdgeTap={toggle}
      onNodeTap={() => say(`Tap the ${nouns.edges} (the lines), not the ${nouns.nodes}.`, 'info')}
      edgesInteractive
      reduced={reduced}
      ariaLabel={`${puzzle.title}: tap ${nouns.edges} to keep or remove them`}
      edgeAria={(e) => `${nouns.edge} ${label(graph, e.from)} to ${label(graph, e.to)}${e.weight !== undefined ? `, costs ${e.weight}` : ''}${chosen.includes(e.id) ? ', kept' : ''}`}
    />
  );

  const controls = (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2 text-sm">
        <span className="chip">
          {nouns.edges[0].toUpperCase() + nouns.edges.slice(1)}: {chosen.length} / {needed}
        </span>
        {graph.weighted && (
          <span className="chip">
            Cost: {cost} {puzzle.weightUnit ?? ''}
          </span>
        )}
        <span className="chip">{groups === 1 ? 'Everyone connected' : `${groups} separate groups`}</span>
        {cycle && <span className="chip !bg-[#FFE9D6]">⟳ Loop found!</span>}
      </div>
      <p className="text-sm text-ink-soft">Tap a {nouns.edge} to keep it (blue). Tap again to drop it. Orange means you've made a loop.</p>
      <div className="flex flex-wrap gap-2">
        <button className="btn btn-leaf" disabled={locked || chosen.length === 0} onClick={() => submit({ mechanic: 'spanning', edges: chosen })}>
          <Check size={20} aria-hidden="true" /> Check
        </button>
        <button className="btn btn-white" disabled={locked || chosen.length === 0} onClick={() => setChosen([])}>
          <RotateCcw size={20} aria-hidden="true" /> Clear
        </button>
      </div>
      {step.goal === 'minimum' && <p className="text-sm text-ink-soft">Goal: the lowest total cost.</p>}
    </div>
  );
  return <>{p.layout(canvas, controls)}</>;
}
