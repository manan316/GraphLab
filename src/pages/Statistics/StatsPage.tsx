/**
 * Player statistics: totals, accuracy, stars per world, concept mastery,
 * strongest concepts and concepts to practise. Everything is computed from
 * local progress only.
 */
import { useState } from 'react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Table2 } from 'lucide-react';
import { PageHeader } from '../../components/common/PageHeader';
import { MascotSays } from '../../components/common/Mascot';
import { useProgress } from '../../context/ProgressContext';
import { useSettings } from '../../context/SettingsContext';
import { WORLDS } from '../../data/worlds';
import { CONCEPTS, CONCEPT_ORDER } from '../../data/concepts';
import { ALL_PUZZLES, ADVENTURE_PUZZLES } from '../../data/puzzles';
import { completedAdventure, maxAdventureStars, totalStars, unlockedWorldCount, worldProgress } from '../../services/progression';
import type { ConceptId } from '../../types/puzzle';

const INK = '#1E2A4A';
const MUTED = '#4A5878';
const GRID = '#E3EBF8';

function Tip({ active, payload, label, fmt }: { active?: boolean; payload?: { value: number; payload: Record<string, number | string> }[]; label?: string; fmt: (p: Record<string, number | string>) => string }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl border-2 border-sky-deep bg-white px-3 py-2 text-sm shadow-md">
      <p className="font-extrabold" style={{ color: INK }}>
        {label ?? payload[0].payload.name}
      </p>
      <p style={{ color: MUTED }}>{fmt(payload[0].payload)}</p>
    </div>
  );
}

export function StatsPage() {
  const { progress } = useProgress();
  const { settings } = useSettings();
  const [tables, setTables] = useState(false);

  const checks = progress.checks;
  const accuracy = checks.total ? Math.round((checks.correct / checks.total) * 100) : 0;

  const worldData = WORLDS.map((w) => {
    const pr = worldProgress(progress, w.id);
    return { name: w.name.split(' ').slice(-1)[0], full: w.name, stars: pr.stars, max: pr.maxStars, done: pr.done, total: pr.total };
  });

  // Mastery blends accuracy with how many of that concept's puzzles are solved.
  const available = (c: ConceptId) => ALL_PUZZLES.filter((p) => p.concept === c || p.concepts?.includes(c)).length || 1;
  const conceptRows = CONCEPT_ORDER.map((c) => {
    const s = progress.concepts[c];
    if (!s || s.attempts === 0) return { id: c, name: CONCEPTS[c].name, explored: false, mastery: 0, accuracy: 0, solved: 0, hints: 0 };
    const acc = s.correct / s.attempts;
    const coverage = Math.min(1, s.solved / available(c));
    return { id: c, name: CONCEPTS[c].name, explored: true, mastery: Math.round(100 * (0.6 * acc + 0.4 * coverage)), accuracy: Math.round(acc * 100), solved: s.solved, hints: s.hints };
  });
  const explored = conceptRows.filter((r) => r.explored).sort((a, b) => b.mastery - a.mastery);
  const strongest = explored.slice(0, 3);
  const practice = explored.filter((r) => r.mastery < 70 || r.hints > r.solved * 2).slice(-3).reverse();
  const notYet = conceptRows.filter((r) => !r.explored);

  const tiles = [
    { label: 'Levels completed', value: `${completedAdventure(progress)}`, sub: `of ${ADVENTURE_PUZZLES.length}` },
    { label: 'Stars earned', value: `${totalStars(progress)}`, sub: `of ${maxAdventureStars}+` },
    { label: 'Accuracy', value: checks.total ? `${accuracy}%` : '—', sub: `${checks.correct} of ${checks.total} checks right` },
    { label: 'Worlds unlocked', value: `${unlockedWorldCount(progress, settings.unlockAll)}`, sub: `of ${WORLDS.length}` },
    { label: 'Concepts explored', value: `${explored.length}`, sub: `of ${CONCEPT_ORDER.length}` },
  ];

  return (
    <div className="pb-16">
      <PageHeader title="My progress">
        <button className="btn btn-white btn-sm" aria-pressed={tables} onClick={() => setTables((t) => !t)}>
          <Table2 size={18} aria-hidden="true" /> {tables ? 'Show charts' : 'Show tables'}
        </button>
      </PageHeader>
      <main className="mx-auto mt-4 max-w-6xl px-4 sm:px-6">
        <section className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5" aria-label="Totals">
          {tiles.map((t) => (
            <div key={t.label} className="panel panel-tight p-4">
              <p className="text-sm font-extrabold text-ink-soft">{t.label}</p>
              <p className="font-display text-4xl font-semibold">{t.value}</p>
              <p className="text-xs font-bold text-ink-soft">{t.sub}</p>
            </div>
          ))}
        </section>

        <div className="mt-5 grid gap-5 lg:grid-cols-2">
          <section className="panel p-5" aria-labelledby="stars-title">
            <h2 id="stars-title" className="text-xl font-semibold">
              Stars in each world
            </h2>
            {tables ? (
              <table className="mt-3 w-full text-left text-sm">
                <thead>
                  <tr className="text-ink-soft">
                    <th className="py-1">World</th>
                    <th className="py-1">Stars</th>
                    <th className="py-1">Levels</th>
                  </tr>
                </thead>
                <tbody>
                  {worldData.map((w) => (
                    <tr key={w.full} className="border-t-2 border-sky">
                      <td className="py-1.5 font-bold">{w.full}</td>
                      <td className="py-1.5">
                        {w.stars} / {w.max}
                      </td>
                      <td className="py-1.5">
                        {w.done} / {w.total}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <div className="mt-3 h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={worldData} margin={{ top: 8, right: 8, bottom: 0, left: -18 }}>
                    <CartesianGrid vertical={false} stroke={GRID} />
                    <XAxis dataKey="name" tick={{ fill: MUTED, fontSize: 12 }} axisLine={{ stroke: GRID }} tickLine={false} />
                    <YAxis allowDecimals={false} tick={{ fill: MUTED, fontSize: 12 }} axisLine={false} tickLine={false} />
                    <Tooltip cursor={{ fill: '#EAF4FF' }} content={<Tip fmt={(p) => `${p.stars} of ${p.max} stars, ${p.done} of ${p.total} levels`} />} />
                    <Bar dataKey="stars" fill="#2F6BFF" radius={[4, 4, 0, 0]} maxBarSize={36} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </section>

          <section className="panel p-5" aria-labelledby="mastery-title">
            <h2 id="mastery-title" className="text-xl font-semibold">
              Concept mastery
            </h2>
            <p className="text-sm text-ink-soft">Mixes how often your checks are right with how many puzzles you've solved for each idea.</p>
            {explored.length === 0 ? (
              <p className="mt-6 text-ink-soft">Solve a few puzzles and your concept chart will grow here.</p>
            ) : tables ? (
              <table className="mt-3 w-full text-left text-sm">
                <thead>
                  <tr className="text-ink-soft">
                    <th className="py-1">Concept</th>
                    <th className="py-1">Mastery</th>
                    <th className="py-1">Accuracy</th>
                    <th className="py-1">Solved</th>
                  </tr>
                </thead>
                <tbody>
                  {explored.map((r) => (
                    <tr key={r.id} className="border-t-2 border-sky">
                      <td className="py-1.5 font-bold">{r.name}</td>
                      <td className="py-1.5">{r.mastery}%</td>
                      <td className="py-1.5">{r.accuracy}%</td>
                      <td className="py-1.5">{r.solved}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <div className="mt-3" style={{ height: Math.max(160, explored.length * 34 + 30) }}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={explored} layout="vertical" margin={{ top: 0, right: 16, bottom: 0, left: 0 }}>
                    <CartesianGrid horizontal={false} stroke={GRID} />
                    <XAxis type="number" domain={[0, 100]} tick={{ fill: MUTED, fontSize: 12 }} axisLine={false} tickLine={false} unit="%" />
                    <YAxis type="category" dataKey="name" width={150} tick={{ fill: INK, fontSize: 12 }} axisLine={false} tickLine={false} />
                    <Tooltip cursor={{ fill: '#EAF4FF' }} content={<Tip fmt={(p) => `Mastery ${p.mastery}%, accuracy ${p.accuracy}%, ${p.solved} solved`} />} />
                    <Bar dataKey="mastery" fill="#7B4DFF" radius={[0, 4, 4, 0]} maxBarSize={20} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </section>
        </div>

        <div className="mt-5 grid gap-5 md:grid-cols-3">
          <section className="panel p-5">
            <h2 className="text-xl font-semibold">Strongest concepts</h2>
            {strongest.length === 0 ? (
              <p className="mt-2 text-ink-soft">Play some puzzles to discover your superpowers.</p>
            ) : (
              <ul className="mt-2 space-y-2">
                {strongest.map((r) => (
                  <li key={r.id} className="rounded-xl bg-[#E8F8EF] px-3 py-2">
                    <span className="font-extrabold">{r.name}</span> <span className="text-sm">({r.mastery}%)</span>
                    <span className="block text-xs text-ink-soft">{CONCEPTS[r.id].short}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>
          <section className="panel p-5">
            <h2 className="text-xl font-semibold">Worth more practice</h2>
            {practice.length === 0 ? (
              <p className="mt-2 text-ink-soft">{explored.length ? 'Nothing here — great work!' : 'Nothing yet.'}</p>
            ) : (
              <ul className="mt-2 space-y-2">
                {practice.map((r) => (
                  <li key={r.id} className="rounded-xl bg-[#FFF1D0] px-3 py-2">
                    <span className="font-extrabold">{r.name}</span> <span className="text-sm">({r.mastery}%)</span>
                    <span className="block text-xs text-ink-soft">Try it again in Puzzle Mode — use a hint if you need one.</span>
                  </li>
                ))}
              </ul>
            )}
          </section>
          <section className="panel p-5">
            <h2 className="text-xl font-semibold">Still to discover</h2>
            <div className="mt-2 flex flex-wrap gap-2">
              {notYet.length === 0 ? <p className="text-ink-soft">You've explored every concept!</p> : notYet.map((r) => <span key={r.id} className="chip">{r.name}</span>)}
            </div>
          </section>
        </div>

        <section className="panel mt-5 p-5">
          <MascotSays mood="happy">
            {checks.total === 0
              ? 'Your stats live only on this device — nobody else can see them.'
              : `You've made ${checks.total} checks and got ${checks.correct} right. Every try teaches your brain something new!`}
          </MascotSays>
        </section>
      </main>
    </div>
  );
}
