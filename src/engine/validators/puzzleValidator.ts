/**
 * Puzzle validation.
 *
 * Every answer is checked programmatically against the graph — never against a
 * stored "correct click list". That means any mathematically valid solution is
 * accepted (any shortest path, any minimum spanning tree, any proper colouring)
 * and random clicking can never trick the game into a success.
 *
 * Each validator returns a child-friendly, specific message explaining what is
 * right or what to try next.
 */
import {
  analyzeEuler,
  asUndirected,
  bfsShortestPath,
  canAddEdge,
  checkEulerTrail,
  checkWalk,
  chromaticNumber,
  connectedComponents,
  degreeMap,
  edgesBetween,
  findColoring,
  findCycle,
  findHamiltonian,
  isBipartite,
  isConnected,
  isHamiltonian,
  isSimpleCycle,
  isValidBfsOrder,
  isValidDfsOrder,
  isWeighted,
  maxClique,
  maxFlow,
  mstWeight,
  neighbors,
  reachableFrom,
  shortestDistance,
  validateColoring,
  validateSpanningTree,
  verticesThatReach,
  canReach,
  hasCycle,
  shortestPath,
  findEulerTrail,
  kruskal,
  bfs,
  dfs,
} from '../graph';
import type { EdgeId, NodeId } from '../graph';
import type {
  ColorStep,
  ConnectStep,
  CountStep,
  EulerStep,
  Nouns,
  PathStep,
  PuzzleGraph,
  PuzzleStep,
  Quantity,
  SelectCriterion,
  SelectStep,
  SpanningStep,
  StepAnswer,
  StepResult,
  TraverseStep,
} from '../../types/puzzle';

export const DEFAULT_NOUNS: Nouns = { node: 'place', nodes: 'places', edge: 'connection', edges: 'connections' };

export interface ValidationContext {
  nouns?: Nouns;
  weightUnit?: string;
}

/* --------------------------------- helpers -------------------------------- */

export const labelOf = (g: PuzzleGraph, id: NodeId) => g.nodes.find((n) => n.id === id)?.label ?? id;

/** "A", "A and B", "A, B and C" */
export function listNames(g: PuzzleGraph, ids: NodeId[]): string {
  const names = ids.map((id) => labelOf(g, id));
  if (names.length <= 1) return names.join('');
  return `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;
}

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/** Adds player-drawn edges to a puzzle graph (ids are stable and unique). */
export function withAddedEdges(g: PuzzleGraph, pairs: [NodeId, NodeId][]): PuzzleGraph {
  return {
    ...g,
    edges: [...g.edges, ...pairs.map(([from, to], i) => ({ id: `new-${i}-${from}-${to}`, from, to }))],
  };
}

const samePair = (directed: boolean, a: [NodeId, NodeId], b: [NodeId, NodeId]) =>
  (a[0] === b[0] && a[1] === b[1]) || (!directed && a[0] === b[1] && a[1] === b[0]);

/** Is the pair one the step allows the player to draw? */
export function isAllowedPair(g: PuzzleGraph, step: ConnectStep, pair: [NodeId, NodeId]): boolean {
  if (!step.candidates) return true;
  return step.candidates.some((c) => samePair(g.directed, c, pair));
}

/* ------------------------------ select & count ---------------------------- */

/** The set of vertices that satisfy a selection rule. */
export function selectAnswerSet(g: PuzzleGraph, criterion: SelectCriterion): NodeId[] {
  const deg = degreeMap(g);
  const ids = g.nodes.map((n) => n.id);
  switch (criterion.type) {
    case 'maxDegree': {
      const max = Math.max(...ids.map((id) => deg[id]));
      return ids.filter((id) => deg[id] === max);
    }
    case 'minDegree': {
      const min = Math.min(...ids.map((id) => deg[id]));
      return ids.filter((id) => deg[id] === min);
    }
    case 'isolated':
      return ids.filter((id) => deg[id] === 0);
    case 'oddDegree':
      return ids.filter((id) => deg[id] % 2 === 1);
    case 'degree':
      return ids.filter((id) => deg[id] === criterion.value);
    case 'neighbors':
      return neighbors(asUndirected(g), criterion.of);
    case 'reachableFrom':
      return [...reachableFrom(g, criterion.source)].filter((id) => id !== criterion.source);
    case 'canReach':
      return verticesThatReach(g, criterion.target);
  }
}

function describeForCriterion(g: PuzzleGraph, id: NodeId, c: SelectCriterion, nouns: Nouns): string {
  const deg = degreeMap(g);
  const name = labelOf(g, id);
  switch (c.type) {
    case 'reachableFrom':
      return canReach(g, c.source, id)
        ? `${name} can be reached from ${labelOf(g, c.source)}.`
        : `${name} can't be reached from ${labelOf(g, c.source)} — check which way the arrows point.`;
    case 'canReach':
      return canReach(g, id, c.target)
        ? `${name} can reach ${labelOf(g, c.target)}.`
        : `${name} can't reach ${labelOf(g, c.target)} — follow its arrows and see where you get stuck.`;
    case 'neighbors':
      return edgesBetween(asUndirected(g), id, c.of).length > 0
        ? `${name} is joined directly to ${labelOf(g, c.of)}.`
        : `${name} is not joined directly to ${labelOf(g, c.of)}.`;
    default:
      return `${name} has ${plural(deg[id], nouns.edge, nouns.edges)}${c.type === 'oddDegree' ? (deg[id] % 2 ? ' (odd)' : ' (even)') : ''}.`;
  }
}

function validateSelect(g: PuzzleGraph, step: SelectStep, chosen: NodeId[], nouns: Nouns): StepResult {
  const answer = selectAnswerSet(g, step.criterion);
  if (!step.multi) {
    if (chosen.length !== 1) return { solved: false, message: `Pick exactly one ${nouns.node}.` };
    const pick = chosen[0];
    const detail = describeForCriterion(g, pick, step.criterion, nouns);
    if (answer.includes(pick)) return { solved: true, message: `Yes! ${detail}`, highlightNodes: [pick] };
    const nudge: Record<string, string> = {
      maxDegree: `Look for a ${nouns.node} with even more ${nouns.edges}.`,
      minDegree: `Look for a ${nouns.node} with fewer ${nouns.edges}.`,
      isolated: `A lonely ${nouns.node} has no ${nouns.edges} at all.`,
    };
    return { solved: false, message: `${detail} ${nudge[step.criterion.type] ?? 'Try another one!'}`, highlightNodes: [pick] };
  }
  const extra = chosen.filter((id) => !answer.includes(id));
  const missing = answer.filter((id) => !chosen.includes(id));
  if (extra.length === 0 && missing.length === 0) {
    return { solved: true, message: `You found all ${answer.length}: ${listNames(g, answer)}!`, highlightNodes: answer };
  }
  if (extra.length > 0) {
    return {
      solved: false,
      message: `${describeForCriterion(g, extra[0], step.criterion, nouns)} So it doesn't belong in your answer.`,
      highlightNodes: [extra[0]],
    };
  }
  return {
    solved: false,
    incomplete: true,
    message: `Good so far — you found ${chosen.length} of ${answer.length}. ${plural(missing.length, 'more is', 'more are')} hiding!`,
  };
}

/** Computes the true value of a number question. */
export function computeQuantity(g: PuzzleGraph, q: Quantity): number {
  switch (q.type) {
    case 'components':
      return connectedComponents(g).length;
    case 'degree':
      return degreeMap(g)[q.node] ?? 0;
    case 'edges':
      return g.edges.length;
    case 'vertices':
      return g.nodes.length;
    case 'chromatic':
      return chromaticNumber(g);
    case 'treeEdges':
      return Math.max(0, g.nodes.length - 1);
    case 'oddVertices': {
      const d = degreeMap(g);
      return g.nodes.filter((n) => d[n.id] % 2 === 1).length;
    }
    case 'maxFlow':
      return maxFlow(g, q.source, q.sink).value;
    case 'shortestDistance':
      return shortestDistance(g, q.from, q.to);
  }
}

function validateCount(g: PuzzleGraph, step: CountStep, value: number, nouns: Nouns): StepResult {
  const answer = computeQuantity(g, step.quantity);
  if (value === answer) return { solved: true, message: `Correct — the answer is ${answer}${step.unit ? ` ${step.unit}` : ''}!`, stats: { answer } };
  const nudges: Record<Quantity['type'], string> = {
    components: `Count each separate group once. A ${nouns.node} on its own is a group too!`,
    degree: `Count every ${nouns.edge} that touches it — follow each line to the edge of the ${nouns.node}.`,
    edges: `Count every ${nouns.edge} once. Tap them as you count!`,
    vertices: `Count every ${nouns.node} once.`,
    chromatic: 'Imagine colouring it: what is the fewest colours where neighbours never match?',
    treeEdges: `Imagine building it: how many ${nouns.edges} join everything without making a loop?`,
    oddVertices: `Find the degree of each ${nouns.node} and count the odd ones.`,
    maxFlow: 'Water is only as fast as the narrowest pipes. Look for the tightest squeeze between start and finish.',
    shortestDistance: 'Add up the numbers along a few different routes and compare.',
  };
  return { solved: false, message: `${value} isn't quite right. ${nudges[step.quantity.type]}` };
}

/* ---------------------------------- connect -------------------------------- */

function validateConnect(g: PuzzleGraph, step: ConnectStep, pairs: [NodeId, NodeId][], nouns: Nouns): StepResult {
  // Re-check every drawn edge so the result cannot be faked.
  let working: PuzzleGraph = g;
  for (const pair of pairs) {
    const check = canAddEdge(working, pair[0], pair[1], { allowParallel: step.allowParallel });
    if (!check.ok || !isAllowedPair(g, step, pair)) {
      return { solved: false, message: `The ${nouns.edge} from ${labelOf(g, pair[0])} to ${labelOf(g, pair[1])} isn't allowed here.` };
    }
    working = withAddedEdges(working, [pair]);
  }
  const combined = withAddedEdges(g, pairs);
  const newIds = combined.edges.slice(g.edges.length).map((e) => e.id);
  const goal = step.goal;
  let result: StepResult;

  const disconnectedMessage = (): StepResult => {
    const comps = connectedComponents(combined);
    const lonely = comps.slice(1).flat();
    return {
      solved: false,
      incomplete: true,
      message: `Not everyone is connected yet — there are ${comps.length} separate groups. ${listNames(combined, lonely.slice(0, 3))} can't reach the biggest group.`,
      highlightNodes: lonely,
    };
  };

  switch (goal.type) {
    case 'connected':
      result = isConnected(combined)
        ? { solved: true, message: `Everyone is connected! Any ${nouns.node} can reach any other.` }
        : disconnectedMessage();
      break;
    case 'tree': {
      if (!isConnected(combined)) {
        result = disconnectedMessage();
        break;
      }
      const cycle = findCycle(combined);
      result = cycle
        ? {
            solved: false,
            message: `Everything is connected, but there's a loop through ${listNames(combined, cycle.nodes)}. A tree has no loops — remove one of those ${nouns.edges}.`,
            highlightEdges: cycle.edges,
          }
        : { solved: true, message: `A perfect tree: ${combined.nodes.length} ${nouns.nodes} joined by ${combined.edges.length} ${nouns.edges}, with no loops.` };
      break;
    }
    case 'degrees': {
      const deg = degreeMap(combined);
      const wrong = combined.nodes.filter((n) => deg[n.id] !== goal.degrees[n.id]).map((n) => n.id);
      result =
        wrong.length === 0
          ? { solved: true, message: `Every ${nouns.node} has exactly the right number of ${nouns.edges}!` }
          : {
              solved: false,
              message: wrong
                .slice(0, 2)
                .map((id) => `${labelOf(combined, id)} has ${deg[id]} but wants ${goal.degrees[id]}.`)
                .join(' '),
              highlightNodes: wrong,
            };
      break;
    }
    case 'components': {
      const k = connectedComponents(combined).length;
      result =
        k === goal.count
          ? { solved: true, message: `Exactly ${goal.count} groups — well done!` }
          : { solved: false, message: `Right now there are ${k} groups. The goal is ${goal.count}.` };
      break;
    }
    case 'eulerPath':
    case 'eulerCircuit': {
      const a = analyzeEuler(combined);
      const ok = goal.type === 'eulerCircuit' ? a.kind === 'circuit' : a.kind !== 'none';
      result = ok
        ? {
            solved: true,
            message:
              a.kind === 'circuit'
                ? `Now every ${nouns.node} has an even number of ${nouns.edges} — a round trip is possible!`
                : `Now only 2 ${nouns.nodes} are odd — a walk over every ${nouns.edge} is possible!`,
          }
        : {
            solved: false,
            message:
              goal.type === 'eulerCircuit' && a.kind === 'path'
                ? `Closer! ${listNames(combined, a.oddVertices)} still have an odd number of ${nouns.edges}. For a round trip every ${nouns.node} must be even.`
                : a.reason,
            highlightNodes: a.oddVertices,
          };
      break;
    }
  }

  if (result.solved && step.maxNewEdges !== undefined && pairs.length > step.maxNewEdges) {
    return {
      solved: false,
      message: `That works, but you used ${pairs.length} new ${nouns.edges}. Can you do it with only ${step.maxNewEdges}?`,
      highlightEdges: newIds,
    };
  }
  return result;
}

/* ------------------------------------ path --------------------------------- */

function validatePath(g: PuzzleGraph, step: PathStep, walk: NodeId[], ctx: Required<ValidationContext>): StepResult {
  const { nouns, weightUnit } = ctx;
  if (walk.length === 0) return { solved: false, incomplete: true, message: `Click a ${nouns.node} to start.` };
  const check = checkWalk(g, walk);
  if (!check.valid) {
    const i = check.badStep!;
    return { solved: false, message: `There's no ${nouns.edge} from ${labelOf(g, walk[i])} to ${labelOf(g, walk[i + 1])}.` };
  }
  if (step.start && walk[0] !== step.start) return { solved: false, message: `Start at ${labelOf(g, step.start)}.` };

  switch (step.goal) {
    case 'any':
    case 'shortest': {
      const end = step.end!;
      if (walk[walk.length - 1] !== end) return { solved: false, incomplete: true, message: `Keep going until you reach ${labelOf(g, end)}.` };
      if (step.goal === 'any') return { solved: true, message: `You found a path with ${plural(walk.length - 1, nouns.edge, nouns.edges)}!` };
      const weighted = isWeighted(g);
      // Unweighted → BFS counts edges. Weighted → Dijkstra adds up weights.
      const best = weighted
        ? shortestDistance(g, walk[0], end)
        : (bfsShortestPath(g, walk[0], end)?.edges.length ?? Infinity);
      const yours = weighted ? check.weight : walk.length - 1;
      const unit = weighted ? weightUnit : nouns.edges;
      if (yours === best) {
        return {
          solved: true,
          message: `That's the shortest possible route: ${yours} ${unit}!`,
          highlightEdges: check.edges,
          stats: { yours, best },
        };
      }
      return {
        solved: false,
        message: `You reached ${labelOf(g, end)} in ${yours} ${unit} — nice! But a shorter route exists. ${weighted ? 'Fewer steps is not always faster: add up the numbers.' : `Try using fewer ${nouns.edges}.`}`,
        highlightEdges: check.edges,
        stats: { yours, best },
      };
    }
    case 'cycle': {
      if (walk.length < 2 || walk[0] !== walk[walk.length - 1]) {
        return { solved: false, incomplete: true, message: `A cycle must end where it began. Find a way back to ${labelOf(g, walk[0])}.` };
      }
      return isSimpleCycle(g, walk)
        ? { solved: true, message: `You found a cycle through ${plural(walk.length - 1, nouns.node, nouns.nodes)}!`, highlightEdges: check.edges }
        : { solved: false, message: `That loop repeats a ${nouns.node} or ${nouns.edge}. A cycle visits each ${nouns.node} only once before returning.` };
    }
    case 'hamiltonianPath':
    case 'hamiltonianCycle': {
      const cycle = step.goal === 'hamiltonianCycle';
      if (isHamiltonian(g, walk, cycle)) {
        return { solved: true, message: `You visited all ${g.nodes.length} ${nouns.nodes} exactly once${cycle ? ' and came back home' : ''}!` };
      }
      const visited = new Set(walk);
      const missing = g.nodes.filter((n) => !visited.has(n.id)).map((n) => n.id);
      if (missing.length > 0) return { solved: false, incomplete: true, message: `Still to visit: ${listNames(g, missing)}.`, highlightNodes: missing };
      if (cycle) return { solved: false, incomplete: true, message: `You visited everyone! Now return to ${labelOf(g, walk[0])} to finish the round trip.` };
      return { solved: false, message: `Each ${nouns.node} may be visited only once.` };
    }
  }
}

/* ----------------------------------- euler --------------------------------- */

function validateEuler(g: PuzzleGraph, step: EulerStep, start: NodeId, edges: EdgeId[], nouns: Nouns): StepResult {
  if (step.start && start !== step.start) return { solved: false, message: `This walk must start at ${labelOf(g, step.start)}.` };
  const t = checkEulerTrail(g, start, edges);
  if (!t.valid) {
    const msg = {
      'reused-edge': `You already crossed that ${nouns.edge} — each one may be used only once.`,
      'not-incident': `That ${nouns.edge} doesn't touch ${labelOf(g, t.end)}, where you are standing.`,
      'wrong-direction': `That ${nouns.edge} is one-way, pointing the other direction.`,
      'unknown-edge': `That ${nouns.edge} doesn't exist.`,
    }[t.reason!];
    return { solved: false, message: msg };
  }
  if (!t.complete) {
    const left = g.edges.length - edges.length;
    return { solved: false, incomplete: true, message: `${plural(left, `${nouns.edge} is`, `${nouns.edges} are`)} still waiting to be crossed.` };
  }
  if (step.circuit && t.end !== start) {
    return { solved: false, message: `You crossed every ${nouns.edge}, but finished at ${labelOf(g, t.end)}. A circuit must end back at ${labelOf(g, start)}.` };
  }
  return {
    solved: true,
    message: `Every ${nouns.edge} crossed exactly once${t.end === start ? ' — and you ended right where you started' : ''}!`,
    highlightEdges: edges,
  };
}

/* ----------------------------------- colour -------------------------------- */

function validateColor(g: PuzzleGraph, step: ColorStep, colors: Record<NodeId, number>, nouns: Nouns): StepResult {
  const v = validateColoring(g, colors);
  if (!v.complete) return { solved: false, incomplete: true, message: `${plural(v.uncolored.length, `${nouns.node} still needs`, `${nouns.nodes} still need`)} a colour.`, highlightNodes: v.uncolored };
  if (v.conflicts.length > 0) {
    const e = g.edges.find((x) => x.id === v.conflicts[0])!;
    return {
      solved: false,
      message: `${labelOf(g, e.from)} and ${labelOf(g, e.to)} are neighbours with the same colour. Neighbours must be different!`,
      highlightEdges: v.conflicts,
      highlightNodes: [e.from, e.to],
    };
  }
  if (v.colorsUsed > step.maxColors) return { solved: false, message: `You used ${v.colorsUsed} colours, but only ${step.maxColors} are allowed.` };
  const chi = chromaticNumber(g);
  if (step.requireMinimum && v.colorsUsed > chi) {
    return { solved: false, message: `It works with ${v.colorsUsed} colours! But it can be done with fewer. Can you find a way?`, stats: { used: v.colorsUsed } };
  }
  return { solved: true, message: `Beautiful! No two neighbours share a colour, and you used ${v.colorsUsed}.`, stats: { used: v.colorsUsed, minimum: chi } };
}

/* -------------------------------- spanning tree ---------------------------- */

function validateSpanning(g: PuzzleGraph, step: SpanningStep, edges: EdgeId[], ctx: Required<ValidationContext>): StepResult {
  const { nouns, weightUnit } = ctx;
  const v = validateSpanningTree(g, edges);
  const sub: PuzzleGraph = { ...g, directed: false, edges: g.edges.filter((e) => edges.includes(e.id)) };
  if (v.hasCycle) {
    const cyc = findCycle(sub)!;
    return {
      solved: false,
      message: `There's a loop through ${listNames(g, cyc.nodes)}. One ${nouns.edge} in that loop is extra — a tree never has loops.`,
      highlightEdges: cyc.edges,
    };
  }
  if (!v.connected) {
    const comps = connectedComponents(sub);
    const lonely = comps.slice(1).flat();
    return {
      solved: false,
      incomplete: true,
      message: `${plural(lonely.length, `${nouns.node} is`, `${nouns.nodes} are`)} not linked to the rest yet: ${listNames(g, lonely.slice(0, 3))}${lonely.length > 3 ? '…' : ''}.`,
      highlightNodes: lonely,
    };
  }
  const best = mstWeight(g);
  const weighted = isWeighted(g);
  if (step.goal === 'minimum' && v.totalWeight > best) {
    return {
      solved: false,
      message: `Your network works and costs ${v.totalWeight} ${weightUnit}. A cheaper network is possible — try swapping an expensive ${nouns.edge} for a cheaper one.`,
      stats: { cost: v.totalWeight, optimal: best },
    };
  }
  return {
    solved: true,
    message: weighted
      ? `A ${step.goal === 'minimum' ? 'minimum ' : ''}spanning tree! Total cost: ${v.totalWeight} ${weightUnit}.`
      : `A spanning tree: all ${g.nodes.length} ${nouns.nodes} linked with ${v.edgeCount} ${nouns.edges} and no loops.`,
    stats: { cost: v.totalWeight, optimal: best },
  };
}

/* ---------------------------------- traverse ------------------------------- */

function validateTraverse(g: PuzzleGraph, step: TraverseStep, order: NodeId[]): StepResult {
  const ok = step.algorithm === 'bfs' ? isValidBfsOrder(g, step.start, order) : isValidDfsOrder(g, step.start, order);
  const reachable = reachableFrom(g, step.start).size;
  if (ok) return { solved: true, message: `A perfect ${step.algorithm === 'bfs' ? 'breadth-first' : 'depth-first'} search of all ${reachable} stops!` };
  if (order.length < reachable) return { solved: false, incomplete: true, message: `Keep exploring — ${reachable - order.length} stops to go.` };
  return { solved: false, message: `That visit order doesn't follow the ${step.algorithm.toUpperCase()} rule.` };
}

/* ---------------------------------- dispatch ------------------------------- */

/** Validates a player's answer for one step. */
export function validateAnswer(g: PuzzleGraph, step: PuzzleStep, answer: StepAnswer, context: ValidationContext = {}): StepResult {
  const ctx: Required<ValidationContext> = { nouns: context.nouns ?? DEFAULT_NOUNS, weightUnit: context.weightUnit ?? 'points' };
  if (answer.mechanic === 'impossible') return checkImpossibleClaim(g, step);
  if (answer.mechanic !== step.mechanic) return { solved: false, message: 'That answer type does not match this step.' };
  switch (step.mechanic) {
    case 'connect':
      return validateConnect(g, step, (answer as Extract<StepAnswer, { mechanic: 'connect' }>).edges, ctx.nouns);
    case 'select':
      return validateSelect(g, step, (answer as Extract<StepAnswer, { mechanic: 'select' }>).nodes, ctx.nouns);
    case 'count':
      return validateCount(g, step, (answer as Extract<StepAnswer, { mechanic: 'count' }>).value, ctx.nouns);
    case 'path':
      return validatePath(g, step, (answer as Extract<StepAnswer, { mechanic: 'path' }>).walk, ctx);
    case 'euler': {
      const a = answer as Extract<StepAnswer, { mechanic: 'euler' }>;
      return validateEuler(g, step, a.start, a.edges, ctx.nouns);
    }
    case 'color':
      return validateColor(g, step, (answer as Extract<StepAnswer, { mechanic: 'color' }>).colors, ctx.nouns);
    case 'spanning':
      return validateSpanning(g, step, (answer as Extract<StepAnswer, { mechanic: 'spanning' }>).edges, ctx);
    case 'traverse':
      return validateTraverse(g, step, (answer as Extract<StepAnswer, { mechanic: 'traverse' }>).order);
  }
}

/* ------------------------------ impossibility ------------------------------ */

export interface Possibility {
  possible: boolean;
  reason: string;
}

/** Decides — mathematically — whether a step can be solved at all. */
export function stepPossibility(g: PuzzleGraph, step: PuzzleStep): Possibility {
  switch (step.mechanic) {
    case 'euler': {
      const a = analyzeEuler(g);
      if (a.kind === 'none') return { possible: false, reason: a.reason };
      if (step.circuit && a.kind === 'path') {
        return {
          possible: false,
          reason: `Exactly two vertices (${listNames(g, a.oddVertices)}) are odd, so you can cross every edge once — but you can never get back to the start.`,
        };
      }
      if (step.start && !a.startVertices.includes(step.start)) {
        return { possible: false, reason: `A trail over every edge must start at ${listNames(g, a.startVertices)}, not ${labelOf(g, step.start)}.` };
      }
      return { possible: true, reason: a.reason };
    }
    case 'color': {
      const chi = chromaticNumber(g);
      if (chi <= step.maxColors) return { possible: true, reason: `It can be coloured with ${chi} colours.` };
      const clique = maxClique(g);
      if (clique.length > step.maxColors) {
        return {
          possible: false,
          reason: `${listNames(g, clique)} all touch each other, so they need ${clique.length} different colours — but you only have ${step.maxColors}.`,
        };
      }
      if (step.maxColors === 2 && !isBipartite(g)) {
        return {
          possible: false,
          reason: 'With 2 colours, neighbours must alternate. A ring with an odd number of members always breaks the pattern — the last one touches the first!',
        };
      }
      return { possible: false, reason: `This needs at least ${chi} colours, but you only have ${step.maxColors}.` };
    }
    case 'path': {
      if (step.goal === 'hamiltonianPath' || step.goal === 'hamiltonianCycle') {
        const h = findHamiltonian(g, { cycle: step.goal === 'hamiltonianCycle', start: step.start });
        return h ? { possible: true, reason: 'A tour exists.' } : { possible: false, reason: 'No route visits every vertex exactly once.' };
      }
      if (step.goal === 'cycle') return hasCycle(g) ? { possible: true, reason: 'A cycle exists.' } : { possible: false, reason: 'This graph is a tree — it has no cycles.' };
      const ok = step.start && step.end ? canReach(g, step.start, step.end) : true;
      return ok ? { possible: true, reason: 'A route exists.' } : { possible: false, reason: 'There is no route between them.' };
    }
    case 'spanning':
      return isConnected(g)
        ? { possible: true, reason: 'The graph is connected, so a spanning tree exists.' }
        : { possible: false, reason: 'The graph is split into pieces, so no tree can reach everyone.' };
    case 'connect':
      return solveConnect(g, step) ? { possible: true, reason: 'It can be done.' } : { possible: false, reason: 'No set of new edges within the budget reaches the goal.' };
    default:
      return { possible: true, reason: 'This question always has an answer.' };
  }
}

export function checkImpossibleClaim(g: PuzzleGraph, step: PuzzleStep): StepResult {
  const p = stepPossibility(g, step);
  return p.possible
    ? { solved: false, message: "Actually, this one IS possible! Keep experimenting — try a hint if you're stuck." }
    : { solved: true, message: `You're right — it's impossible! ${p.reason}` };
}

/* ---------------------------------- solver --------------------------------- */

const dist = (g: PuzzleGraph, a: NodeId, b: NodeId) => {
  const p = g.nodes.find((n) => n.id === a)!;
  const q = g.nodes.find((n) => n.id === b)!;
  return Math.hypot(p.x - q.x, p.y - q.y);
};

/** Pairs a connect step allows, shortest first (nicer-looking solutions). */
function candidatePairs(g: PuzzleGraph, step: ConnectStep): [NodeId, NodeId][] {
  const pairs: [NodeId, NodeId][] = step.candidates
    ? [...step.candidates]
    : g.nodes.flatMap((a, i) => g.nodes.slice(i + 1).map((b) => [a.id, b.id] as [NodeId, NodeId]));
  return pairs.sort((p, q) => dist(g, p[0], p[1]) - dist(g, q[0], q[1]));
}

/** Searches for edges to add that satisfy a connect step (small graphs only). */
export function solveConnect(g: PuzzleGraph, step: ConnectStep): [NodeId, NodeId][] | null {
  const pairs = candidatePairs(g, step);
  const budget = step.maxNewEdges ?? g.nodes.length * 2;
  const goal = step.goal;
  const ok = (added: [NodeId, NodeId][]) => validateConnect(g, { ...step, maxNewEdges: undefined }, added, DEFAULT_NOUNS).solved;

  if (goal.type === 'connected' || goal.type === 'tree') {
    // Greedy: join separate components with the shortest allowed edges.
    if (goal.type === 'tree' && hasCycle(g)) return null;
    const added: [NodeId, NodeId][] = [];
    let current = g;
    for (const p of pairs) {
      if (isConnected(current)) break;
      const idx = Object.fromEntries(connectedComponents(current).flatMap((c, i) => c.map((id) => [id, i])));
      if (idx[p[0]] !== idx[p[1]]) {
        added.push(p);
        current = withAddedEdges(g, added);
      }
    }
    return ok(added) && added.length <= budget ? added : null;
  }

  // Generic depth-first search over subsets of allowed pairs, smallest first.
  const maxDepth = Math.min(budget, 8);
  const allowRepeat = !!step.allowParallel;
  const search = (start: number, added: [NodeId, NodeId][], depthLeft: number): [NodeId, NodeId][] | null => {
    if (ok(added)) return [...added];
    if (depthLeft === 0) return null;
    for (let i = start; i < pairs.length; i++) {
      const pair = pairs[i];
      const working = withAddedEdges(g, added);
      if (!canAddEdge(working, pair[0], pair[1], { allowParallel: step.allowParallel }).ok) continue;
      if (goal.type === 'degrees') {
        const d = degreeMap(working);
        if (d[pair[0]] >= goal.degrees[pair[0]] || d[pair[1]] >= goal.degrees[pair[1]]) continue;
      }
      added.push(pair);
      const found = search(allowRepeat ? i : i + 1, added, depthLeft - 1);
      if (found) return found;
      added.pop();
    }
    return null;
  };
  for (let depth = 0; depth <= maxDepth; depth++) {
    const found = search(0, [], depth);
    if (found) return found;
  }
  return null;
}

/**
 * Produces one correct answer for a step, or null when the step is impossible.
 * Used for the step-by-step hint, the "show me" demo and the solvability tests.
 */
export function solveStep(g: PuzzleGraph, step: PuzzleStep, authored?: StepAnswer): StepAnswer | null {
  if (authored) return authored;
  if (!stepPossibility(g, step).possible) return null;
  switch (step.mechanic) {
    case 'connect': {
      const edges = solveConnect(g, step);
      return edges ? { mechanic: 'connect', edges } : null;
    }
    case 'select': {
      const set = selectAnswerSet(g, step.criterion);
      return { mechanic: 'select', nodes: step.multi ? set : set.slice(0, 1) };
    }
    case 'count':
      return { mechanic: 'count', value: computeQuantity(g, step.quantity) };
    case 'path': {
      if (step.goal === 'hamiltonianPath' || step.goal === 'hamiltonianCycle') {
        const h = findHamiltonian(g, { cycle: step.goal === 'hamiltonianCycle', start: step.start });
        return h ? { mechanic: 'path', walk: h } : null;
      }
      if (step.goal === 'cycle') {
        const c = findCycle(g);
        return c ? { mechanic: 'path', walk: [...c.nodes, c.nodes[0]] } : null;
      }
      if (!step.start || !step.end) return null;
      if (isWeighted(g)) {
        const sp = shortestPathNodes(g, step.start, step.end);
        return sp ? { mechanic: 'path', walk: sp } : null;
      }
      const p = bfsShortestPath(g, step.start, step.end);
      return p ? { mechanic: 'path', walk: p.nodes } : null;
    }
    case 'euler': {
      const a = analyzeEuler(g);
      const start = step.start ?? a.startVertices[0];
      const trail = findEulerTrailFrom(g, start);
      return trail ? { mechanic: 'euler', start, edges: trail } : null;
    }
    case 'color': {
      const k = step.requireMinimum ? chromaticNumber(g) : step.maxColors;
      const colors = findColoring(g, Math.min(k, step.maxColors));
      return colors ? { mechanic: 'color', colors } : null;
    }
    case 'spanning':
      return { mechanic: 'spanning', edges: kruskalEdges(g) };
    case 'traverse':
      return { mechanic: 'traverse', order: traverseOrder(g, step) };
  }
}

// Small adapters so the solver above reads top-to-bottom.
const shortestPathNodes = (g: PuzzleGraph, s: NodeId, t: NodeId) => shortestPath(g, s, t)?.nodes ?? null;
const findEulerTrailFrom = (g: PuzzleGraph, s: NodeId) => findEulerTrail(g, s);
const kruskalEdges = (g: PuzzleGraph) => kruskal(g).edges;
const traverseOrder = (g: PuzzleGraph, step: TraverseStep) => (step.algorithm === 'bfs' ? bfs(g, step.start).order : dfs(g, step.start).order);

/** The graph after a step: connect steps permanently add the drawn edges. */
export function applyStep(g: PuzzleGraph, step: PuzzleStep, answer: StepAnswer): PuzzleGraph {
  if (step.mechanic === 'connect' && answer.mechanic === 'connect') return withAddedEdges(g, answer.edges);
  return g;
}

/**
 * Stars: everyone who finishes earns at least 1 star. Hints cost at most one
 * star (using 2+ hints), and several wrong checks cost one more.
 */
export function computeStars(hintsUsed: number, mistakes: number): 1 | 2 | 3 {
  let s = 3;
  if (hintsUsed >= 2) s--;
  if (mistakes >= 3) s--;
  return Math.max(1, s) as 1 | 2 | 3;
}
