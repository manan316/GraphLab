/**
 * Illustrated scenery for each world, drawn in SVG so it is crisp at any size
 * and costs nothing to download. Decorative only (aria-hidden).
 */
import type { WorldId } from '../../types/puzzle';

const W = 1000;
const H = 620;

function House({ x, y, s = 1, roof = '#E0457B' }: { x: number; y: number; s?: number; roof?: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <rect x="-22" y="-26" width="44" height="34" rx="4" fill="#FFF6E0" stroke="#1E2A4A" strokeWidth="3" />
      <path d="M-30 -24 L0 -50 L30 -24 Z" fill={roof} stroke="#1E2A4A" strokeWidth="3" strokeLinejoin="round" />
      <rect x="-6" y="-10" width="12" height="18" rx="2" fill="#2F6BFF" />
    </g>
  );
}

function Pine({ x, y, s = 1, c = '#2F8F46' }: { x: number; y: number; s?: number; c?: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <rect x="-5" y="0" width="10" height="18" fill="#8C6E4E" />
      <path d="M0 -70 L30 -20 L16 -20 L36 6 L-36 6 L-16 -20 L-30 -20 Z" fill={c} stroke="#1B5A2B" strokeWidth="3" strokeLinejoin="round" />
    </g>
  );
}

function Palm({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M0 0 Q6 -30 2 -60" fill="none" stroke="#8A6A4A" strokeWidth="7" strokeLinecap="round" />
      {[-60, -20, 20, 60, 100].map((a) => (
        <path key={a} d="M2 -60 q20 -12 40 4" fill="none" stroke="#22B573" strokeWidth="7" strokeLinecap="round" transform={`rotate(${a} 2 -60)`} />
      ))}
    </g>
  );
}

export function WorldBackdrop({ world, className = '' }: { world: WorldId; className?: string }) {
  return (
    <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid slice" className={`absolute inset-0 h-full w-full ${className}`} aria-hidden="true">
      {world === 'village' && (
        <g>
          <rect width={W} height={H} fill="#DDF3FF" />
          <circle cx="860" cy="110" r="56" fill="#FFC83D" />
          <path d={`M0 380 Q200 300 420 360 T${W} 330 V${H} H0 Z`} fill="#9BE0B0" />
          <path d={`M0 470 Q260 400 520 460 T${W} 440 V${H} H0 Z`} fill="#6CCB8E" />
          <House x={150} y={350} s={1.1} />
          <House x={320} y={320} roof="#7B4DFF" />
          <House x={700} y={330} s={0.9} roof="#FF8A3D" />
          <House x={880} y={300} s={1.05} />
          <Pine x={520} y={350} s={0.8} c="#22B573" />
        </g>
      )}
      {world === 'islands' && (
        <g>
          <rect width={W} height={H} fill="#BDE8FA" />
          {Array.from({ length: 9 }, (_, i) => (
            <path key={i} d={`M-20 ${120 + i * 60} q30 -14 60 0 t60 0 t60 0 t60 0 t60 0 t60 0 t60 0 t60 0 t60 0 t60 0 t60 0 t60 0 t60 0 t60 0 t60 0 t60 0 t60 0 t60 0`} fill="none" stroke="#fff" strokeWidth="4" opacity="0.5" />
          ))}
          <ellipse cx="180" cy="430" rx="130" ry="45" fill="#F6DFA4" />
          <ellipse cx="760" cy="200" rx="110" ry="38" fill="#F6DFA4" />
          <ellipse cx="560" cy="510" rx="90" ry="30" fill="#F6DFA4" />
          <Palm x={170} y={420} />
          <Palm x={770} y={190} s={0.9} />
        </g>
      )}
      {world === 'rainbow' && (
        <g>
          <rect width={W} height={H} fill="#FFE7F1" />
          {['#E0457B', '#FF8A3D', '#FFC83D', '#22B573', '#2F6BFF', '#7B4DFF'].map((c, i) => (
            <path key={c} d={`M${120 + i * 26} 620 A${380 - i * 26} ${380 - i * 26} 0 0 1 ${880 - i * 26} 620`} fill="none" stroke={c} strokeWidth="24" opacity="0.55" />
          ))}
          <g transform="translate(500 470)">
            <rect x="-80" y="-60" width="160" height="110" fill="#FFF" stroke="#1E2A4A" strokeWidth="4" />
            <rect x="-110" y="-120" width="50" height="170" fill="#FFF" stroke="#1E2A4A" strokeWidth="4" />
            <rect x="60" y="-120" width="50" height="170" fill="#FFF" stroke="#1E2A4A" strokeWidth="4" />
            <path d="M-118 -120 L-85 -165 L-52 -120 Z M52 -120 L85 -165 L118 -120 Z" fill="#7B4DFF" stroke="#1E2A4A" strokeWidth="4" strokeLinejoin="round" />
            <path d="M-20 50 V0 A20 20 0 0 1 20 0 V50 Z" fill="#E0457B" />
          </g>
        </g>
      )}
      {world === 'forest' && (
        <g>
          <rect width={W} height={H} fill="#DFF2DA" />
          {Array.from({ length: 12 }, (_, i) => (
            <Pine key={`b${i}`} x={40 + i * 88} y={300 + (i % 3) * 14} s={1.1} c="#6CBF7A" />
          ))}
          <path d={`M0 420 Q300 380 600 420 T${W} 410 V${H} H0 Z`} fill="#9BD08F" />
          {Array.from({ length: 9 }, (_, i) => (
            <Pine key={`f${i}`} x={70 + i * 115} y={520 + (i % 2) * 20} s={1.35} />
          ))}
        </g>
      )}
      {world === 'city' && (
        <g>
          <rect width={W} height={H} fill="#E7E1FF" />
          <circle cx="160" cy="120" r="44" fill="#FFF" opacity="0.8" />
          {[
            [40, 260, 90], [140, 200, 70], [220, 300, 110], [340, 160, 80], [430, 240, 100],
            [540, 190, 70], [620, 280, 120], [750, 210, 80], [840, 250, 110], [940, 180, 70],
          ].map(([x, h, w], i) => (
            <g key={i}>
              <rect x={x} y={H - h - 40} width={w} height={h + 40} fill={i % 2 ? '#B9A8F5' : '#9C86EE'} />
              {Array.from({ length: Math.floor(h / 40) }, (_, r) =>
                Array.from({ length: Math.floor(w / 30) }, (_, c) => (
                  <rect key={`${r}-${c}`} x={x + 10 + c * 28} y={H - h - 20 + r * 40} width="12" height="16" rx="2" fill={(r + c + i) % 3 ? '#FFF6C9' : '#7A66D6'} />
                )),
              )}
            </g>
          ))}
        </g>
      )}
      {world === 'arena' && (
        <g>
          <rect width={W} height={H} fill="#FFEFD2" />
          {Array.from({ length: 16 }, (_, i) => (
            <path key={i} d={`M500 700 L${-200 + i * 95} -40 L${-150 + i * 95} -40 Z`} fill="#FFD27A" opacity="0.45" />
          ))}
          <ellipse cx="500" cy="640" rx="560" ry="170" fill="#F3B451" />
          <ellipse cx="500" cy="660" rx="440" ry="110" fill="#F7CB76" />
        </g>
      )}
    </svg>
  );
}
