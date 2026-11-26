/**
 * Connectivity.
 *
 * Two vertices are in the same connected component if you can travel from one
 * to the other along edges. A graph is connected when it has exactly one
 * component. For directed graphs, `connectedComponents` ignores arrow
 * direction (weak connectivity); `reachableFrom` respects it.
 */
import { adjacencyList, asUndirected } from './graphUtils';
import type { Graph, NodeId } from './types';

/** Every vertex reachable from `start` (including start), following arrows. */
export function reachableFrom(g: Graph, start: NodeId): Set<NodeId> {
  const adj = adjacencyList(g);
  const seen = new Set<NodeId>();
  if (!adj.has(start)) return seen;
  const stack = [start];
  seen.add(start);
  while (stack.length) {
    const u = stack.pop()!;
    for (const { node } of adj.get(u) ?? []) {
      if (!seen.has(node)) {
        seen.add(node);
        stack.push(node);
      }
    }
  }
  return seen;
}

export function canReach(g: Graph, from: NodeId, to: NodeId): boolean {
  return reachableFrom(g, from).has(to);
}

/** All vertices that can reach `target` (excluding target itself). */
export function verticesThatReach(g: Graph, target: NodeId): NodeId[] {
  return g.nodes.filter((n) => n.id !== target && canReach(g, n.id, target)).map((n) => n.id);
}

/** Connected components (weak components for directed graphs), largest first. */
export function connectedComponents(g: Graph): NodeId[][] {
  const und = asUndirected(g);
  const seen = new Set<NodeId>();
  const components: NodeId[][] = [];
  for (const n of g.nodes) {
    if (seen.has(n.id)) continue;
    const comp = [...reachableFrom(und, n.id)];
    comp.forEach((id) => seen.add(id));
    // keep the original vertex order inside each component
    components.push(g.nodes.map((x) => x.id).filter((id) => comp.includes(id)));
  }
  return components.sort((a, b) => b.length - a.length);
}

/** A graph with 0 or 1 vertices is trivially connected. */
export function isConnected(g: Graph): boolean {
  return connectedComponents(g).length <= 1;
}

/** Strongly connected: every vertex can reach every other following arrows. */
export function isStronglyConnected(g: Graph): boolean {
  if (g.nodes.length <= 1) return true;
  const first = g.nodes[0].id;
  if (reachableFrom(g, first).size !== g.nodes.length) return false;
  // Reverse every arrow and check again.
  const reversed: Graph = { ...g, edges: g.edges.map((e) => ({ ...e, from: e.to, to: e.from })) };
  return reachableFrom(reversed, first).size === g.nodes.length;
}

/** Index of the component containing each vertex. */
export function componentIndex(g: Graph): Record<NodeId, number> {
  const out: Record<NodeId, number> = {};
  connectedComponents(g).forEach((comp, i) => comp.forEach((id) => (out[id] = i)));
  return out;
}
