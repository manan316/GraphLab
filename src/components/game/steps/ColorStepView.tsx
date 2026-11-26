/** Colour mechanic: paint regions / vertices so neighbours never match. */
import { useEffect, useMemo, useState } from 'react';
import { Check, Eraser, Network } from 'lucide-react';
import type { ColorStep } from '../../../types/puzzle';
import { chromaticNumber, validateColoring } from '../../../engine/graph';
import { DEFAULT_NOUNS } from '../../../engine/validators/puzzleValidator';
import { PALETTE } from '../../../data/palette';
import { GraphCanvas, type EdgeVisual, type NodeVisual } from '../../graph/GraphCanvas';
import { MapCanvas } from '../../graph/MapCanvas';
import { ShapeMark } from '../../graph/icons';
import { label, type StepViewProps } from '../types';

export function ColorStepView(p: StepViewProps<ColorStep>) {
  const { step, graph, puzzle, theme, submit, say, hintLevel, solution, locked, play, reduced, symbols } = p;
  const nouns = puzzle.nouns ?? DEFAULT_NOUNS;
  const [colors, setColors] = useState<Record<string, number>>({});
  const [brush, setBrush] = useState<number | 'erase'>(0);
  const [graphView, setGraphView] = useState(false);
  const check = useMemo(() => validateColoring(graph, colors), [graph, colors]);

  const minimum = useMemo(() => chromaticNumber(graph), [graph]);

  // Auto-check once everything is coloured with no clashes. When the goal is
  // "fewest colours" and too many are used, just nudge — it is not a mistake.
  const [autoKey, setAutoKey] = useState<string | null>(null);
  useEffect(() => {
    const key = JSON.stringify(colors);
    if (locked || !check.valid || autoKey === key) return;
    setAutoKey(key);
    if (step.requireMinimum && check.colorsUsed > minimum) {
      say(`No clashes — great! But you used ${check.colorsUsed} colours. Can you repaint it with fewer?`, 'info');
    } else if (check.colorsUsed <= step.maxColors) {
      submit({ mechanic: 'color', colors });
    }
  }, [check.valid, check.colorsUsed, colors, locked, autoKey, submit, say, minimum, step.requireMinimum, step.maxColors]);

  const paint = (id: string) => {
    if (locked) return;
    play('tap');
    setColors((c) => {
      const next = { ...c };
      if (brush === 'erase' || next[id] === brush) delete next[id];
      else next[id] = brush;
      return next;
    });
  };

  const hintTarget = useMemo(() => {
    if (hintLevel < 3 || solution?.mechanic !== 'color') return null;
    const id = graph.nodes.map((n) => n.id).find((x) => colors[x] !== solution.colors[x]);
    return id ? { id, color: solution.colors[id] } : null;
  }, [hintLevel, solution, colors, graph.nodes]);

  useEffect(() => {
    if (hintTarget) say(`Step-by-step: paint ${label(graph, hintTarget.id)} ${PALETTE[hintTarget.color].name}.`, 'hint');
    // only when the suggestion changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hintTarget?.id, hintTarget?.color]);

  const nodeVisuals: Record<string, NodeVisual> = {};
  for (const n of graph.nodes) {
    const c = colors[n.id];
    nodeVisuals[n.id] = c !== undefined ? { fill: PALETTE[c].hex, symbol: symbols ? c : undefined } : { fill: '#B9C7DF' };
  }
  const conflictNodes = new Set(check.conflicts.flatMap((id) => {
    const e = graph.edges.find((x) => x.id === id)!;
    return [e.from, e.to];
  }));
  conflictNodes.forEach((id) => (nodeVisuals[id] = { ...nodeVisuals[id], tone: 'bad' }));
  if (hintTarget) nodeVisuals[hintTarget.id] = { ...nodeVisuals[hintTarget.id], tone: 'hint' };
  const edgeVisuals: Record<string, EdgeVisual> = {};
  check.conflicts.forEach((id) => (edgeVisuals[id] = { tone: 'bad' }));

  const canvas = puzzle.map ? (
    <MapCanvas
      grid={puzzle.map.grid}
      graph={graph}
      theme={theme}
      colors={colors}
      conflicts={check.conflicts}
      highlight={[...conflictNodes, ...(hintTarget ? [hintTarget.id] : [])]}
      showGraph={graphView}
      symbols={symbols}
      onRegionTap={paint}
      ariaLabel={`${puzzle.title}: tap regions to paint them`}
    />
  ) : (
    <GraphCanvas
      nodes={graph.nodes.map((n) => ({ ...n, icon: colors[n.id] !== undefined ? undefined : n.icon }))}
      edges={graph.edges}
      theme={theme}
      nodeVisuals={nodeVisuals}
      edgeVisuals={edgeVisuals}
      onNodeTap={paint}
      reduced={reduced}
      ariaLabel={`${puzzle.title}: tap vertices to paint them`}
      nodeAria={(n) => `${n.label}${colors[n.id] !== undefined ? `, ${PALETTE[colors[n.id]].name}` : ', not coloured'}`}
    />
  );

  const swatches = PALETTE.slice(0, step.maxColors);
  const controls = (
    <div className="space-y-3">
      <div role="radiogroup" aria-label="Paint colour" className="flex flex-wrap gap-2">
        {swatches.map((c, i) => (
          <button
            key={c.name}
            role="radio"
            aria-checked={brush === i}
            aria-label={c.name}
            onClick={() => setBrush(i)}
            className={`grid h-14 w-14 place-items-center rounded-2xl border-[3px] border-ink transition-transform hover:-translate-y-0.5 ${brush === i ? '-translate-y-1 scale-110' : ''}`}
            style={{
              background: `linear-gradient(180deg, rgb(255 255 255 / 0.45) 0%, rgb(255 255 255 / 0.1) 45%, transparent 50%), ${c.hex}`,
              boxShadow: `0 4px 0 #1E2A4A${brush === i ? ', 0 0 0 4px #FFC83D, 0 4px 0 6px #1E2A4A' : ''}`,
            }}
          >
            <svg width="26" height="26" viewBox="-13 -13 26 26" aria-hidden="true">
              <ShapeMark shape={c.shape} size={11} />
            </svg>
          </button>
        ))}
        <button
          role="radio"
          aria-checked={brush === 'erase'}
          aria-label="Eraser"
          onClick={() => setBrush('erase')}
          className={`grid h-14 w-14 place-items-center rounded-2xl border-[3px] border-ink bg-white shadow-[0_4px_0_#1E2A4A] transition-transform hover:-translate-y-0.5 ${brush === 'erase' ? '-translate-y-1 scale-110 ring-4 ring-sun' : ''}`}
        >
          <Eraser size={22} aria-hidden="true" />
        </button>
      </div>
      <div className="flex flex-wrap gap-2 text-sm">
        <span className="chip">
          Colours used: {check.colorsUsed} / {step.maxColors}
        </span>
        <span className="chip">{check.uncolored.length === 0 ? `All ${nouns.nodes} painted` : `${check.uncolored.length} left to paint`}</span>
        {check.conflicts.length > 0 && <span className="chip !bg-[#FFE4E4]">⚠ {check.conflicts.length} clash{check.conflicts.length > 1 ? 'es' : ''}</span>}
      </div>
      <div className="flex flex-wrap gap-2">
        <button className="btn btn-leaf" disabled={locked} onClick={() => submit({ mechanic: 'color', colors })}>
          <Check size={20} aria-hidden="true" /> Check
        </button>
        {puzzle.map && (
          <button className="btn btn-white" aria-pressed={graphView} onClick={() => setGraphView((v) => !v)}>
            <Network size={20} aria-hidden="true" /> {graphView ? 'Hide graph' : 'Show as graph'}
          </button>
        )}
      </div>
    </div>
  );
  return <>{p.layout(canvas, controls)}</>;
}
