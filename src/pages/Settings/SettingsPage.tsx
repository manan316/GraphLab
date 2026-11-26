import { useState } from 'react';
import { Link } from 'react-router-dom';
import { UserRound } from 'lucide-react';
import { PageHeader } from '../../components/common/PageHeader';
import { Modal } from '../../components/common/Modal';
import { Avatar } from '../../components/common/Avatar';
import { useSettings } from '../../context/SettingsContext';
import { useProgress } from '../../context/ProgressContext';
import type { MotionPreference } from '../../types/progress';

function Toggle({ label, help, checked, onChange }: { label: string; help: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex cursor-pointer items-start justify-between gap-4 rounded-2xl bg-sky/60 p-4">
      <span>
        <span className="font-display block text-lg font-semibold">{label}</span>
        <span className="text-sm text-ink-soft">{help}</span>
      </span>
      <span className="relative mt-1 inline-flex shrink-0">
        <input type="checkbox" role="switch" className="peer sr-only" checked={checked} onChange={(e) => onChange(e.target.checked)} />
        <span className="h-8 w-14 rounded-full bg-[#C5D0E3] transition-colors peer-checked:bg-leaf peer-focus-visible:outline-4 peer-focus-visible:outline-sun" />
        <span className="absolute left-1 top-1 h-6 w-6 rounded-full bg-white shadow transition-transform peer-checked:translate-x-6" />
      </span>
    </label>
  );
}

export function SettingsPage() {
  const { settings, update, play } = useSettings();
  const { progress, resetProgress } = useProgress();
  const [confirm, setConfirm] = useState(false);
  const [done, setDone] = useState(false);

  return (
    <div className="pb-16">
      <PageHeader title="Settings" />
      <main className="mx-auto mt-4 max-w-3xl space-y-5 px-4 sm:px-6">
        <section className="panel space-y-3 p-5">
          <h2 className="text-2xl font-semibold">Sound</h2>
          <Toggle label="Sound effects" help="Off until you switch it on. The game never needs sound to play." checked={settings.sound} onChange={(v) => { update({ sound: v }); if (v) setTimeout(() => play('correct'), 40); }} />
          <label className="block rounded-2xl bg-sky/60 p-4">
            <span className="font-display block text-lg font-semibold">Volume</span>
            <input type="range" min={0} max={1} step={0.1} value={settings.volume} disabled={!settings.sound} onChange={(e) => update({ volume: Number(e.target.value) })} onPointerUp={() => play('tap')} className="mt-2 w-full accent-blue" aria-label="Volume" />
          </label>
        </section>

        <section className="panel space-y-3 p-5">
          <h2 className="text-2xl font-semibold">Seeing and moving</h2>
          <fieldset className="rounded-2xl bg-sky/60 p-4">
            <legend className="font-display text-lg font-semibold">Animations</legend>
            <div className="mt-2 flex flex-wrap gap-2">
              {(
                [
                  ['system', 'Follow my device'],
                  ['reduced', 'Calm (less motion)'],
                  ['full', 'Full animations'],
                ] as [MotionPreference, string][]
              ).map(([v, l]) => (
                <label key={v} className={`cursor-pointer rounded-xl border-[3px] px-3 py-2 font-bold ${settings.motion === v ? 'border-blue bg-white' : 'border-transparent bg-white/60'}`}>
                  <input type="radio" name="motion" className="sr-only" checked={settings.motion === v} onChange={() => update({ motion: v })} />
                  {l}
                </label>
              ))}
            </div>
          </fieldset>
          <Toggle label="Shapes on colours" help="Adds a star, circle, triangle, square or diamond to every colour, so colours are easy to tell apart." checked={settings.symbols} onChange={(v) => update({ symbols: v })} />
          <Toggle label="Bigger text" help="Makes all writing a little larger." checked={settings.largeText} onChange={(v) => update({ largeText: v })} />
          <Toggle label="Show the opening animation" help="The graph that draws itself when the game starts." checked={settings.showSplash} onChange={(v) => update({ showSplash: v })} />
        </section>

        <section className="panel space-y-3 p-5">
          <h2 className="text-2xl font-semibold">For teachers and parents</h2>
          <Toggle label="Teacher mode: unlock everything" help="Opens every world and level — handy for classroom demonstrations. Progress is still saved." checked={settings.unlockAll} onChange={(v) => update({ unlockAll: v })} />
          <div className="rounded-2xl bg-sky/60 p-4 text-sm">
            <p className="font-display text-lg font-semibold">Privacy</p>
            <p>Graph Quest has no accounts, no ads and no tracking. Progress is saved only in this browser's local storage and never leaves this device.</p>
          </div>
        </section>

        <section className="panel space-y-3 p-5">
          <h2 className="text-2xl font-semibold">Explorer</h2>
          <div className="flex flex-wrap items-center gap-4">
            <Avatar index={progress.player?.avatar ?? 0} size={56} />
            <p className="font-display text-xl font-semibold">{progress.player?.name ?? 'Explorer'}</p>
            <Link to="/welcome" className="btn btn-white">
              <UserRound size={20} aria-hidden="true" /> Change explorer
            </Link>
          </div>
          <div className="rounded-2xl border-[3px] border-[#FFD0D0] bg-[#FFF5F5] p-4">
            <p className="font-display text-lg font-semibold">Start over</p>
            <p className="text-sm">Erases all stars, levels, achievements and statistics on this device. This can't be undone.</p>
            <button className="btn btn-tangerine mt-3" onClick={() => setConfirm(true)}>
              Reset all progress
            </button>
            {done && <p className="mt-2 text-sm font-extrabold" role="status">Progress reset. A fresh adventure awaits!</p>}
          </div>
        </section>
      </main>

      <Modal open={confirm} onClose={() => setConfirm(false)} label="Reset all progress?">
        <h2 className="text-2xl font-semibold">Reset all progress?</h2>
        <p className="mt-2">Every star, level, badge and statistic will be erased from this device. Your explorer and settings stay.</p>
        <div className="mt-5 flex flex-wrap gap-3">
          <button className="btn btn-white" onClick={() => setConfirm(false)} data-autofocus>
            Keep my progress
          </button>
          <button
            className="btn btn-tangerine"
            onClick={() => {
              resetProgress();
              setConfirm(false);
              setDone(true);
            }}
          >
            Yes, reset everything
          </button>
        </div>
      </Modal>
    </div>
  );
}
