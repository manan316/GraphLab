/**
 * Procedural puzzle generator for the Challenge Arena.
 *
 * Every generated graph is built from random points using a Gabriel graph:
 * two points are joined only if no other point lies inside the circle whose
 * diameter is the segment between them. Gabriel graphs are planar (no
 * crossings), always connected, and look tidy on screen.
 *
 * A seeded random number generator makes each round reproducible.
 */
import { analyzeEuler, chromaticNumber, connectedComponents, degreeMap, isConnected, bfs } from './graph';
import type { Puzzle, PuzzleEdge, PuzzleGraph, PuzzleNode, PuzzleStep, ConceptId, PuzzleCategory } from '../types/puzzle';

export type ArenaDifficulty = 'easy' | 'medium' | 'hard';
export type ArenaKind = 'shortest' | 'mst' | 'components' | 'maxDegree' | 'coloring' | 'euler' | 'bfs' | 'odd';

/** Mulberry32: tiny, fast, seeded pseudo-random generator. */
export function seededRandom(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type Rng = () => number;
const randInt = (rng: Rng, lo: number, hi: number) => lo + Math.floor(rng() * (hi - lo + 1));
function shuffle<T>(rng: Rng, arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

const NAMES = ['Ace', 'Bolt', 'Comet', 'Dash', 'Echo', 'Flash', 'Glow', 'Halo', 'Iris', 'Jet', 'Kite', 'Luna'];
const SIZES: Record<ArenaDifficulty, [number, number]> = { easy: [5, 6], medium: [7, 8], hard: [9, 10] };

/** Random well-spaced points inside the 800 × 500 board. */
function randomPoints(rng: Rng, n: number): { x: number; y: number }[] {
  for (let minD = 150; minD > 60; minD -= 10) {
    for (let attempt = 0; attempt < 40; attempt++) {
      const pts: { x: number; y: number }[] = [];
      let tries = 0;
      while (pts.length < n && tries < 3000) {
        tries++;
        const p = { x: randInt(rng, 80, 720), y: randInt(rng, 80, 420) };
        if (pts.every((q) => Math.hypot(p.x - q.x, p.y - q.y) >= minD)) pts.push(p);
      }
      if (pts.length === n) return pts;
    }
  }
  throw new Error('Could not place points');
}

/** Distance from point c to the segment a–b. */
function segmentDistance(c: { x: number; y: number }, a: { x: number; y: number }, b: { x: number; y: number }): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const t = Math.max(0, Math.min(1, ((c.x - a.x) * dx + (c.y - a.y) * dy) / (dx * dx + dy * dy)));
  return Math.hypot(c.x - (a.x + t * dx), c.y - (a.y + t * dy));
}

/**
 * Gabriel graph on the points (planar and connected): a–b is an edge when no
 * other point lies inside the circle with diameter a–b. We also skip edges
 * that pass too close to another vertex so the drawing stays readable.
 */
function gabrielEdges(nodes: PuzzleNode[]): [string, string][] {
  const out: [string, string][] = [];
  for (let i = 0; i < nodes.length; i++) {
    for (let j = i + 1; j < nodes.length; j++) {
      const a = nodes[i];
      const b = nodes[j];
      const mx = (a.x + b.x) / 2;
      const my = (a.y + b.y) / 2;
      const r = Math.hypot(a.x - b.x, a.y - b.y) / 2;
      const blocked = nodes.some((c, k) => k !== i && k !== j && (Math.hypot(c.x - mx, c.y - my) < r || segmentDistance(c, a, b) < 48));
      if (!blocked) out.push([a.id, b.id]);
    }
  }
  return out;
}

function baseGraph(rng: Rng, difficulty: ArenaDifficulty, icon: PuzzleNode['icon']): PuzzleGraph {
  const [lo, hi] = SIZES[difficulty];
  const n = randInt(rng, lo, hi);
  const pts = randomPoints(rng, n).sort((p, q) => p.x - q.x);
  const nodes = pts.map((p, i) => ({ id: String.fromCharCode(65 + i), x: p.x, y: p.y, label: NAMES[i], icon }));
  const edges: PuzzleEdge[] = gabrielEdges(nodes).map(([from, to]) => ({ id: `${from}-${to}`, from, to }));
  const g: PuzzleGraph = { nodes, edges, directed: false, weighted: false };
  // Very rarely the 30px safety margin disconnects a graph — fall back to adding the nearest link.
  return isConnected(g) ? g : connectGreedy(g);
}

function connectGreedy(g: PuzzleGraph): PuzzleGraph {
  let cur = g;
  while (!isConnected(cur)) {
    const comps = connectedComponents(cur);
    const a = comps[0];
    let best: [string, string] | null = null;
    let bestD = Infinity;
    for (const u of a) for (const v of comps.slice(1).flat()) {
      const p = cur.nodes.find((x) => x.id === u)!;
      const q = cur.nodes.find((x) => x.id === v)!;
      const d = Math.hypot(p.x - q.x, p.y - q.y);
      if (d < bestD) {
        bestD = d;
        best = [u, v];
      }
    }
    cur = { ...cur, edges: [...cur.edges, { id: `${best![0]}-${best![1]}`, from: best![0], to: best![1] }] };
  }
  return cur;
}

/** Removes random edges while the graph stays connected (keeps puzzles readable). */
function thin(rng: Rng, g: PuzzleGraph, fraction: number): PuzzleGraph {
  let cur = g;
  for (const e of shuffle(rng, g.edges)) {
    if (cur.edges.length <= g.nodes.length - 1 + Math.round(g.nodes.length * (1 - fraction))) break;
    const next = { ...cur, edges: cur.edges.filter((x) => x.id !== e.id) };
    if (isConnected(next)) cur = next;
  }
  return cur;
}

function weigh(rng: Rng, g: PuzzleGraph, max: number): PuzzleGraph {
  return { ...g, weighted: true, edges: g.edges.map((e) => ({ ...e, weight: randInt(rng, 1, max) })) };
}

interface Template {
  title: string;
  story: string;
  concept: ConceptId;
  category: PuzzleCategory;
  build: (rng: Rng, d: ArenaDifficulty) => { graph: PuzzleGraph; step: PuzzleStep };
  hints: [string, string, string];
  explanation: Puzzle['explanation'];
}

const TEMPLATES: Record<ArenaKind, Template> = {
  shortest: {
    title: 'Speed Run',
    story: 'Race across a brand-new map. The numbers are minutes — every second counts!',
    concept: 'shortest-path',
    category: 'route',
    build: (rng, d) => {
      const g = weigh(rng, thin(rng, baseGraph(rng, d, 'flag'), 0.3), d === 'hard' ? 12 : 9);
      // start and finish: the pair furthest apart in steps
      let best: [string, string] = [g.nodes[0].id, g.nodes[1].id];
      let far = -1;
      for (const s of g.nodes) {
        for (const [id, dist] of bfs(g, s.id).distance) {
          if (dist > far) {
            far = dist;
            best = [s.id, id];
          }
        }
      }
      return { graph: g, step: { mechanic: 'path', goal: 'shortest', start: best[0], end: best[1], prompt: `Find the quickest route from ${g.nodes.find((n) => n.id === best[0])!.label} to ${g.nodes.find((n) => n.id === best[1])!.label}.` } };
    },
    hints: [
      'Add up the numbers on each route — fewer edges is not always faster.',
      "Work outwards like Dijkstra's algorithm: write the best total to each vertex as you go.",
      'Compare every way into the finish: the best total there is your answer.',
    ],
    explanation: {
      whatYouDid: 'You found a shortest weighted path.',
      learned: "Dijkstra's algorithm finds the route with the smallest total weight.",
      why: 'No other route has a smaller total — the engine checked every possibility.',
      realLife: 'Sat-navs do this millions of times a day.',
    },
  },
  mst: {
    title: 'Cable Sprint',
    story: 'A new town needs power. Link every building for the fewest coins.',
    concept: 'mst',
    category: 'tree',
    build: (rng, d) => ({ graph: weigh(rng, baseGraph(rng, d, 'building'), 12), step: { mechanic: 'spanning', goal: 'minimum', prompt: 'Connect every vertex for the lowest total cost.' } }),
    hints: ['Cheapest edges first!', 'Skip any edge that would close a loop.', 'You need exactly one edge fewer than the number of vertices.'],
    explanation: {
      whatYouDid: 'You built a minimum spanning tree.',
      learned: "Kruskal's greedy method always finds the cheapest network.",
      why: 'Every skipped edge was the most expensive one on some loop.',
      realLife: 'Cable and pipe networks are designed this way.',
    },
  },
  components: {
    title: 'Group Count',
    story: 'Some roads were washed away. How many separate groups are left?',
    concept: 'components',
    category: 'count',
    build: (rng, d) => {
      const target = d === 'easy' ? 2 : d === 'medium' ? 3 : randInt(rng, 3, 4);
      let g = thin(rng, baseGraph(rng, d, 'house'), 0.5);
      for (const e of shuffle(rng, g.edges)) {
        if (connectedComponents(g).length >= target) break;
        const next = { ...g, edges: g.edges.filter((x) => x.id !== e.id) };
        if (connectedComponents(next).length <= target) g = next;
      }
      return { graph: g, step: { mechanic: 'count', quantity: { type: 'components' }, unit: 'groups', max: 10, prompt: 'How many separate groups (connected components) are there?' } };
    },
    hints: ['Pick a vertex and colour in everything it can reach.', 'A vertex with no edges is a group by itself.', 'Count each separate group once.'],
    explanation: {
      whatYouDid: 'You counted the connected components.',
      learned: 'A component is a group of vertices that can all reach each other.',
      why: 'No edge joins two different groups.',
      realLife: 'Finding cut-off areas after a power cut.',
    },
  },
  maxDegree: {
    title: 'Busiest Hub',
    story: 'Find the busiest stop in this freshly built network.',
    concept: 'degree',
    category: 'spot',
    build: (rng, d) => ({ graph: thin(rng, baseGraph(rng, d, 'star'), 0.4), step: { mechanic: 'select', criterion: { type: 'maxDegree' }, multi: false, prompt: 'Click a vertex with the highest degree (most edges).' } }),
    hints: ['Count the edges touching each vertex.', 'The degree is the number of edge-ends at a vertex.', 'Vertices in the middle often have the most edges.'],
    explanation: {
      whatYouDid: 'You found a vertex of maximum degree.',
      learned: 'Degree = number of edges touching a vertex.',
      why: 'No vertex has more edges.',
      realLife: 'Airline hubs are high-degree vertices.',
    },
  },
  coloring: {
    title: 'Colour Clash',
    story: 'Paint the network so that no two neighbours match — with as few colours as possible.',
    concept: 'coloring',
    category: 'colour',
    build: (rng, d) => ({ graph: thin(rng, baseGraph(rng, d, 'flower'), 0.2), step: { mechanic: 'color', maxColors: 4, requireMinimum: true, allowImpossible: true, prompt: 'Colour the graph with the FEWEST colours so neighbours differ.' } }),
    hints: ['Look for triangles — they need 3 colours.', 'Colour the busiest vertex first.', 'Reuse a colour whenever two vertices are not joined.'],
    explanation: {
      whatYouDid: 'You coloured the graph with its chromatic number of colours.',
      learned: 'The chromatic number is the fewest colours that work.',
      why: 'The engine proved no smaller number of colours is possible.',
      realLife: 'Timetables and radio frequencies are planned by colouring.',
    },
  },
  euler: {
    title: 'Bridge Dash',
    story: 'A new chain of islands appeared! Can every bridge be crossed exactly once?',
    concept: 'euler',
    category: 'bridges',
    build: (rng, d) => {
      let g = thin(rng, baseGraph(rng, d, 'island'), 0.3);
      if (rng() < 0.65) {
        // Try to make an Euler path possible by removing edges between odd vertices.
        for (let k = 0; k < 20 && analyzeEuler(g).kind === 'none'; k++) {
          const deg = degreeMap(g);
          const e = shuffle(rng, g.edges).find((x) => deg[x.from] % 2 === 1 && deg[x.to] % 2 === 1);
          if (!e) break;
          const next = { ...g, edges: g.edges.filter((x) => x.id !== e.id) };
          if (isConnected(next)) g = next;
          else break;
        }
      }
      return { graph: g, step: { mechanic: 'euler', circuit: false, allowImpossible: true, prompt: "Cross every edge exactly once — or press \"It's impossible!\"" } };
    },
    hints: ['Count the odd-degree vertices first.', '0 or 2 odd vertices: possible. More: impossible.', 'Start at an odd vertex if there are two.'],
    explanation: {
      whatYouDid: 'You solved an Euler challenge.',
      learned: 'An Euler path exists only with 0 or 2 odd-degree vertices.',
      why: "Euler's theorem decides it by counting degrees.",
      realLife: 'Snow-plough and postal routes.',
    },
  },
  bfs: {
    title: 'Ripple Race',
    story: 'Explore a new network ripple by ripple, just like breadth-first search.',
    concept: 'bfs',
    category: 'explore',
    build: (rng, d) => {
      const g = thin(rng, baseGraph(rng, d, 'compass'), 0.4);
      const start = g.nodes[randInt(rng, 0, g.nodes.length - 1)].id;
      return { graph: g, step: { mechanic: 'traverse', algorithm: 'bfs', start, prompt: `Visit every vertex in BFS order, starting at ${g.nodes.find((n) => n.id === start)!.label}.` } };
    },
    hints: ['BFS uses a queue: first in, first out.', 'Visit all neighbours of a vertex before going deeper.', 'Follow the queue panel to see who is next.'],
    explanation: {
      whatYouDid: 'You performed a breadth-first search.',
      learned: 'BFS explores in layers of distance.',
      why: 'Every vertex was visited only after all closer ones.',
      realLife: 'Finding friends-of-friends.',
    },
  },
  odd: {
    title: 'Odd Spotter',
    story: 'Spot every vertex with an odd number of edges. They always come in pairs!',
    concept: 'degree',
    category: 'spot',
    build: (rng, d) => {
      let g = thin(rng, baseGraph(rng, d, 'shell'), 0.3);
      for (let k = 0; k < 10 && g.nodes.every((n) => degreeMap(g)[n.id] % 2 === 0); k++) g = thin(rng, baseGraph(rng, d, 'shell'), 0.3);
      return { graph: g, step: { mechanic: 'select', criterion: { type: 'oddDegree' }, multi: true, prompt: 'Select every vertex with an odd degree.' } };
    },
    hints: ['Count edges at each vertex.', 'Odd numbers: 1, 3, 5…', 'The number of odd vertices is always even!'],
    explanation: {
      whatYouDid: 'You found every odd-degree vertex.',
      learned: 'Odd-degree vertices always come in pairs (handshake lemma).',
      why: 'Degrees add up to twice the number of edges.',
      realLife: 'The first check in any route-planning problem.',
    },
  },
};

export const ARENA_KINDS = Object.keys(TEMPLATES) as ArenaKind[];

export function generateArenaPuzzle(kind: ArenaKind, difficulty: ArenaDifficulty, seed: number): Puzzle {
  const rng = seededRandom(seed);
  const t = TEMPLATES[kind];
  const { graph, step } = t.build(rng, difficulty);
  // Colouring with a minimum requirement: if the graph needs more than 4 colours, allow 5.
  if (step.mechanic === 'color') step.maxColors = Math.max(4, chromaticNumber(graph));
  return {
    id: `arena-${kind}-${difficulty}-${seed}`,
    title: t.title,
    story: t.story,
    world: 'arena',
    difficulty: difficulty === 'easy' ? 1 : difficulty === 'medium' ? 2 : 3,
    concept: t.concept,
    category: t.category,
    graph,
    steps: [step],
    hints: t.hints,
    explanation: t.explanation,
    weightUnit: kind === 'shortest' ? 'minutes' : kind === 'mst' ? 'coins' : 'points',
  };
}

/** A round of distinct challenge types. */
export function generateArenaRound(difficulty: ArenaDifficulty, seed: number, count = 5): Puzzle[] {
  const rng = seededRandom(seed);
  const kinds = shuffle(rng, ARENA_KINDS).slice(0, count);
  return kinds.map((k, i) => generateArenaPuzzle(k, difficulty, seed * 31 + i * 7919));
}
