/**
 * Colouring palette. Every colour also has a shape and a name, so the game
 * never relies on colour alone (colour-blind friendly).
 */
export type SymbolShape = 'star' | 'circle' | 'triangle' | 'square' | 'diamond';

export interface PaletteColor {
  name: string;
  hex: string;
  deep: string;
  shape: SymbolShape;
}

export const PALETTE: PaletteColor[] = [
  { name: 'Sunny', hex: '#FFC83D', deep: '#C78F00', shape: 'star' },
  { name: 'Ocean', hex: '#3D8BFF', deep: '#1D55C2', shape: 'circle' },
  { name: 'Berry', hex: '#E0457B', deep: '#A0254F', shape: 'triangle' },
  { name: 'Leaf', hex: '#2DBE6C', deep: '#178248', shape: 'square' },
  { name: 'Grape', hex: '#9B6BFF', deep: '#6436D6', shape: 'diamond' },
];

/** Playground node colours. */
export const NODE_COLORS = ['#2F6BFF', '#7B4DFF', '#22B573', '#FF8A3D', '#E0457B', '#1E9BD7', '#F0B400'];
