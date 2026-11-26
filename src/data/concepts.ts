import type { ConceptId } from '../types/puzzle';

export interface ConceptInfo {
  id: ConceptId;
  name: string;
  /** One-sentence, child-friendly definition. */
  short: string;
}

export const CONCEPTS: Record<ConceptId, ConceptInfo> = {
  graphs: { id: 'graphs', name: 'Vertices & edges', short: 'A graph is a set of dots (vertices) joined by lines (edges).' },
  connectivity: { id: 'connectivity', name: 'Connected graphs', short: 'A graph is connected when every vertex can reach every other one.' },
  degree: { id: 'degree', name: 'Degree', short: 'The degree of a vertex is how many edges touch it.' },
  components: { id: 'components', name: 'Components', short: 'A component is a group of vertices that can reach each other.' },
  directed: { id: 'directed', name: 'Directed graphs', short: 'In a directed graph, edges are one-way arrows.' },
  paths: { id: 'paths', name: 'Paths', short: 'A path is a route that hops along edges from one vertex to another.' },
  'shortest-path': { id: 'shortest-path', name: 'Shortest paths', short: 'The shortest path is the route with the smallest total length.' },
  weighted: { id: 'weighted', name: 'Weighted edges', short: 'A weight is a number on an edge, like a distance, time or cost.' },
  cycles: { id: 'cycles', name: 'Cycles', short: 'A cycle is a path that loops back to where it started.' },
  euler: { id: 'euler', name: 'Euler paths', short: 'An Euler path uses every edge exactly once.' },
  coloring: { id: 'coloring', name: 'Graph colouring', short: 'Colour vertices so that neighbours never share a colour.' },
  trees: { id: 'trees', name: 'Trees', short: 'A tree is a connected graph with no cycles.' },
  mst: { id: 'mst', name: 'Minimum spanning trees', short: 'The cheapest set of edges that still connects everything.' },
  bfs: { id: 'bfs', name: 'Breadth-first search', short: 'BFS explores in ripples: all neighbours first, then theirs.' },
  dfs: { id: 'dfs', name: 'Depth-first search', short: 'DFS dives down one trail as far as it can, then backtracks.' },
  hamiltonian: { id: 'hamiltonian', name: 'Hamiltonian paths', short: 'A Hamiltonian path visits every vertex exactly once.' },
  flow: { id: 'flow', name: 'Network flow', short: 'How much can flow through a network of pipes at once?' },
};

export const CONCEPT_ORDER: ConceptId[] = [
  'graphs', 'connectivity', 'degree', 'components', 'directed', 'paths', 'shortest-path', 'weighted',
  'cycles', 'euler', 'coloring', 'trees', 'mst', 'bfs', 'dfs', 'hamiltonian', 'flow',
];
