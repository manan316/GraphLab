/** Daily Challenge: one featured puzzle per day (offline rotation), streak and history. */
import { Link } from 'react-router-dom';
import { CheckCircle2, Flame, Play, Trophy } from 'lucide-react';
import { PageHeader } from '../../components/common/PageHeader';
import { MascotSays } from '../../components/common/Mascot';
import { StarRow } from '../../components/common/Stars';
import { DAILY_PUZZLES, dailyPuzzleFor } from '../../data/puzzles';
import { CONCEPTS } from '../../data/concepts';
import { useProgress } from '../../context/ProgressContext';
import { localDateKey, starsFor } from '../../services/progression';

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export function DailyPage() {
  const { progress } = useProgress();
  const today = new Date();
  const puzzle = dailyPuzzleFor(today);
  const doneToday = progress.daily.lastDate === localDateKey(today);
  const history = new Set(progress.daily.history);
  const last14 = Array.from({ length: 14 }, (_, i) => {
    const d = new Date(today);
    d.setDate(today.getDate() - (13 - i));
    return d;
  });

  return (
    <div className="pb-16">
      <PageHeader title="Daily Challenge" />
      <main className="mx-auto mt-4 grid max-w-5xl gap-5 px-4 sm:px-6 lg:grid-cols-[1.3fr_1fr]">
        <section className="panel p-6" style={{ borderColor: '#FFD98A', boxShadow: '0 6px 0 #FFD98A' }}>
          <p className="font-extrabold text-ink-soft">{DAYS[today.getDay()]}'s puzzle</p>
          <h2 className="text-4xl font-semibold">{puzzle.title}</h2>
          <span className="chip mt-2">{CONCEPTS[puzzle.concept].name}</span>
          <div className="mt-4">
            <MascotSays mood={doneToday ? 'cheer' : 'happy'}>{doneToday ? 'You solved today’s puzzle! Come back tomorrow to keep your streak going. You can still replay it for more stars.' : puzzle.story}</MascotSays>
          </div>
          <div className="mt-5 flex flex-wrap items-center gap-3">
            <Link className={`btn btn-lg ${doneToday ? 'btn-white' : 'btn-sun'}`} to={`/play/${puzzle.id}`}>
              {doneToday ? <CheckCircle2 size={22} aria-hidden="true" /> : <Play size={22} aria-hidden="true" />} {doneToday ? 'Replay' : 'Play now'}
            </Link>
            <StarRow value={starsFor(progress, puzzle.id)} size={26} />
          </div>
        </section>

        <div className="grid gap-5">
          <section className="panel p-5">
            <h2 className="flex items-center gap-2 text-xl font-semibold">
              <Flame size={22} color="#FF8A3D" aria-hidden="true" /> Your streak
            </h2>
            <div className="mt-2 flex gap-6">
              <p>
                <span className="font-display block text-4xl font-semibold">{progress.daily.streak}</span>
                <span className="text-sm font-bold text-ink-soft">days in a row</span>
              </p>
              <p>
                <span className="font-display block text-4xl font-semibold">{progress.daily.best}</span>
                <span className="text-sm font-bold text-ink-soft">best streak</span>
              </p>
            </div>
            <h3 className="mt-4 text-sm font-extrabold">Last 14 days</h3>
            <ol className="mt-2 grid grid-cols-7 gap-2">
              {last14.map((d) => {
                const key = localDateKey(d);
                const done = history.has(key);
                return (
                  <li key={key} className={`grid aspect-square place-items-center rounded-xl text-xs font-extrabold ${done ? 'bg-sun text-ink' : 'bg-sky text-ink-soft'}`} aria-label={`${d.toDateString()}: ${done ? 'solved' : 'not played'}`}>
                    {done ? '★' : d.getDate()}
                  </li>
                );
              })}
            </ol>
          </section>
          <section className="panel p-5">
            <h2 className="flex items-center gap-2 text-xl font-semibold">
              <Trophy size={20} aria-hidden="true" /> This week's collection
            </h2>
            <ul className="mt-2 space-y-1.5">
              {DAILY_PUZZLES.map((p, i) => (
                <li key={p.id} className={`flex items-center justify-between rounded-xl px-3 py-1.5 text-sm ${i === today.getDay() ? 'bg-[#FFF1D0] font-extrabold' : 'bg-sky/60'}`}>
                  <span>
                    {DAYS[i]}: {p.title}
                  </span>
                  <StarRow value={starsFor(progress, p.id)} size={13} />
                </li>
              ))}
            </ul>
            <p className="mt-2 text-xs text-ink-soft">Past days' puzzles can be replayed any time in Puzzle Mode.</p>
          </section>
        </div>
      </main>
    </div>
  );
}
