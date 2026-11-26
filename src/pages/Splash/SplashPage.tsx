/**
 * Title screen: a network of glowing nodes builds itself in the sky, the
 * Graph Quest logo drops in, and Nodi waves. Tap anywhere to start.
 */
import { useEffect } from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { useProgress } from '../../context/ProgressContext';
import { useSettings } from '../../context/SettingsContext';
import { Mascot } from '../../components/common/Mascot';

// A ring of vertices that frames the logo (nothing crosses the title).
const NODES = [
  { x: 70, y: 110, c: '#2F6BFF' },
  { x: 270, y: 40, c: '#7B4DFF' },
  { x: 540, y: 40, c: '#FFC83D' },
  { x: 740, y: 110, c: '#22B573' },
  { x: 760, y: 330, c: '#1E9BD7' },
  { x: 540, y: 420, c: '#E0457B' },
  { x: 270, y: 420, c: '#FF8A3D' },
  { x: 50, y: 330, c: '#22B573' },
];
const EDGES = [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 0], [0, 2], [5, 7]];

export function SplashPage() {
  const navigate = useNavigate();
  const { progress } = useProgress();
  const { settings, reduced } = useSettings();
  const target = progress.player ? '/home' : '/welcome';

  useEffect(() => {
    if (!settings.showSplash) {
      navigate(target, { replace: true });
      return;
    }
    const t = setTimeout(() => navigate(target, { replace: true }), reduced ? 1200 : 4200);
    return () => clearTimeout(t);
  }, [navigate, target, reduced, settings.showSplash]);

  return (
    <button
      className="relative flex min-h-dvh w-full cursor-pointer flex-col items-center justify-center overflow-hidden bg-transparent px-4"
      onClick={() => navigate(target, { replace: true })}
      aria-label="Graph Quest. Tap to start"
    >
      <svg viewBox="0 0 810 460" className="absolute left-1/2 top-1/2 w-[min(1150px,160vw)] -translate-x-1/2 -translate-y-1/2" aria-hidden="true">
        {EDGES.map(([a, b], i) => (
          <g key={i}>
            <motion.line x1={NODES[a].x} y1={NODES[a].y} x2={NODES[b].x} y2={NODES[b].y} stroke="#1E2A4A" strokeWidth={14} strokeLinecap="round" initial={reduced ? false : { pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ delay: 0.4 + i * 0.1, duration: 0.4 }} />
            <motion.line x1={NODES[a].x} y1={NODES[a].y} x2={NODES[b].x} y2={NODES[b].y} stroke="#fff" strokeWidth={7} strokeLinecap="round" initial={reduced ? false : { pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ delay: 0.4 + i * 0.1, duration: 0.4 }} />
          </g>
        ))}
        {NODES.map((n, i) => (
          <motion.g key={i} initial={reduced ? false : { scale: 0 }} animate={{ scale: 1 }} transition={{ delay: i * 0.07, type: 'spring', stiffness: 420, damping: 13 }} style={{ transformOrigin: `${n.x}px ${n.y}px` }}>
            <circle cx={n.x} cy={n.y + 5} r={34} fill="#1E2A4A" />
            <circle cx={n.x} cy={n.y} r={34} fill="#1E2A4A" />
            <circle cx={n.x} cy={n.y} r={30} fill="#fff" />
            <circle cx={n.x} cy={n.y} r={25} fill={n.c} />
            <ellipse cx={n.x - 9} cy={n.y - 11} rx={10} ry={5} fill="#fff" opacity={0.6} transform={`rotate(-25 ${n.x - 9} ${n.y - 11})`} />
          </motion.g>
        ))}
      </svg>

      <motion.div className="relative flex flex-col items-center text-center" initial={reduced ? false : { y: -60, opacity: 0, scale: 0.8 }} animate={{ y: 0, opacity: 1, scale: 1 }} transition={{ delay: 1.3, type: 'spring', stiffness: 160, damping: 12 }}>
        <Mascot mood="cheer" size={130} className="gq-bob" />
        <h1 className="title-game -mt-2 text-7xl sm:text-9xl" style={{ ['--title-drop' as string]: '#4F2BC4' }}>
          Graph Quest
        </h1>
        <p className="title-game mt-2 text-2xl sm:text-4xl" style={{ ['--title-drop' as string]: '#1B45B8' }}>
          The Network Explorers
        </p>
      </motion.div>
      <motion.span className="hud-pill relative mt-8 !pl-6 !text-xl gq-glow" initial={reduced ? false : { opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 2.1 }}>
        Tap to start
      </motion.span>
    </button>
  );
}
