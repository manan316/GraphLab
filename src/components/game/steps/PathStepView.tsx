/** Path mechanic: build a walk by tapping vertices one after another. */
import { useEffect, useState } from 'react';
import { Check, RotateCcw, Undo2 } from 'lucide-react';
import type { PathStep } from '../../../types/puzzle';
import { checkWalk, edgesBetween } from '../../../engine/graph';
import { DEFAULT_NOUNS } from '../../../engine/validators/puzzleValidator';
import { GraphCanvas, type EdgeVisual, type NodeVisual } from '../../graph/GraphCanvas';
import { label, type StepViewProps } from '../types';

export function PathStepView(p: StepViewProps<PathStep>) {
  const { step, graph, puzzle, theme, submit, say, feedback, hintLevel, solution, locked, play, reduced } = p;
  const nouns = puzzle.nouns ?? DEFAULT_NOUNS;
  const initial = step.start ? [step.start] : [];
  const [walk, setWalk] = useState<string[]>(initial);
  const n = graph.nodes.length;
  const isHam = step.goal === 'hamiltonianPath' || step.goal === 'hamiltonianCycle';
  const closes = step.goal === 'cycle' || step.goal === 'hamiltonianCycle';

  // Auto-check when the walk is obviously finished.
  const [pendingCheck, setPendingCheck] = useState<string[] | null>(null);
  useEffect(() => {
    if (pendingCheck) {
      submit({ mechanic: 'path', walk: pendingCheck });
      setPendingCheck(null);
    }
  }, [pendingCheck, submit]);

  const extend = (id: string) => {
    if (locked) return;
    if (walk.length === 0) {
      setWalk([id]);
      play('step');
      return;
    }
    const last = walk[walk.length - 1];
    if (id === last) {
      if (walk.length > initial.length) {
        setWalk((w) => w.slice(0, -1));
        play('remove');
      }
      return;
    }
    if (edgesBetween(graph, last, id).length === 0) {
      const reverse = graph.directed && edgesBetween(graph, id, last).length > 0;
      say(reverse ? `That ${nouns.edge} is one-way — it points from ${label(graph, id)} to ${label(graph, last)}.` : `No ${nouns.edge} goes straight from ${label(graph, last)} to ${label(graph, id)}.`, 'oops');
      return;
    }
    const closing = closes && id === walk[0] && walk.length >= (step.goal === 'hamiltonianCycle' ? n : graph.directed ? 2 : 3);
    if (walk.includes(id) && !closing) {
      say(`You've already been to ${label(graph, id)}. ${closes ? `To close the loop, come back to ${label(graph, walk[0])}.` : `A good route doesn't need to visit a ${nouns.node} twice.`}`, 'info');
      return;
    }
    const next = [...walk, id];
    setWalk(next);
    play('step');
    const done =
      closing ||
      ((step.goal === 'any' || step.goal === 'shortest') && id === step.end) ||
      (step.goal === 'hamiltonianPath' && next.length === n);
    if (done) setPendingCheck(next);
  };

  const onEdgeTap = (edgeId: string) => {
    const e = graph.edges.find((x) => x.id === edgeId);
    const last = walk[walk.length - 1];
    if (!e || !last) return;
    if (e.from === last) extend(e.to);
    else if (!graph.directed && e.to === last) extend(e.from);
    else say(`That ${nouns.edge} doesn't start where you are standing (${label(graph, last)}).`, 'info');
  };

  const route = checkWalk(graph, walk);
  const edgeVisuals: Record<string, EdgeVisual> = {};
  route.edges.forEach((id) => (edgeVisuals[id] = { tone: 'active' }));
  feedback?.highlightEdges?.forEach((id) => {
    if (!edgeVisuals[id]) edgeVisuals[id] = { tone: 'bad' };
  });

  const nodeVisuals: Record<string, NodeVisual> = {};
  if (step.start) nodeVisuals[step.start] = { tone: 'start' };
  if (step.end) nodeVisuals[step.end] = { tone: 'end' };
  walk.forEach((id, i) => (nodeVisuals[id] = { tone: 'visited', badge: i === 0 && closes && walk.length > 1 && walk[walk.length - 1] === id ? '↺' : i + 1 }));
  const last = walk[walk.length - 1];
  if (last) nodeVisuals[last] = { ...nodeVisuals[last], tone: 'current' };
  feedback?.highlightNodes?.forEach((id) => {
    if (!walk.includes(id)) nodeVisuals[id] = { tone: 'bad' };
  });
  if (hintLevel >= 3 && solution?.mechanic === 'path' && !locked) {
    const sol = solution.walk;
    const onTrack = walk.every((id, i) => sol[i] === id);
    const target = onTrack ? sol[walk.length] : sol[0];
    if (target) nodeVisuals[target] = { ...nodeVisuals[target], tone: 'hint' };
  }

  const unit = graph.weighted ? puzzle.weightUnit ?? 'points' : nouns.edges;
  const total = graph.weighted ? route.weight : Math.max(0, walk.length - 1);

  const canvas = (
    <GraphCanvas
      nodes={graph.nodes}
      edges={graph.edges}
      directed={graph.directed}
      showWeights={graph.weighted}
      theme={theme}
      nodeVisuals={nodeVisuals}
      edgeVisuals={edgeVisuals}
      onNodeTap={extend}
      onEdgeTap={onEdgeTap}
      token={last ?? null}
      reduced={reduced}
      ariaLabel={`${puzzle.title}: tap ${nouns.nodes} to walk`}
      nodeAria={(x) => `${x.label}${walk.includes(x.id) ? `, step ${walk.indexOf(x.id) + 1}` : ''}${x.id === step.end ? ', the goal' : ''}`}
    />
  );

  const controls = (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        <span className="chip">
          Your route: {total} {unit}
        </span>
        {isHam && (
          <span className="chip">
            Visited {new Set(walk).size} / {n}
          </span>
        )}
      </div>
      {walk.length === 0 && <p className="text-sm text-ink-soft">Tap any {nouns.node} to start.</p>}
      <div className="flex flex-wrap gap-2">
        <button className="btn btn-leaf" disabled={locked || walk.length < 2} onClick={() => submit({ mechanic: 'path', walk })}>
          <Check size={20} aria-hidden="true" /> Check
        </button>
        <button className="btn btn-white" disabled={locked || walk.length <= initial.length} onClick={() => { setWalk((w) => w.slice(0, -1)); play('remove'); }}>
          <Undo2 size={20} aria-hidden="true" /> Undo
        </button>
        <button className="btn btn-white" disabled={locked || walk.length <= initial.length} onClick={() => setWalk(initial)}>
          <RotateCcw size={20} aria-hidden="true" /> Restart
        </button>
      </div>
    </div>
  );
  return <>{p.layout(canvas, controls)}</>;
}
