/**
 * Trees, spanning trees and minimum spanning trees (MST).
 *
 * A TREE is a connected graph with no cycles. A tree on n vertices always has
 * exactly n − 1 edges.
 * A SPANNING TREE of G uses some of G's edges to connect ALL of G's vertices
 * without any cycle.
 * A MINIMUM SPANNING TREE is a spanning tree whose total weight is as small as
 * possible — e.g. the cheapest way to cable every building.
 *
 * Kruskal's algorithm: sort edges from cheapest to most expensive and add each
 * edge unless it would create a cycle. A Union–Find structure answers "are
 * these two vertices already connected?" almost instantly.
 * Prim's algorithm: grow one tree from a start vertex, always adding the
 * cheapest edge that reaches a new vertex.
 * Both always produce a minimum spanning tree (the "cut property").
 */
import { adjacencyList, asUndirected, edgeWeight } from './graphUtils';
import { isConnected } from './connectedComponents';
import { hasCycle } from './cycleDetection';
import type { EdgeId, Graph, GraphEdge, NodeId } from './types';

/** Union–Find (disjoint sets) with path compression and union by rank. */
export class UnionFind {
  private parent = new Map<NodeId, NodeId>();
  private rank = new Map<NodeId, number>();

  constructor(ids: NodeId[]) {
    ids.forEach((id) => {
      this.parent.set(id, id);
      this.rank.set(id, 0);
    });
  }

  find(x: NodeId): NodeId {
    let root = x;
    while (this.parent.get(root) !== root) root = this.parent.get(root)!;
    // path compression: point every vertex on the way straight at the root
    let cur = x;
    while (this.parent.get(cur) !== root) {
      const next = this.parent.get(cur)!;
      this.parent.set(cur, root);
      cur = next;
    }
    return root;
  }

  /** Joins the sets of a and b. Returns false if they were already joined. */
  union(a: NodeId, b: NodeId): boolean {
    const ra = this.find(a);
    const rb = this.find(b);
    if (ra === rb) return false;
    const [hi, lo] = this.rank.get(ra)! >= this.rank.get(rb)! ? [ra, rb] : [rb, ra];
    this.parent.set(lo, hi);
    if (this.rank.get(ra) === this.rank.get(rb)) this.rank.set(hi, this.rank.get(hi)! + 1);
    return true;
  }
}

export interface KruskalStep {
  edgeId: EdgeId;
  accepted: boolean;
  /** Why: joins two groups, or would make a loop. */
  reason: 'joins' | 'cycle';
}

export interface MstResult {
  edges: EdgeId[];
  totalWeight: number;
  /** Every edge considered, in order — perfect for animating the algorithm. */
  steps: KruskalStep[];
}

/** Kruskal's algorithm. On a disconnected graph it returns a spanning forest. */
export function kruskal(g: Graph): MstResult {
  const uf = new UnionFind(g.nodes.map((n) => n.id));
  // Stable sort: equal weights keep their original order (deterministic).
  const sorted = g.edges
    .map((e, i) => ({ e, i }))
    .sort((a, b) => edgeWeight(a.e) - edgeWeight(b.e) || a.i - b.i)
    .map((x) => x.e);
  const edges: EdgeId[] = [];
  const steps: KruskalStep[] = [];
  let totalWeight = 0;
  for (const e of sorted) {
    if (edges.length === g.nodes.length - 1) break;
    if (uf.union(e.from, e.to)) {
      edges.push(e.id);
      totalWeight += edgeWeight(e);
      steps.push({ edgeId: e.id, accepted: true, reason: 'joins' });
    } else {
      steps.push({ edgeId: e.id, accepted: false, reason: 'cycle' });
    }
  }
  return { edges, totalWeight, steps };
}

/** Prim's algorithm (simple O(V·E) version for clarity). */
export function prim(g: Graph, start?: NodeId): MstResult {
  const und = asUndirected(g);
  const adj = adjacencyList(und);
  const first = start ?? g.nodes[0]?.id;
  const edges: EdgeId[] = [];
  const steps: KruskalStep[] = [];
  let totalWeight = 0;
  if (first === undefined) return { edges, totalWeight, steps };
  const inTree = new Set<NodeId>([first]);
  while (inTree.size < g.nodes.length) {
    let best: { edgeId: EdgeId; node: NodeId; weight: number } | null = null;
    for (const u of inTree) {
      for (const a of adj.get(u) ?? []) {
        if (!inTree.has(a.node) && (best === null || a.weight < best.weight)) best = { edgeId: a.edgeId, node: a.node, weight: a.weight };
      }
    }
    if (!best) break; // graph is disconnected
    inTree.add(best.node);
    edges.push(best.edgeId);
    totalWeight += best.weight;
    steps.push({ edgeId: best.edgeId, accepted: true, reason: 'joins' });
  }
  return { edges, totalWeight, steps };
}

/** Weight of the minimum spanning tree (or forest). */
export function mstWeight(g: Graph): number {
  return kruskal(g).totalWeight;
}

/** True when the graph itself is a tree: connected and acyclic. */
export function isTree(g: Graph): boolean {
  const und = asUndirected(g);
  return und.nodes.length > 0 && isConnected(und) && und.edges.length === und.nodes.length - 1;
}

export interface SpanningCheck {
  isSpanningTree: boolean;
  connected: boolean;
  hasCycle: boolean;
  edgeCount: number;
  needed: number;
  totalWeight: number;
}

/** Checks whether the chosen edges form a spanning tree of g. */
export function validateSpanningTree(g: Graph, edgeIds: EdgeId[]): SpanningCheck {
  const chosen = new Set(edgeIds);
  const sub: Graph = { nodes: g.nodes, edges: g.edges.filter((e) => chosen.has(e.id)), directed: false };
  const connected = isConnected(sub);
  const cyc = hasCycle(sub);
  const totalWeight = sub.edges.reduce((s, e: GraphEdge) => s + edgeWeight(e), 0);
  return {
    isSpanningTree: connected && !cyc && sub.edges.length === g.nodes.length - 1,
    connected,
    hasCycle: cyc,
    edgeCount: sub.edges.length,
    needed: g.nodes.length - 1,
    totalWeight,
  };
}

/**
 * Any spanning tree whose weight equals the MST weight IS a minimum spanning
 * tree — so players get credit for every optimal answer, not one hard-coded set.
 */
export function isMinimumSpanningTree(g: Graph, edgeIds: EdgeId[]): boolean {
  const check = validateSpanningTree(g, edgeIds);
  return check.isSpanningTree && check.totalWeight === mstWeight(g);
}
