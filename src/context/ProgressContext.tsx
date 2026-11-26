/**
 * Player progress: puzzle records, concept statistics, achievements, daily
 * streak and arena scores. Stored only in this browser's localStorage.
 */
import { createContext, useContext, useEffect, useMemo, useReducer, useRef, useState, type ReactNode } from 'react';
import type { ActivityItem, ProgressState } from '../types/progress';
import type { ConceptId, Puzzle } from '../types/puzzle';
import { clearAll, initialProgress, loadProgress, saveProgress } from '../services/storage';
import { newlyEarned, achievementById } from '../data/achievements';
import { localDateKey, yesterdayKey } from '../services/progression';
import { useSettings } from './SettingsContext';

export type PlayMode = 'adventure' | 'puzzle' | 'daily' | 'arena';

export interface CompletionInfo {
  puzzle: Puzzle;
  stars: number;
  hintsUsed: number;
  mistakes: number;
  timeMs: number;
  mode: PlayMode;
  /** Solved by proving impossibility at least once. */
  usedImpossible: boolean;
}

type Action =
  | { type: 'setPlayer'; name: string; avatar: number }
  | { type: 'check'; concepts: ConceptId[]; correct: boolean }
  | { type: 'hint'; concept: ConceptId }
  | { type: 'attempt'; puzzleId: string }
  | { type: 'complete'; info: CompletionInfo }
  | { type: 'edges'; count: number }
  | { type: 'lesson'; worldId: string; worldName: string }
  | { type: 'arena'; key: string; score: number; label: string }
  | { type: 'playground'; nodes: number }
  | { type: 'reset' };

const uid = () => Math.random().toString(36).slice(2, 10);

function log(state: ProgressState, item: Omit<ActivityItem, 'id' | 'at'>): ProgressState {
  return { ...state, activity: [{ ...item, id: uid(), at: Date.now() }, ...state.activity].slice(0, 30) };
}

function bump(state: ProgressState, concepts: ConceptId[], f: (s: NonNullable<ProgressState['concepts'][ConceptId]>) => void): ProgressState {
  const next = { ...state.concepts };
  for (const c of new Set(concepts)) {
    const s = { attempts: 0, correct: 0, solved: 0, hints: 0, ...(next[c] ?? {}) };
    f(s);
    next[c] = s;
  }
  return { ...state, concepts: next };
}

const conceptsOf = (p: Puzzle): ConceptId[] => [p.concept, ...(p.concepts ?? [])];

function apply(state: ProgressState, action: Action): ProgressState {
  switch (action.type) {
    case 'setPlayer':
      return { ...state, player: { name: action.name, avatar: action.avatar, createdAt: state.player?.createdAt ?? Date.now() } };
    case 'check':
      return bump({ ...state, checks: { total: state.checks.total + 1, correct: state.checks.correct + (action.correct ? 1 : 0) } }, action.concepts, (s) => {
        s.attempts++;
        if (action.correct) s.correct++;
      });
    case 'hint':
      return bump(state, [action.concept], (s) => s.hints++);
    case 'attempt': {
      const r = state.puzzles[action.puzzleId] ?? { completed: false, bestStars: 0, attempts: 0, completions: 0 };
      return { ...state, puzzles: { ...state.puzzles, [action.puzzleId]: { ...r, attempts: r.attempts + 1 } } };
    }
    case 'complete': {
      const { puzzle, stars, hintsUsed, timeMs, mode, usedImpossible } = action.info;
      let next = state;
      const generated = mode === 'arena' && puzzle.id.startsWith('arena-');
      const firstTime = generated || !state.puzzles[puzzle.id]?.completed;
      if (!generated) {
        const r = state.puzzles[puzzle.id] ?? { completed: false, bestStars: 0, attempts: 1, completions: 0 };
        next = {
          ...next,
          puzzles: {
            ...next.puzzles,
            [puzzle.id]: {
              ...r,
              completed: true,
              bestStars: Math.max(r.bestStars, stars),
              completions: r.completions + 1,
              bestTimeMs: r.bestTimeMs ? Math.min(r.bestTimeMs, timeMs) : timeMs,
              completedAt: r.completedAt ?? Date.now(),
            },
          },
        };
      }
      if (firstTime) next = bump(next, conceptsOf(puzzle), (s) => s.solved++);
      if (hintsUsed === 0) next = { ...next, hintFreeSolves: next.hintFreeSolves + 1 };
      if (usedImpossible) next = { ...next, impossibleSolved: next.impossibleSolved + 1 };
      if (mode === 'daily') {
        const today = localDateKey();
        if (next.daily.lastDate !== today) {
          const streak = next.daily.lastDate === yesterdayKey() ? next.daily.streak + 1 : 1;
          next = {
            ...next,
            daily: { streak, best: Math.max(next.daily.best, streak), lastDate: today, history: [...next.daily.history, today].slice(-60) },
          };
          next = log(next, { kind: 'daily', text: `Daily Challenge solved — ${streak}-day streak!`, stars });
        }
      } else if (!generated) {
        next = log(next, { kind: 'complete', text: `Completed “${puzzle.title}”`, stars });
      }
      return next;
    }
    case 'edges':
      return { ...state, edgesBuilt: state.edgesBuilt + action.count };
    case 'lesson':
      if (state.lessonsSeen.includes(action.worldId)) return state;
      return log({ ...state, lessonsSeen: [...state.lessonsSeen, action.worldId] }, { kind: 'lesson', text: `Read the ${action.worldName} lesson` });
    case 'arena': {
      const prev = state.arena.best[action.key] ?? 0;
      return log(
        { ...state, arena: { runs: state.arena.runs + 1, best: { ...state.arena.best, [action.key]: Math.max(prev, action.score) } } },
        { kind: 'arena', text: `Arena run (${action.label}): ${action.score} points${action.score > prev ? ' — new best!' : ''}` },
      );
    }
    case 'playground':
      if (action.nodes <= state.playground.maxNodes) return { ...state, playground: { ...state.playground, analyses: state.playground.analyses + 1 } };
      return { ...state, playground: { maxNodes: action.nodes, analyses: state.playground.analyses + 1 } };
    case 'reset':
      return { ...initialProgress(), player: state.player };
  }
}

/** Every action also checks whether new achievements were earned. */
function reducer(state: ProgressState, action: Action): ProgressState {
  let next = apply(state, action);
  const earned = newlyEarned(next);
  if (earned.length) {
    const now = Date.now();
    next = { ...next, achievements: { ...next.achievements, ...Object.fromEntries(earned.map((id) => [id, now])) } };
    for (const id of earned) next = log(next, { kind: 'achievement', text: `Achievement unlocked: ${achievementById(id)?.title}` });
  }
  return next;
}

interface ProgressValue {
  progress: ProgressState;
  setPlayer: (name: string, avatar: number) => void;
  recordCheck: (puzzle: Puzzle, correct: boolean) => void;
  recordHint: (puzzle: Puzzle) => void;
  recordAttempt: (puzzleId: string) => void;
  completePuzzle: (info: CompletionInfo) => void;
  addEdges: (count: number) => void;
  markLesson: (worldId: string, worldName: string) => void;
  recordArena: (key: string, score: number, label: string) => void;
  recordPlayground: (nodes: number) => void;
  resetProgress: () => void;
  /** Achievement ids waiting to be shown as pop-ups. */
  toastQueue: string[];
  dismissToast: () => void;
}

const Ctx = createContext<ProgressValue | null>(null);

export function ProgressProvider({ children }: { children: ReactNode }) {
  const [progress, dispatch] = useReducer(reducer, undefined, loadProgress);
  const [toastQueue, setToastQueue] = useState<string[]>([]);
  const prevAchievements = useRef(progress.achievements);
  const { play } = useSettings();

  useEffect(() => {
    saveProgress(progress);
    const fresh = Object.keys(progress.achievements).filter((id) => !prevAchievements.current[id]);
    prevAchievements.current = progress.achievements;
    if (fresh.length) {
      setToastQueue((q) => [...q, ...fresh]);
      play('achievement');
    }
  }, [progress, play]);

  const api = useMemo<Omit<ProgressValue, 'progress' | 'toastQueue'>>(
    () => ({
      setPlayer: (name, avatar) => dispatch({ type: 'setPlayer', name, avatar }),
      recordCheck: (puzzle, correct) => dispatch({ type: 'check', concepts: conceptsOf(puzzle), correct }),
      recordHint: (puzzle) => dispatch({ type: 'hint', concept: puzzle.concept }),
      recordAttempt: (puzzleId) => dispatch({ type: 'attempt', puzzleId }),
      completePuzzle: (info) => dispatch({ type: 'complete', info }),
      addEdges: (count) => dispatch({ type: 'edges', count }),
      markLesson: (worldId, worldName) => dispatch({ type: 'lesson', worldId, worldName }),
      recordArena: (key, score, label) => dispatch({ type: 'arena', key, score, label }),
      recordPlayground: (nodes) => dispatch({ type: 'playground', nodes }),
      resetProgress: () => {
        clearAll();
        prevAchievements.current = {};
        dispatch({ type: 'reset' });
      },
      dismissToast: () => setToastQueue((q) => q.slice(1)),
    }),
    [],
  );

  const value = useMemo(() => ({ ...api, progress, toastQueue }), [api, progress, toastQueue]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useProgress(): ProgressValue {
  const v = useContext(Ctx);
  if (!v) throw new Error('useProgress must be used inside ProgressProvider');
  return v;
}
