/** World 2 — Island Bridges: Euler paths and circuits, odd degrees, Königsberg. */
import type { Puzzle } from '../../types/puzzle';
import { N, graph } from './helpers';

const bridges = { node: 'island', nodes: 'islands', edge: 'bridge', edges: 'bridges' };

const konigsbergNodes = [
  N('N', 400, 80, 'North Bank', 'flag'),
  N('I', 290, 260, 'Kneiphof', 'island'),
  N('E', 620, 260, 'Lomse', 'island'),
  N('S', 400, 430, 'South Bank', 'flag'),
];
const konigsbergEdges = 'N-I N-I S-I S-I N-E S-E I-E';

export const islandPuzzles: Puzzle[] = [
  {
    id: 'i1-bridge-walk',
    title: 'Bridge Walk',
    story: 'Captain Pip wants to cross every bridge in the bay — but crossing a bridge twice costs a toll!',
    world: 'islands',
    difficulty: 1,
    concept: 'euler',
    concepts: ['paths'],
    category: 'bridges',
    nouns: bridges,
    graph: graph(
      [N('A', 200, 140, 'Palm Isle', 'island'), N('B', 200, 380, 'Shell Isle', 'shell'), N('C', 450, 260, 'Coral Isle', 'island'), N('D', 680, 260, 'Lighthouse', 'anchor')],
      'A-B B-C C-A C-D',
    ),
    steps: [
      {
        mechanic: 'euler',
        circuit: false,
        allowImpossible: true,
        prompt: 'Click an island to start, then click bridges to cross them. Cross every bridge exactly once.',
      },
    ],
    hints: [
      'Where you start matters! Some islands are better starting points.',
      'Count the bridges at each island. Coral Isle has 3 and the Lighthouse has 1 — odd numbers. Start at one of them.',
      'Start at the Lighthouse, cross to Coral Isle, then go around the triangle: Palm Isle, Shell Isle and back to Coral Isle.',
    ],
    explanation: {
      whatYouDid: 'You crossed all 4 bridges without repeating any.',
      learned: 'A walk that uses every edge exactly once is called an Euler path, after the mathematician Leonhard Euler.',
      why: 'Exactly two islands have an odd number of bridges (Coral Isle: 3, Lighthouse: 1). An Euler path must start at one odd island and finish at the other.',
      realLife: 'Snow ploughs and postal workers plan Euler-style routes so they travel each street only once.',
    },
  },
  {
    id: 'i2-round-trip',
    title: 'Round Trip',
    story: 'The ferry must cross every bridge once and then come home to the harbour where it started.',
    world: 'islands',
    difficulty: 1,
    concept: 'euler',
    concepts: ['cycles'],
    category: 'bridges',
    nouns: bridges,
    graph: graph(
      [N('A', 150, 120, 'Gull Rock', 'bird'), N('B', 150, 390, 'Turtle Bay', 'fish'), N('C', 400, 255, 'Harbour', 'anchor'), N('D', 650, 120, 'Sun Isle', 'island'), N('E', 650, 390, 'Moon Isle', 'island')],
      'A-B B-C C-A C-D D-E E-C',
    ),
    steps: [
      {
        mechanic: 'euler',
        circuit: true,
        allowImpossible: true,
        prompt: 'Cross every bridge exactly once and finish on the island where you started.',
      },
    ],
    hints: [
      'A round trip is possible when every island has an even number of bridges. Check!',
      'The Harbour has 4 bridges: two lead to the left loop and two to the right loop.',
      'Start at the Harbour, go around the left triangle back to the Harbour, then around the right triangle.',
    ],
    explanation: {
      whatYouDid: 'You crossed all 6 bridges and returned to your starting island.',
      learned: 'An Euler path that ends where it began is called an Euler circuit.',
      why: 'Every island has an even number of bridges, so every time you arrive somewhere you can leave by a new bridge. That guarantees you can get back home.',
      realLife: 'Rubbish-collection trucks follow Euler circuits so they finish back at the depot.',
    },
  },
  {
    id: 'i3-odd-islands',
    title: 'Odd Islands',
    story: "Professor Euler's secret: islands with an odd number of bridges are special. Find them all!",
    world: 'islands',
    difficulty: 2,
    concept: 'degree',
    concepts: ['euler'],
    category: 'spot',
    nouns: bridges,
    graph: graph(
      [
        N('A', 140, 140, 'Ash', 'island'),
        N('B', 400, 80, 'Bay', 'island'),
        N('C', 660, 140, 'Cove', 'island'),
        N('D', 660, 370, 'Dock', 'anchor'),
        N('E', 400, 420, 'Ebb', 'island'),
        N('F', 140, 370, 'Fin', 'fish'),
      ],
      'A-B B-C C-D D-E E-F F-A B-E C-E A-E',
    ),
    steps: [
      {
        mechanic: 'select',
        criterion: { type: 'oddDegree' },
        multi: true,
        prompt: 'Select every island with an ODD number of bridges (1, 3, 5…).',
      },
    ],
    hints: [
      'Count the bridges at each island. Odd numbers are 1, 3, 5, 7…',
      'Ebb is a busy island — count its bridges carefully. Dock and Fin each have 2.',
      'Ash has 3, Bay has 3, Cove has 3 and Ebb has 5. Those four are odd.',
    ],
    explanation: {
      whatYouDid: 'You found the 4 islands with an odd number of bridges.',
      learned: 'The number of odd-degree vertices is always even — this is called the handshake lemma.',
      why: 'Every bridge has two ends, so the degrees add up to an even number (2 × 9 = 18). Odd degrees must therefore come in pairs.',
      realLife: 'Spotting odd vertices instantly tells planners whether a route can cover every street once.',
    },
  },
  {
    id: 'i4-konigsberg',
    title: 'The Seven Bridges of Königsberg',
    story: 'In 1736 the people of Königsberg asked: can we walk across all seven bridges exactly once? Nobody had managed it…',
    world: 'islands',
    difficulty: 2,
    concept: 'euler',
    category: 'bridges',
    nouns: { node: 'land', nodes: 'lands', edge: 'bridge', edges: 'bridges' },
    graph: graph(konigsbergNodes, konigsbergEdges),
    steps: [
      {
        mechanic: 'euler',
        circuit: false,
        allowImpossible: true,
        prompt: "Try to cross all 7 bridges exactly once. If you think it can't be done, press \"It's impossible!\"",
      },
    ],
    hints: [
      'Count the bridges touching each land. Are the numbers odd or even?',
      'An Euler path is only possible when 0 or 2 lands have an odd number of bridges.',
      "Kneiphof has 5 bridges, and the other three lands have 3 each. That's 4 odd lands — too many. Press \"It's impossible!\"",
    ],
    explanation: {
      whatYouDid: 'You discovered that the Königsberg walk is impossible — just like Leonhard Euler did in 1736!',
      learned: 'An Euler path exists only if the graph is connected and has 0 or 2 vertices of odd degree.',
      why: 'Every time you pass through a land you use one bridge in and one bridge out, so middle stops need an even number of bridges. Only the start and the end may be odd. Königsberg has 4 odd lands.',
      realLife: "Euler's proof was the very first theorem of graph theory — the start of the maths behind sat-navs and the internet.",
    },
  },
  {
    id: 'i5-fix-konigsberg',
    title: 'Fix Königsberg',
    story: 'The mayor of Königsberg will build 2 new bridges. Choose them so a round trip over every bridge becomes possible — then walk it!',
    world: 'islands',
    difficulty: 3,
    concept: 'euler',
    concepts: ['degree'],
    category: 'bridges',
    nouns: { node: 'land', nodes: 'lands', edge: 'bridge', edges: 'bridges' },
    graph: graph(konigsbergNodes, konigsbergEdges),
    steps: [
      {
        mechanic: 'connect',
        goal: { type: 'eulerCircuit' },
        maxNewEdges: 2,
        allowParallel: true,
        prompt: 'Step 1: Build at most 2 new bridges so every land has an EVEN number of bridges.',
        successText: 'Every land is even now. Time to walk!',
      },
      {
        mechanic: 'euler',
        circuit: true,
        prompt: 'Step 2: Now cross all 9 bridges exactly once and return to your start.',
      },
    ],
    hints: [
      'A new bridge adds 1 to the count of both lands it joins. Odd + 1 = even!',
      'All four lands are odd. Pair them up: each new bridge should join two odd lands.',
      'Build one bridge from North Bank to South Bank and one from Kneiphof to Lomse. Then walk: start anywhere and keep going.',
    ],
    explanation: {
      whatYouDid: 'You added 2 bridges to make every land even, then walked an Euler circuit over all 9 bridges.',
      learned: 'Adding an edge changes the degree of both its ends by 1. Pairing up odd vertices makes an Euler circuit possible.',
      why: 'Four odd vertices can be fixed with two new edges, each joining two odd vertices. With all degrees even, an Euler circuit always exists.',
      realLife: 'Route planners add extra "repeat" streets to delivery routes in exactly this way — it is called the Chinese Postman Problem.',
    },
  },
  {
    id: 'i6-grand-tour',
    title: 'Grand Bridge Tour',
    story: 'The tourist boat wants a tour that crosses all 11 bridges once. Where should it begin?',
    world: 'islands',
    difficulty: 3,
    concept: 'euler',
    concepts: ['degree'],
    category: 'bridges',
    nouns: bridges,
    graph: graph(
      [
        N('A', 110, 250, 'Anchor', 'anchor'),
        N('B', 260, 100, 'Breeze', 'island'),
        N('C', 260, 400, 'Coral', 'shell'),
        N('D', 450, 250, 'Dolphin', 'fish'),
        N('E', 620, 100, 'Echo', 'island'),
        N('F', 620, 400, 'Flint', 'island'),
        N('G', 740, 250, 'Gull', 'bird'),
      ],
      'A-B A-C B-C B-D C-D D-E D-F E-F E-G F-G B-E',
    ),
    steps: [{ mechanic: 'euler', circuit: false, allowImpossible: true, prompt: 'Cross all 11 bridges exactly once. Choose your starting island wisely!' }],
    hints: [
      'Count the bridges at every island to find the odd ones.',
      'Only Coral and Flint have an odd number of bridges (3 each). Start at one of them; you will finish at the other.',
      'One route: Coral, Anchor, Breeze, Coral, Dolphin, Breeze, Echo, Dolphin, Flint, Echo, Gull, Flint.',
    ],
    explanation: {
      whatYouDid: 'You crossed all 11 bridges exactly once.',
      learned: 'When a graph has exactly two odd vertices, every Euler path starts at one and ends at the other.',
      why: 'Coral and Flint have degree 3; every other island has an even degree. Starting anywhere else would leave you stranded.',
      realLife: 'Drawing a picture without lifting your pen is an Euler path puzzle!',
    },
  },
  {
    id: 'i7-lighthouse-loop',
    title: 'Lighthouse Loop',
    story: 'The lighthouse keeper inspects every bridge once each night, starting and ending at the lighthouse.',
    world: 'islands',
    difficulty: 3,
    concept: 'euler',
    concepts: ['cycles'],
    category: 'bridges',
    nouns: bridges,
    graph: graph(
      [
        N('L', 400, 70, 'Lighthouse', 'anchor'),
        N('A', 170, 175, 'Starfish', 'shell'),
        N('B', 630, 175, 'Seal Rock', 'fish'),
        N('M', 400, 300, 'Middle', 'island'),
        N('C', 170, 410, 'Pebble', 'island'),
        N('D', 630, 410, 'Kelp', 'island'),
      ],
      'L-A L-B A-B A-M B-M A-C B-D C-M D-M',
    ),
    steps: [{ mechanic: 'euler', circuit: true, start: 'L', allowImpossible: true, prompt: 'Start at the Lighthouse, cross every bridge once and return to the Lighthouse.' }],
    hints: [
      'Every island has an even number of bridges, so a loop is possible from anywhere.',
      "If you get stuck, you crossed a bridge that cut you off from bridges you still need. Don't burn your bridges!",
      'Try: Lighthouse, Starfish, Pebble, Middle, Starfish, Seal Rock, Middle, Kelp, Seal Rock, Lighthouse.',
    ],
    explanation: {
      whatYouDid: 'You completed an Euler circuit starting and ending at the Lighthouse.',
      learned: "Fleury's rule for Euler walks: never cross a bridge that cuts you off from the bridges you still need, unless there is no other choice.",
      why: 'All six islands have even degree and the graph is connected, so Euler\'s theorem guarantees a circuit from any start.',
      realLife: 'Security guards and inspectors plan circuits so they check every corridor once and end at the office.',
    },
  },
];
