/**
 * A floating sky island with a little scene for each world. Drawn around
 * (0, 0): the grassy top sits at y = 0, the rock hangs below, the scenery
 * stands above. Locked islands are drawn in stone grey.
 */
import type { WorldId } from '../../types/puzzle';

const INK = '#1E2A4A';

const TOPS: Record<WorldId, { top: string; light: string }> = {
  village: { top: '#6CCB5F', light: '#9BE08C' },
  islands: { top: '#F3D58A', light: '#FBE9B8' },
  rainbow: { top: '#F59CC0', light: '#FBC6DB' },
  forest: { top: '#3E9B4F', light: '#69BF74' },
  city: { top: '#B3A3F0', light: '#D2C8FA' },
  arena: { top: '#F2B544', light: '#F9D687' },
};

function House({ x, y, roof, s = 1 }: { x: number; y: number; roof: string; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <rect x={-16} y={-24} width={32} height={26} rx={3} fill="#FFF6E0" stroke={INK} strokeWidth={3} />
      <path d="M-22 -22 L0 -42 L22 -22 Z" fill={roof} stroke={INK} strokeWidth={3} strokeLinejoin="round" />
      <rect x={-5} y={-12} width={10} height={14} rx={2} fill="#2F6BFF" stroke={INK} strokeWidth={2} />
    </g>
  );
}

function Pine({ x, y, s = 1, c = '#2F8F46' }: { x: number; y: number; s?: number; c?: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <rect x={-4} y={-6} width={8} height={10} fill="#8C6E4E" stroke={INK} strokeWidth={2} />
      <path d="M0 -52 L20 -20 L11 -20 L24 -4 L-24 -4 L-11 -20 L-20 -20 Z" fill={c} stroke={INK} strokeWidth={3} strokeLinejoin="round" />
    </g>
  );
}

function Scenery({ world, grey }: { world: WorldId; grey: boolean }) {
  const g = (c: string) => (grey ? '#AEB8C9' : c);
  switch (world) {
    case 'village':
      return (
        <g>
          <House x={-34} y={-4} roof={g('#E0457B')} />
          <House x={18} y={-8} roof={g('#7B4DFF')} s={1.15} />
          <Pine x={56} y={-2} s={0.7} c={g('#22B573')} />
        </g>
      );
    case 'islands':
      return (
        <g>
          <ellipse cx={-28} cy={-4} rx={30} ry={9} fill={g('#4DB6F0')} stroke={INK} strokeWidth={3} />
          <path d="M20 0 Q26 -30 22 -58" fill="none" stroke={INK} strokeWidth={8} strokeLinecap="round" />
          <path d="M20 0 Q26 -30 22 -58" fill="none" stroke={g('#A0703F')} strokeWidth={4.5} strokeLinecap="round" />
          {[-70, -25, 20, 65, 110].map((a) => (
            <path key={a} d="M22 -58 q18 -12 36 4" fill="none" stroke={g('#22B573')} strokeWidth={7} strokeLinecap="round" transform={`rotate(${a} 22 -58)`} />
          ))}
          <circle cx={22} cy={-58} r={5} fill={g('#8A5A2B')} stroke={INK} strokeWidth={2} />
        </g>
      );
    case 'rainbow':
      return (
        <g>
          {['#E0457B', '#FFC83D', '#22B573', '#2F6BFF'].map((c, i) => (
            <path key={c} d={`M${-62 + i * 7} -2 A${62 - i * 7} ${62 - i * 7} 0 0 1 ${62 - i * 7} -2`} fill="none" stroke={g(c)} strokeWidth={7} opacity={0.9} />
          ))}
          <rect x={-22} y={-40} width={44} height={38} fill="#FFF" stroke={INK} strokeWidth={3} />
          <rect x={-32} y={-60} width={16} height={58} fill="#FFF" stroke={INK} strokeWidth={3} />
          <rect x={16} y={-60} width={16} height={58} fill="#FFF" stroke={INK} strokeWidth={3} />
          <path d="M-35 -60 L-24 -76 L-13 -60 Z M13 -60 L24 -76 L35 -60 Z" fill={g('#7B4DFF')} stroke={INK} strokeWidth={3} strokeLinejoin="round" />
          <path d="M-8 -2 V-16 A8 8 0 0 1 8 -16 V-2 Z" fill={g('#E0457B')} stroke={INK} strokeWidth={2.5} />
        </g>
      );
    case 'forest':
      return (
        <g>
          <Pine x={-38} y={-2} s={0.95} c={g('#2F8F46')} />
          <Pine x={2} y={-6} s={1.25} c={g('#3BAA55')} />
          <Pine x={42} y={-2} s={0.85} c={g('#2F8F46')} />
          <g transform="translate(-6 -4)">
            <rect x={-9} y={-10} width={18} height={12} rx={2} fill={g('#C98A2E')} stroke={INK} strokeWidth={2.5} />
            <rect x={-9} y={-16} width={18} height={7} rx={3} fill={g('#E0A43F')} stroke={INK} strokeWidth={2.5} />
          </g>
        </g>
      );
    case 'city':
      return (
        <g>
          {[
            [-50, 46, 26],
            [-20, 70, 30],
            [16, 56, 26],
            [44, 38, 22],
          ].map(([x, h, w], i) => (
            <g key={i}>
              <rect x={x} y={-h} width={w} height={h} rx={3} fill={g(i % 2 ? '#7B4DFF' : '#9C86EE')} stroke={INK} strokeWidth={3} />
              {Array.from({ length: Math.floor(h / 14) }, (_, r) => (
                <rect key={r} x={x + 6} y={-h + 7 + r * 14} width={w - 12} height={6} rx={1.5} fill={grey ? '#D5DCE7' : '#FFF3A6'} />
              ))}
            </g>
          ))}
          <line x1={-5} y1={-70} x2={-5} y2={-86} stroke={INK} strokeWidth={3} />
          <circle cx={-5} cy={-88} r={4} fill={g('#22D3EE')} stroke={INK} strokeWidth={2} />
        </g>
      );
    case 'arena':
      return (
        <g>
          <rect x={-24} y={-20} width={48} height={20} rx={3} fill={g('#7B4DFF')} stroke={INK} strokeWidth={3} />
          <path d="M-22 -66 H22 V-56 Q22 -30 0 -28 Q-22 -30 -22 -56 Z" fill={g('#FFC83D')} stroke={INK} strokeWidth={3} strokeLinejoin="round" />
          <path d="M-22 -60 Q-38 -60 -34 -46 Q-30 -36 -18 -38 M22 -60 Q38 -60 34 -46 Q30 -36 18 -38" fill="none" stroke={INK} strokeWidth={3} />
          <rect x={-6} y={-30} width={12} height={10} fill={g('#E5A400')} stroke={INK} strokeWidth={2.5} />
          <path d="M-8 -54 L0 -60 L8 -54" fill="none" stroke="#fff" strokeWidth={3} strokeLinecap="round" opacity={0.7} />
        </g>
      );
  }
}

export function Island({ world, locked = false }: { world: WorldId; locked?: boolean }) {
  const t = TOPS[world];
  const top = locked ? '#B9C4D6' : t.top;
  const light = locked ? '#D3DBE7' : t.light;
  const rock = locked ? '#8D97AA' : '#B9804F';
  const rockDark = locked ? '#737D90' : '#93613A';
  return (
    <g>
      {/* hanging rock */}
      <path d="M-88 2 Q-84 34 -50 54 Q-30 84 -8 104 Q2 112 10 100 Q34 78 52 54 Q84 36 88 2 Z" fill={rock} stroke={INK} strokeWidth={4} strokeLinejoin="round" />
      <path d="M-60 30 Q-30 44 -6 40 M12 62 Q30 56 44 44 M-30 66 Q-14 72 0 70" fill="none" stroke={rockDark} strokeWidth={4} strokeLinecap="round" />
      {/* grassy top */}
      <ellipse cx={0} cy={2} rx={92} ry={28} fill={top} stroke={INK} strokeWidth={4} />
      <ellipse cx={-14} cy={-4} rx={60} ry={12} fill={light} opacity={0.8} />
      <Scenery world={world} grey={locked} />
    </g>
  );
}
