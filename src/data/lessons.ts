/**
 * Lessons ("Learning Explanation Screens"): a few short slides per world.
 * Every highlight is computed by the graph engine, so the pictures are always
 * mathematically accurate.
 */
import type { PuzzleGraph, WorldId } from '../types/puzzle';
import type { EdgeVisual, NodeVisual } from '../components/graph/GraphCanvas';
import { N, graph } from './puzzles/helpers';
import { analyzeEuler, bfs, connectedComponents, degreeMap, dfs, findEulerTrail, kruskal, maxFlow, shortestPath, checkEulerTrail } from '../engine/graph';
import { PALETTE } from './palette';

export type LessonInteraction = 'none' | 'degree' | 'walk';

export interface LessonSlide {
  title: string;
  body: string;
  graph: PuzzleGraph;
  nodeVisuals?: Record<string, NodeVisual>;
  edgeVisuals?: Record<string, EdgeVisual>;
  /** Tap a vertex to see its degree and neighbours. */
  interaction?: LessonInteraction;
  /** Vertex sequence the explorer token walks along (looping). */
  walk?: string[];
  /** Edges lit up one at a time while walking. */
  walkEdges?: string[];
}

const degreeBadges = (g: PuzzleGraph, oddRing = false): Record<string, NodeVisual> => {
  const d = degreeMap(g);
  return Object.fromEntries(g.nodes.map((n) => [n.id, { badge: d[n.id], tone: oddRing && d[n.id] % 2 ? 'bad' : 'default' }]));
};

/* --------------------------------- village -------------------------------- */
const villageBasic = graph(
  [N('A', 170, 150, 'Home', 'house'), N('B', 420, 100, 'School', 'school'), N('C', 640, 210, 'Park', 'park'), N('D', 470, 380, 'Shop', 'shop'), N('E', 200, 380, 'Library', 'library')],
  'A-B B-C C-D D-E E-A B-D',
);
const villageSplit = graph(
  [N('A', 140, 140, 'Ana', 'house'), N('B', 300, 90, 'Ben', 'house'), N('C', 250, 260, 'Cy', 'house'), N('D', 540, 120, 'Dee', 'house'), N('E', 680, 250, 'Eve', 'house'), N('F', 520, 390, 'Fay', 'house'), N('G', 200, 410, 'Gus', 'house')],
  'A-B B-C C-A D-E E-F',
);
const splitComps = connectedComponents(villageSplit);
const compColors = ['#2F6BFF', '#22B573', '#FF8A3D'];
const villageArrows = graph(
  [N('A', 140, 250, 'Home', 'house'), N('B', 380, 110, 'Bakery', 'shop'), N('C', 380, 390, 'Pool', 'water'), N('D', 650, 250, 'Zoo', 'rabbit')],
  'A-B:4 B-D:3 A-C:2 C-D:6 B-C:1',
  { directed: true },
);

/* --------------------------------- islands -------------------------------- */
const islandWalk = graph(
  [N('A', 200, 140, 'Palm', 'island'), N('B', 200, 380, 'Shell', 'shell'), N('C', 440, 260, 'Coral', 'island'), N('D', 650, 140, 'Sun', 'island'), N('E', 650, 380, 'Moon', 'island')],
  'A-B B-C C-A C-D D-E E-C',
);
const islandTrail = findEulerTrail(islandWalk, 'C') ?? [];
const islandTrailNodes = checkEulerTrail(islandWalk, 'C', islandTrail).nodes;
const oddDemo = graph(
  [N('A', 160, 250, 'Ash', 'island'), N('B', 380, 100, 'Bay', 'island'), N('C', 380, 400, 'Cove', 'island'), N('D', 620, 250, 'Dock', 'anchor')],
  'A-B A-C B-C B-D C-D',
);
const oddInfo = analyzeEuler(oddDemo);
const konig = graph([N('N', 400, 80, 'North', 'flag'), N('I', 290, 260, 'Island', 'island'), N('E', 620, 260, 'East', 'island'), N('S', 400, 430, 'South', 'flag')], 'N-I N-I S-I S-I N-E S-E I-E');

/* --------------------------------- rainbow -------------------------------- */
const rainbowSimple = graph(
  [N('A', 180, 150, 'Red Hill'), N('B', 420, 110, 'Blue Bay'), N('C', 620, 240, 'Gold Gate'), N('D', 420, 390, 'Mint Moor'), N('E', 200, 370, 'Lilac Lake')],
  'A-B B-C C-D D-E E-A B-D',
);
const rainbowColours: Record<string, number> = { A: 0, B: 1, C: 0, D: 2, E: 1 };
const triangle = graph([N('A', 400, 90, 'Top'), N('B', 220, 380, 'Left'), N('C', 580, 380, 'Right')], 'A-B B-C C-A');

/* ---------------------------------- forest -------------------------------- */
const forestPaths = graph(
  [N('S', 100, 250, 'Camp', 'tent'), N('A', 290, 110, 'Oak', 'pine'), N('B', 290, 390, 'Pond', 'water'), N('C', 500, 250, 'Rock', 'mountain'), N('T', 700, 250, 'Treasure', 'treasure')],
  'S-A:2 A-C:2 C-T:3 S-B:1 B-T:9 S-C:8',
);
const quick = shortestPath(forestPaths, 'S', 'T')!;
const layers = graph(
  [N('S', 400, 70, 'Start', 'tent'), N('A', 220, 200, 'A', 'pine'), N('B', 580, 200, 'B', 'pine'), N('C', 130, 360, 'C', 'pine'), N('D', 310, 360, 'D', 'pine'), N('E', 490, 360, 'E', 'pine'), N('F', 670, 360, 'F', 'pine')],
  'S-A S-B A-C A-D B-E B-F',
);
const bfsRes = bfs(layers, 'S');
const dfsRes = dfs(layers, 'S');
const layerColors = ['#7B4DFF', '#2F6BFF', '#22B573'];

/* ----------------------------------- city --------------------------------- */
const cityTree = graph(
  [N('A', 400, 80, 'Hub', 'server'), N('B', 220, 220, 'Bank', 'landmark'), N('C', 580, 220, 'Cafe', 'cafe'), N('D', 130, 390, 'Dock', 'anchor'), N('E', 310, 390, 'Gym', 'heart'), N('F', 580, 390, 'Mall', 'warehouse')],
  'A-B A-C B-D B-E C-F',
);
const cityWeighted = graph(
  [N('A', 140, 140, 'A', 'building'), N('B', 400, 80, 'B', 'building'), N('C', 660, 140, 'C', 'building'), N('D', 220, 390, 'D', 'building'), N('E', 580, 390, 'E', 'building')],
  'A-B:4 B-C:2 A-D:3 C-E:5 D-E:6 B-D:7 B-E:1',
);
const k = kruskal(cityWeighted);

/* ---------------------------------- arena --------------------------------- */
const pipes = graph(
  [N('S', 100, 250, 'Source', 'water'), N('A', 330, 110, 'A', 'power'), N('B', 330, 390, 'B', 'power'), N('T', 650, 250, 'Town', 'house')],
  'S-A:5 S-B:4 A-B:2 A-T:3 B-T:6',
  { directed: true },
);
const flow = maxFlow(pipes, 'S', 'T');
const hamDemo = graph([N('A', 200, 130, 'A', 'tower'), N('B', 600, 130, 'B', 'tower'), N('C', 600, 380, 'C', 'tower'), N('D', 200, 380, 'D', 'tower'), N('E', 400, 255, 'E', 'crown')], 'A-B B-C C-D D-A A-E C-E');

export const LESSONS: Record<WorldId, LessonSlide[]> = {
  village: [
    {
      title: 'What is a graph?',
      body: 'A graph is made of dots and lines. The dots are called **vertices** (or nodes) and the lines are called **edges**. Here the vertices are places and the edges are roads.',
      graph: villageBasic,
    },
    {
      title: 'Degree: count the roads',
      body: 'The **degree** of a vertex is how many edges touch it. Tap any place to light up its roads and see its degree. The vertices it touches are its **neighbours**.',
      graph: villageBasic,
      interaction: 'degree',
    },
    {
      title: 'Connected or not?',
      body: `A graph is **connected** when you can travel from any vertex to any other. This one is not: it falls into ${splitComps.length} separate groups called **components**. Gus is all alone — an **isolated** vertex.`,
      graph: villageSplit,
      nodeVisuals: Object.fromEntries(splitComps.flatMap((c, i) => c.map((id) => [id, { fill: compColors[i % 3], badge: i + 1 }]))),
    },
    {
      title: 'Arrows and numbers',
      body: 'Edges can be one-way arrows — that is a **directed** graph. Edges can also carry numbers called **weights**, like minutes or distance. You will meet both on your quest!',
      graph: villageArrows,
    },
  ],
  islands: [
    {
      title: 'Every bridge, once',
      body: 'An **Euler path** walks across every edge exactly once. Watch the explorer cross all six bridges without repeating one — and end back home, which makes it an **Euler circuit**.',
      graph: islandWalk,
      walk: islandTrailNodes,
      walkEdges: islandTrail,
    },
    {
      title: 'The odd-island rule',
      body: `Count the bridges at each island. Whenever you pass through an island you use one bridge in and one out — so only the start and finish may be **odd**. Here ${oddInfo.oddVertices.length} islands are odd, so an Euler path exists and must start at one of them.`,
      graph: oddDemo,
      nodeVisuals: degreeBadges(oddDemo, true),
    },
    {
      title: 'Königsberg, 1736',
      body: 'The city of Königsberg had 7 bridges. All four land masses have an odd number of bridges, so Leonhard Euler proved the walk is **impossible**. That proof started graph theory!',
      graph: konig,
      nodeVisuals: degreeBadges(konig, true),
    },
  ],
  rainbow: [
    {
      title: 'Neighbours must differ',
      body: '**Graph colouring** gives each vertex a colour so that no edge joins two vertices of the same colour. Every colour also has a shape, so you never need to rely on colour alone.',
      graph: rainbowSimple,
      nodeVisuals: Object.fromEntries(Object.entries(rainbowColours).map(([id, c]) => [id, { fill: PALETTE[c].hex, symbol: c }])),
    },
    {
      title: 'Maps are graphs too',
      body: 'Turn each region of a map into a vertex, and join two vertices whenever their regions share a border. Colouring the map is exactly colouring this graph. Try the "Show as graph" button in the puzzles!',
      graph: rainbowSimple,
    },
    {
      title: 'How few colours?',
      body: 'Three vertices that all touch each other need 3 colours. The fewest colours a graph needs is its **chromatic number**. The Four Colour Theorem says any flat map needs at most 4!',
      graph: triangle,
      nodeVisuals: { A: { fill: PALETTE[0].hex, symbol: 0 }, B: { fill: PALETTE[1].hex, symbol: 1 }, C: { fill: PALETTE[2].hex, symbol: 2 } },
    },
  ],
  forest: [
    {
      title: 'Paths and weights',
      body: `A **path** hops along edges from vertex to vertex. When edges have weights, the **shortest** path has the smallest total. Here the quickest route takes ${quick.distance} minutes — even though Camp → Rock looks like a shortcut (8 minutes!).`,
      graph: forestPaths,
      walk: quick.nodes,
      walkEdges: quick.edges,
    },
    {
      title: 'BFS: explore in ripples',
      body: '**Breadth-first search** visits the start, then everything 1 step away, then everything 2 steps away… like ripples in a pond. It uses a **queue**. The numbers show the visit order.',
      graph: layers,
      nodeVisuals: Object.fromEntries(bfsRes.order.map((id, i) => [id, { badge: i + 1, fill: layerColors[bfsRes.distance.get(id)!] }])),
    },
    {
      title: 'DFS: dive deep first',
      body: '**Depth-first search** follows one trail as deep as it can, then backtracks to try the next. It uses a **stack**. Compare the visit order with BFS!',
      graph: layers,
      nodeVisuals: Object.fromEntries(dfsRes.order.map((id, i) => [id, { badge: i + 1 }])),
    },
  ],
  city: [
    {
      title: 'Trees have no loops',
      body: 'A **tree** is a connected graph with no cycles. A tree with n vertices always has exactly n − 1 edges: this one has 6 buildings and 5 cables.',
      graph: cityTree,
    },
    {
      title: "Kruskal's cheapest network",
      body: `To connect everything as cheaply as possible, take the cheapest edge, then the next cheapest, skipping any edge that would make a loop. The result is a **minimum spanning tree** — here it costs ${k.totalWeight}. The badges show the order Kruskal picked the edges.`,
      graph: cityWeighted,
      edgeVisuals: Object.fromEntries([
        ...cityWeighted.edges.map((e) => [e.id, { tone: 'muted' as const }]),
        ...k.edges.map((id, i) => [id, { tone: 'active' as const, badge: i + 1 }]),
      ]),
    },
  ],
  arena: [
    {
      title: 'Euler vs Hamilton',
      body: 'An Euler path uses every **edge** once. A **Hamiltonian** path visits every **vertex** once — and may skip edges. There is no easy rule for Hamiltonian paths, so you must explore!',
      graph: hamDemo,
      walk: ['E', 'A', 'B', 'C', 'D'],
    },
    {
      title: 'Network flow',
      body: `Pipes carry at most their capacity. The most water that can reach the Town is ${flow.value} litres per second — exactly the capacity of the narrowest "cut" (highlighted).`,
      graph: pipes,
      edgeVisuals: Object.fromEntries(flow.cutEdges.map((id) => [id, { tone: 'cycle' as const }])),
    },
  ],
};
