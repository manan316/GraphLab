/**
 * Graph utility layer: creation, insertion, deletion, degrees, neighbours.
 *
 * All functions are pure — they never mutate their input and always return a
 * new graph. That makes them safe to use directly inside React state updates.
 */
import type { Adjacency, EdgeId, Graph, GraphEdge, GraphNode, NodeId } from './types';

/** Weight of an edge; unweighted edges count as 1. */
export const edgeWeight = (e: GraphEdge): number => (typeof e.weight === 'number' ? e.weight : 1);

export function createGraph<N extends GraphNode, E extends GraphEdge>(
  nodes: N[] = [],
  edges: E[] = [],
  directed = false,
): Graph<N, E> {
  return { nodes: [...nodes], edges: [...edges], directed };
}

export function hasNode(g: Graph, id: NodeId): boolean {
  return g.nodes.some((n) => n.id === id);
}

/** Vertex insertion. Adding an id that already exists leaves the graph unchanged. */
export function addNode<N extends GraphNode, E extends GraphEdge>(g: Graph<N, E>, node: N): Graph<N, E> {
  if (hasNode(g, node.id)) return g;
  return { ...g, nodes: [...g.nodes, node] };
}

/** Vertex deletion. Every edge touching the vertex is removed too. */
export function removeNode<N extends GraphNode, E extends GraphEdge>(g: Graph<N, E>, id: NodeId): Graph<N, E> {
  return {
    ...g,
    nodes: g.nodes.filter((n) => n.id !== id),
    edges: g.edges.filter((e) => e.from !== id && e.to !== id),
  };
}

/** All edges joining a and b. In a directed graph only arrows a → b count. */
export function edgesBetween(g: Graph, a: NodeId, b: NodeId): GraphEdge[] {
  return g.edges.filter((e) =>
    g.directed ? e.from === a && e.to === b : (e.from === a && e.to === b) || (e.from === b && e.to === a),
  );
}

export function hasEdge(g: Graph, a: NodeId, b: NodeId): boolean {
  return edgesBetween(g, a, b).length > 0;
}

export interface EdgeCheck {
  ok: boolean;
  reason?: 'self-loop' | 'duplicate' | 'missing-node';
}

/** Checks whether an edge may be inserted (used to give friendly feedback). */
export function canAddEdge(
  g: Graph,
  from: NodeId,
  to: NodeId,
  opts: { allowParallel?: boolean; allowSelfLoop?: boolean } = {},
): EdgeCheck {
  if (!hasNode(g, from) || !hasNode(g, to)) return { ok: false, reason: 'missing-node' };
  if (from === to && !opts.allowSelfLoop) return { ok: false, reason: 'self-loop' };
  if (!opts.allowParallel && hasEdge(g, from, to)) return { ok: false, reason: 'duplicate' };
  return { ok: true };
}

/** Edge insertion. Invalid edges (see canAddEdge) leave the graph unchanged. */
export function addEdge<N extends GraphNode, E extends GraphEdge>(
  g: Graph<N, E>,
  edge: E,
  opts: { allowParallel?: boolean; allowSelfLoop?: boolean } = {},
): Graph<N, E> {
  if (g.edges.some((e) => e.id === edge.id)) return g;
  if (!canAddEdge(g, edge.from, edge.to, opts).ok) return g;
  return { ...g, edges: [...g.edges, edge] };
}

/** Edge deletion by id. */
export function removeEdge<N extends GraphNode, E extends GraphEdge>(g: Graph<N, E>, edgeId: EdgeId): Graph<N, E> {
  return { ...g, edges: g.edges.filter((e) => e.id !== edgeId) };
}

/**
 * Degree of a vertex = number of edge-ends touching it.
 * For an undirected graph a self-loop adds 2. For a directed graph the degree
 * is in-degree + out-degree.
 */
export function degree(g: Graph, id: NodeId): number {
  let d = 0;
  for (const e of g.edges) {
    if (e.from === id) d++;
    if (e.to === id) d++;
  }
  return d;
}

export function inDegree(g: Graph, id: NodeId): number {
  return g.edges.filter((e) => e.to === id).length;
}

export function outDegree(g: Graph, id: NodeId): number {
  return g.edges.filter((e) => e.from === id).length;
}

/** Degree of every vertex, as a plain object. */
export function degreeMap(g: Graph): Record<NodeId, number> {
  const map: Record<NodeId, number> = {};
  for (const n of g.nodes) map[n.id] = 0;
  for (const e of g.edges) {
    map[e.from] = (map[e.from] ?? 0) + 1;
    map[e.to] = (map[e.to] ?? 0) + 1;
  }
  return map;
}

/**
 * Adjacency list: for every vertex, the vertices you can step to next.
 * Undirected edges appear in both lists; directed edges only in the list of
 * their tail (`from`). Neighbour order follows edge insertion order, which
 * keeps every algorithm deterministic.
 */
export function adjacencyList(g: Graph): Map<NodeId, Adjacency[]> {
  const adj = new Map<NodeId, Adjacency[]>();
  for (const n of g.nodes) adj.set(n.id, []);
  for (const e of g.edges) {
    const w = edgeWeight(e);
    adj.get(e.from)?.push({ node: e.to, edgeId: e.id, weight: w });
    if (!g.directed && e.from !== e.to) adj.get(e.to)?.push({ node: e.from, edgeId: e.id, weight: w });
  }
  return adj;
}

/** Undirected view of a graph (arrows forgotten). Used for weak connectivity and colouring. */
export function asUndirected<N extends GraphNode, E extends GraphEdge>(g: Graph<N, E>): Graph<N, E> {
  return g.directed ? { ...g, directed: false } : g;
}

/** Neighbours of a vertex (unique ids). For directed graphs: out-neighbours. */
export function neighbors(g: Graph, id: NodeId): NodeId[] {
  const seen = new Set<NodeId>();
  const out: NodeId[] = [];
  for (const a of adjacencyList(g).get(id) ?? []) {
    if (!seen.has(a.node)) {
      seen.add(a.node);
      out.push(a.node);
    }
  }
  return out;
}

export function isWeighted(g: Graph): boolean {
  return g.edges.some((e) => typeof e.weight === 'number' && e.weight !== 1);
}

export function totalWeight(edges: GraphEdge[]): number {
  return edges.reduce((sum, e) => sum + edgeWeight(e), 0);
}

export function edgeById(g: Graph, id: EdgeId): GraphEdge | undefined {
  return g.edges.find((e) => e.id === id);
}

/** The endpoint of `edge` that is not `node`. */
export function otherEnd(edge: GraphEdge, node: NodeId): NodeId {
  return edge.from === node ? edge.to : edge.from;
}

/** Vertices with degree 0 — they touch no edge at all. */
export function isolatedVertices(g: Graph): NodeId[] {
  const d = degreeMap(g);
  return g.nodes.filter((n) => d[n.id] === 0).map((n) => n.id);
}

export interface WalkCheck {
  valid: boolean;
  /** Edges used, one per step (the lightest one when there are parallel edges). */
  edges: EdgeId[];
  /** Total weight of the walk. */
  weight: number;
  /** Index of the first illegal step, when invalid. */
  badStep?: number;
}

/**
 * Validates a walk v0, v1, …, vk: every consecutive pair must be joined by an
 * edge (respecting arrow direction in directed graphs).
 */
export function checkWalk(g: Graph, walk: NodeId[]): WalkCheck {
  const edges: EdgeId[] = [];
  let weight = 0;
  for (let i = 0; i + 1 < walk.length; i++) {
    const options = edgesBetween(g, walk[i], walk[i + 1]);
    if (options.length === 0) return { valid: false, edges, weight, badStep: i };
    const best = options.reduce((a, b) => (edgeWeight(b) < edgeWeight(a) ? b : a));
    edges.push(best.id);
    weight += edgeWeight(best);
  }
  return { valid: true, edges, weight };
}
