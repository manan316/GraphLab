import type { Puzzle, PuzzleCategory, WorldId } from '../../types/puzzle';
import { villagePuzzles } from './world1-village';
import { islandPuzzles } from './world2-islands';
import { rainbowPuzzles } from './world3-rainbow';
import { forestPuzzles } from './world4-forest';
import { cityPuzzles } from './world5-city';
import { arenaPuzzles } from './world6-arena';
import { dailyPuzzles } from './daily';

export const PUZZLES_BY_WORLD: Record<WorldId, Puzzle[]> = {
  village: villagePuzzles,
  islands: islandPuzzles,
  rainbow: rainbowPuzzles,
  forest: forestPuzzles,
  city: cityPuzzles,
  arena: arenaPuzzles,
};

/** Every adventure puzzle, in world order. */
export const ADVENTURE_PUZZLES: Puzzle[] = Object.values(PUZZLES_BY_WORLD).flat();

export const DAILY_PUZZLES: Puzzle[] = dailyPuzzles;

export const ALL_PUZZLES: Puzzle[] = [...ADVENTURE_PUZZLES, ...DAILY_PUZZLES];

const byId = new Map(ALL_PUZZLES.map((p) => [p.id, p]));
export const puzzleById = (id: string): Puzzle | undefined => byId.get(id);

/** The next level in the same world, if any. */
export function nextPuzzleInWorld(id: string): Puzzle | undefined {
  const p = byId.get(id);
  if (!p || p.world === 'daily') return undefined;
  const list = PUZZLES_BY_WORLD[p.world];
  const i = list.findIndex((x) => x.id === id);
  return i < 0 ? undefined : list[i + 1];
}

export interface CategoryInfo {
  id: PuzzleCategory;
  name: string;
  blurb: string;
}

/** Puzzle Mode groups, matching the classic puzzle types. */
export const CATEGORIES: CategoryInfo[] = [
  { id: 'connect', name: 'Connect the dots', blurb: 'Draw edges to link vertices together.' },
  { id: 'network', name: 'Complete the network', blurb: 'Finish a network with a limited budget.' },
  { id: 'spot', name: 'Spot the vertex', blurb: 'Find isolated, busy, odd or reachable vertices.' },
  { id: 'count', name: 'Count it', blurb: 'Degrees, components, colours and more.' },
  { id: 'route', name: 'Find the shortest route', blurb: 'Paths, weights and one-way streets.' },
  { id: 'bridges', name: 'Cross every bridge once', blurb: 'Euler paths and circuits.' },
  { id: 'colour', name: 'Colour the map', blurb: 'Neighbours must never match.' },
  { id: 'explore', name: 'Explorer search', blurb: 'Breadth-first and depth-first search.' },
  { id: 'tree', name: 'Build the minimum spanning tree', blurb: 'Trees and the cheapest networks.' },
  { id: 'cycle', name: 'Find the hidden cycle', blurb: 'Loops and grand tours.' },
  { id: 'flow', name: 'Network flow', blurb: 'How much can the pipes carry?' },
];

/** Today's daily puzzle (rotates by weekday, works offline). */
export function dailyPuzzleFor(date: Date): Puzzle {
  return DAILY_PUZZLES[date.getDay() % DAILY_PUZZLES.length];
}
