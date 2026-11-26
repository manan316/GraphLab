/**
 * Data integrity + solvability tests for every predefined puzzle.
 * For each step we ask the engine to solve it, then feed that answer back
 * through the validator. Impossible steps must be recognised as impossible.
 */
import { describe, expect, it } from 'vitest';
import { ALL_PUZZLES, ADVENTURE_PUZZLES, DAILY_PUZZLES, puzzleById } from './index';
import { applyStep, checkImpossibleClaim, solveStep, stepPossibility, validateAnswer, computeStars } from '../../engine/validators/puzzleValidator';
import { chromaticNumber, analyzeEuler, mstWeight } from '../../engine/graph';

describe('puzzle catalogue', () => {
  it('has at least 30 adventure puzzles and 7 daily puzzles', () => {
    expect(ADVENTURE_PUZZLES.length).toBeGreaterThanOrEqual(30);
    expect(DAILY_PUZZLES).toHaveLength(7);
  });

  it('uses unique puzzle ids', () => {
    expect(new Set(ALL_PUZZLES.map((p) => p.id)).size).toBe(ALL_PUZZLES.length);
  });

  for (const p of ALL_PUZZLES) {
    describe(p.id, () => {
      it('has a well-formed graph', () => {
        const ids = p.graph.nodes.map((n) => n.id);
        expect(new Set(ids).size).toBe(ids.length);
        expect(new Set(p.graph.edges.map((e) => e.id)).size).toBe(p.graph.edges.length);
        for (const e of p.graph.edges) {
          expect(ids).toContain(e.from);
          expect(ids).toContain(e.to);
          expect(e.from).not.toBe(e.to);
        }
        for (const n of p.graph.nodes) {
          expect(n.x).toBeGreaterThanOrEqual(40);
          expect(n.x).toBeLessThanOrEqual(760);
          expect(n.y).toBeGreaterThanOrEqual(40);
          expect(n.y).toBeLessThanOrEqual(460);
        }
        // Nodes must not overlap on screen.
        for (let i = 0; i < p.graph.nodes.length; i++) {
          for (let j = i + 1; j < p.graph.nodes.length; j++) {
            const a = p.graph.nodes[i];
            const b = p.graph.nodes[j];
            expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThan(70);
          }
        }
      });

      it('has 3 hints and a full explanation', () => {
        expect(p.hints).toHaveLength(3);
        p.hints.forEach((h) => expect(h.length).toBeGreaterThan(10));
        const ex = p.explanation;
        [ex.whatYouDid, ex.learned, ex.why, ex.realLife].forEach((t) => expect(t.length).toBeGreaterThan(10));
      });

      it('is solvable step by step (or correctly impossible)', () => {
        let g = p.graph;
        p.steps.forEach((step, i) => {
          const answer = solveStep(g, step, p.solutions?.[i]);
          if (answer === null) {
            // Impossible by design: the "It's impossible!" claim must succeed.
            expect(step.allowImpossible).toBe(true);
            expect(stepPossibility(g, step).possible).toBe(false);
            expect(checkImpossibleClaim(g, step).solved).toBe(true);
          } else {
            const result = validateAnswer(g, step, answer, { nouns: p.nouns, weightUnit: p.weightUnit });
            expect(result.solved, `${p.id} step ${i}: ${result.message}`).toBe(true);
            if (step.allowImpossible) expect(checkImpossibleClaim(g, step).solved).toBe(false);
            g = applyStep(g, step, answer);
          }
        });
      });
    });
  }
});

describe('puzzle facts quoted in explanations', () => {
  it('Königsberg is impossible but fixable with 2 bridges', () => {
    const k = puzzleById('i4-konigsberg')!;
    expect(analyzeEuler(k.graph).kind).toBe('none');
    const fix = puzzleById('i5-fix-konigsberg')!;
    const answer = solveStep(fix.graph, fix.steps[0])!;
    expect(answer.mechanic === 'connect' && answer.edges.length).toBe(2);
  });

  it('map colouring puzzles need the stated number of colours', () => {
    expect(chromaticNumber(puzzleById('r1-two-colour-stripes')!.graph)).toBe(2);
    expect(chromaticNumber(puzzleById('r2-triangle-trouble')!.graph)).toBe(3);
    expect(chromaticNumber(puzzleById('r3-kingdom-map')!.graph)).toBe(4);
    expect(chromaticNumber(puzzleById('r5-rainbow-wheel')!.graph)).toBe(4);
    expect(chromaticNumber(puzzleById('r6-fewest-colours')!.graph)).toBe(3);
    expect(chromaticNumber(puzzleById('r7-impossible-palette')!.graph)).toBe(4);
    expect(chromaticNumber(puzzleById('daily-mon')!.graph)).toBe(4);
  });

  it('minimum spanning tree costs match the explanations', () => {
    expect(mstWeight(puzzleById('c3-cheapest-grid')!.graph)).toBe(13);
    expect(mstWeight(puzzleById('c4-city-fibre')!.graph)).toBe(19);
    expect(mstWeight(puzzleById('c6-mega-grid')!.graph)).toBe(23);
    expect(mstWeight(puzzleById('daily-wed')!.graph)).toBe(18);
  });

  it('weighted shortest paths beat fewest-edge routes', () => {
    const f3 = puzzleById('f3-shortest-trail')!;
    const ok = validateAnswer(f3.graph, f3.steps[0], { mechanic: 'path', walk: ['S', 'A', 'D', 'T'] });
    const tooSlow = validateAnswer(f3.graph, f3.steps[0], { mechanic: 'path', walk: ['S', 'C', 'T'] });
    expect(ok.solved).toBe(true);
    expect(tooSlow.solved).toBe(false);
  });

  it('rejects answers that random clicking might produce', () => {
    const v2 = puzzleById('v2-five-houses')!;
    expect(validateAnswer(v2.graph, v2.steps[0], { mechanic: 'connect', edges: [['A', 'B'], ['C', 'D']] }).solved).toBe(false);
    const c3 = puzzleById('c3-cheapest-grid')!;
    expect(validateAnswer(c3.graph, c3.steps[0], { mechanic: 'spanning', edges: ['A-B', 'P-B', 'C-D', 'B-D'] }).solved).toBe(false);
    const v8 = puzzleById('v8-join-neighbourhoods')!;
    expect(
      validateAnswer(v8.graph, v8.steps[0], { mechanic: 'connect', edges: [['C', 'D'], ['C', 'F'], ['E', 'H']] }).solved,
    ).toBe(false); // over budget
    const r6 = puzzleById('r6-fewest-colours')!;
    const four = { A: 0, B: 1, C: 0, D: 2, E: 3, F: 1, G: 0, H: 2 };
    expect(validateAnswer(r6.graph, r6.steps[0], { mechanic: 'color', colors: four }).solved).toBe(false);
    const i4 = puzzleById('i4-konigsberg')!;
    expect(validateAnswer(i4.graph, i4.steps[0], { mechanic: 'impossible' }).solved).toBe(true);
    const i1 = puzzleById('i1-bridge-walk')!;
    expect(validateAnswer(i1.graph, i1.steps[0], { mechanic: 'impossible' }).solved).toBe(false);
  });
});

describe('stars', () => {
  it('never penalises children too much', () => {
    expect(computeStars(0, 0)).toBe(3);
    expect(computeStars(1, 0)).toBe(3);
    expect(computeStars(2, 0)).toBe(2);
    expect(computeStars(3, 5)).toBe(1);
  });
});
