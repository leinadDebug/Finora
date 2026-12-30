import { vars } from 'nativewind';
import type { Palette } from './theme';

export const cssVars = (palette: Palette) =>
  vars(Object.fromEntries(Object.entries(palette).map(([k, hex]) => [`--${k}`, [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(' ')])));
