/**
 * Challenge Arena: rounds of 5 freshly generated puzzles. Relaxed mode has no
 * clock; timed mode adds a countdown and time bonus. Best scores are saved.
 */
import { useCallback, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { ChevronRight, Hourglass, Leaf, RotateCcw, Settings2, Swords, Trophy } from 'lucide-react';
import { PageHeader } from '../../components/common/PageHeader';
import { MascotSays } from '../../components/common/Mascot';
import { Modal } from '../../components/common/Modal';
import { Confetti } from '../../components/common/Confetti';
import { PuzzlePlayer, type PlayResult } from '../../components/game/PuzzlePlayer';
import { generateArenaRound, type ArenaDifficulty } from '../../engine/generator';
import { useProgress } from '../../context/ProgressContext';
import { useSettings } from '../../context/SettingsContext';
import { CONCEPTS } from '../../data/concepts';

type Pace = 'relaxed' | 'timed';
const BASE: Record<ArenaDifficulty, number> = { easy: 100, medium: 150, hard: 200 };
const LIMIT: Record<ArenaDifficulty, number> = { easy: 120, medium: 100, hard: 90 };
const DIFFS: { id: ArenaDifficulty; name: string; text: string }[] = [
  { id: 'easy', name: 'Easy', text: '5–6 vertices' },
  { id: 'medium', name: 'Medium', text: '7–8 vertices' },
  { id: 'hard', name: 'Hard', text: '9–10 vertices' },
];

interface RoundScore {
  title: string;
  points: number;
  solved: boolean;
}

export function ArenaPage() {
  const { progress, completePuzzle, recordArena } = useProgress();
  const { reduced, play } = useSettings();
  const [difficulty, setDifficulty] = useState<ArenaDifficulty>('easy');
  const [pace, setPace] = useState<Pace>('relaxed');
  const [phase, setPhase] = useState<'setup' | 'playing' | 'results'>('setup');
  const [seed, setSeed] = useState(1);
  const [index, setIndex] = useState(0);
  const [scores, setScores] = useState<RoundScore[]>([]);
  const [interstitial, setInterstitial] = useState<RoundScore | null>(null);
  const [prevBest, setPrevBest] = useState(0);

  const round = useMemo(() => (phase === 'setup' ? [] : generateArenaRound(difficulty, seed)), [phase === 'setup', difficulty, seed]); // eslint-disable-line react-hooks/exhaustive-deps
  const puzzle = round[index];
  const key = `${difficulty}-${pace}`;
  const total = scores.reduce((s, r) => s + r.points, 0);

  const start = () => {
    setSeed(Math.floor(Math.random() * 1e9));
    setIndex(0);
    setScores([]);
    setPrevBest(progress.arena.best[key] ?? 0);
    setPhase('playing');
    play('unlock');
  };

  const finishPuzzle = useCallback(
    (score: RoundScore) => {
      setScores((s) => [...s, score]);
      setInterstitial(score);
    },
    [],
  );

  const onComplete = useCallback(
    (r: PlayResult) => {
      if (!puzzle) return;
      completePuzzle({ puzzle, stars: r.stars, hintsUsed: r.hintsUsed, mistakes: r.mistakes, timeMs: r.timeMs, mode: 'arena', usedImpossible: r.usedImpossible });
      const base = BASE[difficulty];
      let points = Math.max(Math.round(base * 0.25), base - r.hintsUsed * 20 - r.mistakes * 10);
      if (pace === 'timed') points += Math.max(0, Math.round(LIMIT[difficulty] - r.timeMs / 1000)) * 2;
      finishPuzzle({ title: puzzle.title, points, solved: true });
    },
    [puzzle, completePuzzle, difficulty, pace, finishPuzzle],
  );

  const onTimeUp = useCallback(() => {
    if (!puzzle || interstitial) return;
    play('wrong');
    finishPuzzle({ title: puzzle.title, points: 0, solved: false });
  }, [puzzle, interstitial, play, finishPuzzle]);

  const next = () => {
    setInterstitial(null);
    if (index + 1 >= round.length) {
      const final = scores.reduce((s, r) => s + r.points, 0);
      recordArena(key, final, `${difficulty}, ${pace}`);
      setPhase('results');
      play('complete');
    } else {
      setIndex((i) => i + 1);
    }
  };

  if (phase === 'setup') {
    return (
      <div className="pb-16">
        <PageHeader title="Challenge Arena" />
        <main className="mx-auto mt-4 grid max-w-5xl gap-5 px-4 sm:px-6 lg:grid-cols-[1.4fr_1fr]">
          <section className="panel p-6">
            <MascotSays mood="cheer">Every round brings 5 brand-new graphs made just for you. Solve them for points — fewer hints and wrong tries means more points!</MascotSays>
            <h2 className="mt-6 text-xl font-semibold">Difficulty</h2>
            <div role="radiogroup" aria-label="Difficulty" className="mt-2 grid grid-cols-3 gap-2">
              {DIFFS.map((d) => (
                <button key={d.id} role="radio" aria-checked={difficulty === d.id} onClick={() => setDifficulty(d.id)} className={`rounded-2xl border-[3px] p-3 text-left transition-transform ${difficulty === d.id ? '-translate-y-1 border-ink bg-[#DCE7FF] shadow-[0_5px_0_#1E2A4A]' : 'border-sky-deep bg-white hover:-translate-y-0.5'}`}>
                  <span className="font-display block text-lg font-semibold">{d.name}</span>
                  <span className="text-sm text-ink-soft">{d.text}</span>
                </button>
              ))}
            </div>
            <h2 className="mt-5 text-xl font-semibold">Pace</h2>
            <div role="radiogroup" aria-label="Pace" className="mt-2 grid grid-cols-2 gap-2">
              <button role="radio" aria-checked={pace === 'relaxed'} onClick={() => setPace('relaxed')} className={`flex items-start gap-3 rounded-2xl border-[3px] p-3 text-left transition-transform ${pace === 'relaxed' ? '-translate-y-1 border-ink bg-[#D8F6E6] shadow-[0_5px_0_#1E2A4A]' : 'border-sky-deep bg-white hover:-translate-y-0.5'}`}>
                <Leaf size={24} className="mt-0.5 shrink-0" aria-hidden="true" />
                <span>
                  <span className="font-display block text-lg font-semibold">Relaxed</span>
                  <span className="text-sm text-ink-soft">No clock. Take all the time you need.</span>
                </span>
              </button>
              <button role="radio" aria-checked={pace === 'timed'} onClick={() => setPace('timed')} className={`flex items-start gap-3 rounded-2xl border-[3px] p-3 text-left transition-transform ${pace === 'timed' ? '-translate-y-1 border-ink bg-[#FFE6D3] shadow-[0_5px_0_#1E2A4A]' : 'border-sky-deep bg-white hover:-translate-y-0.5'}`}>
                <Hourglass size={24} className="mt-0.5 shrink-0" aria-hidden="true" />
                <span>
                  <span className="font-display block text-lg font-semibold">Timed</span>
                  <span className="text-sm text-ink-soft">{LIMIT[difficulty]} seconds each, with a speed bonus.</span>
                </span>
              </button>
            </div>
            <button className="btn btn-tangerine btn-lg mt-6" onClick={start}>
              <Swords size={22} aria-hidden="true" /> Start a round
            </button>
          </section>
          <section className="panel p-5">
            <h2 className="flex items-center gap-2 text-xl font-semibold">
              <Trophy size={20} aria-hidden="true" /> Best scores
            </h2>
            <table className="mt-3 w-full text-left text-sm">
              <thead>
                <tr className="text-ink-soft">
                  <th className="py-1 font-extrabold">Difficulty</th>
                  <th className="py-1 font-extrabold">Relaxed</th>
                  <th className="py-1 font-extrabold">Timed</th>
                </tr>
              </thead>
              <tbody>
                {DIFFS.map((d) => (
                  <tr key={d.id} className="border-t-2 border-sky">
                    <td className="py-2 font-bold">{d.name}</td>
                    <td className="py-2">{progress.arena.best[`${d.id}-relaxed`] ?? '—'}</td>
                    <td className="py-2">{progress.arena.best[`${d.id}-timed`] ?? '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="mt-3 text-sm text-ink-soft">Rounds played: {progress.arena.runs}</p>
          </section>
        </main>
      </div>
    );
  }

  if (phase === 'results') {
    const best = Math.max(prevBest, total);
    const newBest = total > prevBest;
    return (
      <div className="pb-16">
        <Confetti active={newBest} reduced={reduced} />
        <PageHeader title="Arena results" />
        <main className="mx-auto mt-4 max-w-3xl px-4 sm:px-6">
          <section className="panel p-6 text-center">
            <motion.p initial={{ scale: 0.5, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="font-display text-7xl font-bold text-tangerine-deep">
              {total}
            </motion.p>
            <p className="text-lg font-bold">points</p>
            <p className="mt-2">{newBest ? 'A new best score!' : `Your best for ${difficulty}, ${pace}: ${best}`}</p>
            <ul className="mx-auto mt-5 max-w-md space-y-2 text-left">
              {scores.map((s, i) => (
                <li key={i} className="flex justify-between rounded-xl bg-sky px-4 py-2 font-bold">
                  <span>
                    {i + 1}. {s.title}
                  </span>
                  <span>{s.solved ? `+${s.points}` : "time's up"}</span>
                </li>
              ))}
            </ul>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <button className="btn btn-tangerine btn-lg" onClick={start}>
                <RotateCcw size={20} aria-hidden="true" /> Play again
              </button>
              <button className="btn btn-white btn-lg" onClick={() => setPhase('setup')}>
                <Settings2 size={20} aria-hidden="true" /> Change settings
              </button>
            </div>
          </section>
        </main>
      </div>
    );
  }

  return (
    <div className="pb-16">
      <PageHeader title={`Arena round: ${index + 1} of ${round.length}`} back="/arena">
        <span className="chip !bg-[#FFF0E5] text-base">Score: {total}</span>
      </PageHeader>
      <main className="mx-auto mt-4 max-w-6xl px-4 sm:px-6">
        {puzzle && (
          <PuzzlePlayer
            key={puzzle.id}
            puzzle={puzzle}
            onComplete={onComplete}
            timeLimitSec={pace === 'timed' && !interstitial ? LIMIT[difficulty] : null}
            onTimeUp={onTimeUp}
            headerExtra={<p className="mb-2 text-sm font-extrabold text-ink-soft">{puzzle.title}: {CONCEPTS[puzzle.concept].name}</p>}
          />
        )}
      </main>
      <Modal open={!!interstitial} label="Round result">
        {interstitial && (
          <div className="text-center">
            <p className="font-display text-5xl font-bold" style={{ color: interstitial.solved ? '#13804F' : '#D1611A' }}>
              {interstitial.solved ? `+${interstitial.points}` : "Time's up!"}
            </p>
            <p className="mt-2">{interstitial.solved ? 'Nice solving!' : 'No worries — the next one is waiting.'}</p>
            <button className="btn btn-leaf btn-lg mt-5" onClick={next} data-autofocus>
              {index + 1 >= round.length ? 'See results' : 'Next challenge'} <ChevronRight size={22} aria-hidden="true" />
            </button>
          </div>
        )}
      </Modal>
    </div>
  );
}
