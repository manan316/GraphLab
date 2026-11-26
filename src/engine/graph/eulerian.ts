/**
 * Eulerian trails and circuits.
 *
 * An Euler PATH (trail) uses every edge exactly once. An Euler CIRCUIT is an
 * Euler path that ends where it started.
 *
 * Euler's theorem (1736, the Seven Bridges of Königsberg) for UNDIRECTED graphs:
 *   1. All vertices that touch an edge must be in ONE connected component.
 *   2. Count the vertices with odd degree:
 *        0 odd vertices  → an Euler circuit exists (start anywhere),
 *        2 odd vertices  → an Euler path exists, starting at one odd vertex
 *                          and ending at the other,
 *        otherwise       → impossible.
 *   (The number of odd vertices is always even — the "handshake lemma".)
 *
 * For DIRECTED graphs the rule uses in- and out-degrees:
 *   circuit: in = out for every vertex;
 *   path:    one vertex has out − in = 1 (start), one has in − out = 1 (end),
 *            all others balanced.
 */
import { adjacencyList, asUndirected, degreeMap, inDegree, outDegree } from './graphUtils';
import { reachableFrom } from './connectedComponents';
import type { EdgeId, Graph, NodeId } from './types';

export type EulerKind = 'circuit' | 'path' | 'none';

export interface EulerAnalysis {
  kind: EulerKind;
  /** Vertices with an odd number of edges (undirected) or unbalanced (directed). */
  oddVertices: NodeId[];
  /** Are all edges in a single connected piece? */
  edgesConnected: boolean;
  /** Where a valid Euler trail may start. */
  startVertices: NodeId[];
  /** Child-friendly explanation of the verdict. */
  reason: string;
}

/** True when every vertex with at least one edge lies in one (weak) component. */
function edgesAreConnected(g: Graph): boolean {
  const und = asUndirected(g);
  const touched = g.nodes.filter((n) => g.edges.some((e) => e.from === n.id || e.to === n.id)).map((n) => n.id);
  if (touched.length === 0) return true;
  const reach = reachableFrom(und, touched[0]);
  return touched.every((id) => reach.has(id));
}

export function analyzeEuler(g: Graph): EulerAnalysis {
  const label = (id: NodeId) => g.nodes.find((n) => n.id === id)?.label ?? id;
  const edgesConnected = edgesAreConnected(g);
  const allIds = g.nodes.map((n) => n.id);

  if (g.edges.length === 0) {
    return { kind: 'circuit', oddVertices: [], edgesConnected: true, startVertices: allIds, reason: 'There are no edges to walk along.' };
  }
  if (!edgesConnected) {
    return {
      kind: 'none',
      oddVertices: [],
      edgesConnected,
      startVertices: [],
      reason: 'The edges are split into separate groups, so no single walk can reach them all.',
    };
  }

  if (g.directed) {
    const starts: NodeId[] = [];
    const ends: NodeId[] = [];
    const unbalanced: NodeId[] = [];
    for (const id of allIds) {
      const diff = outDegree(g, id) - inDegree(g, id);
      if (diff === 1) starts.push(id);
      else if (diff === -1) ends.push(id);
      if (diff !== 0) unbalanced.push(id);
    }
    const others = unbalanced.filter((id) => !starts.includes(id) && !ends.includes(id));
    if (unbalanced.length === 0) {
      const touched = allIds.filter((id) => g.edges.some((e) => e.from === id || e.to === id));
      return { kind: 'circuit', oddVertices: [], edgesConnected, startVertices: touched, reason: 'Every place has as many arrows in as out, so you can loop back home.' };
    }
    if (starts.length === 1 && ends.length === 1 && others.length === 0) {
      return {
        kind: 'path',
        oddVertices: unbalanced,
        edgesConnected,
        startVertices: starts,
        reason: `Start at ${label(starts[0])} (one extra arrow out) and finish at ${label(ends[0])} (one extra arrow in).`,
      };
    }
    return {
      kind: 'none',
      oddVertices: unbalanced,
      edgesConnected,
      startVertices: [],
      reason: `${unbalanced.length} places have unequal arrows in and out — too many for one trail.`,
    };
  }

  const deg = degreeMap(g);
  const odd = allIds.filter((id) => deg[id] % 2 === 1);
  if (odd.length === 0) {
    const touched = allIds.filter((id) => deg[id] > 0);
    return { kind: 'circuit', oddVertices: [], edgesConnected, startVertices: touched, reason: 'Every vertex has an even degree, so you can cross every edge and return to your start.' };
  }
  if (odd.length === 2) {
    return {
      kind: 'path',
      oddVertices: odd,
      edgesConnected,
      startVertices: odd,
      reason: `Exactly two vertices (${label(odd[0])} and ${label(odd[1])}) have an odd degree. Start at one and you will finish at the other.`,
    };
  }
  return {
    kind: 'none',
    oddVertices: odd,
    edgesConnected,
    startVertices: [],
    reason: `${odd.length} vertices have an odd degree (${odd.map((id) => `${label(id)}: ${deg[id]}`).join(', ')}). An Euler path allows at most 2.`,
  };
}

/**
 * Hierholzer's algorithm: builds an Euler trail in O(E).
 * Walk until stuck, then back up and splice in detours from vertices that
 * still have unused edges. Returns the edge ids in walking order, or null.
 */
export function findEulerTrail(g: Graph, start?: NodeId): EdgeId[] | null {
  const analysis = analyzeEuler(g);
  if (analysis.kind === 'none') return null;
  if (g.edges.length === 0) return [];
  let s = start ?? analysis.startVertices[0];
  if (start && !analysis.startVertices.includes(start)) return null;
  if (s === undefined) s = g.edges[0].from;

  const adj = adjacencyList(g);
  const used = new Set<EdgeId>();
  const pointer = new Map<NodeId, number>();
  const stack: { node: NodeId; edge: EdgeId | null }[] = [{ node: s, edge: null }];
  const trail: EdgeId[] = [];

  while (stack.length) {
    const top = stack[stack.length - 1];
    const list = adj.get(top.node) ?? [];
    let i = pointer.get(top.node) ?? 0;
    while (i < list.length && used.has(list[i].edgeId)) i++;
    pointer.set(top.node, i);
    if (i < list.length) {
      used.add(list[i].edgeId);
      stack.push({ node: list[i].node, edge: list[i].edgeId });
    } else {
      stack.pop();
      if (top.edge !== null) trail.push(top.edge);
    }
  }
  trail.reverse();
  return trail.length === g.edges.length ? trail : null;
}

export interface TrailCheck {
  valid: boolean;
  complete: boolean;
  /** The vertex the walker is standing on after the trail. */
  end: NodeId;
  /** Vertex sequence visited. */
  nodes: NodeId[];
  reason?: 'not-incident' | 'reused-edge' | 'unknown-edge' | 'wrong-direction';
}

/**
 * Validates a walk given as a start vertex plus a sequence of edges:
 * each edge must touch the current vertex (and point away from it in a
 * directed graph) and may be used only once.
 */
export function checkEulerTrail(g: Graph, start: NodeId, edgeSeq: EdgeId[]): TrailCheck {
  const used = new Set<EdgeId>();
  const nodes: NodeId[] = [start];
  let cur = start;
  for (const id of edgeSeq) {
    const e = g.edges.find((x) => x.id === id);
    if (!e) return { valid: false, complete: false, end: cur, nodes, reason: 'unknown-edge' };
    if (used.has(id)) return { valid: false, complete: false, end: cur, nodes, reason: 'reused-edge' };
    let next: NodeId;
    if (e.from === cur) next = e.to;
    else if (!g.directed && e.to === cur) next = e.from;
    else return { valid: false, complete: false, end: cur, nodes, reason: g.directed && e.to === cur ? 'wrong-direction' : 'not-incident' };
    used.add(id);
    cur = next;
    nodes.push(cur);
  }
  return { valid: true, complete: used.size === g.edges.length, end: cur, nodes };
}

/** Unused edges leaving `node` that the walker could take next. */
export function availableTrailEdges(g: Graph, node: NodeId, usedEdges: EdgeId[]): EdgeId[] {
  const used = new Set(usedEdges);
  return g.edges
    .filter((e) => !used.has(e.id) && (e.from === node || (!g.directed && e.to === node)))
    .map((e) => e.id);
}
