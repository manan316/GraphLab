/**
 * Graph Playground: build any graph and watch the engine analyse it live.
 * Tools: move, add, connect, erase, weight, paint. Algorithms: BFS, DFS,
 * shortest path, components, cycle, minimum spanning tree, Euler and colouring.
 */
import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { CirclePlus, Eraser, Hand, Paintbrush, Scale, Spline, Trash2, Square, Waypoints } from 'lucide-react';
import { PageHeader } from '../../components/common/PageHeader';
import { MascotSays } from '../../components/common/Mascot';
import { Modal } from '../../components/common/Modal';
import { GraphCanvas, type CanvasEdge, type CanvasNode, type EdgeVisual, type NodeVisual } from '../../components/graph/GraphCanvas';
import { WORLDS } from '../../data/worlds';
import { NODE_COLORS, PALETTE } from '../../data/palette';
import { useProgress } from '../../context/ProgressContext';
import { useSettings } from '../../context/SettingsContext';
import { loadPlayground, savePlayground } from '../../services/storage';
import {
  analyzeEuler, bfs, canAddEdge, checkEulerTrail, chromaticNumber, connectedComponents, degreeMap, dfs, findColoring,
  findCycle, findEulerTrail, greedyColoring, hasCycle, inDegree, isConnected, isTree, kruskal, outDegree, shortestPath,
  bfsShortestPath, isWeighted, type Graph,
} from '../../engine/graph';

interface PGraph {
  nodes: CanvasNode[];
  edges: CanvasEdge[];
  directed: boolean;
}
type Tool = 'move' | 'add' | 'connect' | 'erase' | 'weight' | 'paint';
interface Frame {
  nodes: Record<string, NodeVisual>;
  edges: Record<string, EdgeVisual>;
  caption: string;
  token?: string | null;
}

const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const MAX_NODES = 26;
const theme = { ...WORLDS[0].theme, primary: '#2F6BFF', deep: '#1D47C2', board: '#F4F8FF', edge: '#7D8CAB', glow: '#FFB020' };

const n = (id: string, x: number, y: number): CanvasNode => ({ id, x, y, label: id });
const e = (from: string, to: string, weight?: number, k = 0): CanvasEdge => ({ id: `${from}-${to}${k ? `#${k}` : ''}`, from, to, weight });

const EXAMPLES: { name: string; graph: PGraph; weights?: boolean; parallel?: boolean }[] = [
  {
    name: 'Seven Bridges of Königsberg',
    parallel: true,
    graph: { directed: false, nodes: [n('N', 400, 80), n('I', 290, 260), n('E', 620, 260), n('S', 400, 430)], edges: [e('N', 'I'), e('N', 'I', undefined, 2), e('S', 'I'), e('S', 'I', undefined, 2), e('N', 'E'), e('S', 'E'), e('I', 'E')] },
  },
  {
    name: 'Wheel (needs 4 colours)',
    graph: {
      directed: false,
      nodes: [n('H', 400, 255), n('A', 400, 70), n('B', 576, 198), n('C', 509, 405), n('D', 291, 405), n('E', 224, 198)],
      edges: [e('H', 'A'), e('H', 'B'), e('H', 'C'), e('H', 'D'), e('H', 'E'), e('A', 'B'), e('B', 'C'), e('C', 'D'), e('D', 'E'), e('E', 'A')],
    },
  },
  {
    name: 'A tree',
    graph: { directed: false, nodes: [n('A', 400, 70), n('B', 230, 200), n('C', 570, 200), n('D', 140, 360), n('E', 320, 360), n('F', 500, 360), n('G', 660, 360)], edges: [e('A', 'B'), e('A', 'C'), e('B', 'D'), e('B', 'E'), e('C', 'F'), e('C', 'G')] },
  },
  {
    name: 'Complete graph K5',
    graph: {
      directed: false,
      nodes: [n('A', 400, 70), n('B', 610, 220), n('C', 530, 430), n('D', 270, 430), n('E', 190, 220)],
      edges: [e('A', 'B'), e('A', 'C'), e('A', 'D'), e('A', 'E'), e('B', 'C'), e('B', 'D'), e('B', 'E'), e('C', 'D'), e('C', 'E'), e('D', 'E')],
    },
  },
  {
    name: 'Weighted city',
    weights: true,
    graph: {
      directed: false,
      nodes: [n('A', 120, 140), n('B', 380, 80), n('C', 640, 140), n('D', 200, 400), n('E', 450, 300), n('F', 680, 400)],
      edges: [e('A', 'B', 4), e('B', 'C', 3), e('A', 'D', 2), e('D', 'E', 5), e('B', 'E', 6), e('C', 'F', 7), e('E', 'F', 1), e('C', 'E', 2), e('A', 'E', 8)],
    },
  },
  {
    name: 'One-way streets',
    graph: { directed: true, nodes: [n('A', 140, 250), n('B', 380, 100), n('C', 380, 400), n('D', 640, 250)], edges: [e('A', 'B'), e('B', 'D'), e('D', 'C'), e('C', 'A'), e('B', 'C')] },
  },
];

const EMPTY: PGraph = { nodes: [], edges: [], directed: false };

export function PlaygroundPage() {
  const { reduced, play } = useSettings();
  const { progress, addEdges, recordPlayground } = useProgress();
  const saved = useMemo(() => loadPlayground<{ graph: PGraph; weights: boolean; parallel: boolean }>(), []);
  const [graph, setGraph] = useState<PGraph>(saved?.graph ?? EXAMPLES[1].graph);
  const [showWeights, setShowWeights] = useState(saved?.weights ?? false);
  const [allowParallel, setAllowParallel] = useState(saved?.parallel ?? false);
  const [tool, setTool] = useState<Tool>('connect');
  const [selected, setSelected] = useState<string | null>(null);
  const [pending, setPending] = useState<string | null>(null);
  const [paint, setPaint] = useState(0);
  const [weightEdge, setWeightEdge] = useState<string | null>(null);
  const [frames, setFrames] = useState<Frame[] | null>(null);
  const [frame, setFrame] = useState(0);
  const [pickTarget, setPickTarget] = useState<'path-start' | 'path-end' | null>(null);
  const [pathStart, setPathStart] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const maxRef = useRef(progress.playground.maxNodes);

  // Persist the graph (per-device convenience).
  useEffect(() => {
    savePlayground({ graph, weights: showWeights, parallel: allowParallel });
  }, [graph, showWeights, allowParallel]);
  useEffect(() => {
    if (graph.nodes.length > maxRef.current) {
      maxRef.current = graph.nodes.length;
      recordPlayground(graph.nodes.length);
    }
  }, [graph.nodes.length, recordPlayground]);

  // Algorithm animation clock.
  useEffect(() => {
    if (!frames) return;
    if (reduced) {
      setFrame(frames.length - 1);
      return;
    }
    if (frame >= frames.length - 1) return;
    const t = setTimeout(() => setFrame((f) => f + 1), 750);
    return () => clearTimeout(t);
  }, [frames, frame, reduced]);

  const logical: Graph = useMemo(() => ({ nodes: graph.nodes.map((x) => ({ id: x.id, label: x.label })), edges: graph.edges.map((x) => ({ ...x, weight: showWeights ? x.weight ?? 1 : undefined })), directed: graph.directed }), [graph, showWeights]);
  const labelOf = (id: string) => id;

  const edit = (f: (g: PGraph) => PGraph) => {
    setGraph(f);
    setFrames(null);
  };

  const nextLabel = () => [...LETTERS].find((l) => !graph.nodes.some((x) => x.id === l)) ?? null;

  const addNodeAt = (x: number, y: number) => {
    if (graph.nodes.length >= MAX_NODES) {
      setNotice(`The board holds up to ${MAX_NODES} vertices.`);
      return;
    }
    const id = nextLabel();
    if (!id) return;
    if (graph.nodes.some((v) => Math.hypot(v.x - x, v.y - y) < 60)) {
      setNotice('Too close to another vertex — try a bit further away.');
      return;
    }
    edit((g) => ({ ...g, nodes: [...g.nodes, { id, x: Math.max(40, Math.min(760, x)), y: Math.max(40, Math.min(450, y)), label: id }] }));
    play('tap');
    setNotice(null);
  };

  const connect = (a: string, b: string) => {
    setPending(null);
    if (a === b) {
      setNotice('An edge needs two different vertices.');
      return;
    }
    const check = canAddEdge(logical, a, b, { allowParallel });
    if (!check.ok) {
      setNotice(allowParallel ? 'Those are already joined.' : `${a} and ${b} are already joined. Switch on "multiple edges" for double bridges.`);
      return;
    }
    let k = 0;
    while (graph.edges.some((x) => x.id === `${a}-${b}${k ? `#${k}` : ''}`)) k++;
    edit((g) => ({ ...g, edges: [...g.edges, e(a, b, showWeights ? 1 : undefined, k)] }));
    addEdges(1);
    play('connect');
    setNotice(null);
  };

  const onNodeTap = (id: string) => {
    if (pickTarget === 'path-start') {
      setPathStart(id);
      setPickTarget('path-end');
      setNotice(`Start: ${id}. Now tap the vertex to finish at.`);
      return;
    }
    if (pickTarget === 'path-end' && pathStart) {
      setPickTarget(null);
      runShortest(pathStart, id);
      return;
    }
    switch (tool) {
      case 'connect':
        if (!pending) setPending(id);
        else if (pending === id) setPending(null);
        else connect(pending, id);
        break;
      case 'erase':
        edit((g) => ({ ...g, nodes: g.nodes.filter((x) => x.id !== id), edges: g.edges.filter((x) => x.from !== id && x.to !== id) }));
        if (selected === id) setSelected(null);
        play('remove');
        break;
      case 'paint':
        edit((g) => ({ ...g, nodes: g.nodes.map((x) => (x.id === id ? { ...x, color: NODE_COLORS[paint] } : x)) }));
        play('tap');
        break;
      default:
        setSelected((s) => (s === id ? null : id));
        play('tap');
    }
  };

  const onEdgeTap = (id: string) => {
    if (tool === 'erase') {
      edit((g) => ({ ...g, edges: g.edges.filter((x) => x.id !== id) }));
      play('remove');
    } else if (tool === 'weight') {
      setWeightEdge(id);
    }
  };

  const onNodeKey = (id: string, ev: KeyboardEvent) => {
    const d: Record<string, [number, number]> = { ArrowLeft: [-10, 0], ArrowRight: [10, 0], ArrowUp: [0, -10], ArrowDown: [0, 10] };
    const move = d[ev.key];
    if (move && tool === 'move') {
      ev.preventDefault();
      setGraph((g) => ({ ...g, nodes: g.nodes.map((x) => (x.id === id ? { ...x, x: Math.max(40, Math.min(760, x.x + move[0])), y: Math.max(40, Math.min(450, x.y + move[1])) } : x)) }));
    }
    if ((ev.key === 'Delete' || ev.key === 'Backspace') && tool !== 'add') {
      ev.preventDefault();
      edit((g) => ({ ...g, nodes: g.nodes.filter((x) => x.id !== id), edges: g.edges.filter((x) => x.from !== id && x.to !== id) }));
    }
  };

  /* ------------------------------ algorithms ------------------------------ */
  const startNode = selected ?? graph.nodes[0]?.id ?? null;

  const runTraversal = (kind: 'bfs' | 'dfs') => {
    if (!startNode) return;
    const res = kind === 'bfs' ? bfs(logical, startNode) : dfs(logical, startNode);
    const fr: Frame[] = [];
    const nodes: Record<string, NodeVisual> = {};
    const edges: Record<string, EdgeVisual> = {};
    res.order.forEach((id, i) => {
      nodes[id] = { tone: 'visited', badge: i + 1 };
      const p = res.parent.get(id);
      if (p) edges[p.edgeId] = { tone: 'active' };
      fr.push({
        nodes: { ...nodes, [id]: { tone: 'current', badge: i + 1 } },
        edges: { ...edges },
        token: id,
        caption: `${kind.toUpperCase()} step ${i + 1}: visit ${id}${p ? ` (reached from ${p.node})` : ' — the start'}.`,
      });
    });
    const missed = graph.nodes.length - res.order.length;
    fr.push({ nodes: { ...nodes }, edges: { ...edges }, token: null, caption: `${kind === 'bfs' ? 'Breadth' : 'Depth'}-first search visited ${res.order.length} vertices: ${res.order.join(', ')}.${missed ? ` ${missed} could not be reached.` : ''}` });
    setFrames(fr);
    setFrame(0);
  };

  const runShortest = (s: string, t: string) => {
    const weighted = showWeights && isWeighted(logical);
    const p = weighted ? shortestPath(logical, s, t) : bfsShortestPath(logical, s, t);
    if (!p) {
      setFrames([{ nodes: { [s]: { tone: 'start' }, [t]: { tone: 'bad' } }, edges: {}, caption: `There is no route from ${s} to ${t}.` }]);
      setFrame(0);
      return;
    }
    const fr: Frame[] = p.nodes.map((id, i) => ({
      nodes: Object.fromEntries(p.nodes.slice(0, i + 1).map((x, j) => [x, { tone: j === i ? 'current' : 'visited', badge: j + 1 }])),
      edges: Object.fromEntries(p.edges.slice(0, i).map((x) => [x, { tone: 'active' as const }])),
      token: id,
      caption: `Walking the shortest route… ${p.nodes.slice(0, i + 1).join(' → ')}`,
    }));
    const dist = 'distance' in p ? p.distance : p.edges.length;
    fr.push({ ...fr[fr.length - 1], caption: `Shortest route ${s} → ${t}: ${p.nodes.join(' → ')}, total ${dist} ${weighted ? '(Dijkstra, adding weights)' : 'edges (BFS)'}.` });
    setFrames(fr);
    setFrame(0);
    setNotice(null);
  };

  const runComponents = () => {
    const comps = connectedComponents(logical);
    const nodes = Object.fromEntries(comps.flatMap((c, i) => c.map((id) => [id, { fill: NODE_COLORS[i % NODE_COLORS.length], badge: i + 1 }])));
    setFrames([{ nodes, edges: {}, caption: comps.length === 1 ? 'One component: the graph is connected!' : `${comps.length} connected components, shown in different colours.` }]);
    setFrame(0);
  };

  const runCycle = () => {
    const c = findCycle(logical);
    setFrames([
      c
        ? { nodes: Object.fromEntries(c.nodes.map((id) => [id, { tone: 'good' as const }])), edges: Object.fromEntries(c.edges.map((id) => [id, { tone: 'cycle' as const }])), caption: `Found a cycle: ${[...c.nodes, c.nodes[0]].join(' → ')}.` }
        : { nodes: {}, edges: {}, caption: graph.directed ? 'No directed cycle: you can never follow the arrows back to where you started.' : 'No cycles here — this graph is a forest (every piece is a tree).' },
    ]);
    setFrame(0);
  };

  const runMst = () => {
    const und: Graph = { ...logical, directed: false };
    const k = kruskal(und);
    const fr: Frame[] = [];
    const edges: Record<string, EdgeVisual> = Object.fromEntries(graph.edges.map((x) => [x.id, { tone: 'muted' as const }]));
    k.steps.forEach((s) => {
      const ed = graph.edges.find((x) => x.id === s.edgeId)!;
      if (s.accepted) edges[s.edgeId] = { tone: 'active' };
      fr.push({ nodes: {}, edges: { ...edges, ...(s.accepted ? {} : { [s.edgeId]: { tone: 'bad' as const } }) }, caption: s.accepted ? `Take ${ed.from}–${ed.to}${showWeights ? ` (${ed.weight ?? 1})` : ''}: it joins two groups.` : `Skip ${ed.from}–${ed.to}: it would make a loop.` });
    });
    const connected = isConnected(und);
    fr.push({ nodes: {}, edges: { ...edges }, caption: `${connected ? 'Minimum spanning tree' : 'Minimum spanning forest (the graph is not connected)'}: ${k.edges.length} edges${showWeights ? `, total weight ${k.totalWeight}` : ''}.` });
    setFrames(fr);
    setFrame(0);
  };

  const runEuler = () => {
    const a = analyzeEuler(logical);
    if (a.kind === 'none') {
      setFrames([{ nodes: Object.fromEntries(a.oddVertices.map((id) => [id, { tone: 'bad' as const }])), edges: {}, caption: `No Euler path. ${a.reason}` }]);
      setFrame(0);
      return;
    }
    const start = a.startVertices[0];
    const trail = findEulerTrail(logical, start) ?? [];
    const walk = checkEulerTrail(logical, start, trail).nodes;
    const fr: Frame[] = trail.map((_, i) => ({
      nodes: {},
      edges: Object.fromEntries(trail.slice(0, i + 1).map((id, j) => [id, { tone: 'active' as const, badge: j + 1 }])),
      token: walk[i + 1],
      caption: `Euler ${a.kind}: crossing edge ${i + 1} of ${trail.length}.`,
    }));
    fr.push({ ...(fr[fr.length - 1] ?? { nodes: {}, edges: {} }), caption: `Euler ${a.kind === 'circuit' ? 'circuit' : 'path'} found! ${a.reason}` });
    setFrames(fr);
    setFrame(0);
  };

  const runColoring = () => {
    const exact = graph.nodes.length <= 14;
    const chi = exact ? chromaticNumber(logical) : null;
    const colors = (exact && chi ? findColoring(logical, chi) : null) ?? greedyColoring(logical);
    const used = new Set(Object.values(colors)).size;
    const nodes = Object.fromEntries(Object.entries(colors).map(([id, c]) => [id, { fill: PALETTE[c % PALETTE.length].hex, symbol: c % PALETTE.length }]));
    setFrames([{ nodes, edges: {}, caption: chi ? `This graph needs exactly ${chi} colour${chi === 1 ? '' : 's'} (its chromatic number).` : `A greedy colouring used ${used} colours.` }]);
    setFrame(0);
  };

  /* -------------------------------- stats -------------------------------- */
  const deg = degreeMap(logical);
  const comps = connectedComponents(logical).length;
  const cyclic = hasCycle(logical);
  const connected = isConnected(logical);
  const tree = !graph.directed && isTree(logical);
  const euler = analyzeEuler(logical);
  const V = graph.nodes.length;
  const M = graph.edges.length;
  const sentence =
    V === 0
      ? 'Your board is empty. Pick the Add tool and tap the board to place your first vertex!'
      : M === 0
        ? `You have ${V} vertices but no edges yet. Use Connect to join them.`
        : connected
          ? `Great! You created a graph with ${V} nodes and ${M} connections. Everyone is connected!${tree ? " It has no cycles, so it's a tree." : cyclic ? ' It contains at least one cycle.' : ''}`
          : `Your graph has ${V} nodes and ${M} connections in ${comps} separate groups.${cyclic ? ' It contains a cycle.' : ''}`;

  const current = frames ? frames[Math.min(frame, frames.length - 1)] : null;
  const nodeVisuals: Record<string, NodeVisual> = { ...(current?.nodes ?? {}) };
  if (!current) {
    if (selected) nodeVisuals[selected] = { tone: 'selected' };
    if (pending) nodeVisuals[pending] = { tone: 'selected' };
    if (pathStart && pickTarget === 'path-end') nodeVisuals[pathStart] = { tone: 'start' };
  }
  const editingEdge = graph.edges.find((x) => x.id === weightEdge);

  const tools: { id: Tool; name: string; icon: typeof Hand; help: string }[] = [
    { id: 'move', name: 'Move', icon: Hand, help: 'Drag vertices around. Tap one to select it (arrow keys move it).' },
    { id: 'add', name: 'Add', icon: CirclePlus, help: 'Tap the empty board to add a vertex.' },
    { id: 'connect', name: 'Connect', icon: Spline, help: 'Drag from one vertex to another, or tap two vertices.' },
    { id: 'erase', name: 'Erase', icon: Eraser, help: 'Tap a vertex or an edge to delete it.' },
    { id: 'weight', name: 'Weight', icon: Scale, help: 'Tap an edge to set its weight.' },
    { id: 'paint', name: 'Paint', icon: Paintbrush, help: 'Pick a colour, then tap vertices to paint them.' },
  ];
  const activeTool = tools.find((t) => t.id === tool)!;

  const algos = [
    { name: 'BFS from selected', run: () => runTraversal('bfs'), need: 1 },
    { name: 'DFS from selected', run: () => runTraversal('dfs'), need: 1 },
    {
      name: 'Shortest path',
      run: () => {
        setFrames(null);
        setPickTarget('path-start');
        setNotice('Tap the vertex to start from.');
      },
      need: 2,
    },
    { name: 'Components', run: runComponents, need: 1 },
    { name: 'Find a cycle', run: runCycle, need: 2 },
    { name: 'Spanning tree (Kruskal)', run: runMst, need: 2 },
    { name: 'Euler path?', run: runEuler, need: 2 },
    { name: 'Colour it', run: runColoring, need: 1 },
  ];

  return (
    <div className="pb-16">
      <PageHeader title="Graph Playground" />
      <main className="mx-auto mt-4 grid max-w-7xl gap-4 px-4 sm:px-6 xl:grid-cols-[minmax(0,1fr)_360px]">
        <div className="space-y-3">
          <div className="panel flex flex-wrap items-center gap-2 p-2" role="toolbar" aria-label="Playground tools">
            {tools.map((t) => (
              <button key={t.id} className={`btn btn-sm ${tool === t.id ? '' : 'btn-white'}`} aria-pressed={tool === t.id} onClick={() => { setTool(t.id); setPending(null); setFrames(null); setPickTarget(null); }}>
                <t.icon size={18} aria-hidden="true" /> {t.name}
              </button>
            ))}
            <span className="mx-1 hidden h-8 w-[3px] rounded bg-sky-deep sm:block" aria-hidden="true" />
            <button className="btn btn-sm btn-white" onClick={() => { edit((g) => ({ ...g, directed: !g.directed })); play('tap'); }} aria-pressed={graph.directed}>
              <Waypoints size={18} aria-hidden="true" /> {graph.directed ? 'Directed' : 'Undirected'}
            </button>
            <button className="btn btn-sm btn-white" onClick={() => { setShowWeights((w) => !w); setFrames(null); }} aria-pressed={showWeights}>
              <Scale size={18} aria-hidden="true" /> {showWeights ? 'Weights on' : 'Weights off'}
            </button>
          </div>
          {tool === 'paint' && (
            <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Vertex colour">
              {NODE_COLORS.map((c, i) => (
                <button key={c} role="radio" aria-checked={paint === i} aria-label={`Colour ${i + 1}`} onClick={() => setPaint(i)} className={`h-10 w-10 rounded-xl border-[3px] ${paint === i ? 'scale-110 border-ink' : 'border-white'}`} style={{ background: c }} />
              ))}
            </div>
          )}
          <div
            className="rounded-[34px] border-[3px] border-ink p-2 sm:p-3"
            style={{ background: 'linear-gradient(180deg, #8DB0FF 0%, #2F6BFF 55%, #1B45B8 100%)', boxShadow: 'inset 0 3px 0 rgb(255 255 255 / 0.4), 0 8px 0 #1E2A4A, 0 26px 40px -14px rgb(17 45 120 / 0.55)' }}
          >
            <div className="overflow-hidden rounded-[24px] border-[3px] border-ink bg-white">
            <GraphCanvas
              nodes={graph.nodes}
              edges={graph.edges}
              directed={graph.directed}
              showWeights={showWeights}
              theme={theme}
              nodeVisuals={nodeVisuals}
              edgeVisuals={current?.edges}
              token={current?.token ?? null}
              pendingFrom={tool === 'connect' ? pending : null}
              onNodeTap={onNodeTap}
              onEdgeTap={tool === 'erase' || tool === 'weight' ? onEdgeTap : undefined}
              onBackgroundTap={(p) => {
                if (tool === 'add') addNodeAt(p.x, p.y);
                else {
                  setSelected(null);
                  setPending(null);
                }
              }}
              onConnect={tool === 'connect' ? connect : undefined}
              onNodeMove={tool === 'move' ? (id, x, y) => setGraph((g) => ({ ...g, nodes: g.nodes.map((v) => (v.id === id ? { ...v, x, y } : v)) })) : undefined}
              onNodeKey={onNodeKey}
              edgesInteractive={tool === 'erase' || tool === 'weight'}
              reduced={reduced}
              labelInside
              ariaLabel={`Graph playground, ${V} vertices and ${M} edges. Tool: ${activeTool.name}`}
              nodeAria={(v) => `Vertex ${v.label}, degree ${deg[v.id]}`}
            />
            </div>
          </div>
          <p className="text-sm font-bold text-ink-soft" aria-live="polite">
            {notice ?? activeTool.help}
          </p>
          <div className="flex flex-wrap gap-2">
            <label className="flex cursor-pointer items-center gap-2 rounded-xl bg-white px-3 py-2 text-sm font-bold">
              <input type="checkbox" className="h-5 w-5 accent-blue" checked={allowParallel} onChange={(ev) => setAllowParallel(ev.target.checked)} /> Allow multiple edges (double bridges)
            </label>
            <select
              className="rounded-xl border-[3px] border-sky-deep bg-white px-3 py-2 font-bold"
              aria-label="Load an example graph"
              value=""
              onChange={(ev) => {
                const ex = EXAMPLES[Number(ev.target.value)];
                if (!ex) return;
                edit(() => ex.graph);
                setShowWeights(!!ex.weights);
                setAllowParallel(!!ex.parallel);
                setSelected(null);
              }}
            >
              <option value="">Load an example…</option>
              {EXAMPLES.map((ex, i) => (
                <option key={ex.name} value={i}>
                  {ex.name}
                </option>
              ))}
            </select>
            <button className="btn btn-sm btn-white" onClick={() => { edit(() => EMPTY); setSelected(null); play('remove'); }}>
              <Trash2 size={18} aria-hidden="true" /> Clear board
            </button>
          </div>
        </div>

        <aside className="space-y-4">
          <section className="panel p-4" aria-live="polite">
            <MascotSays mood={connected && V > 1 ? 'cheer' : 'happy'} size={56}>
              {current ? current.caption : sentence}
            </MascotSays>
          </section>
          <section className="panel p-4">
            <h2 className="text-xl font-semibold">Live graph facts</h2>
            <dl className="mt-2 grid grid-cols-2 gap-2 text-sm">
              {[
                ['Vertices', V],
                ['Edges', M],
                ['Connected?', V === 0 ? '—' : connected ? 'Yes' : 'No'],
                ['Components', V === 0 ? 0 : comps],
                ['Has a cycle?', cyclic ? 'Yes' : 'No'],
                ['Is a tree?', graph.directed ? 'n/a' : tree ? 'Yes' : 'No'],
                ['Euler walk?', M === 0 ? '—' : euler.kind === 'circuit' ? 'Circuit' : euler.kind === 'path' ? 'Path' : 'No'],
                ['Type', `${graph.directed ? 'Directed' : 'Undirected'}${showWeights ? ', weighted' : ''}`],
              ].map(([k, v]) => (
                <div key={k as string} className="rounded-xl bg-sky/70 px-3 py-2">
                  <dt className="text-xs font-extrabold text-ink-soft">{k}</dt>
                  <dd className="font-display text-lg font-semibold">{v}</dd>
                </div>
              ))}
            </dl>
            {V > 0 && (
              <>
                <h3 className="mt-3 text-sm font-extrabold">{graph.directed ? 'Degrees (in / out)' : 'Degree of each vertex'}</h3>
                <div className="mt-1 flex flex-wrap gap-1.5">
                  {graph.nodes.map((v) => (
                    <span key={v.id} className={`chip !bg-white ${!graph.directed && deg[v.id] % 2 ? 'ring-2 ring-tangerine' : ''}`}>
                      {labelOf(v.id)}: {graph.directed ? `${inDegree(logical, v.id)} / ${outDegree(logical, v.id)}` : deg[v.id]}
                    </span>
                  ))}
                </div>
                {!graph.directed && <p className="mt-1 text-xs text-ink-soft">Orange rings mark odd degrees.</p>}
              </>
            )}
          </section>
          <section className="panel p-4">
            <h2 className="text-xl font-semibold">Run an algorithm</h2>
            <p className="text-xs text-ink-soft">Searches start from the selected vertex{startNode ? ` (now: ${startNode})` : ''}.</p>
            <div className="mt-2 grid grid-cols-2 gap-2">
              {algos.map((a) => (
                <button key={a.name} className="btn btn-sm btn-purple !whitespace-normal !text-sm" disabled={V < a.need} onClick={() => { a.run(); play('step'); }}>
                  {a.name}
                </button>
              ))}
            </div>
            {frames && (
              <button className="btn btn-sm btn-white mt-3" onClick={() => setFrames(null)}>
                <Square size={16} aria-hidden="true" /> Clear result
              </button>
            )}
          </section>
        </aside>
      </main>

      <Modal open={!!editingEdge} onClose={() => setWeightEdge(null)} label="Edge weight">
        {editingEdge && (
          <div>
            <h2 className="text-2xl font-semibold">
              Weight of {editingEdge.from}–{editingEdge.to}
            </h2>
            <p className="text-sm text-ink-soft">A weight can stand for distance, time or cost.</p>
            <div className="mt-4 flex items-center gap-3">
              <button className="btn btn-white btn-icon" aria-label="Lower" onClick={() => edit((g) => ({ ...g, edges: g.edges.map((x) => (x.id === editingEdge.id ? { ...x, weight: Math.max(0, (x.weight ?? 1) - 1) } : x)) }))}>
                −
              </button>
              <output className="font-display grid h-16 min-w-20 place-items-center rounded-2xl border-[3px] border-sky-deep text-4xl font-semibold">{editingEdge.weight ?? 1}</output>
              <button className="btn btn-white btn-icon" aria-label="Higher" onClick={() => edit((g) => ({ ...g, edges: g.edges.map((x) => (x.id === editingEdge.id ? { ...x, weight: Math.min(99, (x.weight ?? 1) + 1) } : x)) }))}>
                +
              </button>
            </div>
            <button className="btn btn-leaf mt-5" data-autofocus onClick={() => { setShowWeights(true); setWeightEdge(null); }}>
              Done
            </button>
          </div>
        )}
      </Modal>
    </div>
  );
}
