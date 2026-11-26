/**
 * Puzzle completion + learning explanation: What you did, What you learned,
 * Why it works, Real-life connection. For optimisation puzzles it also
 * compares the player's answer with the optimal one.
 */
import { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { BookOpen, Globe2, Hand, Map as MapIcon, RotateCcw, Sparkles, ChevronRight, Timer } from 'lucide-react';
import type { Puzzle } from '../../types/puzzle';
import { kruskal, shortestPath, isWeighted } from '../../engine/graph';
import { Modal } from '../common/Modal';
import { Mascot } from '../common/Mascot';
import { Confetti } from '../common/Confetti';
import { GraphCanvas, type EdgeVisual } from '../graph/GraphCanvas';
import { useSettings } from '../../context/SettingsContext';
import { worldById, WORLDS } from '../../data/worlds';
import type { PlayResult } from './PuzzlePlayer';

interface Props {
  open: boolean;
  puzzle: Puzzle;
  result: PlayResult | null;
  onNext?: () => void;
  nextLabel?: string;
  onReplay: () => void;
  onExit: () => void;
  exitLabel?: string;
}

const HEADLINES = ['Amazing!', 'Great thinking!', 'Brilliant!', 'Excellent!', 'Puzzle solved!'];

const STAR_PATH = 'M50 4 L62 36 L96 37 L69 58 L79 92 L50 72 L21 92 L31 58 L4 37 L38 36 Z';

/** Three big stars that pop in one by one, each with a sparkle burst. */
function VictoryStars({ value, reduced }: { value: number; reduced: boolean }) {
  const slots = [
    { x: -88, y: 18, s: 0.8, rot: -14 },
    { x: 0, y: 0, s: 1.05, rot: 0 },
    { x: 88, y: 18, s: 0.8, rot: 14 },
  ];
  return (
    <div className="relative mx-auto my-4 h-32 w-72" role="img" aria-label={`${value} of 3 stars`}>
      {slots.map((slot, i) => {
        const on = i < value;
        const delay = 0.35 + i * 0.32;
        return (
          <motion.div
            key={i}
            className="absolute left-1/2 top-0"
            style={{ marginLeft: slot.x - 55, marginTop: slot.y }}
            initial={reduced ? false : { scale: 0, rotate: slot.rot - 60, opacity: 0 }}
            animate={{ scale: slot.s, rotate: slot.rot, opacity: 1 }}
            transition={{ delay: on ? delay : 0.2, type: 'spring', stiffness: 360, damping: 11 }}
          >
            <svg width="110" height="110" viewBox="-6 -4 112 112" aria-hidden="true">
              <defs>
                <linearGradient id={`vs-${i}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={on ? '#FFF1A6' : '#E4EAF4'} />
                  <stop offset="55%" stopColor={on ? '#FFC83D' : '#C9D4E6'} />
                  <stop offset="100%" stopColor={on ? '#F09A00' : '#AAB6CB'} />
                </linearGradient>
              </defs>
              <path d={STAR_PATH} transform="translate(0 6)" fill="#1E2A4A" stroke="#1E2A4A" strokeWidth={8} strokeLinejoin="round" />
              <path d={STAR_PATH} fill={`url(#vs-${i})`} stroke="#1E2A4A" strokeWidth={6} strokeLinejoin="round" />
              {on && <path d="M38 40 L50 14 L58 34" fill="none" stroke="#fff" strokeWidth={6} strokeLinecap="round" strokeLinejoin="round" opacity={0.7} />}
            </svg>
            {on && !reduced && (
              <div className="pointer-events-none absolute left-1/2 top-1/2">
                {Array.from({ length: 8 }, (_, k) => {
                  const a = (k / 8) * Math.PI * 2;
                  return (
                    <motion.span
                      key={k}
                      className="absolute block h-3 w-3 rounded-full border-2 border-ink"
                      style={{ background: k % 2 ? '#fff' : '#FFC83D' }}
                      initial={{ x: 0, y: 0, opacity: 1, scale: 1 }}
                      animate={{ x: Math.cos(a) * 80, y: Math.sin(a) * 80, opacity: 0, scale: 0.4 }}
                      transition={{ delay: delay + 0.15, duration: 0.7, ease: 'easeOut' }}
                    />
                  );
                })}
              </div>
            )}
          </motion.div>
        );
      })}
    </div>
  );
}

export function CompletionOverlay({ open, puzzle, result, onNext, nextLabel = 'Next level', onReplay, onExit, exitLabel = 'World map' }: Props) {
  const { reduced, play } = useSettings();
  const [showOptimal, setShowOptimal] = useState(false);
  const headline = useMemo(() => HEADLINES[Math.floor(Math.random() * HEADLINES.length)], [open]); // eslint-disable-line react-hooks/exhaustive-deps
  const theme = (puzzle.world === 'daily' ? WORLDS[3] : worldById(puzzle.world) ?? WORLDS[0]).theme;

  useEffect(() => {
    if (!open || !result) return;
    setShowOptimal(false);
    const timers = Array.from({ length: result.stars }, (_, i) => setTimeout(() => play('star'), 450 + i * 280));
    return () => timers.forEach(clearTimeout);
  }, [open, result, play]);

  if (!result) return null;
  const stats = result.lastResult.stats ?? {};
  const lastStep = puzzle.steps[puzzle.steps.length - 1];
  const optimisation = lastStep.mechanic === 'spanning' || (lastStep.mechanic === 'path' && lastStep.goal === 'shortest');

  // Optimal answer for the comparison view.
  let optimalEdges: string[] = [];
  let yours = Number(stats.cost ?? stats.yours ?? 0);
  let best = Number(stats.optimal ?? stats.best ?? 0);
  if (lastStep.mechanic === 'spanning') {
    const k = kruskal(puzzle.graph);
    optimalEdges = k.edges;
    best = k.totalWeight;
    yours = Number(stats.cost ?? best);
  } else if (lastStep.mechanic === 'path' && lastStep.goal === 'shortest' && lastStep.start && lastStep.end) {
    const sp = shortestPath(puzzle.graph, lastStep.start, lastStep.end);
    optimalEdges = sp?.edges ?? [];
    if (!isWeighted(puzzle.graph)) best = sp ? sp.edges.length : best;
  }
  const optimalVisuals: Record<string, EdgeVisual> = Object.fromEntries(optimalEdges.map((id) => [id, { tone: 'active' as const }]));
  const unit = puzzle.weightUnit ?? '';

  const sections = [
    { icon: Hand, title: 'What you did', text: puzzle.explanation.whatYouDid, color: '#2F6BFF' },
    { icon: BookOpen, title: 'What you learned', text: puzzle.explanation.learned, color: '#7B4DFF' },
    { icon: Sparkles, title: 'Why it works', text: puzzle.explanation.why, color: '#22B573' },
    { icon: Globe2, title: 'Real-life connection', text: puzzle.explanation.realLife, color: '#FF8A3D' },
  ];

  return (
    <>
      <Confetti active={open} reduced={reduced} />
      <Modal open={open} label="Puzzle complete" wide onClose={onExit}>
        {/* Victory header: light rays, ribbon, popping stars */}
        <div className="relative -mx-5 -mt-5 overflow-hidden rounded-t-[26px] border-b-[3px] border-ink px-5 pb-6 pt-7 text-center sm:-mx-7 sm:-mt-7" style={{ background: 'linear-gradient(180deg, #6B97FF 0%, #2F6BFF 55%, #1B45B8 100%)' }}>
          <div className="pointer-events-none absolute left-1/2 top-[58%] -translate-x-1/2 -translate-y-1/2" aria-hidden="true">
            <div className="h-[720px] w-[720px] rounded-full gq-spin-slow" style={{ background: 'repeating-conic-gradient(rgb(255 255 255 / 0.16) 0deg 9deg, transparent 9deg 22deg)', maskImage: 'radial-gradient(circle, #000 25%, transparent 70%)' }} />
          </div>
          <div className="relative isolate inline-block">
            <motion.div className="ribbon" initial={{ scale: 0.4, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 300, damping: 14 }}>
              <h2 className="title-game text-3xl sm:text-4xl" style={{ ['--title-drop' as string]: '#A33F00' }}>
                {headline}
              </h2>
            </motion.div>
          </div>
          <VictoryStars value={result.stars} reduced={reduced} />
          <p className="title-game relative text-xl sm:text-2xl">{puzzle.title}</p>
          <div className="relative mt-3 flex flex-wrap justify-center gap-2 text-sm">
            <span className="chip !bg-white/90">{result.hintsUsed === 0 ? 'No hints needed!' : `Hints used: ${result.hintsUsed}`}</span>
            <span className="chip !bg-white/90">{result.mistakes === 0 ? 'Right first time' : `Tries before success: ${result.mistakes}`}</span>
            {puzzle.parTimeSec && (
              <span className="chip !bg-white/90">
                <Timer size={16} aria-hidden="true" /> {Math.round(result.timeMs / 1000)}s {result.timeMs / 1000 <= puzzle.parTimeSec ? '— beat the par time!' : `(par ${puzzle.parTimeSec}s)`}
              </span>
            )}
          </div>
          <motion.div className="absolute -bottom-3 left-2 hidden sm:block" initial={{ y: 60 }} animate={{ y: 0 }} transition={{ delay: 0.5, type: 'spring', stiffness: 200, damping: 14 }} aria-hidden="true">
            <Mascot mood="cheer" size={96} className="gq-bob" />
          </motion.div>
        </div>

        <div className="mt-6 grid gap-4 text-left sm:grid-cols-2">
          {sections.map(({ icon: Icon, title, text, color }) => (
            <section key={title} className="rounded-[22px] border-[3px] border-ink bg-white p-4 shadow-[0_4px_0_#1E2A4A]">
              <h3 className="mb-1.5 flex items-center gap-2 text-lg font-bold" style={{ color }}>
                <span className="grid h-9 w-9 place-items-center rounded-full border-[3px] border-ink" style={{ background: color }}>
                  <Icon size={18} color="#fff" strokeWidth={2.6} aria-hidden="true" />
                </span>
                {title}
              </h3>
              <p className="leading-snug">{text}</p>
            </section>
          ))}
        </div>

        {optimisation && (
          <div className="mt-4 rounded-2xl bg-sky p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-lg font-semibold">Your answer vs the best possible</h3>
              <button className="btn btn-white btn-sm" onClick={() => setShowOptimal((s) => !s)} aria-pressed={showOptimal}>
                {showOptimal ? 'Hide' : 'Show'} the algorithm's answer
              </button>
            </div>
            <div className="mt-3 grid gap-2">
              {[
                { name: 'You', v: yours, color: '#2F6BFF' },
                { name: lastStep.mechanic === 'spanning' ? "Kruskal's algorithm" : isWeighted(puzzle.graph) ? "Dijkstra's algorithm" : 'Breadth-first search', v: best, color: '#22B573' },
              ].map((row) => (
                <div key={row.name} className="flex items-center gap-3">
                  <span className="w-40 shrink-0 text-sm font-extrabold">{row.name}</span>
                  <div className="h-7 flex-1 overflow-hidden rounded-full bg-white">
                    <motion.div className="flex h-full items-center justify-end rounded-full pr-3 text-sm font-extrabold text-white" style={{ background: row.color }} initial={{ width: 0 }} animate={{ width: `${Math.max(12, (row.v / Math.max(yours, best, 1)) * 100)}%` }} transition={{ duration: 0.7 }}>
                      {row.v} {isWeighted(puzzle.graph) ? unit : 'steps'}
                    </motion.div>
                  </div>
                </div>
              ))}
            </div>
            <p className="mt-2 text-sm">{yours <= best ? 'You matched the optimal answer exactly!' : 'The algorithm found a cheaper answer.'}</p>
            {showOptimal && (
              <div className="mt-3 overflow-hidden rounded-2xl bg-white p-1">
                <GraphCanvas nodes={puzzle.graph.nodes} edges={puzzle.graph.edges} directed={puzzle.graph.directed} showWeights={puzzle.graph.weighted} theme={theme} edgeVisuals={optimalVisuals} reduced={reduced} ariaLabel="The optimal answer highlighted" />
              </div>
            )}
          </div>
        )}

        <div className="mt-6 flex flex-wrap justify-center gap-3">
          {onNext && (
            <button className="btn btn-leaf btn-lg gq-shine" onClick={onNext} data-autofocus>
              {nextLabel} <ChevronRight size={22} aria-hidden="true" />
            </button>
          )}
          <button className="btn btn-white btn-lg" onClick={onReplay}>
            <RotateCcw size={20} aria-hidden="true" /> Replay
          </button>
          <button className="btn btn-white btn-lg" onClick={onExit}>
            <MapIcon size={20} aria-hidden="true" /> {exitLabel}
          </button>
        </div>
      </Modal>
    </>
  );
}
