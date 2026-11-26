import {
  Anchor, Bell, Bird, Building2, Castle, Coffee, Compass, Crown, Droplet, Factory, Flag, Flower2, Footprints,
  Gem, Heart, Hospital, House, IceCreamCone, Key, Landmark, Library, Lightbulb, Mountain, Network, Palette,
  RadioTower, Rabbit, Route, School, Server, Shell, Ship, Smile, Sparkles, Sprout, Star, Store, Tent,
  TreePalm, TreePine, Trees, Trophy, Truck, Warehouse, Wifi, Zap, Medal, Flame, Brain, Fish,
  type LucideIcon,
} from 'lucide-react';
import type { IconKey } from '../../types/puzzle';
import type { SymbolShape } from '../../data/palette';

export const ICONS: Record<IconKey, LucideIcon> = {
  house: House, school: School, park: Trees, shop: Store, library: Library, cafe: Coffee, castle: Castle,
  island: TreePalm, anchor: Anchor, ship: Ship, fish: Fish, shell: Shell, tent: Tent, treasure: Gem,
  pine: TreePine, flag: Flag, building: Building2, factory: Factory, tower: RadioTower, hospital: Hospital,
  power: Zap, star: Star, crown: Crown, mountain: Mountain, water: Droplet, flower: Flower2, bird: Bird,
  rabbit: Rabbit, key: Key, truck: Truck, icecream: IceCreamCone, server: Server, wifi: Wifi, lamp: Lightbulb,
  heart: Heart, friend: Smile, compass: Compass, footprints: Footprints, landmark: Landmark,
  warehouse: Warehouse, sprout: Sprout, bell: Bell,
};

/** Extra icons used by achievements. */
export const BADGE_ICONS: Record<string, LucideIcon> = {
  trophy: Trophy, medal: Medal, flame: Flame, sparkles: Sparkles, brain: Brain, network: Network, palette: Palette, route: Route,
};

export const iconFor = (key: string): LucideIcon => (ICONS as Record<string, LucideIcon>)[key] ?? BADGE_ICONS[key] ?? Star;

/** Shape marker drawn on coloured vertices/regions (centred at 0,0). */
export function ShapeMark({ shape, size = 14, fill = '#fff', stroke = '#1E2A4A' }: { shape: SymbolShape; size?: number; fill?: string; stroke?: string }) {
  const s = size;
  const common = { fill, stroke, strokeWidth: 2.5, strokeLinejoin: 'round' as const };
  switch (shape) {
    case 'circle':
      return <circle r={s * 0.62} {...common} />;
    case 'square':
      return <rect x={-s * 0.58} y={-s * 0.58} width={s * 1.16} height={s * 1.16} rx={2} {...common} />;
    case 'triangle':
      return <path d={`M0 ${-s * 0.75} L${s * 0.72} ${s * 0.55} L${-s * 0.72} ${s * 0.55} Z`} {...common} />;
    case 'diamond':
      return <path d={`M0 ${-s * 0.78} L${s * 0.68} 0 L0 ${s * 0.78} L${-s * 0.68} 0 Z`} {...common} />;
    case 'star': {
      const pts: string[] = [];
      for (let i = 0; i < 10; i++) {
        const r = i % 2 === 0 ? s * 0.8 : s * 0.36;
        const a = (Math.PI / 5) * i - Math.PI / 2;
        pts.push(`${(Math.cos(a) * r).toFixed(1)},${(Math.sin(a) * r).toFixed(1)}`);
      }
      return <polygon points={pts.join(' ')} {...common} />;
    }
  }
}
