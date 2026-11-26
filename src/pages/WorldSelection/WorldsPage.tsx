/**
 * World selection: the adventure is a chain of floating sky islands joined by
 * dotted sky-bridges — itself a path graph. The explorer's pin bobs above the
 * island where the next level waits.
 */
import { useNavigate } from 'react-router-dom';
import { Lock, Star } from 'lucide-react';
import { PageHeader } from '../../components/common/PageHeader';
import { ProgressBar } from '../../components/common/Stars';
import { Avatar } from '../../components/common/Avatar';
import { Island } from '../../components/worlds/Island';
import { ICONS } from '../../components/graph/icons';
import { WORLDS } from '../../data/worlds';
import { useProgress } from '../../context/ProgressContext';
import { useSettings } from '../../context/SettingsContext';
import { isWorldUnlocked, nextAdventurePuzzle, worldProgress } from '../../services/progression';
import type { WorldId } from '../../types/puzzle';

const INK = '#1E2A4A';
/** Island positions on the 1000 × 720 map. */
const POS: Record<WorldId, { x: number; y: number }> = {
  village: { x: 135, y: 520 },
  islands: { x: 330, y: 300 },
  rainbow: { x: 520, y: 540 },
  forest: { x: 690, y: 300 },
  city: { x: 865, y: 530 },
  arena: { x: 840, y: 110 },
};

export function WorldsPage() {
  const navigate = useNavigate();
  const { progress } = useProgress();
  const { settings, play } = useSettings();
  const next = nextAdventurePuzzle(progress, settings.unlockAll);
  const current = WORLDS.find((w) => w.id === next?.world) ?? WORLDS[WORLDS.length - 1];

  const open = (id: string, unlocked: boolean) => {
    if (!unlocked) return;
    play('tap');
    navigate(`/worlds/${id}`);
  };

  return (
    <div className="pb-16">
      <PageHeader title="World map" />
      <main className="mx-auto mt-2 max-w-6xl px-2 sm:px-6">
        <svg viewBox="0 0 1000 720" className="block w-full" role="group" aria-label="World map. Six floating islands joined by sky bridges.">
          <defs>
            <radialGradient id="island-glow">
              <stop offset="0%" stopColor="#FFF4B8" stopOpacity="0.95" />
              <stop offset="100%" stopColor="#FFF4B8" stopOpacity="0" />
            </radialGradient>
          </defs>

          {/* Sky bridges between consecutive worlds */}
          {WORLDS.slice(1).map((w, i) => {
            const a = POS[WORLDS[i].id];
            const b = POS[w.id];
            const unlocked = isWorldUnlocked(progress, w.id, settings.unlockAll);
            const d = `M${a.x} ${a.y + 10} Q${(a.x + b.x) / 2} ${Math.min(a.y, b.y) - 40} ${b.x} ${b.y + 10}`;
            return (
              <g key={w.id}>
                <path d={d} fill="none" stroke={INK} strokeOpacity={0.25} strokeWidth={13} strokeLinecap="round" strokeDasharray="1 22" transform="translate(0 4)" />
                <path d={d} fill="none" stroke={unlocked ? '#fff' : '#D6E3F5'} strokeWidth={unlocked ? 12 : 9} strokeLinecap="round" strokeDasharray="1 22" className={unlocked ? 'gq-march-slow' : undefined} />
              </g>
            );
          })}

          {WORLDS.map((w, i) => {
            const unlocked = isWorldUnlocked(progress, w.id, settings.unlockAll);
            const pr = worldProgress(progress, w.id);
            const { x, y } = POS[w.id];
            const isCurrent = w.id === current.id;
            const plateW = Math.max(150, w.name.length * 12.5 + 40);
            const Icon = ICONS[w.icon];
            return (
              <g key={w.id} transform={`translate(${x} ${y})`}>
                <g
                  className={`gq-node gq-focusable ${unlocked ? '' : 'cursor-not-allowed'}`}
                  role="button"
                  tabIndex={0}
                  aria-disabled={!unlocked}
                  aria-label={`World ${i + 1}, ${w.name}. ${unlocked ? `${pr.done} of ${pr.total} levels, ${pr.stars} stars` : `Locked. Finish ${WORLDS[i - 1]?.name} to unlock`}`}
                  onClick={() => open(w.id, unlocked)}
                  onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && open(w.id, unlocked)}
                >
                  <circle className="gq-focus-ring" cy={20} r={120} fill="none" stroke={INK} strokeWidth={4} strokeDasharray="8 6" opacity={0} />
                  <ellipse cy={30} rx={120} ry={110} fill="transparent" />
                  {/* gentle float, each island on its own rhythm */}
                  <g className="gq-float" style={{ animationDelay: `${-i * 1.1}s`, animationDuration: `${5.5 + (i % 3)}s` }}>
                    {isCurrent && unlocked && <ellipse cy={-10} rx={130} ry={90} fill="url(#island-glow)" className="gq-breathe" />}
                    <g className="gq-node-body">
                      <Island world={w.id} locked={!unlocked} />
                    </g>
                    {!unlocked && (
                      <g transform="translate(0 -46)">
                        <circle r={26} fill="#1E2A4A" cy={3} />
                        <circle r={26} fill="#E9EEF6" stroke={INK} strokeWidth={4} />
                        <Lock x={-13} y={-14} width={26} height={26} color={INK} strokeWidth={2.8} />
                      </g>
                    )}
                    {pr.complete && unlocked && (
                      <g transform="translate(78 -40)">
                        <circle r={21} cy={3} fill={INK} />
                        <circle r={21} fill="#FFC83D" stroke={INK} strokeWidth={4} />
                        <Star x={-12} y={-12} width={24} height={24} color={INK} fill="#fff" strokeWidth={2.4} />
                      </g>
                    )}
                  </g>

                  {/* name plate */}
                  <g transform="translate(0 128)">
                    <rect x={-plateW / 2} y={-19} width={plateW} height={44} rx={22} fill={INK} />
                    <rect x={-plateW / 2} y={-24} width={plateW} height={44} rx={22} fill={unlocked ? w.theme.primary : '#9AA6BB'} stroke={INK} strokeWidth={4} />
                    <rect x={-plateW / 2 + 10} y={-19} width={plateW - 20} height={12} rx={6} fill="#fff" opacity={0.3} />
                    <g transform={`translate(${-plateW / 2 + 22} -2)`}>
                      <Icon x={-11} y={-11} width={22} height={22} color="#fff" strokeWidth={2.6} />
                    </g>
                    <text x={12} y={-1} textAnchor="middle" dominantBaseline="central" fontFamily="Fredoka, sans-serif" fontWeight={700} fontSize={21} fill="#fff" stroke={INK} strokeWidth={5} paintOrder="stroke" strokeLinejoin="round">
                      {w.name}
                    </text>
                  </g>
                  {/* progress pill */}
                  <g transform="translate(0 168)">
                    <rect x={-58} y={-14} width={116} height={30} rx={15} fill={INK} stroke="#fff" strokeWidth={3} />
                    {unlocked ? (
                      <>
                        <circle cx={-40} r={15} fill="#FFC83D" stroke={INK} strokeWidth={3} />
                        <Star x={-49} y={-9} width={18} height={18} fill="#fff" color={INK} strokeWidth={2.4} />
                        <text x={10} textAnchor="middle" dominantBaseline="central" fontFamily="Fredoka, sans-serif" fontWeight={600} fontSize={17} fill="#fff">
                          {pr.stars}/{pr.maxStars}
                        </text>
                      </>
                    ) : (
                      <text textAnchor="middle" dominantBaseline="central" fontFamily="Fredoka, sans-serif" fontWeight={600} fontSize={16} fill="#fff">
                        Locked
                      </text>
                    )}
                  </g>
                </g>

                {/* the explorer's pin */}
                {isCurrent && unlocked && (
                  <g transform="translate(-6 -150)" pointerEvents="none">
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

        <h2 className="title-game mb-4 mt-6 text-3xl">All worlds</h2>
        <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {WORLDS.map((w, i) => {
            const unlocked = isWorldUnlocked(progress, w.id, settings.unlockAll);
            const pr = worldProgress(progress, w.id);
            const Icon = ICONS[w.icon];
            return (
              <li key={w.id}>
                <button className="panel flex h-full w-full flex-col gap-3 p-4 text-left transition-transform hover:-translate-y-1 disabled:cursor-not-allowed disabled:opacity-80" disabled={!unlocked} onClick={() => open(w.id, unlocked)}>
                  <span className="flex items-center gap-3">
                    <span
                      className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl border-[3px] border-ink"
                      style={{ background: unlocked ? `linear-gradient(180deg, color-mix(in srgb, ${w.theme.primary} 55%, white), ${w.theme.primary})` : '#C5D0E3', boxShadow: '0 4px 0 #1E2A4A' }}
                    >
                      {unlocked ? <Icon size={28} color="#fff" strokeWidth={2.6} aria-hidden="true" /> : <Lock size={24} color="#fff" aria-hidden="true" />}
                    </span>
                    <span>
                      <span className="block text-sm font-extrabold text-ink-soft">
                        World {i + 1}
                        {w.optional ? ', bonus' : ''}
                      </span>
                      <span className="font-display block text-xl font-semibold leading-tight">{w.name}</span>
                    </span>
                  </span>
                  <span className="text-sm">{w.tagline}</span>
                  {unlocked ? (
                    <span className="mt-auto block">
                      <ProgressBar value={pr.done} max={pr.total} color={w.theme.primary} label={`${w.name} progress`} />
                      <span className="mt-1 block text-sm font-bold text-ink-soft">
                        {pr.done}/{pr.total} levels, {pr.stars} stars
                      </span>
                    </span>
                  ) : (
                    <span className="mt-auto text-sm font-bold text-ink-soft">Finish {WORLDS[i - 1].name} to unlock.</span>
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      </main>
    </div>
  );
}
