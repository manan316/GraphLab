/** Euler mechanic: walk over edges, using each edge exactly once. */
import { useEffect, useState } from 'react';
import { RotateCcw, Undo2 } from 'lucide-react';
import type { EulerStep } from '../../../types/puzzle';
import { availableTrailEdges, checkEulerTrail, degreeMap } from '../../../engine/graph';
import { DEFAULT_NOUNS } from '../../../engine/validators/puzzleValidator';
import { GraphCanvas, type EdgeVisual, type NodeVisual } from '../../graph/GraphCanvas';
import { label, type StepViewProps } from '../types';

export function EulerStepView(p: StepViewProps<EulerStep>) {
  const { step, graph, puzzle, theme, submit, say, feedback, hintLevel, solution, locked, play, reduced } = p;
  const nouns = puzzle.nouns ?? DEFAULT_NOUNS;
  const [start, setStart] = useState<string | null>(step.start ?? null);
  const [trail, setTrail] = useState<string[]>([]);
  const [showDegrees, setShowDegrees] = useState(false);
  const walk = start ? checkEulerTrail(graph, start, trail) : null;
  const here = walk?.end ?? null;
  const left = graph.edges.length - trail.length;

  const [pendingCheck, setPendingCheck] = useState(false);
  useEffect(() => {
    if (pendingCheck && start) {
      submit({ mechanic: 'euler', start, edges: trail });
      setPendingCheck(false);
    }
  }, [pendingCheck, start, trail, submit]);

  const cross = (edgeId: string) => {
    if (locked || !here) return;
    if (trail.includes(edgeId)) {
      say(`You already crossed that ${nouns.edge}. Each ${nouns.edge} only once!`, 'oops');
      return;
    }
    const options = availableTrailEdges(graph, here, trail);
    if (!options.includes(edgeId)) {
      const e = graph.edges.find((x) => x.id === edgeId)!;
      const wrongWay = graph.directed && e.to === here;
      say(wrongWay ? `That ${nouns.edge} is one-way towards ${label(graph, here)}.` : `That ${nouns.edge} doesn't touch ${label(graph, here)}, where you are standing.`, 'info');
      return;
    }
    const next = [...trail, edgeId];
    setTrail(next);
    play('step');
    if (next.length === graph.edges.length) {
      setPendingCheck(true);
      return;
    }
    const after = checkEulerTrail(graph, start!, next).end;
    if (availableTrailEdges(graph, after, next).length === 0) {
      say(`Oh no — you're stuck on ${label(graph, after)} with ${graph.edges.length - next.length} ${nouns.edges} left. Undo a few steps, or restart from a different ${nouns.node}.`, 'oops');
    }
  };

  const onNodeTap = (id: string) => {
    if (locked) return;
    if (!start) {
      setStart(id);
      play('tap');
      say(`You're starting on ${label(graph, id)}. Now tap a ${nouns.edge} (or the ${nouns.node} across it) to cross.`, 'info');
      return;
    }
    if (id === here && trail.length === 0 && !step.start) {
      setStart(null);
      return;
    }
    // Tapping a neighbour crosses the first unused edge between them.
    const options = availableTrailEdges(graph, here!, trail);
    const e = options.map((x) => graph.edges.find((y) => y.id === x)!).find((x) => (x.from === here && x.to === id) || (!graph.directed && x.to === here && x.from === id));
    if (e) cross(e.id);
    else if (id !== here) say(`There's no uncrossed ${nouns.edge} from ${label(graph, here!)} to ${label(graph, id)}.`, 'info');
  };

  const edgeVisuals: Record<string, EdgeVisual> = {};
  trail.forEach((id, i) => (edgeVisuals[id] = { tone: 'active', badge: i + 1 }));
  if (hintLevel >= 3 && solution?.mechanic === 'euler' && !locked) {
    const onTrack = (!start || start === solution.start) && trail.every((id, i) => solution.edges[i] === id);
    if (onTrack && start) {
      const next = solution.edges[trail.length];
      if (next) edgeVisuals[next] = { tone: 'hint' };
    }
  }

  const deg = degreeMap(graph);
  const nodeVisuals: Record<string, NodeVisual> = {};
  for (const node of graph.nodes) {
    nodeVisuals[node.id] = showDegrees ? { badge: deg[node.id], tone: deg[node.id] % 2 ? 'bad' : 'default' } : {};
  }
  if (start) nodeVisuals[start] = { ...nodeVisuals[start], tone: 'start' };
  if (here) nodeVisuals[here] = { ...nodeVisuals[here], tone: 'current' };
  if (!start && hintLevel >= 3 && solution?.mechanic === 'euler') nodeVisuals[solution.start] = { ...nodeVisuals[solution.start], tone: 'hint' };
  feedback?.highlightNodes?.forEach((id) => (nodeVisuals[id] = { ...nodeVisuals[id], tone: 'bad' }));

  const canvas = (
    <GraphCanvas
      nodes={graph.nodes}
      edges={graph.edges}
      directed={graph.directed}
      theme={theme}
      nodeVisuals={nodeVisuals}
      edgeVisuals={edgeVisuals}
      onNodeTap={onNodeTap}
      onEdgeTap={cross}
      edgesInteractive
      token={here}
      reduced={reduced}
      ariaLabel={`${puzzle.title}: cross every ${nouns.edge} once`}
      nodeAria={(x) => `${x.label}, ${deg[x.id]} ${nouns.edges}${x.id === here ? ', you are here' : ''}`}
      edgeAria={(e) => `${nouns.edge} between ${label(graph, e.from)} and ${label(graph, e.to)}${trail.includes(e.id) ? ', already crossed' : ''}`}
    />
  );

  const controls = (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        <span className="chip">
          {nouns.edges[0].toUpperCase() + nouns.edges.slice(1)} left: {left}
        </span>
        {step.circuit && <span className="chip">Must end where you started</span>}
      </div>
      {!start && <p className="text-sm text-ink-soft">Tap the {nouns.node} where you want to start.</p>}
      <label className="flex cursor-pointer items-center gap-2 text-sm font-bold">
        <input type="checkbox" className="h-5 w-5 accent-blue" checked={showDegrees} onChange={(e) => setShowDegrees(e.target.checked)} />
        Show how many {nouns.edges} touch each {nouns.node}
      </label>
      <div className="flex flex-wrap gap-2">
        <button className="btn btn-white" disabled={locked || trail.length === 0} onClick={() => { setTrail((t) => t.slice(0, -1)); play('remove'); }}>
          <Undo2 size={20} aria-hidden="true" /> Undo
        </button>
        <button
          className="btn btn-white"
          disabled={locked || (trail.length === 0 && (!!step.start || !start))}
          onClick={() => {
            setTrail([]);
            if (!step.start) setStart(null);
          }}
        >
          <RotateCcw size={20} aria-hidden="true" /> Restart
        </button>
      </div>
    </div>
  );
  return <>{p.layout(canvas, controls)}</>;
}
