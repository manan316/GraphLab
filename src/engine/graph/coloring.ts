/**
 * Graph colouring.
 *
 * A (proper) vertex colouring gives every vertex a colour so that no edge
 * joins two vertices of the same colour. The smallest number of colours that
 * works is the CHROMATIC NUMBER χ(G).
 *
 * Map colouring is the same problem: each region is a vertex and two regions
 * sharing a border are joined by an edge. The Four Colour Theorem says every
 * flat (planar) map needs at most 4 colours.
 *
 * Arrow direction does not matter for colouring.
 */
import { adjacencyList, asUndirected, degreeMap } from './graphUtils';
import type { EdgeId, Graph, NodeId } from './types';

export type Coloring = Record<NodeId, number | undefined>;

export interface ColoringCheck {
  /** Every vertex coloured and no conflicts. */
  valid: boolean;
  complete: boolean;
  /** Edges whose two ends share a colour. */
  conflicts: EdgeId[];
  uncolored: NodeId[];
  colorsUsed: number;
}

export function validateColoring(g: Graph, coloring: Coloring): ColoringCheck {
  const conflicts = g.edges
    .filter((e) => e.from !== e.to && coloring[e.from] !== undefined && coloring[e.from] === coloring[e.to])
    .map((e) => e.id);
  const uncolored = g.nodes.filter((n) => coloring[n.id] === undefined).map((n) => n.id);
  const colorsUsed = new Set(g.nodes.map((n) => coloring[n.id]).filter((c) => c !== undefined)).size;
  return { valid: conflicts.length === 0 && uncolored.length === 0, complete: uncolored.length === 0, conflicts, uncolored, colorsUsed };
}

/**
 * Welsh–Powell greedy colouring: colour vertices from highest degree to
 * lowest, giving each the smallest colour not used by a neighbour.
 * Fast and usually good — but not always optimal.
 */
export function greedyColoring(g: Graph): Record<NodeId, number> {
  const und = asUndirected(g);
  const adj = adjacencyList(und);
  const deg = degreeMap(und);
  const order = [...g.nodes].sort((a, b) => deg[b.id] - deg[a.id]).map((n) => n.id);
  const colour: Record<NodeId, number> = {};
  for (const v of order) {
    const taken = new Set((adj.get(v) ?? []).map((a) => colour[a.node]).filter((c) => c !== undefined));
    let c = 0;
    while (taken.has(c)) c++;
    colour[v] = c;
  }
  return colour;
}

/**
 * Exact k-colouring by backtracking. Tries colours for vertices one by one
 * (most-constrained first) and undoes a choice when it leads to a dead end.
 * Exponential in the worst case, but instant for puzzle-sized graphs.
 */
export function findColoring(g: Graph, k: number): Record<NodeId, number> | null {
  const und = asUndirected(g);
  const adj = adjacencyList(und);
  if (und.edges.some((e) => e.from === e.to)) return null; // a self-loop can never be coloured
  const deg = degreeMap(und);
  const order = [...g.nodes].sort((a, b) => deg[b.id] - deg[a.id]).map((n) => n.id);
  const colour: Record<NodeId, number> = {};

  const place = (i: number): boolean => {
    if (i === order.length) return true;
    const v = order[i];
    const taken = new Set((adj.get(v) ?? []).map((a) => colour[a.node]).filter((c) => c !== undefined));
    for (let c = 0; c < k; c++) {
      if (taken.has(c)) continue;
      colour[v] = c;
      if (place(i + 1)) return true;
      delete colour[v];
    }
    return false;
  };
  return place(0) ? { ...colour } : null;
}

/** Chromatic number χ(G): the fewest colours that can properly colour G. */
export function chromaticNumber(g: Graph): number {
  if (g.nodes.length === 0) return 0;
  const hasEdges = g.edges.some((e) => e.from !== e.to);
  if (!hasEdges) return 1;
  for (let k = 2; k <= g.nodes.length; k++) {
    if (findColoring(g, k)) return k;
  }
  return g.nodes.length;
}

/** A graph is bipartite exactly when it can be 2-coloured. */
export function isBipartite(g: Graph): boolean {
  return findColoring(g, 2) !== null || g.edges.length === 0;
}

/**
 * Largest clique (group of vertices that are ALL joined to each other).
 * A clique of size k forces at least k colours — handy for explaining
 * why a puzzle is impossible.
 */
export function maxClique(g: Graph): NodeId[] {
  const und = asUndirected(g);
  const adj = adjacencyList(und);
  const nbr = new Map<NodeId, Set<NodeId>>();
  for (const n of g.nodes) nbr.set(n.id, new Set((adj.get(n.id) ?? []).map((a) => a.node)));
  let best: NodeId[] = [];
  const ids = g.nodes.map((n) => n.id);
  const grow = (clique: NodeId[], candidates: NodeId[]) => {
    if (clique.length > best.length) best = [...clique];
    candidates.forEach((v, i) => {
      if (clique.length + (candidates.length - i) <= best.length) return;
      grow([...clique, v], candidates.slice(i + 1).filter((w) => nbr.get(v)!.has(w)));
    });
  };
  grow([], ids);
  return best;
}
