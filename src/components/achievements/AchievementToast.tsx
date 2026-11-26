import { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useProgress } from '../../context/ProgressContext';
import { achievementById } from '../../data/achievements';
import { iconFor } from '../graph/icons';

/** Pops up one achievement at a time, then moves on to the next. */
export function AchievementToast() {
  const { toastQueue, dismissToast } = useProgress();
  const current = toastQueue[0] ? achievementById(toastQueue[0]) : undefined;

  useEffect(() => {
    if (!current) return;
    const t = setTimeout(dismissToast, 4200);
    return () => clearTimeout(t);
  }, [current, dismissToast]);

  const Icon = current ? iconFor(current.icon) : null;
  return (
    <div className="pointer-events-none fixed inset-x-0 top-3 z-[70] flex justify-center px-4" aria-live="polite">
      <AnimatePresence>
        {current && Icon && (
          <motion.button
            key={current.id}
            onClick={dismissToast}
            className="pointer-events-auto relative flex max-w-md items-center gap-3 overflow-hidden rounded-[24px] border-[3px] border-ink px-4 py-3 text-left shadow-[inset_0_3px_0_rgb(255_255_255/0.6),0_6px_0_#1E2A4A,0_18px_30px_-10px_rgb(0_0_0/0.4)] gq-shine"
            style={{ background: 'linear-gradient(180deg, #FFF3C4 0%, #FFD24D 100%)' }}
            initial={{ y: -90, opacity: 0, scale: 0.7, rotate: -4 }}
            animate={{ y: 0, opacity: 1, scale: 1, rotate: 0 }}
            exit={{ y: -70, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 340, damping: 16 }}
          >
            <span className="grid h-14 w-14 shrink-0 place-items-center rounded-full border-[3px] border-ink shadow-[0_3px_0_#1E2A4A]" style={{ background: 'radial-gradient(circle at 35% 30%, #FFF6CF, #FFC83D 55%, #E09400)' }}>
              <Icon size={28} color="#1E2A4A" strokeWidth={2.4} aria-hidden="true" />
            </span>
            <span className="relative">
              <span className="block text-sm font-extrabold text-[#8A5A00]">Badge unlocked!</span>
              <span className="font-display block text-xl font-bold leading-tight">{current.title}</span>
              <span className="block text-sm">{current.description}</span>
            </span>
          </motion.button>
        )}
      </AnimatePresence>
    </div>
  );
}
