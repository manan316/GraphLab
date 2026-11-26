/**
 * PuzzlePlayer — runs any puzzle definition.
 *
 * It owns the shared game loop: current step, hints, feedback messages,
 * mistakes, the "It's impossible!" claim, timing and stars. Each mechanic
 * view only handles its own interaction and calls `submit` with an answer;
 * the graph engine decides whether that answer is right.
 */
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Ban, CalendarDays, ChevronRight, Lightbulb, RotateCcw, Timer } from 'lucide-react';
import { ICONS } from '../graph/icons';
import { GameBoard } from './GameBoard';
import type { Puzzle, PuzzleGraph, StepAnswer, StepResult } from '../../types/puzzle';
import { applyStep, checkImpossibleClaim, computeStars, solveStep, validateAnswer } from '../../engine/validators/puzzleValidator';
import { worldById, WORLDS } from '../../data/worlds';
import { CONCEPTS } from '../../data/concepts';
import { useSettings } from '../../context/SettingsContext';
import { useProgress } from '../../context/ProgressContext';
import { MascotSays, type Mood } from '../common/Mascot';
import type { Feedback, FeedbackTone, StepViewProps } from './types';
import { ConnectStepView } from './steps/ConnectStepView';
import { SelectStepView } from './steps/SelectStepView';
import { CountStepView } from './steps/CountStepView';
import { PathStepView } from './steps/PathStepView';
import { EulerStepView } from './steps/EulerStepView';
import { ColorStepView } from './steps/ColorStepView';
import { SpanningStepView } from './steps/SpanningStepView';
import { TraverseStepView } from './steps/TraverseStepView';

export interface PlayResult {
  stars: 1 | 2 | 3;
  hintsUsed: number;
  mistakes: number;
  timeMs: number;
  usedImpossible: boolean;
  lastResult: StepResult;
  finalGraph: PuzzleGraph;
}

interface Props {
  puzzle: Puzzle;
  onComplete: (r: PlayResult) => void;
  /** Countdown for timed arena runs (seconds). */
  timeLimitSec?: number | null;
  onTimeUp?: () => void;
  /** Extra info shown above the mission (arena score…). */
  headerExtra?: ReactNode;
}

/** The world's emblem shown on the board's corner medallion. */
function WorldIcon({ puzzle }: { puzzle: Puzzle }) {
  const world = puzzle.world === 'daily' ? null : worldById(puzzle.world);
  const Icon = puzzle.world === 'daily' ? CalendarDays : ICONS[world?.icon ?? 'star'];
  return <Icon size={28} color="#fff" strokeWidth={2.6} />;
}

const CHEERS = ['Amazing!', 'Great thinking!', "You're becoming a Graph Master!", 'Excellent problem-solving!', 'Brilliant!', 'Super!'];
const NUDGES = ['Almost!', 'Good try!', 'So close!', 'Keep going!', 'Nice idea —'];
const pick = (list: string[]) => list[Math.floor(Math.random() * list.length)];
const MOODS: Record<FeedbackTone, Mood> = { info: 'happy', good: 'cheer', oops: 'oops', hint: 'think' };
const HINT_NAMES = ['Small clue', 'Bigger clue', 'Step by step'];

export function PuzzlePlayer({ puzzle, onComplete, timeLimitSec = null, onTimeUp, headerExtra }: Props) {
  const { reduced, settings, play } = useSettings();
  const { recordCheck, recordHint, addEdges } = useProgress();
  const theme = (puzzle.world === 'daily' ? WORLDS[3] : worldById(puzzle.world) ?? WORLDS[0]).theme;

  const [stepIndex, setStepIndex] = useState(0);
  const [graph, setGraph] = useState<PuzzleGraph>(puzzle.graph);
  const [hints, setHints] = useState(0);
  const [mistakes, setMistakes] = useState(0);
  const [usedImpossible, setUsedImpossible] = useState(false);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [stepSolved, setStepSolved] = useState<{ result: StepResult; answer: StepAnswer } | null>(null);
  const [resetKey, setResetKey] = useState(0);
  const [finished, setFinished] = useState(false);
  const startedAt = useRef(Date.now());
  const [now, setNow] = useState(Date.now());

  const step = puzzle.steps[stepIndex];
  const ctx = useMemo(() => ({ nouns: puzzle.nouns, weightUnit: puzzle.weightUnit }), [puzzle]);
  const solution = useMemo(() => solveStep(graph, step, puzzle.solutions?.[stepIndex]), [graph, step, puzzle, stepIndex]);

  // Reset everything when a new puzzle is loaded.
  useEffect(() => {
    setStepIndex(0);
    setGraph(puzzle.graph);
    setHints(0);
    setMistakes(0);
    setUsedImpossible(false);
    setFeedback(null);
    setStepSolved(null);
    setFinished(false);
    setResetKey((k) => k + 1);
    startedAt.current = Date.now();
  }, [puzzle]);

  // Clock (only needed for timers).
  useEffect(() => {
    if (!timeLimitSec && !puzzle.parTimeSec) return;
    if (finished) return;
    const t = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(t);
  }, [timeLimitSec, puzzle.parTimeSec, finished]);
  const elapsed = Math.max(0, Math.floor((now - startedAt.current) / 1000));
  const remaining = timeLimitSec ? Math.max(0, timeLimitSec - elapsed) : null;
  useEffect(() => {
    if (remaining === 0 && !finished) onTimeUp?.();
  }, [remaining, finished, onTimeUp]);

  const finishStep = useCallback(
    (result: StepResult, answer: StepAnswer) => {
      play('correct');
      const last = stepIndex === puzzle.steps.length - 1;
      const extra = step.successText && !last ? ` ${step.successText}` : '';
      setFeedback({ tone: 'good', text: `${pick(CHEERS)} ${result.message}${extra}`, highlightEdges: result.highlightEdges, highlightNodes: result.highlightNodes });
      setStepSolved({ result, answer });
      if (last) {
        setFinished(true);
        const timeMs = Date.now() - startedAt.current;
        const delay = reduced ? 300 : 1100;
        setTimeout(() => {
          play('complete');
          onComplete({
            stars: computeStars(hints, mistakes),
            hintsUsed: hints,
            mistakes,
            timeMs,
            usedImpossible: usedImpossible || answer.mechanic === 'impossible',
            lastResult: result,
            finalGraph: applyStep(graph, step, answer),
          });
        }, delay);
      }
    },
    [play, stepIndex, puzzle.steps.length, step, reduced, onComplete, hints, mistakes, usedImpossible, graph],
  );

  const submit = useCallback(
    (answer: StepAnswer): StepResult => {
      const result = validateAnswer(graph, step, answer, ctx);
      if (result.incomplete) {
        // Unfinished, not wrong: a gentle nudge, no mistake and no accuracy penalty.
        setFeedback({ tone: 'info', text: result.message, highlightNodes: result.highlightNodes, highlightEdges: result.highlightEdges });
        return result;
      }
      recordCheck(puzzle, result.solved);
      if (result.solved) finishStep(result, answer);
      else {
        setMistakes((m) => m + 1);
        play('wrong');
        setFeedback({ tone: 'oops', text: `${pick(NUDGES)} ${result.message}`, highlightEdges: result.highlightEdges, highlightNodes: result.highlightNodes });
      }
      return result;
    },
    [graph, step, ctx, recordCheck, puzzle, finishStep, play],
  );

  const say = useCallback((text: string, tone: FeedbackTone = 'info') => setFeedback({ tone, text }), []);
  const oops = useCallback(
    (text: string) => {
      setMistakes((m) => m + 1);
      recordCheck(puzzle, false);
      play('wrong');
      setFeedback({ tone: 'oops', text });
    },
    [puzzle, recordCheck, play],
  );

  const claimImpossible = () => {
    const result = checkImpossibleClaim(graph, step);
    recordCheck(puzzle, result.solved);
    if (result.solved) {
      setUsedImpossible(true);
      finishStep(result, { mechanic: 'impossible' });
    } else {
      setMistakes((m) => m + 1);
      play('wrong');
      setFeedback({ tone: 'oops', text: result.message });
    }
  };

  const showHint = () => {
    if (hints >= 3) return;
    const n = hints + 1;
    setHints(n);
    recordHint(puzzle);
    play('tap');
    setFeedback({ tone: 'hint', text: puzzle.hints[n - 1] });
  };

  const nextStep = () => {
    if (!stepSolved) return;
    setGraph((g) => applyStep(g, step, stepSolved.answer));
    setStepIndex((i) => i + 1);
    setStepSolved(null);
    setFeedback(null);
    setResetKey((k) => k + 1);
    play('step');
  };

  const resetStep = () => {
    setResetKey((k) => k + 1);
    setFeedback({ tone: 'info', text: 'Fresh start! Take your time.' });
  };

  const layout = (canvas: ReactNode, controls: ReactNode) => (
    <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(300px,360px)]">
      {/* The game board: a frame in the world's colour around the play surface */}
      <GameBoard theme={theme} emblem={<WorldIcon puzzle={puzzle} />} className="lg:sticky lg:top-4">
        {canvas}
      </GameBoard>
      <aside className="flex flex-col gap-3">
        <div className="panel p-4">
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <span className="chip" style={{ background: theme.board, color: theme.deep }}>
              {CONCEPTS[puzzle.concept].name}
            </span>
            {puzzle.steps.length > 1 && (
              <span className="chip">
                Step {stepIndex + 1} of {puzzle.steps.length}
              </span>
            )}
            {remaining !== null && (
              <span className={`chip ${remaining <= 10 ? '!bg-[#FFE4E4]' : ''}`} aria-live="off">
                <Timer size={16} aria-hidden="true" /> {remaining}s
              </span>
            )}
            {puzzle.parTimeSec && remaining === null && (
              <span className="chip" title="Par time — just for fun">
                <Timer size={16} aria-hidden="true" /> {elapsed}s / par {puzzle.parTimeSec}s
              </span>
            )}
          </div>
          {headerExtra}
          <p className="font-display mb-3 text-lg font-medium leading-snug">{step.prompt}</p>
          <div aria-live="polite" className="min-h-[4.5rem]">
            <AnimatePresence mode="wait">
              <motion.div key={feedback?.text ?? 'idle'} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.18 }}>
                <MascotSays mood={feedback ? MOODS[feedback.tone] : 'happy'} size={60}>
                  {feedback ? (
                    <>
                      {feedback.tone === 'hint' && <strong className="mr-1">{HINT_NAMES[Math.max(0, hints - 1)]}:</strong>}
                      {feedback.text}
                    </>
                  ) : (
                    puzzle.story
                  )}
                </MascotSays>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
        <div className="panel p-4">
          {controls}
          {stepSolved && stepIndex < puzzle.steps.length - 1 && (
            <button className="btn btn-purple btn-lg mt-3 w-full" onClick={nextStep} data-autofocus>
              Next step <ChevronRight size={22} aria-hidden="true" />
            </button>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          <button className="btn btn-sun" onClick={showHint} disabled={hints >= 3 || !!stepSolved} aria-label={`Hint, ${3 - hints} left`}>
            <Lightbulb size={20} aria-hidden="true" /> Hint {hints}/3
          </button>
          <button className="btn btn-white" onClick={resetStep} disabled={!!stepSolved}>
            <RotateCcw size={20} aria-hidden="true" /> Reset
          </button>
          {step.allowImpossible && (
            <button className="btn btn-tangerine" onClick={claimImpossible} disabled={!!stepSolved}>
              <Ban size={20} aria-hidden="true" /> It's impossible!
            </button>
          )}
        </div>
        {hints > 0 && (
          <ol className="panel space-y-2 p-4 text-sm" aria-label="Hints so far">
            {puzzle.hints.slice(0, hints).map((h, i) => (
              <li key={i} className="flex gap-2">
                <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-sun font-extrabold">{i + 1}</span>
                <span>
                  <strong>{HINT_NAMES[i]}:</strong> {h}
                </span>
              </li>
            ))}
          </ol>
        )}
      </aside>
    </div>
  );

  const viewProps: StepViewProps = {
    step,
    graph,
    puzzle,
    theme,
    submit,
    say,
    oops,
    feedback,
    hintLevel: hints,
    solution,
    reduced,
    symbols: settings.symbols,
    locked: !!stepSolved,
    play,
    onEdgeDrawn: () => addEdges(1),
    layout,
  };
  const key = `${puzzle.id}-${stepIndex}-${resetKey}`;

  switch (step.mechanic) {
    case 'connect':
      return <ConnectStepView key={key} {...(viewProps as StepViewProps<typeof step>)} />;
    case 'select':
      return <SelectStepView key={key} {...(viewProps as StepViewProps<typeof step>)} />;
    case 'count':
      return <CountStepView key={key} {...(viewProps as StepViewProps<typeof step>)} />;
    case 'path':
      return <PathStepView key={key} {...(viewProps as StepViewProps<typeof step>)} />;
    case 'euler':
      return <EulerStepView key={key} {...(viewProps as StepViewProps<typeof step>)} />;
    case 'color':
      return <ColorStepView key={key} {...(viewProps as StepViewProps<typeof step>)} />;
    case 'spanning':
      return <SpanningStepView key={key} {...(viewProps as StepViewProps<typeof step>)} />;
    case 'traverse':
      return <TraverseStepView key={key} {...(viewProps as StepViewProps<typeof step>)} />;
  }
}
