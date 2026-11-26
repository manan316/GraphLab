import type { ReactNode } from 'react';
import type { WorldTheme } from '../../data/worlds';

/**
 * The game board frame: a chunky border in the world's colour around the
 * play surface, with an optional emblem medallion on the top-left corner.
 */
export function GameBoard({ theme, children, emblem, className = '' }: { theme: Pick<WorldTheme, 'primary' | 'deep'>; children: ReactNode; emblem?: ReactNode; className?: string }) {
  return (
    <div
      className={`relative rounded-[34px] border-[3px] border-ink p-2 sm:p-3 ${className}`}
      style={{
        background: `linear-gradient(180deg, color-mix(in srgb, ${theme.primary} 55%, white) 0%, ${theme.primary} 55%, ${theme.deep} 100%)`,
        boxShadow: 'inset 0 3px 0 rgb(255 255 255 / 0.4), 0 8px 0 #1E2A4A, 0 26px 40px -14px rgb(17 45 120 / 0.55)',
      }}
    >
      <div className="overflow-hidden rounded-[24px] border-[3px] border-ink bg-white shadow-[inset_0_4px_0_rgb(0_0_0/0.08)]">{children}</div>
      {emblem && (
        <span
          className="absolute -left-3 -top-3 grid h-14 w-14 place-items-center rounded-full border-[3px] border-ink sm:-left-4 sm:-top-4 sm:h-16 sm:w-16"
          style={{ background: `radial-gradient(circle at 35% 30%, color-mix(in srgb, ${theme.primary} 40%, white), ${theme.primary} 60%, ${theme.deep})`, boxShadow: '0 4px 0 #1E2A4A' }}
          aria-hidden="true"
        >
          {emblem}
        </span>
      )}
    </div>
  );
}
