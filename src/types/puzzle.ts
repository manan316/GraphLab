/**
 * Puzzle data model.
 *
 * A puzzle is pure data: a graph (with screen positions), one or more STEPS
 * that each use a game mechanic, three progressive hints and a four-part
 * learning explanation. Success is never hard-coded: every step is checked by
 * the graph engine in `engine/validators/puzzleValidator.ts`.
 */
import type { EdgeId, NodeId } from '../engine/graph';

export type WorldId = 'village' | 'islands' | 'rainbow' | 'forest' | 'city' | 'arena';

export type ConceptId =
  | 'graphs'
  | 'connectivity'
  | 'degree'
  | 'components'
  | 'directed'
  | 'paths'
  | 'shortest-path'
  | 'weighted'
  | 'cycles'
  | 'euler'
  | 'coloring'
  | 'trees'
  | 'mst'
  | 'bfs'
  | 'dfs'
  | 'hamiltonian'
  | 'flow';

export type IconKey =
  | 'house' | 'school' | 'park' | 'shop' | 'library' | 'cafe' | 'castle' | 'island' | 'anchor' | 'ship'
  | 'fish' | 'shell' | 'tent' | 'treasure' | 'pine' | 'flag' | 'building' | 'factory' | 'tower'
  | 'hospital' | 'power' | 'star' | 'crown' | 'mountain' | 'water' | 'flower' | 'bird' | 'rabbit'
  | 'key' | 'truck' | 'icecream' | 'server' | 'wifi' | 'lamp' | 'heart' | 'friend' | 'compass'
  | 'footprints' | 'landmark' | 'warehouse' | 'sprout' | 'bell';

export interface PuzzleNode {
  id: NodeId;
  /** Position in the 800 × 500 puzzle canvas. */
  x: number;
  y: number;
  label: string;
  icon?: IconKey;
}

export interface PuzzleEdge {
  id: EdgeId;
  from: NodeId;
  to: NodeId;
  weight?: number;
}

export interface PuzzleGraph {
  nodes: PuzzleNode[];
  edges: PuzzleEdge[];
  directed: boolean;
  /** Show weight labels on edges. */
  weighted: boolean;
}

/* ----------------------------- step mechanics ----------------------------- */

export type ConnectGoal =
  | { type: 'connected' }
  | { type: 'tree' }
  | { type: 'degrees'; degrees: Record<NodeId, number> }
  | { type: 'components'; count: number }
  | { type: 'eulerPath' }
  | { type: 'eulerCircuit' };

interface StepBase {
  /** Instruction shown to the player. */
  prompt: string;
  /** Show the "It's impossible!" button for this step. */
  allowImpossible?: boolean;
  /** Short message shown when this step is solved (multi-step puzzles). */
  successText?: string;
}

/** Draw new edges between vertices. Existing puzzle edges are locked. */
export interface ConnectStep extends StepBase {
  mechanic: 'connect';
  goal: ConnectGoal;
  /** Only these pairs may be joined (shown as dotted guides). Omit = any pair. */
  candidates?: [NodeId, NodeId][];
  /** Budget of new edges. */
  maxNewEdges?: number;
  allowParallel?: boolean;
}

export type SelectCriterion =
  | { type: 'maxDegree' }
  | { type: 'minDegree' }
  | { type: 'isolated' }
  | { type: 'oddDegree' }
  | { type: 'degree'; value: number }
  | { type: 'neighbors'; of: NodeId }
  | { type: 'reachableFrom'; source: NodeId }
  | { type: 'canReach'; target: NodeId };

/** Click the vertex (or every vertex) that matches a rule. */
export interface SelectStep extends StepBase {
  mechanic: 'select';
  criterion: SelectCriterion;
  multi: boolean;
}

export type Quantity =
  | { type: 'components' }
  | { type: 'degree'; node: NodeId }
  | { type: 'edges' }
  | { type: 'vertices' }
  | { type: 'chromatic' }
  | { type: 'treeEdges' }
  | { type: 'oddVertices' }
  | { type: 'maxFlow'; source: NodeId; sink: NodeId }
  | { type: 'shortestDistance'; from: NodeId; to: NodeId };

/** Answer a number question. */
export interface CountStep extends StepBase {
  mechanic: 'count';
  quantity: Quantity;
  unit?: string;
  max?: number;
}

export type PathGoal = 'any' | 'shortest' | 'cycle' | 'hamiltonianPath' | 'hamiltonianCycle';

/** Build a walk by clicking vertices one after another. */
export interface PathStep extends StepBase {
  mechanic: 'path';
  goal: PathGoal;
  start?: NodeId;
  end?: NodeId;
}

/** Walk along edges, using each edge exactly once. */
export interface EulerStep extends StepBase {
  mechanic: 'euler';
  circuit: boolean;
  start?: NodeId;
}

/** Colour every vertex / map region so neighbours differ. */
export interface ColorStep extends StepBase {
  mechanic: 'color';
  maxColors: number;
  /** Must use the fewest possible colours (the chromatic number). */
  requireMinimum?: boolean;
}

/** Choose edges to form a spanning tree (or the minimum one). */
export interface SpanningStep extends StepBase {
  mechanic: 'spanning';
  goal: 'any' | 'minimum';
}

/** Click vertices in the order BFS or DFS would visit them. */
export interface TraverseStep extends StepBase {
  mechanic: 'traverse';
  algorithm: 'bfs' | 'dfs';
  start: NodeId;
}

export type PuzzleStep = ConnectStep | SelectStep | CountStep | PathStep | EulerStep | ColorStep | SpanningStep | TraverseStep;
export type Mechanic = PuzzleStep['mechanic'];

/** A player's answer for one step (also used for authored solutions). */
export type StepAnswer =
  | { mechanic: 'connect'; edges: [NodeId, NodeId][] }
  | { mechanic: 'select'; nodes: NodeId[] }
  | { mechanic: 'count'; value: number }
  | { mechanic: 'path'; walk: NodeId[] }
  | { mechanic: 'euler'; start: NodeId; edges: EdgeId[] }
  | { mechanic: 'color'; colors: Record<NodeId, number> }
  | { mechanic: 'spanning'; edges: EdgeId[] }
  | { mechanic: 'traverse'; order: NodeId[] }
  | { mechanic: 'impossible' };

/* ------------------------------- the puzzle ------------------------------- */

export interface MapDef {
  /** Rows of region letters, e.g. ["AABB", "ACCB"]. Adjacent letters = shared border. */
  grid: string[];
}

export type PuzzleCategory =
  | 'connect'
  | 'network'
  | 'spot'
  | 'count'
  | 'route'
  | 'bridges'
  | 'colour'
  | 'explore'
  | 'tree'
  | 'cycle'
  | 'flow';

export interface PuzzleExplanation {
  whatYouDid: string;
  learned: string;
  why: string;
  realLife: string;
}

/** Words used in feedback, so a puzzle can talk about "bridges" or "cables". */
export interface Nouns {
  node: string;
  nodes: string;
  edge: string;
  edges: string;
}

export interface Puzzle {
  id: string;
  title: string;
  nouns?: Nouns;
  /** Unit for edge weights, e.g. "minutes" or "coins". */
  weightUnit?: string;
  /** Story text shown in the level intro. */
  story: string;
  world: WorldId | 'daily' | 'arena';
  difficulty: 1 | 2 | 3;
  concept: ConceptId;
  /** Extra concepts practised (for statistics). */
  concepts?: ConceptId[];
  category: PuzzleCategory;
  graph: PuzzleGraph;
  /** Present for map-colouring puzzles: regions drawn from a grid. */
  map?: MapDef;
  steps: PuzzleStep[];
  hints: [string, string, string];
  explanation: PuzzleExplanation;
  /** Optional par time for timed arena levels (never enforced). */
  parTimeSec?: number;
  /** Authored solutions for steps the auto-solver cannot derive. */
  solutions?: (StepAnswer | undefined)[];
}

export interface StepResult {
  solved: boolean;
  /** Not wrong, just unfinished — never counted as a mistake. */
  incomplete?: boolean;
  /** Friendly, specific feedback text. */
  message: string;
  highlightNodes?: NodeId[];
  highlightEdges?: EdgeId[];
  /** Numbers worth showing on the result screen (cost, optimal …). */
  stats?: Record<string, number | string>;
}
