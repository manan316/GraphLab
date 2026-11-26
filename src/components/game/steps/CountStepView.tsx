/** Count mechanic: answer a number question. Tapping the graph marks things you've counted. */
import { useState } from 'react';
import { Check, Minus, Plus } from 'lucide-react';
import type { CountStep } from '../../../types/puzzle';
import { GraphCanvas, type EdgeVisual, type NodeVisual } from '../../graph/GraphCanvas';
import { MapCanvas } from '../../graph/MapCanvas';
import type { StepViewProps } from '../types';

export function CountStepView(p: StepViewProps<CountStep>) {
  const { step, graph, puzzle, theme, submit, locked, play, reduced, symbols } = p;
  const [value, setValue] = useState(0);
  const [marked, setMarked] = useState<string[]>([]);
  const max = step.max ?? 20;

  const toggleMark = (id: string) => {
    if (locked) return;
    play('tap');
    setMarked((m) => (m.includes(id) ? m.filter((x) => x !== id) : [...m, id]));
  };
  const change = (d: number) => {
    if (locked) return;
    play('tap');
    setValue((v) => Math.max(0, Math.min(max, v + d)));
  };

  const nodeVisuals: Record<string, NodeVisual> = {};
  const edgeVisuals: Record<string, EdgeVisual> = {};
  marked.forEach((id) => {
    if (graph.nodes.some((n) => n.id === id)) nodeVisuals[id] = { tone: 'selected', badge: '✓' };
    else edgeVisuals[id] = { tone: 'chosen' };
  });

  const canvas = puzzle.map && step.quantity.type !== 'chromatic' ? (
    <MapCanvas grid={puzzle.map.grid} graph={graph} theme={theme} colors={{}} symbols={symbols} ariaLabel={puzzle.title} onRegionTap={toggleMark} />
  ) : (
    <GraphCanvas
      nodes={graph.nodes}
      edges={graph.edges}
      directed={graph.directed}
      showWeights={graph.weighted}
      theme={theme}
      nodeVisuals={nodeVisuals}
      edgeVisuals={edgeVisuals}
      onNodeTap={toggleMark}
      onEdgeTap={toggleMark}
      reduced={reduced}
      ariaLabel={`${puzzle.title}. Tap things to mark them while you count.`}
    />
  );

  const controls = (
    <div className="space-y-3">
      <p className="text-sm text-ink-soft">Tap vertices or edges to mark them while you count. Marks don't change your answer.</p>
      <div className="flex items-center gap-3" role="group" aria-label="Your answer">
        <button className="btn btn-white btn-icon" disabled={locked || value === 0} onClick={() => change(-1)} aria-label="One less">
          <Minus size={22} aria-hidden="true" />
        </button>
        <output className="font-display grid h-16 min-w-20 place-items-center rounded-2xl border-[3px] border-sky-deep bg-white px-4 text-4xl font-semibold" aria-live="polite">
          {value}
        </output>
        <button className="btn btn-white btn-icon" disabled={locked || value >= max} onClick={() => change(1)} aria-label="One more">
          <Plus size={22} aria-hidden="true" />
        </button>
        {step.unit && <span className="font-bold text-ink-soft">{step.unit}</span>}
      </div>
      <button className="btn btn-leaf" disabled={locked} onClick={() => submit({ mechanic: 'count', value })}>
        <Check size={20} aria-hidden="true" /> Check answer
      </button>
    </div>
  );
  return <>{p.layout(canvas, controls)}</>;
}
