export const light = {
  canvas: '#FFFFFF', panel: '#F9F9F9', chip: '#EEEEEC', line: '#ECECEA', ink: '#141414', muted: '#6F6F6D', faint: '#A9A9A6',
  positive: '#1D8649', negative: '#C23B2B', accent: '#FC4C01', inverse: '#FFFFFF',
};
export type Palette = typeof light;
export const dark: Palette = {
  canvas: '#0A0A0A', panel: '#1C1C1C', chip: '#262626', line: '#2A2A2A', ink: '#F3F4F1', muted: '#A3A3A0', faint: '#6C6C69',
  positive: '#4CC27C', negative: '#F07A6B', accent: '#FF6326', inverse: '#0A0A0A',
};
/** Single switch for the typeface. Set to undefined to use SF Pro everywhere. */
export const FONT: string | undefined = 'FacultyGlyphic_400Regular';
export const GUTTER = 22;
