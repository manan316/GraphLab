import { describe, expect, it } from 'vitest';
import {
  addEdge,
  addNode,
  analyzeEuler,
  bfs,
  bfsShortestPath,
  checkEulerTrail,
  checkWalk,
  chromaticNumber,
  connectedComponents,
  createGraph,
  degree,
  degreeMap,
  dfs,
  dijkstra,
  findColoring,
  findCycle,
  findEulerTrail,
  findHamiltonian,
  greedyColoring,
  hasCycle,
  isBipartite,
  isConnected,
  isHamiltonian,
  isMinimumSpanningTree,
  isSimpleCycle,
  isStronglyConnected,
  isTree,
  isValidBfsOrder,
  isValidDfsOrder,
  kruskal,
  maxClique,
  maxFlow,
  neighbors,
  nextBfsCandidates,
  nextDfsCandidates,
  prim,
  reachableFrom,
  removeEdge,
  removeNode,
  shortestPath,
  validateColoring,
  validateSpanningTree,
  verticesThatReach,
  type Graph,
} from './index';

/** Tiny builder: g('A B C', 'A-B B-C:4', directed?) */
function g(nodes: string, edges: string, directed = false): Graph {
  const ns = nodes.split(/\s+/).filter(Boolean).map((id) => ({ id, label: id }));
  const counts: Record<string, number> = {};
  const es = edges
    .split(/[\s,]+/)
    .filter(Boolean)
    .map((tok) => {
      const [pair, w] = tok.split(':');
      const [from, to] = pair.split(directed ? '>' : '-');
      const key = `${from}-${to}`;
      counts[key] = (counts[key] ?? 0) + 1;
      return { id: counts[key] > 1 ? `${key}#${counts[key]}` : key, from, to, ...(w ? { weight: Number(w) } : {}) };
    });
  return createGraph(ns, es, directed);
}

const konigsberg = () => g('N S I E', 'N-I N-I S-I S-I N-E S-E I-E');

describe('graph utilities', () => {
  it('inserts and deletes vertices and edges immutably', () => {
    const a = g('A B', '');
    const b = addNode(a, { id: 'C' });
    const c = addEdge(b, { id: 'A-C', from: 'A', to: 'C' });
    expect(a.nodes).toHaveLength(2);
    expect(c.edges).toHaveLength(1);
    expect(removeNode(c, 'C').edges).toHaveLength(0);
    expect(removeEdge(c, 'A-C').edges).toHaveLength(0);
  });

  it('rejects self-loops and duplicate edges unless allowed', () => {
    const a = g('A B', 'A-B');
    expect(addEdge(a, { id: 'x', from: 'A', to: 'A' }).edges).toHaveLength(1);
    expect(addEdge(a, { id: 'y', from: 'B', to: 'A' }).edges).toHaveLength(1);
    expect(addEdge(a, { id: 'z', from: 'B', to: 'A' }, { allowParallel: true }).edges).toHaveLength(2);
  });

  it('computes degrees and neighbours', () => {
    const star = g('C A B D', 'C-A C-B C-D');
    expect(degree(star, 'C')).toBe(3);
    expect(degreeMap(star)).toEqual({ C: 3, A: 1, B: 1, D: 1 });
    expect(neighbors(star, 'C')).toEqual(['A', 'B', 'D']);
    // handshake lemma: sum of degrees = 2 × edges
    const k = konigsberg();
    const sum = Object.values(degreeMap(k)).reduce((s, d) => s + d, 0);
    expect(sum).toBe(2 * k.edges.length);
  });

  it('respects arrow direction for neighbours and walks', () => {
    const d = g('A B C', 'A>B B>C', true);
    expect(neighbors(d, 'A')).toEqual(['B']);
    expect(neighbors(d, 'B')).toEqual(['C']);
    expect(checkWalk(d, ['A', 'B', 'C']).valid).toBe(true);
    expect(checkWalk(d, ['C', 'B']).valid).toBe(false);
  });
});

describe('connectivity', () => {
  it('finds connected components including isolated vertices', () => {
    const x = g('A B C D E F', 'A-B B-C D-E');
    const comps = connectedComponents(x);
    expect(comps).toHaveLength(3);
    expect(comps[0]).toEqual(['A', 'B', 'C']);
    expect(isConnected(x)).toBe(false);
    expect(isConnected(g('A B', 'A-B'))).toBe(true);
    expect(isConnected(g('A', ''))).toBe(true);
  });

  it('handles directed reachability and strong connectivity', () => {
    const d = g('A B C D', 'A>B B>C C>A D>A', true);
    expect([...reachableFrom(d, 'A')].sort()).toEqual(['A', 'B', 'C']);
    expect(verticesThatReach(d, 'A').sort()).toEqual(['B', 'C', 'D']);
    expect(isStronglyConnected(d)).toBe(false);
    expect(isStronglyConnected(g('A B C', 'A>B B>C C>A', true))).toBe(true);
    // weak connectivity ignores arrows
    expect(connectedComponents(d)).toHaveLength(1);
  });
});

describe('cycle detection', () => {
  it('detects cycles in undirected graphs and returns a real cycle', () => {
    const square = g('A B C D E', 'A-B B-C C-D D-A D-E');
    const c = findCycle(square)!;
    expect(c).not.toBeNull();
    expect(c.nodes.sort()).toEqual(['A', 'B', 'C', 'D']);
    expect(c.edges).toHaveLength(4);
    expect(hasCycle(g('A B C D', 'A-B B-C C-D'))).toBe(false);
  });

  it('treats two parallel edges as a cycle', () => {
    expect(hasCycle(g('A B', 'A-B A-B'))).toBe(true);
  });

  it('detects directed cycles only when arrows loop', () => {
    expect(hasCycle(g('A B C', 'A>B B>C A>C', true))).toBe(false);
    const c = findCycle(g('A B C', 'A>B B>C C>A', true))!;
    expect(c.nodes).toHaveLength(3);
    expect(isSimpleCycle(g('A B C', 'A>B B>C C>A', true), [...c.nodes, c.nodes[0]])).toBe(true);
  });

  it('validates simple cycles', () => {
    const tri = g('A B C D', 'A-B B-C C-A C-D');
    expect(isSimpleCycle(tri, ['A', 'B', 'C', 'A'])).toBe(true);
    expect(isSimpleCycle(tri, ['A', 'B', 'A'])).toBe(false); // reuses edge
    expect(isSimpleCycle(tri, ['A', 'B', 'C'])).toBe(false); // not closed
    expect(isSimpleCycle(tri, ['C', 'D', 'C'])).toBe(false);
  });
});

describe('BFS and DFS', () => {
  const tree = g('S A B C D E', 'S-A S-B A-C A-D B-E');

  it('BFS visits level by level and computes edge distances', () => {
    const r = bfs(tree, 'S');
    expect(r.order).toEqual(['S', 'A', 'B', 'C', 'D', 'E']);
    expect(r.layers).toEqual([['S'], ['A', 'B'], ['C', 'D', 'E']]);
    expect(r.distance.get('E')).toBe(2);
    expect(bfsShortestPath(tree, 'C', 'E')!.nodes).toEqual(['C', 'A', 'S', 'B', 'E']);
  });

  it('DFS goes deep before backtracking', () => {
    expect(dfs(tree, 'S').order).toEqual(['S', 'A', 'C', 'D', 'B', 'E']);
  });

  it('accepts every valid BFS order and rejects invalid ones', () => {
    expect(isValidBfsOrder(tree, 'S', ['S', 'B', 'A', 'E', 'C', 'D'])).toBe(true);
    expect(isValidBfsOrder(tree, 'S', ['S', 'A', 'C', 'B', 'D', 'E'])).toBe(false);
    expect(isValidBfsOrder(tree, 'S', ['S', 'A', 'B', 'C', 'D'])).toBe(false); // incomplete
    expect(nextBfsCandidates(tree, 'S', ['S', 'B']).candidates).toEqual(['A']);
  });

  it('accepts every valid DFS order and rejects invalid ones', () => {
    expect(isValidDfsOrder(tree, 'S', ['S', 'B', 'E', 'A', 'D', 'C'])).toBe(true);
    expect(isValidDfsOrder(tree, 'S', ['S', 'A', 'B', 'C', 'D', 'E'])).toBe(false);
    expect(nextDfsCandidates(tree, 'S', ['S', 'A', 'C']).candidates).toEqual(['D']);
    expect(nextDfsCandidates(tree, 'S', ['S', 'A', 'C', 'D']).candidates).toEqual(['B']);
  });
});

describe("Dijkstra's shortest path", () => {
  it('prefers lower total weight over fewer edges', () => {
    const x = g('S A B T', 'S-T:10 S-A:2 A-B:2 B-T:2');
    const p = shortestPath(x, 'S', 'T')!;
    expect(p.distance).toBe(6);
    expect(p.nodes).toEqual(['S', 'A', 'B', 'T']);
    // BFS would pick the single edge
    expect(bfsShortestPath(x, 'S', 'T')!.nodes).toEqual(['S', 'T']);
  });

  it('works on directed graphs and reports unreachable vertices', () => {
    const d = g('A B C', 'A>B:1 B>C:1', true);
    expect(shortestPath(d, 'A', 'C')!.distance).toBe(2);
    expect(shortestPath(d, 'C', 'A')).toBeNull();
    expect(dijkstra(d, 'C').dist.has('A')).toBe(false);
  });

  it('rejects negative weights', () => {
    expect(() => dijkstra(g('A B', 'A-B:-1'), 'A')).toThrow();
  });
});

describe('Euler paths and circuits', () => {
  it('Königsberg has four odd vertices, so no Euler path', () => {
    const a = analyzeEuler(konigsberg());
    expect(a.kind).toBe('none');
    expect(a.oddVertices.sort()).toEqual(['E', 'I', 'N', 'S']);
    expect(findEulerTrail(konigsberg())).toBeNull();
  });

  it('two odd vertices give an Euler path that starts at one of them', () => {
    const x = g('A B C D', 'A-B B-C C-A C-D');
    const a = analyzeEuler(x);
    expect(a.kind).toBe('path');
    expect(a.startVertices.sort()).toEqual(['C', 'D']);
    const trail = findEulerTrail(x)!;
    const check = checkEulerTrail(x, a.startVertices[0], trail);
    expect(check.valid && check.complete).toBe(true);
  });

  it('all-even degrees give an Euler circuit, also on multigraphs', () => {
    const bowtie = g('A B C D E', 'A-B B-C C-A C-D D-E E-C');
    expect(analyzeEuler(bowtie).kind).toBe('circuit');
    const t = findEulerTrail(bowtie, 'C')!;
    const check = checkEulerTrail(bowtie, 'C', t);
    expect(check.complete && check.end === 'C').toBe(true);
    const doubled = g('A B', 'A-B A-B');
    expect(analyzeEuler(doubled).kind).toBe('circuit');
  });

  it('disconnected edges make an Euler path impossible', () => {
    expect(analyzeEuler(g('A B C D', 'A-B C-D')).kind).toBe('none');
  });

  it('handles directed Euler rules', () => {
    expect(analyzeEuler(g('A B C', 'A>B B>C C>A', true)).kind).toBe('circuit');
    const p = analyzeEuler(g('A B C', 'A>B B>C', true));
    expect(p.kind).toBe('path');
    expect(p.startVertices).toEqual(['A']);
  });

  it('checks trails edge by edge', () => {
    const x = g('A B C', 'A-B B-C');
    expect(checkEulerTrail(x, 'A', ['A-B', 'A-B']).reason).toBe('reused-edge');
    expect(checkEulerTrail(x, 'A', ['B-C']).reason).toBe('not-incident');
    expect(checkEulerTrail(x, 'A', ['A-B']).complete).toBe(false);
  });
});

describe('graph colouring', () => {
  it('finds chromatic numbers of classic graphs', () => {
    expect(chromaticNumber(g('A B C D', 'A-B B-C C-D D-A'))).toBe(2); // even cycle
    expect(chromaticNumber(g('A B C D E', 'A-B B-C C-D D-E E-A'))).toBe(3); // odd cycle
    expect(chromaticNumber(g('A B C D', 'A-B A-C A-D B-C B-D C-D'))).toBe(4); // K4
    // wheel with 5 rim vertices needs 4, with 6 rim vertices needs 3
    expect(chromaticNumber(g('H 1 2 3 4 5', 'H-1 H-2 H-3 H-4 H-5 1-2 2-3 3-4 4-5 5-1'))).toBe(4);
    expect(chromaticNumber(g('H 1 2 3 4 5 6', 'H-1 H-2 H-3 H-4 H-5 H-6 1-2 2-3 3-4 4-5 5-6 6-1'))).toBe(3);
  });

  it('validates colourings and reports conflicts', () => {
    const tri = g('A B C', 'A-B B-C C-A');
    expect(validateColoring(tri, { A: 0, B: 1, C: 2 }).valid).toBe(true);
    const bad = validateColoring(tri, { A: 0, B: 0, C: 1 });
    expect(bad.valid).toBe(false);
    expect(bad.conflicts).toEqual(['A-B']);
    expect(validateColoring(tri, { A: 0, B: 1 }).uncolored).toEqual(['C']);
  });

  it('greedy and exact colourings are always proper', () => {
    const w = g('H 1 2 3 4 5', 'H-1 H-2 H-3 H-4 H-5 1-2 2-3 3-4 4-5 5-1');
    expect(validateColoring(w, greedyColoring(w)).valid).toBe(true);
    expect(findColoring(w, 3)).toBeNull();
    expect(validateColoring(w, findColoring(w, 4)!).valid).toBe(true);
  });

  it('finds cliques and bipartite graphs', () => {
    expect(maxClique(g('A B C D E', 'A-B A-C A-D B-C B-D C-D D-E')).sort()).toEqual(['A', 'B', 'C', 'D']);
    expect(isBipartite(g('A B C D', 'A-B B-C C-D'))).toBe(true);
    expect(isBipartite(g('A B C', 'A-B B-C C-A'))).toBe(false);
  });
});

describe('spanning trees', () => {
  const x = g('P A B C D', 'P-A:4 P-B:3 A-B:2 A-C:5 B-D:6 C-D:3 B-C:8');

  it("Kruskal's and Prim's algorithms agree on the MST weight", () => {
    const k = kruskal(x);
    expect(k.totalWeight).toBe(13);
    expect(k.edges.sort()).toEqual(['A-B', 'A-C', 'C-D', 'P-B'].sort());
    expect(prim(x).totalWeight).toBe(13);
    expect(prim(x, 'D').totalWeight).toBe(13);
  });

  it('validates spanning trees and minimality', () => {
    expect(validateSpanningTree(x, ['A-B', 'P-B', 'C-D', 'A-C']).isSpanningTree).toBe(true);
    expect(isMinimumSpanningTree(x, ['A-B', 'P-B', 'C-D', 'A-C'])).toBe(true);
    expect(isMinimumSpanningTree(x, ['A-B', 'P-B', 'C-D', 'B-D'])).toBe(false);
    const loop = validateSpanningTree(x, ['A-B', 'P-B', 'P-A', 'C-D']);
    expect(loop.hasCycle).toBe(true);
    expect(loop.isSpanningTree).toBe(false);
  });

  it('recognises trees', () => {
    expect(isTree(g('A B C', 'A-B B-C'))).toBe(true);
    expect(isTree(g('A B C', 'A-B B-C C-A'))).toBe(false);
    expect(isTree(g('A B C', 'A-B'))).toBe(false);
  });

  it('accepts any MST when weights tie', () => {
    const sq = g('A B C D', 'A-B:1 B-C:1 C-D:1 D-A:1');
    expect(isMinimumSpanningTree(sq, ['A-B', 'B-C', 'C-D'])).toBe(true);
    expect(isMinimumSpanningTree(sq, ['B-C', 'C-D', 'D-A'])).toBe(true);
  });
});

describe('Hamiltonian paths', () => {
  it('finds and validates Hamiltonian paths and cycles', () => {
    const sq = g('A B C D', 'A-B B-C C-D D-A');
    const c = findHamiltonian(sq, { cycle: true })!;
    expect(isHamiltonian(sq, c, true)).toBe(true);
    expect(isHamiltonian(sq, ['A', 'B', 'C', 'D'], false)).toBe(true);
    expect(isHamiltonian(sq, ['A', 'B', 'A', 'D'], false)).toBe(false);
    const star = g('C A B D', 'C-A C-B C-D');
    expect(findHamiltonian(star)).toBeNull();
  });
});

describe('maximum flow', () => {
  it('computes the classic CLRS network max flow of 23', () => {
    const net = g('s v1 v2 v3 v4 t', 's>v1:16 s>v2:13 v2>v1:4 v1>v3:12 v3>v2:9 v2>v4:14 v4>v3:7 v3>t:20 v4>t:4', true);
    const r = maxFlow(net, 's', 't');
    expect(r.value).toBe(23);
    const cutCapacity = r.cutEdges.reduce((sum, id) => sum + (net.edges.find((e) => e.id === id)!.weight ?? 1), 0);
    expect(cutCapacity).toBe(23); // max-flow = min-cut
  });
});
