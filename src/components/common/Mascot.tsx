/**
 * Nodi — the game's guide. A friendly vertex holding two edges with little
 * neighbour nodes, so the mascot itself is a tiny graph.
 */
import type { ReactNode } from 'react';

export type Mood = 'happy' | 'think' | 'cheer' | 'oops';

export function Mascot({ mood = 'happy', size = 96, className = '' }: { mood?: Mood; size?: number; className?: string }) {
  const armUp = mood === 'cheer';
  return (
    <svg width={size} height={size} viewBox="0 0 120 120" className={className} aria-hidden="true">
      {/* edges (arms) */}
      <g stroke="#1E2A4A" strokeWidth="5" strokeLinecap="round">
        <line x1="34" y1="70" x2={armUp ? 12 : 10} y2={armUp ? 30 : 88} />
        <line x1="86" y1="70" x2={armUp ? 108 : 110} y2={armUp ? 30 : 88} />
      </g>
      {/* neighbour nodes (hands) */}
      <circle cx={armUp ? 12 : 10} cy={armUp ? 30 : 88} r="10" fill="#FFC83D" stroke="#fff" strokeWidth="3" />
      <circle cx={armUp ? 108 : 110} cy={armUp ? 30 : 88} r="10" fill="#7B4DFF" stroke="#fff" strokeWidth="3" />
      {/* body */}
      <defs>
        <radialGradient id="nodi-body" cx="38%" cy="32%" r="75%">
          <stop offset="0%" stopColor="#7FA6FF" />
          <stop offset="55%" stopColor="#2F6BFF" />
          <stop offset="100%" stopColor="#1B45B8" />
        </radialGradient>
      </defs>
      <circle cx="60" cy="67" r="38" fill="#1E2A4A" opacity="0.22" />
      <circle cx="60" cy="62" r="40.5" fill="#1E2A4A" />
      <circle cx="60" cy="62" r="38" fill="url(#nodi-body)" stroke="#fff" strokeWidth="4" />
      <ellipse cx="46" cy="43" rx="14" ry="8" fill="#fff" opacity="0.45" transform="rotate(-20 46 43)" />
      {/* eyes (they blink) */}
      <g className="gq-blink">
        <ellipse cx="47" cy="58" rx="9" ry={mood === 'oops' ? 7 : 10} fill="#fff" />
        <ellipse cx="73" cy="58" rx="9" ry={mood === 'oops' ? 7 : 10} fill="#fff" />
        <circle cx={mood === 'think' ? 50 : 48} cy={mood === 'think' ? 54 : 60} r="4.5" fill="#1E2A4A" />
        <circle cx={mood === 'think' ? 76 : 74} cy={mood === 'think' ? 54 : 60} r="4.5" fill="#1E2A4A" />
        <circle cx={mood === 'think' ? 51.5 : 49.5} cy={mood === 'think' ? 52.5 : 58.5} r="1.6" fill="#fff" />
        <circle cx={mood === 'think' ? 77.5 : 75.5} cy={mood === 'think' ? 52.5 : 58.5} r="1.6" fill="#fff" />
      </g>
      {mood === 'oops' && (
        <g stroke="#1E2A4A" strokeWidth="3" strokeLinecap="round">
          <line x1="39" y1="45" x2="53" y2="48" />
          <line x1="81" y1="45" x2="67" y2="48" />
        </g>
      )}
      {/* cheeks */}
      <circle cx="38" cy="74" r="5" fill="#FF8FB1" opacity="0.8" />
      <circle cx="82" cy="74" r="5" fill="#FF8FB1" opacity="0.8" />
      {/* mouth */}
      {mood === 'cheer' && <path d="M48 74 Q60 90 72 74 Z" fill="#1E2A4A" />}
      {mood === 'happy' && <path d="M50 76 Q60 84 70 76" fill="none" stroke="#1E2A4A" strokeWidth="4" strokeLinecap="round" />}
      {mood === 'think' && <circle cx="62" cy="78" r="4" fill="#1E2A4A" />}
      {mood === 'oops' && <path d="M51 80 Q60 75 69 80" fill="none" stroke="#1E2A4A" strokeWidth="4" strokeLinecap="round" />}
      {/* antenna */}
      <line x1="60" y1="24" x2="60" y2="12" stroke="#1E2A4A" strokeWidth="4" strokeLinecap="round" />
      <circle cx="60" cy="10" r="6" fill="#22B573" stroke="#fff" strokeWidth="2.5" />
    </svg>
  );
}

/** Speech bubble next to Nodi. */
export function MascotSays({ mood = 'happy', children, size = 72 }: { mood?: Mood; children: ReactNode; size?: number }) {
  return (
    <div className="flex items-start gap-3">
      <Mascot mood={mood} size={size} className="gq-bob shrink-0" />
      <div className="relative mt-1 min-w-0 flex-1 rounded-[20px] border-[3px] border-ink bg-white px-4 py-3 text-[0.98rem] leading-snug shadow-[0_4px_0_#1E2A4A]">
        <span className="absolute -left-[12px] top-5 h-4 w-4 rotate-45 border-b-[3px] border-l-[3px] border-ink bg-white" aria-hidden="true" />
        {children}
      </div>
    </div>
  );
}
