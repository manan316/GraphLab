/**
 * Level selection: a winding road of coin medallions across the world's
 * scenery — a path graph where each level is a vertex. The lesson is the
 * first stop; the explorer's pin bobs above the next level to play.
 */
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import { BookOpen, Lock, Play } from 'lucide-react';
import { PageHeader } from '../../components/common/PageHeader';
import { StarRow, ProgressBar } from '../../components/common/Stars';
import { Avatar } from '../../components/common/Avatar';
import { WorldBackdrop } from '../../components/worlds/WorldBackdrop';
import { Island } from '../../components/worlds/Island';
import { worldById } from '../../data/worlds';
import { PUZZLES_BY_WORLD } from '../../data/puzzles';
import { CONCEPTS } from '../../data/concepts';
import { useProgress } from '../../context/ProgressContext';
import { useSettings } from '../../context/SettingsContext';
import { isCompleted, isLevelUnlocked, isWorldUnlocked, starsFor, worldProgress } from '../../services/progression';

const INK = '#1E2A4A';

function StarShape({ x, y, on, s = 1 }: { x: number; y: number; on: boolean; s?: number }) {
  return (
    <path
      transform={`translate(${x} ${y}) scale(${s}) translate(-12 -12)`}
      d="M12 1.8l3.2 6.5 7.1 1-5.2 5 1.3 7.1L12 18l-6.4 3.4 1.3-7.1-5.2-5 7.1-1z"
      fill={on ? '#FFC83D' : '#DCE4F2'}
      stroke={INK}
      strokeWidth={2.2}
      strokeLinejoin="round"
    />
  );
}

export function LevelsPage() {
  const { worldId = '' } = useParams();
  const navigate = useNavigate();
  const { progress } = useProgress();
  const { settings, play } = useSettings();
  const world = worldById(worldId);
  if (!world) return <Navigate to="/worlds" replace />;
  if (!isWorldUnlocked(progress, world.id, settings.unlockAll)) return <Navigate to="/worlds" replace />;

  const levels = PUZZLES_BY_WORLD[world.id];
  const pr = worldProgress(progress, world.id);
  const lessonSeen = progress.lessonsSeen.includes(world.id);
  const nextId = levels.find((l) => !isCompleted(progress, l.id) && isLevelUnlocked(progress, l, settings.unlockAll))?.id;

  // Stops along the road: the lesson first, then every level, in a zig-zag.
  const stops = levels.length + 1;
  const cols = 5;
  const W = 1000;
  const rowH = 170;
  const rows = Math.ceil(stops / cols);
  const pos = Array.from({ length: stops }, (_, i) => {
    const row = Math.floor(i / cols);
    const col = row % 2 === 0 ? i % cols : cols - 1 - (i % cols);
    return { x: 110 + col * ((W - 220) / (cols - 1)), y: 170 + row * rowH };
  });
  const H = 170 + (rows - 1) * rowH + 110;
  const road = pos.map((p, i) => `${i ? 'L' : 'M'}${p.x} ${p.y}`).join(' ');

  const go = (id: string, unlocked: boolean) => {
    if (!unlocked) return;
    play('tap');
    navigate(`/play/${id}`);
  };
  const keyGo = (e: React.KeyboardEvent, fn: () => void) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      fn();
    }
  };

  return (
    <div className="pb-16">
      <PageHeader title={world.name} back="/worlds" />
      <main className="mx-auto mt-4 max-w-6xl px-4 sm:px-6">
        {/* World banner */}
        <section className="panel grid items-center gap-4 overflow-hidden p-5 sm:grid-cols-[220px_1fr] sm:p-6">
          <svg viewBox="-110 -110 220 230" className="mx-auto w-44 sm:w-full" aria-hidden="true">
            <g className="gq-float">
              <Island world={world.id} />
            </g>
          </svg>
          <div>
            <p className="font-display text-xl font-semibold" style={{ color: world.theme.deep }}>
              {world.tagline}
            </p>
            <p className="mt-1 max-w-2xl">{world.description}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {world.concepts.map((c) => (
                <span key={c} className="chip" style={{ background: world.theme.board, color: world.theme.deep }}>
                  {CONCEPTS[c].name}
                </span>
              ))}
            </div>
            <div className="mt-4 max-w-md">
              <ProgressBar value={pr.done} max={pr.total} color={world.theme.primary} label={`${world.name} progress`} />
              <p className="mt-1 text-sm font-bold text-ink-soft">
                {pr.done} of {pr.total} levels, {pr.stars} of {pr.maxStars} stars
              </p>
            </div>
          </div>
        </section>

        {/* The level road */}
        <div className="relative mt-6 overflow-hidden rounded-[32px] border-[3px] border-ink shadow-[0_8px_0_#1E2A4A,0_26px_40px_-14px_rgb(17_45_120/0.5)]">
          <WorldBackdrop world={world.id} />
          <svg viewBox={`0 0 ${W} ${H}`} className="relative block w-full" role="group" aria-label={`${world.name}: lesson and levels`}>
            <path d={road} fill="none" stroke={INK} strokeOpacity={0.2} strokeWidth={44} strokeLinecap="round" strokeLinejoin="round" transform="translate(0 8)" />
            <path d={road} fill="none" stroke={INK} strokeWidth={42} strokeLinecap="round" strokeLinejoin="round" />
            <path d={road} fill="none" stroke="#F7E6BC" strokeWidth={34} strokeLinecap="round" strokeLinejoin="round" />
            <path d={road} fill="none" stroke="#fff" strokeWidth={4} strokeDasharray="12 14" strokeLinecap="round" opacity={0.9} />

            {/* Lesson stop */}
            <g
              transform={`translate(${pos[0].x} ${pos[0].y})`}
              className="gq-node gq-focusable"
              role="button"
              tabIndex={0}
              aria-label={lessonSeen ? 'Lesson: review it' : 'Lesson: start here'}
              onClick={() => navigate(`/learn/${world.id}`)}
              onKeyDown={(e) => keyGo(e, () => navigate(`/learn/${world.id}`))}
            >
              <circle className="gq-focus-ring" r={58} fill="none" stroke={INK} strokeWidth={4} strokeDasharray="7 5" opacity={0} />
              <g className="gq-node-body">
                <ellipse cy={44} rx={40} ry={10} fill={INK} opacity={0.25} />
                <rect x={-44} y={-38} width={88} height={84} rx={22} fill={INK} />
                <rect x={-44} y={-44} width={88} height={84} rx={22} fill="#7B4DFF" stroke={INK} strokeWidth={4} />
                <rect x={-34} y={-38} width={68} height={16} rx={8} fill="#fff" opacity={0.3} />
                <BookOpen x={-22} y={-24} width={44} height={44} color="#fff" strokeWidth={2.4} />
              </g>
              <text y={70} textAnchor="middle" fontFamily="Fredoka, sans-serif" fontWeight={700} fontSize={22} fill="#fff" stroke={INK} strokeWidth={6} paintOrder="stroke" strokeLinejoin="round">
                Lesson
              </text>
            </g>

            {levels.map((lvl, idx) => {
              const i = idx + 1;
              const unlocked = isLevelUnlocked(progress, lvl, settings.unlockAll);
              const done = isCompleted(progress, lvl.id);
              const isNext = lvl.id === nextId;
              const stars = starsFor(progress, lvl.id);
              const { x, y } = pos[i];
              const rim = !unlocked ? '#A9B3C4' : done ? '#FFC83D' : isNext ? '#fff' : '#E6EEFB';
              const disc = !unlocked ? '#C9D1DE' : done ? world.theme.primary : isNext ? world.theme.primary : '#fff';
              const numColor = !unlocked ? '#fff' : done || isNext ? '#fff' : world.theme.deep;
              return (
                <g
                  key={lvl.id}
                  transform={`translate(${x} ${y})`}
                  className="gq-node gq-focusable"
                  role="button"
                  tabIndex={0}
                  aria-disabled={!unlocked}
                  aria-label={`Level ${idx + 1}: ${lvl.title}. ${unlocked ? (done ? `${stars} stars` : 'Ready to play') : 'Locked'}`}
                  onClick={() => go(lvl.id, unlocked)}
                  onKeyDown={(e) => keyGo(e, () => go(lvl.id, unlocked))}
                >
                  <circle className="gq-focus-ring" r={62} fill="none" stroke={INK} strokeWidth={4} strokeDasharray="7 5" opacity={0} />
                  {isNext && <circle r={58} fill="#FFF4B8" className="gq-breathe" />}
                  <g className="gq-node-body" transform={isNext ? 'scale(1.12)' : undefined}>
                    <ellipse cy={46} rx={40} ry={10} fill={INK} opacity={0.25} />
                    <circle cy={6} r={47} fill={INK} />
                    <circle r={47} fill={rim} stroke={INK} strokeWidth={4} />
                    <circle r={36} fill={disc} stroke={INK} strokeWidth={3} />
                    <ellipse cx={-12} cy={-20} rx={18} ry={8} fill="#fff" opacity={0.45} transform="rotate(-20 -12 -20)" />
                    {unlocked ? (
                      <text textAnchor="middle" dominantBaseline="central" y={2} fontFamily="Fredoka, sans-serif" fontWeight={700} fontSize={36} fill={numColor} stroke={done || isNext ? INK : 'none'} strokeWidth={6} paintOrder="stroke" strokeLinejoin="round">
                        {idx + 1}
                      </text>
                    ) : (
                      <Lock x={-16} y={-16} width={32} height={32} color="#fff" strokeWidth={2.8} />
                    )}
                  </g>
                  {done && (
                    <g>
                      <StarShape x={-34} y={-50} on={stars >= 1} s={1.1} />
                      <StarShape x={0} y={-62} on={stars >= 2} s={1.35} />
                      <StarShape x={34} y={-50} on={stars >= 3} s={1.1} />
                    </g>
                  )}
                  {isNext && (
                    <g transform="translate(0 -128)" pointerEvents="none">
                      <g className="gq-bob">
                        <path d="M0 64 L-16 34 A30 30 0 1 1 16 34 Z" fill="#FFC83D" stroke={INK} strokeWidth={4} strokeLinejoin="round" />
                        <foreignObject x={-24} y={-12} width={48} height={48}>
                          <Avatar index={progress.player?.avatar ?? 0} size={44} />
                        </foreignObject>
                      </g>
                    </g>
                  )}
                </g>
              );
            })}
          </svg>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
          <h2 className="title-game text-3xl">Levels</h2>
          <Link to={`/learn/${world.id}`} className={`btn ${lessonSeen ? 'btn-white' : 'btn-sun'}`}>
            <BookOpen size={20} aria-hidden="true" /> {lessonSeen ? 'Review the lesson' : 'Start with the lesson'}
          </Link>
        </div>
        <ol className="mt-4 grid gap-4 md:grid-cols-2">
          {levels.map((lvl, i) => {
            const unlocked = isLevelUnlocked(progress, lvl, settings.unlockAll);
            const done = isCompleted(progress, lvl.id);
            return (
              <li key={lvl.id}>
                <button className="panel panel-tight flex w-full items-center gap-4 p-3 text-left transition-transform hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-70" disabled={!unlocked} onClick={() => go(lvl.id, unlocked)}>
                  <span
                    className="font-display grid h-12 w-12 shrink-0 place-items-center rounded-full border-[3px] border-ink text-xl font-bold text-white"
                    style={{ background: unlocked ? world.theme.primary : '#C5D0E3', boxShadow: '0 3px 0 #1E2A4A' }}
                  >
                    {unlocked ? i + 1 : <Lock size={20} aria-hidden="true" />}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="font-display block truncate text-lg font-semibold">{lvl.title}</span>
                    <span className="block text-sm text-ink-soft">{CONCEPTS[lvl.concept].name}</span>
                  </span>
                  {done ? <StarRow value={starsFor(progress, lvl.id)} size={20} /> : unlocked ? <Play size={24} color={world.theme.primary} fill={world.theme.primary} aria-hidden="true" /> : null}
                </button>
              </li>
            );
          })}
        </ol>
      </main>
    </div>
  );
}
