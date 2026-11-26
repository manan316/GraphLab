/**
 * Small builders that keep puzzle definitions short and readable.
 *
 *   graph([N('A', 100, 100, 'Home', 'house'), …], 'A-B:3 B-C')
 *
 * Edge tokens are "FROM-TO" or "FROM-TO:WEIGHT". Repeating a pair creates a
 * parallel edge (used for Königsberg's double bridges).
 */
import type { IconKey, MapDef, PuzzleEdge, PuzzleGraph, PuzzleNode } from '../../types/puzzle';

export const N = (id: string, x: number, y: number, label: string, icon?: IconKey): PuzzleNode => ({ id, x, y, label, icon });

export function E(spec: string): PuzzleEdge[] {
  const seen: Record<string, number> = {};
  return spec
    .split(/[\s,]+/)
    .filter(Boolean)
    .map((tok) => {
      const [pair, w] = tok.split(':');
      const [from, to] = pair.split('-');
      const key = `${from}-${to}`;
      seen[key] = (seen[key] ?? 0) + 1;
      const id = seen[key] > 1 ? `${key}#${seen[key]}` : key;
      return w !== undefined ? { id, from, to, weight: Number(w) } : { id, from, to };
    });
}

export function graph(nodes: PuzzleNode[], edges: string, opts: { directed?: boolean } = {}): PuzzleGraph {
  const es = E(edges);
  return { nodes, edges: es, directed: !!opts.directed, weighted: es.some((e) => e.weight !== undefined) };
}

/* ------------------------------ map puzzles ------------------------------- */

export const MAP_BOX = { x: 24, y: 24, w: 752, h: 452 };

/** Geometry of one map: cell size for the grid. */
export function mapCell(grid: string[]) {
  const rows = grid.length;
  const cols = grid[0].length;
  return { rows, cols, cw: MAP_BOX.w / cols, ch: MAP_BOX.h / rows };
}

/**
 * Turns a letter grid into a graph: one vertex per region, and an edge between
 * two regions whenever two of their cells touch side by side. Because
 * adjacency is computed from the drawing itself, the graph always matches the
 * map exactly.
 */
export function mapGraph(grid: string[], names: Record<string, string>): { graph: PuzzleGraph; map: MapDef } {
  const { rows, cols, cw, ch } = mapCell(grid);
  const cells: Record<string, [number, number][]> = {};
  for (let r = 0; r < rows; r++) {
    if (grid[r].length !== cols) throw new Error(`Map row ${r} has the wrong length`);
    for (let c = 0; c < cols; c++) (cells[grid[r][c]] ??= []).push([r, c]);
  }
  const center = (r: number, c: number) => ({ x: MAP_BOX.x + (c + 0.5) * cw, y: MAP_BOX.y + (r + 0.5) * ch });

  const nodes: PuzzleNode[] = Object.keys(cells)
    .sort()
    .map((id) => {
      const list = cells[id];
      const avg = list.reduce((s, [r, c]) => ({ x: s.x + center(r, c).x / list.length, y: s.y + center(r, c).y / list.length }), { x: 0, y: 0 });
      // Use the region's own cell closest to its centre of mass (works for L-shapes).
      const best = list
        .map(([r, c]) => center(r, c))
        .reduce((a, b) => (Math.hypot(b.x - avg.x, b.y - avg.y) < Math.hypot(a.x - avg.x, a.y - avg.y) ? b : a));
      return { id, x: Math.round(best.x), y: Math.round(best.y), label: names[id] ?? id };
    });

  const pairs = new Set<string>();
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const a = grid[r][c];
      const right = c + 1 < cols ? grid[r][c + 1] : null;
      const down = r + 1 < rows ? grid[r + 1][c] : null;
      for (const b of [right, down]) if (b && b !== a) pairs.add([a, b].sort().join('-'));
    }
  }
  const edges: PuzzleEdge[] = [...pairs].sort().map((key) => {
    const [from, to] = key.split('-');
    return { id: key, from, to };
  });
  return { graph: { nodes, edges, directed: false, weighted: false }, map: { grid } };
}
