/** Learning Explanation Screen: short illustrated slides introducing a world's ideas. */
import { useEffect, useMemo, useState } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronLeft, ChevronRight, Play } from 'lucide-react';
import { PageHeader } from '../../components/common/PageHeader';
import { MascotSays } from '../../components/common/Mascot';
import { GraphCanvas, type EdgeVisual, type NodeVisual } from '../../components/graph/GraphCanvas';
import { LESSONS } from '../../data/lessons';
import { worldById } from '../../data/worlds';
import { PUZZLES_BY_WORLD } from '../../data/puzzles';
import { useProgress } from '../../context/ProgressContext';
import { useSettings } from '../../context/SettingsContext';
import { checkWalk, degreeMap, neighbors } from '../../engine/graph';
import { GameBoard } from '../../components/game/GameBoard';
import { ICONS } from '../../components/graph/icons';

export function LessonPage() {
  const { worldId = '' } = useParams();
  const navigate = useNavigate();
  const world = worldById(worldId);
  const { markLesson } = useProgress();
  const { reduced, play } = useSettings();
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [walkStep, setWalkStep] = useState(0);

  const slides = world ? LESSONS[world.id] : [];
  const slide = slides[index];
  const walkEdges = useMemo(() => (slide?.walk ? slide.walkEdges ?? checkWalk(slide.graph, slide.walk).edges : []), [slide]);

  useEffect(() => {
    setPicked(null);
    setWalkStep(0);
  }, [index]);

  // Animate the explorer along the slide's walk, looping.
  useEffect(() => {
    if (!slide?.walk) return;
    if (reduced) {
      setWalkStep(slide.walk.length - 1);
      return;
    }
    const t = setInterval(() => setWalkStep((s) => (s + 1) % (slide.walk!.length + 2)), 850);
    return () => clearInterval(t);
  }, [slide, reduced]);

  useEffect(() => {
    if (world && index === slides.length - 1) markLesson(world.id, world.name);
  }, [index, slides.length, world, markLesson]);

  if (!world) return <Navigate to="/worlds" replace />;
  const first = PUZZLES_BY_WORLD[world.id][0];
  const EmblemIcon = ICONS[world.icon];
  const WorldEmblem = () => <EmblemIcon size={28} color="#fff" strokeWidth={2.6} />;

  // Visuals: slide defaults + live interaction.
  const nodeVisuals: Record<string, NodeVisual> = { ...(slide.nodeVisuals ?? {}) };
  const edgeVisuals: Record<string, EdgeVisual> = { ...(slide.edgeVisuals ?? {}) };
  let caption: string | null = null;
  if (slide.interaction === 'degree' && picked) {
    const d = degreeMap(slide.graph)[picked];
    const nb = neighbors(slide.graph, picked);
    nodeVisuals[picked] = { tone: 'selected', badge: d };
    nb.forEach((id) => (nodeVisuals[id] = { tone: 'good' }));
    slide.graph.edges.filter((e) => e.from === picked || e.to === picked).forEach((e) => (edgeVisuals[e.id] = { tone: 'active' }));
    const name = slide.graph.nodes.find((n) => n.id === picked)?.label;
    caption = `${name} has degree ${d}. Its neighbours are ${nb.map((id) => slide.graph.nodes.find((n) => n.id === id)?.label).join(', ')}.`;
  }
  let token: string | null = null;
  if (slide.walk) {
    const s = Math.min(walkStep, slide.walk.length - 1);
    token = slide.walk[s];
    walkEdges.slice(0, s).forEach((id, i) => (edgeVisuals[id] = { tone: 'active', badge: i + 1 }));
    slide.walk.slice(0, s + 1).forEach((id) => (nodeVisuals[id] = { ...nodeVisuals[id], tone: 'visited' }));
  }

  const last = index === slides.length - 1;

  return (
    <div className="pb-16">
      <PageHeader title={`${world.name}: lesson`} back={`/worlds/${world.id}`} />
      <main className="mx-auto mt-4 max-w-5xl px-4 sm:px-6">
        <div className="mb-3 flex items-center gap-2" aria-label={`Slide ${index + 1} of ${slides.length}`}>
          {slides.map((_, i) => (
            <button key={i} onClick={() => setIndex(i)} aria-label={`Go to slide ${i + 1}`} className="h-3.5 rounded-full transition-all" style={{ width: i === index ? 36 : 14, background: i <= index ? world.theme.primary : '#D5E3FB' }} />
          ))}
        </div>
        <AnimatePresence mode="wait">
          <motion.section key={index} initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -30 }} transition={{ duration: 0.25 }} className="grid items-start gap-4 lg:grid-cols-[1.4fr_1fr]">
            <GameBoard theme={world.theme} emblem={<WorldEmblem />}>
              <GraphCanvas
                nodes={slide.graph.nodes}
                edges={slide.graph.edges}
                directed={slide.graph.directed}
                showWeights={slide.graph.weighted}
                theme={world.theme}
                nodeVisuals={nodeVisuals}
                edgeVisuals={edgeVisuals}
                token={token}
                reduced={reduced}
                onNodeTap={
                  slide.interaction === 'degree'
                    ? (id) => {
                        setPicked(id);
                        play('tap');
                      }
                    : undefined
                }
                ariaLabel={slide.title}
              />
            </GameBoard>
            <div className="panel flex flex-col p-5">
              <p className="text-sm font-extrabold" style={{ color: world.theme.deep }}>
                Slide {index + 1} of {slides.length}
              </p>
              <h2 className="font-display text-3xl font-bold leading-tight">{slide.title}</h2>
              <p className="mt-3 text-lg leading-relaxed">
                {/* **word** marks a key term */}
                {slide.body.split(/\*\*(.+?)\*\*/g).map((part, i) =>
                  i % 2 ? (
                    <strong key={i} className="rounded-md px-1" style={{ background: world.theme.board, color: world.theme.deep }}>
                      {part}
                    </strong>
                  ) : (
                    part
                  ),
                )}
              </p>
              {slide.interaction === 'degree' && (
                <div className="mt-4" aria-live="polite">
                  <MascotSays mood={picked ? 'cheer' : 'think'} size={56}>
                    {caption ?? 'Tap a place on the picture!'}
                  </MascotSays>
                </div>
              )}
              <div className="mt-auto flex flex-wrap gap-2 pt-5">
                <button className="btn btn-white" onClick={() => setIndex((i) => Math.max(0, i - 1))} disabled={index === 0}>
                  <ChevronLeft size={20} aria-hidden="true" /> Back
                </button>
                {last ? (
                  <button className="btn btn-leaf" onClick={() => navigate(`/play/${first.id}`)}>
                    <Play size={20} aria-hidden="true" /> Start level 1
                  </button>
                ) : (
                  <button className="btn btn-blue" onClick={() => setIndex((i) => i + 1)}>
                    Next <ChevronRight size={20} aria-hidden="true" />
                  </button>
                )}
              </div>
            </div>
          </motion.section>
        </AnimatePresence>
      </main>
    </div>
  );
}
