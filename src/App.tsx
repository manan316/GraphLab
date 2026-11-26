import { HashRouter, Navigate, Route, Routes, useLocation, useParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { lazy, Suspense, useEffect } from 'react';
import { SettingsProvider, useSettings } from './context/SettingsContext';
import { ProgressProvider, useProgress } from './context/ProgressContext';
import { AchievementToast } from './components/achievements/AchievementToast';
import { SplashPage } from './pages/Splash/SplashPage';
import { WelcomePage } from './pages/Home/WelcomePage';
import { DashboardPage } from './pages/Dashboard/DashboardPage';
import { WorldsPage } from './pages/WorldSelection/WorldsPage';
import { LevelsPage } from './pages/LevelSelection/LevelsPage';
import { LessonPage } from './pages/Lesson/LessonPage';
import { GamePage } from './pages/Game/GamePage';
import { SettingsPage } from './pages/Settings/SettingsPage';
import { Mascot } from './components/common/Mascot';
import { SkyBackground } from './components/common/SkyBackground';

// Less-visited screens load on demand to keep the first download small.
const PuzzleModePage = lazy(() => import('./pages/Puzzles/PuzzleModePage').then((m) => ({ default: m.PuzzleModePage })));
const PlaygroundPage = lazy(() => import('./pages/Playground/PlaygroundPage').then((m) => ({ default: m.PlaygroundPage })));
const DailyPage = lazy(() => import('./pages/Daily/DailyPage').then((m) => ({ default: m.DailyPage })));
const ArenaPage = lazy(() => import('./pages/Arena/ArenaPage').then((m) => ({ default: m.ArenaPage })));
const AchievementsPage = lazy(() => import('./pages/Achievements/AchievementsPage').then((m) => ({ default: m.AchievementsPage })));
const StatsPage = lazy(() => import('./pages/Statistics/StatsPage').then((m) => ({ default: m.StatsPage })));

function Loading() {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-2" role="status">
      <Mascot mood="think" size={80} className="gq-bob" />
      <p className="font-bold text-ink-soft">Loading…</p>
    </div>
  );
}

/** Players without an explorer profile are sent to the welcome screen first. */
function NeedsPlayer({ children }: { children: React.ReactNode }) {
  const { progress } = useProgress();
  if (!progress.player) return <Navigate to="/welcome" replace />;
  return <>{children}</>;
}

/** A fresh game screen for every puzzle, so no state leaks between puzzles. */
function GameRoute() {
  const { puzzleId = '' } = useParams();
  return <GamePage key={puzzleId} />;
}

function AnimatedRoutes() {
  const location = useLocation();
  const { reduced } = useSettings();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [location.pathname]);
  // Puzzle → puzzle navigation keeps the same screen mounted (no flash).
  const key = location.pathname.startsWith('/play/') ? '/play' : location.pathname;
  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={key}
        initial={reduced ? false : { opacity: 0, scale: 0.985, y: 14 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={reduced ? undefined : { opacity: 0, scale: 1.01 }}
        transition={{ duration: 0.24, ease: [0.2, 0.8, 0.2, 1] }}
      >
        <Suspense fallback={<Loading />}>
        <Routes location={location}>
          <Route path="/" element={<SplashPage />} />
          <Route path="/welcome" element={<WelcomePage />} />
          <Route path="/home" element={<NeedsPlayer><DashboardPage /></NeedsPlayer>} />
          <Route path="/worlds" element={<NeedsPlayer><WorldsPage /></NeedsPlayer>} />
          <Route path="/worlds/:worldId" element={<NeedsPlayer><LevelsPage /></NeedsPlayer>} />
          <Route path="/learn/:worldId" element={<NeedsPlayer><LessonPage /></NeedsPlayer>} />
          <Route path="/play/:puzzleId" element={<NeedsPlayer><GameRoute /></NeedsPlayer>} />
          <Route path="/puzzles" element={<NeedsPlayer><PuzzleModePage /></NeedsPlayer>} />
          <Route path="/playground" element={<NeedsPlayer><PlaygroundPage /></NeedsPlayer>} />
          <Route path="/daily" element={<NeedsPlayer><DailyPage /></NeedsPlayer>} />
          <Route path="/arena" element={<NeedsPlayer><ArenaPage /></NeedsPlayer>} />
          <Route path="/achievements" element={<NeedsPlayer><AchievementsPage /></NeedsPlayer>} />
          <Route path="/stats" element={<NeedsPlayer><StatsPage /></NeedsPlayer>} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
        </Suspense>
      </motion.div>
    </AnimatePresence>
  );
}

export default function App() {
  return (
    <SettingsProvider>
      <ProgressProvider>
        <HashRouter>
          <a href="#main-content" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[80] focus:rounded-xl focus:bg-white focus:px-4 focus:py-2">
            Skip to content
          </a>
          <SkyBackground />
          <div id="main-content">
            <AnimatedRoutes />
          </div>
          <AchievementToast />
        </HashRouter>
      </ProgressProvider>
    </SettingsProvider>
  );
}
