import { motion } from 'framer-motion';
import { Star } from 'lucide-react';

/** A row of earned / unearned stars. `animate` pops them in one by one. */
export function StarRow({ value, max = 3, size = 20, animate = false, label = true }: { value: number; max?: number; size?: number; animate?: boolean; label?: boolean }) {
  return (
    <span className="inline-flex items-center gap-0.5" role="img" aria-label={label ? `${value} of ${max} stars` : undefined}>
      {Array.from({ length: max }, (_, i) => {
        const on = i < value;
        const star = <Star size={size} strokeWidth={2.2} fill={on ? '#FFC83D' : '#E3EBF8'} color={on ? '#C78F00' : '#BFCDE4'} aria-hidden="true" />;
        return animate && on ? (
          <motion.span
            key={i}
            initial={{ scale: 0, rotate: -40 }}
            animate={{ scale: 1, rotate: 0 }}
            transition={{ delay: 0.35 + i * 0.28, type: 'spring', stiffness: 380, damping: 14 }}
            className="inline-flex"
          >
            {star}
          </motion.span>
        ) : (
          <span key={i} className="inline-flex">
            {star}
          </span>
        );
      })}
    </span>
  );
}

export function ProgressBar({ value, max, color = '#22B573', label }: { value: number; max: number; color?: string; label: string }) {
  const pct = max === 0 ? 0 : Math.round((value / max) * 100);
  return (
    <div role="progressbar" aria-label={label} aria-valuenow={value} aria-valuemin={0} aria-valuemax={max} className="h-3.5 w-full overflow-hidden rounded-full bg-sky-deep/70">
      <motion.div className="h-full rounded-full" style={{ background: color }} initial={{ width: 0 }} animate={{ width: `${pct}%` }} transition={{ duration: 0.8, ease: 'easeOut' }} />
    </div>
  );
}
