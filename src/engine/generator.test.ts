import { describe, expect, it } from 'vitest';
import { ARENA_KINDS, generateArenaPuzzle, generateArenaRound, seededRandom, type ArenaDifficulty } from './generator';
import { checkImpossibleClaim, solveStep, validateAnswer } from './validators/puzzleValidator';
import { isConnected } from './graph';

describe('arena generator', () => {
  it('is deterministic for a given seed', () => {
    const a = seededRandom(42);
    const b = seededRandom(42);
    expect([a(), a(), a()]).toEqual([b(), b(), b()]);
    expect(generateArenaRound('medium', 7).map((p) => p.id)).toEqual(generateArenaRound('medium', 7).map((p) => p.id));
  });

  it('builds solvable (or provably impossible) puzzles for every kind and difficulty', () => {
    const levels: ArenaDifficulty[] = ['easy', 'medium', 'hard'];
    for (const kind of ARENA_KINDS) {
      for (const d of levels) {
        for (let seed = 1; seed <= 12; seed++) {
          const p = generateArenaPuzzle(kind, d, seed);
          if (kind !== 'components') expect(isConnected(p.graph)).toBe(true);
          const step = p.steps[0];
          const answer = solveStep(p.graph, step);
          if (answer === null) {
            expect(checkImpossibleClaim(p.graph, step).solved).toBe(true);
          } else {
            expect(validateAnswer(p.graph, step, answer).solved, `${p.id}`).toBe(true);
          }
        }
      }
    }
  });

  it('makes rounds of distinct challenge types', () => {
    const round = generateArenaRound('hard', 3);
    expect(round).toHaveLength(5);
    expect(new Set(round.map((p) => p.title)).size).toBe(5);
  });
});
