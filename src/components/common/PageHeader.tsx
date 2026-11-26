import type { ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Settings as SettingsIcon, Star, Volume2, VolumeX } from 'lucide-react';
import { useSettings } from '../../context/SettingsContext';
import { useProgress } from '../../context/ProgressContext';
import { totalStars } from '../../services/progression';

/**
 * Game HUD shown on every screen: back, screen title in the game-title style,
 * the star counter (a gold coin on a dark pill), sound and settings.
 * On phones the title drops to its own line so it is never cut off.
 */
export function PageHeader({ title, back = '/home', children }: { title: ReactNode; back?: string | null; children?: ReactNode }) {
  const navigate = useNavigate();
  const { settings, update, play } = useSettings();
  const { progress } = useProgress();
  const stars = totalStars(progress);
  return (
    <header className="mx-auto flex w-full max-w-6xl flex-wrap items-center gap-3 px-4 pt-5 sm:px-6">
      {back !== null && (
        <button className="btn btn-white btn-round btn-icon btn-sm" onClick={() => navigate(back)} aria-label="Go back">
          <ArrowLeft size={22} strokeWidth={2.8} aria-hidden="true" />
        </button>
      )}
      <h1 className="title-game order-last min-w-0 basis-full text-3xl sm:order-none sm:basis-0 sm:flex-1 sm:truncate sm:py-1 sm:text-[2.6rem]">{title}</h1>
      <div className="ml-auto flex flex-wrap items-center justify-end gap-3 sm:ml-0">
        {children}
        <Link to="/stats" className="hud-pill ml-2" aria-label={`${stars} stars collected. Open your statistics`}>
          <span className="hud-coin" aria-hidden="true">
            <Star size={22} fill="#fff" color="#1E2A4A" strokeWidth={2.4} />
          </span>
          {stars}
        </Link>
        <button
          className="btn btn-white btn-round btn-icon btn-sm"
          aria-label={settings.sound ? 'Mute sound' : 'Turn sound on'}
          aria-pressed={settings.sound}
          onClick={() => {
            update({ sound: !settings.sound });
            if (!settings.sound) setTimeout(() => play('tap'), 30);
          }}
        >
          {settings.sound ? <Volume2 size={20} strokeWidth={2.6} aria-hidden="true" /> : <VolumeX size={20} strokeWidth={2.6} aria-hidden="true" />}
        </button>
        <Link to="/settings" className="btn btn-white btn-round btn-icon btn-sm" aria-label="Settings">
          <SettingsIcon size={20} strokeWidth={2.6} aria-hidden="true" />
        </Link>
      </div>
    </header>
  );
}
