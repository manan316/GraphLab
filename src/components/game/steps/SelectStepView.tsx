/** Select mechanic: tap the vertex (or all vertices) that match a rule. */
import { useState } from 'react';
import { Check, RotateCcw } from 'lucide-react';
import type { SelectStep } from '../../../types/puzzle';
import { DEFAULT_NOUNS } from '../../../engine/validators/puzzleValidator';
import { GraphCanvas, type NodeVisual } from '../../graph/GraphCanvas';
import type { StepViewProps } from '../types';

export function SelectStepView(p: StepViewProps<SelectStep>) {
  const { step, graph, puzzle, theme, submit, feedback, hintLevel, solution, locked, play, reduced } = p;
  const nouns = puzzle.nouns ?? DEFAULT_NOUNS;
  const [selected, setSelected] = useState<string[]>([]);

  const toggle = (id: string) => {
    if (locked) return;
    play('tap');
    if (step.multi) setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));
    else setSelected((s) => (s[0] === id ? [] : [id]));
  };

  const nodeVisuals: Record<string, NodeVisual> = {};
  if (hintLevel >= 3 && solution?.mechanic === 'select') {
    const next = solution.nodes.find((id) => !selected.includes(id));
    if (next) nodeVisuals[next] = { tone: 'hint' };
  }
  feedback?.highlightNodes?.forEach((id) => (nodeVisuals[id] = { tone: locked ? 'good' : 'bad' }));
  selected.forEach((id) => (nodeVisuals[id] = { tone: locked ? 'good' : 'selected', badge: step.multi ? '✓' : undefined }));

  const canvas = (
    <GraphCanvas
      nodes={graph.nodes}
      edges={graph.edges}
      directed={graph.directed}
      showWeights={graph.weighted}
      theme={theme}
      nodeVisuals={nodeVisuals}
      onNodeTap={toggle}
      reduced={reduced}
      ariaLabel={`${puzzle.title}: tap ${step.multi ? `every matching ${nouns.node}` : `a ${nouns.node}`}`}
      nodeAria={(n) => `${n.label}${selected.includes(n.id) ? ', selected' : ''}`}
    />
  );

  const controls = (
    <div className="space-y-3">
      <span className="chip">
        {step.multi ? `Selected: ${selected.length}` : selected[0] ? `Selected: ${graph.nodes.find((n) => n.id === selected[0])?.label}` : `Tap a ${nouns.node}`}
      </span>
      <div className="flex flex-wrap gap-2">
        <button className="btn btn-leaf" disabled={locked || selected.length === 0} onClick={() => submit({ mechanic: 'select', nodes: selected })}>
          <Check size={20} aria-hidden="true" /> Check
        </button>
        {step.multi && (
          <button className="btn btn-white" disabled={locked || selected.length === 0} onClick={() => setSelected([])}>
            <RotateCcw size={20} aria-hidden="true" /> Clear
          </button>
        )}
      </div>
    </div>
  );
  return <>{p.layout(canvas, controls)}</>;
}
