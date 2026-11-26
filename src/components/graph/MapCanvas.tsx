/**
 * MapCanvas — draws a map-colouring puzzle as regions built from a letter grid.
 * Borders are drawn wherever two different regions meet. A "graph view"
 * toggle overlays the dual graph (one vertex per region, one edge per shared
 * border) so children see that map colouring IS graph colouring.
 */
import { useMemo, useRef, type KeyboardEvent } from 'react';
import { touchScale, useElementWidth } from '../../hooks/useElementWidth';
import type { PuzzleGraph } from '../../types/puzzle';
import type { WorldTheme } from '../../data/worlds';
import { MAP_BOX, mapCell } from '../../data/puzzles/helpers';
import { PALETTE } from '../../data/palette';
import { ShapeMark } from './icons';
import { VIEW_H, VIEW_W } from './GraphCanvas';

interface Props {
  grid: string[];
  graph: PuzzleGraph;
  theme: WorldTheme;
  colors: Record<string, number | undefined>;
  /** Edge ids (region pairs "A-B") to flag as clashes. */
  conflicts?: string[];
  highlight?: string[];
  showGraph?: boolean;
  symbols?: boolean;
  onRegionTap?: (id: string) => void;
  ariaLabel: string;
}

export function MapCanvas({ grid, graph, theme, colors, conflicts = [], highlight = [], showGraph = false, symbols = true, onRegionTap, ariaLabel }: Props) {
  const { rows, cols, cw, ch } = mapCell(grid);
  const svgRef = useRef<SVGSVGElement>(null);
  const tk = touchScale(useElementWidth(svgRef), 620, 1.8);

  const { cellsByRegion, borders } = useMemo(() => {
    const cellsByRegion: Record<string, [number, number][]> = {};
    const borders: { key: string; x1: number; y1: number; x2: number; y2: number }[] = [];
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const a = grid[r][c];
        (cellsByRegion[a] ??= []).push([r, c]);
        const x = MAP_BOX.x + c * cw;
        const y = MAP_BOX.y + r * ch;
        if (c + 1 < cols && grid[r][c + 1] !== a) borders.push({ key: [a, grid[r][c + 1]].sort().join('-'), x1: x + cw, y1: y, x2: x + cw, y2: y + ch });
        if (r + 1 < rows && grid[r + 1][c] !== a) borders.push({ key: [a, grid[r + 1][c]].sort().join('-'), x1: x, y1: y + ch, x2: x + cw, y2: y + ch });
      }
    }
    return { cellsByRegion, borders };
  }, [grid, rows, cols, cw, ch]);

  const conflictSet = new Set(conflicts);
  const pos = new Map(graph.nodes.map((n) => [n.id, n]));

  const key = (e: KeyboardEvent, id: string) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onRegionTap?.(id);
    }
  };

  return (
    <svg ref={svgRef} viewBox={`0 0 ${VIEW_W} ${VIEW_H}`} className="gq-canvas block h-auto w-full" role="group" aria-label={ariaLabel}>
      <defs>
        <pattern id="gq-hatch" width="14" height="14" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <line x1="0" y1="0" x2="0" y2="14" stroke={theme.primary} strokeWidth="3" opacity="0.12" />
        </pattern>
        <clipPath id="gq-map-clip">
          <rect x={MAP_BOX.x} y={MAP_BOX.y} width={MAP_BOX.w} height={MAP_BOX.h} rx="22" />
        </clipPath>
      </defs>
      <rect x="0" y="0" width={VIEW_W} height={VIEW_H} rx="26" fill={theme.board} />

      <g clipPath="url(#gq-map-clip)">
        {Object.entries(cellsByRegion).map(([id, cells]) => {
          const ci = colors[id];
          const fill = ci !== undefined ? PALETTE[ci].hex : '#FFFFFF';
          const node = pos.get(id);
          return (
            <g
              key={id}
              className="gq-region gq-focusable"
              role="button"
              tabIndex={0}
              aria-label={`${node?.label ?? id}${ci !== undefined ? `, coloured ${PALETTE[ci].name}` : ', not coloured'}`}
              onClick={() => onRegionTap?.(id)}
              onKeyDown={(e) => key(e, id)}
            >
              {cells.map(([r, c]) => (
                <rect key={`${r}-${c}`} className="gq-region-cell" x={MAP_BOX.x + c * cw - 0.5} y={MAP_BOX.y + r * ch - 0.5} width={cw + 1} height={ch + 1} fill={fill} />
              ))}
              {ci === undefined &&
                cells.map(([r, c]) => <rect key={`h-${r}-${c}`} x={MAP_BOX.x + c * cw - 0.5} y={MAP_BOX.y + r * ch - 0.5} width={cw + 1} height={ch + 1} fill="url(#gq-hatch)" pointerEvents="none" />)}
            </g>
          );
        })}
      </g>

      {/* Borders between regions; clashing borders turn into red dashes */}
      <g pointerEvents="none" strokeLinecap="round">
        {borders.map((b, i) => (
          <line key={i} x1={b.x1} y1={b.y1} x2={b.x2} y2={b.y2} stroke="#1E2A4A" strokeWidth={4} />
        ))}
        {borders
          .filter((b) => conflictSet.has(b.key))
          .map((b, i) => (
            <line key={`c-${i}`} x1={b.x1} y1={b.y1} x2={b.x2} y2={b.y2} stroke="#E5484D" strokeWidth={9} strokeDasharray="10 7" />
          ))}
      </g>
      <rect x={MAP_BOX.x} y={MAP_BOX.y} width={MAP_BOX.w} height={MAP_BOX.h} rx="22" fill="none" stroke="#1E2A4A" strokeWidth={5} pointerEvents="none" />

      {/* Dual graph overlay */}
      {showGraph && (
        <g pointerEvents="none">
          {graph.edges.map((e) => {
            const a = pos.get(e.from)!;
            const b = pos.get(e.to)!;
            const bad = conflictSet.has(e.id);
            return <line key={e.id} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={bad ? '#E5484D' : '#1E2A4A'} strokeWidth={bad ? 6 : 4} strokeDasharray={bad ? '9 6' : undefined} opacity={0.85} />;
          })}
        </g>
      )}

      {/* Region labels + colour shapes */}
      <g pointerEvents="none">
        {graph.nodes.map((n) => {
          const ci = colors[n.id];
          const hl = highlight.includes(n.id);
          return (
            <g key={n.id} transform={`translate(${n.x} ${n.y}) scale(${tk})`}>
              {showGraph ? (
                <circle r={16} fill={ci !== undefined ? PALETTE[ci].hex : '#fff'} stroke="#1E2A4A" strokeWidth={4} />
              ) : null}
              {hl && <circle r={30} fill="none" stroke="#E5484D" strokeWidth={4} strokeDasharray="6 5" />}
              {symbols && ci !== undefined && (
                <g transform={`translate(0 ${showGraph ? 0 : -14})`}>
                  <ShapeMark shape={PALETTE[ci].shape} size={showGraph ? 10 : 14} />
                </g>
              )}
              {(() => {
                // Name plate, matching the vertex labels on graph boards.
                const w = n.label.length * 15 * 0.56 + 16;
                const top = showGraph ? 20 : 6;
                return (
                  <g>
                    <rect x={-w / 2} y={top + 2} width={w} height={23} rx={11.5} fill="#1E2A4A" opacity={0.25} />
                    <rect x={-w / 2} y={top} width={w} height={23} rx={11.5} fill="#fff" stroke="#1E2A4A" strokeWidth={2.4} />
                    <text y={top + 12} textAnchor="middle" dominantBaseline="central" fontFamily="Nunito, sans-serif" fontWeight={800} fontSize={15} fill="#1E2A4A">
                      {n.label}
                    </text>
                  </g>
                );
              })()}
            </g>
          );
        })}
      </g>
    </svg>
  );
}
