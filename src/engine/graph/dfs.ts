/**
 * Depth-First Search (DFS).
 *
 * DFS goes as deep as possible along one trail before backtracking — like
 * exploring a cave by always taking the first new tunnel and only turning back
 * at a dead end. We use the classic recursive formulation (written with an
 * explicit stack so it can never overflow).
 *
 * Time complexity: O(V + E).
 */
import { adjacencyList } from './graphUtils';
import type { EdgeId, Graph, NodeId } from './types';

export interface DfsResult {
  order: NodeId[];
  parent: Map<NodeId, { node: NodeId; edgeId: EdgeId } | null>;
}

export function dfs(g: Graph, start: NodeId): DfsResult {
  const adj = adjacencyList(g);
  const order: NodeId[] = [];
  const parent: DfsResult['parent'] = new Map();
  if (!adj.has(start)) return { order, parent };

  // Each stack frame remembers which neighbour to try next.
  const stack: { node: NodeId; next: number }[] = [{ node: start, next: 0 }];
  parent.set(start, null);
  order.push(start);

  while (stack.length > 0) {
    const frame = stack[stack.length - 1];
    const list = adj.get(frame.node) ?? [];
    if (frame.next >= list.length) {
      stack.pop(); // dead end: backtrack
      continue;
    }
    const { node: v, edgeId } = list[frame.next++];
    if (!parent.has(v)) {
      parent.set(v, { node: frame.node, edgeId });
      order.push(v);
      stack.push({ node: v, next: 0 }); // go deeper
    }
  }
  return { order, parent };
}

/**
 * Given a partial DFS order, which vertices may legally come next?
 * We replay the prefix while keeping the current path (stack). Before each
 * move we backtrack off vertices with no unvisited neighbours; the next vertex
 * must be an unvisited neighbour of the vertex on top of the stack.
 */
export function nextDfsCandidates(g: Graph, start: NodeId, prefix: NodeId[]): { candidates: NodeId[]; stack: NodeId[] } {
  const adj = adjacencyList(g);
  if (prefix.length === 0) return { candidates: [start], stack: [] };
  const visited = new Set<NodeId>([prefix[0]]);
  const stack: NodeId[] = [prefix[0]];
  const unvisitedOf = (u: NodeId) => [...new Set((adj.get(u) ?? []).map((a) => a.node))].filter((v) => !visited.has(v));

  for (let i = 1; i <= prefix.length; i++) {
    while (stack.length > 0 && unvisitedOf(stack[stack.length - 1]).length === 0) stack.pop();
    if (i === prefix.length) break;
    const v = prefix[i];
    if (stack.length === 0 || !unvisitedOf(stack[stack.length - 1]).includes(v)) {
      return { candidates: [], stack }; // prefix itself is not a DFS order
    }
    visited.add(v);
    stack.push(v);
  }
  const top = stack[stack.length - 1];
  return { candidates: top === undefined ? [] : unvisitedOf(top), stack };
}

/** True when `order` is a complete, valid DFS order starting at `start`. */
export function isValidDfsOrder(g: Graph, start: NodeId, order: NodeId[]): boolean {
  if (order[0] !== start) return false;
  if (new Set(order).size !== order.length) return false;
  for (let i = 1; i < order.length; i++) {
    if (!nextDfsCandidates(g, start, order.slice(0, i)).candidates.includes(order[i])) return false;
  }
  return nextDfsCandidates(g, start, order).candidates.length === 0;
}
