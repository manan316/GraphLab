/**
 * Game screen for adventure levels, Puzzle Mode and the Daily Challenge.
 * Shows the mission intro, runs the PuzzlePlayer and, on success, records
 * progress and opens the learning explanation.
 */
import { useCallback, useState } from 'react';
import { Link, Navigate, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { Lock } from 'lucide-react';
import { PageHeader } from '../../components/common/PageHeader';
import { MascotSays } from '../../components/common/Mascot';
import { PuzzlePlayer, type PlayResult } from '../../components/game/PuzzlePlayer';
import { CompletionOverlay } from '../../components/game/CompletionOverlay';
import { LevelIntro } from '../../components/game/LevelIntro';
import { nextPuzzleInWorld, puzzleById, PUZZLES_BY_WORLD, ALL_PUZZLES } from '../../data/puzzles';
import { worldById } from '../../data/worlds';
import { useProgress, type PlayMode } from '../../context/ProgressContext';
import { useSettings } from '../../context/SettingsContext';
import { isLevelUnlocked } from '../../services/progression';
import type { WorldId } from '../../types/puzzle';

export function GamePage() {
  const { puzzleId = '' } = useParams();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { progress, completePuzzle, recordAttempt } = useProgress();
  const { settings } = useSettings();
  const puzzle = puzzleById(puzzleId);
  const mode: PlayMode = puzzle?.world === 'daily' ? 'daily' : params.get('mode') === 'puzzle' ? 'puzzle' : 'adventure';

  const [introOpen, setIntroOpen] = useState(true);
  const [result, setResult] = useState<PlayResult | null>(null);
  const [round, setRound] = useState(0);

  const onComplete = useCallback(
    (r: PlayResult) => {
      if (!puzzle) return;
      completePuzzle({ puzzle, stars: r.stars, hintsUsed: r.hintsUsed, mistakes: r.mistakes, timeMs: r.timeMs, mode, usedImpossible: r.usedImpossible });
      setResult(r);
    },
    [puzzle, completePuzzle, mode],
  );

  if (!puzzle) return <Navigate to="/home" replace />;
  const world = puzzle.world === 'daily' ? null : worldById(puzzle.world);
  const unlocked = mode !== 'adventure' || isLevelUnlocked(progress, puzzle, settings.unlockAll);
  const levelNumber = world ? PUZZLES_BY_WORLD[world.id as WorldId].findIndex((p) => p.id === puzzle.id) + 1 : undefined;
  const backTo = mode === 'puzzle' ? '/puzzles' : mode === 'daily' ? '/daily' : `/worlds/${puzzle.world}`;

  if (!unlocked) {
    return (
      <div className="pb-16">
        <PageHeader title={puzzle.title} back={backTo} />
        <main className="mx-auto mt-10 max-w-xl px-4">
          <div className="panel p-6">
            <MascotSays mood="think">
              <span className="flex items-center gap-2 font-bold">
                <Lock size={18} aria-hidden="true" /> This level is still locked.
              </span>
              Finish the level before it first — or play it any time from Puzzle Mode.
            </MascotSays>
            <div className="mt-5 flex flex-wrap gap-3">
              <Link className="btn btn-leaf" to={backTo}>
                Back to {world?.name ?? 'the map'}
              </Link>
              <Link className="btn btn-white" to={`/play/${puzzle.id}?mode=puzzle`}>
                Play in Puzzle Mode
              </Link>
            </div>
          </div>
        </main>
      </div>
    );
  }

  // What does "next" mean in each mode?
  const nextAdventure = mode === 'adventure' ? nextPuzzleInWorld(puzzle.id) : undefined;
  const sameCategory = ALL_PUZZLES.filter((p) => p.category === puzzle.category);
  const nextInCategory = mode === 'puzzle' ? sameCategory[sameCategory.findIndex((p) => p.id === puzzle.id) + 1] : undefined;
  const next = nextAdventure ?? nextInCategory;

  const restart = () => {
    setResult(null);
    setRound((r) => r + 1);
    recordAttempt(puzzle.id);
  };

  return (
    <div className="pb-16">
      <PageHeader title={puzzle.title} back={backTo}>
        {levelNumber && mode === 'adventure' && <span className="chip hidden sm:inline-flex">Level {levelNumber}</span>}
      </PageHeader>
      <main className="mx-auto mt-4 max-w-6xl px-4 sm:px-6">
        {!introOpen && <PuzzlePlayer key={`${puzzle.id}-${round}`} puzzle={puzzle} onComplete={onComplete} />}
      </main>

      <LevelIntro
        open={introOpen}
        puzzle={puzzle}
        levelNumber={mode === 'adventure' ? levelNumber : undefined}
        lessonLink={world && levelNumber === 1 && !progress.lessonsSeen.includes(world.id) ? `/learn/${world.id}` : null}
        onStart={() => {
          setIntroOpen(false);
          recordAttempt(puzzle.id);
        }}
      />

      <CompletionOverlay
        open={!!result}
        puzzle={puzzle}
        result={result}
        onNext={
          next
            ? () => {
                setResult(null);
                setIntroOpen(true);
                navigate(`/play/${next.id}${mode === 'puzzle' ? '?mode=puzzle' : ''}`);
              }
            : mode === 'adventure'
              ? () => navigate('/worlds')
              : undefined
        }
        nextLabel={next ? (mode === 'puzzle' ? 'Next puzzle' : 'Next level') : 'World complete! Back to the map'}
        onReplay={restart}
        onExit={() => navigate(backTo)}
        exitLabel={mode === 'puzzle' ? 'All puzzles' : mode === 'daily' ? 'Daily Challenge' : 'Level map'}
      />
    </div>
  );
}
