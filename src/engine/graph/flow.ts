/**
 * Maximum flow (Edmonds–Karp).
 *
 * Think of edges as water pipes: each arrow has a capacity (litres per
 * second). How much water can flow from the source to the sink at once?
 *
 * Edmonds–Karp repeatedly finds the SHORTEST augmenting path (with BFS) in the
 * residual graph and pushes as much flow along it as the narrowest pipe
 * allows. The max-flow min-cut theorem says the answer equals the capacity of
 * the narrowest "cut" that separates source from sink.
 */
import type { EdgeId, Graph, NodeId } from './types';

export interface FlowResult {
  value: number;
  /** Flow on every original edge. */
  flow: Record<EdgeId, number>;
  /** Vertices on the source side of a minimum cut. */
  sourceSide: NodeId[];
  /** Edges crossing the minimum cut (all are full). */
  cutEdges: EdgeId[];
}

export function maxFlow(g: Graph, source: NodeId, sink: NodeId): FlowResult {
  // Residual arcs: every original edge gets a forward arc (capacity c) and a
  // backward arc (capacity 0) so flow can be "undone" later.
  interface Arc { to: NodeId; cap: number; edgeId: EdgeId | null; rev: number }
  const graph = new Map<NodeId, Arc[]>(g.nodes.map((n) => [n.id, []]));
  const forwardArc: Record<EdgeId, { from: NodeId; index: number; cap: number }> = {};
  const addArc = (u: NodeId, v: NodeId, cap: number, edgeId: EdgeId | null) => {
    const a: Arc = { to: v, cap, edgeId, rev: graph.get(v)!.length };
    const b: Arc = { to: u, cap: 0, edgeId: null, rev: graph.get(u)!.length };
    graph.get(u)!.push(a);
    graph.get(v)!.push(b);
    return graph.get(u)!.length - 1;
  };
  for (const e of g.edges) {
    const cap = e.weight ?? 1;
    forwardArc[e.id] = { from: e.from, index: addArc(e.from, e.to, cap, e.id), cap };
    if (!g.directed) addArc(e.to, e.from, cap, null);
  }

  let value = 0;
  while (true) {
    // BFS for the shortest path with spare capacity
    const prev = new Map<NodeId, { node: NodeId; arc: number }>();
    const queue: NodeId[] = [source];
    const seen = new Set<NodeId>([source]);
    while (queue.length && !seen.has(sink)) {
      const u = queue.shift()!;
      graph.get(u)!.forEach((arc, i) => {
        if (arc.cap > 0 && !seen.has(arc.to)) {
          seen.add(arc.to);
          prev.set(arc.to, { node: u, arc: i });
          queue.push(arc.to);
        }
      });
    }
    if (!seen.has(sink)) break;
    // bottleneck = narrowest pipe on the path
    let bottleneck = Infinity;
    for (let v = sink; v !== source; ) {
      const p = prev.get(v)!;
      bottleneck = Math.min(bottleneck, graph.get(p.node)![p.arc].cap);
      v = p.node;
    }
    for (let v = sink; v !== source; ) {
      const p = prev.get(v)!;
      const arc = graph.get(p.node)![p.arc];
      arc.cap -= bottleneck;
      graph.get(arc.to)![arc.rev].cap += bottleneck;
      v = p.node;
    }
    value += bottleneck;
  }

  const flow: Record<EdgeId, number> = {};
  for (const [id, info] of Object.entries(forwardArc)) {
    flow[id] = info.cap - graph.get(info.from)![info.index].cap;
  }
  // Source side of the min cut = vertices still reachable in the residual graph.
  const sourceSide = new Set<NodeId>([source]);
  const stack = [source];
  while (stack.length) {
    const u = stack.pop()!;
    for (const arc of graph.get(u)!) {
      if (arc.cap > 0 && !sourceSide.has(arc.to)) {
        sourceSide.add(arc.to);
        stack.push(arc.to);
      }
    }
  }
  const cutEdges = g.edges.filter((e) => sourceSide.has(e.from) && !sourceSide.has(e.to)).map((e) => e.id);
  return { value, flow, sourceSide: [...sourceSide], cutEdges };
}
