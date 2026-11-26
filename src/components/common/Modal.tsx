import { useEffect, useRef, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'framer-motion';

/** Accessible modal dialog: focus moves inside, Escape closes, backdrop click closes. */
export function Modal({ open, onClose, children, label, wide = false }: { open: boolean; onClose?: () => void; children: ReactNode; label: string; wide?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  useEffect(() => {
    if (!open) return;
    const prev = document.activeElement as HTMLElement | null;
    const t = setTimeout(() => {
      const first = ref.current?.querySelector<HTMLElement>('[data-autofocus]') ?? ref.current?.querySelector<HTMLElement>('button, a, input');
      // Keep the top of the dialog (titles, stars) in view.
      first?.focus({ preventScroll: true });
    }, 40);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeRef.current?.();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      clearTimeout(t);
      window.removeEventListener('keydown', onKey);
      prev?.focus?.();
    };
  }, [open]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-50 flex items-end justify-center overflow-y-auto p-3 backdrop-blur-[3px] sm:items-center sm:p-6"
          style={{ background: 'radial-gradient(circle at 50% 40%, rgb(30 42 74 / 0.35), rgb(15 22 45 / 0.7))' }}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose?.();
          }}
        >
          <motion.div
            ref={ref}
            role="dialog"
            aria-modal="true"
            aria-label={label}
            className={`relative my-auto w-full rounded-[30px] border-4 border-ink bg-gradient-to-b from-white to-[#EEF5FF] shadow-[inset_0_0_0_3px_#fff,0_10px_0_#1E2A4A,0_30px_60px_-20px_rgb(0_0_0/0.6)] ${wide ? 'max-w-3xl' : 'max-w-lg'} p-5 sm:p-7`}
            initial={{ y: 60, scale: 0.8, opacity: 0 }}
            animate={{ y: 0, scale: 1, opacity: 1 }}
            exit={{ y: 30, scale: 0.92, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 380, damping: 22 }}
          >
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
