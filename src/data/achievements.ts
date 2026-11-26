import type { ProgressState } from '../types/progress';
import type { IconKey } from '../types/puzzle';
import { WORLDS } from './worlds';
import { completedAdventure, totalStars, worldProgress } from '../services/progression';
import { ADVENTURE_PUZZLES } from './puzzles';

export interface Achievement {
  id: string;
  title: string;
  description: string;
  icon: IconKey | 'trophy' | 'medal' | 'flame' | 'sparkles' | 'brain' | 'network' | 'palette' | 'route';
  /** Current progress towards the goal. */
  progress: (p: ProgressState) => { current: number; target: number };
}

const solved = (p: ProgressState, c: keyof ProgressState['concepts']) => p.concepts[c]?.solved ?? 0;

export const ACHIEVEMENTS: Achievement[] = [
  { id: 'first-connection', title: 'First Connection', description: 'Complete your first graph puzzle.', icon: 'sparkles', progress: (p) => ({ current: Object.values(p.puzzles).filter((r) => r.completed).length, target: 1 }) },
  { id: 'network-builder', title: 'Network Builder', description: 'Draw 10 connections between nodes.', icon: 'network', progress: (p) => ({ current: p.edgesBuilt, target: 10 }) },
  { id: 'route-finder', title: 'Route Finder', description: 'Solve 5 shortest-path puzzles.', icon: 'route', progress: (p) => ({ current: solved(p, 'shortest-path'), target: 5 }) },
  { id: 'bridge-explorer', title: 'Bridge Explorer', description: 'Complete an Eulerian bridge puzzle.', icon: 'island', progress: (p) => ({ current: solved(p, 'euler'), target: 1 }) },
  { id: 'impossible-detective', title: 'Impossible Detective', description: 'Prove that a puzzle is impossible.', icon: 'brain', progress: (p) => ({ current: p.impossibleSolved, target: 1 }) },
  { id: 'rainbow-master', title: 'Rainbow Master', description: 'Complete 5 colouring puzzles.', icon: 'palette', progress: (p) => ({ current: solved(p, 'coloring'), target: 5 }) },
  { id: 'tree-planter', title: 'Tree Planter', description: 'Build a minimum spanning tree.', icon: 'sprout', progress: (p) => ({ current: solved(p, 'mst'), target: 1 }) },
  { id: 'sharp-mind', title: 'Sharp Mind', description: 'Solve 5 puzzles without using a hint.', icon: 'lamp', progress: (p) => ({ current: p.hintFreeSolves, target: 5 }) },
  { id: 'star-collector', title: 'Star Collector', description: 'Collect 50 stars.', icon: 'star', progress: (p) => ({ current: totalStars(p), target: 50 }) },
  { id: 'daily-streak', title: 'On a Roll', description: 'Play the Daily Challenge 3 days in a row.', icon: 'flame', progress: (p) => ({ current: p.daily.best, target: 3 }) },
  { id: 'architect', title: 'Graph Architect', description: 'Build a graph with 8 or more nodes in the Playground.', icon: 'building', progress: (p) => ({ current: p.playground.maxNodes, target: 8 }) },
  { id: 'arena-champion', title: 'Arena Champion', description: 'Score 400 points in one Challenge Arena run.', icon: 'medal', progress: (p) => ({ current: Math.max(0, ...Object.values(p.arena.best)), target: 400 }) },
  {
    id: 'graph-scientist',
    title: 'Graph Scientist',
    description: 'Complete every learning world (worlds 1–5).',
    icon: 'school',
    progress: (p) => ({ current: WORLDS.filter((w) => !w.optional && worldProgress(p, w.id).complete).length, target: WORLDS.filter((w) => !w.optional).length }),
  },
  { id: 'master-explorer', title: 'Master Explorer', description: 'Complete the entire adventure, Arena included.', icon: 'trophy', progress: (p) => ({ current: completedAdventure(p), target: ADVENTURE_PUZZLES.length }) },
];

/** Ids of achievements whose goal is met but which are not yet recorded. */
export function newlyEarned(p: ProgressState): string[] {
  return ACHIEVEMENTS.filter((a) => !p.achievements[a.id]).filter((a) => {
    const { current, target } = a.progress(p);
    return current >= target;
  }).map((a) => a.id);
}

export const achievementById = (id: string) => ACHIEVEMENTS.find((a) => a.id === id);
