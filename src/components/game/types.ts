import type { ReactNode } from 'react';
import type { Puzzle, PuzzleGraph, PuzzleStep, StepAnswer, StepResult } from '../../types/puzzle';
import type { WorldTheme } from '../../data/worlds';
import type { SoundName } from '../../services/sound';

export type FeedbackTone = 'info' | 'good' | 'oops' | 'hint';

export interface Feedback {
  tone: FeedbackTone;
  text: string;
  highlightNodes?: string[];
  highlightEdges?: string[];
}

/** Everything a mechanic view needs from the puzzle player. */
export interface StepViewProps<S extends PuzzleStep = PuzzleStep> {
  step: S;
  graph: PuzzleGraph;
  puzzle: Puzzle;
  theme: WorldTheme;
  /** Validate an answer; the player handles stars, sounds and messages. */
  submit: (answer: StepAnswer) => StepResult;
  /** Show a message without counting it as an answer. */
  say: (text: string, tone?: FeedbackTone) => void;
  /** Count a wrong move (e.g. an illegal BFS click) as a mistake. */
  oops: (text: string) => void;
  /** Highlights from the latest feedback. */
  feedback: Feedback | null;
  /** 0–3 hints revealed. At 3 the view may point at the next move. */
  hintLevel: number;
  /** One correct answer (null if the step is impossible). */
  solution: StepAnswer | null;
  reduced: boolean;
  symbols: boolean;
  /** True once the step is solved — interactions stop. */
  locked: boolean;
  play: (s: SoundName) => void;
  onEdgeDrawn: () => void;
  /** Lay out the canvas and the controls (the player decides where they go). */
  layout: (canvas: ReactNode, controls: ReactNode) => ReactNode;
}

export const label = (g: PuzzleGraph, id: string) => g.nodes.find((n) => n.id === id)?.label ?? id;
