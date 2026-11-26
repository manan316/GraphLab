/** Connect mechanic: draw edges by dragging node → node (or tap one, then another). */
import { useMemo, useState } from 'react';
import { Check, Undo2 } from 'lucide-react';
import type { ConnectStep } from '../../../types/puzzle';
import { canAddEdge, connectedComponents, degreeMap, analyzeEuler } from '../../../engine/graph';
import { isAllowedPair, withAddedEdges, DEFAULT_NOUNS } from '../../../engine/validators/puzzleValidator';
import { GraphCanvas, type EdgeVisual, type NodeVisual } from '../../graph/GraphCanvas';
import { label, type StepViewProps } from '../types';

export function ConnectStepView(p: StepViewProps<ConnectStep>) {
  const { step, graph, puzzle, theme, submit, say, feedback, hintLevel, solution, locked, play, onEdgeDrawn, reduced } = p;
  const nouns = puzzle.nouns ?? DEFAULT_NOUNS;
  const [added, setAdded] = useState<[string, string][]>([]);
  const [pending, setPending] = useState<string | null>(null);
  const combined = useMemo(() => withAddedEdges(graph, added), [graph, added]);
  const newEdges = combined.edges.slice(graph.edges.length);

  const tryAdd = (a: string, b: string) => {
    if (locked) return;
    setPending(null);
    if (a === b) return;
    if (!isAllowedPair(graph, step, [a, b])) {
      say(`A ${nouns.edge} can't go from ${label(graph, a)} to ${label(graph, b)} here. Follow the dotted guides.`, 'oops');
      return;
    }
    const check = canAddEdge(combined, a, b, { allowParallel: step.allowParallel });
    if (!check.ok) {
      say(`${label(graph, a)} and ${label(graph, b)} are already joined. Tap a ${nouns.edge} to remove it.`, 'info');
      return;
    }
    if (step.maxNewEdges !== undefined && added.length >= step.maxNewEdges) {
      say(`You've used your whole budget of ${step.maxNewEdges} new ${nouns.edges}. Tap one to remove it first.`, 'oops');
      return;
    }
    setAdded((x) => [...x, [a, b]]);
    play('connect');
    onEdgeDrawn();
  };

  const onNodeTap = (id: string) => {
    if (locked) return;
    if (!pending) {
      setPending(id);
      play('tap');
    } else if (pending === id) setPending(null);
    else tryAdd(pending, id);
  };

  const onEdgeTap = (id: string) => {
    if (locked) return;
    if (id.startsWith('ghost-') || id.startsWith('hint-')) {
      const [, a, b] = id.split('|');
      tryAdd(a, b);
      return;
    }
    const idx = newEdges.findIndex((e) => e.id === id);
    if (idx >= 0) {
      setAdded((x) => x.filter((_, i) => i !== idx));
      play('remove');
    } else {
      say(`That ${nouns.edge} was already here, so it stays.`, 'info');
    }
  };

  // Dotted guides for allowed pairs that are not drawn yet.
  const ghosts = (step.candidates ?? [])
    .filter(([a, b]) => !combined.edges.some((e) => (e.from === a && e.to === b) || (e.from === b && e.to === a)))
    .map(([a, b]) => ({ id: `ghost-|${a}|${b}`, from: a, to: b }));

  const hintPair =
    hintLevel >= 3 && solution?.mechanic === 'connect'
      ? solution.edges.find(([a, b]) => !added.some(([x, y]) => (x === a && y === b) || (x === b && y === a)))
      : undefined;

  const edgeVisuals: Record<string, EdgeVisual> = {};
  newEdges.forEach((e) => (edgeVisuals[e.id] = { tone: 'new' }));
  ghosts.forEach((g) => (edgeVisuals[g.id] = { tone: 'ghost' }));
  feedback?.highlightEdges?.forEach((id) => (edgeVisuals[id] = { tone: 'bad' }));
  const hintGhost = hintPair ? ghosts.find((g) => (g.from === hintPair[0] && g.to === hintPair[1]) || (g.from === hintPair[1] && g.to === hintPair[0])) : undefined;
  const hintEdge = hintPair && !hintGhost ? { id: `hint-|${hintPair[0]}|${hintPair[1]}`, from: hintPair[0], to: hintPair[1] } : null;
  if (hintEdge) edgeVisuals[hintEdge.id] = { tone: 'hint' };
  if (hintGhost) edgeVisuals[hintGhost.id] = { tone: 'hint' };

  // Live helpers: degrees for degree goals, odd/even for Euler goals.
  const deg = degreeMap(combined);
  const showDegrees = step.goal.type === 'degrees' || step.goal.type === 'eulerCircuit' || step.goal.type === 'eulerPath';
  const nodeVisuals: Record<string, NodeVisual> = {};
  for (const n of graph.nodes) {
    const v: NodeVisual = {};
    if (showDegrees) {
      v.badge = step.goal.type === 'degrees' ? `${deg[n.id]}/${step.goal.degrees[n.id]}` : deg[n.id];
      if (step.goal.type === 'degrees' && deg[n.id] === step.goal.degrees[n.id]) v.tone = 'good';
      if (step.goal.type !== 'degrees') v.tone = deg[n.id] % 2 === 1 ? 'bad' : 'good';
    }
    nodeVisuals[n.id] = v;
  }
  if (pending) nodeVisuals[pending] = { ...nodeVisuals[pending], tone: 'selected' };
  feedback?.highlightNodes?.forEach((id) => (nodeVisuals[id] = { ...nodeVisuals[id], tone: 'bad' }));

  const groups = connectedComponents(combined).length;
  const euler = step.goal.type === 'eulerCircuit' || step.goal.type === 'eulerPath' ? analyzeEuler(combined) : null;

  const canvas = (
    <GraphCanvas
      nodes={graph.nodes}
      edges={[...combined.edges, ...ghosts, ...(hintEdge ? [hintEdge] : [])]}
      directed={graph.directed}
      showWeights={graph.weighted}
      theme={theme}
      nodeVisuals={nodeVisuals}
      edgeVisuals={edgeVisuals}
      onNodeTap={onNodeTap}
      onEdgeTap={onEdgeTap}
      onConnect={tryAdd}
      pendingFrom={pending}
      reduced={reduced}
      edgesInteractive
      ariaLabel={`${puzzle.title}: drag between ${nouns.nodes} to build ${nouns.edges}`}
      nodeAria={(n) => `${n.label}, ${deg[n.id]} ${nouns.edges}${pending === n.id ? ', selected — choose another to connect' : ''}`}
      edgeAria={(e) => (e.id.startsWith('ghost-') ? `Build ${nouns.edge} ${label(graph, e.from)} to ${label(graph, e.to)}` : `${nouns.edge} ${label(graph, e.from)} to ${label(graph, e.to)}${e.id.startsWith('new-') ? ', tap to remove' : ''}`)}
    />
  );

  const controls = (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2 text-sm">
        <span className="chip">
          New {nouns.edges}: {added.length}
          {step.maxNewEdges !== undefined ? ` / ${step.maxNewEdges}` : ''}
        </span>
        {(step.goal.type === 'connected' || step.goal.type === 'tree' || step.goal.type === 'components') && (
          <span className="chip">{groups === 1 ? 'All connected' : `${groups} separate groups`}</span>
        )}
        {euler && <span className="chip">Odd {nouns.nodes}: {euler.oddVertices.length}</span>}
      </div>
      <p className="text-sm text-ink-soft">Tip: drag from one {nouns.node} to another, or tap them one after the other. Tap a {nouns.edge} you built to remove it.</p>
      <div className="flex flex-wrap gap-2">
        <button className="btn btn-leaf" disabled={locked} onClick={() => submit({ mechanic: 'connect', edges: added })}>
          <Check size={20} aria-hidden="true" /> Check
        </button>
        <button className="btn btn-white" disabled={locked || added.length === 0} onClick={() => { setAdded((x) => x.slice(0, -1)); play('remove'); }}>
          <Undo2 size={20} aria-hidden="true" /> Undo
        </button>
      </div>
    </div>
  );

  return <>{p.layout(canvas, controls)}</>;
}
