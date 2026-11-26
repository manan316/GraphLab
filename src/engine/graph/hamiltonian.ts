/**
 * Hamiltonian paths and cycles.
 *
 * A Hamiltonian PATH visits every VERTEX exactly once (compare: an Euler path
 * uses every EDGE exactly once). A Hamiltonian CYCLE also returns to the start.
 *
 * Unlike Euler paths there is no simple rule that tells you whether one exists
 * — it is a famously hard (NP-complete) problem. For puzzle-sized graphs we
 * simply search with backtracking.
 */
import { adjacencyList, edgesBetween } from './graphUtils';
import type { Graph, NodeId } from './types';

export function findHamiltonian(
  g: Graph,
  opts: { cycle?: boolean; start?: NodeId; end?: NodeId } = {},
): NodeId[] | null {
  const adj = adjacencyList(g);
  const n = g.nodes.length;
  if (n === 0) return null;
  const starts = opts.start ? [opts.start] : g.nodes.map((x) => x.id);

  for (const s of starts) {
    const path: NodeId[] = [s];
    const visited = new Set<NodeId>([s]);
    const extend = (): boolean => {
      const last = path[path.length - 1];
      if (path.length === n) {
        if (opts.end && last !== opts.end) return false;
        if (opts.cycle) return edgesBetween(g, last, s).length > 0 && n >= 3;
        return true;
      }
      for (const { node } of adj.get(last) ?? []) {
        if (visited.has(node)) continue;
        visited.add(node);
        path.push(node);
        if (extend()) return true;
        path.pop();
        visited.delete(node);
      }
      return false;
    };
    if (extend()) return opts.cycle ? [...path, s] : path;
  }
  return null;
}

/** Validates a player's Hamiltonian path / cycle. */
export function isHamiltonian(g: Graph, walk: NodeId[], cycle: boolean): boolean {
  const n = g.nodes.length;
  const body = cycle ? walk.slice(0, -1) : walk;
  if (cycle && (walk.length < 2 || walk[0] !== walk[walk.length - 1])) return false;
  if (body.length !== n || new Set(body).size !== n) return false;
  if (!body.every((id) => g.nodes.some((x) => x.id === id))) return false;
  for (let i = 0; i + 1 < walk.length; i++) {
    if (edgesBetween(g, walk[i], walk[i + 1]).length === 0) return false;
  }
  return true;
}
