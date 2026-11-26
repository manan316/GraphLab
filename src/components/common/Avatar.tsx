import { Bird, Cat, Dog, Fish, Rabbit, Rocket, Squirrel, Turtle, type LucideIcon } from 'lucide-react';

export const AVATARS: { name: string; icon: LucideIcon; color: string; deep: string }[] = [
  { name: 'Rocket', icon: Rocket, color: '#2F6BFF', deep: '#1D47C2' },
  { name: 'Fox', icon: Squirrel, color: '#FF8A3D', deep: '#D1611A' },
  { name: 'Owl', icon: Bird, color: '#7B4DFF', deep: '#5330C9' },
  { name: 'Turtle', icon: Turtle, color: '#22B573', deep: '#13804F' },
  { name: 'Cat', icon: Cat, color: '#E0457B', deep: '#A0254F' },
  { name: 'Pup', icon: Dog, color: '#C78F00', deep: '#8F6600' },
  { name: 'Bunny', icon: Rabbit, color: '#1E9BD7', deep: '#0F5F8A' },
  { name: 'Fish', icon: Fish, color: '#0EA5A0', deep: '#08706C' },
];

export function Avatar({ index, size = 56, ring = false }: { index: number; size?: number; ring?: boolean }) {
  const a = AVATARS[index % AVATARS.length];
  const Icon = a.icon;
  return (
    <span
      className="inline-grid shrink-0 place-items-center rounded-full border-[3px] border-ink"
      style={{
        width: size,
        height: size,
        background: `radial-gradient(circle at 35% 28%, color-mix(in srgb, ${a.color} 45%, white) 0%, ${a.color} 55%, ${a.deep} 100%)`,
        boxShadow: `inset 0 0 0 3px #fff, 0 3px 0 #1E2A4A${ring ? ', 0 0 0 4px #FFC83D, 0 3px 0 5px #1E2A4A' : ''}`,
      }}
      aria-hidden="true"
    >
      <Icon size={size * 0.5} color="#fff" strokeWidth={2.4} />
    </span>
  );
}
