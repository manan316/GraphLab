/**
 * LocalStorage persistence. Nothing ever leaves the browser: no accounts, no
 * tracking, no personal data beyond an optional nickname.
 * Every read and write is wrapped in try/catch so private-mode browsers or
 * blocked storage never break the game.
 */
import type { ProgressState, Settings } from '../types/progress';

const PROGRESS_KEY = 'graphquest.progress.v1';
const SETTINGS_KEY = 'graphquest.settings.v1';
const PLAYGROUND_KEY = 'graphquest.playground.v1';

export const initialProgress = (): ProgressState => ({
  version: 1,
  player: null,
  puzzles: {},
  concepts: {},
  checks: { total: 0, correct: 0 },
  edgesBuilt: 0,
  hintFreeSolves: 0,
  impossibleSolved: 0,
  achievements: {},
  daily: { streak: 0, best: 0, lastDate: null, history: [] },
  arena: { best: {}, runs: 0 },
  playground: { maxNodes: 0, analyses: 0 },
  lessonsSeen: [],
  activity: [],
});

export const defaultSettings = (): Settings => ({
  sound: false, // muted until the player switches it on
  volume: 0.6,
  motion: 'system',
  symbols: true,
  unlockAll: false,
  largeText: false,
  showSplash: true,
});

function read<T>(key: string): T | null {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

function write(key: string, value: unknown) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* storage full or blocked — the game keeps working in memory */
  }
}

export function loadProgress(): ProgressState {
  const saved = read<ProgressState>(PROGRESS_KEY);
  if (!saved || saved.version !== 1) return initialProgress();
  // Merge with defaults so older saves gain any new fields.
  const base = initialProgress();
  return { ...base, ...saved, daily: { ...base.daily, ...saved.daily }, arena: { ...base.arena, ...saved.arena }, playground: { ...base.playground, ...saved.playground } };
}

export const saveProgress = (p: ProgressState) => write(PROGRESS_KEY, p);

export function loadSettings(): Settings {
  return { ...defaultSettings(), ...(read<Partial<Settings>>(SETTINGS_KEY) ?? {}) };
}

export const saveSettings = (s: Settings) => write(SETTINGS_KEY, s);

export const loadPlayground = <T,>() => read<T>(PLAYGROUND_KEY);
export const savePlayground = (g: unknown) => write(PLAYGROUND_KEY, g);

export function clearAll() {
  try {
    window.localStorage.removeItem(PROGRESS_KEY);
    window.localStorage.removeItem(PLAYGROUND_KEY);
  } catch {
    /* ignore */
  }
}
