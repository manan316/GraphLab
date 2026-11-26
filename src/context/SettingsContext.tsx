import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { MotionConfig } from 'framer-motion';
import type { Settings } from '../types/progress';
import { loadSettings, saveSettings } from '../services/storage';
import { sound, type SoundName } from '../services/sound';

interface SettingsValue {
  settings: Settings;
  update: (patch: Partial<Settings>) => void;
  /** True when animations should be minimised. */
  reduced: boolean;
  play: (name: SoundName) => void;
}

const Ctx = createContext<SettingsValue | null>(null);

function useSystemReducedMotion(): boolean {
  const query = '(prefers-reduced-motion: reduce)';
  const [value, setValue] = useState(() => typeof window !== 'undefined' && window.matchMedia?.(query).matches);
  useEffect(() => {
    const mq = window.matchMedia?.(query);
    if (!mq) return;
    const fn = () => setValue(mq.matches);
    mq.addEventListener('change', fn);
    return () => mq.removeEventListener('change', fn);
  }, []);
  return !!value;
}

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<Settings>(loadSettings);
  const system = useSystemReducedMotion();
  const reduced = settings.motion === 'reduced' || (settings.motion === 'system' && system);

  useEffect(() => {
    saveSettings(settings);
    sound.enabled = settings.sound;
    sound.volume = settings.volume;
    document.documentElement.dataset.motion = reduced ? 'reduced' : 'full';
    document.documentElement.dataset.text = settings.largeText ? 'large' : 'normal';
  }, [settings, reduced]);

  const update = useCallback((patch: Partial<Settings>) => setSettings((s) => ({ ...s, ...patch })), []);
  const play = useCallback((name: SoundName) => sound.play(name), []);
  const value = useMemo(() => ({ settings, update, reduced, play }), [settings, update, reduced, play]);

  return (
    <Ctx.Provider value={value}>
      <MotionConfig reducedMotion={reduced ? 'always' : 'never'}>{children}</MotionConfig>
    </Ctx.Provider>
  );
}

export function useSettings(): SettingsValue {
  const v = useContext(Ctx);
  if (!v) throw new Error('useSettings must be used inside SettingsProvider');
  return v;
}
