/**
 * Dijkstra's shortest-path algorithm (non-negative edge weights).
 *
 * Idea: keep a "best distance so far" for every vertex. Repeatedly pick the
 * unfinished vertex with the smallest distance — that distance can never get
 * any smaller, so we lock it in — and try to improve its neighbours through it
 * ("relaxation").
 *
 * This is why the route with the FEWEST edges is not always the SHORTEST:
 * Dijkstra adds up the weights (minutes, metres, coins), not the edge count.
 *
 * This version uses a simple linear scan instead of a heap so that it is easy
 * to follow during a demonstration: O(V² + E), perfectly fast for puzzles.
 */
import { adjacencyList } from './graphUtils';
import type { EdgeId, Graph, NodeId } from './types';

export interface DijkstraResult {
  dist: Map<NodeId, number>;
  prev: Map<NodeId, { node: NodeId; edgeId: EdgeId } | null>;
  /** Order in which vertices were finalised (useful for animation). */
  settled: NodeId[];
}

export function dijkstra(g: Graph, source: NodeId): DijkstraResult {
  if (g.edges.some((e) => (e.weight ?? 1) < 0)) {
    throw new Error("Dijkstra's algorithm needs non-negative edge weights.");
  }
  const adj = adjacencyList(g);
  const dist = new Map<NodeId, number>();
  const prev: DijkstraResult['prev'] = new Map();
  const settled: NodeId[] = [];
  const done = new Set<NodeId>();
  if (!adj.has(source)) return { dist, prev, settled };

  for (const n of g.nodes) dist.set(n.id, Infinity);
  dist.set(source, 0);
  prev.set(source, null);

  while (true) {
    // 1. pick the closest vertex that is not finished yet
    let u: NodeId | null = null;
    for (const n of g.nodes) {
      if (!done.has(n.id) && dist.get(n.id)! < Infinity && (u === null || dist.get(n.id)! < dist.get(u)!)) u = n.id;
    }
    if (u === null) break; // everything reachable is finished
    done.add(u);
    settled.push(u);
    // 2. relax every edge leaving u
    for (const { node: v, edgeId, weight } of adj.get(u) ?? []) {
      const candidate = dist.get(u)! + weight;
      if (candidate < dist.get(v)!) {
        dist.set(v, candidate);
        prev.set(v, { node: u, edgeId });
      }
    }
  }
  // Remove unreachable vertices from the distance map for clarity.
  for (const [k, v] of dist) if (v === Infinity) dist.delete(k);
  return { dist, prev, settled };
}

export interface ShortestPath {
  nodes: NodeId[];
  edges: EdgeId[];
  distance: number;
}

/** Shortest weighted path from source to target, or null if unreachable. */
export function shortestPath(g: Graph, source: NodeId, target: NodeId): ShortestPath | null {
  const { dist, prev } = dijkstra(g, source);
  if (!dist.has(target)) return null;
  const nodes: NodeId[] = [];
  const edges: EdgeId[] = [];
  let cur: NodeId = target;
  while (true) {
    nodes.push(cur);
    const p = prev.get(cur);
    if (!p) break;
    edges.push(p.edgeId);
    cur = p.node;
  }
  return { nodes: nodes.reverse(), edges: edges.reverse(), distance: dist.get(target)! };
}

/** Shortest distance only (Infinity when unreachable). */
export function shortestDistance(g: Graph, source: NodeId, target: NodeId): number {
  return dijkstra(g, source).dist.get(target) ?? Infinity;
}
