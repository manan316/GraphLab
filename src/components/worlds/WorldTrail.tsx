/**
 * The adventure as a path graph of mini sky islands joined by dotted bridges.
 * Each island shows its progress; tapping an open island opens that world.
 */
import { useNavigate } from 'react-router-dom';
import { Lock } from 'lucide-react';
import { WORLDS } from '../../data/worlds';
import { useProgress } from '../../context/ProgressContext';
import { useSettings } from '../../context/SettingsContext';
import { isWorldUnlocked, worldProgress } from '../../services/progression';
import { Island } from './Island';

const INK = '#1E2A4A';

export function WorldTrail() {
  const navigate = useNavigate();
  const { progress } = useProgress();
  const { settings } = useSettings();
  const W = 1000;
  const pts = WORLDS.map((w, i) => ({ w, x: 90 + i * ((W - 180) / (WORLDS.length - 1)), y: i % 2 ? 92 : 72 }));
  return (
    <svg viewBox={`0 0 ${W} 232`} className="mt-1 w-full" role="group" aria-label="Your adventure trail">
      {pts.slice(1).map((p, i) => {
        const a = pts[i];
        const open = isWorldUnlocked(progress, p.w.id, settings.unlockAll);
        const d = `M${a.x} ${a.y} Q${(a.x + p.x) / 2} ${Math.min(a.y, p.y) - 30} ${p.x} ${p.y}`;
        return (
          <g key={p.w.id}>
            <path d={d} fill="none" stroke={INK} strokeOpacity={0.25} strokeWidth={10} strokeLinecap="round" strokeDasharray="1 16" transform="translate(0 3)" />
            <path d={d} fill="none" stroke={open ? '#2F6BFF' : '#C5D0E3'} strokeWidth={9} strokeLinecap="round" strokeDasharray="1 16" className={open ? 'gq-march-slow' : undefined} />
          </g>
        );
      })}
      {pts.map(({ w, x, y }) => {
        const open = isWorldUnlocked(progress, w.id, settings.unlockAll);
        const pr = worldProgress(progress, w.id);
        const go = () => navigate(open ? `/worlds/${w.id}` : '/worlds');
        return (
          <g
            key={w.id}
            transform={`translate(${x} ${y})`}
            className="gq-node gq-focusable"
            role="button"
            tabIndex={0}
            aria-label={`${w.name}: ${open ? `${pr.done} of ${pr.total} levels done` : 'locked'}`}
            onClick={go}
            onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && go()}
          >
            <circle className="gq-focus-ring" r={70} fill="none" stroke={INK} strokeWidth={3} strokeDasharray="6 5" opacity={0} />
            <ellipse rx={75} ry={70} fill="transparent" />
            <g className="gq-node-body" transform="scale(0.62)">
              <Island world={w.id} locked={!open} />
              {!open && (
                <g transform="translate(0 -40)">
                  <circle r={26} fill="#E9EEF6" stroke={INK} strokeWidth={5} />
                  <Lock x={-14} y={-15} width={28} height={28} color={INK} strokeWidth={3} />
                </g>
              )}
            </g>
            <text y={98} textAnchor="middle" fontFamily="Fredoka, sans-serif" fontWeight={700} fontSize={20} fill="#fff" stroke={INK} strokeWidth={5} paintOrder="stroke" strokeLinejoin="round">
              {w.name.split(' ').slice(-1)[0]}
            </text>
            <g transform="translate(0 128)">
              <rect x={-38} y={-13} width={76} height={26} rx={13} fill={open ? w.theme.primary : '#9AA6BB'} stroke={INK} strokeWidth={3} />
              <text textAnchor="middle" dominantBaseline="central" fontFamily="Fredoka, sans-serif" fontWeight={600} fontSize={15} fill="#fff">
                {open ? `${pr.done}/${pr.total}` : 'locked'}
              </text>
            </g>
          </g>
        );
      })}
    </svg>
  );
}
