/**
 * Home screen, styled like a game lobby: the next mission front and centre
 * with a big Play button, the daily challenge, the adventure trail of
 * islands, and big menu tiles for every other mode.
 */
import { Link, useNavigate } from 'react-router-dom';
import { BarChart3, CalendarDays, CheckCircle2, Flame, Map as MapIcon, Network, Play, Puzzle, Star, Swords, Trophy, Award } from 'lucide-react';
import { motion } from 'framer-motion';
import { PageHeader } from '../../components/common/PageHeader';
import { Avatar } from '../../components/common/Avatar';
import { MascotSays } from '../../components/common/Mascot';
import { StarRow } from '../../components/common/Stars';
import { WorldTrail } from '../../components/worlds/WorldTrail';
import { WorldBackdrop } from '../../components/worlds/WorldBackdrop';
import { Island } from '../../components/worlds/Island';
import { useProgress } from '../../context/ProgressContext';
import { useSettings } from '../../context/SettingsContext';
import { completedAdventure, localDateKey, maxAdventureStars, nextAdventurePuzzle, totalStars } from '../../services/progression';
import { ADVENTURE_PUZZLES, dailyPuzzleFor } from '../../data/puzzles';
import { ACHIEVEMENTS } from '../../data/achievements';
import { WORLDS, worldById } from '../../data/worlds';
import { CONCEPTS } from '../../data/concepts';

function timeAgo(t: number) {
  const s = Math.round((Date.now() - t) / 1000);
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.round(s / 60)} min ago`;
  if (s < 86400) return `${Math.round(s / 3600)} h ago`;
  return `${Math.round(s / 86400)} days ago`;
}

export function DashboardPage() {
  const navigate = useNavigate();
  const { progress } = useProgress();
  const { settings, play } = useSettings();
  const next = nextAdventurePuzzle(progress, settings.unlockAll);
  const nextWorld = (next ? worldById(next.world) : null) ?? WORLDS[WORLDS.length - 1];
  const daily = dailyPuzzleFor(new Date());
  const dailyDone = progress.daily.lastDate === localDateKey();
  const stars = totalStars(progress);
  const done = completedAdventure(progress);
  const unlockedAch = Object.keys(progress.achievements).length;
  const name = progress.player?.name ?? 'Explorer';
  const levelNo = next ? ADVENTURE_PUZZLES.filter((p) => p.world === next.world).indexOf(next) + 1 : null;

  const tip = !next
    ? 'You finished the whole adventure! Try the Challenge Arena or build your own graphs in the Playground.'
    : done === 0
      ? 'Your first job: build some roads between houses!'
      : `Next you'll practise ${CONCEPTS[next.concept].name.toLowerCase()}.`;

  const modes = [
    { to: '/worlds', icon: MapIcon, title: 'World map', text: 'Six worlds to explore', from: '#5C8DFF', to2: '#2F6BFF' },
    { to: '/puzzles', icon: Puzzle, title: 'Puzzle Mode', text: 'Any puzzle, any time', from: '#A585FF', to2: '#7447FF' },
    { to: '/playground', icon: Network, title: 'Playground', text: 'Build your own graphs', from: '#5FDC95', to2: '#18A863' },
    { to: '/arena', icon: Swords, title: 'Challenge Arena', text: 'Fresh puzzles, top scores', from: '#FFB070', to2: '#F06A1C' },
    { to: '/achievements', icon: Trophy, title: 'Badges', text: `${unlockedAch} of ${ACHIEVEMENTS.length} unlocked`, from: '#FFD95C', to2: '#E5A000' },
    { to: '/stats', icon: BarChart3, title: 'My progress', text: 'Stars and skills', from: '#52C3F5', to2: '#1E8FD0' },
  ];

  return (
    <div className="pb-16">
      <PageHeader
        title={
          <span className="flex items-center gap-3">
            <Avatar index={progress.player?.avatar ?? 0} size={52} ring /> Hi, {name}!
          </span>
        }
        back={null}
      />
      <main className="mx-auto mt-5 grid max-w-6xl gap-6 px-4 sm:px-6 lg:grid-cols-[1.55fr_1fr]">
        {/* Next mission */}
        <section className="relative overflow-hidden rounded-[32px] border-[3px] border-ink shadow-[0_8px_0_#1E2A4A,0_26px_40px_-14px_rgb(17_45_120/0.55)]" aria-labelledby="mission-title">
          <WorldBackdrop world={nextWorld.id} />
          <div className="absolute inset-0" style={{ background: 'linear-gradient(90deg, rgb(255 255 255 / 0.92) 0%, rgb(255 255 255 / 0.75) 48%, rgb(255 255 255 / 0) 78%)' }} />
          <svg viewBox="-110 -110 220 230" className="pointer-events-none absolute -right-6 top-6 hidden w-64 sm:block" aria-hidden="true">
            <g className="gq-float">
              <Island world={nextWorld.id} />
            </g>
          </svg>
          <div className="relative flex min-h-[340px] flex-col p-6 sm:p-7">
            <span className="chip w-fit !bg-white shadow-[0_3px_0_#1E2A4A] ring-[3px] ring-ink">
              {next ? `Level ${levelNo} in ${nextWorld.name}` : 'Adventure complete'}
            </span>
            <h2 id="mission-title" className="title-game mt-4 max-w-md text-4xl sm:max-w-[62%] sm:text-5xl" style={{ ['--title-drop' as string]: nextWorld.theme.deep }}>
              {next ? next.title : 'You did it!'}
            </h2>
            <div className="mt-4 max-w-md sm:max-w-[60%]">
              <MascotSays mood="cheer" size={70}>
                {tip}
              </MascotSays>
            </div>
            <div className="mt-auto pt-6">
              {next ? (
                <motion.button
                  className="btn btn-leaf btn-lg gq-shine !min-h-[76px] !px-10 !text-[1.7rem]"
                  onClick={() => {
                    play('tap');
                    navigate(`/play/${next.id}`);
                  }}
                  whileHover={{ scale: 1.04 }}
                  whileTap={{ scale: 0.97 }}
                >
                  <Play size={30} fill="#fff" aria-hidden="true" /> {done === 0 ? 'Play' : 'Continue'}
                </motion.button>
              ) : (
                <Link className="btn btn-tangerine btn-lg gq-shine" to="/arena">
                  <Swords size={24} aria-hidden="true" /> Enter the Arena
                </Link>
              )}
            </div>
          </div>
        </section>

        <div className="grid content-start gap-6">
          {/* Daily challenge */}
          <section
            className="relative overflow-hidden rounded-[30px] border-[3px] border-ink p-5 text-ink shadow-[0_8px_0_#1E2A4A,0_22px_34px_-14px_rgb(17_45_120/0.5)]"
            style={{ background: 'linear-gradient(160deg, #FFF3C4 0%, #FFD966 55%, #FFB534 100%)' }}
            aria-labelledby="daily-title"
          >
            <div className="absolute -right-10 -top-10 h-40 w-40 rounded-full gq-spin-slow" style={{ background: 'repeating-conic-gradient(rgb(255 255 255 / 0.5) 0deg 12deg, transparent 12deg 30deg)' }} aria-hidden="true" />
            <div className="relative flex items-start gap-4">
              <span className="grid h-16 w-16 shrink-0 place-items-center rounded-2xl border-[3px] border-ink bg-white shadow-[0_4px_0_#1E2A4A]">
                <CalendarDays size={34} color="#E07A00" strokeWidth={2.4} aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <h2 id="daily-title" className="font-display text-2xl font-bold">
                  Daily Challenge
                </h2>
                <p className="font-bold">{daily.title}</p>
                <span className="chip mt-1 !bg-white/80">
                  <Flame size={16} color="#FF6A00" aria-hidden="true" /> {progress.daily.streak}-day streak
                </span>
              </div>
            </div>
            <Link className={`btn ${dailyDone ? 'btn-white' : 'btn-tangerine'} relative mt-4 w-full`} to="/daily">
              {dailyDone ? (
                <>
                  <CheckCircle2 size={20} aria-hidden="true" /> Solved today
                </>
              ) : (
                <>
                  <Play size={20} fill="#fff" aria-hidden="true" /> Play today's puzzle
                </>
              )}
            </Link>
          </section>

          {/* Counters */}
          <section className="panel grid grid-cols-3 gap-2 p-4" aria-label="Your numbers">
            {[
              { icon: <Star size={24} fill="#fff" color="#1E2A4A" strokeWidth={2.4} />, bg: '#FFC83D', value: stars, label: `of ${maxAdventureStars} stars` },
              { icon: <CheckCircle2 size={24} color="#fff" strokeWidth={2.6} />, bg: '#22B573', value: done, label: `of ${ADVENTURE_PUZZLES.length} levels` },
              { icon: <Award size={24} color="#fff" strokeWidth={2.6} />, bg: '#7B4DFF', value: unlockedAch, label: 'badges' },
            ].map((c) => (
              <div key={c.label} className="flex flex-col items-center text-center">
                <span className="grid h-12 w-12 place-items-center rounded-full border-[3px] border-ink shadow-[0_3px_0_#1E2A4A]" style={{ background: c.bg }}>
                  {c.icon}
                </span>
                <span className="font-display mt-1 text-3xl font-bold">{c.value}</span>
                <span className="text-xs font-bold text-ink-soft">{c.label}</span>
              </div>
            ))}
          </section>
        </div>

        {/* Adventure trail */}
        <section className="panel p-4 sm:p-5 lg:col-span-2" aria-labelledby="trail-title">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 id="trail-title" className="font-display text-2xl font-bold">
              Your adventure
            </h2>
            <Link to="/worlds" className="btn btn-sm btn-white">
              <MapIcon size={18} aria-hidden="true" /> Open the world map
            </Link>
          </div>
          <WorldTrail />
        </section>

        {/* Menu tiles */}
        <section className="lg:col-span-2" aria-labelledby="modes-title">
          <h2 id="modes-title" className="title-game mb-4 text-3xl">
            More ways to play
          </h2>
          <div className="grid grid-cols-2 gap-5 lg:grid-cols-3">
            {modes.map(({ to, icon: Icon, title, text, from, to2 }) => (
              <Link key={to} to={to} className="tile min-h-[150px] p-4 sm:min-h-[170px] sm:p-5" style={{ background: `linear-gradient(160deg, ${from} 0%, ${to2} 100%)` }} onClick={() => play('tap')}>
                <Icon size={120} color="#fff" strokeWidth={1.6} className="pointer-events-none absolute -right-5 -top-4 rotate-12 opacity-25" aria-hidden="true" />
                <span className="absolute left-4 top-4 grid h-14 w-14 place-items-center rounded-2xl border-[3px] border-ink bg-white/95 shadow-[0_4px_0_#1E2A4A]">
                  <Icon size={30} color={to2} strokeWidth={2.4} aria-hidden="true" />
                </span>
                <span className="title-game relative block text-2xl sm:text-[1.7rem]" style={{ ['--title-drop' as string]: to2 }}>
                  {title}
                </span>
                <span className="relative mt-1 block text-sm font-extrabold text-white/95 [text-shadow:0_1px_0_rgb(0_0_0/0.3)]">{text}</span>
              </Link>
            ))}
          </div>
        </section>

        {/* Recent */}
        <section className="panel p-5 lg:col-span-2" aria-labelledby="recent-title">
          <h2 id="recent-title" className="font-display text-2xl font-bold">
            Recent adventures
          </h2>
          {progress.activity.length === 0 ? (
            <p className="mt-2 text-ink-soft">Nothing yet. Press Play to start your first puzzle!</p>
          ) : (
            <ul className="mt-3 grid gap-2 md:grid-cols-2">
              {progress.activity.slice(0, 6).map((a) => (
                <li key={a.id} className="flex items-center justify-between gap-2 rounded-2xl bg-sky px-4 py-2.5 text-sm">
                  <span className="font-bold">{a.text}</span>
                  <span className="flex shrink-0 items-center gap-2 text-ink-soft">
                    {a.stars !== undefined && <StarRow value={a.stars} size={14} />}
                    {timeAgo(a.at)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </main>
    </div>
  );
}
