/** Progression rules: unlocking worlds and levels, stars and "what next". */
import { PUZZLES_BY_WORLD, ADVENTURE_PUZZLES } from '../data/puzzles';
import { WORLDS } from '../data/worlds';
import type { ProgressState } from '../types/progress';
import type { Puzzle, WorldId } from '../types/puzzle';

export const isCompleted = (p: ProgressState, id: string) => !!p.puzzles[id]?.completed;
export const starsFor = (p: ProgressState, id: string) => p.puzzles[id]?.bestStars ?? 0;

export function worldProgress(p: ProgressState, world: WorldId) {
  const list = PUZZLES_BY_WORLD[world];
  const done = list.filter((x) => isCompleted(p, x.id)).length;
  const stars = list.reduce((s, x) => s + starsFor(p, x.id), 0);
  return { done, total: list.length, stars, maxStars: list.length * 3, complete: done === list.length };
}

/** A world opens when the previous world is finished (or in teacher mode). */
export function isWorldUnlocked(p: ProgressState, world: WorldId, unlockAll: boolean): boolean {
  if (unlockAll) return true;
  const i = WORLDS.findIndex((w) => w.id === world);
  if (i <= 0) return true;
  return worldProgress(p, WORLDS[i - 1].id).complete;
}

/** Levels inside a world open one after another. */
export function isLevelUnlocked(p: ProgressState, puzzle: Puzzle, unlockAll: boolean): boolean {
  if (unlockAll || puzzle.world === 'daily') return true;
  const world = puzzle.world as WorldId;
  if (!isWorldUnlocked(p, world, false)) return false;
  const list = PUZZLES_BY_WORLD[world];
  const i = list.findIndex((x) => x.id === puzzle.id);
  return i <= 0 || isCompleted(p, list[i - 1].id);
}

/** The first unfinished level the player can play right now. */
export function nextAdventurePuzzle(p: ProgressState, unlockAll: boolean): Puzzle | null {
  for (const w of WORLDS) {
    if (!isWorldUnlocked(p, w.id, unlockAll)) break;
    const next = PUZZLES_BY_WORLD[w.id].find((x) => !isCompleted(p, x.id));
    if (next) return next;
  }
  return null;
}

export const totalStars = (p: ProgressState) => Object.values(p.puzzles).reduce((s, r) => s + (r.bestStars ?? 0), 0);
export const maxAdventureStars = ADVENTURE_PUZZLES.length * 3;
export const completedAdventure = (p: ProgressState) => ADVENTURE_PUZZLES.filter((x) => isCompleted(p, x.id)).length;
export const unlockedWorldCount = (p: ProgressState, unlockAll: boolean) => WORLDS.filter((w) => isWorldUnlocked(p, w.id, unlockAll)).length;

/** Local date string YYYY-MM-DD (used for the daily streak). */
export function localDateKey(d = new Date()): string {
  const m = `${d.getMonth() + 1}`.padStart(2, '0');
  const day = `${d.getDate()}`.padStart(2, '0');
  return `${d.getFullYear()}-${m}-${day}`;
}

export function yesterdayKey(d = new Date()): string {
  const y = new Date(d);
  y.setDate(d.getDate() - 1);
  return localDateKey(y);
}
