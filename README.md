# Graph Quest – The Network Explorers

**Connect. Explore. Solve. Learn!**

Graph Quest is an interactive adventure game that teaches children aged 8–14 the fundamentals of **graph theory** through puzzles they solve with their own hands: drawing roads, crossing bridges, colouring maps, finding treasure routes and building networks.

> Academic project topic: **Graph-Based Puzzles and Games**

## ▶ Play the game

[![Play Graph Quest](https://img.shields.io/badge/PLAY_NOW-Graph_Quest-22B573?style=for-the-badge)](https://manan316.github.io/GraphLab/)

**Live link:** <https://manan316.github.io/GraphLab/>

Runs in any modern browser on a computer, tablet or phone. No installation or sign-up needed; progress is saved in your own browser.

[![Title screen](docs/screenshots/01-title-screen.jpg)](https://manan316.github.io/GraphLab/)

---

## 1. Introduction

Graph theory studies **vertices** (dots) joined by **edges** (lines). It hides inside maps, social networks, the internet, transport systems and electricity grids, yet it is rarely taught to children because it is usually presented abstractly.

Graph Quest turns every abstract idea into something a child can touch. Houses become vertices, roads become edges, and "is this graph connected?" becomes "can every friend visit every other friend?". Every answer is checked by a real graph-algorithm engine, so the game is playful but mathematically exact.

## 2. Problem statement

- Graph theory is a powerful, very visual branch of mathematics, but children rarely meet it before university.
- Textbook definitions (degree, Euler path, chromatic number, spanning tree…) are abstract and hard to motivate.
- Most "educational games" only check fixed answers, so children can guess their way through without understanding.

**Goal:** an engaging game where children *experiment* with graphs, receive immediate, specific feedback, and understand *why* a solution works — including why some puzzles are impossible.

## 3. Objectives

1. Teach core graph theory concepts progressively, from "what is a graph?" to minimum spanning trees.
2. Let players manipulate nodes, edges, routes and networks directly (mouse, touch and keyboard).
3. Validate every answer programmatically, accepting any correct solution and rejecting incorrect ones.
4. Explain every solution: *What you did*, *What you learned*, *Why it works*, *Real-life connection*.
5. Motivate with worlds, stars, achievements, a daily challenge and an arena, without harsh failure.
6. Keep the project clean, tested and documented for academic evaluation.

## 4. Graph theory concepts covered

| Level | Concepts | Where |
|---|---|---|
| 1. Understanding graphs | vertices, edges, undirected & directed graphs, weighted edges, connected / disconnected graphs | Connection Village, lesson slides |
| 2. Degrees & connections | degree, neighbours, isolated vertices, connected components, handshake lemma | Connection Village, Island Bridges |
| 3. Paths & routes | paths, walks, cycles, shortest paths (BFS), weighted shortest paths (Dijkstra) | Treasure Forest |
| 4. Eulerian puzzles | Euler paths & circuits, odd-degree rule, Seven Bridges of Königsberg, impossibility proofs | Island Bridges |
| 5. Graph colouring | vertex colouring, map colouring, adjacency constraints, chromatic number, cliques, Four Colour Theorem | Rainbow Kingdom |
| 6. Spanning trees | trees, the n − 1 edge rule, spanning trees, minimum spanning trees (Kruskal / Prim) | Network City |
| Bonus | BFS, DFS, Hamiltonian paths & cycles, directed reachability, maximum flow / minimum cut | Treasure Forest, Master Graph Arena |

## 5. Game modes

| Mode | Description |
|---|---|
| **Adventure** | Six themed worlds with 42 levels, unlocked in order, with a short illustrated lesson per world. |
| **Puzzle Mode** | Every puzzle (adventure + daily collection) grouped by type: connect the dots, complete the network, spot the vertex, count it, shortest route, cross every bridge, colour the map, explorer search, minimum spanning tree, hidden cycle, network flow. |
| **Graph Playground** | A free graph editor with live statistics and animated algorithms. |
| **Daily Challenge** | One featured puzzle per weekday from a predefined, offline rotating collection, with streak tracking and a 14-day history. |
| **Challenge Arena** | Rounds of 5 *procedurally generated* puzzles, easy / medium / hard, **relaxed** (no clock) or **timed** (countdown with speed bonus), with best scores saved. |

## 6. Features

- **49 hand-made puzzles** (42 adventure + 7 daily), each with 3 progressive hints and a 4-part explanation, plus unlimited generated arena puzzles.
- **8 game mechanics** driven by one engine: connect, select, count, path, Euler walk, colour, spanning tree and BFS/DFS traversal. Multi-step puzzles chain them (e.g. *add two bridges to Königsberg, then walk the circuit*).
- **"It's impossible!"** button: children prove impossibility, and the engine explains why (odd degrees, cliques, odd cycles).
- **Live learning aids**: degree badges, odd-vertex rings, clash highlighting, loop warnings, cost counters, a live BFS queue / DFS stack, and a dual-graph overlay that turns a map into a graph.
- **Optimal comparison**: after shortest-path and spanning-tree puzzles, your answer is compared with Dijkstra's / Kruskal's.
- **Gamification**: stars (never below 1; hints cost at most one star), 14 achievements with pop-ups, world completion and progress bars.
- **Statistics**: levels, stars, accuracy, worlds unlocked, concept mastery chart, strongest concepts and concepts to practise.
- **Accessibility**: keyboard play (Tab + Enter on every vertex, edge and region), visible focus rings, shapes on every colour (colour-blind friendly), text alongside every colour cue, reduced-motion support (system or in-game), larger-text option, sound muted by default, large touch targets that grow on small screens, responsive layouts.
- **Privacy**: no accounts, no ads, no tracking. Progress lives only in the browser's `localStorage`.
- **Offline-friendly**: fonts are bundled; no network requests at runtime.
- **Teacher mode** (Settings): unlocks every world and level for classroom demonstrations.

## 7. Technology stack

| Concern | Choice |
|---|---|
| UI | React 19 + TypeScript |
| Build | Vite 7 |
| Styling | Tailwind CSS 4 + a small set of component classes |
| Animation | Framer Motion + CSS keyframes |
| Graph rendering | Custom SVG engine (`GraphCanvas`, `MapCanvas`) |
| Charts | Recharts |
| Icons | Lucide React |
| Routing | React Router (hash router, so `dist/` runs from any static host) |
| Storage | Browser `localStorage` |
| Sound | Web Audio API (synthesised, no audio files) |
| Tests | Vitest |
| Hosting | GitHub Pages, deployed by GitHub Actions |

## 8. System architecture

```
src/
├── engine/                    ← pure TypeScript, no React
│   ├── graph/                 ← graph algorithms (one file per topic)
│   │   ├── types.ts           Graph, GraphNode, GraphEdge (multigraph-ready)
│   │   ├── graphUtils.ts      create/insert/delete, degree, neighbours, adjacency, walks
│   │   ├── bfs.ts             BFS, shortest path by edges, BFS-order validation
│   │   ├── dfs.ts             DFS, DFS-order validation
│   │   ├── connectedComponents.ts  components, connectivity, reachability
│   │   ├── cycleDetection.ts  undirected & directed cycles, simple-cycle check
│   │   ├── dijkstra.ts        weighted shortest paths
│   │   ├── eulerian.ts        Euler rules, Hierholzer's algorithm, trail checking
│   │   ├── coloring.ts        validation, greedy, exact k-colouring, χ(G), max clique
│   │   ├── spanningTree.ts    Union–Find, Kruskal, Prim, tree/MST validation
│   │   ├── hamiltonian.ts     Hamiltonian path/cycle search and validation
│   │   ├── flow.ts            Edmonds–Karp maximum flow + minimum cut
│   │   └── graph.test.ts      unit tests
│   ├── validators/puzzleValidator.ts  answer checking, impossibility, solver, stars
│   └── generator.ts           seeded procedural puzzles (Gabriel graphs)
├── data/                      ← content, separate from UI
│   ├── puzzles/               one file per world + daily, helpers, solvability tests
│   ├── worlds.ts concepts.ts lessons.ts achievements.ts palette.ts
├── components/
│   ├── graph/                 GraphCanvas (SVG engine), MapCanvas, icons
│   ├── game/                  PuzzlePlayer + one view per mechanic, completion, intro
│   ├── worlds/ achievements/ common/
├── pages/                     Splash, Home (welcome), Dashboard, WorldSelection,
│                              LevelSelection, Lesson, Game, Puzzles, Playground,
│                              Daily, Arena, Achievements, Statistics, Settings
├── context/                   SettingsContext, ProgressContext (reducer + achievements)
├── services/                  storage, sound, progression rules
├── hooks/ types/ styles/
```

**Data flow.** A puzzle is plain data (`Puzzle` in `types/puzzle.ts`): a graph with screen positions, a list of steps (each with a mechanic), hints and an explanation. `PuzzlePlayer` renders the step's mechanic view; the view turns clicks into an answer (`StepAnswer`) and calls `submit`; `validateAnswer` asks the graph engine whether it is correct and returns a friendly message. Adding a puzzle never requires touching the UI.

**Rendering engine.** `GraphCanvas` draws vertices, straight or curved (parallel) edges, arrows, weight labels, badges and an explorer token in an 800 × 500 SVG board that scales to any screen. Callers describe *appearance* through `nodeVisuals` / `edgeVisuals` and receive *intent* through callbacks (`onNodeTap`, `onEdgeTap`, `onConnect`, `onNodeMove`, `onBackgroundTap`). Pointer events give the same behaviour for mouse and touch, and every vertex and edge is a keyboard-focusable button.

## 9. Graph algorithms (how the engine thinks)

All algorithms are commented in the source for live demonstrations.

| Algorithm | File | Idea | Complexity |
|---|---|---|---|
| Degree, neighbours | `graphUtils.ts` | count edge-ends per vertex (self-loop = 2) | O(E) |
| Connected components | `connectedComponents.ts` | repeated graph search; arrows ignored for weak components | O(V + E) |
| BFS | `bfs.ts` | FIFO queue; visits vertices in order of distance → shortest paths in unweighted graphs | O(V + E) |
| DFS | `dfs.ts` | go deep, backtrack at dead ends (explicit stack) | O(V + E) |
| BFS/DFS order validation | `bfs.ts`, `dfs.ts` | accepts **every** legal order: next vertex must be an unvisited neighbour of the vertex currently being expanded (BFS) / on top of the stack (DFS) | O(V·(V + E)) |
| Cycle detection | `cycleDetection.ts` | undirected: DFS tracking the arrival **edge id** (so two parallel bridges form a cycle); directed: back edge to a GREY vertex | O(V + E) |
| Dijkstra | `dijkstra.ts` | settle the closest unfinished vertex, relax its edges; non-negative weights only | O(V² + E) |
| Euler test | `eulerian.ts` | edges connected and 0 odd vertices (circuit) or 2 (path); directed version uses in/out balance | O(V + E) |
| Hierholzer | `eulerian.ts` | walk until stuck, splice in detours → an Euler trail | O(E) |
| Colouring | `coloring.ts` | validation; Welsh–Powell greedy; exact backtracking k-colouring; χ(G) = smallest k that works; max clique for explanations | exponential worst case, instant for puzzle sizes |
| Kruskal | `spanningTree.ts` | sort edges, add unless Union–Find says it closes a loop | O(E log E) |
| Prim | `spanningTree.ts` | grow one tree by the cheapest edge to a new vertex | O(V·E) (simple version) |
| MST validation | `spanningTree.ts` | spanning tree **and** total weight equals the MST weight → every optimal answer is accepted | O(E log E) |
| Hamiltonian search | `hamiltonian.ts` | backtracking (the problem is NP-complete) | exponential worst case |
| Maximum flow | `flow.ts` | Edmonds–Karp: BFS augmenting paths in the residual graph; min cut from residual reachability | O(V·E²) |
| Arena generator | `generator.ts` | well-spaced random points → Gabriel graph (planar, connected), then seeded thinning/weights | O(V³) |

### How each game mode uses graph theory

- **Adventure / Puzzle Mode** — each step's success condition is a graph property computed by the engine: connectivity, exact degrees, component count, odd-degree sets, reachability, chromatic number, Euler conditions, shortest-path length, MST weight, Hamiltonicity, maximum flow or a valid BFS/DFS order. The "It's impossible!" claim is judged by `stepPossibility` (Euler's theorem, χ(G) vs. colours available, clique size, bipartiteness).
- **Graph Playground** — live statistics (vertices, edges, degrees or in/out-degrees, components, connectivity, cycles, trees, Euler status) plus animated BFS, DFS, shortest path (BFS or Dijkstra), components, cycle finding, Kruskal step by step, Euler trail and exact colouring.
- **Daily Challenge** — a weekly rotation that covers shortest paths, colouring, Euler paths, MSTs, components, degree and BFS.
- **Challenge Arena** — generated graphs feed the same validators; the solver proves every generated puzzle is solvable or provably impossible.
- **Lessons** — every highlighted picture (BFS layers, DFS order, Kruskal's picks, Euler trail, min cut) is computed by the engine, so the illustrations are always correct.

## 10. Screenshots

| | |
|---|---|
| ![Home](docs/screenshots/02-home.jpg) Home screen: the next mission and a big Play button | ![World map](docs/screenshots/03-world-map.jpg) World map: floating islands joined by sky bridges (a path graph) |
| ![Level road](docs/screenshots/04-level-road.jpg) Level road: coin medallions over the world's scenery | ![Mission card](docs/screenshots/05-mission-card.jpg) Mission briefing in the world's colours |
| ![Puzzle board](docs/screenshots/06-puzzle-board.jpg) Weighted shortest path on the framed game board | ![Victory](docs/screenshots/07-victory.jpg) Victory screen with stars and the 4-part explanation |
| ![Menu tiles](docs/screenshots/08-menu-tiles.jpg) Adventure trail and game-mode tiles | ![Playground](docs/screenshots/09-playground.jpg) Graph Playground |
| ![Statistics](docs/screenshots/10-statistics.jpg) Player statistics | ![Mobile](docs/screenshots/11-mobile.jpg) Phone layout |

### Visual design system

The interface follows the conventions of modern casual games so that it feels like a game, not a worksheet:

- **World:** a bright sky with drifting clouds and faint graph "constellations" sits behind every screen; worlds are illustrated floating islands.
- **Type:** Fredoka in the classic game-title treatment (white letters, thick ink outline, coloured drop shadow) for screen titles; Nunito for reading.
- **Surfaces:** framed cards with a white bevel and a lip; candy buttons with a gloss band and an ink outline that press down when tapped; a gold coin star counter in the HUD.
- **Board:** each puzzle sits in a frame in its world's colour; vertices are glossy 3D balls with name plates; edges are outlined roads with drop shadows; badges are gold coins.
- **Motion:** islands float, the explorer pin bobs, Nodi blinks, edges draw themselves, stars pop in with sparkle bursts and light rays turn behind the victory ribbon. All of it stops when the device or the game's *Calm* setting asks for reduced motion.

## 11. Installation

Requirements: **Node.js 22.12+** (tested with Node 24) and npm.

```bash
npm install
```

## 12. Running the project

```bash
npm run dev        # development server at http://localhost:5173
npm run build      # type-check + production build into dist/
npm run preview    # serve the production build locally
```

The production build uses relative paths and a hash router, so `dist/` can be served from any static host or opened from a USB stick via `npm run preview`.

**Classroom demo tip:** open *Settings → Teacher mode* to unlock every world and level instantly.

### Deployment

The live game at <https://manan316.github.io/GraphLab/> is published by [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml). Every push to `main` installs dependencies, runs the tests, builds the game and deploys `dist/` to GitHub Pages. If a test or the build fails, nothing is published.

## 13. Testing

```bash
npm test           # run all unit tests once
npm run test:watch # watch mode
npm run typecheck  # TypeScript only
```

The suite (191 tests) covers:

- **Algorithms** (`src/engine/graph/graph.test.ts`): insertion/deletion, degrees and the handshake lemma, components and strong connectivity, cycle detection (including parallel edges and directed cycles), BFS/DFS orders and their validators, Dijkstra beating fewest-edge routes, Euler rules on Königsberg / circuits / directed graphs, chromatic numbers of classic graphs (even/odd cycles, K4, wheels W5/W6), Kruskal = Prim, MST validation with ties, Hamiltonian search, and the CLRS max-flow network (23 = min cut).
- **Every puzzle** (`src/data/puzzles/puzzles.test.ts`): well-formed graphs with no overlapping vertices, 3 hints and a full explanation, and **automatic solvability**: the engine solves every step and the validator must accept it; puzzles designed to be impossible must be proven impossible. Facts quoted in explanations (MST costs, chromatic numbers) are asserted, and typical wrong or over-budget answers are rejected.
- **Arena generator** (`src/engine/generator.test.ts`): determinism per seed, and 288 generated puzzles across all kinds and difficulties, each solvable or provably impossible.

## 14. Future enhancements

- Teacher dashboard to export class progress (still privacy-first, opt-in).
- Puzzle editor: save Playground graphs as shareable puzzles.
- More concepts: planarity, bipartite matching, travelling-salesperson heuristics, topological sorting.
- Narrated audio instructions and multiple languages.
- Progressive Web App packaging for fully offline installation.
- Adaptive difficulty driven by the concept-mastery statistics.

---

*Graph Quest collects no personal data. The optional nickname and all progress stay in the player's own browser.*
