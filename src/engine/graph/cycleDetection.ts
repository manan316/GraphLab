/**
 * Cycle detection.
 *
 * A cycle is a closed trail that returns to its start without reusing an edge
 * or repeating any other vertex.
 *
 * - Undirected graphs: during DFS, meeting an already-visited vertex through
 *   an edge OTHER than the one we arrived on means we found a cycle. Tracking
 *   the edge id (not just the parent vertex) correctly detects the 2-cycle
 *   formed by two parallel bridges.
 * - Directed graphs: a cycle exists exactly when DFS finds a "back edge" to a
 *   vertex that is still on the current DFS path (colour GREY).
 */
import { adjacencyList } from './graphUtils';
import type { EdgeId, Graph, NodeId } from './types';

export interface CycleResult {
  nodes: NodeId[]; // v0, v1, …, vk (v0 repeated implicitly at the end)
  edges: EdgeId[];
}

export function findCycle(g: Graph): CycleResult | null {
  return g.directed ? findDirectedCycle(g) : findUndirectedCycle(g);
}

export function hasCycle(g: Graph): boolean {
  return findCycle(g) !== null;
}

function findUndirectedCycle(g: Graph): CycleResult | null {
  const adj = adjacencyList(g);
  // Self-loops are cycles of length 1.
  const loop = g.edges.find((e) => e.from === e.to);
  if (loop) return { nodes: [loop.from], edges: [loop.id] };

  const parent = new Map<NodeId, { node: NodeId; edgeId: EdgeId } | null>();

  for (const root of g.nodes.map((n) => n.id)) {
    if (parent.has(root)) continue;
    parent.set(root, null);
    const stack: { node: NodeId; via: EdgeId | null; next: number }[] = [{ node: root, via: null, next: 0 }];
    while (stack.length) {
      const frame = stack[stack.length - 1];
      const list = adj.get(frame.node) ?? [];
      if (frame.next >= list.length) {
        stack.pop();
        continue;
      }
      const { node: v, edgeId } = list[frame.next++];
      if (edgeId === frame.via) continue; // don't walk straight back along the same edge
      if (!parent.has(v)) {
        parent.set(v, { node: frame.node, edgeId });
        stack.push({ node: v, via: edgeId, next: 0 });
      } else if (stack.some((f) => f.node === v)) {
        // Found an edge back to an ancestor v. The cycle is
        // v → … → frame.node (tree edges) and then the back edge to v.
        const nodes: NodeId[] = [frame.node];
        const tree: EdgeId[] = [];
        let cur = frame.node;
        while (cur !== v) {
          const p = parent.get(cur)!;
          tree.push(p.edgeId);
          cur = p.node;
          nodes.push(cur);
        }
        nodes.reverse();
        tree.reverse();
        tree.push(edgeId);
        return { nodes, edges: tree };
      }
    }
  }
  return null;
}

function findDirectedCycle(g: Graph): CycleResult | null {
  const adj = adjacencyList(g);
  const WHITE = 0, GREY = 1, BLACK = 2;
  const colour = new Map<NodeId, number>(g.nodes.map((n) => [n.id, WHITE]));
  const parent = new Map<NodeId, { node: NodeId; edgeId: EdgeId }>();

  for (const root of g.nodes.map((n) => n.id)) {
    if (colour.get(root) !== WHITE) continue;
    const stack: { node: NodeId; next: number }[] = [{ node: root, next: 0 }];
    colour.set(root, GREY);
    while (stack.length) {
      const frame = stack[stack.length - 1];
      const list = adj.get(frame.node) ?? [];
      if (frame.next >= list.length) {
        colour.set(frame.node, BLACK);
        stack.pop();
        continue;
      }
      const { node: v, edgeId } = list[frame.next++];
      if (colour.get(v) === WHITE) {
        colour.set(v, GREY);
        parent.set(v, { node: frame.node, edgeId });
        stack.push({ node: v, next: 0 });
      } else if (colour.get(v) === GREY) {
        // Back edge frame.node → v closes a cycle v → … → frame.node → v
        const nodes: NodeId[] = [frame.node];
        const edges: EdgeId[] = [edgeId];
        let cur = frame.node;
        while (cur !== v) {
          const p = parent.get(cur)!;
          edges.push(p.edgeId);
          cur = p.node;
          nodes.push(cur);
        }
        // After reversing, edges[i] joins nodes[i] → nodes[i+1] and the final
        // edge is the back edge that closes the loop.
        nodes.reverse();
        edges.reverse();
        return { nodes, edges };
      }
    }
  }
  return null;
}

/**
 * Validates that a node sequence forms a simple cycle:
 * closed (last = first), at least 3 distinct vertices for undirected graphs
 * (2 for directed), no repeated vertex, no repeated edge, and every step is an edge.
 */
export function isSimpleCycle(g: Graph, walk: NodeId[]): boolean {
  if (walk.length < 2 || walk[0] !== walk[walk.length - 1]) return false;
  const inner = walk.slice(0, -1);
  if (new Set(inner).size !== inner.length) return false;
  if (inner.length < (g.directed ? 2 : 3)) return false;
  const adj = adjacencyList(g);
  const usedEdges = new Set<EdgeId>();
  for (let i = 0; i + 1 < walk.length; i++) {
    const option = (adj.get(walk[i]) ?? []).find((a) => a.node === walk[i + 1] && !usedEdges.has(a.edgeId));
    if (!option) return false;
    usedEdges.add(option.edgeId);
  }
  return true;
}
