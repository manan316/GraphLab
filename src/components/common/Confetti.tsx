import { useMemo } from 'react';

/** Lightweight CSS confetti. Skipped entirely when motion is reduced. */
export function Confetti({ active, reduced, pieces = 70 }: { active: boolean; reduced: boolean; pieces?: number }) {
  const bits = useMemo(
    () =>
      Array.from({ length: pieces }, (_, i) => ({
        left: Math.random() * 100,
        delay: Math.random() * 0.6,
        dur: 1.8 + Math.random() * 1.6,
        dx: `${(Math.random() - 0.5) * 220}px`,
        rot: `${(Math.random() - 0.5) * 1080}deg`,
        color: ['#2F6BFF', '#7B4DFF', '#FFC83D', '#22B573', '#FF8A3D', '#E0457B'][i % 6],
        w: 8 + Math.random() * 8,
        round: Math.random() < 0.35,
      })),
    [pieces],
  );
  if (!active || reduced) return null;
  return (
    <div className="pointer-events-none fixed inset-0 z-[60] overflow-hidden" aria-hidden="true">
      {bits.map((b, i) => (
        <span
          key={i}
          style={{
            position: 'absolute',
            top: 0,
            left: `${b.left}%`,
            width: b.w,
            height: b.round ? b.w : b.w * 0.45,
            background: b.color,
            borderRadius: b.round ? '50%' : 2,
            animation: `gq-confetti ${b.dur}s cubic-bezier(.2,.6,.4,1) ${b.delay}s forwards`,
            ['--dx' as string]: b.dx,
            ['--rot' as string]: b.rot,
          }}
        />
      ))}
    </div>
  );
}
