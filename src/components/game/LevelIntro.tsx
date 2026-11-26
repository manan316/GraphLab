import { Link } from 'react-router-dom';
import { BookOpen, CalendarDays, Play } from 'lucide-react';
import type { Puzzle } from '../../types/puzzle';
import { CONCEPTS } from '../../data/concepts';
import { worldById } from '../../data/worlds';
import { Modal } from '../common/Modal';
import { MascotSays } from '../common/Mascot';
import { ICONS } from '../graph/icons';

/** Mission briefing shown before a puzzle starts: a card in the world's colours. */
export function LevelIntro({ open, puzzle, onStart, lessonLink, levelNumber }: { open: boolean; puzzle: Puzzle; onStart: () => void; lessonLink?: string | null; levelNumber?: number }) {
  const concept = CONCEPTS[puzzle.concept];
  const world = puzzle.world === 'daily' ? null : worldById(puzzle.world);
  const primary = world?.theme.primary ?? '#FF8A3D';
  const deep = world?.theme.deep ?? '#A35A00';
  const Icon = world ? ICONS[world.icon] : CalendarDays;
  return (
    <Modal open={open} label={`Mission: ${puzzle.title}`} onClose={onStart}>
      <div
        className="relative -mx-5 -mt-5 overflow-hidden rounded-t-[26px] border-b-[3px] border-ink px-5 pb-5 pt-6 sm:-mx-7 sm:-mt-7 sm:px-7"
        style={{ background: `linear-gradient(180deg, color-mix(in srgb, ${primary} 60%, white) 0%, ${primary} 60%, ${deep} 100%)` }}
      >
        <Icon size={150} color="#fff" strokeWidth={1.4} className="pointer-events-none absolute -right-6 -top-6 rotate-12 opacity-20" aria-hidden="true" />
        <div className="relative flex items-center gap-3">
          <span className="grid h-14 w-14 shrink-0 place-items-center rounded-full border-[3px] border-ink bg-white shadow-[0_4px_0_#1E2A4A]">
            <Icon size={28} color={deep} strokeWidth={2.4} aria-hidden="true" />
          </span>
          <span className="chip !bg-white/90 ring-[3px] ring-ink">{levelNumber ? `Level ${levelNumber}${world ? ` in ${world.name}` : ''}` : world?.name ?? 'Daily Challenge'}</span>
        </div>
        <h2 className="title-game relative mt-3 text-4xl" style={{ ['--title-drop' as string]: deep }}>
          {puzzle.title}
        </h2>
        <div className="relative mt-2 flex flex-wrap items-center gap-2">
          <span className="chip !bg-white/90">{concept.name}</span>
          <span className="chip !bg-white/90" aria-label={`Difficulty ${puzzle.difficulty} of 3`}>
            Difficulty {'●'.repeat(puzzle.difficulty)}
            <span className="opacity-30">{'●'.repeat(3 - puzzle.difficulty)}</span>
          </span>
          {puzzle.steps.length > 1 && <span className="chip !bg-white/90">{puzzle.steps.length} steps</span>}
        </div>
      </div>
      <div className="mt-5">
        <MascotSays>{puzzle.story}</MascotSays>
      </div>
      <p className="mt-4 rounded-2xl border-[3px] border-dashed border-sky-deep bg-sky p-3 text-sm">
        <strong>Big idea:</strong> {concept.short}
      </p>
      <div className="mt-5 flex flex-wrap gap-3">
        <button className="btn btn-leaf btn-lg gq-shine" onClick={onStart} data-autofocus>
          <Play size={24} fill="#fff" aria-hidden="true" /> Let's go!
        </button>
        {lessonLink && (
          <Link className="btn btn-white btn-lg" to={lessonLink}>
            <BookOpen size={20} aria-hidden="true" /> Read the lesson
          </Link>
        )}
      </div>
    </Modal>
  );
}
