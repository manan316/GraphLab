import type { ConceptId, IconKey, WorldId } from '../types/puzzle';

export interface WorldTheme {
  /** Main colour of the world (nodes, buttons). */
  primary: string;
  /** Darker partner for outlines and text on light surfaces. */
  deep: string;
  /** Soft background tint for the puzzle board. */
  board: string;
  /** Edge colour on the board. */
  edge: string;
  /** Highlight colour for chosen edges / paths. */
  glow: string;
}

export interface WorldInfo {
  id: WorldId;
  index: number;
  name: string;
  tagline: string;
  description: string;
  icon: IconKey;
  concepts: ConceptId[];
  theme: WorldTheme;
  /** Position on the world map (0–1000 × 0–620). */
  mapPos: { x: number; y: number };
  optional?: boolean;
}

export const WORLDS: WorldInfo[] = [
  {
    id: 'village',
    index: 0,
    name: 'Connection Village',
    tagline: 'Houses, roads and your very first graphs',
    description: 'Build roads between houses, find the lonely house and discover vertices, edges and degrees.',
    icon: 'house',
    concepts: ['graphs', 'connectivity', 'degree', 'components', 'directed'],
    theme: { primary: '#22B573', deep: '#137A4C', board: '#EFFBF3', edge: '#9C8A6B', glow: '#FFB020' },
    mapPos: { x: 140, y: 470 },
  },
  {
    id: 'islands',
    index: 1,
    name: 'Island Bridges',
    tagline: 'Cross every bridge exactly once',
    description: 'Walk over bridges like Leonhard Euler did in 1736, and learn why some walks are impossible.',
    icon: 'island',
    concepts: ['euler', 'degree', 'paths'],
    theme: { primary: '#1E9BD7', deep: '#0F5F8A', board: '#E8F6FD', edge: '#8A6A4A', glow: '#FFB020' },
    mapPos: { x: 330, y: 300 },
  },
  {
    id: 'rainbow',
    index: 2,
    name: 'Rainbow Kingdom',
    tagline: 'Colour the map — neighbours must differ',
    description: 'Paint the kingdom so no two neighbouring regions match, using as few colours as you can.',
    icon: 'castle',
    concepts: ['coloring'],
    theme: { primary: '#E0457B', deep: '#9C2552', board: '#FFF1F6', edge: '#6E5A8A', glow: '#7B4DFF' },
    mapPos: { x: 530, y: 470 },
  },
  {
    id: 'forest',
    index: 3,
    name: 'Treasure Forest',
    tagline: 'Paths, shortcuts and explorers',
    description: 'Find routes to hidden treasure, discover shortest paths and explore with BFS and DFS.',
    icon: 'pine',
    concepts: ['paths', 'shortest-path', 'weighted', 'cycles', 'bfs', 'dfs'],
    theme: { primary: '#2F8F46', deep: '#1B5A2B', board: '#EEF7EC', edge: '#8C6E4E', glow: '#FFB020' },
    mapPos: { x: 690, y: 280 },
  },
  {
    id: 'city',
    index: 4,
    name: 'Network City',
    tagline: 'Build the cheapest network',
    description: 'Link buildings with cables, grow spanning trees and find the minimum-cost network.',
    icon: 'building',
    concepts: ['trees', 'mst', 'weighted'],
    theme: { primary: '#7B4DFF', deep: '#4B2AB8', board: '#F3EFFF', edge: '#6B7AA6', glow: '#22D3EE' },
    mapPos: { x: 860, y: 450 },
  },
  {
    id: 'arena',
    index: 5,
    name: 'Master Graph Arena',
    tagline: 'Mixed missions for true Graph Masters',
    description: 'One-way streets, grand tours, water pipes and multi-step challenges. Optional and tough!',
    icon: 'crown',
    concepts: ['directed', 'hamiltonian', 'flow', 'euler'],
    theme: { primary: '#F08C00', deep: '#A35A00', board: '#FFF6E5', edge: '#7A6A55', glow: '#2F6BFF' },
    mapPos: { x: 820, y: 120 },
    optional: true,
  },
];

export const worldById = (id: string) => WORLDS.find((w) => w.id === id);
