/** Welcome: pick an explorer avatar and an optional nickname. No accounts, no personal data. */
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Mascot } from '../../components/common/Mascot';
import { AVATARS, Avatar } from '../../components/common/Avatar';
import { useProgress } from '../../context/ProgressContext';
import { useSettings } from '../../context/SettingsContext';

export function WelcomePage() {
  const navigate = useNavigate();
  const { progress, setPlayer } = useProgress();
  const { play } = useSettings();
  const [avatar, setAvatar] = useState(progress.player?.avatar ?? 0);
  const [name, setName] = useState(progress.player?.name ?? '');

  const start = () => {
    setPlayer(name.trim().slice(0, 16) || 'Explorer', avatar);
    play('unlock');
    navigate('/home');
  };

  return (
    <main className="mx-auto flex min-h-dvh max-w-4xl flex-col items-center justify-center px-4 py-10">
      <motion.div initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="flex flex-col items-center text-center">
        <Mascot mood="cheer" size={130} className="gq-bob" />
        <h1 className="title-game mt-1 text-6xl sm:text-7xl" style={{ ['--title-drop' as string]: '#4F2BC4' }}>
          Graph Quest
        </h1>
        <p className="title-game mt-2 text-xl sm:text-2xl">Connect. Explore. Solve. Learn!</p>
      </motion.div>

      <div className="panel mt-8 w-full p-5 sm:p-8">
        <p className="text-lg leading-relaxed">
          Hi, I'm <strong>Nodi</strong>! I'm a <em>vertex</em> — a dot in a graph. Graphs are dots joined by lines, and they hide inside maps, bridges, friendships and the internet. Ready to explore them with me?
        </p>

        <h2 className="mt-6 text-2xl font-semibold">Choose your explorer</h2>
        <div role="radiogroup" aria-label="Explorer avatar" className="mt-3 grid grid-cols-4 gap-3 sm:grid-cols-8">
          {AVATARS.map((a, i) => (
            <button
              key={a.name}
              role="radio"
              aria-checked={avatar === i}
              aria-label={a.name}
              onClick={() => {
                setAvatar(i);
                play('tap');
              }}
              className={`flex flex-col items-center gap-1 rounded-2xl border-[3px] p-2 transition-transform hover:-translate-y-1 ${avatar === i ? 'scale-110 border-ink bg-[#FFF1C2] shadow-[0_4px_0_#1E2A4A]' : 'border-transparent'}`}
            >
              <Avatar index={i} size={56} ring={avatar === i} />
              <span className="text-sm font-extrabold">{a.name}</span>
            </button>
          ))}
        </div>

        <label className="mt-6 block">
          <span className="text-lg font-extrabold">Explorer nickname (optional)</span>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={16}
            placeholder="Explorer"
            className="mt-2 block w-full rounded-2xl border-[3px] border-ink bg-white px-4 py-3 text-lg font-bold shadow-[inset_0_3px_0_rgb(30_42_74/0.08)] outline-none focus:border-blue"
            onKeyDown={(e) => e.key === 'Enter' && start()}
          />
          <span className="mt-1 block text-sm text-ink-soft">Just a nickname — please don't use your real full name. It stays on this device only.</span>
        </label>

        <button className="btn btn-leaf btn-lg mt-6 w-full sm:w-auto" onClick={start}>
          {progress.player ? 'Save and continue' : 'Start my adventure'}
        </button>
      </div>
    </main>
  );
}
