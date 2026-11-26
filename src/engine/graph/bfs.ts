/**
 * Breadth-First Search (BFS).
 *
 * BFS explores a graph in "ripples": first the start vertex, then all of its
 * neighbours, then all of their unvisited neighbours, and so on. It uses a
 * FIFO queue. Because it visits vertices in order of distance (number of
 * edges) from the start, BFS finds shortest paths in UNWEIGHTED graphs.
 *
 * Time complexity: O(V + E).
 */
import { adjacencyList } from './graphUtils';
import type { EdgeId, Graph, NodeId } from './types';

export interface BfsResult {
  /** Visit order. */
  order: NodeId[];
  /** Number of edges from the start to each reached vertex. */
  distance: Map<NodeId, number>;
  /** BFS tree: parent of each vertex (null for the start). */
  parent: Map<NodeId, { node: NodeId; edgeId: EdgeId } | null>;
  /** Vertices grouped by distance: layers[0] = [start], layers[1] = neighbours … */
  layers: NodeId[][];
}

export function bfs(g: Graph, start: NodeId): BfsResult {
  const adj = adjacencyList(g);
  const order: NodeId[] = [];
  const distance = new Map<NodeId, number>();
  const parent: BfsResult['parent'] = new Map();
  const layers: NodeId[][] = [];
  if (!adj.has(start)) return { order, distance, parent, layers };

  const queue: NodeId[] = [start];
  distance.set(start, 0);
  parent.set(start, null);

  while (queue.length > 0) {
    const u = queue.shift()!; // dequeue the oldest discovered vertex
    order.push(u);
    const d = distance.get(u)!;
    (layers[d] ??= []).push(u);
    for (const { node: v, edgeId } of adj.get(u) ?? []) {
      if (!distance.has(v)) {
        // v is discovered for the first time: one edge further than u
        distance.set(v, d + 1);
        parent.set(v, { node: u, edgeId });
        queue.push(v);
      }
    }
  }
  return { order, distance, parent, layers };
}

/** Rebuilds the path start → target from a parent map. */
export function pathFromParents(
  parent: Map<NodeId, { node: NodeId; edgeId: EdgeId } | null>,
  target: NodeId,
): { nodes: NodeId[]; edges: EdgeId[] } | null {
  if (!parent.has(target)) return null;
  const nodes: NodeId[] = [];
  const edges: EdgeId[] = [];
  let cur: NodeId | undefined = target;
  while (cur !== undefined) {
    nodes.push(cur);
    const p = parent.get(cur);
    if (!p) break;
    edges.push(p.edgeId);
    cur = p.node;
  }
  return { nodes: nodes.reverse(), edges: edges.reverse() };
}

/** Shortest path by number of edges (unweighted). Returns null if unreachable. */
export function bfsShortestPath(g: Graph, start: NodeId, target: NodeId) {
  const { parent } = bfs(g, start);
  return pathFromParents(parent, target);
}

/**
 * BFS allows neighbours to be explored in any order, so a graph can have many
 * valid BFS visit orders. Given a partial order (prefix), this returns the set
 * of vertices that may legally be visited next, plus the current queue.
 *
 * Reasoning: vertices are visited in the order they are discovered. The vertex
 * currently being expanded is the earliest visited vertex that still has
 * unvisited neighbours — the next vertex must be one of those neighbours.
 */
export function nextBfsCandidates(g: Graph, start: NodeId, prefix: NodeId[]): { candidates: NodeId[]; queue: NodeId[] } {
  const adj = adjacencyList(g);
  if (prefix.length === 0) return { candidates: [start], queue: [] };
  const visited = new Set(prefix);
  for (let i = 0; i < prefix.length; i++) {
    const unvisited = [...new Set((adj.get(prefix[i]) ?? []).map((a) => a.node))].filter((v) => !visited.has(v));
    if (unvisited.length > 0) return { candidates: unvisited, queue: prefix.slice(i) };
  }
  return { candidates: [], queue: [] };
}

/** True when `order` is a complete, valid BFS order starting at `start`. */
export function isValidBfsOrder(g: Graph, start: NodeId, order: NodeId[]): boolean {
  if (order[0] !== start) return false;
  if (new Set(order).size !== order.length) return false;
  for (let i = 1; i < order.length; i++) {
    if (!nextBfsCandidates(g, start, order.slice(0, i)).candidates.includes(order[i])) return false;
  }
  // Complete only when nothing reachable remains.
  return nextBfsCandidates(g, start, order).candidates.length === 0;
}
