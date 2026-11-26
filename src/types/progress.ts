import type { ConceptId } from './puzzle';

export interface PuzzleRecord {
  completed: boolean;
  bestStars: number;
  attempts: number;
  completions: number;
  bestTimeMs?: number;
  completedAt?: number;
}

export interface ConceptStat {
  /** Answer checks made. */
  attempts: number;
  /** Checks that were correct. */
  correct: number;
  /** Distinct puzzles solved. */
  solved: number;
  hints: number;
}

export type ActivityKind = 'complete' | 'achievement' | 'daily' | 'arena' | 'playground' | 'unlock' | 'lesson';

export interface ActivityItem {
  id: string;
  kind: ActivityKind;
  text: string;
  at: number;
  stars?: number;
}

export interface Player {
  name: string;
  avatar: number;
  createdAt: number;
}

export interface ProgressState {
  version: 1;
  player: Player | null;
  puzzles: Record<string, PuzzleRecord>;
  concepts: Partial<Record<ConceptId, ConceptStat>>;
  checks: { total: number; correct: number };
  edgesBuilt: number;
  hintFreeSolves: number;
  impossibleSolved: number;
  achievements: Record<string, number>;
  daily: { streak: number; best: number; lastDate: string | null; history: string[] };
  arena: { best: Record<string, number>; runs: number };
  playground: { maxNodes: number; analyses: number };
  lessonsSeen: string[];
  activity: ActivityItem[];
}

export type MotionPreference = 'system' | 'reduced' | 'full';

export interface Settings {
  sound: boolean;
  volume: number;
  motion: MotionPreference;
  /** Show shapes on colours (colour-blind friendly). */
  symbols: boolean;
  /** Teacher / demo mode: every world and level unlocked. */
  unlockAll: boolean;
  largeText: boolean;
  showSplash: boolean;
}
