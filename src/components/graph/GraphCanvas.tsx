/**
 * GraphCanvas — the reusable SVG graph visualisation engine.
 *
 * Renders vertices and edges (straight, curved for parallel edges, arrows for
 * directed graphs, weight labels) and turns pointer, touch and keyboard input
 * into simple callbacks: tap a node, tap an edge, drag node → node to
 * connect, drag a node to move it, tap the background.
 *
 * What a node or edge LOOKS like is decided by the caller through
 * `nodeVisuals` / `edgeVisuals`, so the same component powers every puzzle
 * mechanic, the lessons, the playground and algorithm animations.
 */
import { useId, useMemo, useRef, useState, type ReactNode, type PointerEvent as ReactPointerEvent, type KeyboardEvent } from 'react';
import { motion } from 'framer-motion';
import type { IconKey } from '../../types/puzzle';
import type { WorldTheme } from '../../data/worlds';
import { PALETTE } from '../../data/palette';
import { ICONS, ShapeMark } from './icons';
import { touchScale, useElementWidth } from '../../hooks/useElementWidth';

export const VIEW_W = 800;
export const VIEW_H = 500;

export interface CanvasNode {
  id: string;
  x: number;
  y: number;
  label?: string;
  icon?: IconKey;
  color?: string;
}

export interface CanvasEdge {
  id: string;
  from: string;
  to: string;
  weight?: number;
}

export type NodeTone = 'default' | 'selected' | 'good' | 'bad' | 'hint' | 'visited' | 'current' | 'dim' | 'start' | 'end';
export type EdgeTone = 'default' | 'active' | 'chosen' | 'ghost' | 'bad' | 'hint' | 'dim' | 'cycle' | 'new' | 'muted';

export interface NodeVisual {
  tone?: NodeTone;
  /** Fill override (colouring, playground colours). */
  fill?: string;
  /** Palette index → shape marker for colour-blind players. */
  symbol?: number;
  badge?: string | number;
}

export interface EdgeVisual {
  tone?: EdgeTone;
  badge?: string | number;
}

export interface GraphCanvasProps {
  nodes: CanvasNode[];
  edges: CanvasEdge[];
  directed?: boolean;
  showWeights?: boolean;
  theme: WorldTheme;
  nodeVisuals?: Record<string, NodeVisual>;
  edgeVisuals?: Record<string, EdgeVisual>;
  onNodeTap?: (id: string) => void;
  onEdgeTap?: (id: string) => void;
  onBackgroundTap?: (pt: { x: number; y: number }) => void;
  /** Enables drag-from-node-to-node connecting. */
  onConnect?: (from: string, to: string) => void;
  /** Enables dragging nodes around (playground). */
  onNodeMove?: (id: string, x: number, y: number) => void;
  onNodeKey?: (id: string, e: KeyboardEvent) => void;
  /** Node waiting for a second tap to connect (draws a guide line). */
  pendingFrom?: string | null;
  /** Node where the explorer token stands. */
  token?: string | null;
  ariaLabel: string;
  nodeAria?: (n: CanvasNode) => string;
  edgeAria?: (e: CanvasEdge) => string;
  /** Make edges keyboard-focusable buttons. */
  edgesInteractive?: boolean;
  /** Extra SVG drawn under the graph (map regions). */
  underlay?: ReactNode;
  /** Hide the board background (when an underlay draws its own). */
  bare?: boolean;
  nodeRadius?: number;
  reduced?: boolean;
  className?: string;
  /** Draw the label inside the vertex (short labels like "A"). */
  labelInside?: boolean;
}

const NODE_RING: Partial<Record<NodeTone, { color: string; dash?: string }>> = {
  selected: { color: '#FFC83D' },
  current: { color: '#FFC83D' },
  good: { color: '#22B573' },
  bad: { color: '#E5484D', dash: '6 5' },
  hint: { color: '#7B4DFF', dash: '7 6' },
  start: { color: '#22B573' },
  end: { color: '#FF8A3D' },
};

interface EdgeGeom {
  edge: CanvasEdge;
  d: string;
  label: { x: number; y: number };
}

/** Lays out every edge; parallel edges (multigraphs) curve apart. */
function layoutEdges(edges: CanvasEdge[], pos: Map<string, CanvasNode>, directed: boolean, r: number): EdgeGeom[] {
  const groups = new Map<string, CanvasEdge[]>();
  for (const e of edges) {
    const key = [e.from, e.to].sort().join('|');
    (groups.get(key) ?? groups.set(key, []).get(key)!).push(e);
  }
  const out: EdgeGeom[] = [];
  for (const [key, list] of groups) {
    const [ca, cb] = key.split('|');
    const A = pos.get(ca);
    const B = pos.get(cb);
    if (!A || !B) continue;
    const len = Math.hypot(B.x - A.x, B.y - A.y) || 1;
    // unit normal of the canonical direction, so a pair always bends the same way
    const nx = -(B.y - A.y) / len;
    const ny = (B.x - A.x) / len;
    list.forEach((edge, i) => {
      const offset = (i - (list.length - 1) / 2) * 84;
      const P = pos.get(edge.from)!;
      const Q = pos.get(edge.to)!;
      const cx = (A.x + B.x) / 2 + nx * offset;
      const cy = (A.y + B.y) / 2 + ny * offset;
      // shorten the ends so arrowheads sit on the node rim
      const shorten = (from: { x: number; y: number }, amount: number) => {
        const dx = from.x - cx;
        const dy = from.y - cy;
        const l = Math.hypot(dx, dy) || 1;
        return { x: from.x - (dx / l) * amount, y: from.y - (dy / l) * amount };
      };
      const s = directed ? shorten(P, r + 2) : P;
      const t = directed ? shorten(Q, r + 9) : Q;
      out.push({
        edge,
        d: `M${s.x.toFixed(1)} ${s.y.toFixed(1)} Q${cx.toFixed(1)} ${cy.toFixed(1)} ${t.x.toFixed(1)} ${t.y.toFixed(1)}`,
        label: { x: 0.25 * P.x + 0.5 * cx + 0.25 * Q.x, y: 0.25 * P.y + 0.5 * cy + 0.25 * Q.y },
      });
    });
  }
  return out;
}

export function GraphCanvas(props: GraphCanvasProps) {
  const {
    nodes, edges, directed = false, showWeights = false, theme, nodeVisuals = {}, edgeVisuals = {},
    onNodeTap, onEdgeTap, onBackgroundTap, onConnect, onNodeMove, onNodeKey, pendingFrom, token,
    ariaLabel, nodeAria, edgeAria, edgesInteractive = false, underlay, bare = false, nodeRadius = 28, reduced = false, className, labelInside = false,
  } = props;
  const uid = useId().replace(/:/g, '');
  const svgRef = useRef<SVGSVGElement>(null);
  const drag = useRef<{ id: string; sx: number; sy: number; moved: boolean } | null>(null);
  const bgDown = useRef<{ x: number; y: number } | null>(null);
  const [rubber, setRubber] = useState<{ from: string; x: number; y: number } | null>(null);
  const [hoverPt, setHoverPt] = useState<{ x: number; y: number } | null>(null);
  // On narrow screens, grow vertices and text (in board units) so they stay
  // big enough to tap and read.
  const width = useElementWidth(svgRef);
  const k = touchScale(width, 560, 1.45);
  const tk = touchScale(width, 620, 1.85);
  const r = nodeRadius * k;
  const labelSize = 15 * tk;

  const pos = useMemo(() => new Map(nodes.map((n) => [n.id, n])), [nodes]);
  const geoms = useMemo(() => layoutEdges(edges, pos, directed, r), [edges, pos, directed, r]);

  const edgeStyle = (tone: EdgeTone) => {
    switch (tone) {
      case 'active': return { stroke: theme.glow, width: 10, dash: undefined, opacity: 1 };
      case 'chosen': return { stroke: '#2F6BFF', width: 9, dash: undefined, opacity: 1 };
      case 'new': return { stroke: theme.primary, width: 8, dash: undefined, opacity: 1 };
      case 'cycle': return { stroke: '#FF8A3D', width: 10, dash: undefined, opacity: 1 };
      case 'ghost': return { stroke: '#AFC0DD', width: 5, dash: '2 12', opacity: 1 };
      case 'bad': return { stroke: '#E5484D', width: 8, dash: '12 9', opacity: 1 };
      case 'hint': return { stroke: '#7B4DFF', width: 8, dash: '14 10', opacity: 1 };
      case 'dim': return { stroke: theme.edge, width: 5, dash: undefined, opacity: 0.25 };
      case 'muted': return { stroke: '#C5D0E3', width: 6, dash: undefined, opacity: 1 };
      default: return { stroke: theme.edge, width: 6, dash: undefined, opacity: 1 };
    }
  };
  const markerTones: EdgeTone[] = ['default', 'active', 'chosen', 'new', 'cycle', 'bad', 'hint', 'dim', 'muted', 'ghost'];

  const toSvg = (clientX: number, clientY: number) => {
    const svg = svgRef.current!;
    const pt = svg.createSVGPoint();
    pt.x = clientX;
    pt.y = clientY;
    const m = svg.getScreenCTM();
    const p = m ? pt.matrixTransform(m.inverse()) : pt;
    return { x: p.x, y: p.y };
  };

  const nodeAt = (x: number, y: number) => {
    let best: CanvasNode | null = null;
    let bestD = r + 16;
    for (const n of nodes) {
      const d = Math.hypot(n.x - x, n.y - y);
      if (d < bestD) {
        best = n;
        bestD = d;
      }
    }
    return best;
  };

  const onNodePointerDown = (e: ReactPointerEvent, id: string) => {
    e.stopPropagation();
    if (e.button !== undefined && e.button > 0) return;
    svgRef.current?.setPointerCapture(e.pointerId);
    const p = toSvg(e.clientX, e.clientY);
    drag.current = { id, sx: p.x, sy: p.y, moved: false };
  };

  const onPointerMove = (e: ReactPointerEvent) => {
    const p = toSvg(e.clientX, e.clientY);
    if (pendingFrom) setHoverPt(p);
    const d = drag.current;
    if (!d) return;
    if (!d.moved && Math.hypot(p.x - d.sx, p.y - d.sy) > 10) d.moved = true;
    if (!d.moved) return;
    if (onNodeMove) {
      onNodeMove(d.id, Math.max(r + 6, Math.min(VIEW_W - r - 6, p.x)), Math.max(r + 6, Math.min(VIEW_H - r - 24, p.y)));
    } else if (onConnect) {
      setRubber({ from: d.id, x: p.x, y: p.y });
    }
  };

  const onPointerUp = (e: ReactPointerEvent) => {
    const d = drag.current;
    drag.current = null;
    setRubber(null);
    const p = toSvg(e.clientX, e.clientY);
    if (d) {
      if (!d.moved) onNodeTap?.(d.id);
      else if (onConnect && !onNodeMove) {
        const target = nodeAt(p.x, p.y);
        if (target && target.id !== d.id) onConnect(d.id, target.id);
      }
      return;
    }
    const b = bgDown.current;
    bgDown.current = null;
    if (b && Math.hypot(p.x - b.x, p.y - b.y) < 12) onBackgroundTap?.(p);
  };

  const onBgPointerDown = (e: ReactPointerEvent) => {
    bgDown.current = toSvg(e.clientX, e.clientY);
  };

  const keyActivate = (e: KeyboardEvent, fn?: () => void) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      fn?.();
    }
  };

  const pending = pendingFrom ? pos.get(pendingFrom) : null;
  const tokenNode = token ? pos.get(token) : null;

  return (
    <svg
      ref={svgRef}
      viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
      className={`gq-canvas block h-auto w-full ${className ?? ''}`}
      role="group"
      aria-label={ariaLabel}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={() => {
        drag.current = null;
        setRubber(null);
      }}
      onPointerLeave={() => setHoverPt(null)}
    >
      <defs>
        <pattern id={`${uid}-dots`} width="25" height="25" patternUnits="userSpaceOnUse">
          <circle cx="2" cy="2" r="1.6" fill={theme.primary} opacity="0.16" />
        </pattern>
        {/* Vertex volume: light from the top-left, shade at the bottom. */}
        <radialGradient id={`${uid}-shine`} cx="34%" cy="26%" r="72%">
          <stop offset="0%" stopColor="#fff" stopOpacity="0.55" />
          <stop offset="45%" stopColor="#fff" stopOpacity="0.08" />
          <stop offset="70%" stopColor="#000" stopOpacity="0" />
          <stop offset="100%" stopColor="#000" stopOpacity="0.28" />
        </radialGradient>
        <radialGradient id={`${uid}-vignette`} cx="50%" cy="45%" r="75%">
          <stop offset="55%" stopColor={theme.primary} stopOpacity="0" />
          <stop offset="100%" stopColor={theme.primary} stopOpacity="0.2" />
        </radialGradient>
        <linearGradient id={`${uid}-boardlight`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#fff" stopOpacity="0.7" />
          <stop offset="40%" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
        {markerTones.map((tone) => (
          <marker key={tone} id={`${uid}-arrow-${tone}`} viewBox="-1 -1 12 12" refX="5" refY="5" markerWidth="2.9" markerHeight="2.9" orient="auto">
            <path d="M0,0 L10,5 L0,10 L2.5,5 z" fill={edgeStyle(tone).stroke} stroke="#1E2A4A" strokeWidth={1.1} strokeLinejoin="round" opacity={edgeStyle(tone).opacity} />
          </marker>
        ))}
      </defs>

      {/* Board: themed surface, dot grid, top light and a soft vignette */}
      <rect
        x="0"
        y="0"
        width={VIEW_W}
        height={VIEW_H}
        rx="26"
        fill={bare ? 'transparent' : theme.board}
        onPointerDown={onBgPointerDown}
      />
      {!bare && (
        <g pointerEvents="none">
          <rect x="0" y="0" width={VIEW_W} height={VIEW_H} rx="26" fill={`url(#${uid}-dots)`} />
          <rect x="0" y="0" width={VIEW_W} height={VIEW_H} rx="26" fill={`url(#${uid}-vignette)`} />
          <rect x="0" y="0" width={VIEW_W} height={VIEW_H} rx="26" fill={`url(#${uid}-boardlight)`} />
        </g>
      )}
      {underlay}

      {/* Edges drawn as cartoon roads: soft drop shadow, ink outline, colour, gloss line */}
      <g>
        {geoms.map(({ edge, d }) => {
          const v = edgeVisuals[edge.id] ?? {};
          const tone = v.tone ?? 'default';
          const st = edgeStyle(tone);
          const animate = !reduced && (tone === 'active' || tone === 'chosen' || tone === 'new' || tone === 'cycle');
          const outlined = tone !== 'ghost' && tone !== 'hint';
          const soft = tone === 'muted' || tone === 'dim';
          return (
            <g key={edge.id} opacity={st.opacity}>
              {outlined && <path d={d} fill="none" stroke="#1E2A4A" strokeOpacity={0.16} strokeWidth={st.width + 10} strokeLinecap="round" transform="translate(0 5)" />}
              {outlined && <path d={d} fill="none" stroke="#1E2A4A" strokeOpacity={soft ? 0.35 : 1} strokeWidth={st.width + 5} strokeLinecap="round" />}
              <motion.path
                key={`${edge.id}-${tone}`}
                d={d}
                fill="none"
                stroke={st.stroke}
                strokeWidth={st.width}
                strokeLinecap="round"
                strokeDasharray={st.dash}
                className={tone === 'hint' ? 'gq-march' : undefined}
                markerEnd={directed ? `url(#${uid}-arrow-${tone})` : undefined}
                initial={animate ? { pathLength: 0 } : false}
                animate={animate ? { pathLength: 1 } : undefined}
                transition={{ duration: 0.35, ease: 'easeOut' }}
              />
              {outlined && !soft && tone !== 'bad' && (
                <path d={d} fill="none" stroke="#fff" strokeOpacity={0.35} strokeWidth={Math.max(1.6, st.width * 0.22)} strokeLinecap="round" transform="translate(0 -1.6)" pointerEvents="none" />
              )}
            </g>
          );
        })}
      </g>

      {/* Edge hit areas, weights and badges (above edges, below nodes) */}
      <g>
        {geoms.map(({ edge, d, label }) => {
          const v = edgeVisuals[edge.id] ?? {};
          const tone = v.tone ?? 'default';
          const interactive = !!onEdgeTap;
          const aria = edgeAria?.(edge) ?? `Edge ${edge.from} to ${edge.to}`;
          return (
            <g key={edge.id}>
              {interactive && (
                <path
                  d={d}
                  fill="none"
                  stroke="transparent"
                  strokeWidth={26}
                  className="gq-edge-hit gq-focusable"
                  onClick={() => onEdgeTap?.(edge.id)}
                  tabIndex={edgesInteractive ? 0 : -1}
                  role={edgesInteractive ? 'button' : undefined}
                  aria-label={edgesInteractive ? aria : undefined}
                  onKeyDown={(e) => keyActivate(e, () => onEdgeTap?.(edge.id))}
                />
              )}
              {showWeights && edge.weight !== undefined && (
                <g transform={`translate(${label.x} ${label.y}) scale(${Math.min(tk, 1.5)})`} pointerEvents="none">
                  <rect x={-18} y={-12} width={36} height={28} rx={10} fill="#1E2A4A" opacity={0.3} />
                  <rect x={-18} y={-15} width={36} height={28} rx={10} fill={tone === 'active' ? '#FFE79A' : tone === 'chosen' ? '#DCE7FF' : '#fff'} stroke="#1E2A4A" strokeWidth={2.5} />
                  <text textAnchor="middle" dominantBaseline="central" y={-1} fontFamily="Fredoka, Nunito, sans-serif" fontWeight={600} fontSize={17} fill="#1E2A4A">
                    {edge.weight}
                  </text>
                </g>
              )}
              {v.badge !== undefined && (
                <g transform={`translate(${label.x + (showWeights ? 24 * k : 0)} ${label.y - (showWeights ? 20 * k : 0)}) scale(${k})`} pointerEvents="none">
                  <circle cy={1.5} r={12.5} fill="#1E2A4A" />
                  <circle r={12} fill="#FFC83D" stroke="#1E2A4A" strokeWidth={2.5} />
                  <text textAnchor="middle" dominantBaseline="central" fontSize={13} fontWeight={600} fill="#1E2A4A" fontFamily="Fredoka, Nunito, sans-serif">
                    {v.badge}
                  </text>
                </g>
              )}
            </g>
          );
        })}
      </g>

      {/* Rubber band while dragging or waiting for the second tap */}
      {rubber && pos.get(rubber.from) && (
        <line x1={pos.get(rubber.from)!.x} y1={pos.get(rubber.from)!.y} x2={rubber.x} y2={rubber.y} stroke={theme.primary} strokeWidth={6} strokeDasharray="10 8" strokeLinecap="round" pointerEvents="none" />
      )}
      {!rubber && pending && hoverPt && (
        <line x1={pending.x} y1={pending.y} x2={hoverPt.x} y2={hoverPt.y} stroke={theme.primary} strokeWidth={5} strokeDasharray="10 8" strokeLinecap="round" opacity={0.6} pointerEvents="none" />
      )}

      {/* Nodes */}
      <g>
        {nodes.map((n) => {
          const v = nodeVisuals[n.id] ?? {};
          const tone = v.tone ?? 'default';
          const ring = NODE_RING[tone];
          const fill = v.fill ?? n.color ?? (tone === 'visited' ? theme.deep : theme.primary);
          const Icon = n.icon ? ICONS[n.icon] : null;
          const symbol = v.symbol !== undefined ? PALETTE[v.symbol] : null;
          return (
            <g
              key={n.id}
              transform={`translate(${n.x} ${n.y})`}
              className="gq-node gq-focusable"
              opacity={tone === 'dim' ? 0.35 : 1}
              tabIndex={0}
              role="button"
              aria-label={nodeAria?.(n) ?? n.label ?? n.id}
              aria-pressed={tone === 'selected' ? true : undefined}
              onPointerDown={(e) => onNodePointerDown(e, n.id)}
              onKeyDown={(e) => {
                keyActivate(e, () => onNodeTap?.(n.id));
                onNodeKey?.(n.id, e);
              }}
            >
              <circle r={r + 14} fill="transparent" />
              {(tone === 'selected' || tone === 'current' || tone === 'hint') && !reduced && (
                <circle r={r + 4} fill="none" stroke={ring!.color} strokeWidth={4} className="gq-pulse-ring" pointerEvents="none" />
              )}
              <circle className="gq-focus-ring" r={r + 11} fill="none" stroke="#1E2A4A" strokeWidth={3} strokeDasharray="5 4" opacity={0} />
              {/* Glossy 3D vertex: ground shadow, ink outline, white rim, colour, light and shade */}
              <g className="gq-node-body">
                <ellipse cy={r * 0.92} rx={r * 0.95} ry={r * 0.34} fill="#1E2A4A" opacity={0.2} />
                {ring && <circle r={r + 9} fill="none" stroke={ring.color} strokeWidth={6} strokeDasharray={ring.dash} />}
                <circle cy={2.5} r={r + 4} fill="#1E2A4A" />
                <circle r={r + 4} fill="#1E2A4A" />
                <circle r={r + 1} fill="#fff" />
                <circle r={r - 2.5} fill={fill} />
                <circle r={r - 2.5} fill={`url(#${uid}-shine)`} pointerEvents="none" />
                <ellipse cx={-r * 0.3} cy={-r * 0.46} rx={r * 0.38} ry={r * 0.17} fill="#fff" opacity={0.55} transform={`rotate(-24 ${-r * 0.3} ${-r * 0.46})`} pointerEvents="none" />
                <g transform={`scale(${k})`}>
                  {symbol ? (
                    <g transform={labelInside ? 'translate(0 -12) scale(0.7)' : undefined}>
                      <ShapeMark shape={symbol.shape} size={15} />
                    </g>
                  ) : (
                    Icon && (
                      <g>
                        <Icon x={-13} y={-11} width={26} height={26} color="#1E2A4A" strokeWidth={3.4} opacity={0.35} aria-hidden="true" />
                        <Icon x={-13} y={-13} width={26} height={26} color="#fff" strokeWidth={2.6} aria-hidden="true" />
                      </g>
                    )
                  )}
                  {labelInside && n.label && (
                    <text y={symbol ? 9 : 1} textAnchor="middle" dominantBaseline="central" fontFamily="Fredoka, Nunito, sans-serif" fontWeight={600} fontSize={symbol ? 17 : 25} fill="#fff" stroke="#1E2A4A" strokeWidth={symbol ? 3 : 4} strokeLinejoin="round" paintOrder="stroke" pointerEvents="none">
                      {n.label}
                    </text>
                  )}
                </g>
              </g>
              {n.label && !labelInside && (() => {
                // Name plate: a white tag with an ink outline under the vertex.
                const h = labelSize + 9;
                const w = n.label.length * labelSize * 0.56 + 18;
                const top = r + 9;
                return (
                  <g pointerEvents="none">
                    <rect x={-w / 2} y={top + 2.5} width={w} height={h} rx={h / 2} fill="#1E2A4A" opacity={0.25} />
                    <rect x={-w / 2} y={top} width={w} height={h} rx={h / 2} fill="#fff" stroke="#1E2A4A" strokeWidth={2.4} />
                    <text y={top + h / 2 + 0.5} textAnchor="middle" dominantBaseline="central" fontFamily="Nunito, sans-serif" fontWeight={800} fontSize={labelSize} fill="#1E2A4A">
                      {n.label}
                    </text>
                  </g>
                );
              })()}
              {v.badge !== undefined && (
                <g transform={`translate(${r * 0.8} ${-r * 0.8}) scale(${k})`} pointerEvents="none">
                  <circle cy={1.5} r={13.5} fill="#1E2A4A" />
                  <circle r={13} fill="#FFC83D" stroke="#1E2A4A" strokeWidth={2.5} />
                  <text textAnchor="middle" dominantBaseline="central" fontSize={13} fontWeight={600} fill="#1E2A4A" fontFamily="Fredoka, Nunito, sans-serif">
                    {v.badge}
                  </text>
                </g>
              )}
            </g>
          );
        })}
      </g>

      {/* Explorer token */}
      {tokenNode && (
        <motion.g
          initial={false}
          animate={{ x: tokenNode.x - r * 0.95, y: tokenNode.y - r * 0.95, scale: k }}
          transition={{ type: 'spring', stiffness: 260, damping: 22 }}
          pointerEvents="none"
        >
          <ellipse cy={15} rx={12} ry={4} fill="#1E2A4A" opacity={0.25} />
          <circle r={16} fill="#FFC83D" stroke="#1E2A4A" strokeWidth={3} />
          <ellipse cx={-5} cy={-8} rx={6} ry={3} fill="#fff" opacity={0.6} />
          <circle cx={-5} cy={-1} r={2.4} fill="#1E2A4A" />
          <circle cx={5} cy={-1} r={2.4} fill="#1E2A4A" />
          <path d="M-6 5 Q0 10 6 5" fill="none" stroke="#1E2A4A" strokeWidth={2.2} strokeLinecap="round" />
        </motion.g>
      )}
    </svg>
  );
}
