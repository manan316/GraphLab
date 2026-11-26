/**
 * The game world behind every screen: a bright sky with slowly drifting
 * clouds, faint graph "constellations" and a soft horizon glow.
 * Purely decorative (aria-hidden) and frozen when motion is reduced.
 */
const CLOUDS = [
  { top: '6%', scale: 1.1, dur: 120, delay: -20, opacity: 0.95 },
  { top: '18%', scale: 0.7, dur: 95, delay: -70, opacity: 0.8 },
  { top: '34%', scale: 1.4, dur: 160, delay: -110, opacity: 0.55 },
  { top: '52%', scale: 0.85, dur: 140, delay: -40, opacity: 0.5 },
  { top: '70%', scale: 1.2, dur: 180, delay: -150, opacity: 0.4 },
];

function Cloud({ scale }: { scale: number }) {
  return (
    <svg width={220 * scale} height={90 * scale} viewBox="0 0 220 90" aria-hidden="true">
      <path
        d="M30 80 Q4 80 6 60 Q8 42 32 44 Q30 18 60 16 Q84 14 92 34 Q104 6 138 10 Q170 14 168 42 Q196 36 206 56 Q214 80 186 80 Z"
        fill="#fff"
      />
      <path d="M30 80 Q4 80 6 60 Q30 72 60 70 Q120 74 206 60 Q214 80 186 80 Z" fill="#DDEEFF" />
    </svg>
  );
}

/** A tiny graph drawn in the sky. */
function Constellation({ x, y, s, rot }: { x: string; y: string; s: number; rot: number }) {
  return (
    <svg className="absolute gq-float" style={{ left: x, top: y, transform: `rotate(${rot}deg)`, animationDuration: `${8 + s * 3}s` }} width={160 * s} height={110 * s} viewBox="0 0 160 110" aria-hidden="true">
      <g stroke="#fff" strokeWidth="3" strokeLinecap="round" opacity="0.55">
        <line x1="20" y1="80" x2="70" y2="20" />
        <line x1="70" y1="20" x2="140" y2="40" />
        <line x1="70" y1="20" x2="100" y2="95" />
        <line x1="20" y1="80" x2="100" y2="95" />
      </g>
      {[
        [20, 80],
        [70, 20],
        [140, 40],
        [100, 95],
      ].map(([cx, cy], i) => (
        <circle key={i} cx={cx} cy={cy} r="7" fill="#fff" className="gq-twinkle" style={{ animationDelay: `${i * 0.6}s`, transformOrigin: `${cx}px ${cy}px` }} />
      ))}
    </svg>
  );
}

export function SkyBackground() {
  return (
    <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden" aria-hidden="true">
      {/* sun glow */}
      <div className="absolute -right-24 -top-24 h-96 w-96 rounded-full" style={{ background: 'radial-gradient(circle, rgb(255 240 170 / 0.85) 0%, rgb(255 230 140 / 0.35) 35%, transparent 70%)' }} />
      <Constellation x="6%" y="22%" s={0.9} rot={-8} />
      <Constellation x="78%" y="48%" s={1.1} rot={12} />
      <Constellation x="40%" y="76%" s={0.8} rot={4} />
      {CLOUDS.map((c, i) => (
        <div key={i} className="gq-sky-cloud absolute left-0" style={{ top: c.top, opacity: c.opacity, animation: `gq-drift ${c.dur}s linear ${c.delay}s infinite` }}>
          <Cloud scale={c.scale} />
        </div>
      ))}
      {/* horizon haze */}
      <div className="absolute inset-x-0 bottom-0 h-1/3" style={{ background: 'linear-gradient(180deg, transparent, rgb(255 255 255 / 0.45))' }} />
    </div>
  );
}
