/** Puzzle Mode: every puzzle, grouped by puzzle type, all available. */
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckCircle2 } from 'lucide-react';
import { PageHeader } from '../../components/common/PageHeader';
import { StarRow } from '../../components/common/Stars';
import { ALL_PUZZLES, CATEGORIES } from '../../data/puzzles';
import { worldById } from '../../data/worlds';
import { useProgress } from '../../context/ProgressContext';
import { isCompleted, starsFor } from '../../services/progression';
import type { PuzzleCategory } from '../../types/puzzle';

export function PuzzleModePage() {
  const navigate = useNavigate();
  const { progress } = useProgress();
  const [filter, setFilter] = useState<PuzzleCategory | 'all'>('all');
  const groups = CATEGORIES.map((c) => ({ ...c, puzzles: ALL_PUZZLES.filter((p) => p.category === c.id) })).filter((g) => g.puzzles.length && (filter === 'all' || g.id === filter));

  return (
    <div className="pb-16">
      <PageHeader title="Puzzle Mode" />
      <main className="mx-auto mt-4 max-w-6xl px-4 sm:px-6">
        <p className="max-w-2xl text-lg">Every puzzle is open here — pick any type you like. Stars you earn here count for your adventure too.</p>
        <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label="Filter by puzzle type">
          <button className={`btn btn-sm ${filter === 'all' ? '' : 'btn-white'}`} aria-pressed={filter === 'all'} onClick={() => setFilter('all')}>
            All types
          </button>
          {CATEGORIES.filter((c) => ALL_PUZZLES.some((p) => p.category === c.id)).map((c) => (
            <button key={c.id} className={`btn btn-sm ${filter === c.id ? '' : 'btn-white'}`} aria-pressed={filter === c.id} onClick={() => setFilter(c.id)}>
              {c.name}
            </button>
          ))}
        </div>

        {groups.map((g) => (
          <section key={g.id} className="mt-10" aria-labelledby={`cat-${g.id}`}>
            <h2 id={`cat-${g.id}`} className="title-game text-3xl">
              {g.name}
            </h2>
            <p className="mt-1 font-bold text-ink">{g.blurb}</p>
            <ul className="mt-4 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {g.puzzles.map((p) => {
                const w = p.world === 'daily' ? null : worldById(p.world);
                return (
                  <li key={p.id}>
                    <button
                      className="panel panel-tight flex h-full w-full flex-col gap-2 p-4 text-left transition-transform hover:-translate-y-1"
                      
                      onClick={() => navigate(`/play/${p.id}?mode=puzzle`)}
                    >
                      <span className="flex items-center justify-between gap-2">
                        <span className="chip" style={{ background: w?.theme.board ?? '#FFF1D0', color: w?.theme.deep ?? '#A35A00' }}>
                          {w?.name ?? 'Daily collection'}
                        </span>
                        {isCompleted(progress, p.id) && <CheckCircle2 size={20} color="#22B573" aria-label="Completed" />}
                      </span>
                      <span className="font-display text-lg font-semibold leading-tight">{p.title}</span>
                      <span className="line-clamp-2 text-sm text-ink-soft">{p.story}</span>
                      <span className="mt-auto flex items-center justify-between pt-1">
                        <span className="text-sm font-bold" aria-label={`Difficulty ${p.difficulty} of 3`}>
                          {'●'.repeat(p.difficulty)}
                          <span className="opacity-25">{'●'.repeat(3 - p.difficulty)}</span>
                        </span>
                        <StarRow value={starsFor(progress, p.id)} size={16} />
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </main>
    </div>
  );
}
