/** World 3 — Rainbow Kingdom: map colouring and vertex colouring. */
import type { Puzzle } from '../../types/puzzle';
import { N, graph, mapGraph } from './helpers';

const regions = { node: 'region', nodes: 'regions', edge: 'border', edges: 'borders' };

const stripes = mapGraph(
  ['AAABBCCDDD', 'AABBBCCCDD', 'AAABBCCDDD', 'AABBBCCDDD', 'AAABBCCCDD'],
  { A: 'Applewood', B: 'Bluebell', C: 'Cloudtop', D: 'Daisyfield' },
);

const triangle = mapGraph(
  ['AAAAABBBBB', 'AAAAABBBBB', 'AAAAABBBBB', 'CCCCCCCDDD', 'CCCCCCCDDD'],
  { A: 'Northmoor', B: 'Eastvale', C: 'Southdown', D: 'Cornerby' },
);

const kingdom = mapGraph(
  ['AAABBBBCCC', 'AAABBBBCCC', 'DDEEEFFFCC', 'DDEEEFFFGG', 'DDDEHHFGGG', 'DDDHHHHGGG'],
  { A: 'Amber', B: 'Berry', C: 'Cobalt', D: 'Dawn', E: 'Emerald', F: 'Fable', G: 'Glimmer', H: 'Honey' },
);

const fewest = mapGraph(
  ['AABBBCCC', 'AABBBCCC', 'DDDEEECC', 'DDDEEEFF', 'GGGGHHFF'],
  { A: 'Acorn', B: 'Bramble', C: 'Crystal', D: 'Dewdrop', E: 'Elder', F: 'Fern', G: 'Gale', H: 'Hazel' },
);

const impossible = mapGraph(
  ['AAAABBBB', 'AAAABBBB', 'AADDDDBB', 'CCDDDDCC', 'CCCCCCCC'],
  { A: 'West Wood', B: 'East Wood', C: 'Moat Lands', D: 'Castle' },
);

export const rainbowPuzzles: Puzzle[] = [
  {
    id: 'r1-two-colour-stripes',
    title: 'Two-Colour Stripes',
    story: 'The Rainbow Queen has only two paint pots left. Paint the four lands so that neighbours never match.',
    world: 'rainbow',
    difficulty: 1,
    concept: 'coloring',
    category: 'colour',
    nouns: regions,
    ...stripes,
    steps: [{ mechanic: 'color', maxColors: 2, allowImpossible: true, prompt: 'Pick a colour, then click a region to paint it. Neighbouring regions must be different.' }],
    hints: [
      'Two regions are neighbours when they share a border line.',
      'Applewood only touches Bluebell. Cloudtop touches Bluebell and Daisyfield.',
      'Alternate: Applewood colour 1, Bluebell colour 2, Cloudtop colour 1, Daisyfield colour 2.',
    ],
    explanation: {
      whatYouDid: 'You painted four lands with just two colours.',
      learned: 'Graph colouring gives each vertex a colour so that no edge joins two vertices of the same colour. Here each region is a vertex and each shared border is an edge.',
      why: 'The lands form a chain (a path graph). Alternating colours along a chain always works, so 2 colours are enough.',
      realLife: 'Real map makers colour countries so that neighbours are easy to tell apart.',
    },
  },
  {
    id: 'r2-triangle-trouble',
    title: 'Triangle Trouble',
    story: 'Three lands all touch each other. Can three paint pots cover the whole kingdom?',
    world: 'rainbow',
    difficulty: 1,
    concept: 'coloring',
    category: 'colour',
    nouns: regions,
    ...triangle,
    steps: [{ mechanic: 'color', maxColors: 3, allowImpossible: true, prompt: 'Colour all four regions using at most 3 colours.' }],
    hints: [
      'Northmoor, Eastvale and Southdown all touch each other — they need three different colours.',
      'Cornerby does not touch Northmoor. Could they share a colour?',
      'Give Cornerby the same colour as Northmoor.',
    ],
    explanation: {
      whatYouDid: 'You coloured the map with 3 colours, reusing one colour for two regions that do not touch.',
      learned: 'Three vertices that are all joined to each other form a triangle, and a triangle always needs 3 colours.',
      why: 'Cornerby is not a neighbour of Northmoor, so they can safely share a colour — colouring is about neighbours only.',
      realLife: 'Radio stations that are far apart can share a frequency; nearby ones need different frequencies.',
    },
  },
  {
    id: 'r3-kingdom-map',
    title: 'The Kingdom Map',
    story: 'Eight duchies make up the Rainbow Kingdom. The royal painter has four colours.',
    world: 'rainbow',
    difficulty: 2,
    concept: 'coloring',
    category: 'colour',
    nouns: regions,
    ...kingdom,
    steps: [{ mechanic: 'color', maxColors: 4, allowImpossible: true, prompt: 'Colour all 8 regions with at most 4 colours. No neighbours may match.' }],
    hints: [
      'Start with the region that has the most neighbours — Fable or Emerald — and work outwards.',
      'Watch the middle: Emerald, Fable and Honey form a triangle, and so do Fable, Glimmer and Honey.',
      'One answer: Amber 1, Berry 2, Cobalt 1, Dawn 2, Emerald 3, Fable 4, Glimmer 2, Honey 1.',
    ],
    explanation: {
      whatYouDid: 'You coloured an 8-region map with 4 colours.',
      learned: 'The Four Colour Theorem says that ANY flat map can be coloured with at most 4 colours.',
      why: 'This map really does need all 4 — try 3 colours and some region always gets stuck between three different neighbours.',
      realLife: 'The Four Colour Theorem (1976) was one of the first famous proofs checked by a computer.',
    },
  },
  {
    id: 'r4-odd-ring',
    title: 'The Odd Ring',
    story: 'Five towers stand in a ring and each tower can see its two neighbours. Neighbouring towers need different flags.',
    world: 'rainbow',
    difficulty: 2,
    concept: 'coloring',
    concepts: ['cycles'],
    category: 'colour',
    nouns: { node: 'tower', nodes: 'towers', edge: 'link', edges: 'links' },
    graph: graph(
      [
        N('A', 400, 70, 'Ruby', 'tower'),
        N('B', 640, 230, 'Topaz', 'tower'),
        N('C', 550, 440, 'Jade', 'tower'),
        N('D', 250, 440, 'Opal', 'tower'),
        N('E', 160, 230, 'Pearl', 'tower'),
      ],
      'A-B B-C C-D D-E E-A',
    ),
    steps: [
      {
        mechanic: 'color',
        maxColors: 2,
        allowImpossible: true,
        prompt: "Step 1: Try to colour the ring with only 2 colours. If you can't, press \"It's impossible!\"",
        successText: 'Exactly — two colours can never work on an odd ring.',
      },
      { mechanic: 'count', quantity: { type: 'chromatic' }, unit: 'colours', max: 6, prompt: 'Step 2: What is the smallest number of colours this ring needs?' },
    ],
    hints: [
      'With two colours, the colours must alternate around the ring: 1, 2, 1, 2…',
      'Five is odd. Alternate around the ring and look at the last tower — who are its neighbours?',
      "2 colours are impossible, so press \"It's impossible!\". Then think: with a third colour for just one tower, it works.",
    ],
    explanation: {
      whatYouDid: 'You proved that 2 colours fail on a ring of 5 and found that 3 are needed.',
      learned: 'The smallest number of colours a graph needs is its chromatic number. A cycle with an odd number of vertices has chromatic number 3.',
      why: 'Alternating two colours around a ring only works when the ring has an even number of vertices. With five, the first and last tower get the same colour.',
      realLife: 'Scheduling with alternating shifts fails for odd groups — just like this ring.',
    },
  },
  {
    id: 'r5-rainbow-wheel',
    title: 'The Rainbow Wheel',
    story: 'A carousel has a centre and five seats in a ring. The centre touches every seat.',
    world: 'rainbow',
    difficulty: 2,
    concept: 'coloring',
    category: 'colour',
    nouns: { node: 'seat', nodes: 'seats', edge: 'link', edges: 'links' },
    graph: graph(
      [
        N('H', 400, 255, 'Centre', 'star'),
        N('R1', 400, 70, 'Unicorn', 'heart'),
        N('R2', 576, 198, 'Dragon', 'crown'),
        N('R3', 509, 405, 'Swan', 'bird'),
        N('R4', 291, 405, 'Horse', 'rabbit'),
        N('R5', 224, 198, 'Lion', 'flower'),
      ],
      'H-R1 H-R2 H-R3 H-R4 H-R5 R1-R2 R2-R3 R3-R4 R4-R5 R5-R1',
    ),
    steps: [{ mechanic: 'color', maxColors: 4, allowImpossible: true, prompt: 'Colour every seat so that linked seats differ. You have 4 colours.' }],
    hints: [
      'The centre touches all five seats, so its colour cannot be used anywhere else.',
      'That leaves the ring of five seats — and you know an odd ring needs 3 colours.',
      'Give the centre colour 4. Then colour the ring 1, 2, 1, 2, 3.',
    ],
    explanation: {
      whatYouDid: 'You coloured the wheel graph with 4 colours.',
      learned: 'A wheel is a ring with a hub joined to every ring vertex. Its hub always needs a colour of its own.',
      why: 'The ring of 5 needs 3 colours, and the hub touches all of them, so the wheel needs 3 + 1 = 4 colours.',
      realLife: 'Exam timetables use colouring: exams that share a student cannot be scheduled at the same time.',
    },
  },
  {
    id: 'r6-fewest-colours',
    title: 'Fewest Colours Challenge',
    story: 'Paint is expensive! The painter has 4 colours, but wants to use as few as possible.',
    world: 'rainbow',
    difficulty: 3,
    concept: 'coloring',
    category: 'colour',
    nouns: regions,
    ...fewest,
    steps: [
      {
        mechanic: 'color',
        maxColors: 4,
        requireMinimum: true,
        allowImpossible: true,
        prompt: 'Colour the map using the FEWEST colours possible. Neighbours must differ.',
      },
    ],
    hints: [
      'Look for a triangle of regions that all touch — that tells you the minimum is at least 3.',
      'Try to manage with only 3 colours. Elder touches the most regions, so colour it first.',
      'One answer: Acorn 3, Bramble 1, Crystal 2, Dewdrop 2, Elder 3, Fern 1, Gale 1, Hazel 2.',
    ],
    explanation: {
      whatYouDid: 'You coloured the map with the smallest possible number of colours: 3.',
      learned: 'The chromatic number is the fewest colours that work. Finding it is hard in general, so mathematicians look for clues like triangles.',
      why: 'Bramble, Dewdrop and Elder all touch each other (a triangle), so 3 colours are needed — and you showed 3 are enough.',
      realLife: 'Phone networks assign as few frequencies as possible to nearby towers, saving precious radio space.',
    },
  },
  {
    id: 'r7-impossible-palette',
    title: 'The Impossible Palette',
    story: 'The jester hid one paint pot. With only 3 colours left, can the castle map still be painted?',
    world: 'rainbow',
    difficulty: 3,
    concept: 'coloring',
    category: 'colour',
    nouns: regions,
    ...impossible,
    steps: [
      {
        mechanic: 'color',
        maxColors: 3,
        allowImpossible: true,
        prompt: "Colour the map with at most 3 colours — or press \"It's impossible!\" if it can't be done.",
      },
    ],
    hints: [
      'Check which regions touch which. Does any region touch all the others?',
      'The Castle touches West Wood, East Wood and the Moat Lands. Do those three touch each other too?',
      "All four regions touch each other, so all four need different colours. Press \"It's impossible!\"",
    ],
    explanation: {
      whatYouDid: 'You proved that 3 colours are not enough for this map.',
      learned: 'When k regions all touch each other (a "clique"), you need at least k colours.',
      why: 'West Wood, East Wood, the Moat Lands and the Castle all share borders with each other — four mutual neighbours need four colours.',
      realLife: 'Knowing when a task is impossible saves time — computer scientists prove impossibility all the time.',
    },
  },
];
