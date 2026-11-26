import { Lock } from 'lucide-react';
import { PageHeader } from '../../components/common/PageHeader';
import { ProgressBar } from '../../components/common/Stars';
import { iconFor } from '../../components/graph/icons';
import { ACHIEVEMENTS } from '../../data/achievements';
import { useProgress } from '../../context/ProgressContext';

export function AchievementsPage() {
  const { progress } = useProgress();
  const unlocked = ACHIEVEMENTS.filter((a) => progress.achievements[a.id]).length;
  return (
    <div className="pb-16">
      <PageHeader title="Achievements" />
      <main className="mx-auto mt-4 max-w-6xl px-4 sm:px-6">
        <p className="text-lg">
          You've unlocked <strong>{unlocked}</strong> of {ACHIEVEMENTS.length} badges.
        </p>
        <ul className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {ACHIEVEMENTS.map((a) => {
            const at = progress.achievements[a.id];
            const { current, target } = a.progress(progress);
            const Icon = iconFor(a.icon);
            return (
              <li key={a.id} className="panel flex gap-4 p-4" style={at ? { background: 'linear-gradient(180deg, #FFFBEA, #FFF0BF)' } : undefined}>
                <span
                  className="relative grid h-[72px] w-[72px] shrink-0 place-items-center rounded-full border-[3px] border-ink shadow-[inset_0_0_0_4px_rgb(255_255_255/0.7),0_4px_0_#1E2A4A]"
                  style={{ background: at ? 'radial-gradient(circle at 35% 30%, #FFF6CF, #FFC83D 55%, #E09400)' : 'radial-gradient(circle at 35% 30%, #F2F5FA, #C9D3E3)' }}
                >
                  {at ? <Icon size={34} color="#1E2A4A" strokeWidth={2.3} aria-hidden="true" /> : <Lock size={28} color="#7F8CA6" aria-hidden="true" />}
                </span>
                <div className="min-w-0 flex-1">
                  <h2 className="text-xl font-semibold leading-tight">{a.title}</h2>
                  <p className="text-sm">{a.description}</p>
                  {at ? (
                    <p className="mt-2 text-sm font-extrabold text-leaf-deep">Unlocked {new Date(at).toLocaleDateString()}</p>
                  ) : (
                    <div className="mt-2">
                      <ProgressBar value={Math.min(current, target)} max={target} color="#FFC83D" label={`${a.title} progress`} />
                      <p className="mt-1 text-xs font-bold text-ink-soft">
                        {Math.min(current, target)} / {target}
                      </p>
                    </div>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      </main>
    </div>
  );
}
